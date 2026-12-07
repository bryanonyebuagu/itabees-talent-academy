import test from 'node:test';
import assert from 'node:assert/strict';
import { groupBillingQuote, FOUNDING_DEADLINE, easternMonthStart } from '../src/data/membership.js';
import { CHECKOUT_PROGRAMS } from '../src/data/checkoutPrograms.js';
import { prepareGroupCheckout, hydrateGroupPayment, schedulePaidEnrollment } from '../api/_lib/membershipBilling.js';
import { applyPaymentEvent } from '../api/_lib/paymentEvent.js';
import { cancelMembership } from '../api/_lib/cancelMembership.js';

const now=Date.parse('2026-12-04T12:00:00Z');
function memory() {
  const records=new Map();
  const ref=path=>({path,id:path.split('/')[1],get:async()=>({exists:records.has(path),data:()=>records.get(path)}),update:async patch=>records.set(path,{...records.get(path),...patch})});
  const database={
    collection:name=>({
      doc:id=>ref(`${name}/${id}`),
      where:(field,op,value)=>({
        get:async()=>({docs:[...records.entries()].filter(([key,item])=>key.startsWith(`${name}/`) && item[field]===value).map(([key,item])=>({id:key.split('/')[1],data:()=>item}))})
      })
    }),
    runTransaction:async fn=>fn({
      get:r=>r.get(), create:(r,v)=>records.set(r.path,v),
      update:(r,v)=>records.set(r.path,{...records.get(r.path),...v}),
      set:(r,v,opts)=>records.set(r.path,opts?.merge?{...records.get(r.path),...v}:v)
    })
  };
  return {records,database};
}

test('founding and sibling rates stack for all four plans, with one $60 kit fee and February billing',()=>{
  for (const [index,standard,founding] of [[0,6900,5900],[1,9900,8900],[2,8900,7900],[3,11900,10900]]) {
    const program=CHECKOUT_PROGRAMS[index];
    assert.equal(program.amountCents,standard);
    const q=groupBillingQuote(program,{now,sibling:true});
    assert.equal(q.monthlyCents,founding-1000);assert.equal(q.amountCents,founding-1000+6000);
    assert.equal(q.standardMonthlyCents,standard-1000);assert.equal(q.coveredMonth,'2027-01');
    assert.equal(new Date(q.firstBillingAt).toISOString(),'2027-02-01T05:00:00.000Z');
    assert.equal(groupBillingQuote(program,{now:FOUNDING_DEADLINE}).founding,false);
    assert.equal(groupBillingQuote(program,{now:FOUNDING_DEADLINE-1}).founding,true);
  }
  const later=groupBillingQuote(CHECKOUT_PROGRAMS[0],{now:Date.parse('2027-03-20T12:00:00Z')});
  assert.equal(later.coveredMonth,'2027-03');assert.equal(new Date(later.firstBillingAt).toISOString(),'2027-04-01T04:00:00.000Z');
  assert.equal(easternMonthStart(2027,11),Date.parse('2027-11-01T04:00:00Z'));
});

test('promotion stays open through January 15 Eastern and closes at midnight',()=>{
  assert.equal(FOUNDING_DEADLINE,Date.parse('2027-01-16T05:00:00Z'));
  assert.equal(groupBillingQuote(CHECKOUT_PROGRAMS[0],{now:Date.parse('2027-01-16T04:59:59Z')}).founding,true);
  assert.equal(groupBillingQuote(CHECKOUT_PROGRAMS[0],{now:FOUNDING_DEADLINE}).founding,false);
});

test('checkout retries keep the same quote and expiry; last-minute founding enrollments get the approved completion window',async()=>{
  const {records,database}=memory();const requests=[];
  const stripe={customers:{create:async()=>({id:'cus_parent'})},checkout:{sessions:{create:async(input,options)=>{requests.push({input,options});return {id:'cs_test_initial',url:'https://checkout.stripe.com/test'};}}}};
  const record={reference:'checkout-reference',email:'parent@test.com',name:'Guardian',title:'Recreational',programId:'recreational-one-day',frequency:'1 day per week',accessToken:'token'};
  const args={database,stripe,record,registration:{},program:CHECKOUT_PROGRAMS[0],mode:'test',resumeToken:'saved-token'};
  const prepared=await prepareGroupCheckout({...args,now:FOUNDING_DEADLINE-60000});
  assert.equal(prepared.billing.founding,true);
  assert.equal(requests[0].input.expires_at*1000,FOUNDING_DEADLINE+30*60000);
  assert.match(requests[0].input.cancel_url,/#token=saved-token$/);
  await prepareGroupCheckout({...args,now:FOUNDING_DEADLINE+60000});
  assert.deepEqual(requests[0],requests[1]);
  const standard=await prepareGroupCheckout({...args,record:{...record,reference:'new-reference'},now:FOUNDING_DEADLINE+60000});
  assert.equal(standard.billing.founding,false);assert.equal(standard.amountCents,12900);
  assert.equal(records.get('checkoutEnrollments/checkout-reference').record.billing.founding,true);
});

test('paid enrollment is preserved and schedules exactly once; founding transitions to standard, ignoring duplicate webhooks',async()=>{
  const {records,database}=memory();const billing=groupBillingQuote(CHECKOUT_PROGRAMS[0],{now,sibling:true});
  const record={kind:'program',reference:'ref1',customerId:'cus_guardian',title:'Recreational',programId:'recreational-one-day',frequency:'1 day per week',participantName:'Player',email:'parent@test.com',amountCents:billing.amountCents,currency:'usd',billing,status:'pending'};
  records.set('checkoutEnrollments/ref1',{record,registration:{application:{jerseySize:'M'}}});
  const intent={id:'pi_initial',customer:'cus_guardian',status:'succeeded',amount:billing.amountCents,currency:'usd',payment_method:'pm_saved',metadata:{reference:'ref1',billingVersion:'2'}};
  let creates=0, input;const scheduled=[];
  let savedCard;
  const stripe={customers:{update:async(id,body)=>{savedCard=body.invoice_settings.default_payment_method;}},products:{create:async()=>({id:'prod_test'})},subscriptionSchedules:{list:async()=>({data:scheduled,has_more:false}),create:async body=>{creates++;input=body;const schedule={id:'sched_test',subscription:null,metadata:body.metadata};scheduled.push(schedule);return schedule;}}};
  await hydrateGroupPayment(database,intent);
  await applyPaymentEvent(database,{id:'evt_success',type:'payment_intent.succeeded',data:{object:intent}});
  await schedulePaidEnrollment(database,stripe,intent);
  assert.equal(records.get('registrations/pi_initial').status,'active');
  assert.equal(input.start_date,billing.firstBillingAt/1000);assert.equal(savedCard,'pm_saved');assert.equal(input.default_settings.default_payment_method,undefined);
  assert.equal(input.phases[0].items[0].price_data.unit_amount,4900);
  assert.equal(input.phases[1].items[0].price_data.unit_amount,5900);
  assert.equal(input.phases[0].end_date,Date.parse('2028-01-01T05:00:00Z')/1000);
  await hydrateGroupPayment(database,intent);await schedulePaidEnrollment(database,stripe,intent);assert.equal(creates,1);
  // Recovery after Stripe succeeds but the database write was lost, including a retry after Stripe's key retention period.
  records.set('payments/pi_initial',{...records.get('payments/pi_initial'),scheduleId:null});
  await schedulePaidEnrollment(database,stripe,intent);assert.equal(creates,1);
  await assert.rejects(hydrateGroupPayment(database,{...intent,amount:1}),/mismatch/);
});

test('cancellation protects ownership, cancels a pending schedule, and keeps paid access without affecting siblings',async()=>{
  const {records,database}=memory();const billing=groupBillingQuote(CHECKOUT_PROGRAMS[0],{now});
  records.set('registrations/pi_one',{email:'parent@test.com',duration:'Monthly',paidAt:'paid',scheduleId:'sched_one',billing,status:'active'});
  records.set('registrations/pi_two',{email:'parent@test.com',status:'active'});
  let calls=0;const stripe={subscriptionSchedules:{retrieve:async()=>({id:'sched_one',status:'not_started'}),cancel:async()=>{calls++;}}};
  await assert.rejects(cancelMembership({database,stripe,registrationId:'pi_one',email:'other@test.com',now}),/not found/);
  const result=await cancelMembership({database,stripe,registrationId:'pi_one',email:'parent@test.com',now});
  assert.equal(result.accessEndsAt,'2027-02-01T04:59:59.999Z');assert.equal(result.status,'active');
  await cancelMembership({database,stripe,registrationId:'pi_one',email:'parent@test.com',now});assert.equal(calls,1);
  assert.equal(records.get('registrations/pi_two').cancelRequestedAt,undefined);
});

test('active schedule is released before cancel-at-period-end, avoiding immediate loss of paid access',async()=>{
  const {records,database}=memory();records.set('registrations/pi_one',{email:'parent@test.com',duration:'Monthly',paidAt:'paid',scheduleId:'sched_one',billing:{},status:'active'});
  const calls=[];
  const stripe={
    subscriptionSchedules:{retrieve:async()=>({id:'sched_one',status:'active',subscription:'sub_one'}),release:async()=>calls.push('release')},
    subscriptions:{
      retrieve:async()=>({status:'active'}),
      update:async(id,body)=>{
        calls.push(body);
        return {items:{data:[{current_period_end:Date.parse('2027-04-01T05:00:00Z')/1000}]}};
      }
    }
  };
  const result=await cancelMembership({database,stripe,registrationId:'pi_one',email:'parent@test.com',now});
  assert.deepEqual(calls,['release',{cancel_at_period_end:true}]);assert.equal(result.accessEndsAt,'2027-04-01T03:59:59.999Z');
});
