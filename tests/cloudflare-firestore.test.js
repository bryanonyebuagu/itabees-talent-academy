import test from 'node:test';
import assert from 'node:assert/strict';
import {createFirestoreRest,encodeFields,decodeFields} from '../cloudflare/firestore-rest.js';

test('Firestore REST encoding preserves application answers, timestamps, arrays and billing cents',()=>{
  const source={name:'Player',paid:false,amountCents:10900,ratio:1.5,empty:null,choices:['Forward','Midfielder'],billing:{monthlyCents:5900},expiresAt:new Date('2027-02-01T05:00:00Z')};
  const wire=encodeFields(source);assert.deepEqual(wire.amountCents,{integerValue:'10900'});
  const decoded=decodeFields(wire);assert.equal(decoded.expiresAt.toMillis(),source.expiresAt.getTime());delete decoded.expiresAt;
  const {expiresAt,...rest}=source;assert.ok(expiresAt);assert.deepEqual(decoded,rest);
  assert.throws(()=>encodeFields({bad:undefined}),/Unsupported/);
});

test('REST writes distinguish create, update, replacement and nested merge preconditions',async()=>{
  const calls=[];
  const database=createFirestoreRest({projectId:'test-project',accessToken:async()=>'private-token',fetcher:async(url,options)=>{assert.equal(options.headers.Authorization,'Bearer private-token');calls.push(JSON.parse(options.body));return Response.json({});}});
  const ref=database.collection('registrations').doc('pi_test');
  await ref.create({status:'active'});await ref.update({status:'canceled'});await ref.set({details:{name:'Player'}},{merge:true});await ref.set({replacement:true});
  assert.deepEqual(calls[0].writes[0].currentDocument,{exists:false});
  assert.deepEqual(calls[1].writes[0].currentDocument,{exists:true});
  assert.deepEqual(calls[1].writes[0].updateMask,{fieldPaths:['status']});
  assert.deepEqual(calls[2].writes[0].updateMask,{fieldPaths:['details.name']});
  assert.equal(calls[3].writes[0].updateMask,undefined);
});

test('REST transactions read with their transaction token and retry conflicts as an atomic unit',async()=>{
  let begins=0,commits=0,callbacks=0;const calls=[];
  const database=createFirestoreRest({projectId:'test-project',accessToken:async()=>'token',fetcher:async(url,options)=>{
    const body=options.body?JSON.parse(options.body):null;calls.push({url,body});
    if(url.endsWith(':beginTransaction')) return Response.json({transaction:`tx-${++begins}`});
    if(options.method==='GET') return Response.json({fields:encodeFields({value:4})});
    if(url.endsWith(':commit')) {commits++;if(commits===1)return Response.json({error:{status:'ABORTED',message:'Conflict'}},{status:409});}
    return Response.json({});
  }});
  const ref=database.collection('registrations').doc('pi_test');
  const result=await database.runTransaction(async tx=>{callbacks++;const previous=await tx.get(ref);tx.update(ref,{value:previous.data().value+1});return 'saved';});
  assert.equal(result,'saved');assert.equal(callbacks,2);assert.equal(begins,2);assert.equal(commits,2);
  assert.ok(calls.some(call=>call.url.includes('?transaction=tx-1')));
  assert.ok(calls.some(call=>call.url.endsWith(':rollback')));
  assert.equal(calls.filter(call=>call.url.endsWith(':commit'))[1].body.transaction,'tx-2');
  assert.deepEqual(calls.filter(call=>call.url.endsWith(':beginTransaction'))[1].body.options,{readWrite:{retryTransaction:'tx-1'}});
});

test('REST queries keep ownership filters, ordering and limits; missing records stay distinguishable from permission errors',async()=>{
  let query;
  const database=createFirestoreRest({projectId:'test-project',accessToken:async()=>'token',fetcher:async(url,options)=>{
    if(url.endsWith(':runQuery')) {query=JSON.parse(options.body).structuredQuery;return Response.json([{document:{name:'projects/test-project/databases/(default)/documents/registrations/pi_test',fields:encodeFields({email:'parent@test.com'})}}]);}
    return Response.json({error:{status:url.includes('forbidden')?'PERMISSION_DENIED':'NOT_FOUND',message:'Not available'}},{status:url.includes('forbidden')?403:404});
  }});
  const rows=await database.collection('registrations').where('email','==','parent@test.com').orderBy('createdAt','desc').limit(20).get();
  assert.equal(rows.docs[0].id,'pi_test');assert.equal(rows.docs[0].ref.path,'registrations/pi_test');
  assert.equal(query.where.fieldFilter.value.stringValue,'parent@test.com');assert.equal(query.limit,20);assert.equal(query.orderBy[0].direction,'DESCENDING');
  assert.equal((await database.collection('registrations').doc('missing').get()).exists,false);
  await assert.rejects(database.collection('registrations').doc('forbidden').get(),error=>error.code==='PERMISSION_DENIED');
});
