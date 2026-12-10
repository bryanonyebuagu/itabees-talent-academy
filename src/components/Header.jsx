import { programLoginPath } from "../data/registrationNavigation";
import { programDetails } from "../data/programDetails";
import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import ArrowUpRight from "./ArrowUpRight";
import logo from "../assets/logo.jpeg";

const groups = [
  { label: "Programs", links: [["Programs", "/programs"], ...programDetails.map(program => [program.name, `/programs/${program.slug}`])] },
  { label: "About", links: [["About Us", "/about"], ["Our Team", "/coaches"], ["Gallery", "/gallery"], ["Contact", "/contact"]] },
  { label: "Apply", links: [["Register for a program", "/register"]] },
  { label: "Resources", links: [["FAQ", "/faq"], ["News & Events", "/events"], ["Eligibility", "/eligibility"]] },
];

export default function Header() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [activeGroup, setActiveGroup] = useState(null);
  const [registerOpen, setRegisterOpen] = useState(false);
  const location=useLocation();
  const { pathname } = location;
  const isDesktop = () => window.matchMedia("(min-width: 1101px)").matches;
  const closeMenu = () => { setOpen(false); setActiveGroup(null); setRegisterOpen(false); };
  return <header className="site-header">
    <Link className="brand" to="/" onClick={closeMenu} aria-label="ItaBEES Talent Academy home"><span className="brand-logo"><img src={logo} alt="" /></span><span className="brand-wordmark"><strong><span className="brand-ita">Ita</span><span className="brand-bees">BEES</span></strong><small>TALENT ACADEMY</small></span></Link>
    <nav className={`navigation ${open ? "is-open" : ""}`} id="main-navigation" aria-label="Main navigation">
      {pathname !== "/" && <NavLink to="/" end onClick={closeMenu}>Home</NavLink>}
      {groups.map(({ label, links }) => <div className={`nav-group ${activeGroup === label ? "is-active" : ""}`} key={label} onMouseEnter={() => { if (isDesktop()) setActiveGroup(label); }} onMouseLeave={() => { if (isDesktop()) setActiveGroup(null); }} onFocus={() => { if (isDesktop()) setActiveGroup(label); }} onBlur={event => { if (isDesktop() && !event.currentTarget.contains(event.relatedTarget)) setActiveGroup(null); }}><button className="nav-group-trigger" type="button" aria-expanded={activeGroup === label} aria-controls={`nav-panel-${label.toLowerCase()}`} onClick={() => { setRegisterOpen(false); if (label === "Programs" && isDesktop()) navigate("/programs"); setActiveGroup(current => isDesktop() ? label : current === label ? null : label); }}>{label}<span className="nav-group-chevron" aria-hidden="true" /></button><div className="nav-group-panel" id={`nav-panel-${label.toLowerCase()}`}><span className="nav-group-kicker">EXPLORE {label.toUpperCase()}</span>{links.map(([name, to]) => <NavLink key={to} to={to} onClick={closeMenu}>{name}<ArrowUpRight /></NavLink>)}</div></div>)}
      <NavLink to="/player-pathway" onClick={closeMenu}>Player Pathway</NavLink>
      <div className={`nav-register ${registerOpen ? "is-open" : ""}`} onMouseLeave={() => { if (isDesktop()) setRegisterOpen(false); }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setRegisterOpen(false); }} onKeyDown={event => { if (event.key === "Escape") setRegisterOpen(false); }}>
        <button className="nav-register-trigger" type="button" aria-expanded={registerOpen} aria-controls="nav-register-popover" onClick={() => { setActiveGroup(null); setRegisterOpen(current => !current); }}>Login<span className="nav-group-chevron" aria-hidden="true" /></button>
        <div className="nav-register-popover" id="nav-register-popover" aria-label="Account options">
          <p className="nav-account-copy">Already registered for a program,</p>
          <Link className="button button-yellow nav-account-login" to={programLoginPath(location)} onClick={closeMenu}>Login <ArrowUpRight /></Link>
          <div className="nav-account-new"><p>Not yet a user?</p><Link to="/signup" onClick={closeMenu}>Create your ItaBEES account <ArrowUpRight /></Link></div>
          <Link to="/admin/login" onClick={closeMenu}>Login as admin <ArrowUpRight /></Link>
        </div>
      </div>
    </nav>
    <div className="header-actions">
      <Link className="nav-cta" to="/donate" onClick={closeMenu}>DONATE <span aria-hidden="true"><ArrowUpRight /></span></Link>
      <button className={`menu-toggle ${open ? "is-open" : ""}`} type="button" aria-label="Toggle navigation" aria-expanded={open} aria-controls="main-navigation" onClick={() => { setOpen(!open); setActiveGroup(null); setRegisterOpen(false); }}><span /><span /></button>
    </div>
  </header>;
}
