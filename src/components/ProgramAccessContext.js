import {createContext,useContext} from 'react';
import {useSearchParams} from 'react-router-dom';
export const ProgramAccessContext=createContext({audience:'public',choice:null,eligible:false,pending:false,user:null,players:[]});
export function useProgramAccess(){const access=useContext(ProgramAccessContext);const [params]=useSearchParams();return params.get('rates')==='standard'?{...access,audience:'standard'}:access;}
