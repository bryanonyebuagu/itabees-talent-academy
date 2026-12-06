import { createHmac, randomUUID } from 'node:crypto';
// Temporary, approved hosting migration. Removed after the transfer is verified.
// Secret values move only between the existing production build and the fixed
// Cloudflare account/Worker; nothing is written to artifacts or printed to logs.
const required = ['FIREBASE_PROJECT_ID','FIREBASE_CLIENT_EMAIL','FIREBASE_PRIVATE_KEY','STRIPE_SECRET_KEY','STRIPE_PUBLISHABLE_KEY','STRIPE_WEBHOOK_SECRET','STRIPE_LIVE_ENABLED','RESEND_API_KEY','SUPPORT_FROM_EMAIL','SUPPORT_TO_EMAIL','PUBLIC_SITE_URL'];
const optional = ['MAILCHIMP_API_KEY','MAILCHIMP_AUDIENCE_ID','MAILCHIMP_SERVER_PREFIX','MENTORSHIP_MEMBER_RATE_CENTS'];
if (process.env.VERCEL === '1' && process.env.VERCEL_ENV === 'production') {
  if (Date.now() > Date.parse('2026-12-08T23:59:59Z')) throw new Error('The temporary migration window has ended.');
  const missing=required.filter(name=>!process.env[name]);
  if(missing.length || !process.env.CLOUDFLARE_MIGRATION_TOKEN) throw new Error('Migration prerequisites are missing: '+[...missing,...(!process.env.CLOUDFLARE_MIGRATION_TOKEN?['CLOUDFLARE_MIGRATION_TOKEN']:[])].join(', '));
  const secrets=Object.fromEntries([...required,...optional].filter(name=>process.env[name]).map(name=>[name,{name,type:'secret_text',text:process.env[name]}]));
  const response=await fetch('https://api.cloudflare.com/client/v4/accounts/47cc86ab8401c7eee700e2335a3ea810/workers/scripts/itabees-talent-academy/secrets-bulk',{
    method:'PATCH',redirect:'error',headers:{Authorization:`Bearer ${process.env.CLOUDFLARE_MIGRATION_TOKEN}`,'Content-Type':'application/json'},body:JSON.stringify({secrets}),
  });
  const result=await response.json();
  if(!response.ok || !result.success) throw new Error('Cloudflare secret transfer failed; status '+response.status+'; codes '+(result.errors || []).map(error=>error.code).join(','));
  console.log('Approved Cloudflare migration: transferred '+Object.keys(secrets).length+' settings as encrypted secrets.');
  const payload=JSON.stringify({id:'evt_migration_'+randomUUID().replaceAll('-',''),type:'hosting.migration.connection_check',data:{object:{}}});
  let verified=false;
  for(let attempt=0;attempt<5;attempt++) {
    const timestamp=Math.floor(Date.now()/1000);
    const signature=createHmac('sha256',process.env.STRIPE_WEBHOOK_SECRET.trim()).update(`${timestamp}.${payload}`).digest('hex');
    const check=await fetch('https://itabees-talent-academy.c-bryanonyebuagu.workers.dev/api/payments/webhook',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','Stripe-Signature':`t=${timestamp},v1=${signature}`},body:payload});
    const result=await check.json().catch(()=>null);
    if(check.ok && result?.received===true) {verified=true;break;}
    await new Promise(resolve=>setTimeout(resolve,3000));
  }
  if(!verified) throw new Error('Cloudflare signed payment-webhook verification did not pass.');
  console.log('Cloudflare migration: signed payment-webhook connection verified; no payment or registration was created.');
}
