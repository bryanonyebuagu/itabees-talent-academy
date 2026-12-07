export const JERSEY_SIZES = ['3XS', '2XS', 'XS', 'S', 'M', 'L', 'XL', 'Other'];
export const PLAYING_LEVELS = ['New to soccer', 'Recreational', 'Competitive', 'Other'];
export const POSITIONS = ['Forward', 'Midfielder', 'Defender', 'Goalkeeper', 'Unsure'];
export const PRIVATE_FOCUS = ['First touch and ball control', 'Dribbling', 'Passing and receiving', 'Shooting and finishing', 'Position-specific skills', 'Unsure'];
export const MENTORSHIP_FOCUS = ['Confidence', 'Setting goals', 'Training habits', 'Balancing school and soccer', 'College recruiting', 'Preparing for the next level', 'Unsure'];
export const ASSISTANCE_TYPES = ['Reduced program fee', 'Payment plan', 'Full fee assistance', 'Unsure'];
export const SESSION_FREQUENCIES = ['One session', 'Weekly', 'Every other week', 'Unsure'];
export const MEETING_FORMATS = ['Virtual', 'In person', 'Either'];
// Dates and any fees are confirmed by the academy. Mark a session "full" to accept waitlist entries.
export const CAMP_SESSIONS = [
  { id: 'soccer-camp', name: 'Soccer Camp', status: 'open' },
  { id: 'soccer-clinic', name: 'Soccer Clinic', status: 'open' },
];
export const FORM_TYPES = {
  'supplemental-training': { title: 'Supplemental Training Enrollment', button: 'Continue to Payment', description: 'Complete your player and parent information, then continue to secure monthly payment. Applying for assistance sends your application to academy review without payment.' },
  'group-session': { title: 'Group Training Single Session', button: 'Continue to Payment', description: 'Register your player for one group training session. This is a one-time payment with no monthly subscription or training kit fee.' },
  'financial-assistance': { title: 'Financial Assistance Application', button: 'Submit Assistance Application', description: 'Apply before paying. Your application goes directly to academy review and requires no payment.' },
  'private-training': { title: 'One-on-One Training Registration', button: 'Continue to Payment', description: 'Tell us what your player wants to work on, then review your 60-minute session and total before paying. Member rates require a verified active membership.' },
  mentorship: { title: 'One-on-One Mentorship Application', button: 'Continue to Payment', description: 'Share the guidance your player needs, then review your 30-minute session and total. Checkout opens after the academy confirms mentorship pricing. Member rates require a verified active membership.' },
  'camps-clinics': { title: 'Camps & Clinics Registration', button: 'Register for Camp or Clinic', description: 'Choose a camp or clinic and register your player. The academy will follow up with session details and any applicable payment instructions. Full sessions accept waitlist entries.' },
  'international-experiences': { title: 'International Soccer & Cultural Experiences Interest List', button: 'Join the Interest List', description: 'For players under 18, please have a parent or guardian complete this form. Submitting this form expresses interest only. There is no payment or travel commitment.' },
};
export const REQUEST_RECEIVED = 'Your request has been received! Thank you for your interest in ITABEES Talent Academy. Our team will review your request and follow up by email with next steps.';
export const ASSISTANCE_RECEIVED = 'Your application for financial assistance has been received! We will review the application within 5 to 7 business days, and a team member will reach out to discuss next steps.';
export const WAIVER_VERSION = '2026-11-28';
export function formTypeForProgram(program) {
  return program?.billingMode === 'single-session' ? 'group-session' : program?.duration === 'Monthly' ? 'supplemental-training' : program?.id === 'player-mentorship' ? 'mentorship' : 'private-training';
}
export const initialApplication = {
  playerFirstName: '', playerLastName: '', birthDate: '', gender: '', club: '', playingLevel: '', positions: [], goals: '', existingParticipant: '', comments: '',
  guardianFirstName: '', guardianLastName: '', email: '', secondaryEmail: '', phone: '', secondaryPhone: '', address: '', city: '', state: '', zip: '',
  jerseySize: '', financialAssistance: '', financialNeed: '', assistanceType: '', trainingFocus: [], preferredSchedule: '', sessionFrequency: '', currentMember: '', mentorshipFocus: [], mentorshipGoals: '', meetingFormat: '', campId: '', trip: '', guardianTravel: '', waiverAccepted: false, photoPermission: false,
};

export const TRAVEL_LEVELS = ['Recreational', 'School', 'Competitive club or academy', 'Other'];
export const TRAVEL_EXPERIENCES = ['Training camps abroad', 'International tournaments', 'A combined soccer and cultural trip', 'Open to any'];
export const TRAVEL_WINDOWS = ['Summer', 'Spring break', 'Winter break', 'Other', 'Flexible'];
export const TRAVEL_CONFIRMATION = "Thanks for your interest in ITABEES Talent Academy's International Soccer & Cultural Experiences program! We'll email you as trip details become available, including destinations, dates, estimated costs, and eligibility.";
