import test from 'node:test';
import assert from 'node:assert/strict';
import {sendProgramReminders} from '../api/_lib/program-reminders.js';
test('weekly reminders require verification and consent, stop after payment, and do not repeat within seven days',async()=>{
  const now=Date.UTC(2026,11,14),sent=[];
  const profiles=[['eligible',{}],['unverified',{}],['paid',{}],['recent',{lastReminderAt:now-1000}],['unsubscribed',{}]];
  const docs=profiles.map(([id,extra])=>{const data={email:`${id}@example.com`,createdAt:new Date(now-8*86400000).toISOString(),weeklyReminders:true,unsubscribeToken:'a'.repeat(64),...extra};return{id,data:()=>data,ref:{get:async()=>({data:()=>({...data,weeklyReminders:id!=='unsubscribed'})}),update:async patch=>Object.assign(data,patch)}};});
  const database={collection:name=>name==='websiteUsers'?{where:()=>({get:async()=>({docs})})}:{where:(_key,_op,email)=>({get:async()=>({docs:email.startsWith('paid')?[{data:()=>({paidAt:'confirmed'})}]:[]})})}};
  const identity={getUser:async id=>({email:`${id}@example.com`,emailVerified:id!=='unverified',disabled:false})};
  const send=async mail=>sent.push(mail);
  assert.deepEqual(await sendProgramReminders({database,identity,send,now}),{sent:1});
  assert.equal(sent[0].to,'eligible@example.com');assert.match(sent[0].text,/unsubscribe\?token=/);
  assert.deepEqual(await sendProgramReminders({database,identity,send,now}),{sent:0});
});
