function active(record,now=Date.now()) {
 return record?.enabled===true && record.scope==='member-rate-preview' && Number.isFinite(Date.parse(record.expiresAt)) && Date.parse(record.expiresAt)>now;
}
export async function testMembershipForUser(database,user,now=Date.now()) {
 if(!user?.email_verified||!user.uid||!user.email)return null;
 const record=(await database.collection('testMemberships').doc(user.uid).get()).data();
 return active(record,now)&&record.email===user.email.toLowerCase()&&record.uid===user.uid?record:null;
}
export async function assertNoLiveTestPayment({database,user,email,now=Date.now()}) {
 const preview=await testMembershipForUser(database,user,now);
 let emailPreview=false;
 if(typeof email==='string'&&email.trim()){
  const records=await database.collection('testMemberships').where('email','==',email.trim().toLowerCase()).get();
  emailPreview=records.docs.some(doc=>active(doc.data(),now));
 }
 if(preview||emailPreview)throw Object.assign(new Error('This account has a test membership for previewing member rates. Live payments are disabled for this account while the test membership is active. No charge was created.'),{statusCode:409});
}
