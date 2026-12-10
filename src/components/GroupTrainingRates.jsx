import { useProgramAccess } from './ProgramAccessContext';
import { FoundingOffer, MemberDiscountNotice } from './MembershipBenefits';
import { Link } from 'react-router-dom';
import ArrowUpRight from './ArrowUpRight';
import { ProgramName } from './ProgramPricingCard';
import useMembershipClock from './useMembershipClock';
import { CHECKOUT_PROGRAMS, formatCheckoutAmount } from '../data/checkoutPrograms';
import { groupBillingQuote } from '../data/membership';

export default function GroupTrainingRates({ family, showMemberNotice = true, showProgramName = false }) {
  const {audience}=useProgramAccess();
  const now = useMembershipClock();
  const plans = CHECKOUT_PROGRAMS.filter(program => program.family === family && program.duration === 'Monthly');
  return <section className="group-training-rates" aria-label="Group training rates">
    {showProgramName && <ProgramName name={family === 'elite' ? 'Elite Group Training' : 'Recreational Group Training'} as="h2" />}
    <p className="eyebrow">GROUP TRAINING RATES</p>
    {showMemberNotice && <><MemberDiscountNotice /><FoundingOffer /></>}
    <ProgramName name="Choose your weekly training frequency" as="h2" />
    <p>Select a monthly membership below to continue to the player application.</p>
    <div className={`registration-program-grid training-rate-grid${audience==='member'?' member-rate-grid':''}`}>
      {plans.map(program => {
        const quote = groupBillingQuote(program, { now });
        return <article className="program-pricing-card" key={program.id}>
          <p className="eyebrow">MONTHLY MEMBERSHIP</p>
          <ProgramName name={`${program.daysPerWeek} ${program.daysPerWeek === 1 ? 'session' : 'sessions'} each week`} />
          <div className="program-pricing-main">
            {quote.founding && <p className="founding-standard-price">Standard <s>{formatCheckoutAmount(program.amountCents)}/month</s><span>Promotional Price until January 15, 2027</span></p>}
            <p className="program-pricing-amount"><strong>{formatCheckoutAmount(quote.monthlyCents)}</strong><small>/ month per player</small></p>
            <p className="program-pricing-description">{family === 'elite' ? 'Elite' : 'Recreational'} group training · {program.daysPerWeek} {program.daysPerWeek === 1 ? 'session' : 'sessions'} each week.</p>
            <p className="program-pricing-detail">{formatCheckoutAmount(quote.amountCents)} first payment includes registration fee of $60 which comes with a training kit.</p>
          </div>
          <Link className="button button-yellow program-pricing-action" to={`/checkout?program=${program.id}`}>Choose {program.daysPerWeek} {program.daysPerWeek === 1 ? 'session' : 'sessions'} <ArrowUpRight /></Link>
        </article>;
      })}
      {audience !== 'member' && <article className="program-pricing-card nonmember-session-card">
        <p className="eyebrow">NON-MEMBER RATE</p>
        <ProgramName name="Single training session" />
        <div className="program-pricing-main"><p className="program-pricing-amount"><strong>{formatCheckoutAmount(family === 'elite' ? 3500 : 2500)}</strong><small>/ session</small></p><p className="program-pricing-description">{family === 'elite' ? 'Elite' : 'Recreational'} group training for non-members.</p><p className="program-pricing-detail">One-time payment. No monthly subscription or training kit fee.</p></div>
        <Link className="button button-yellow program-pricing-action" to={`/checkout?program=${family}-single-session`}>Choose a single session <ArrowUpRight /></Link>
      </article>}
    </div>
  </section>;
}
