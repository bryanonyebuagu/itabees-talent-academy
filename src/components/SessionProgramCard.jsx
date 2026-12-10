import { useProgramAccess } from './ProgramAccessContext';
import { useEffect, useState } from 'react';
import ProgramPricingCard from './ProgramPricingCard';
import { CHECKOUT_PROGRAMS } from '../data/checkoutPrograms';

export default function SessionProgramCard({ type }) {
  const {audience}=useProgramAccess();
  const [rates,setRates]=useState(null);
  useEffect(()=>{let active=true;fetch('/api/payments/create?action=pricing',{cache:'no-store'}).then(response=>response.ok?response.json():null).then(data=>{if(active)setRates(data);}).catch(()=>{});return()=>{active=false;};},[]);
  const mentorship=type==='mentorship';
  const program=CHECKOUT_PROGRAMS.find(item=>item.id===(mentorship?'player-mentorship':'private-training-member'));
  return <ProgramPricingCard program={{...program,applicationPath:mentorship?'/apply/mentorship?program=player-mentorship':'/apply/private-training',description:mentorship?program.description:'60-minute one-on-one soccer training',priceOptions:[{label:'Members',amountCents:mentorship?(rates?.mentorshipMemberRateCents??6000):6000},{label:'Non-members',amountCents:7500}].filter(option=>audience==='public'||(audience==='member'?option.label==='Members':option.label==='Non-members'))}} />;
}
