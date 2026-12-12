import {pages,aliases,origin} from '../scripts/seo-data.js';
export async function serveSite(request,env){
 const url=new URL(request.url);let pathname=url.pathname.replace(/\/index\.html$/,'').replace(/\/$/,'')||'/';
 const target=aliases[pathname]||pathname;
 if((url.hostname==='www.itabeestalentacademy.com'||url.protocol==='http:'||target!==url.pathname)&&['GET','HEAD'].includes(request.method)&&!url.pathname.startsWith('/assets/'))return Response.redirect(origin+target+url.search,301);
 const assetUrl=new URL(request.url);if(pathname!=='/'&&!pathname.split('/').pop().includes('.'))assetUrl.pathname=pathname+'/';
 const response=await env.ASSETS.fetch(new Request(assetUrl,request));const headers=new Headers(response.headers);
 if(headers.get('Content-Type')?.includes('text/html')){
  const indexable=Boolean(pages[pathname])&&url.hostname==='itabeestalentacademy.com';
  headers.set('X-Robots-Tag',indexable?'index, follow':'noindex, nofollow');
  const known=pages[pathname]||/^\/(admin|dashboard|apply|checkout|payment|login|signup|setup-login|forgot-password|financial-assistance|thank-you|donate\/)/.test(pathname);
  return new Response(response.body,{status:known?response.status:404,headers});
 }
 return response;
}
