import {createContext,useContext} from 'react';
export const ProgramAccessContext=createContext({audience:'public',choice:null,eligible:false,pending:false,user:null,players:[]});
export function useProgramAccess(){const access=useContext(ProgramAccessContext);return {...access,audience:access.eligible?'member':'standard'};}
