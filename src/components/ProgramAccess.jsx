import { ProgramAccessContext as Context, useProgramAccess } from './ProgramAccessContext';
import {useEffect,useState} from 'react';
import {onIdTokenChanged} from '@firebase/auth';
import {memberAuth} from '../services/firebase';
export function ProgramAccessProvider({children}){
 const [choice,setChoice]=useState(null),[state,setState]=useState({pending:Boolean(memberAuth),eligible:false,user:null,players:[]}),[revision,setRevision]=useState(0);
 useEffect(()=>{if(!memberAuth)return;let sequence=0;const stop=onIdTokenChanged(memberAuth,async user=>{
  const current=++sequence;
  if(!user?.emailVerified){setState({pending:false,eligible:false,user,players:[]});return;}
  setState({pending:true,eligible:false,user,players:[]});
  try{const response=await fetch('/api/portal/member-rates',{headers:{Authorization:`Bearer ${await user.getIdToken()}`},cache:'no-store',signal:AbortSignal.timeout(15000)});const data=await response.json();if(!response.ok)throw new Error(data.error);if(sequence===current)setState({...data,user,pending:false});}
  catch(error){if(sequence===current)setState({pending:false,eligible:false,user,players:[],error:error.message});}
 });return()=>{sequence++;stop();};},[revision]);
 const audience=state.eligible?'member':'standard';
 return <Context.Provider value={{...state,choice,setChoice,audience,retry:()=>setRevision(v=>v+1)}}>{children}</Context.Provider>;
}
export function ProgramAccessGate({children}){
 const access=useProgramAccess();
 if(access.pending)return <section className="program-access-gate" role="status">Checking academy membership...</section>;
 return <>{access.testMembership&&<p className="test-membership-notice" role="status"><strong>Test membership active.</strong> Member rates are shown for testing. Live payments are disabled for this account. No paid enrollment or subscription has been created.</p>}{children}</>;
}
