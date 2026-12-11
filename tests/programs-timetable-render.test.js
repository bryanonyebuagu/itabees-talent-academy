import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter,Routes,Route,Outlet} from 'react-router-dom';
test('program overview links to details without pricing containers, and timetable shows dates and session details',async()=>{
 const server=await createServer({server:{middlewareMode:true},appType:'custom'});
 try{
  const {default:Programs}=await server.ssrLoadModule('/src/pages/Programs.jsx');
  const html=renderToStaticMarkup(h(MemoryRouter,null,h(Programs)));
  for(const slug of ['recreational-group-training','elite-group-training','individual-training','one-on-one-mentorship','camps-and-clinics','international-experiences'])assert.ok(html.includes(`href="/programs/${slug}"`),slug);
  assert.ok(!html.includes('program-pricing-card'));assert.ok(!html.includes('href="/checkout'));assert.ok(!html.includes('href="/apply/'));assert.ok(!html.includes('$75.00'));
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
