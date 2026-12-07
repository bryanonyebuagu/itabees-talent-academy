export const REGISTRATION_FEE_CENTS = 6000;
export const FOUNDING_DEADLINE = Date.parse('2027-01-16T05:00:00Z');
export const STANDARD_RATE_START = Date.parse('2028-01-01T05:00:00Z');
export const membershipBenefits = [
  ['Recreational Group Training', 'Member monthly plans for players building confidence, improving fundamentals, and enjoying the game.', '/programs/recreational-group-training'],
  ['Elite Group Training', 'Member monthly plans for competitive players developing their technique and decision-making.', '/programs/elite-group-training'],
  ['Individual Training', 'Discounted member rates on personalized one-on-one soccer training.', '/programs/individual-training'],
  ['One-on-one Mentorship', 'Discounted member rates on guidance from current or former professional soccer players.', '/programs/one-on-one-mentorship'],
  ['Camps and Clinics', 'Member discounts on academy camps and clinics. Rates are published with each event.', '/programs/camps-and-clinics'],
  ['International Soccer & Cultural Experiences', 'Member discounts on international soccer and cultural experiences. Rates are shared with each confirmed trip.', '/programs/international-experiences'],
];
export const kitRefundPolicy = 'A one-time $60 registration fee per player is due at enrollment and includes a training jersey, shorts, and socks. If you cancel before ITABEES orders or issues your player’s training kit, we’ll refund the full $60. Once the kit has been ordered or issued, the registration fee is nonrefundable. If you cancel after the kit is ordered, you can still pick it up when it’s ready. If ITABEES cancels your player’s enrollment before their first scheduled training session, we’ll refund the full $60 registration fee. This policy applies to the registration fee and training kit. Monthly tuition and automatic payments are covered by the membership cancellation policy. Contact info@itabeestalentacademy.com to request an eligible refund.';
export const cancellationPolicy = 'You can cancel your membership online anytime before your next scheduled charge. Your player can continue training through the end of the period you’ve already paid for. After that, automatic monthly payments will stop. Contact the academy separately about any eligible registration fee refund.';
export function easternMonthStart(year, month) {
  const utc = Date.UTC(year, month - 1, 1);
  const zone = new Intl.DateTimeFormat('en-US', { timeZone:'America/New_York', timeZoneName:'shortOffset' }).formatToParts(new Date(utc + 12*3600000)).find(p=>p.type==='timeZoneName').value;
  const hours = Number(zone.match(/GMT([+-]\d+)/)?.[1] || 0);
  return utc - hours*3600000;
}
export function groupBillingQuote(program, { now = Date.now(), sibling = false } = {}) {
  const date = new Date(now);
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone:'America/New_York',year:'numeric',month:'numeric'}).formatToParts(date).map(p=>[p.type,p.value]));
  const year = Math.max(2027,Number(parts.year));
  const month = Number(parts.year)<2027 ? 1 : Number(parts.month);
  const founding = now < FOUNDING_DEADLINE;
  const siblingDiscountCents = sibling ? 1000 : 0;
  const standardMonthlyCents = program.amountCents - siblingDiscountCents;
  const monthlyCents = standardMonthlyCents - (founding ? 1000 : 0);
  const firstBillingAt = easternMonthStart(month===12 ? year+1 : year, month===12 ? 1 : month+1);
  return { version:2, registrationFeeCents:REGISTRATION_FEE_CENTS, tuitionCents:monthlyCents, monthlyCents, standardMonthlyCents, siblingDiscountCents, founding, foundingDiscountCents:founding?1000:0, standardRateAt:founding?STANDARD_RATE_START:null, coveredMonth:`${year}-${String(month).padStart(2,'0')}`, firstBillingAt, paidThroughAt:firstBillingAt-1, amountCents:REGISTRATION_FEE_CENTS+monthlyCents };
}
export const billingDate = millis => new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',month:'long',day:'numeric',year:'numeric'}).format(new Date(millis));
export function paidMonthEnd(periodEndSeconds) {
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'numeric'}).formatToParts(new Date(periodEndSeconds*1000)).map(p=>[p.type,p.value]));
  return easternMonthStart(Number(parts.year),Number(parts.month))-1;
}

export const billingMonth = value => new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'long',year:'numeric'}).format(new Date(`${value}-15T12:00:00Z`));
