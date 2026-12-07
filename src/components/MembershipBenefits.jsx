import useMembershipClock from "./useMembershipClock";
import { Link } from 'react-router-dom';
import ArrowUpRight from './ArrowUpRight';
import { ProgramName } from './ProgramPricingCard';
import { membershipBenefits, FOUNDING_DEADLINE } from '../data/membership';

export function FoundingOffer() {
  const now = useMembershipClock();
  if (now>=FOUNDING_DEADLINE) return null;
  return <section className="membership-offer"><p className="eyebrow">SAVE $10 PER MONTH FOR 12 MONTHS</p><ProgramName name="Founding Member Promotion" as="h2" /><p>Register by January 15, 2027 to qualify for our special founding member rates. Save an additional $10 per month for 12 months on our Recreational and Elite group training programs by joining our Founding Members List.</p><strong>Recreational from $59/month · Elite from $79/month</strong><p>Start secure checkout by January 15, 2027, at 11:59 p.m. Eastern. Checkouts opened before the deadline have at least 30 minutes to finish payment. A one-time $60 registration fee per player includes a training jersey, shorts, and socks. Your promotional rate covers January–December 2027 while continuously enrolled, with standard tuition from January 1, 2028. The eligible $10 monthly sibling discount also applies.</p><Link className="button button-yellow" to="/register#training-programs">Join the Founding Members List</Link></section>;
}
export function MemberDiscountNotice() {
  return <aside className="member-discount-notice"><ProgramName name="Member Discounts" as="h2" /><p><strong>All registered ITABEES Talent Academy members receive discounted rates on every academy program.</strong></p></aside>;
}
export default function MembershipBenefits() {
  return <section className="membership-benefits"><ProgramName name="Member Discounts" as="h2" /><p className="member-discount-statement"><strong>All registered ITABEES Talent Academy members receive discounted rates on every academy program.</strong></p><p>Keep playing with your current team while getting extra time to work on your game. ITABEES membership gives players a consistent place to develop their skills, build confidence, and apply what they learn in game situations.</p><div className="membership-benefits-grid">{membershipBenefits.map(([title,text,to])=><article key={title}><ProgramName name={title} /><p>{text}</p><Link className="text-link" to={to}>View program <ArrowUpRight /></Link></article>)}</div><p><strong>Have more than one player in the family? Save $10 per month for each additional sibling enrolled.</strong></p><Link className="button button-black" to="/register#training-programs">Choose a Training Plan</Link></section>;
}
