import GroupTrainingRates from "../components/GroupTrainingRates";
import SessionProgramCard from "../components/SessionProgramCard";
import { MemberDiscountNotice } from "../components/MembershipBenefits";
import { programDetails } from "../data/programDetails";
import { ProgramName } from "../components/ProgramPricingCard";
import { PageHero } from "../components/PageParts";
import { media } from "../data/media";
import { Link } from "react-router-dom";
import ArrowUpRight from "../components/ArrowUpRight";

const galleryAssets = import.meta.glob("../assets/gallery folder/*", { eager: true, query: "?url", import: "default" });
const photo = (name) => galleryAssets[`../assets/gallery folder/${name}`];

function PublicApplications({program}) {
 if(['recreational-group-training','elite-group-training'].includes(program.slug))return <div className="program-feature-applications"><GroupTrainingRates family={program.slug.startsWith('elite')?'elite':'recreational'} audience="standard" showMemberNotice={false}/></div>;
 if(['individual-training','one-on-one-mentorship'].includes(program.slug))return <div className="program-feature-applications"><p className="eyebrow">NON-MEMBER RATE & APPLICATION</p><div className="registration-program-grid"><SessionProgramCard audience="standard" type={program.slug==='individual-training'?'private-training':'mentorship'}/></div></div>;
 const camp=program.slug==='camps-and-clinics';
 return <div className="program-feature-applications"><p className="eyebrow">PROGRAM APPLICATION</p><div className="registration-program-grid"><article className="program-pricing-card"><ProgramName name={program.name}/><div className="program-pricing-main"><p className="program-pricing-unpriced">{camp?'Pricing posted with each event':'Pricing shared with each confirmed trip'}</p><p className="program-pricing-description">{camp?'Choose your camp or clinic and complete the player and parent registration.':'Express your interest in an academy soccer and cultural experience.'}</p></div><Link className="button button-yellow program-pricing-action" to={camp?'/apply/camps-clinics':'/apply/international-experiences'}>{camp?'Register for Camp or Clinic':'Join the Interest List'}<ArrowUpRight/></Link></article></div></div>;
}

export default function Programs() {
  return <main className="programs-page">
    <PageHero eyebrow="OUR PROGRAMS" title={<>ITABEES TALENT <span className="editorial-accent">ACADEMY PROGRAMS</span></>} image={media.programs} imageAlt="Coach guiding youth players through a soccer training session" description="Supplemental soccer development programs that work alongside a player's existing team environment. Select your preferred training group when you register. An ITABEES coach will evaluate your player and recommend the group that best fits their current skill level and development needs. Players can move between groups as they progress." />
    <section className="programs-list" aria-labelledby="programs-list-title">
      <div className="programs-list-intro"><h2 id="programs-list-title">Development with <span>purpose.</span></h2></div>
      <MemberDiscountNotice />
      {programDetails.map((program) => <article className="program-feature" key={program.slug}>
        <div className="program-feature-copy"><ProgramName name={program.name}/><p>{program.paragraphs[0]}</p><Link className="button button-yellow" to={`/programs/${program.slug}`}>Program details <ArrowUpRight /></Link></div>
        <div className="program-feature-image"><img src={program.slug === "recreational-group-training" ? media.galleryCoaching : program.slug.startsWith("international") ? media.internationalHomeDesktop : photo({ "individual-training": "IMG_7396 (1).jpg", "camps-and-clinics": "IMG_7398 (1).jpg", "one-on-one-mentorship": "IMG_7402 (1).jpg" }[program.slug] || "IMG_7400.jpg")} alt={program.slug === "recreational-group-training" ? "Coach and young players training together near the goal at an ItaBEES recreational soccer session" : program.name} loading="lazy" /></div>
        <PublicApplications program={program}/>
      </article>)}
    </section>
  </main>;
}
