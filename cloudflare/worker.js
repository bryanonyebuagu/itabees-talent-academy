import {serveSite} from './seo.js';
import schedules from '../api/portal/schedules.js';
import memberRates from '../api/portal/member-rates.js';
import profile from '../api/portal/profile.js';
import unsubscribe from '../api/portal/unsubscribe.js';
import { sendProgramReminders } from '../api/_lib/program-reminders.js';
import { dispatchApi } from './adapter.js';
import assistance from '../api/assistance.js';
import newsletter from '../api/newsletter.js';
import createPayment from '../api/payments/create.js';
import paymentStatus from '../api/payments/status.js';
import webhook from '../api/payments/webhook.js';
import admin from '../api/portal/admin.js';
import approve from '../api/portal/approve.js';
import billing from '../api/portal/billing.js';
import me from '../api/portal/me.js';
import reply from '../api/portal/reply.js';
import setupLogin from '../api/portal/setup-login.js';
import support from '../api/portal/support.js';

const routes = new Map([
  ['/api/portal/schedules',schedules],
  ['/api/portal/member-rates',memberRates],
  ['/api/portal/profile',profile],['/api/portal/unsubscribe',unsubscribe],
  ['/api/assistance',assistance],['/api/applications',assistance],['/api/newsletter',newsletter],
  ['/api/payments/create',createPayment],['/api/payments/status',paymentStatus],['/api/payments/webhook',webhook],
  ['/api/portal/admin',admin],['/api/portal/approve',approve],['/api/portal/billing',billing],['/api/portal/me',me],
  ['/api/portal/reply',reply],['/api/portal/setup-login',setupLogin],['/api/portal/support',support],
]);
export default {
  async scheduled(controller,env,ctx) {ctx.waitUntil(sendProgramReminders());},
  async fetch(request,env) {
    const path=new URL(request.url).pathname.replace(/\/$/,'');
    if(path==='/api/health') return Response.json({status:'ok',hosting:'cloudflare',version:1},{headers:{'Cache-Control':'no-store'}});
    if(path.startsWith('/api/')) {
      const handler=routes.get(path);
      if(!handler) return Response.json({error:'API route not found.'},{status:404,headers:{'Cache-Control':'no-store'}});
      return dispatchApi(request,handler,{rawBody:path==='/api/payments/webhook'});
    }
    return serveSite(request,env);
  },
};
