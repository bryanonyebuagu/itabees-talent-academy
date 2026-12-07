import { randomBytes } from 'node:crypto';
import { db, requireUser } from '../_lib/firebase.js';
export default async function handler(request,response) {
  response.setHeader('Cache-Control','no-store');
  if(!['GET','POST'].includes(request.method))return response.status(405).json({error:'Method not allowed.'});
  try {
    const user=await requireUser(request);
    if(!user?.email)return response.status(401).json({error:'Sign in first.'});
    const ref=db().collection('websiteUsers').doc(user.uid);
    if(request.method==='GET') { const record=await ref.get();return response.status(200).json({weeklyReminders:record.data()?.weeklyReminders===true}); }
    if(typeof request.body?.weeklyReminders!=='boolean')return response.status(400).json({error:'Choose your email preference.'});
    await db().runTransaction(async tx=>{
      const record=await tx.get(ref);
      tx.set(ref,{email:user.email.toLowerCase(),weeklyReminders:request.body.weeklyReminders,consentUpdatedAt:new Date().toISOString(),...(!record.exists?{createdAt:new Date().toISOString(),unsubscribeToken:randomBytes(32).toString('hex')}: {})},{merge:true});
    });
    return response.status(200).json({saved:true});
  } catch {return response.status(503).json({error:'Email preferences are temporarily unavailable.'});}
}
