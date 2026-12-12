import fs from 'node:fs/promises';
import path from 'node:path';
import {createServer} from 'vite';
import {createElement as h} from 'react';
import {renderToString} from 'react-dom/server';
import {MemoryRouter,Routes,Route} from 'react-router-dom';
import {pages,metadata,origin,brand} from './seo-data.js';
const server=await createServer({server:{middlewareMode:true},appType:'custom'});
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const modules={'/':'Home','/about':'About','/programs':'Programs','/player-development':'PlayerDevelopment','/player-pathway':'PlayerPathway','/assessments':'Assessments','/coaches':'Coaches','/college-pathway':'CollegePathway','/events':'Events','/contact':'Contact','/donate':'Donate','/register':'Register','/camps-and-clinics':'CampsAndClinics','/mentorship':'Mentorship','/international-experiences':'InternationalExperiences'};
try{
 const manifest=JSON.parse(await fs.readFile('dist/.vite/manifest.json','utf8'));
 const assetMap=new Map(Object.entries(manifest).filter(([,v])=>v.src).map(([key,v])=>['/'+key,'/'+v.file]));
 const {default:Header}=await server.ssrLoadModule('/src/components/Header.jsx');const {default:Footer}=await server.ssrLoadModule('/src/components/Footer.jsx');
 const {ToastProvider}=await server.ssrLoadModule('/src/portal/ToastProvider.jsx');
 const files=await fs.readdir('dist',{recursive:true});
 for(const file of files.filter(f=>f.endsWith('.html'))){const route='/'+file.replaceAll('\\','/').replace(/\/?index\.html$/,'');const data=metadata(route);const destination=path.join('dist',file);let html=await fs.readFile(destination,'utf8');html=html.replace(/<title>[\s\S]*?<\/title>/,'').replace(/<meta name="description"[^>]*>/,'');
 const graph={'@context':'https://schema.org','@type':'Organization','@id':origin+'/#organization',name:brand,url:origin,logo:origin+'/favicon.jpeg'};
 html=html.replace('</head>',`<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><title>${escape(data.title)}</title><meta name="description" content="${escape(data.description)}"><meta name="robots" content="${data.noindex?'noindex, nofollow':'index, follow'}"><link rel="canonical" href="${origin+route}"><meta property="og:type" content="website"><meta property="og:site_name" content="${brand}"><meta property="og:title" content="${escape(data.title)}"><meta property="og:description" content="${escape(data.description)}"><meta property="og:url" content="${origin+route}"><meta property="og:image" content="${origin}/favicon.jpeg"><meta name="twitter:card" content="summary"><meta name="twitter:title" content="${escape(data.title)}"><meta name="twitter:description" content="${escape(data.description)}"><meta name="twitter:image" content="${origin}/favicon.jpeg">${route==='/'?'<script type="application/ld+json">'+JSON.stringify(graph)+'</script>':''}</head>`);
 if(pages[route]){let Component;if(route.startsWith('/programs/'))Component=(await server.ssrLoadModule('/src/pages/ProgramDetail.jsx')).default;else if(modules[route])Component=(await server.ssrLoadModule('/src/pages/'+modules[route]+'.jsx')).default;else {const exports=await server.ssrLoadModule('/src/pages/ExplorePages.jsx');Component=exports[{'/gallery':'Gallery','/faq':'FAQ','/eligibility':'Eligibility','/get-involved':'GetInvolved'}[route]];}
 let markup=renderToString(h(ToastProvider,null,h(MemoryRouter,{initialEntries:[route]},h(Header),h(Routes,null,h(Route,{path:route.startsWith('/programs/')?'/programs/:slug':route,element:h(Component)})),h(Footer))));
 for(const [source,target]of assetMap)markup=markup.replaceAll(source,target).replaceAll(encodeURI(source),target);
 if(markup.includes('/src/assets/'))throw new Error('Unresolved image on '+route+' '+markup.match(/(?:src|srcSet)="[^"]*\/src\/assets\/[^"]*/g)?.slice(0,3));
 html=html.replace('<div id="root"></div>','<div id="root">'+markup+'</div>');
 }
 await fs.writeFile(destination,html);
 }
 await fs.writeFile('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+Object.keys(pages).map(p=>'<url><loc>'+origin+p+'</loc></url>').join('')+'</urlset>');
 await fs.writeFile('dist/robots.txt','User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: '+origin+'/sitemap.xml\n');
 console.log('SEO metadata and rendered content generated for '+Object.keys(pages).length+' public pages.');
}finally{await server.close();}
