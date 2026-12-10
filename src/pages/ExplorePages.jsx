import ContactSocialLinks from "../components/ContactSocialLinks";
import { TrainingFAQ } from "../components/TrainingFAQ";
import { useState } from "react";
import { Link } from "react-router-dom";
import ArrowUpRight from "../components/ArrowUpRight";
import ContactForm from "../components/ContactForm";
import { ActionLink } from "../components/PageParts";
import { media } from "../data/media";

function ExploreHero({ eyebrow, title, description, image, mobileImage, imageAlt }) {
  return <section className={`explore-hero ${image ? "explore-hero-with-image" : ""}`}><div className="explore-hero-copy"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{description}</p></div>{image && <div className="explore-hero-photo"><picture>{mobileImage && <source media="(max-width: 700px)" srcSet={mobileImage} />}<img src={image} alt={imageAlt} /></picture></div>}</section>;
}

function ExploreCta({ eyebrow, title, description, primary, secondary }) {
  return <section className="explore-cta"><p className="eyebrow">{eyebrow}</p><h2>{title}</h2><p>{description}</p><div><ActionLink to={primary[1]}>{primary[0]}</ActionLink>{secondary && <Link className="explore-secondary-link" to={secondary[1]}>{secondary[0]} <ArrowUpRight /></Link>}</div></section>;
}

const galleryAssets = import.meta.glob("../assets/gallery folder/*", { eager: true, query: "?url", import: "default" });
const galleryDetails = [
  ["IMG_7396 (1).jpg", "Training", "Learning on the field", "Young players together during a field session"],
  ["IMG_7397.jpg", "Training", "Into the action", "Young players moving through a soccer practice"],
  ["IMG_7398 (1).jpg", "Camps", "Training together", "Players and coaches gathered on the training field"],
  ["IMG_7400.jpg", "Coaching", "Time to listen", "Coach speaking to a small group of young players"],
  ["IMG_7401.jpg", "Training", "Putting in the work", "Players doing conditioning exercises on the grass"],
  ["IMG_7402 (1).jpg", "Academy", "The ItaBEES community", "Young athletes and mentors beside an ItaBEES academy banner"],
  ["IMG_7403.jpg", "Coaching", "Guidance on the field", "Coaches and players listening together at a training session"],
  ["IMG_7414 (1).jpg", "Camps", "A field full of players", "Young players stretching together on a soccer field"],
  ["IMG_7416.jpg", "Events", "An event to remember", "Young soccer players and coaches posing together at an event"],
  ["IMG_7417.jpg", "Academy", "Sharing the journey", "Coach standing with two young soccer players"],
];
const existingGalleryItems = galleryDetails.map(([id, category, label, alt]) => ({
  id, image: galleryAssets[`../assets/gallery folder/${id}`], category, label, alt,
}));
const galleryItems = [
  {id:'december-coaching',image:media.galleryCoaching,category:'Coaching',label:'Learning through play',alt:'Coach and players during a group soccer session'},
  {id:'december-control',image:media.individualPractice,category:'Training',label:'Working on ball control',alt:'Young player and coach beside cones during ball-control practice'},
  {id:'december-teamwork',image:media.recreationalPractice,category:'Training',label:'Practice as a team',alt:'Players on the field during a group practice'},
  {id:'december-coaches',image:media.coachingSession,category:'Coaching',label:'Coaches on the field',alt:'Coaches and players near agility hurdles on the training field'},
  {id:'december-families',image:media.academyFamilies,category:'Academy',label:'Our academy community',alt:'Players and families gathered for an academy session'},
  ...existingGalleryItems,
];
const galleryFilters = ["All", "Training", "Coaching", "Camps", "Events", "Academy"];

export function Gallery() {
  const [filter, setFilter] = useState("All");
  const visible = filter === "All" ? galleryItems : galleryItems.filter(item => item.category === filter);
  return <main className="explore-page gallery-page"><ExploreHero eyebrow="INSIDE ITABEES" title={<>The academy <em>in action.</em></>} description="A closer look at the training, coaching, camps and community that shape the ItaBEES experience." image={existingGalleryItems[5].image} imageAlt={existingGalleryItems[5].alt} /><section className="explore-gallery-section"><div className="explore-section-heading"><p className="eyebrow">PHOTO GALLERY</p><h2>Every session tells <em>a story.</em></h2></div><div className="explore-filters" role="group" aria-label="Filter gallery photos">{galleryFilters.map(item => <button key={item} type="button" className={filter === item ? "is-selected" : ""} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}</div><div className="explore-gallery-grid">{visible.map(item => <figure key={item.id}><img src={item.image} alt={item.alt} loading="lazy" /><figcaption><span>{item.category}</span><strong>{item.label}</strong></figcaption></figure>)}</div></section><ExploreCta eyebrow="BE PART OF IT" title={<>See where your player <em>can grow.</em></>} description="Explore our programs and find a place to begin." primary={["Explore programs", "/programs"]} secondary={["About ItaBEES", "/about"]} /></main>;
}

export function FAQ() {
  return <main className="explore-page"><ExploreHero eyebrow="HERE TO HELP" title={<>Frequently asked <em>questions.</em></>} description="Clear answers about training, pathways and getting involved with ItaBEES Talent Academy." /><div className="explore-quick-links"><Link to="/eligibility">Eligibility <ArrowUpRight /></Link><Link to="/player-development">Training Sessions <ArrowUpRight /></Link><Link to="/register">Apply Now <ArrowUpRight /></Link><Link to="/contact">Contact <ArrowUpRight /></Link></div><TrainingFAQ /><ExploreCta eyebrow="STILL HAVE A QUESTION?" title={<>Let's <em>talk.</em></>} description="Tell us what you would like to know and we will point you toward the right next step." primary={["Contact the academy", "/contact"]} /></main>;
}

const eligibilityCards = [
  ["Player development", "Ages 6–18. Training is designed for players at different stages, with support matched to where each player is in their development."],
  ["Existing team", "ItaBEES is supplemental. Players can continue training and competing in their current soccer environment."],
  ["Family conversation", "Families can share their player's goals and ask about programs, assessments or upcoming opportunities before taking the next step."],
];
const standards = [
  ["Character", "Integrity, discipline, resilience, respect, responsibility and leadership."],
  ["Excellence", "A commitment to continually learn, improve and give your best."],
  ["Education", "Academic achievement alongside athletic development."],
  ["Soccer", "Purposeful training, game understanding and a lifelong love for the sport."],
];

export function Eligibility() {
  return <main className="explore-page eligibility-page"><ExploreHero eyebrow="BEFORE YOU BEGIN" title={<>Find your <em>starting point.</em></>} description="ItaBEES meets players where they are and helps families explore development that fits their age, ability and ambitions." image={media.eligibilityDesktop} mobileImage={media.eligibilityMobile} imageAlt="ItaBEES football academy team and coaches lined up for a group portrait" /><section className="explore-eligibility-section"><div className="explore-section-heading"><p className="eyebrow">WHO CAN START?</p><h2>A place to <em>keep growing.</em></h2><p>These are the published starting points for ItaBEES Player Development. For a specific program or event, ask the academy about current availability.</p></div><div className="explore-info-grid">{eligibilityCards.map(([title, body], index) => <article key={title}><span>{String(index + 1).padStart(2, "0")}</span><h3>{title}</h3><p>{body}</p></article>)}</div></section><section className="explore-standards"><div><p className="eyebrow">THE ITABEES WAY</p><h2>Growth goes <em>beyond the field.</em></h2></div><div>{standards.map(([title, body]) => <article key={title}><h3>{title}</h3><p>{body}</p></article>)}</div></section><ExploreCta eyebrow="READY TO EXPLORE?" title={<>Tell us about <em>your player.</em></>} description="Send an inquiry and the team can help with a suitable next step." primary={["Apply now", "/register"]} secondary={["Ask a question", "/contact"]} /></main>;
}

const waysToHelp = [
  ["Volunteer", "Offer your time and skills to support academy activities and young players.", "/contact"],
  ["Mentor", "Help young athletes develop confidence, leadership and personal qualities beyond football.", "/mentorship"],
  ["Partner", "Discuss support for training, equipment, camps, mentorship or community events.", "/donate#partner"],
  ["Give", "Support young players, their development and the opportunities that help shape their future.", "/donate"],
];

export function GetInvolved() {
  return <main className="explore-page get-involved-page"><ExploreHero eyebrow="JOIN THE JOURNEY" title={<>Help create <em>opportunity.</em></>} description="ItaBEES grows through people who share their time, knowledge and support. Find a way to contribute to young players' development." image={media.coaching} imageAlt="Coach working with young ItaBEES players" /><section className="explore-involved-section"><div className="explore-section-heading"><p className="eyebrow">WAYS TO GET INVOLVED</p><h2>Find your <em>role.</em></h2></div><div className="explore-info-grid">{waysToHelp.map(([title, body, to], index) => <article key={title}><span>{String(index + 1).padStart(2, "0")}</span><h3>{title}</h3><p>{body}</p><Link to={to}>Explore this way <ArrowUpRight /></Link></article>)}</div></section><section className="explore-contact-section"><div><p className="eyebrow">TELL US HOW YOU CAN HELP</p><h2>Start a <em>conversation.</em></h2><p>Share your interests or experience with the academy. You can also email <a href="mailto:info@itabeestalentacademy.com">info@itabeestalentacademy.com</a>.</p><ContactSocialLinks /></div><ContactForm defaultInquiry="Volunteer" /></section></main>;
}
