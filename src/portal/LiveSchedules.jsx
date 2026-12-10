import useToast from "./useToast";
import NotebookTimetable from "./NotebookTimetable";
import {useEffect,useRef,useState} from 'react';
import {Link,useOutletContext} from 'react-router-dom';
import {authorizedFetch} from '../services/firebase';
import {PageHeading,Panel,EmptyState} from './PortalUI';
import PortalIcon from './PortalIcon';
import {schedulePrograms,upcomingProgramSessions} from '../data/programSchedules';

const newSession=()=>({id:crypto.randomUUID(),date:'',start:'',end:'',location:'',title:'',notes:''});
function useSchedules(admin,refresh=0,preview=false){
 const [state,setState]=useState({loading:true,schedules:[],programs:schedulePrograms,error:''});
 useEffect(()=>{if(preview)return;let active=true;
  const load=()=>authorizedFetch(`/api/portal/schedules${admin?'?view=admin':''}`).then(async response=>{const body=await response.json();if(!response.ok)throw new Error(body.error || 'Schedules are unavailable.');if(active)setState({loading:false,schedules:body.schedules,programs:body.programs || schedulePrograms,error:''});}).catch(error=>{if(active)setState(current=>({...current,loading:false,error:error.message}));});
  const visible=()=>{if(document.visibilityState==='visible')load();};load();const timer=setInterval(visible,60000);window.addEventListener('focus',visible);document.addEventListener('visibilitychange',visible);
  return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',visible);document.removeEventListener('visibilitychange',visible);};
 },[admin,refresh,preview]);
 return preview?{loading:false,schedules:[],programs:schedulePrograms,error:''}:state;
}
export function TrainingScheduleSummary({mode='member',preview=false}){
 const [retry,setRetry]=useState(0);
 const state=useSchedules(mode==='admin',retry,preview);
 const sessions=upcomingProgramSessions(state.schedules);
 return <Panel title={mode==='admin'?'Upcoming academy training':'Upcoming training'} eyebrow="TRAINING SCHEDULE" className="portal-section-gap" action={<Link className="portal-inline-link" to={mode==='admin'?'/admin/timetable':'/dashboard/schedule'}>{mode==='admin'?'Manage schedules':'Full schedule'} →</Link>}>
  {state.loading?<p role="status">Loading training schedule…</p>:state.error?<div role="alert"><p>{state.error}</p><button className="portal-button" type="button" onClick={()=>setRetry(value=>value+1)}>Try again</button></div>:sessions.length?<NotebookTimetable key={sessions[0]?.date} sessions={sessions}/>:<EmptyState title="No upcoming training scheduled" body={mode==='admin'?'Create a program schedule and publish it to registered player dashboards.':'Your registered programs’ upcoming dates and times will appear here when the academy publishes them.'}/>}
 </Panel>;
}
export default function LiveSchedules(){
 const {mode,preview}=useOutletContext();
 const notify=useToast();
 const formRef=useRef(null),cursor=useRef(null),restored=useRef(null);
 const admin=mode==='admin';
 const [refresh,setRefresh]=useState(0);
 const state=useSchedules(admin,refresh,preview);
 const [selected,setSelected]=useState(()=>{try{const saved=localStorage.getItem('itabees-schedule-program');return schedulePrograms.some(program=>program.key===saved)?saved:schedulePrograms[0].key;}catch{return schedulePrograms[0].key;}}),[draft,setDraft]=useState(null),[saved,setSaved]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState('');
 const current=state.schedules.find(schedule=>schedule.programKey===selected);
 const sessions=draft || (saved?.programKey===selected?saved.sessions:null) || current?.sessions || [];
 const record=saved?.programKey===selected?saved:current;
 const dirty=draft!==null;
 const count=state.programs.find(program=>program.key===selected)?.recipientCount || 0;
 useEffect(()=>{
  if(!admin || dirty || !current?.editorState || restored.current===current.revision || saved&&saved.revision!==current.revision)return;
  const position=current.editorState;
  const timer=requestAnimationFrame(()=>{const field=formRef.current?.querySelector(`[data-session="${position.session}"][data-field="${position.field}"]`);if(field){field.focus();if(Number.isInteger(position.start))try{field.setSelectionRange(position.start,position.end ?? position.start);}catch{/* Native date/time inputs do not support a caret. */}}restored.current=current.revision;});return()=>cancelAnimationFrame(timer);
 },[admin,current,dirty,saved]);
 const rememberCursor=event=>{const target=event.target;if(target.dataset.field)cursor.current={session:Number(target.dataset.session),field:target.dataset.field,start:target.selectionStart,end:target.selectionEnd};};
 const saveDraft=async()=>{if(preview){setError('Saving is disabled in local preview.');return;}setBusy(true);setError('');try{const response=await authorizedFetch('/api/portal/schedules',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'draft',programKey:selected,sessions,editorState:cursor.current})});const body=await response.json();if(!response.ok)throw new Error(body.error);setSaved(body.schedule);setDraft(null);setRefresh(value=>value+1);try{localStorage.setItem('itabees-schedule-program',selected);}catch{/* The draft is saved on the server even if local preferences are unavailable. */}notify({title:'Saved to drafts',description:'Your unfinished entries are saved exactly as typed.',duration:3000});}catch(error){setError(error.message);}finally{setBusy(false);}};
 const edit=(index,key,value)=>{setDraft(sessions.map((session,i)=>i===index?{...session,[key]:value}:session));setNotice('');};
 const save=async event=>{event.preventDefault();if(preview){setError('Saving is disabled in local preview.');return;}setBusy(true);setError('');setNotice('');try{const response=await authorizedFetch('/api/portal/schedules',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'save',programKey:selected,sessions})});const body=await response.json();if(!response.ok)throw new Error(body.error);setSaved(body.schedule);setDraft(null);setRefresh(value=>value+1);setNotice('Draft saved. Send to player dashboards when the schedule is ready. Players will keep seeing the previously published schedule until then.');}catch(error){setError(error.message);}finally{setBusy(false);}};
 const send=async()=>{if(preview || !record || dirty)return;setBusy(true);setError('');setNotice('');try{const response=await authorizedFetch('/api/portal/schedules',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'send',programKey:selected,revision:record.revision})});const body=await response.json();if(!response.ok)throw new Error(body.error);setNotice(`Schedule published to ${body.recipients} registered ${body.recipients===1?'family':'families'}. It is now visible in their dashboards.${body.recipients?'':' Future registered players will see it too.'}`);setRefresh(value=>value+1);}catch(error){setError(error.message);}finally{setBusy(false);}};
 const upcoming=upcomingProgramSessions(state.schedules);
 return <><PageHeading title={admin?'Program schedules':'Training schedule'} description={admin?'Set program dates, times and locations, then publish the complete timetable to registered players’ dashboards.':'Upcoming sessions for your registered programs. All times are Eastern Time.'}/>
 {admin&&<Panel title="Schedule a program"><form ref={formRef} onBlur={rememberCursor} onSubmit={save} className="schedule-editor"><label>Program<select value={selected} disabled={busy} onChange={event=>{setSelected(event.target.value);setDraft(null);setSaved(null);setNotice('');setError('');}}>{state.programs.map(program=><option key={program.key} value={program.key}>{program.name}</option>)}</select></label><p className="portal-small portal-muted">{record ? current?.publishedRevision===record.revision && !dirty ? "Published to player dashboards" : "Draft — save and send when ready" : "No schedule saved yet"}</p><p className="portal-muted portal-small">{count} registered {count===1?'family':'families'} · Eastern Time (America/New_York)</p>
 {sessions.map((session,index)=><fieldset key={session.id} className="schedule-editor-session" disabled={busy}><legend>Session {index+1}</legend><div className="schedule-editor-grid"><label>Date<input type="date" required data-session={index} data-field="date" value={session.date} onChange={event=>edit(index,'date',event.target.value)}/></label><label>Start time<input type="time" required data-session={index} data-field="start" value={session.start} onChange={event=>edit(index,'start',event.target.value)}/></label><label>End time<input type="time" required data-session={index} data-field="end" value={session.end} onChange={event=>edit(index,'end',event.target.value)}/></label><label>Location<input required maxLength="250" data-session={index} data-field="location" value={session.location} onChange={event=>edit(index,'location',event.target.value)}/></label><label>Session name (optional)<input maxLength="120" data-session={index} data-field="title" value={session.title} onChange={event=>edit(index,'title',event.target.value)}/></label><label>Notes (optional)<textarea rows="3" maxLength="1000" data-session={index} data-field="notes" value={session.notes} onChange={event=>edit(index,'notes',event.target.value)}/></label></div><button className="portal-button" type="button" disabled={busy} onClick={()=>setDraft(sessions.filter((_,i)=>i!==index))}><PortalIcon name="trash" size={15}/>Remove session</button></fieldset>)}
 <div className="schedule-editor-actions"><button className="portal-button" type="button" disabled={busy||sessions.length>=200} onClick={()=>setDraft([...sessions,newSession()])}><PortalIcon name="plus" size={16}/>Add training date</button><button className="portal-button schedule-draft-button" type="button" disabled={busy||state.loading||Boolean(state.error)} onClick={saveDraft}><PortalIcon name="edit" size={16}/>Save to drafts</button><button className="portal-button portal-button-primary" type="submit" disabled={busy||state.loading||Boolean(state.error)||!sessions.length}>{busy?'Please wait…':'Save schedule'}</button><button className="portal-button portal-button-primary" type="button" disabled={busy||state.loading||Boolean(state.error)||dirty||!record} onClick={send}><PortalIcon name="calendar" size={16}/>Send to player dashboards</button></div>{dirty&&<p className="portal-small portal-muted">Save your changes before sending.</p>}{error&&<p className="portal-error" role="alert">{error}</p>}{notice&&<p className="portal-notice-inline" role="status">{notice}</p>}
 </form></Panel>}
 <Panel title={admin?'Schedule preview':'Your training timetable'} className="portal-section-gap">{state.loading?<p role="status">Loading schedule…</p>:state.error?<div role="alert"><p>{state.error}</p><button className="portal-button" type="button" onClick={()=>setRefresh(value=>value+1)}>Try again</button></div>:upcoming.length?<NotebookTimetable key={upcoming[0]?.date} sessions={upcoming}/>:<EmptyState title="No upcoming sessions yet" body={admin?'Choose a program above and add its training dates.':'Your program schedule will appear here once the academy publishes it.'}/>}</Panel>
 </>;
}
