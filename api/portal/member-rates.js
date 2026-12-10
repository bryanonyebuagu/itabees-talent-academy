import {testMembershipForUser} from '../_lib/testMemberships.js';
import {db,requireUser} from '../_lib/firebase.js';
import {stripeClient} from '../_lib/payments.js';
import {verifyPlayerMembership} from '../_lib/programPricing.js';
export function createMemberRatesHandler({databaseProvider=db,userProvider=requireUser,stripeProvider=stripeClient,testMembershipProvider=testMembershipForUser}={}) {
 return async(request,response)=>{
  response.setHeader('Cache-Control','no-store');
  if(request.method!=='GET')return response.status(405).json({error:'Method not allowed.'});
  try {
   const user=await userProvider(request);
   if(!user?.email_verified)return response.status(401).json({error:'Sign in with a verified email to view member rates.'});
   const database=databaseProvider(),records=await database.collection('registrations').where('email','==',user.email.toLowerCase()).get();
   const candidates=records.docs.filter(doc=>{const r=doc.data();return r.status==='active'&&r.paidAt&&r.approvedAt&&(r.subscriptionId||r.scheduleId);});
   const players=[];
   if(candidates.length){const stripe=stripeProvider();for(const doc of candidates){try{const r=doc.data();await verifyPlayerMembership({request,database,stripe,registration:{...r,email:user.email.toLowerCase()},userProvider:async()=>user});players.push({id:doc.id,name:r.participantName});}catch(error){if(error.statusCode!==403)throw error;}}}
   const preview=await testMembershipProvider(database,user);
   return response.status(200).json({eligible:players.length>0||Boolean(preview),players,testMembership:Boolean(preview),testMembershipExpiresAt:preview?.expiresAt||null});
  } catch{return response.status(503).json({error:'Membership verification is temporarily unavailable. Try again or continue at standard rates.'});}
 };
}
export default createMemberRatesHandler();
