import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter,Routes,Route,Outlet} from 'react-router-dom';
test('public programs expose every application and non-member rate, and timetable shows dates and session details',async()=>{
 const server=await createServer({server:{middlewareMode:true},appType:'custom'});
 try{
  const {default:Programs}=await server.ssrLoadModule('/src/pages/Programs.jsx');
  const html=renderToStaticMarkup(h(MemoryRouter,null,h(Programs)));
  for(const link of ['/checkout?program=recreational-single-session','/checkout?program=elite-single-session','/apply/private-training','/apply/mentorship?program=player-mentorship','/apply/camps-clinics','/apply/international-experiences'])assert.ok(html.includes(`href="${link}"`),link);
  for(const price of ['$25.00','$35.00','$75.00'])assert.ok(html.includes(price));assert.ok(!html.includes('$60.00'));
  const {default:Editor}=await server.ssrLoadModule('/src/portal/LiveSchedules.jsx');
  const {ToastProvider}=await server.ssrLoadModule('/src/portal/ToastProvider.jsx');
  const editor=renderToStaticMarkup(h(MemoryRouter,null,h(ToastProvider,null,h(Routes,null,h(Route,{element:h(Outlet,{context:{mode:'admin',preview:true}})},h(Route,{index:true,element:h(Editor)}))))));
  assert.ok(editor.includes('Save to drafts'));assert.ok(!editor.includes('Save schedule'));assert.ok(editor.includes('Add training date'));assert.ok(editor.includes('schedule-heading-accent'));
  const {default:Picker}=await server.ssrLoadModule('/src/portal/SchedulePicker.jsx');
  const picker=renderToStaticMarkup(h(Picker,{kind:'date',value:'2030-01-08',label:'Date',onChange(){}}));assert.ok(picker.includes('schedule-picker-trigger'));assert.ok(!picker.includes('type="date"'));
  const {default:Timetable}=await server.ssrLoadModule('/src/portal/NotebookTimetable.jsx');
  const timetable=renderToStaticMarkup(h(Timetable,{sessions:[{id:'training',programKey:'elite-group-training',programName:'Elite Group Training',title:'Ball control',date:'2030-01-08',start:'16:00',end:'17:00',location:'Academy field',notes:'Bring water.'}]}));
  for(const text of ['Elite Group Training','Ball control','4:00 PM','Academy field','Eastern (ET)','notebook-week','notebook-mobile-agenda','All sessions'])assert.ok(timetable.includes(text),text);
 }finally{await server.close();}
});
