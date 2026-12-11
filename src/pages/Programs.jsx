import programsIntroduction from "../assets/about-player-preparation.jpg";
import { programImages } from "../data/programImages";
import { MemberDiscountNotice } from "../components/MembershipBenefits";
import { programDetails } from "../data/programDetails";
import { ProgramName } from "../components/ProgramPricingCard";
import { PageHero } from "../components/PageParts";
import { media } from "../data/media";
import { Link } from "react-router-dom";
import ArrowUpRight from "../components/ArrowUpRight";

const galleryAssets = import.meta.glob("../assets/gallery folder/*", { eager: true, query: "?url", import: "default" });
const photo = (name) => galleryAssets[`../assets/gallery folder/${name}`];

export default function Programs() {
  return <main className="programs-page">
    <PageHero eyebrow="OUR PROGRAMS" title={<>ITABEES TALENT <span className="editorial-accent">ACADEMY PROGRAMS</span></>} image={programsIntroduction} imageAlt="Young academy player tying soccer cleats before training" description="Supplemental soccer development programs that work alongside a player's existing team environment. Select your preferred training group when you register. An ITABEES coach will evaluate your player and recommend the group that best fits their current skill level and development needs. Players can move between groups as they progress." />
    <section className="programs-list" aria-labelledby="programs-list-title">
      <div className="programs-list-intro"><h2 id="programs-list-title">Development with <span>purpose.</span></h2></div>
      <MemberDiscountNotice />
      {programDetails.map((program) => <article className="program-feature" key={program.slug}>
        <div className="program-feature-copy"><ProgramName name={program.name}/><p>{program.paragraphs[0]}</p><Link className="button button-yellow" to={`/programs/${program.slug}`}>Program details <ArrowUpRight /></Link></div>
        {programImages[program.slug]?.collageSrc ? <div className="program-group-collage" aria-label={`${program.name} photo collage`}>
          <figure className="camp-collage-photo program-group-collage-existing"><picture><source media="(min-width: 1101px)" srcSet={programImages[program.slug].desktopSrc} /><img src={programImages[program.slug].src} alt={programImages[program.slug].alt} loading="lazy" /></picture></figure>
          <figure className="camp-collage-photo program-group-collage-new"><img src={programImages[program.slug].collageSrc} alt={programImages[program.slug].collageAlt} loading="lazy" /></figure>
        </div> : <div className="program-feature-image"><img src={programImages[program.slug]?.src || (program.slug.startsWith("international") ? media.internationalHomeDesktop : photo("IMG_7398 (1).jpg"))} alt={programImages[program.slug]?.alt || program.name} style={{objectPosition:programImages[program.slug]?.position}} loading="lazy" /></div>}
      </article>)}
    </section>
  </main>;
}
