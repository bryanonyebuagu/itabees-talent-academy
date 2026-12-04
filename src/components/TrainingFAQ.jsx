import useMembershipClock from "./useMembershipClock";
import { Link } from 'react-router-dom';
import { trainingFAQ } from '../data/trainingFAQ';
import { FOUNDING_DEADLINE } from '../data/membership';
import { ProgramName } from './ProgramPricingCard';

export function TrainingFAQ() {
  const now = useMembershipClock();
  return <section className="explore-faq-section training-faq"><ProgramName name="Frequently Asked Questions" as="h2" />{trainingFAQ.map(group=><div className="explore-faq-group" key={group.name}><ProgramName name={group.name} as="h3" /><div>{group.questions.filter(([q])=>!q.includes('Founding Member') || now<FOUNDING_DEADLINE).map(([question,answer])=><details key={question}><summary>{question}<span aria-hidden="true" className="faq-toggle-icon" /></summary><p>{answer}</p>{question.includes('financial assistance') && <p><Link to="/financial-assistance">Request Financial Assistance</Link></p>}{question.includes('international soccer opportunities') && <p><Link to="/programs/international-experiences">International Soccer & Cultural Experiences</Link></p>}{question==='Can I cancel my membership?' && <p><Link to="/dashboard/my-programmes">Manage Membership</Link></p>}</details>)}</div></div>)}</section>;
}
