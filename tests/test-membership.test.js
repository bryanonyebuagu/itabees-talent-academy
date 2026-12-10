import test from 'node:test';
import assert from 'node:assert/strict';
import {testMembershipForUser,assertNoLiveTestPayment} from '../api/_lib/testMemberships.js';
import {createMemberRatesHandler} from '../api/portal/member-rates.js';
import {createPaymentHandler} from '../api/payments/create.js';
import {responseFixture} from './application-fixture.js';
const user={uid:'owner',email:'owner@example.com',email_verified:true};
const active={uid:user.uid,email:user.email,scope:'member-rate-preview',enabled:true,expiresAt:new Date(Date.now()+86400000).toISOString()};
function database(record=active){return {collection:name=>({doc:()=>({get:async()=>({data:()=>record})}),where:(_field,_op,email)=>({get:async()=>({docs:name==='testMemberships'&&record?.email===email?[{id:record.uid,data:()=>record}]:[]})})})};}
test('preview access belongs only to its verified user and expires without granting a paid program',async()=>{
 assert.ok(await testMembershipForUser(database(),user));
 for(const patch of [{uid:'other'},{email:'other@example.com'},{email_verified:false}])assert.equal(await testMembershipForUser(database(),{...user,...patch}),null);
 for(const patch of [{enabled:false},{scope:'anything-else'},{expiresAt:'2000-01-01'}])assert.equal(await testMembershipForUser(database({...active,...patch}),user),null);
 const handler=createMemberRatesHandler({databaseProvider:()=>database(),userProvider:async()=>user,stripeProvider:()=>{throw new Error('No Stripe call needed for a preview.');}});const response=responseFixture();
 await handler({method:'GET'},response);assert.equal(response.code,200);assert.equal(response.value.eligible,true);assert.equal(response.value.testMembership,true);assert.deepEqual(response.value.players,[]);
});
test('test membership blocks live payments by authenticated identity or email before creating any charge',async()=>{
 await assert.rejects(assertNoLiveTestPayment({database:database(),user}),{statusCode:409});
 await assert.rejects(assertNoLiveTestPayment({database:database(),email:user.email}),{statusCode:409});
 await assertNoLiveTestPayment({database:database(),email:'other@example.com'});
 await assertNoLiveTestPayment({database:database({...active,expiresAt:'2000-01-01'}),user,email:user.email});
 let charges=0;const handler=createPaymentHandler({databaseProvider:()=>database(),userProvider:async()=>user,configProvider:()=>({mode:'live',publishableKey:'pk_live_test'}),stripeProvider:()=>({paymentIntents:{create:async()=>{charges++;}}})});const response=responseFixture();
 await handler({method:'POST',headers:{},body:{email:user.email}},response);assert.equal(response.code,409);assert.equal(charges,0);assert.match(response.value.error,/No charge was created/);
});
