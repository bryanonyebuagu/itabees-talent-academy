import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ArrowUpRight from "../components/ArrowUpRight";
import useMembershipClock from "../components/useMembershipClock";
import { CHECKOUT_PROGRAMS, formatCheckoutAmount } from "../data/checkoutPrograms";
import { groupBillingQuote, REGISTRATION_FEE_CENTS } from "../data/membership";

function RateAction({to,children}) {
 return <Link className="portal-button portal-button-primary" to={to}>{children}<ArrowUpRight /></Link>;
}

export default function DashboardProgramRates({ audience = "member", showHeading = true }) {
 const member=audience === "member";
 const now=useMembershipClock();
 const [pricing,setPricing]=useState(null);
 useEffect(()=>{const controller=new AbortController();fetch('/api/payments/create?action=pricing',{cache:'no-store',signal:controller.signal}).then(response=>response.ok?response.json():null).then(setPricing).catch(()=>{});return()=>controller.abort();},[]);
 const applyBase=member ? '/dashboard/apply' : '/apply';
 const checkoutBase=member ? '/dashboard/checkout' : '/checkout';
 return <section className="dashboard-rates" aria-label={member ? "Member program rates" : "Member and non-member program rates"}>
  {showHeading&&<header className="dashboard-rates-heading"><div><p className="dashboard-rates-kicker">PROGRAM PRICING</p><h2>{member ? 'Programs & Member Rates.' : 'Member & non-member rates'}</h2><p>{member ? 'Your academy rates, organized by program. Choose a session or training plan below.' : 'Compare current member and non-member program pricing.'}</p></div><span className="dashboard-rate-badge">{member ? 'Member rates' : 'Rate comparison'}</span></header>}
  {!member&&<div className="dashboard-audience-guide"><div><strong>Member rates</strong><p>Discounted session prices for players with a verified active academy membership. Monthly plans provide ongoing group-training membership.</p></div><div><strong>Non-member rates</strong><p>Standard session prices for players without an active academy membership. Single group sessions do not include a monthly subscription.</p></div></div>}
  <aside className="dashboard-discount-notice"><strong>Member discounts</strong><p>All registered ITABEES Talent Academy members receive discounted rates on every academy program.</p></aside>
  <div className="dashboard-rates-grid">
   {['recreational','elite'].map(family=><article className="dashboard-rate-card" key={family}>
    <header><span className="dashboard-card-category">Monthly training</span><h3>{family === 'elite' ? 'Elite Group Training' : 'Recreational Group Training'}</h3><p>{family === 'elite' ? 'Focused training for competitive players developing technique and decision-making.' : 'Build confidence, strengthen fundamentals and enjoy the game.'}</p></header>
    <div className="dashboard-rate-options">{CHECKOUT_PROGRAMS.filter(program=>program.family === family && program.duration === 'Monthly').map(program=><div className="dashboard-rate-option" key={program.id}><div><span className="dashboard-rate-audience">Member monthly plan</span><strong>{program.daysPerWeek} {program.daysPerWeek === 1 ? 'session' : 'sessions'} / week</strong><p className="dashboard-rate-amount">{formatCheckoutAmount(groupBillingQuote(program,{now}).monthlyCents)}<small> / month</small></p></div><RateAction to={`${checkoutBase}?program=${program.id}`}>Choose plan</RateAction></div>)}
    {!member&&<div className="dashboard-rate-option"><div><span className="dashboard-rate-audience">Non-member rate</span><strong>Single training session</strong><p className="dashboard-rate-amount">{formatCheckoutAmount(family === 'elite' ? 3500 : 2500)}<small> / session</small></p></div><RateAction to={`/checkout?program=${family}-single-session`}>Choose session</RateAction></div>}</div>
    <p className="dashboard-card-footnote">{formatCheckoutAmount(REGISTRATION_FEE_CENTS)} one-time registration fee includes the training kit. Review your full total before payment.</p>
   </article>)}
   {['private-training','mentorship'].map(type=>{const mentorship=type === 'mentorship';return <article className="dashboard-rate-card" key={type}>
    <header><span className="dashboard-card-category">{member ? 'Member rate' : 'Session rates'}</span><h3>{mentorship ? 'One-on-One Mentorship' : 'One-on-One Training'}</h3><p>{mentorship ? '30-minute guidance session with a current or former professional soccer player.' : '60-minute individual session tailored to your player’s development goals.'}</p></header>
    <div className="dashboard-rate-options"><div className="dashboard-rate-option"><div><strong>Member rate</strong><p className="dashboard-rate-explanation">For players with a verified active academy membership.</p><p className="dashboard-rate-amount">{formatCheckoutAmount(mentorship ? pricing?.mentorshipMemberRateCents ?? 6000 : 6000)}<small> / session</small></p></div></div>{!member&&<div className="dashboard-rate-option"><div><strong>Non-member rate</strong><p className="dashboard-rate-explanation">For players without an active academy membership.</p><p className="dashboard-rate-amount">{formatCheckoutAmount(7500)}<small> / session</small></p></div></div>}</div>
    <div className="dashboard-card-action"><RateAction to={`${applyBase}/${type}${mentorship ? '?program=player-mentorship' : ''}`}>{mentorship ? 'Apply for mentorship' : 'Register for training'}</RateAction><p className="dashboard-card-footnote">Member eligibility is verified for the selected player before payment.</p></div>
   </article>;})}
   {[{name:'Camps & Clinics',type:'camps-clinics',description:'Focused skill development through academy camps and clinics.',price:'Rates listed with each event',action:'View camp application'},{name:'International Soccer & Cultural Experiences',type:'international-experiences',description:'Soccer development and cultural experiences through academy travel opportunities.',price:'Rates shared with each confirmed trip',action:'Join the interest list'}].map(program=><article className="dashboard-rate-card" key={program.type}><header><span className="dashboard-card-category">{member ? 'Member opportunities' : 'Academy programs'}</span><h3>{program.name}</h3><p>{program.description}</p></header><p className="dashboard-rate-availability">{program.price}</p><div className="dashboard-card-action"><RateAction to={`${applyBase}/${program.type}`}>{program.action}</RateAction></div></article>)}
  </div>
 </section>;
}
