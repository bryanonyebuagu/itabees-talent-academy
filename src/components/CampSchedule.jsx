export default function CampSchedule() {
  return <section className="camp-schedule" aria-labelledby="camp-schedule-title">
    <h2 id="camp-schedule-title">Camps and <span className="editorial-accent">Clinics</span></h2>
    <div className="camp-schedule-scroll"><table><caption>Upcoming camps and clinics</caption><thead><tr>{['Camp or clinic', 'Dates', 'Time', 'Location', 'Age group', 'Standard rate', 'Member rate', 'Registration'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead><tbody><tr><td colSpan="8">Upcoming session details will be posted here when available.</td></tr></tbody></table></div>
  </section>;
}
