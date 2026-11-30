import { useState } from 'react';
import ArrowUpRight from './ArrowUpRight';
import { TRAVEL_LEVELS, TRAVEL_EXPERIENCES, TRAVEL_WINDOWS } from '../data/applicationForms';

export default function TravelInterestForm({ onComplete, busy, error }) {
  const [values,setValues] = useState({name:'',email:'',phone:'',age:'',city:'',state:'',playingLevel:'',experiences:[],travelWindows:[],guardianTravel:'',comments:''});
  const [validation,setValidation] = useState('');
  const update = key => event => setValues(current => ({...current,[key]:event.target.value}));
  const toggle = key => event => setValues(current => ({...current,[key]:event.target.checked ? [...current[key],event.target.value] : current[key].filter(value=>value!==event.target.value)}));
  const submit = event => { event.preventDefault();setValidation('');if(!values.experiences.length || !values.travelWindows.length){setValidation('Select at least one experience and one travel window.');return;}onComplete({...values,applicationType:'international-experiences',sourceType:'international-experiences'}); };
  const multi = (key,label,options) => <fieldset className="registration-choice application-options"><legend>{label} *</legend>{options.map(option=><label key={option}><input type="checkbox" name={key} value={option} checked={values[key].includes(option)} onChange={toggle(key)}/>{option}</label>)}</fieldset>;
  return <form className="checkout-form travel-interest-form" onSubmit={submit}><p>About two minutes to complete.</p><div className="checkout-fields">
    <label className="application-wide">Parent or guardian full name, or your name if you are 18 or older *<input name="name" required autoComplete="name" maxLength="120" value={values.name} onChange={update('name')}/></label>
    <label>Email address *<input name="email" required type="email" autoComplete="email" maxLength="254" value={values.email} onChange={update('email')}/></label><label>Phone number <span className="application-optional">(optional)</span><input name="phone" type="tel" autoComplete="tel" value={values.phone} onChange={update('phone')}/></label>
    <label>How old is the player? *<input name="age" required type="number" min="1" max="99" step="1" value={values.age} onChange={update('age')}/></label>
    <label>Where does the player currently live? City *<input name="city" required maxLength="120" value={values.city} onChange={update('city')}/></label><label>State *<input name="state" required maxLength="120" value={values.state} onChange={update('state')}/></label>
    <label>What level does the player currently play? *<select name="playingLevel" required value={values.playingLevel} onChange={update('playingLevel')}><option value="" disabled>Select playing level</option>{TRAVEL_LEVELS.map(value=><option key={value}>{value}</option>)}</select></label>
    {multi('experiences','Which experiences interest your family? Select all that apply.',TRAVEL_EXPERIENCES)}
    {multi('travelWindows','When would your family be most likely to travel? Select all that apply.',TRAVEL_WINDOWS)}
    <label className="application-wide">Would a parent or guardian be interested in traveling with the player? <span className="application-optional">(optional)</span><select name="guardianTravel" value={values.guardianTravel} onChange={update('guardianTravel')}><option value="">Select an option</option>{['Yes','No','Maybe',"Doesn't apply"].map(value=><option key={value}>{value}</option>)}</select></label>
    <label className="application-wide">Is there anything you would like us to know? <span className="application-optional">(optional)</span><textarea name="comments" rows="4" maxLength="2000" value={values.comments} onChange={update('comments')}/></label>
  </div>{(validation||error)&&<p className="form-error" role="alert">{validation||error}</p>}<button className="button button-yellow" disabled={busy} type="submit">{busy?'Submitting...':'Join the Interest List'} <ArrowUpRight/></button></form>;
}
