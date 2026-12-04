export const REGISTRATION_FEE_CENTS = 5000;
export const FOUNDING_DEADLINE = Date.parse('2027-01-01T05:00:00Z');
export const STANDARD_RATE_START = Date.parse('2028-01-01T05:00:00Z');
export const membershipBenefits = [
  ['Weekly supplemental group training', 'Keep playing with your current team while getting extra reps in Recreational or Elite group training.'],
  ['Technical skill development', 'Work on first touch, ball control, dribbling, passing, and finishing, then practice those skills in game situations.'],
  ['Member pricing on private training', 'Save on individual sessions tailored to the skills your player wants to improve.'],
  ['Member pricing on one-on-one mentorship', 'Save on sessions with current or former professional soccer players.'],
  ['Member pricing on camps and clinics', 'Active members pay reduced rates when registering for ITABEES camps and clinics. Event-specific member and standard rates will be shown when confirmed.'],
];
export const kitRefundPolicy = 'A one-time $50 registration fee per player is due at enrollment and includes a training jersey, shorts, and socks. If you cancel before ITABEES orders or issues your player’s training kit, we’ll refund the full $50. Once the kit has been ordered or issued, the registration fee is nonrefundable. If you cancel after the kit is ordered, you can still pick it up when it’s ready. If ITABEES cancels your player’s enrollment before their first scheduled training session, we’ll refund the full $50 registration fee. This policy applies to the registration fee and training kit. Monthly tuition and automatic payments are covered by the membership cancellation policy. Contact info@itabeestalentacademy.com to request an eligible refund.';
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
