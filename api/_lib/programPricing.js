import { requireUser } from './firebase.js';
import { CHECKOUT_PROGRAMS, resolveGroupProgram } from '../../src/data/checkoutPrograms.js';

export async function privatePricing(database) {
  const saved = (await database.collection('academySettings').doc('pricing').get()).data() || {};
  const amount = Number(saved.mentorshipMemberRateCents ?? process.env.MENTORSHIP_MEMBER_RATE_CENTS ?? 6000);
  return { mentorshipMemberRateCents: Number.isSafeInteger(amount) && amount >= 200 && amount <= 7500 ? amount : 6000, mentorshipCheckoutConfirmed: saved.mentorshipCheckoutConfirmed === true, privateMemberRateCents:6000, standardRateCents:7500 };
}
export async function verifyPlayerMembership({ request, database, stripe, registration, userProvider = requireUser }) {
  const user = await userProvider(request);
  if (!user?.email_verified || user.email?.toLowerCase() !== registration.email) throw Object.assign(new Error('Sign in with the verified account for this player\'s active membership to use the member rate.'),{statusCode:403});
  const candidates = await database.collection('registrations').where('email','==',registration.email).get();
  const sameName = value => String(value || '').trim().replace(/\s+/g,' ').toLowerCase();
  for (const doc of candidates.docs) {
    const record = doc.data();
    if (record.status !== 'active' || !record.paidAt || !record.approvedAt || (!record.subscriptionId && !record.scheduleId) || sameName(record.participantName) !== sameName(registration.participantName) || record.birthDate !== registration.birthDate) continue;
    if (record.accessEndsAt && Date.parse(record.accessEndsAt)<Date.now()) continue;
    if (record.scheduleId && record.paidThroughAt>Date.now()) {
      const schedule=await stripe.subscriptionSchedules.retrieve(record.scheduleId);
      if (['not_started','active'].includes(schedule.status) || record.cancelRequestedAt) return {verified:true,membershipId:doc.id,uid:user.uid};
    }
    if (!record.subscriptionId) continue;
    const subscription = await stripe.subscriptions.retrieve(record.subscriptionId);
    if (subscription.status === 'active') return { verified:true, membershipId:doc.id, uid:user.uid };
  }
  throw Object.assign(new Error('An active paid membership for this player could not be verified. Select No for the standard rate or contact the academy.'),{statusCode:403});
}
export async function programQuote({ programId, input, registration, database, stripe, request, userProvider = requireUser, pricingProvider = privatePricing }) {
  const base = CHECKOUT_PROGRAMS.find(program => program.id === programId);
  if (!base) throw new Error('Choose a valid program.');
  if (base.duration === 'Monthly') {
    const program = resolveGroupProgram(programId,input.frequency);
    return { program, amountCents:program.amountCents, standardAmountCents:program.amountCents, memberDiscountCents:0, membershipVerified:false, sessionLabel:`${program.daysPerWeek} ${program.daysPerWeek===1?'day':'days'} per week` };
  }
  if (base.billingMode === 'single-session') return { program:base, amountCents:base.amountCents, standardAmountCents:base.amountCents, memberDiscountCents:0, membershipVerified:false, sessionLabel:'Single group training session' };
  const mentorship = base.id === 'player-mentorship';
  const pricing = await pricingProvider(database);
  if (mentorship && !pricing.mentorshipCheckoutConfirmed) throw Object.assign(new Error('Mentorship checkout is awaiting academy confirmation of the member rate. Please contact the academy.'),{statusCode:409});
  if (!['Yes','No'].includes(input.currentMember)) throw new Error('Answer whether you are currently an ITABEES Talent Academy member.');
  const proof = input.currentMember === 'Yes' ? await verifyPlayerMembership({request,database,stripe,registration,userProvider}) : null;
  const amountCents = proof ? mentorship ? pricing.mentorshipMemberRateCents : pricing.privateMemberRateCents : pricing.standardRateCents;
  const program = CHECKOUT_PROGRAMS.find(item=>item.id === (mentorship ? 'player-mentorship' : proof ? 'private-training-member' : 'private-training-nonmember'));
  return { program, amountCents, standardAmountCents:pricing.standardRateCents, memberDiscountCents:pricing.standardRateCents-amountCents, membershipVerified:Boolean(proof), sessionLabel:mentorship?'30-minute session':'60-minute session' };
}
