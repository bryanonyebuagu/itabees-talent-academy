import test from 'node:test';
import assert from 'node:assert/strict';
import {createMemberDashboardHandler} from '../api/portal/me.js';
test('verified prospects can browse dashboard without receiving paid programs; unverified users are denied',async()=>{
  for(const verified of [false,true]){
    let status,body;
    const handler=createMemberDashboardHandler({verify:async()=>({email:'family@example.com',email_verified:verified}),database:()=>({collection:()=>({where:()=>({get:async()=>({docs:[]})})})})});
    await handler({method:'GET'},{setHeader(){},status(code){status=code;return this;},json(value){body=value;}});
    assert.equal(status,verified?200:403);
    if(verified){assert.deepEqual(body.registrations,[]);assert.deepEqual(body.memberships,[]);}
  }
});
