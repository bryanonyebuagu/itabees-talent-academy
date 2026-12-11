import { ProgramAccessGate } from "../components/ProgramAccess";
import GroupTrainingRates from '../components/GroupTrainingRates';
import { FoundingOffer, MemberDiscountNotice } from "../components/MembershipBenefits";
import SessionProgramCard from "../components/SessionProgramCard";
import { Navigate, useParams } from 'react-router-dom';
import { programDetails } from '../data/programDetails';
import { ProgramName } from '../components/ProgramPricingCard';
import CampSchedule from '../components/CampSchedule';
import PaymentCheckout from './PaymentCheckout';
import ProgramApplication from './ProgramApplication';

export default function ProgramDetail() {
  const { slug } = useParams();
  const program = programDetails.find(item => item.slug === slug);
  if (!program) return <Navigate to="/programs" replace />;
  const group = slug === 'recreational-group-training' ? 'recreational-one-day' : slug === 'elite-group-training' ? 'elite-one-day' : null;
  const type = slug === 'individual-training' ? 'private-training' : slug === 'one-on-one-mentorship' ? 'mentorship' : slug === 'camps-and-clinics' ? 'camps-clinics' : 'international-experiences';
  return <><section className="program-detail-intro"><p className="eyebrow">ITABEES TALENT ACADEMY PROGRAMS</p><ProgramName name={program.name} as="h1" />{program.paragraphs.map(text => <p key={text}>{text}</p>)}{!group && <MemberDiscountNotice />}{group && <><p className="training-group-guidance">Select your preferred training group when you register. An ITABEES coach will evaluate your player and recommend the group that best fits their current skill level and development needs. Players can move between groups as they progress.</p><MemberDiscountNotice /><FoundingOffer /></>}</section>{slug === 'camps-and-clinics' && <CampSchedule />}<ProgramAccessGate>{group && <GroupTrainingRates showMemberNotice={false} family={slug === 'recreational-group-training' ? 'recreational' : 'elite'} />}{["private-training","mentorship"].includes(type) && !group && <section className="program-session-rates registration-program-grid" aria-label="Member and non-member session rates"><SessionProgramCard audience="public" type={type} /></section>}<div id="program-application">{group ? <PaymentCheckout key={slug} defaultProgram={group} /> : <ProgramApplication key={slug} programType={type} />}</div></ProgramAccessGate></>;
}
