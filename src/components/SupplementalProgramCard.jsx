import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import ArrowUpRight from './ArrowUpRight';
import { ProgramName } from './ProgramPricingCard';
import { CHECKOUT_PROGRAMS, formatCheckoutAmount } from '../data/checkoutPrograms';
import { ToastContext } from '../portal/ToastContext';

export default function SupplementalProgramCard({ family }) {
  const [days,setDays] = useState(1);
  const notify = useContext(ToastContext);
  const options = CHECKOUT_PROGRAMS.filter(program=>program.family===family);
  const program = options.find(option=>option.daysPerWeek===days);
  const increase = () => {
    if(days>=2){notify?.({title:'Weekly limit reached',description:'You have reached the weekly limit of 2 training days.',type:'warning'});return;}
    setDays(current=>Math.min(2,current+1));
  };
  return <article className="program-pricing-card supplemental-program-card">
    <ProgramName name={options[0].name}/>
    <div className="program-pricing-main">
      <p className="program-pricing-amount"><strong>{formatCheckoutAmount(program.amountCents)}</strong><small>/ month per player</small></p>
      <p className="program-pricing-description">Group training</p>
      <div className="training-day-controls" role="group" aria-label={`${options[0].name} training days per week`}>
        <button type="button" aria-label="Decrease training days" disabled={days===1} onClick={()=>setDays(current=>Math.max(1,current-1))}>−</button>
        <output aria-live="polite"><strong>{days} {days===1?'day':'days'} per week</strong></output>
        <button type="button" aria-label="Increase training days" onClick={increase}>+</button>
      </div>
      <p className="program-pricing-detail">Automatic monthly training · Maximum 2 days per week</p>
      <p className="program-pricing-detail">$10/month off for an eligible additional child</p>
    </div>
    <Link className="button button-yellow program-pricing-action" to={`/checkout?program=${program.id}`}>Register for this program <ArrowUpRight/></Link>
  </article>;
}
