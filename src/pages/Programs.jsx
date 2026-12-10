import { MemberDiscountNotice } from "../components/MembershipBenefits";
import { programDetails } from "../data/programDetails";
import { ProgramName } from "../components/ProgramPricingCard";
import { ActionLink, ContentSection, PageHero } from "../components/PageParts";
import { media } from "../data/media";
import { Link } from "react-router-dom";
import ArrowUpRight from "../components/ArrowUpRight";

const galleryAssets = import.meta.glob("../assets/gallery folder/*", { eager: true, query: "?url", import: "default" });
const photo = (name) => galleryAssets[`../assets/gallery folder/${name}`];

export default function Programs() {
  return <main className="programs-page">
    <PageHero eyebrow="OUR PROGRAMS" title={<>ITABEES TALENT <span className="editorial-accent">ACADEMY PROGRAMS</span></>} image={media.programs} imageAlt="Coach guiding youth players through a soccer training session" description="Supplemental soccer development programs that work alongside a player's existing team environment. Select your preferred training group when you register. An ITABEES coach will evaluate your player and recommend the group that best fits their current skill level and development needs. Players can move between groups as they progress." />
    <section className="programs-list" aria-labelledby="programs-list-title">
      <div className="programs-list-intro"><h2 id="programs-list-title">Development with <span>purpose.</span></h2></div>
      <MemberDiscountNotice />
      {programDetails.map((program) => <article className="program-feature" key={program.slug}>
        <div className="program-feature-copy"><ProgramName name={program.name}/><p>{program.paragraphs[0]}</p><Link className="button button-yellow" to={`/programs/${program.slug}`}>Explore program <ArrowUpRight /></Link></div>
        <div className="program-feature-image"><img src={program.slug === "recreational-group-training" ? media.galleryCoaching : program.slug.startsWith("international") ? media.internationalHomeDesktop : photo({ "individual-training": "IMG_7396 (1).jpg", "camps-and-clinics": "IMG_7398 (1).jpg", "one-on-one-mentorship": "IMG_7402 (1).jpg" }[program.slug] || "IMG_7400.jpg")} alt={program.slug === "recreational-group-training" ? "Coach and young players training together near the goal at an ItaBEES recreational soccer session" : program.name} loading="lazy" /></div>
      </article>)}
    </section>
    <ContentSection eyebrow="BOOK ONLINE" title={<>Training with <span className="editorial-accent">purpose.</span></>}><p>Explore our training programs and choose the right enrollment or interest form.</p><ActionLink to="/register" black>Choose a program</ActionLink></ContentSection>
  </main>;
}
