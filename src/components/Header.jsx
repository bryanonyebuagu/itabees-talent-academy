import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import ArrowUpRight from "./ArrowUpRight";
import logo from "../assets/logo.jpeg";

const groups = [
  { label: "About", links: [["About Us", "/about"], ["Our Team", "/coaches"], ["Gallery", "/gallery"], ["Contact", "/contact"]] },
  { label: "Resources", links: [["FAQ", "/faq"], ["News & Events", "/events"], ["Eligibility", "/eligibility"]] },
  { label: "Player Pathway", links: [["Player Development", "/player-development"], ["Player Pathways", "/player-pathway"], ["Player Assessments", "/assessments"], ["College Pathway", "/college-pathway"]] },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const [activeGroup, setActiveGroup] = useState(null);
  const [registerOpen, setRegisterOpen] = useState(false);
  const location=useLocation();
  const { pathname } = location;
  const isPath = path => pathname === path || pathname.startsWith(path + "/");
  const programsCurrent=["/programs","/register","/apply","/checkout","/camps-and-clinics","/mentorship","/international-experiences"].some(isPath);
  const isDesktop = () => window.matchMedia("(min-width: 1101px)").matches;
  const closeMenu = () => { setOpen(false); setActiveGroup(null); setRegisterOpen(false); };
  return <header className="site-header">
    <Link className="brand" to="/" onClick={closeMenu} aria-label="ItaBEES Talent Academy home"><span className="brand-logo"><img src={logo} alt="" /></span><span className="brand-wordmark"><strong><span className="brand-ita">Ita</span><span className="brand-bees">BEES</span></strong><small>TALENT ACADEMY</small></span></Link>
    <nav className={`navigation ${open ? "is-open" : ""}`} id="main-navigation" aria-label="Main navigation">
      <NavLink to="/" end onClick={closeMenu}>Home</NavLink>
      <NavLink className={`nav-programs-link${programsCurrent ? " is-current" : ""}`} to="/programs" onClick={closeMenu}>Programs</NavLink>
      {groups.map(({ label, links }) => <div className={`nav-group ${activeGroup === label ? "is-active" : ""} ${links.some(([,to])=>isPath(to)) ? "is-current" : ""}`} key={label} onMouseEnter={() => { if (isDesktop()) setActiveGroup(label); }} onMouseLeave={() => { if (isDesktop()) setActiveGroup(null); }} onFocus={() => { if (isDesktop()) setActiveGroup(label); }} onBlur={event => { if (isDesktop() && !event.currentTarget.contains(event.relatedTarget)) setActiveGroup(null); }}><button className="nav-group-trigger" type="button" aria-expanded={activeGroup === label} aria-controls={`nav-panel-${label.toLowerCase().replaceAll(" ","-")}`} onClick={() => { setRegisterOpen(false); setActiveGroup(current => isDesktop() ? label : current === label ? null : label); }}><span className="nav-group-label">{label}</span><span className="nav-group-chevron" aria-hidden="true" /></button><div className="nav-group-panel" id={`nav-panel-${label.toLowerCase().replaceAll(" ","-")}`}><span className="nav-group-kicker">EXPLORE {label.toUpperCase()}</span>{links.map(([name, to]) => <NavLink key={to} to={to} onClick={closeMenu}>{name}<ArrowUpRight /></NavLink>)}</div></div>)}

      <div className={`nav-register mobile-account ${registerOpen ? "is-open" : ""}`} onMouseEnter={() => { if (isDesktop()) { setRegisterOpen(true); setActiveGroup(null); } }} onFocus={() => { if (isDesktop()) setRegisterOpen(true); }} onMouseLeave={() => { if (isDesktop()) setRegisterOpen(false); }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setRegisterOpen(false); }} onKeyDown={event => { if (event.key === "Escape") setRegisterOpen(false); }}>
        <button className="nav-register-trigger" type="button" aria-expanded={registerOpen} aria-controls="nav-register-popover-mobile" onClick={() => { setActiveGroup(null); setRegisterOpen(current => !current); }}>Login<span className="nav-group-chevron" aria-hidden="true" /></button>
        <div className="nav-register-popover" id="nav-register-popover-mobile" aria-label="Account options">
          <p className="nav-account-copy">Already registered for a program,</p>
          <Link className="button button-yellow nav-account-login" to="/login" onClick={closeMenu}>Login <ArrowUpRight /></Link>
          <div className="nav-account-new"><p>Not yet a user?</p><Link to="/signup" onClick={closeMenu}>Create your ItaBEES account <ArrowUpRight /></Link></div>
          <Link to="/admin/login" onClick={closeMenu}>Login as admin <ArrowUpRight /></Link>
        </div>
      </div>
    </nav>
    <div className="header-actions">
      <div className={`nav-register header-account ${registerOpen ? "is-open" : ""}`} onMouseEnter={() => { if (isDesktop()) { setRegisterOpen(true); setActiveGroup(null); } }} onFocus={() => { if (isDesktop()) setRegisterOpen(true); }} onMouseLeave={() => { if (isDesktop()) setRegisterOpen(false); }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setRegisterOpen(false); }} onKeyDown={event => { if (event.key === "Escape") setRegisterOpen(false); }}>
        <button className="nav-register-trigger" type="button" aria-expanded={registerOpen} aria-controls="nav-register-popover" onClick={() => { setActiveGroup(null); setRegisterOpen(current => !current); }}>Login<span className="nav-group-chevron" aria-hidden="true" /></button>
        <div className="nav-register-popover" id="nav-register-popover" aria-label="Account options">
          <p className="nav-account-copy">Already registered for a program,</p>
          <Link className="button button-yellow nav-account-login" to="/login" onClick={closeMenu}>Login <ArrowUpRight /></Link>
          <div className="nav-account-new"><p>Not yet a user?</p><Link to="/signup" onClick={closeMenu}>Create your ItaBEES account <ArrowUpRight /></Link></div>
          <Link to="/admin/login" onClick={closeMenu}>Login as admin <ArrowUpRight /></Link>
        </div>
      </div>
      <NavLink className="nav-cta" to="/donate" onClick={closeMenu}>DONATE <span aria-hidden="true"><ArrowUpRight /></span></NavLink>
      <button className={`menu-toggle ${open ? "is-open" : ""}`} type="button" aria-label="Toggle navigation" aria-expanded={open} aria-controls="main-navigation" onClick={() => { setOpen(!open); setActiveGroup(null); setRegisterOpen(false); }}><span /><span /></button>
    </div>
  </header>;
}
