import { programLoginPath } from '../data/registrationNavigation';
import { ProgramAccessContext as Context, useProgramAccess } from './ProgramAccessContext';
import {useEffect,useState} from 'react';
import {onIdTokenChanged} from '@firebase/auth';
import {Link,useLocation,useNavigate,useSearchParams} from 'react-router-dom';
import {memberAuth} from '../services/firebase';
import {ProgramName} from './ProgramPricingCard';
export function ProgramAccessProvider({children}){
 const [choice,setChoice]=useState(null),[state,setState]=useState({pending:Boolean(memberAuth),eligible:false,user:null,players:[]}),[revision,setRevision]=useState(0);
 useEffect(()=>{if(!memberAuth)return;let sequence=0;const stop=onIdTokenChanged(memberAuth,async user=>{
  const current=++sequence;
  if(!user?.emailVerified){setState({pending:false,eligible:false,user,players:[]});return;}
  setState({pending:true,eligible:false,user,players:[]});
  try{const response=await fetch('/api/portal/member-rates',{headers:{Authorization:`Bearer ${await user.getIdToken()}`},cache:'no-store',signal:AbortSignal.timeout(15000)});const data=await response.json();if(!response.ok)throw new Error(data.error);if(sequence===current)setState({...data,user,pending:false});}
  catch(error){if(sequence===current)setState({pending:false,eligible:false,user,players:[],error:error.message});}
 });return()=>{sequence++;stop();};},[revision]);
 const audience=choice==='standard'?'standard':state.eligible?'member':choice==='member'?'standard':'public';
 return <Context.Provider value={{...state,choice,setChoice,audience,retry:()=>setRevision(v=>v+1)}}>{children}</Context.Provider>;
}
export function ProgramAccessGate({children}){
 const access=useProgramAccess(),navigate=useNavigate(),location=useLocation();const [params]=useSearchParams();
 const standard=access.choice==='standard'||params.get('rates')==='standard';
 if(access.pending)return <section className="program-access-gate" role="status">Checking academy membership...</section>;
 if(access.eligible||standard)return <><div className="program-rate-notice"><strong>{access.audience==='member'?'Programs & Member Rates':'Programs & Standard Rates'}</strong>{access.audience!=='member'&&<Link to="/programs">Explore Academy Membership</Link>}</div>{access.testMembership&&<p className="test-membership-notice" role="status"><strong>Test membership active.</strong> Member rates are shown for testing. Live payments are disabled for this account. No paid enrollment or subscription has been created.</p>}{children}</>;
 const signIn=()=>{access.setChoice?.('member');if(access.user)access.retry?.();else navigate(programLoginPath(location));};
 const noMembership=access.choice==='member'&&access.user;
 return <section className="program-access-gate"><p className="eyebrow">REGISTER FOR AN ITABEES PROGRAM</p><ProgramName name={noMembership?'Membership not found':'Choose your registration path'} as="h1" />
 <p>{access.error|| (noMembership?"We couldn’t find an active membership for this account.":'Does your player have an active ITABEES Talent Academy membership?')}</p>
 <div className="program-access-actions"><button className="button button-yellow" onClick={signIn} type="button">{noMembership?'Check membership again':'Yes, sign in'}</button><button className="button button-black" type="button" onClick={()=>access.setChoice?.('standard')}>{noMembership?'Continue at standard rates':'No, view standard rates'}</button></div>
 <p>Already a member? Sign in with the email you used to register your player.</p>
 {noMembership&&<div className="program-access-actions"><Link className="text-link" to={programLoginPath(location)}>Try another email</Link><Link className="text-link" to="/contact">Contact ITABEES</Link><button type="button" className="text-link" onClick={access.retry}>Retry verification</button></div>}
 <Link className="text-link" to="/programs">Explore Academy Membership</Link></section>;
}
