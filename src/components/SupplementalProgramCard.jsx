import useMembershipClock from "./useMembershipClock";
import { groupBillingQuote } from "../data/membership";
import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import ArrowUpRight from './ArrowUpRight';
import { ProgramName } from './ProgramPricingCard';
import { CHECKOUT_PROGRAMS, formatCheckoutAmount } from '../data/checkoutPrograms';
import { ToastContext } from '../portal/ToastContext';

export default function SupplementalProgramCard({ family }) {
  const [days,setDays] = useState(1);
  const notify = useContext(ToastContext);
  const options = CHECKOUT_PROGRAMS.filter(program=>program.family===family && program.duration==='Monthly');
  const program = options.find(option=>option.daysPerWeek===days);
  const now = useMembershipClock();
  const billing = groupBillingQuote(program,{now});
  const increase = () => {
    if(days>=2){notify?.({title:'Weekly limit reached',description:'You have reached the weekly limit of 2 training days.',type:'warning'});return;}
    setDays(current=>Math.min(2,current+1));
  };
  return <article className="program-pricing-card supplemental-program-card">
    <ProgramName name={options[0].name}/>
    <div className="program-pricing-main">
      {billing.founding && <p className="founding-standard-price">Standard <s>{formatCheckoutAmount(program.amountCents)}/month</s> <span>Promotional Price until January 15, 2027</span></p>}
      <p className="program-pricing-amount"><strong>{formatCheckoutAmount(billing.monthlyCents)}</strong><small>/ month per player</small></p>
      <p className="program-pricing-detail">{formatCheckoutAmount(billing.amountCents)} first payment includes registration fee of $60 which comes with a training kit.</p>
      <div className="training-day-controls" role="group" aria-label={`${options[0].name} training days per week`}>
        <button type="button" aria-label="Decrease training days" disabled={days===1} onClick={()=>setDays(current=>Math.max(1,current-1))}>−</button>
        <output aria-live="polite"><strong>{days} {days===1?'day':'days'} per week</strong></output>
        <button type="button" aria-label="Increase training days" onClick={increase}>+</button>
      </div>
      <p className="program-pricing-detail">$10/month off for an eligible additional child</p>
      <Link className="group-single-session-link" to={`/checkout?program=${family}-single-session`}>Non-members: {formatCheckoutAmount(family === 'elite' ? 3500 : 2500)} per session</Link>
    </div>
    <Link className="button button-yellow program-pricing-action" to={`/checkout?program=${program.id}`}>Register for this program <ArrowUpRight/></Link>
  </article>;
}
