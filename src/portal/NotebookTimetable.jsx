import {useState} from 'react';
import PortalIcon from './PortalIcon';
import {easternDateTime,scheduleDate,scheduleTime} from '../data/programSchedules';
const key=date=>date.toISOString().slice(0,10);
function weekDates(value){const date=new Date(`${value}T12:00:00Z`);date.setUTCDate(date.getUTCDate()-((date.getUTCDay()+6)%7));return Array.from({length:7},(_,i)=>key(new Date(date.getTime()+i*86400000)));}
function Agenda({sessions}){
 return <div className="notebook-agenda">{sessions.map(session=><article className="notebook-agenda-row" key={`${session.programKey}-${session.id}`}><time dateTime={session.date}>{scheduleDate(session.date)}</time><div><span className="notebook-program">{session.programName}</span><h3>{session.title || session.programName}</h3><p><PortalIcon name="clock" size={14}/>{scheduleTime(session.start)}–{scheduleTime(session.end)} ET</p><p><PortalIcon name="location" size={14}/>{session.location}</p>{session.notes&&<p>{session.notes}</p>}</div></article>)}{!sessions.length&&<p className="notebook-no-sessions">No sessions scheduled for this week.</p>}</div>;
}
export default function NotebookTimetable({sessions}){
 const [focus,setFocus]=useState(sessions[0]?.date || easternDateTime().slice(0,10));
 const [view,setView]=useState('week'),[program,setProgram]=useState('all');
 const days=weekDates(focus),today=easternDateTime().slice(0,10);
 const programs=[...new Map(sessions.map(session=>[session.programKey,session.programName])).entries()];
 const selected=sessions.filter(session=>program==='all'||session.programKey===program);
 const week=selected.filter(session=>session.date>=days[0]&&session.date<=days[6]);
 const next=selected[0];
 const shift=amount=>setFocus(key(new Date(new Date(`${focus}T12:00:00Z`).getTime()+amount*7*86400000)));
 return <section className="notebook-timetable" aria-label="Program training timetable">
  {next&&<div className="notebook-next"><span className="notebook-next-icon"><PortalIcon name="training" size={22}/></span><div><span className="notebook-kicker">NEXT TRAINING</span><strong>{next.programName}</strong><p>{scheduleDate(next.date)} · {scheduleTime(next.start)}–{scheduleTime(next.end)} ET</p></div></div>}
  <div className="notebook-toolbar"><div><span className="notebook-kicker">YOUR TRAINING NOTEBOOK</span><h3>{view==='week'?`Week of ${scheduleDate(days[0])}`:'All upcoming sessions'}</h3></div><div className="notebook-controls"><div className="notebook-view" aria-label="Timetable view"><button type="button" aria-pressed={view==='week'} onClick={()=>setView('week')}>Week</button><button type="button" aria-pressed={view==='agenda'} onClick={()=>setView('agenda')}>All sessions</button></div>{view==='week'&&<div className="notebook-week-buttons"><button type="button" className="portal-icon-button" aria-label="Previous week" onClick={()=>shift(-1)}><PortalIcon name="back" size={17}/></button><button type="button" className="portal-icon-button" aria-label="Next week" onClick={()=>shift(1)}><PortalIcon name="chevron" size={17}/></button></div>}</div></div>
  <div className="notebook-filter"><label>Program<select value={program} onChange={event=>setProgram(event.target.value)}><option value="all">All my programs</option>{programs.map(([value,name])=><option value={value} key={value}>{name}</option>)}</select></label><span><PortalIcon name="clock" size={13}/> All times Eastern (ET)</span></div>
  {view==='agenda'?<Agenda sessions={selected}/>:<><div className="notebook-week">{days.map(date=><div className={`notebook-day${date===today?' is-today':''}`} key={date}><header><span>{new Intl.DateTimeFormat('en-US',{weekday:'short',timeZone:'UTC'}).format(new Date(`${date}T12:00:00Z`))}</span><strong>{Number(date.slice(-2))}</strong>{date===today&&<small>Today</small>}</header><div className="notebook-day-sessions">{week.filter(session=>session.date===date).map(session=><article key={`${session.programKey}-${session.id}`}><span>{scheduleTime(session.start)}–{scheduleTime(session.end)}</span><strong>{session.title || session.programName}</strong>{session.title&&<small>{session.programName}</small>}<p><PortalIcon name="location" size={11}/>{session.location}</p></article>)}</div></div>)}</div><div className="notebook-mobile-agenda"><Agenda sessions={week}/></div></>}
 </section>;
}
