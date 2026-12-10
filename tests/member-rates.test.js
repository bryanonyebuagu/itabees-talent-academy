import test from 'node:test';
import assert from 'node:assert/strict';
import {createMemberRatesHandler} from '../api/portal/member-rates.js';
import {applicationAnswers} from '../api/_lib/application.js';
import {applicationFixture} from './application-fixture.js';
test('member rates require a verified owner and an active approved paid player subscription',async()=>{
 const base={email:'family@example.com',participantName:'Test Player',birthDate:'2015-01-01',status:'active',paidAt:'paid',approvedAt:'approved',subscriptionId:'sub_test'};
 for(const [patch,subscriptionStatus,verified,eligible] of [[{},'active',true,true],[{paidAt:null},'active',true,false],[{approvedAt:null},'active',true,false],[{status:'billing_past_due'},'past_due',true,false],[{accessEndsAt:'2000-01-01'},'active',true,false],[{},'canceled',true,false],[{},'active',false,false]]){
  const records=[{id:'member1',data:()=>({...base,...patch})}],database={collection:()=>({where:()=>({get:async()=>({docs:records})})})};let code,body;
  const handler=createMemberRatesHandler({testMembershipProvider:async()=>null,databaseProvider:()=>database,userProvider:async()=>({uid:'uid',email:base.email,email_verified:verified}),stripeProvider:()=>({subscriptions:{retrieve:async()=>({status:subscriptionStatus})}})});
  await handler({method:'GET'},{setHeader(){},status(value){code=value;return this;},json(value){body=value;}});
  assert.equal(code,verified?200:401);if(verified)assert.equal(body.eligible,eligible);
 }
});
test('single-session applications do not require financial assistance; media permission must be explicitly answered',()=>{
 const body=applicationFixture();delete body.financialAssistance;
 assert.equal(applicationAnswers(body,'group-session').application.financialAssistance,undefined);
 assert.throws(()=>applicationAnswers({...body,photoPermission:undefined},'group-session'),/media permission/);
 assert.equal(applicationAnswers({...body,photoPermission:false},'group-session').photoPermission,false);
});
