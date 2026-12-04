import { paidMonthEnd } from "../../src/data/membership.js";
export async function cancelMembership({ database, stripe, registrationId, email, now = Date.now() }) {
  if (!/^pi_[A-Za-z0-9]+$/.test(registrationId)) throw Object.assign(new Error('Choose a valid player membership.'),{statusCode:400});
  const ref=database.collection('registrations').doc(registrationId), item=(await ref.get()).data();
  if (!item || item.email!==email || item.duration!=='Monthly' || !item.paidAt) throw Object.assign(new Error('Membership not found.'),{statusCode:404});
  if (item.cancelRequestedAt) return item;
  let accessEndsAt, subscriptionId=item.subscriptionId;
  if (item.scheduleId) {
    const schedule=await stripe.subscriptionSchedules.retrieve(item.scheduleId);
    if (schedule.status==='not_started') {
      await stripe.subscriptionSchedules.cancel(schedule.id,{}, {idempotencyKey:`cancel-${registrationId}`});
      accessEndsAt=new Date(item.billing.paidThroughAt).toISOString();
    } else {
      subscriptionId=subscriptionId || schedule.subscription || schedule.released_subscription;
      if (schedule.status==='active') await stripe.subscriptionSchedules.release(schedule.id,{}, {idempotencyKey:`release-${registrationId}`});
    }
  }
  if (!accessEndsAt && subscriptionId) {
    const subscription=await stripe.subscriptions.retrieve(subscriptionId);
    if (subscription.status==='canceled') accessEndsAt=new Date((subscription.ended_at || now/1000)*1000).toISOString();
    else {
      const canceled=await stripe.subscriptions.update(subscriptionId,{cancel_at_period_end:true},{idempotencyKey:`cancel-at-end-${registrationId}`});
      const end=canceled.current_period_end || canceled.items?.data?.[0]?.current_period_end;
      if (!end) throw new Error('Stripe did not return the final paid period. Contact academy support.');
      accessEndsAt=new Date(item.billing ? paidMonthEnd(end) : end*1000-1).toISOString();
    }
  }
  if (!accessEndsAt) throw new Error('Membership cancellation could not be confirmed. Contact academy support.');
  const update={cancelRequestedAt:new Date(now).toISOString(),accessEndsAt,billingStatus:'cancellation_scheduled',...(subscriptionId?{subscriptionId}:{})};
  await ref.update(update);
  return {...item,...update};
}
