import test from 'node:test';
import assert from 'node:assert/strict';
import {createSchedulesHandler} from '../api/portal/schedules.js';
import {upcomingProgramSessions,registrationProgramKey} from '../src/data/programSchedules.js';
const now=Date.parse('2026-12-11T03:00:00Z');
function fixture(){
 const values=new Map();
 const database={collection(name){return {doc(id){const path=`${name}/${id}`;return {get:async()=>({exists:values.has(path),data:()=>values.get(path)}),set:async(value,options)=>values.set(path,options?.merge?{...values.get(path),...value}:value),update:async(value)=>values.set(path,{...values.get(path),...value})};},get:async()=>({docs:[...values].filter(([key])=>key.startsWith(name+'/')).map(([,value])=>({data:()=>value}))}),where(field,operator,value){assert.equal(operator,'==');return {get:async()=>({docs:[...values].filter(([key,item])=>key.startsWith(name+'/')&&item[field]===value).map(([,item])=>({data:()=>item}))})};}};}};
 const call=async(user,method,body,query)=>{let status,result;const handler=createSchedulesHandler({database:()=>database,now:()=>now,verify:async(request,role)=>role==='admin'&&!user?.admin?null:user});await handler({method,body,query},{setHeader(){},status(code){status=code;return this;},json(value){result=value;}});return {status,body:result};};
 return {values,call};
}
const admin={uid:'admin',email:'admin@example.com',email_verified:true,admin:true},family={uid:'family',email:'family@example.com',email_verified:true};
const session={date:'2026-12-12',start:'16:00',end:'17:00',location:'Academy field',title:'Ball control',notes:'Bring water.'};
function registrations(values){for(const [id,patch] of [['one',{}],['duplicate',{}],['other',{email:'other@example.com',programId:'elite-one-day'}],['failed',{email:'failed@example.com',paidAt:null}],['expired',{email:'expired@example.com',paidThroughAt:now-1}]])values.set('registrations/'+id,{email:family.email,programId:'recreational-one-day',status:'active',paidAt:'paid',...patch});}

test('schedule publishing is admin-only and dates are validated before writing',async()=>{
 const {values,call}=fixture();
 assert.equal((await call(null,'GET')).status,401);
 assert.equal((await call(family,'POST',{action:'save'})).status,403);
 assert.equal((await call(family,'GET',null,{view:'admin'})).status,403);
 assert.equal((await call({...family,email_verified:false},'GET')).status,403);
 for(const patch of [{date:'2026-02-30'},{end:'15:00'},{start:'25:00'},{location:''}])assert.equal((await call(admin,'POST',{action:'save',programKey:'recreational-group-training',sessions:[{...session,...patch}]})).status,400);
 assert.equal(values.size,0);
});

test('drafts stay private; publishing reaches only currently registered families without sending email',async()=>{
 const {values,call}=fixture();registrations(values);
 const saved=await call(admin,'POST',{action:'save',programKey:'recreational-group-training',sessions:[session]});assert.equal(saved.status,200);
 assert.equal((await call(family,'GET')).body.schedules.length,0);
 const revision=saved.body.schedule.revision;
 const published=await call(admin,'POST',{action:'send',programKey:'recreational-group-training',revision});assert.equal(published.status,200);assert.equal(published.body.recipients,1);
 const member=await call(family,'GET');assert.equal(member.body.schedules.length,1);assert.equal(member.body.schedules[0].sessions[0].start,'16:00');assert.equal(member.body.schedules[0].programName,'Recreational Group Training');assert.equal(member.body.schedules[0].updatedBy,undefined);
 assert.equal((await call({...family,email:'other@example.com'},'GET')).body.schedules.length,0);
 assert.equal((await call({...family,email:'failed@example.com'},'GET')).body.schedules.length,0);
 assert.equal((await call({...family,email:'expired@example.com'},'GET')).body.schedules.length,0);
 const edited=await call(admin,'POST',{action:'save',programKey:'recreational-group-training',sessions:[{...session,start:'18:00',end:'19:00'}]});
 assert.equal((await call(family,'GET')).body.schedules[0].sessions[0].start,'16:00');
 assert.equal((await call(admin,'POST',{action:'send',programKey:'recreational-group-training',revision})).status,409);
 await call(admin,'POST',{action:'send',programKey:'recreational-group-training',revision:edited.body.schedule.revision});
 assert.equal((await call(family,'GET')).body.schedules[0].sessions[0].start,'18:00');
});

test('training sessions use Eastern time and match group frequencies to the same program',()=>{
 const records=[{programKey:'recreational-group-training',programName:'Recreational',sessions:[{...session,id:'ended',date:'2026-12-10',start:'20:00',end:'21:00'},{...session,id:'upcoming',date:'2026-12-10',start:'22:00',end:'23:00'},{...session,id:'next'}]}];
 assert.deepEqual(upcomingProgramSessions(records,now).map(item=>item.id),['upcoming','next']);
 assert.equal(registrationProgramKey({programId:'recreational-two-days'}),'recreational-group-training');assert.equal(registrationProgramKey({programId:'recreational-single-session'}),'recreational-group-training');
});

test('confirmed camp registrations receive their timetable while waitlisted families do not',async()=>{
 const {values,call}=fixture();
 values.set('programApplications/camp',{email:family.email,applicationType:'camps-clinics',status:'registered'});
 values.set('programApplications/waitlist',{email:'waitlist@example.com',applicationType:'camps-clinics',status:'waitlisted'});
 const saved=await call(admin,'POST',{action:'save',programKey:'camps-and-clinics',sessions:[session]});
 const published=await call(admin,'POST',{action:'send',programKey:'camps-and-clinics',revision:saved.body.schedule.revision});
 assert.equal(published.body.recipients,1);assert.equal((await call(family,'GET')).body.schedules.length,1);
 assert.equal((await call({...family,email:'waitlist@example.com'},'GET')).body.schedules.length,0);
});

test('unfinished drafts preserve exact text and editing position without changing a published timetable',async()=>{
 const {values,call}=fixture();registrations(values);
 const initial=await call(admin,'POST',{action:'save',programKey:'recreational-group-training',sessions:[session]});
 await call(admin,'POST',{action:'send',programKey:'recreational-group-training',revision:initial.body.schedule.revision});
 const unfinished={id:'draft-entry',date:'',start:'',end:'',location:'',title:'  Draft title  ',notes:'  First line\nSecond line unfinished...  '};
 const editorState={session:0,field:'notes',start:25,end:25};
 const result=await call(admin,'POST',{action:'draft',programKey:'recreational-group-training',sessions:[unfinished],editorState});
 assert.equal(result.status,200);assert.deepEqual(result.body.schedule.sessions,[unfinished]);assert.deepEqual(result.body.schedule.editorState,editorState);
 const reloaded=await call(admin,'GET',null,{view:'admin'});assert.deepEqual(reloaded.body.schedules[0].sessions,[unfinished]);assert.deepEqual(reloaded.body.schedules[0].editorState,editorState);
 assert.equal((await call(family,'GET')).body.schedules[0].sessions[0].title,session.title);
 assert.equal((await call(admin,'POST',{action:'send',programKey:'recreational-group-training',revision:result.body.schedule.revision})).status,400);
 assert.equal((await call(family,'GET')).body.schedules[0].sessions[0].title,session.title);
 assert.deepEqual(upcomingProgramSessions(reloaded.body.schedules,now),[]);
});
