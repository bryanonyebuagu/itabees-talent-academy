import useMembershipClock from "./useMembershipClock";
import { Link } from 'react-router-dom';
import { ProgramName } from './ProgramPricingCard';
import { membershipBenefits, FOUNDING_DEADLINE } from '../data/membership';

export function FoundingOffer() {
  const now = useMembershipClock();
  if (now>=FOUNDING_DEADLINE) return null;
  return <section className="membership-offer"><p className="eyebrow">SAVE $10 A MONTH THROUGH 2027</p><ProgramName name="Become an ITABEES Founding Member" as="h2" /><p>Join our first training season and save $10 a month on group training for all of 2027. Your player can stay with their current team, get extra training each week, and enjoy member rates on private training, one-on-one mentorship, camps, and clinics.</p><strong>Recreational from $59/month · Elite from $79/month</strong><p>Start secure checkout by December 31, 2026, at 11:59 p.m. Eastern. Checkouts opened before the deadline have at least 30 minutes to finish payment. A one-time $50 registration fee per player includes a training jersey, shorts, and socks. January is month one; standard tuition resumes January 1, 2028. The founding rate applies while continuously enrolled and stacks with the eligible $10 monthly sibling discount.</p><Link className="button button-yellow" to="/register#training-programs">Register as a Founding Member</Link></section>;
}
export default function MembershipBenefits() {
  return <section className="membership-benefits"><ProgramName name="Included with Your Membership" as="h2" /><p>Keep playing with your current team while getting extra time to work on your game. ITABEES membership gives players a consistent place to develop their skills, build confidence, and apply what they learn in game situations.</p><div className="membership-benefits-grid">{membershipBenefits.map(([title,text])=><article key={title}><h3>{title}</h3><p>{text}</p></article>)}</div><p><strong>Have more than one player in the family? Save $10 per month for each additional sibling enrolled.</strong></p><Link className="button button-black" to="/register#training-programs">Choose a Training Plan</Link></section>;
}
