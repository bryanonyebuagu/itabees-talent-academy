import { PageHero } from "../components/PageParts";
import LaunchClinic from "../components/LaunchClinic";
import { media } from "../data/media";

export default function Events() {
  return <main className="events-page"><PageHero eyebrow="NEWS & EVENTS" title={<>Academy <span className="editorial-accent">Highlights.</span></>} image={media.eventsHero} imageAlt="Young athletes at an ItaBEES academy event" description="Academy news, event highlights and updates on ItaBEES camps and clinics." /><LaunchClinic /></main>;
}
