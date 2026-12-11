import { playerPathways, pathwayIntroduction } from "../data/programDetails";
import { ActionLink, ContentSection, PageHero } from "../components/PageParts";
import { media } from "../data/media";

export default function PlayerPathway() {
  return <main className="player-pathway-page"><PageHero eyebrow="OUR PLAYER PATHWAYS" title={<>EVERY PLAYER HAS A PATH. <span className="editorial-accent">WE HELP THEM PREPARE FOR IT.</span></>} image={media.pathway} imageAlt="ItaBEES player walking toward a guided training session" description={pathwayIntroduction} dark />
    <ContentSection eyebrow="OUR PLAYER PATHWAYS" title={<>A direction built <span className="editorial-accent">around you.</span></>}><p>We help families understand where their player is today, identify areas for development and explore opportunities appropriate for their ability, age and ambitions.</p><div className="pathway-program-list">{playerPathways.map(({ name, paragraphs }) => <article key={name}><h3 className="program-pricing-title">{name.replace(/ Pathway$/, "")} <span>Pathway</span></h3>{paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</article>)}</div><p className="detail-line">Your pathway doesn't have to look like everyone else's. It just needs a direction.</p><ActionLink to="/assessments" black>Explore the Player Pathway</ActionLink></ContentSection></main>;
}
