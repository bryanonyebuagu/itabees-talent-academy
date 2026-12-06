import { randomUUID } from 'node:crypto';

export class RestTimestamp {
  constructor(value) { this.value=value; }
  toMillis() { return Date.parse(this.value); }
  toDate() { return new Date(this.value); }
  toJSON() { return this.value; }
}
export function encodeValue(value) {
  if(value===null) return {nullValue:null};
  if(typeof value==='string') return {stringValue:value};
  if(typeof value==='boolean') return {booleanValue:value};
  if(typeof value==='number' && Number.isFinite(value)) return Number.isSafeInteger(value)?{integerValue:String(value)}:{doubleValue:value};
  if(value instanceof Date) return {timestampValue:value.toISOString()};
  if(value instanceof RestTimestamp) return {timestampValue:value.value};
  if(Array.isArray(value)) return {arrayValue:{values:value.map(encodeValue)}};
  if(value && Object.getPrototypeOf(value)===Object.prototype) return {mapValue:{fields:encodeFields(value)}};
  throw new Error('Unsupported Firestore field value.');
}
export function encodeFields(value) { return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,encodeValue(item)])); }
export function decodeValue(value) {
  if('nullValue' in value) return null;
  if('stringValue' in value) return value.stringValue;
  if('booleanValue' in value) return value.booleanValue;
  if('integerValue' in value) return Number(value.integerValue);
  if('doubleValue' in value) return Number(value.doubleValue);
  if('timestampValue' in value) return new RestTimestamp(value.timestampValue);
  if('arrayValue' in value) return (value.arrayValue.values || []).map(decodeValue);
  if('mapValue' in value) return decodeFields(value.mapValue.fields || {});
  throw new Error('Unsupported Firestore response value.');
}
export function decodeFields(fields) { return Object.fromEntries(Object.entries(fields).map(([key,value])=>[key,decodeValue(value)])); }
const fieldPath = key => /^[A-Za-z_][A-Za-z_0-9]*$/.test(key)?key:'`'+key.replace(/\\/g,'\\\\').replace(/`/g,'\\`')+'`';
function mergeFields(value,prefix='') {
  return Object.entries(value).flatMap(([key,item])=>{
    const path=prefix?`${prefix}.${fieldPath(key)}`:fieldPath(key);
    return item && Object.getPrototypeOf(item)===Object.prototype && Object.keys(item).length ? mergeFields(item,path) : [path];
  });
}
function validPath(path,document) {
  const parts=String(path).split('/');
  if(parts.some(part=>!part || part==='.' || part==='..') || parts.length%2!==(document?0:1)) throw new Error('Invalid Firestore path.');
  return parts.join('/');
}

// A small adapter for the Firestore operations this application uses. Firestore's
// REST transactions enforce the same server-side preconditions and atomic commits;
// credentials and all customer records stay in the existing Firebase project.
export function createFirestoreRest({projectId,accessToken,fetcher=fetch}) {
  if(!projectId) throw new Error('Firebase project is required.');
  const root=`projects/${projectId}/databases/(default)/documents`;
  const name=path=>`${root}/${path}`;
  const snapshot=(ref,document)=>({id:ref.id,ref,exists:Boolean(document),data:()=>document?decodeFields(document.fields || {}):undefined});
  async function call(path,body,method=body===undefined?'GET':'POST') {
    const token=await accessToken();
    const response=await fetcher(`https://firestore.googleapis.com/v1/${path}`,{method,headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
    const data=await response.json();
    if(!response.ok) {
      const error=new Error(data.error?.message || 'Firestore request failed.');
      error.code=data.error?.status || String(response.status);throw error;
    }
    return data;
  }
  function write(ref,value,kind,merge=false) {
    const update={name:name(ref.path),fields:encodeFields(value)};
    return {update,...(kind==='update'?{updateMask:{fieldPaths:Object.keys(value).map(fieldPath)},currentDocument:{exists:true}}:kind==='create'?{currentDocument:{exists:false}}:merge?{updateMask:{fieldPaths:mergeFields(value)}}:{})};
  }
  async function read(ref,transaction) {
    try {
      const data=await call(`${name(ref.path).split('/').map(encodeURIComponent).join('/')}${transaction?`?transaction=${encodeURIComponent(transaction)}`:''}`);
      return snapshot(ref,data);
    } catch(error) { if(error.code==='NOT_FOUND') return snapshot(ref,null);throw error; }
  }
  function doc(path) {
    path=validPath(path,true);
    const ref={path,id:path.split('/').at(-1),
      get:()=>read(ref),
      set:(value,options={})=>call(`${root}:commit`,{writes:[write(ref,value,'set',options.merge===true)]}),
      create:value=>call(`${root}:commit`,{writes:[write(ref,value,'create')]}),
      update:value=>call(`${root}:commit`,{writes:[write(ref,value,'update')]}),
    };
    return ref;
  }
  function collection(path,filters=[],ordering=[],count) {
    path=validPath(path,false);
    const query={
      doc:(id=randomUUID().replaceAll('-',''))=>doc(`${path}/${id}`),
      where:(field,operator,value)=>{
        if(operator!=='==') throw new Error('Unsupported Firestore query operator.');
        return collection(path,[...filters,{fieldFilter:{field:{fieldPath:field},op:'EQUAL',value:encodeValue(value)}}],ordering,count);
      },
      orderBy:(field,direction='asc')=>collection(path,filters,[...ordering,{field:{fieldPath:field},direction:direction==='desc'?'DESCENDING':'ASCENDING'}],count),
      limit:value=>{
        if(!Number.isSafeInteger(value) || value<1) throw new Error('Invalid Firestore query limit.');
        return collection(path,filters,ordering,value);
      },
      get:async()=>{
        const parts=path.split('/'),collectionId=parts.pop();
        const parent=parts.length?`${root}/${parts.join('/')}`:root;
        const structuredQuery={from:[{collectionId}],...(filters.length?{where:filters.length===1?filters[0]:{compositeFilter:{op:'AND',filters}}}:{}),...(ordering.length?{orderBy:ordering}:{}),...(count?{limit:count}:{})};
        const result=await call(`${parent}:runQuery`,{structuredQuery});
        const docs=result.filter(item=>item.document).map(item=>snapshot(doc(item.document.name.slice(root.length+1)),item.document));
        return {docs,empty:docs.length===0,size:docs.length};
      },
    };
    return query;
  }
  return {
    collection,
    async runTransaction(callback) {
      let previous;
      for(let attempt=0;attempt<5;attempt++) {
        const {transaction}=await call(`${root}:beginTransaction`,{options:{readWrite:{...(previous?{retryTransaction:previous}:{})}}});
        const writes=[];
        const tx={
          get:ref=>{if(writes.length) throw new Error('Firestore transaction reads must precede writes.');return read(ref,transaction);},
          set:(ref,value,options={})=>{writes.push(write(ref,value,'set',options.merge===true));return tx;},
          create:(ref,value)=>{writes.push(write(ref,value,'create'));return tx;},
          update:(ref,value)=>{writes.push(write(ref,value,'update'));return tx;},
        };
        try {
          const result=await callback(tx);
          await call(`${root}:commit`,{transaction,writes});
          return result;
        } catch(error) {
          await call(`${root}:rollback`,{transaction}).catch(()=>{});
          if(error.code!=='ABORTED' || attempt===4) throw error;
          previous=transaction;
          await new Promise(resolve=>setTimeout(resolve,10*(attempt+1)));
        }
      }
    },
  };
}
