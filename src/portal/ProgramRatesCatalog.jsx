import DashboardProgramRates from "./DashboardProgramRates";
import { FoundingOffer, MemberDiscountNotice } from "../components/MembershipBenefits";
import SessionProgramCard from "../components/SessionProgramCard";
import { Link } from "react-router-dom";
import ArrowUpRight from "../components/ArrowUpRight";
import GroupTrainingRates from "../components/GroupTrainingRates";
import { ProgramName } from "../components/ProgramPricingCard";
import { PRICE_ON_REQUEST } from "../data/checkoutPrograms";

export default function ProgramRatesCatalog({ audience = "member", embedded = true, showHeading = true }) {
  if (embedded) return <DashboardProgramRates audience={audience} showHeading={showHeading} />;
  return <div className={embedded ? "portal-rates-catalog" : "public-program-catalog"}>

    <section className={`registration-programs${embedded ? " dashboard-program-rates" : ""}`} id="training-programs">
      <p className="eyebrow" id="program-prices">CHOOSE YOUR TRAINING PROGRAM</p>
      <h2>{audience==='member'?<>Programs &amp; <span className="editorial-accent">Member Rates.</span></>:audience==='standard'?<>Programs &amp; <span className="editorial-accent">Standard Rates.</span></>:<>Member &amp; <span className="editorial-accent">Non-member Rates.</span></>}</h2>
      <p className="registration-disclaimer">Register one child and save $10 per month for each additional sibling in group training.</p>
      <MemberDiscountNotice />
      <FoundingOffer />
      {["recreational","elite"].map(family => <GroupTrainingRates key={family} family={family} audience={audience} checkoutBase={audience === "member" ? "/dashboard/checkout" : "/checkout"} showMemberNotice={false} showProgramName />)}
      <div className="registration-program-grid">
        <SessionProgramCard applicationBase={audience === "member" ? "/dashboard/apply" : "/apply"} audience={audience === "standard" ? "public" : audience} type="private-training" />
        <SessionProgramCard applicationBase={audience === "member" ? "/dashboard/apply" : "/apply"} audience={audience === "standard" ? "public" : audience} type="mentorship" />
        {PRICE_ON_REQUEST.map(program => <article className="program-pricing-card" key={program.name}>
          <ProgramName name={program.name} />
          <div className="program-pricing-main"><p className="program-pricing-unpriced">{program.price}</p><p className="program-pricing-description">{program.description}</p></div>
          <Link className="button button-yellow program-pricing-action" to={`${audience === "member" ? "/dashboard/apply" : "/apply"}/${program.name === "Soccer Clinics & Camps" ? "camps-clinics" : "international-experiences"}`}>{program.name === "Soccer Clinics & Camps" ? "Register for Camp or Clinic" : "Join the Interest List"} <ArrowUpRight /></Link>
        </article>)}
      </div>
    </section>
  </div>;
}
