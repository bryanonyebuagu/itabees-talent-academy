import ProgramRatesCatalog from "../portal/ProgramRatesCatalog";
import { PageHero } from "../components/PageParts";
import { media } from "../data/media";

export default function Register() {
 return <main><PageHero eyebrow="REGISTER FOR TRAINING" title={<>Your Journey <span className="editorial-accent">Starts Here.</span></>} image={media.training} imageAlt="Young ItaBEES athlete training" description="Choose your program and complete the player and parent application. Active academy members can access member rates and applications from their dashboard."/><ProgramRatesCatalog audience="standard" embedded={false}/></main>;
}
