import { programDetails } from './programDetails.js';
import { CHECKOUT_PROGRAMS } from './checkoutPrograms.js';
export const SCHEDULE_TIME_ZONE='America/New_York';
export const schedulePrograms=programDetails.map(({slug,name})=>({key:slug,name}));
export function registrationProgramKey(registration){
 const program=CHECKOUT_PROGRAMS.find(item=>item.id===registration.programId);
 if(program?.family)return `${program.family}-group-training`;
 if(program?.id==='player-mentorship')return 'one-on-one-mentorship';
 if(program?.id?.startsWith('private-training'))return 'individual-training';
 return schedulePrograms.find(item=>item.name.toLowerCase()===String(registration.programName || '').toLowerCase())?.key || ({'private-training':'individual-training','mentorship':'one-on-one-mentorship','camps-clinics':'camps-and-clinics','international-experiences':'international-experiences'})[registration.applicationType];
}
export function currentProgramRegistration(item,now=Date.now()){
 return Boolean(item.paidAt && ['active','awaiting_admin','billing_past_due'].includes(item.status) && (!item.paidThroughAt || item.paidThroughAt>now) && (!item.accessEndsAt || Date.parse(item.accessEndsAt)>now));
}
export function easternDateTime(now=Date.now()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:SCHEDULE_TIME_ZONE,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(now)).map(item=>[item.type,item.value]));
 return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}
export const scheduleDate=value=>new Intl.DateTimeFormat('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(`${value}T12:00:00Z`));
export const scheduleTime=value=>new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZone:'UTC'}).format(new Date(`2000-01-01T${value}:00Z`));
export function upcomingProgramSessions(schedules,now=Date.now()){
 const current=easternDateTime(now);
 return schedules.flatMap(schedule=>schedule.sessions.map(session=>({...session,programName:schedule.programName,programKey:schedule.programKey}))).filter(session=>/^\d{4}-\d{2}-\d{2}$/.test(session.date)&&Number.isFinite(Date.parse(`${session.date}T12:00:00Z`))&&new Date(`${session.date}T12:00:00Z`).toISOString().slice(0,10)===session.date&&/^([01]\d|2[0-3]):[0-5]\d$/.test(session.start)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(session.end)&&session.end>session.start&&`${session.date}T${session.end}`>=current).sort((a,b)=>`${a.date}T${a.start}`.localeCompare(`${b.date}T${b.start}`));
}
