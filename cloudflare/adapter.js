import { Buffer } from 'node:buffer';

const MAX_BODY_BYTES = 1024 * 1024;
export async function dispatchApi(request, handler, { rawBody = false } = {}) {
  const headers = new Headers({ 'Cache-Control':'no-store' });
  let status = 200, body = null;
  const response = {
    setHeader(name,value) { headers.set(name,String(value)); return this; },
    status(code) { status=code; return this; },
    json(value) { headers.set('Content-Type','application/json; charset=utf-8'); body=JSON.stringify(value); return this; },
    end(value) { body=value ?? null; return this; },
  };
  try {
    const length=Number(request.headers.get('content-length') || 0);
    if (length>MAX_BODY_BYTES) return Response.json({error:'Request is too large.'},{status:413,headers});
    const reader=request.body?.getReader();
    const chunks=[];let total=0;
    if (reader) {
      while (true) {
        const {done,value}=await reader.read();if(done) break;
        total+=value.byteLength;
        if(total>MAX_BODY_BYTES){await reader.cancel();return Response.json({error:'Request is too large.'},{status:413,headers});}
        chunks.push(Buffer.from(value));
      }
    }
    const bytes=Buffer.concat(chunks);
    let parsed;
    if (!rawBody && bytes.length) {
      try { parsed=JSON.parse(bytes.toString('utf8')); }
      catch { return Response.json({error:'Send a valid JSON request.'},{status:400,headers}); }
    }
    const url=new URL(request.url);
    const input={method:request.method,headers:Object.fromEntries(request.headers),query:Object.fromEntries(url.searchParams),body:parsed,
      async *[Symbol.asyncIterator]() { if(bytes.length) yield bytes; },
    };
    await handler(input,response);
    return new Response(request.method==='HEAD'?null:body,{status,headers});
  } catch {
    return Response.json({error:'The service is temporarily unavailable. Please try again.'},{status:500,headers});
  }
}
