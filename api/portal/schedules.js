import {randomUUID} from 'node:crypto';
import {db,requireUser} from '../_lib/firebase.js';
import {schedulePrograms,currentProgramRegistration,registrationProgramKey,SCHEDULE_TIME_ZONE} from '../../src/data/programSchedules.js';
const clean=(value,max=500)=>String(value || '').trim().slice(0,max);
function sessionsFrom(input){
 if(!Array.isArray(input)||!input.length||input.length>200)throw new Error('Add between 1 and 200 training sessions.');
 return input.map(item=>{const date=clean(item.date,10),start=clean(item.start,5),end=clean(item.end,5),location=clean(item.location,250);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(`${date}T12:00:00Z`))||new Date(`${date}T12:00:00Z`).toISOString().slice(0,10)!==date||!/^([01]\d|2[0-3]):[0-5]\d$/.test(start)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(end)||end<=start||!location)throw new Error('Each session needs a valid date, start and end time, and location. End time must be after start time.');
 return {id:randomUUID(),date,start,end,location,title:clean(item.title,120),notes:clean(item.notes,1000)};
 }).sort((a,b)=>`${a.date}T${a.start}`.localeCompare(`${b.date}T${b.start}`));
}
function unfinishedSessions(input){
 if(!Array.isArray(input)||input.length>200)throw new Error('Use up to 200 session entries per draft.');
 const limits={date:10,start:5,end:5,location:250,title:120,notes:1000};
 return input.map(item=>{const session={id:/^[a-zA-Z0-9-]{1,60}$/.test(item.id || '')?item.id:randomUUID()};for(const [field,max] of Object.entries(limits)){const value=item[field] ?? '';if(typeof value!=='string'||value.length>max)throw new Error('A draft entry is too long.');session[field]=value;}return session;});
}
function editorPosition(input,length){
 if(!input||!Number.isInteger(input.session)||input.session<0||input.session>=length||!['date','start','end','location','title','notes'].includes(input.field))return null;
 return {session:input.session,field:input.field,start:Number.isInteger(input.start)?Math.max(0,Math.min(1000,input.start)):null,end:Number.isInteger(input.end)?Math.max(0,Math.min(1000,input.end)):null};
}
export function createSchedulesHandler({database=db,verify=requireUser,now=()=>Date.now()}={}){
 return async(request,response)=>{
  response.setHeader('Cache-Control','no-store');
  if(!['GET','POST'].includes(request.method))return response.status(405).json({error:'Method not allowed.'});
  try{
   const admin=request.method==='POST'||request.query?.view==='admin';
   const user=await verify(request,admin?'admin':undefined);
   if(!user || admin&&user.admin!==true)return response.status(admin?403:401).json({error:admin?'Administrator access is required.':'Sign in to view your training schedule.'});
   if(!user.email_verified)return response.status(403).json({error:'Verify your email to view schedules.'});
   const store=database();
   const registrations=admin ? await store.collection('registrations').get() : await store.collection('registrations').where('email','==',user.email.toLowerCase()).get();
   const applications=admin ? await store.collection('programApplications').get() : await store.collection('programApplications').where('email','==',user.email.toLowerCase()).get();
   const records=[...registrations.docs.map(doc=>doc.data()).filter(item=>currentProgramRegistration(item,now())),...applications.docs.map(doc=>doc.data()).filter(item=>item.applicationType==='camps-clinics'&&item.status==='registered')];
   const recipients=key=>[...new Set(records.filter(item=>registrationProgramKey(item)===key).map(item=>clean(item.email,254).toLowerCase()).filter(email=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))].sort();
   if(request.method==='GET'){
    const allowed=admin ? schedulePrograms.map(item=>item.key) : [...new Set(records.map(registrationProgramKey).filter(Boolean))];
    const snapshots=await Promise.all(allowed.map(key=>store.collection('programSchedules').doc(key).get()));
    const schedules=snapshots.filter(doc=>doc.exists).map(doc=>{const stored=doc.data();const value=admin?stored:stored.published;if(!value)return null;return {programKey:value.programKey,programName:value.programName,sessions:value.sessions,timeZone:value.timeZone,revision:value.revision,updatedAt:value.updatedAt,...(admin?{recipientCount:recipients(value.programKey).length,publishedRevision:stored.published?.revision || null,publishedAt:stored.publishedAt || null,editorState:stored.editorState || null}:{publishedAt:stored.publishedAt})};}).filter(Boolean);
    return response.status(200).json({schedules,programs:admin?schedulePrograms.map(program=>({...program,recipientCount:recipients(program.key).length})):undefined});
   }
   const program=schedulePrograms.find(item=>item.key===request.body?.programKey);
   if(!program)return response.status(400).json({error:'Select an academy program.'});
   const ref=store.collection('programSchedules').doc(program.key);
   if(['save','draft'].includes(request.body.action)){
    let sessions;try{sessions=request.body.action==='draft'?unfinishedSessions(request.body.sessions):sessionsFrom(request.body.sessions);}catch(error){return response.status(400).json({error:error.message});}
    const schedule={programKey:program.key,programName:program.name,sessions,timeZone:SCHEDULE_TIME_ZONE,revision:randomUUID(),updatedAt:new Date(now()).toISOString(),updatedBy:user.uid,editorState:editorPosition(request.body.editorState,sessions.length)};
    await ref.set(schedule,{merge:true});return response.status(200).json({saved:true,schedule,recipientCount:recipients(program.key).length});
   }
   if(request.body.action!=='send')return response.status(400).json({error:'Choose save or send schedule.'});
   const snapshot=await ref.get();if(!snapshot.exists)return response.status(404).json({error:'Save this program schedule before sending.'});
   const schedule=snapshot.data();if(request.body.revision!==schedule.revision)return response.status(409).json({error:'The schedule changed. Reload it before sending.'});
   let completeSessions;try{completeSessions=sessionsFrom(schedule.sessions);}catch{return response.status(400).json({error:'Complete every session date, time and location before publishing. Your draft is saved.'});}
   const published={programKey:schedule.programKey,programName:schedule.programName,sessions:completeSessions,timeZone:schedule.timeZone,revision:schedule.revision,updatedAt:schedule.updatedAt};
   const publishedAt=new Date(now()).toISOString();
   await ref.update({published,publishedAt,publishedBy:user.uid});
   return response.status(200).json({published:true,recipients:recipients(program.key).length,publishedAt});
  }catch{return response.status(503).json({error:'Schedules are temporarily unavailable. Please try again.'});}
 };
}
export default createSchedulesHandler();
