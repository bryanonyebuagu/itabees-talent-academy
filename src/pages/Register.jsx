import MembershipBenefits, { FoundingOffer } from "../components/MembershipBenefits";
import { TrainingFAQ } from "../components/TrainingFAQ";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHero } from "../components/PageParts";
import ArrowUpRight from "../components/ArrowUpRight";
import SupplementalProgramCard from "../components/SupplementalProgramCard";
import ProgramPricingCard, { ProgramName } from "../components/ProgramPricingCard";
import { media } from "../data/media";
import { CHECKOUT_PROGRAMS, PRICE_ON_REQUEST } from "../data/checkoutPrograms";

export default function Register() {
  const [privateRates,setPrivateRates]=useState(null);
  useEffect(()=>{let active=true;fetch('/api/payments/create?action=pricing',{cache:'no-store'}).then(response=>response.ok?response.json():null).then(data=>{if(active)setPrivateRates(data);}).catch(()=>{});return()=>{active=false;};},[]);
  return <main>
    <PageHero eyebrow="REGISTER FOR TRAINING" title={<>Your Journey <span className="editorial-accent">Starts Here.</span></>} image={media.training} imageAlt="Young ItaBEES athlete training" description="Select your preferred training group when you register. An ITABEES coach will evaluate your player and recommend the group that best fits their current skill level and development needs. Players can move between groups as they progress." />
    <section className="registration-programs" id="training-programs">
      <p className="eyebrow" id="program-prices">CHOOSE YOUR TRAINING PROGRAM</p>
      <h2>Find <span className="editorial-accent">your program.</span></h2>
      <p className="registration-disclaimer">Register one child and save $10 per month for each additional sibling in group training.</p>
      <FoundingOffer />
      <div className="registration-program-grid">
        {["recreational","elite"].flatMap(family => [1,2].map(days => <SupplementalProgramCard key={`${family}-${days}`} family={family} days={days} />))}
      </div>
      <MembershipBenefits /><TrainingFAQ />
      <div className="registration-program-grid">
        <ProgramPricingCard program={{ ...CHECKOUT_PROGRAMS.find(program => program.id === "private-training-member"), name: "Private Soccer Training", description: "60-minute one-on-one soccer training", applicationPath: "/apply/private-training", priceOptions: CHECKOUT_PROGRAMS.filter(program => program.id.startsWith("private-training-")).map(program => ({ label: program.id === "private-training-member" ? "Members" : "Non-members", amountCents: program.amountCents })) }} />
        <ProgramPricingCard program={{ ...CHECKOUT_PROGRAMS.find(program => program.id === "player-mentorship"), priceOptions: [{ label: privateRates?.mentorshipCheckoutConfirmed ? "Verified active members" : "Members (pending confirmation)", amountCents: privateRates?.mentorshipMemberRateCents ?? 6000 }, { label: "Non-members", amountCents: 7500 }] }} />
        {PRICE_ON_REQUEST.map(program => <article className="program-pricing-card" key={program.name}>
          <ProgramName name={program.name} />
          <div className="program-pricing-main"><p className="program-pricing-unpriced">{program.price}</p><p className="program-pricing-description">{program.description}</p></div>
          <Link className="button button-yellow program-pricing-action" to={program.name === "Soccer Clinics & Camps" ? "/apply/camps-clinics" : "/apply/international-experiences"}>{program.name === "Soccer Clinics & Camps" ? "Register for Camp or Clinic" : "Join the Interest List"} <ArrowUpRight /></Link>
        </article>)}
      </div>
    </section>
  </main>;
}
