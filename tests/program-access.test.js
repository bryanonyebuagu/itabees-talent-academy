import test from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import {createElement as h} from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {MemoryRouter} from 'react-router-dom';
test('registration opens without a membership question and rates follow verified eligibility',async()=>{
 const server=await createServer({server:{middlewareMode:true},appType:'custom'});
 try{
  const {ProgramAccessGate}=await server.ssrLoadModule('/src/components/ProgramAccess.jsx');const {ProgramAccessContext}=await server.ssrLoadModule('/src/components/ProgramAccessContext.js');const {default:Card}=await server.ssrLoadModule('/src/components/SessionProgramCard.jsx');
  const render=(context,path,child)=>renderToStaticMarkup(h(MemoryRouter,{initialEntries:[path]},h(ProgramAccessContext.Provider,{value:context},h(ProgramAccessGate,null,child))));
  const guest={pending:false,eligible:false,audience:'public',user:null,choice:null};
  const blocked=render(guest,'/apply/private-training?rates=member',h('p',null,'PRIVATE FORM'));assert.ok(!blocked.includes('Does your player have an active'));assert.ok(blocked.includes('PRIVATE FORM'));
  const forged=render(guest,'/apply/private-training?rates=member',h(Card,{type:'private-training'}));assert.ok(forged.includes('$75.00'));assert.ok(!forged.includes('$60.00'));
  const member=render({...guest,eligible:true,audience:'member'},'/apply/private-training',h(Card,{type:'private-training',audience:'member'}));assert.ok(member.includes('$60.00'));assert.ok(!member.includes('$75.00'));
  const standard=render(guest,'/apply/private-training?rates=standard',h(Card,{type:'private-training'}));assert.ok(standard.includes('$75.00'));assert.ok(!standard.includes('$60.00'));
  const missing=render({...guest,user:{email:'family@example.com'},choice:'member'},'/register',h('p',null,'PRIVATE FORM'));assert.ok(!missing.includes('We couldn'));assert.ok(missing.includes('PRIVATE FORM'));
 }finally{await server.close();}
});
