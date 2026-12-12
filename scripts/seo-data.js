import {programDetails} from '../src/data/programDetails.js';
export const origin='https://itabeestalentacademy.com';
export const brand='ItaBEES Talent Academy';
const entries=[
['/','Youth Soccer Training & Player Development','Develop soccer skills, confidence and character with ItaBEES Talent Academy. Explore group training, one-on-one coaching, mentorship and player pathways.'],
['/programs','Soccer Training Programs','Explore recreational and elite group training, one-on-one coaching, mentorship, camps and international soccer experiences at ItaBEES Talent Academy.'],
['/about','About Our Academy','Learn why ItaBEES Talent Academy exists and how character, education, excellence and soccer guide our approach to developing young players.'],
['/player-development','Player Development','Discover our approach to technical, tactical, mental and personal development for young soccer players ages 5–19.'],
['/player-pathway','Soccer Player Pathways','Explore development, college, professional and international soccer pathways with ItaBEES Talent Academy.'],
['/assessments','Player Assessments','Learn how player assessments help identify strengths, development needs and the right training group at ItaBEES Talent Academy.'],
['/coaches','Meet Our Coaches','Meet the coaching team helping young players build soccer skills, confidence and character at ItaBEES Talent Academy.'],
['/college-pathway','College Soccer Pathway','Explore how ItaBEES Talent Academy supports player development and preparation for college soccer opportunities.'],
['/events','Academy News & Events','Follow ItaBEES Talent Academy news, community events and highlights from our soccer clinics and academy activities.'],
['/contact','Contact the Academy','Contact ItaBEES Talent Academy with questions about soccer programs, registration, coaching and opportunities to get involved.'],
['/gallery','Soccer Training Photo Gallery','See ItaBEES Talent Academy in action through photos of training sessions, young players, coaches and community activities.'],
['/faq','Frequently Asked Questions','Find answers to common questions about ItaBEES Talent Academy programs, training, registration and player development.'],
['/eligibility','Program Eligibility','Learn about eligibility and participation in ItaBEES Talent Academy soccer development programs.'],
['/get-involved','Get Involved','Support young soccer players through volunteering, partnerships and community involvement with ItaBEES Talent Academy.'],
['/donate','Support Youth Soccer','Help ItaBEES Talent Academy create opportunities for young players to develop their soccer skills and reach their potential.'],
['/register','Register for Soccer Programs','Choose an ItaBEES Talent Academy program and explore available registration options for your player.'],
['/camps-and-clinics','Soccer Camps & Clinics','Explore soccer camps and clinics that help players build skills, confidence and teamwork with ItaBEES Talent Academy.'],
['/mentorship','Player Mentorship','Explore personalized player mentorship focused on confidence, character and development at ItaBEES Talent Academy.'],
['/international-experiences','International Soccer Experiences','Explore international soccer and cultural experiences with ItaBEES Talent Academy. Learn about opportunities for players to broaden their horizons.'],
];
export const pages=Object.fromEntries([...entries,...programDetails.map(p=>['/programs/'+p.slug,p.name,p.summary])].map(([path,title,description])=>[path,{title:title+' | '+brand,description}]));
export const aliases={'/about-us':'/about','/book-online':'/programs','/event-list':'/events','/donate-page':'/donate','/thank-you-page':'/thank-you','/thank-you-page-2':'/thank-you'};
export function metadata(path){return pages[path]||{title:'Account & Registration | '+brand,description:'Secure account and registration services for '+brand+'.',noindex:true};}
