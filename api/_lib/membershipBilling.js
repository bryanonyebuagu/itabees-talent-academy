import { createHash } from "node:crypto";
import { groupBillingQuote, FOUNDING_DEADLINE, STANDARD_RATE_START, billingMonth, billingDate } from '../../src/data/membership.js';

export async function hasEligibleSibling(database, record) {
  const snapshot = await database.collection('registrations').where('email','==',record.email).get();
  return snapshot.docs.some(doc => {
    const item = doc.data();
    return item.duration === 'Monthly' && item.paidAt && !['canceled','billing_past_due','payment_failed'].includes(item.status) && (!item.accessEndsAt || Date.parse(item.accessEndsAt)>Date.now()) && item.participantName?.trim().toLowerCase() !== record.participantName.trim().toLowerCase();
  });
}
export async function prepareGroupCheckout({ database, stripe, record, registration, program, mode, resumeToken, now = Date.now() }) {
  const billing = groupBillingQuote(program,{now,sibling:await hasEligibleSibling(database,record)});
  billing.checkoutExpiresAt = Math.floor(Math.min(now+23*3600000,billing.founding?Math.max(FOUNDING_DEADLINE,now+31*60000):Infinity,billing.firstBillingAt)/1000);
  const ref = database.collection('checkoutEnrollments').doc(record.reference);
  const saved = (await ref.get()).data();
  const frozen = saved || { record:{...record, amountCents:billing.amountCents, billing, customerId:null}, registration };
  const quote = frozen.record.billing;

  const emailHash=createHash('sha256').update(record.email).digest('hex');
  const customerRef=database.collection('stripeCustomers').doc(`${mode}-${emailHash}`);
  const existingCustomer=await customerRef.get();
  const customer=existingCustomer.exists ? {id:existingCustomer.data().id} : await stripe.customers.create({email:record.email,name:record.name},{idempotencyKey:`guardian-${mode}-${emailHash}`});
  await database.runTransaction(async tx=>{if (!(await tx.get(customerRef)).exists) tx.create(customerRef,{id:customer.id,email:record.email});});
  frozen.record.customerId = customer.id;
  await database.runTransaction(async tx => { if (!(await tx.get(ref)).exists) tx.create(ref,frozen); });
  const origin = process.env.PUBLIC_SITE_URL || 'https://www.itabeestalentacademy.com';
  const renewal = `${billingDate(quote.firstBillingAt)} (Eastern time)`;
  const terms = `You authorize ITABEES Talent Academy to save your card and charge $${(quote.monthlyCents/100).toFixed(2)} on the 1st of each month, starting ${renewal}, until canceled.${quote.founding?` Your founding rate applies through December 2027; $${(quote.standardMonthlyCents/100).toFixed(2)}/month begins January 1, 2028.`:''} Cancel in your parent dashboard before the next charge; access continues through your paid period.`;
  // New founding quotes stop at the cutoff; an already opened checkout gets at least 30 minutes to finish.
  const expiresAt = quote.checkoutExpiresAt;
  if (expiresAt*1000<=now) throw Object.assign(new Error('This checkout has expired. Start a new registration to review current pricing.'),{statusCode:409});
  const session = await stripe.checkout.sessions.create({mode:'payment',customer:customer.id,payment_method_types:['card'],
    line_items:[{price_data:{currency:'usd',unit_amount:quote.registrationFeeCents,product_data:{name:'ItaBEES Talent Academy · Registration & training kit',description:'Training jersey, shorts, and socks'}},quantity:1},{price_data:{currency:'usd',unit_amount:quote.tuitionCents,product_data:{name:`ItaBEES Talent Academy · ${record.title}`,description:`${record.frequency} · ${billingMonth(quote.coveredMonth)} tuition${quote.founding?' · Founding member rate':''}${quote.siblingDiscountCents?' · Sibling discount included':''}`}},quantity:1}],
    payment_intent_data:{setup_future_usage:'off_session',receipt_email:record.email,description:`ItaBEES Talent Academy · ${record.title} · Registration kit + ${billingMonth(quote.coveredMonth)} tuition`,metadata:{reference:record.reference,kind:'program',programId:program.id,billingVersion:'2'}},
    custom_text:{submit:{message:terms}},client_reference_id:record.reference,metadata:{reference:record.reference},expires_at:expiresAt,
    success_url:`${origin}/payment/confirmation?id={CHECKOUT_SESSION_ID}&token=${record.accessToken}`,cancel_url:`${origin}/checkout?program=${program.id}${resumeToken?`#token=${resumeToken}`:""}`,
  },{idempotencyKey:`enrollment-checkout-${record.reference}`});
  await database.runTransaction(async tx => { const target=database.collection('checkoutSessions').doc(session.id); if (!(await tx.get(target)).exists) tx.create(target,{reference:record.reference,accessToken:record.accessToken}); });
  return {checkoutUrl:session.url,sessionId:session.id,programId:program.id,amountCents:quote.amountCents,billing:quote,recurring:true};
}

export async function hydrateGroupPayment(database, intent) {
  if (intent.metadata?.billingVersion!=='2') return;
  const enrollment = (await database.collection('checkoutEnrollments').doc(intent.metadata.reference).get()).data();
  if (!enrollment) throw new Error('Enrollment not found; retry webhook.');
  const {record,registration} = enrollment;
  if (record.amountCents!==intent.amount || intent.currency!=='usd' || record.customerId!==intent.customer) throw new Error('Enrollment payment mismatch.');
  await database.runTransaction(async tx => {
    const paymentRef=database.collection('payments').doc(intent.id);
    if ((await tx.get(paymentRef)).exists) return;
    tx.create(paymentRef,{...record,intentId:intent.id});
    tx.create(database.collection('registrations').doc(intent.id),{...registration,programId:record.programId,programName:record.title,duration:'Monthly',frequency:record.frequency,amountCents:record.amountCents,billing:record.billing,customerId:record.customerId,reference:record.reference,status:'payment_pending',createdAt:record.createdAt});
  });
}

export async function schedulePaidEnrollment(database, stripe, intent) {
  const ref=database.collection('payments').doc(intent.id), record=(await ref.get()).data();
  if (!record?.billing || record.scheduleId) return;
  if (record.status!=='paid' || intent.status!=='succeeded' || !intent.payment_method) throw new Error('Confirmed payment and saved card required.');
  const q=record.billing;
  let prior=null, cursor;
  do {
    const page=await stripe.subscriptionSchedules.list({customer:record.customerId,limit:100,...(cursor?{starting_after:cursor}:{})});
    prior=page.data.find(item=>item.metadata?.reference===record.reference);
    cursor=!prior && page.has_more ? page.data.at(-1)?.id : null;
  } while (cursor);
  let schedule=prior;
  if (!schedule) {
  await stripe.customers.update(record.customerId,{invoice_settings:{default_payment_method:typeof intent.payment_method==='string'?intent.payment_method:intent.payment_method.id}},{idempotencyKey:`membership-card-${record.reference}`});
  const product=await stripe.products.create({name:`ItaBEES Talent Academy · ${record.title} · ${record.frequency}`},{idempotencyKey:`membership-product-${record.reference}`});
  const item = amount => ({price_data:{currency:'usd',product:product.id,unit_amount:amount,recurring:{interval:'month'}},quantity:1});
  const metadata={reference:record.reference,registrationId:intent.id,participantName:record.participantName,programId:record.programId};
  const phases=q.founding ? [{items:[item(q.monthlyCents)],end_date:Math.floor(STANDARD_RATE_START/1000),metadata},{items:[item(q.standardMonthlyCents)],duration:{interval:'month',interval_count:1},metadata}] : [{items:[item(q.monthlyCents)],duration:{interval:'month',interval_count:1},metadata}];
    schedule=await stripe.subscriptionSchedules.create({customer:record.customerId,start_date:Math.floor(q.firstBillingAt/1000),end_behavior:'release',default_settings:{collection_method:'charge_automatically'},metadata,phases},{idempotencyKey:`membership-schedule-${record.reference}`});
  }
  const values={scheduleId:schedule.id,subscriptionId:schedule.subscription || null,billingStatus:'scheduled',paidThroughAt:q.paidThroughAt};
  await database.runTransaction(async tx => {tx.update(ref,values);tx.update(database.collection('registrations').doc(intent.id),values);});
}
