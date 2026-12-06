import test from 'node:test';
import assert from 'node:assert/strict';
import { dispatchApi } from '../cloudflare/adapter.js';
import worker from '../cloudflare/worker.js';

test('Cloudflare adapter preserves authorization, JSON payloads and query parameters for existing handlers',async()=>{
  const response=await dispatchApi(new Request('https://example.com/api/portal/billing?action=cancel',{method:'POST',headers:{Authorization:'Bearer test','Content-Type':'application/json'},body:JSON.stringify({registrationId:'pi_test'})}),async(req,res)=>{
    assert.equal(req.headers.authorization,'Bearer test');assert.equal(req.query.action,'cancel');assert.equal(req.body.registrationId,'pi_test');
    return res.status(201).json({saved:true});
  });
  assert.equal(response.status,201);assert.equal(response.headers.get('cache-control'),'no-store');assert.deepEqual(await response.json(),{saved:true});
});
test('Cloudflare preserves exact webhook bytes instead of parsing and re-serializing the signed body',async()=>{
  const raw=' { "type" : "payment_intent.succeeded", "value":"✓" }\n';
  const response=await dispatchApi(new Request('https://example.com/api/payments/webhook',{method:'POST',body:raw}),async(req,res)=>{
    const chunks=[];for await (const chunk of req) chunks.push(chunk);
    assert.equal(Buffer.concat(chunks).toString('utf8'),raw);assert.equal(req.body,undefined);res.status(200).json({received:true});
  },{rawBody:true});
  assert.equal(response.status,200);
});
test('malformed and oversized API payloads fail without invoking the backend',async()=>{
  let called=false;const handler=()=>{called=true;};
  const bad=await dispatchApi(new Request('https://example.com/api/applications',{method:'POST',body:'{'}),handler);
  const huge=await dispatchApi(new Request('https://example.com/api/applications',{method:'POST',body:'x'.repeat(1024*1024+1)}),handler);
  assert.equal(bad.status,400);assert.equal(huge.status,413);assert.equal(called,false);
});
test('Cloudflare routes API requests separately from public assets and keeps admin authorization',async()=>{
  const env={ASSETS:{fetch:async()=>new Response('public-page')}};
  assert.equal((await worker.fetch(new Request('https://example.com/programs/elite-group-training'),env)).status,200);
  const missing=await worker.fetch(new Request('https://example.com/api/not-a-route'),env);assert.equal(missing.status,404);
  const admin=await worker.fetch(new Request('https://example.com/api/portal/admin'),env);assert.equal(admin.status,403);
  const applications=await worker.fetch(new Request('https://example.com/api/applications',{method:'POST',body:'{}'}),env);assert.equal(applications.status,400);
});
