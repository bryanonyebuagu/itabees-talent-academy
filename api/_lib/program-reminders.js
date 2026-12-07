import { db, auth } from './firebase.js';
import { sendSupportEmail } from './mail.js';
export async function sendProgramReminders({database=db(),identity=auth(),send=sendSupportEmail,now=Date.now()}={}) {
  const profiles=await database.collection('websiteUsers').where('weeklyReminders','==',true).get();
  let sent=0;
  for(const record of profiles.docs) {
    const profile=record.data();
    if(!profile.unsubscribeToken || now-Date.parse(profile.createdAt)<7*86400000 || (profile.lastReminderAt && now-profile.lastReminderAt<7*86400000))continue;
    try {
      const user=await identity.getUser(record.id);
      if(!user.emailVerified || user.disabled || user.email?.toLowerCase()!==profile.email)continue;
      const registrations=await database.collection('registrations').where('email','==',profile.email).get();
      if(registrations.docs.some(doc=>doc.data().paidAt))continue;
      // Recheck consent immediately before sending, including a concurrent unsubscribe.
      if((await record.ref.get()).data()?.weeklyReminders!==true)continue;
      const origin=process.env.PUBLIC_SITE_URL;
      const week=Math.floor(now/(7*86400000));
      await send({to:profile.email,subject:'Your next chapter on the pitch starts with ItaBEES',idempotencyKey:`program-reminder-${record.id}-${week}`,text:`Hi ItaBEES family,

Ready to turn your player’s goals into progress? Find a path that fits: Recreational or Elite group training, one-on-one training, mentorship, camps and clinics, or international soccer and cultural experiences.

Explore the programs and choose your next step: ${origin}/register

Not sure where to begin? Our team can help you find the right fit: ${origin}/contact

We look forward to welcoming your family to the pitch.
ItaBEES Talent Academy

You requested weekly program reminders. Unsubscribe: ${origin}/api/portal/unsubscribe?token=${profile.unsubscribeToken}`});
      await record.ref.update({lastReminderAt:now});sent++;
    }catch{console.warn('A program reminder could not be processed.');}
  }
  return {sent};
}
