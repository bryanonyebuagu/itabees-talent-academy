import { TrainingScheduleSummary } from "./LiveSchedules";
import ProgramRatesCatalog from "./ProgramRatesCatalog";
import { useProgramAccess } from "../components/ProgramAccessContext";
import { programDetails } from "../data/programDetails";
import { billingDate } from "../data/membership";
import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "@firebase/auth";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate, useOutletContext } from "react-router-dom";
import logo from "../assets/logo.jpeg";
import { authorizedFetch, firebaseReady, memberAuth } from "../services/firebase";
import { EmptyState, Metric, PageHeading, Panel, Status } from "./PortalUI";
import PortalIcon from "./PortalIcon";
import "./portal.css";

const menu = {
  member: [["Overview", "/dashboard", "dashboard"], ["My programmes", "/dashboard/my-programmes", "programmes"], ["Training schedule", "/dashboard/schedule", "timetable"], ["Past programs", "/dashboard/past-programs", "history"], ["Member discounts", "/dashboard/member-rates", "discount"], ["Support", "/dashboard/support", "messages"]],
  admin: [["Overview", "/admin", "dashboard"], ["Registrations", "/admin/players", "players"], ["Program schedules", "/admin/timetable", "timetable"], ["Member & non-member rates", "/admin/rates", "programmes"], ["Program requests & registrations", "/admin/applications", "players"], ["Financial assistance requests", "/admin/financial-assistance", "players"], ["Support inbox", "/admin/support", "messages"]],
};

function CancelMembership({ item, preview, refresh }) {
  const [confirming,setConfirming]=useState(false), [busy,setBusy]=useState(false), [notice,setNotice]=useState('');
  const cancel=async()=>{
    if (preview) {setNotice('Cancellation is unavailable in preview.');return;}
    setBusy(true);setNotice('');
    try {
      const response=await authorizedFetch('/api/portal/billing',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'cancel',registrationId:item.id})});
      const result=await response.json();
      if (!response.ok) throw new Error(result.error || 'Cancellation could not be confirmed.');
      setNotice(`Future charges stopped. Last day of access: ${billingDate(Date.parse(result.accessEndsAt))}.${result.emailSent?' Confirmation emailed.':' Confirmation email could not be delivered; your cancellation is saved.'}`);setConfirming(false);refresh();
    } catch (error) {setNotice(error.message);} finally {setBusy(false);}
  };
  return <div className="membership-cancel">{item.cancelRequestedAt ? <p>Future charges stopped. Last day of access: {billingDate(Date.parse(item.accessEndsAt))} (Eastern).</p> : confirming ? <><p>Cancel only {item.participantName}’s membership? Your player keeps access through the paid period. This stops future charges; registration fee refunds are handled separately.</p><button className="portal-button" disabled={busy} onClick={cancel}>{busy?'Canceling…':'Confirm cancellation'}</button><button className="portal-button" disabled={busy} onClick={()=>setConfirming(false)}>Keep membership</button></> : <button className="portal-button" onClick={()=>setConfirming(true)}>Cancel Membership</button>}{notice && <p role="status">{notice}</p>}</div>;
}

function ManageBilling({ preview = false }) {
  const [error, setError] = useState("");
  const open = async () => {
    if (preview) { setError("Billing is unavailable in the local preview."); return; }
    try {
      setError("");
      const response = await authorizedFetch("/api/portal/billing", { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not open billing.");
      window.location.assign(result.url);
    } catch (caught) { setError(caught.message); }
  };
  return <><button className="portal-button portal-button-primary" type="button" onClick={open}>Manage Membership & payment method</button>{error && <p role="alert">{error}</p>}</>;
}

export function LivePortalLayout({ mode }) {
  const access=useProgramAccess();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const preview = import.meta.env.DEV && (new URLSearchParams(search).has("preview") || sessionStorage.getItem("itabees-live-preview") === mode);
  if (preview) sessionStorage.setItem("itabees-live-preview", mode);
  const previewEmail = import.meta.env.DEV ? import.meta.env.VITE_PREVIEW_EMAIL || "preview@example.com" : "preview@example.com";
  const previewRegistration = { id: "preview", participantName: "Sample Player", guardianName: "Sample Guardian", email: previewEmail, phone: "Sample contact", programName: "Player Development Academy", duration: "12 weeks (sample)", status: "awaiting_admin", createdAt: new Date().toISOString() };
  const [user, setUser] = useState(preview ? { email: previewEmail } : undefined);
  const [role, setRole] = useState(preview ? "ready" : firebaseReady ? "checking" : "unconfigured");
  const [data, setData] = useState(preview ? { registrations: mode === "admin" ? [previewRegistration] : [{ ...previewRegistration, status: "active" }], tickets: [], pendingApproval: false } : null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem(`itabees-${mode}-theme`) || (mode === "admin" ? "dark" : "light"));
  const root = mode === "admin" ? "/admin" : "/dashboard";
  useEffect(() => {
    if (preview || !firebaseReady) return;
    return onAuthStateChanged(memberAuth, async current => {
      setUser(current);
      if (!current) { setRole("guest"); return; }
      const token = await current.getIdTokenResult();
      setRole(mode === "admin" && token.claims.admin !== true ? "forbidden" : "ready");
    });
  }, [mode, preview]);
  useEffect(() => {
    if (role !== "ready" || preview) return;
    let active = true;
    authorizedFetch(mode === "admin" ? "/api/portal/admin" : "/api/portal/me").then(async response => { const body = await response.json().catch(() => null); if (!response.ok || !body) throw new Error(body?.error || "Dashboard information is temporarily unavailable. Please try again."); if (active) { setData(body); setError(""); } }).catch(caught => { if (active) setError(caught.message); });
    return () => { active = false; };
  }, [role, mode, pathname, refreshKey, preview]);
  useEffect(() => {
    if (mode === "admin" && window.matchMedia("(max-width: 900px)").matches) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [mode, pathname]);
  const logout = async () => { if (preview) sessionStorage.removeItem("itabees-live-preview"); else await signOut(memberAuth); navigate(mode === "admin" ? "/admin/login" : "/login"); };
  if (role === "unconfigured") return <div className="portal-gate"><h1>Dashboard setup is pending.</h1><p>The academy needs to connect its Firebase project before accounts can be used.</p><Link to="/">Return to website</Link></div>;
  if (role === "checking" || user === undefined) return <div className="portal-gate" role="status">Checking your account…</div>;
  if (role === "guest") return <Navigate to={mode === "admin" ? "/admin/login" : "/login"} replace />;
  if (role === "forbidden") return <div className="portal-gate"><h1>Administrator access required.</h1><p>Your account does not have permission to open this dashboard.</p><Link to="/dashboard">Go to your dashboard</Link></div>;
  if (error && !data) return <div className="portal-gate" role="alert"><h1>Dashboard temporarily unavailable.</h1><p>{error}</p><button type="button" onClick={() => setRefreshKey(value => value + 1)}>Try again</button></div>;
  return <div className={`portal portal-${mode} portal-theme-${theme}`}><aside className={`portal-sidebar ${menuOpen ? "is-open" : ""}`}><Link className="portal-brand" to={root} onClick={() => setMenuOpen(false)}><span className="portal-brand-mark"><img src={logo} alt="" /></span><span><strong><span className="brand-ita">Ita</span><span className="brand-bees">BEES</span></strong><small>TALENT ACADEMY</small></span></Link><div className="portal-sidebar-label">{mode === "admin" ? "ADMINISTRATION" : "PLAYER PORTAL"}</div><nav className="portal-nav">{menu[mode].filter(([,path]) => path !== "/dashboard/member-rates" || access.eligible).map(([label,path,icon]) => <NavLink key={path} end={path === root} to={path} onClick={() => setMenuOpen(false)}><PortalIcon name={icon} size={19}/><span>{label}</span></NavLink>)}</nav><div className="portal-sidebar-foot"><Link to="/" className="portal-public-link"><span className="portal-public-icon"><PortalIcon name="arrow" size={17}/></span><span><strong>Public website</strong><small>Explore ItaBEES</small></span></Link><button className="portal-logout-link" type="button" onClick={logout}><PortalIcon name="logout" size={18}/><span>Log out</span></button></div></aside>{menuOpen && <button className="portal-scrim" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <div className="portal-workspace"><header className="portal-topbar"><div className="portal-topbar-left"><button className="portal-menu-button" type="button" aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(value => !value)}><PortalIcon name="menu" size={22}/></button><button className="portal-back-button" type="button" aria-label="Go back" onClick={() => navigate(-1)}><PortalIcon name="back" size={18}/></button><nav className="portal-breadcrumb"><Link to={root}>{mode === "admin" ? "Administration" : "Member space"}</Link><PortalIcon name="chevron" size={14}/><strong>{menu[mode].find(([,path]) => path === pathname)?.[0] || "Overview"}</strong></nav></div><div className="portal-topbar-right"><button className="portal-theme-toggle" type="button" aria-label="Toggle light and dark mode" onClick={() => { const next = theme === "dark" ? "light" : "dark"; setTheme(next); localStorage.setItem(`itabees-${mode}-theme`, next); }}><PortalIcon name={theme === "dark" ? "sun" : "moon"} size={19}/><span className="portal-theme-tooltip">{theme === "dark" ? "Light mode" : "Dark mode"}</span></button><div className="portal-user"><span className="portal-avatar">{(user.email || "I")[0].toUpperCase()}</span><span><strong>{user.email}</strong><small>{mode === "admin" ? "Administrator" : "Member"}</small></span></div></div></header><main className="portal-main">{preview && <p className="portal-preview-note">LOCAL PREVIEW · Sample information only. Payments, approvals and emails are not active here.</p>}{error && <p className="portal-error" role="alert">{error}</p>}<Outlet context={{ data, user, mode, preview, refresh: () => setRefreshKey(value => value + 1) }} /></main></div></div>;
}

export function LiveOverview() {
  const access=useProgramAccess();
  const { data, mode, preview } = useOutletContext();
  if (!data) return <p role="status">Loading dashboard…</p>;
  if (mode === "admin") return <><PageHeading eyebrow="ADMIN / OVERVIEW" title="Academy command centre" description="Verified registrations and support activity."/><div className="portal-metrics"><Metric label="Registered players" value={data.registrations.length} detail="Payment and approval status tracked" icon="players"/><Metric label="Awaiting approval" value={data.registrations.filter(item => item.status === "awaiting_admin").length} detail="Confirm these payments" icon="check"/><Metric label="Program applications" value={(data.applicationRequests || []).length} detail="Requests, camps and travel interest" icon="players"/><Metric label="Support requests" value={data.tickets.length} detail="Member conversations" icon="messages"/></div><TrainingScheduleSummary mode="admin" preview={preview}/><div className="portal-grid portal-grid-2 portal-section-gap"><Panel title="Recent registrations" action={<Link to="/admin/players">View all →</Link>}>{data.registrations.slice(0,5).map(item => <div className="live-row" key={item.id}><strong>{item.participantName}</strong><span>{item.programName}</span></div>)}{!data.registrations.length && <EmptyState title="No registrations yet" body="Paid registrations will appear here after Stripe verification."/>}</Panel><Panel title="Support inbox" action={<Link to="/admin/support">View messages →</Link>}>{data.tickets.slice(0,5).map(item => <div className="live-row" key={item.id}><strong>{item.subject}</strong><span>{item.email}</span></div>)}{!data.tickets.length && <EmptyState title="No support messages" body="Member questions will appear here."/>}</Panel></div></>;
  return <><PageHeading eyebrow="MY ACADEMY / OVERVIEW" title="Your player space" description="Explore academy programs and manage your registrations."/><div className="portal-metrics"><Metric label="Current programs" value={data.registrations.length} detail="Paid registrations" icon="programmes"/></div><TrainingScheduleSummary preview={preview}/><Panel title="Your programs" eyebrow="CURRENT DEVELOPMENT" className="portal-section-gap">{data.registrations.map(item => <div className="live-program" key={item.id}><h3>{item.programName}</h3><p>{item.participantName} · {item.duration}</p><Status value={item.status}/></div>)}{!data.registrations.length && <EmptyState title="No paid program yet" body="Choose a program to register. Your program appears here after secure payment confirmation."/>}<Link className="portal-inline-link" to="/register">Explore programs →</Link></Panel>{access.eligible ? <section className="portal-section-gap" aria-label="Programs and member rates"><ProgramRatesCatalog /></section> : <Panel title="Available programs" className="portal-section-gap"><div className="portal-grid portal-grid-2">{programDetails.map(program=><div className="live-program" key={program.slug}><h3>{program.name}</h3><p>{program.summary}</p><Link className="portal-button portal-button-primary" to={`/programs/${program.slug}`}>View program & register</Link></div>)}</div></Panel>}<ReminderPreferences /></>;
}


export function MemberRegistration({children}) {
 const access=useProgramAccess();
 if(access.pending)return <p role="status">Checking membership…</p>;
 if(!access.eligible)return <Navigate to="/register" replace />;
 return <div className="portal-member-application">{children}</div>;
}

export function LiveRates() {
  const {mode}=useOutletContext();
  const access=useProgramAccess();
  if(mode !== "admin" && access.pending)return <p role="status">Checking membership…</p>;
  if(mode !== "admin" && !access.eligible)return <><PageHeading title="Member rates" description="Discounted program rates are available with an active academy membership."/><Link className="portal-button portal-button-primary" to="/programs">Explore programs</Link></>;
  return <><PageHeading title={mode === "admin" ? "Member & non-member rates" : "Member rates"} description={mode === "admin" ? "Current academy pricing for members and non-members." : "Explore your academy program discounts and register for your next program."}/>{access.testMembership&&<p className="test-membership-notice">Test membership preview. Live payments are disabled for this account.</p>}<ProgramRatesCatalog audience={mode === "admin" ? "public" : "member"} showHeading={false}/></>;
}

export function LivePastPrograms() {
  const {data}=useOutletContext();
  if(!data)return <p role="status">Loading past programs…</p>;
  const records=data.pastPrograms || [];
  return <><PageHeading title="Past programs" description="Your previous paid program registrations and player history."/><Panel title="Program history"><div className="portal-table-wrap"><table className="portal-table"><thead><tr>{["Player","Program","Registered","Amount paid","Status"].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{records.map(item=><tr key={item.id}><td>{item.participantName}</td><td>{item.programName}<small>{item.duration}</small></td><td>{new Date(item.createdAt).toLocaleDateString()}</td><td>{Number.isSafeInteger(item.amountCents) ? new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(item.amountCents/100) : '—'}</td><td><Status value={item.status}/></td></tr>)}</tbody></table>{!records.length&&<EmptyState title="No past programs yet" body="Your completed or ended paid programs will appear here."/>}</div></Panel></>;
}

export function LiveRegistrations() {
  const { data, mode, refresh, preview } = useOutletContext();
  const [approvalError, setApprovalError] = useState("");
  const approve = async id => { if (preview) { setApprovalError("Approval is disabled in local preview."); return; } try { setApprovalError(""); const response = await authorizedFetch("/api/portal/approve", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ registrationId: id }) }); const body = await response.json(); if (!response.ok) throw new Error(body.error); refresh(); } catch (error) { setApprovalError(error.message); } };
  if (!data) return <p role="status">Loading registrations…</p>;
  const records = data.registrations;
  return <><PageHeading eyebrow={mode === "admin" ? "ADMIN / PLAYERS" : "MY DEVELOPMENT"} title={mode === "admin" ? "Registrations" : "My programmes"} description={mode === "admin" ? "Player and guardian details from verified payments. Approve each payment to open member access." : "Your current program registrations."}/>{approvalError && <p className="portal-error" role="alert">{approvalError}</p>}<Panel title={`${records.length} ${mode === "admin" ? "registered players" : "programs"}`}><div className="portal-table-wrap"><table className="portal-table"><thead><tr><th>Player</th><th>Program</th><th>Duration</th>{mode === "admin" && <><th>Contact</th><th>Registered</th></>}<th>Status</th>{mode === "admin" && <th>Access</th>}</tr></thead><tbody>{records.map(item => <tr key={item.id}><td><strong>{item.participantName}</strong>{mode === "admin" && <small>{item.guardianName}</small>}</td><td>{item.programName}</td><td>{item.duration}</td>{mode === "admin" && <><td><a href={`mailto:${item.email}`}>{item.email}</a><small>{item.phone}</small><ApplicationDetails item={item} /></td><td>{new Date(item.createdAt).toLocaleDateString()}</td></>}<td><Status value={item.status}/>{mode === "member" && item.duration === "Monthly" && <CancelMembership item={item} preview={preview} refresh={refresh} />}</td>{mode === "admin" && <td>{item.status === "awaiting_admin" ? <button className="portal-button portal-button-primary" type="button" onClick={() => approve(item.id)}>Confirm payment</button> : "Approved"}</td>}</tr>)}</tbody></table>{!records.length && <EmptyState title="No registrations yet" body="Verified program payments will appear here."/>}</div></Panel>{mode === "member" && records.some(item => item.subscriptionId || item.scheduleId) && <div className="portal-section-gap"><ManageBilling preview={preview} /></div>}</>;
}

export function LiveSupport() {
  const { mode, data, refresh, preview } = useOutletContext();
  const [memberTickets, setMemberTickets] = useState([]), [subject, setSubject] = useState(""), [message, setMessage] = useState(""), [selected, setSelected] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { if (mode === "admin" || preview) return; authorizedFetch("/api/portal/support").then(response => response.json()).then(body => setMemberTickets(body.tickets || [])).catch(() => setNotice("Support messages are temporarily unavailable.")); }, [mode, preview]);
  const tickets = mode === "admin" ? data?.tickets || [] : memberTickets;
  const send = async event => { event.preventDefault(); if (preview) { setNotice("Support is disabled in local preview."); return; } setBusy(true); setNotice(""); try { const admin = mode === "admin"; const response = await authorizedFetch(admin ? "/api/portal/reply" : "/api/portal/support", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(admin ? { ticketId: selected || tickets[0]?.id, message } : { subject, message }) }); const body = await response.json(); if (!response.ok) throw new Error(body.error); setNotice(admin ? "Reply emailed to the member." : body.emailSent ? "Your message was sent to the academy." : "Your message was saved for the academy. Email notification is not configured yet."); setMessage(""); setSubject(""); if (admin) refresh(); else setMemberTickets(items => [ { id: body.id, ...body.ticket }, ...items ]); } catch (error) { setNotice(error.message); } finally { setBusy(false); } };
  const current = tickets.find(item => item.id === selected) || tickets[0];
  return <><PageHeading eyebrow={mode === "admin" ? "ADMIN / SUPPORT" : "HERE TO HELP"} title={mode === "admin" ? "Support inbox" : "Contact support"} description={mode === "admin" ? "Reply directly to members by email." : "Send the academy a question about your program or account."}/><div className="portal-grid portal-grid-2"><Panel title="Conversations">{tickets.map(ticket => <button className="live-ticket" type="button" key={ticket.id} onClick={() => setSelected(ticket.id)}><strong>{ticket.subject}</strong><small>{ticket.email} · {ticket.status}</small></button>)}{!tickets.length && <EmptyState title="No conversations yet" body="New support requests appear here."/>}</Panel><Panel title={mode === "admin" ? current?.subject || "Select a conversation" : "Send a message"}>{current?.messages.map((entry,index) => <div className="live-message" key={`${entry.sentAt}-${index}`}><strong>{entry.sender === "academy" ? "ItaBEES Support" : current.email}</strong><p>{entry.body}</p></div>)}<form className="live-support-form" onSubmit={send}>{mode !== "admin" && <label>Subject<input required minLength="3" maxLength="140" value={subject} onChange={event => setSubject(event.target.value)}/></label>}<label>{mode === "admin" ? "Reply to member" : "Your message"}<textarea required minLength={mode === "admin" ? 3 : 10} maxLength="4000" rows="5" value={message} onChange={event => setMessage(event.target.value)}/></label><button className="portal-button portal-button-primary" disabled={busy || (mode === "admin" && !current)} type="submit">{busy ? "Sending…" : mode === "admin" ? "Email reply" : "Send to support"}</button></form>{notice && <p role="status">{notice}</p>}</Panel></div></>;
}


function ApplicationDetails({ item }) {
  const label = key => key.replace(/([A-Z])/g, " $1").replace(/^./, c => c.toUpperCase());
  const entries = [...Object.entries(item).filter(([key]) => !["id", "application", "accessToken", "setupToken", "payloadHash"].includes(key)), ...Object.entries(item.application || {})];
  const display = value => value === null || value === undefined || value === "" ? "—" : Array.isArray(value) ? value.join(", ") || "—" : typeof value === "boolean" ? value ? "Yes" : "No" : typeof value === "object" ? JSON.stringify(value) : String(value);
  return <details className="registration-details"><summary>View full application</summary><table className="portal-table application-answer-table"><caption>Application details for {item.participantName}</caption><thead><tr><th scope="col">Field</th><th scope="col">Customer details</th></tr></thead><tbody>{entries.map(([key,value],index) => <tr key={`${key}-${index}`}><th scope="row">{label(key)}</th><td>{display(value)}</td></tr>)}</tbody></table></details>;
}

export function LiveAssistance() {
  const { data } = useOutletContext();
  if (!data) return <p role="status">Loading assistance requests…</p>;
  const requests = data.assistanceRequests || [];
  return <><PageHeading eyebrow="ADMINISTRATION" title="Financial assistance requests" description="Applications submitted for academy review. No payment is required." /><Panel title={`${requests.length} requests`}><div className="portal-table-wrap"><table className="portal-table"><caption className="portal-table-caption">Financial assistance customer details</caption><thead><tr>{["Player", "Parent / guardian", "Email", "Phone", "Submitted", "Status", "Application"].map(title => <th scope="col" key={title}>{title}</th>)}</tr></thead><tbody>{requests.map(item => <tr key={item.id}><td><strong>{item.participantName}</strong><small>Age {item.age}</small></td><td>{item.guardianName || "—"}</td><td><a href={`mailto:${item.email}`}>{item.email}</a></td><td><a href={`tel:${item.phone}`}>{item.phone || "—"}</a></td><td>{new Date(item.createdAt).toLocaleDateString()}</td><td>{item.status === "under_review" ? "Under review" : item.status}</td><td><ApplicationDetails item={item} /></td></tr>)}</tbody></table>{!requests.length && <EmptyState title="No assistance requests yet" body="Submitted financial assistance applications will appear here." />}</div></Panel></>;
}

function PrivatePricingSettings({ initial }) {
  const [amount,setAmount] = useState(String((initial?.mentorshipMemberRateCents ?? 6000)/100));
  const [confirmed,setConfirmed] = useState(initial?.mentorshipCheckoutConfirmed === true);
  const [notice,setNotice] = useState(''), [busy,setBusy] = useState(false);
  const save = async event => {
    event.preventDefault();setBusy(true);setNotice('');
    try {
      const response=await authorizedFetch('/api/portal/admin',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({mentorshipMemberRateCents:Math.round(Number(amount)*100),mentorshipCheckoutConfirmed:confirmed})});
      const body=await response.json();if(!response.ok)throw new Error(body.error || 'Pricing could not be saved.');
      setNotice(confirmed?'Mentorship pricing confirmed. Checkout is enabled.':'Pricing saved. Mentorship checkout remains disabled.');
    } catch(error){setNotice(error.message);}finally{setBusy(false);}
  };
  return <Panel title="Private program pricing"><form className="live-support-form private-pricing-settings" onSubmit={save}><p>Private training: $60 for verified active members, $75 standard. Mentorship standard rate: $75 per 30-minute session. Confirm the member rate below before enabling mentorship checkout.</p><label>Mentorship member rate ($ per session)<input required type="number" min="2" max="75" step="0.01" value={amount} onChange={event=>setAmount(event.target.value)}/></label><label><input type="checkbox" checked={confirmed} onChange={event=>setConfirmed(event.target.checked)}/> I confirm this mentorship member rate and enable checkout.</label><button className="portal-button portal-button-primary" disabled={busy} type="submit">{busy?'Saving...':'Save pricing'}</button>{notice&&<p role="status">{notice}</p>}</form></Panel>;
}

export function LiveApplications() {
  const { data } = useOutletContext();
  if (!data) return <p role="status">Loading applications...</p>;
  const records = data.applicationRequests || [];
  return <><PageHeading eyebrow="ADMINISTRATION" title="Program requests & registrations" description="Program applications, camps, waitlists and travel interest." /><PrivatePricingSettings initial={data.privatePricing} /><Panel title={`${records.length} submissions`}><div className="portal-table-wrap"><table className="portal-table"><thead><tr>{["Player", "Program / form", "Parent / guardian", "Contact", "Submitted", "Status", "Application"].map(title => <th key={title} scope="col">{title}</th>)}</tr></thead><tbody>{records.map(item => <tr key={item.id}><td>{item.participantName}</td><td>{item.programName}<small>{item.application?.campName || item.application?.trip || item.applicationType}</small></td><td>{item.guardianName}</td><td><a href={`mailto:${item.email}`}>{item.email}</a><small>{item.phone}</small></td><td>{new Date(item.createdAt).toLocaleDateString()}</td><td>{item.status.replaceAll('_', ' ')}</td><td><ApplicationDetails item={item} /></td></tr>)}</tbody></table>{!records.length && <EmptyState title="No submissions yet" body="Requests, camp registrations and travel interest will appear here." />}</div></Panel></>;
}

function ReminderPreferences() {
  const [enabled,setEnabled]=useState(false),[notice,setNotice]=useState('');
  useEffect(()=>{authorizedFetch('/api/portal/profile').then(r=>r.json()).then(p=>setEnabled(p.weeklyReminders===true)).catch(()=>{});},[]);
  const change=async event=>{const next=event.target.checked;try{const response=await authorizedFetch('/api/portal/profile',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({weeklyReminders:next})});if(!response.ok)throw new Error();setEnabled(next);setNotice('Email preferences saved.');}catch{setNotice('Could not save preferences. Please try again.');}};
  return <Panel title="Email preferences" className="portal-section-gap"><label><input type="checkbox" checked={enabled} onChange={change}/> Send me weekly program reminders until I enroll. Unsubscribe anytime.</label><p role="status">{notice}</p></Panel>;
}
