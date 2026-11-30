import { ActionLink, ContentSection, PageHero } from "../components/PageParts";
import { media } from "../data/media";

export default function InternationalExperiences() {
  return <main className="international-page"><PageHero eyebrow="INTERNATIONAL EXPERIENCES" title={<>The Game Is Global. <span className="editorial-accent">Your Perspective Should Be Too.</span></>} image={media.team} imageAlt="ItaBEES coaches and academy banner" description="Soccer can introduce young players to people, cultures and opportunities far beyond their local community." />
    <ContentSection eyebrow="OPEN UP THE POSSIBILITIES" title={<>Learn. Compete. <span className="editorial-accent">Be evaluated.</span></>} tone="light"><p>ITABEES Talent Academy is developing opportunities for players to train with coaches abroad, take part in soccer camps and tournaments, and experience the culture of the host country.</p><p>Interested in an upcoming experience? Join our interest list to tell us what your family is looking for and receive updates as plans take shape.</p><ActionLink to="/apply/international-experiences" black>Join the Interest List</ActionLink></ContentSection></main>;
}
