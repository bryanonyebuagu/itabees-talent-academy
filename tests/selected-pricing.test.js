import test from 'node:test';
import assert from 'node:assert/strict';
import { createPaymentHandler } from '../api/payments/create.js';
import { applicationFixture, responseFixture } from './application-fixture.js';

function harness({ member = false, subscriptionStatus = 'active', confirmed = true, memberRate = 6000, authenticated = member } = {}) {
  const records = new Map(), calls = [];
  const fixture = applicationFixture();
  if(member) records.set('registrations/pi_membership',{...fixture,participantName:'Test Athlete',email:fixture.email,duration:'Monthly',status:'active',paidAt:'paid',approvedAt:'approved',subscriptionId:'sub_membership'});
  const ref = path => ({path,get:async()=>({exists:records.has(path),data:()=>records.get(path)}),create:async value=>records.set(path,value),update:async value=>records.set(path,{...records.get(path),...value})});
  const saved = value => ({...value,...(value.expiresAt ? {expiresAt:{toMillis:()=>value.expiresAt.getTime()}} : {})});
  const database = {
    collection(name) {
      return {
        doc: id => ref(`${name}/${id}`),
        where(field, operator, value) {
          return { get: async () => ({ docs: [...records.entries()].filter(([key,item]) => key.startsWith(`${name}/`) && item[field] === value).map(([key,item]) => ({id:key.split('/')[1],data:()=>item})) }) };
        },
      };
    },
    runTransaction: async fn => fn({
      get:async item=>({exists:records.has(item.path),data:()=>records.get(item.path)}),
      set:(item,value)=>records.set(item.path,saved(value)),
      create:(item,value)=>records.set(item.path,saved(value)),
    }),
  };
  const stripe={checkout:{sessions:{create:async input=>{calls.push({kind:'checkout',input});return {id:'cs_test_checkout',url:'https://checkout.stripe.com/test'};}}},customers:{create:async()=>({id:'cus_test'})},products:{create:async()=>({id:'prod_test'}),update:async id=>({id})},subscriptions:{retrieve:async()=>({status:subscriptionStatus}),create:async input=>{calls.push({kind:'subscription',input});return {id:'sub_checkout',latest_invoice:{confirmation_secret:{client_secret:'pi_group_secret_test'}}};}},paymentIntents:{create:async input=>{calls.push({kind:'payment',input});return {id:'pi_private',client_secret:'pi_private_secret_test',status:'requires_payment_method'};}}};
  const handler=createPaymentHandler({nowProvider:()=>Date.parse("2026-12-04T12:00:00Z"),databaseProvider:()=>database,stripeProvider:()=>stripe,configProvider:()=>({publishableKey:'pk_test_test',mode:'test'}),userProvider:async()=>authenticated?{uid:'guardian',email:fixture.email,email_verified:true}:null,pricingProvider:async()=>({mentorshipMemberRateCents:memberRate,mentorshipCheckoutConfirmed:confirmed,privateMemberRateCents:6000,standardRateCents:7500})});
  return {handler,calls,records};
}

test('each supplemental frequency displays and charges the server price, ignoring submitted amounts', async()=>{
  for(const [programId,frequency,expectedId,amount] of [['recreational-one-day','1','recreational-one-day',5900],['recreational-one-day','2','recreational-two-days',8900],['elite-one-day','1','elite-one-day',7900],['elite-one-day','2','elite-two-days',10900]]){
    const {handler,calls,records}=harness();const result=responseFixture();
    await handler({method:'POST',headers:{},body:applicationFixture({kind:'program',applicationType:'supplemental-training',programId,frequency,amountCents:1})},result);
    assert.equal(result.code,200);assert.equal(result.value.programId,expectedId);assert.equal(result.value.amountCents,amount+6000);
    assert.equal(calls[0].input.line_items[1].price_data.unit_amount,amount);
    assert.equal([...records.entries()].find(([key])=>key.startsWith('checkoutEnrollments/'))[1].registration.application.frequency,frequency);
  }
});

test('both membership answers for private training and mentorship charge the verified price and retain the choice',async()=>{
  for(const type of ['private-training','mentorship'])for(const choice of ['Yes','No']){
    const {handler,calls,records}=harness({member:true});const result=responseFixture();
    const extra=type==='mentorship'?{mentorshipFocus:['Confidence'],meetingFormat:'Virtual'}:{trainingFocus:['Dribbling'],sessionFrequency:'One session'};
    await handler({method:'POST',headers:{authorization:'Bearer test'},body:applicationFixture({...extra,kind:'program',applicationType:type,programId:type==='mentorship'?'player-mentorship':'private-training-member',currentMember:choice,amountCents:1})},result);
    assert.equal(result.code,200,JSON.stringify(result.value));const amount=choice==='Yes'?6000:7500;
    assert.equal(result.value.amountCents,amount);assert.equal(calls[0].input.amount,amount);
    assert.equal(result.value.memberDiscountCents,choice==='Yes'?1500:0);
    assert.equal(records.get('registrations/pi_private').application.currentMember,choice);
  }
});

test('unverified or expired membership never gets the member rate; mentorship stays blocked until confirmed',async()=>{
  for(const options of [{member:false},{member:true,authenticated:false},{member:true,subscriptionStatus:'past_due'},{member:true,subscriptionStatus:'canceled'}]){
    const {handler,calls}=harness(options);const result=responseFixture();
    await handler({method:'POST',headers:{},body:applicationFixture({kind:'program',applicationType:'private-training',programId:'private-training-member',currentMember:'Yes',trainingFocus:['Dribbling'],sessionFrequency:'Weekly'})},result);
    assert.equal(result.code,403);assert.equal(calls.length,0);
  }
  for(const currentMember of ['Yes','No']){
    const {handler,calls}=harness({member:true,confirmed:false});const result=responseFixture();
    await handler({method:'POST',headers:{},body:applicationFixture({kind:'program',applicationType:'mentorship',programId:'player-mentorship',currentMember,mentorshipFocus:['Confidence'],meetingFormat:'Virtual'})},result);
    assert.equal(result.code,409);assert.equal(calls.length,0);
  }
  const {handler,calls}=harness({member:true,memberRate:6500});const result=responseFixture();
  await handler({method:'POST',headers:{},body:applicationFixture({kind:'program',applicationType:'mentorship',programId:'player-mentorship',currentMember:'Yes',mentorshipFocus:['Confidence'],meetingFormat:'Virtual'})},result);
  assert.equal(result.value.amountCents,6500);assert.equal(calls[0].input.amount,6500);
});


test('non-member group sessions charge exactly the server session price without a kit fee or subscription',async()=>{
  for(const [programId,amount] of [['recreational-single-session',2500],['elite-single-session',3500]]) {
    const {handler,calls,records}=harness();const result=responseFixture();
    await handler({method:'POST',headers:{},body:applicationFixture({kind:'program',applicationType:'group-session',programId,amountCents:1,billingConsent:false})},result);
    assert.equal(result.code,200,JSON.stringify(result.value));
    assert.equal(result.value.amountCents,amount);
    assert.equal(result.value.recurring,false);
    assert.equal(calls.length,1);assert.equal(calls[0].kind,'payment');assert.equal(calls[0].input.amount,amount);
    assert.equal(calls[0].input.setup_future_usage,undefined);
    const registration=records.get('registrations/pi_private');
    assert.equal(registration.programId,programId);assert.equal(registration.applicationType,'group-session');
    assert.equal(registration.duration,'Per session');assert.equal(registration.billing,undefined);
  }
});

test('one child cannot use a sibling’s member price even under the same guardian account',async()=>{
 for(const change of [{playerFirstName:'Another'},{birthDate:`${new Date().getUTCFullYear()-9}-01-01`}]){
  const {handler,calls}=harness({member:true});const response=responseFixture();
  await handler({method:'POST',headers:{authorization:'Bearer test'},body:applicationFixture({...change,kind:'program',applicationType:'private-training',programId:'private-training-member',currentMember:'Yes',trainingFocus:['Dribbling'],sessionFrequency:'Weekly'})},response);
  assert.equal(response.code,403);assert.equal(calls.length,0);
 }
});
