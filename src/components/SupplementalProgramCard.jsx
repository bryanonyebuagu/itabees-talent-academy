import useMembershipClock from "./useMembershipClock";
import { groupBillingQuote } from "../data/membership";
import { Link } from 'react-router-dom';
import ArrowUpRight from './ArrowUpRight';
import { ProgramName } from './ProgramPricingCard';
import { CHECKOUT_PROGRAMS, formatCheckoutAmount } from '../data/checkoutPrograms';

export default function SupplementalProgramCard({ family, days }) {
  const program = CHECKOUT_PROGRAMS.find(option=>option.family===family && option.duration==='Monthly' && option.daysPerWeek===days);
  const now = useMembershipClock();
  const billing = groupBillingQuote(program,{now});
  return <article className="program-pricing-card supplemental-program-card">
    <ProgramName name={program.name}/>
    <div className="program-pricing-main">
      {billing.founding && <p className="founding-standard-price">Standard <s>{formatCheckoutAmount(program.amountCents)}/month</s> <span>Promotional Price until January 15, 2027</span></p>}
      <p className="program-pricing-amount"><strong>{formatCheckoutAmount(billing.monthlyCents)}</strong><small>/ month per player</small></p>
      <p className="program-pricing-detail">{formatCheckoutAmount(billing.amountCents)} first payment includes registration fee of $60 which comes with a training kit.</p>
      <p className="training-frequency-label"><strong>{days} {days===1?'day':'days'} per week</strong></p>
      <p className="program-pricing-detail">$10/month off for an eligible additional child</p>
      <Link className="group-single-session-link" to={`/checkout?program=${family}-single-session`}>Non-members: {formatCheckoutAmount(family === 'elite' ? 3500 : 2500)} per session</Link>
    </div>
    <Link className="button button-yellow program-pricing-action" to={`/checkout?program=${program.id}`}>Register for this program <ArrowUpRight/></Link>
  </article>;
}
