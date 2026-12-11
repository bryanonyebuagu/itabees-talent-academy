import test from 'node:test';
import assert from 'node:assert/strict';
import {createMemberDashboardHandler} from '../api/portal/me.js';
import {createServer} from 'vite';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter,Routes,Route,Outlet} from 'react-router-dom';

test('dashboard separates current and historical paid programs and excludes failed payments',async()=>{
 const entries=[
  {id:'current',status:'active',paidAt:'paid',programName:'One-on-One Mentorship'},
  {id:'pending',status:'awaiting_admin',paidAt:'paid'},
  {id:'expired',status:'active',paidAt:'paid',paidThroughAt:Date.now()-1000},
  {id:'canceled',status:'active',paidAt:'paid',accessEndsAt:'2000-01-01'},
  {id:'completed',status:'completed',paidAt:'paid'},
  {id:'failed',status:'payment_failed'},
 ];
 let status,body;
 const database=()=>({collection(name){assert.equal(name,'registrations');return {where(field,op,email){assert.deepEqual([field,op,email],['email','==','family@example.com']);return {get:async()=>({docs:entries.map(item=>({id:item.id,data:()=>({...item,createdAt:'2026-12-01'})}))})};}};}});
 await createMemberDashboardHandler({database,verify:async()=>({email:'family@example.com',email_verified:true})})({method:'GET'},{setHeader(){},status(code){status=code;return this;},json(value){body=value;}});
 assert.equal(status,200);assert.deepEqual(body.registrations.map(item=>item.id),['current','pending']);assert.deepEqual(body.pastPrograms.map(item=>item.id),['expired','canceled','completed']);assert.equal(body.pastPrograms[0].status,'ended');assert.equal(body.registrations[0].programName,'One-on-One Mentorship');
});

test('dashboard shows member catalog only to eligible members, admin compares rates, and history renders',async()=>{
 const server=await createServer({server:{middlewareMode:true},appType:'custom'});
 try{
  const {LiveOverview,LiveRates,LivePastPrograms}=await server.ssrLoadModule('/src/portal/LivePortal.jsx');
  const {ProgramAccessContext}=await server.ssrLoadModule('/src/components/ProgramAccessContext.js');
  const data={registrations:[{id:'current',programName:'One-on-One Mentorship',participantName:'Test Player',status:'active',duration:'Per session'}],pastPrograms:[{id:'past',programName:'Previous Camp',participantName:'Test Player',status:'completed',createdAt:'2026-11-01',amountCents:7500}]};
  const render=(Component,eligible,mode='member')=>renderToStaticMarkup(h(MemoryRouter,null,h(ProgramAccessContext.Provider,{value:{eligible,pending:false}},h(Routes,null,h(Route,{element:h(Outlet,{context:{data,mode}})},h(Route,{index:true,element:h(Component)}))))));
  const member=render(LiveOverview,true);assert.ok(member.includes('One-on-One Mentorship'));assert.ok(member.includes('Member Rates.'));assert.ok(member.includes('$60.00'));assert.ok(!member.includes('$75.00'));assert.ok(!member.includes('Available programs'));assert.ok(member.includes('dashboard-rates-grid'));assert.ok(member.indexOf('Upcoming training') < member.indexOf('Member Rates.'));assert.ok(!member.includes('Founding Member Promotion'));assert.ok(!member.includes('SAVE $10 PER MONTH'));assert.ok(!member.includes('registration-program-grid'));assert.ok(member.indexOf('dashboard-discount-notice') < member.indexOf('dashboard-rates-grid'));assert.ok(member.includes('/dashboard/apply/private-training'));assert.ok(member.includes('/dashboard/checkout?program=recreational-one-day'));
  const prospect=render(LiveOverview,false);assert.ok(prospect.includes('Available programs'));assert.ok(!prospect.includes('Member Rates.'));
  const admin=render(LiveRates,false,'admin');assert.ok(admin.includes('$60.00'));assert.ok(admin.includes('$75.00'));assert.ok(admin.includes('Member monthly plan'));assert.ok(admin.includes('Non-member rate'));assert.ok(admin.includes('without an active academy membership'));
  const denied=render(LiveRates,false);assert.ok(!denied.includes('$60.00'));assert.ok(denied.includes('active academy membership'));
  const {default:Register}=await server.ssrLoadModule('/src/pages/Register.jsx');const publicCatalog=render(Register,false);assert.ok(publicCatalog.includes('$75.00'));assert.ok(publicCatalog.includes('$60.00'));assert.ok(publicCatalog.includes('/apply/private-training'));assert.ok(publicCatalog.includes('/dashboard/apply/private-training'));assert.ok(publicCatalog.includes('One-on-One <span>Training</span>'));
  const {default:Checkout}=await server.ssrLoadModule('/src/pages/PaymentCheckout.jsx');const renderCheckout=(path)=>renderToStaticMarkup(h(MemoryRouter,{initialEntries:[path]},h(ProgramAccessContext.Provider,{value:{eligible:true,audience:'member',pending:false}},h(Checkout,{privateProgram:'private-training'}))));assert.ok(renderCheckout('/apply/private-training').includes('$75.00'));assert.ok(renderCheckout('/dashboard/apply/private-training').includes('$60.00'));
  const history=render(LivePastPrograms,true);assert.ok(history.includes('Previous Camp'));assert.ok(!history.includes('One-on-One Mentorship'));
 }finally{await server.close();}
});
