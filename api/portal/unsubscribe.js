import { db } from '../_lib/firebase.js';
export default async function handler(request,response) {
  response.setHeader('Cache-Control','no-store');
  if(request.method!=='GET')return response.status(405).json({error:'Method not allowed.'});
  const token=String(request.query?.token||'');
  if(!/^[a-f0-9]{64}$/.test(token))return response.status(400).end('This unsubscribe link is invalid.');
  try {
    const records=await db().collection('websiteUsers').where('unsubscribeToken','==',token).limit(1).get();
    for(const record of records.docs)await record.ref.update({weeklyReminders:false});
    response.setHeader('Content-Type','text/html; charset=utf-8');
    return response.status(200).end('<!doctype html><meta name="viewport" content="width=device-width"><title>Email preferences | ItaBEES</title><main style="font:18px sans-serif;max-width:600px;margin:10vh auto;padding:24px"><h1>You’re unsubscribed.</h1><p>You will no longer receive weekly program reminders.</p><a href="/">Back to ItaBEES Talent Academy</a></main>');
  }catch{return response.status(503).end('Please try again shortly.');}
}
