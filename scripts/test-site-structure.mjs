import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {defaultRoot,loadContent} from './content.mjs';
import {bySortDateDesc} from './components.mjs';
import {about,activities,conferences,home,projects} from './pages.mjs';

const data=loadContent();
const html=name=>fs.readFileSync(path.join(defaultRoot,`${name}.html`),'utf8');
const pages=Object.fromEntries(['index','about','research','projects','publications','patents','conferences','activities','cv'].map(name=>[name,html(name)]));
const expectedNav=[['About','about.html'],['Research','research.html'],['Publications','publications.html'],['Activities','activities.html'],['CV','cv.html']];
assert.deepEqual(data.site.navigation.filter(item=>item.visible!==false).map(item=>item.label),expectedNav.map(([label])=>label));
for(const [name,page] of Object.entries(pages)) {
  const nav=page.match(/<nav id="primary-nav"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(nav,`${name}: missing primary navigation`);
  for(const [label,href] of expectedNav) assert.ok(nav.includes(`href="${href}"`)&&nav.includes(`>${label}</a>`),`${name}: ${label} link missing`);
  assert.equal((nav.match(/<a\b/g)||[]).length,5,`${name}: unexpected primary navigation item`);
  assert.ok(page.includes('id="contact"'),`${name}: footer contact missing`);
}
for(const [name,links] of [['research',['research.html','projects.html']],['projects',['research.html','projects.html']],['publications',['publications.html','patents.html']],['patents',['publications.html','patents.html']]]) {
  const tabs=pages[name].match(/<nav class="section-tabs shell"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(tabs,`${name}: secondary tabs missing`);
  for(const href of links) assert.ok(tabs.includes(`href="${href}"`),`${name}: ${href} tab missing`);
  assert.ok(tabs.includes(`href="${name}.html" aria-current="page"`),`${name}: current tab not marked`);
}
assert.ok(!pages.publications.includes('href="conferences.html"')&&!pages.patents.includes('href="conferences.html"'),'Empty Conferences tab should be hidden');
assert.ok(pages.conferences.includes('http-equiv="refresh"')&&pages.conferences.includes('url=publications.html'),'Empty Conferences URL should redirect to Publications');
assert.equal(data.education.length,2);
assert.equal(data.experience.length,1);
assert.equal(data.awards.length,6);
assert.equal(data.projects.length,9);
assert.equal(new Set(data.projects.map(item=>item.title.trim().toLocaleLowerCase())).size,data.projects.length,'duplicate project titles');
assert.equal(data.patents.length,11);
for(const item of data.education) assert.ok(pages.about.includes(item.degree),`education missing: ${item.id}`);
assert.ok(!pages.about.includes('id="experience"'),'Duplicate current position should be omitted from About');
for(const item of data.awards) assert.ok(pages.about.includes(item.title),`honor missing: ${item.id}`);
for(const item of data.awards) assert.ok(pages.about.includes(`<h3>${item.englishTitle}</h3>`),`English honor title should lead: ${item.id}`);
for(const item of data.awards) assert.ok(pages.about.includes(`${item.englishOrganization} · ${item.type}`),`English honor organization should appear first: ${item.id}`);
assert.ok(!pages.about.includes('class="award-year"'),'About should list honors without year headings');
for(const item of data.awards) assert.ok(pages.about.includes(`class="award-entry" id="${item.id}"`),`honor should remain directly linkable: ${item.id}`);
assert.ok(pages.about.indexOf('id="education"')<pages.about.indexOf('id="recognition"'),'About section order is incorrect');
const sortedAwards=[...data.awards].sort((a,b)=>Number(b.year)-Number(a.year)||Number(a.order??999)-Number(b.order??999));
assert.deepEqual([...pages.about.matchAll(/class="award-entry" id="([^"]+)"/g)].map(match=>match[1]),sortedAwards.map(item=>item.id),'About honors order is incorrect');
for(const item of data.projects) assert.ok(pages.projects.includes(`id="${item.id}"`)||pages.projects.includes(item.title),`project missing: ${item.id}`);
const projectSections=['selected-projects','independent','industry','funded'];
assert.ok(projectSections.every((id,index)=>pages.projects.includes(`id="${id}"`)&&(index===0||pages.projects.indexOf(`id="${id}"`)>pages.projects.indexOf(`id="${projectSections[index-1]}"`))),'Projects section order is incorrect');
for(const item of data.projects) {
  const section=item.category==='independent'?'independent':item.category==='industry'?'industry':'funded';
  const html=pages.projects.split(`id="${section}"`)[1].split('</section>')[0];
  assert.ok(html.includes(`id="${item.id}"`),`project in wrong section: ${item.id}`);
}
assert.ok(!pages.projects.split('id="photonic-skin"')[1].split('</article>')[0].includes('project-summary'),'Title-repeating project summary remains');
for(const id of ['flexible-fpcb','ald-electrodes-industry']) {
  const entry=pages.projects.split(`id="${id}"`)[1].split('</article>')[0];
  assert.ok(entry.includes('Technical relevance:')&&entry.match(/Technical relevance:/g).length===1,`Industry project should show one concise technical focus: ${id}`);
}
for(const item of data.patents) {
  assert.ok(pages.patents.includes(`id="${item.id}"`),`patent missing: ${item.id}`);
  assert.ok(item.applicationNumber||item.registrationNumber,`patent identifier missing: ${item.id}`);
  assert.ok(item.applicationDate||item.registrationDate,`patent date missing: ${item.id}`);
}
assert.ok(pages.patents.includes('10-2024-0060762'));
const semiconductorFamily=pages.patents.split('>Semiconductor device</h3>')[1].split('</article>')[0];
for(const value of ['반도체 장치','10-2024-0060762','US · CN · TW','2024.12.26 · No. 19/002,282','2024.12.26 · No. 202411936758.6','2025.02.07 · No. 114104555']){
  assert.ok(semiconductorFamily.includes(value),`Semiconductor device family is missing ${value}`);
}
assert.ok(!pages.patents.includes('Also listed in'),'Unverified overseas jurisdictions should appear as compact country codes');
assert.ok(pages.patents.includes('10-2026-0214010')&&!pages.patents.includes('Descriptive English translation'),'The new chiral application should appear without a translation note');
assert.ok(pages.patents.includes('10-3029711')&&pages.patents.includes('10-2025-0091536'),'The registered PVA patent must retain registration and application identifiers');
assert.match(pages.patents,/data-patent-search="[^"]*19\/002,282/,'The displayed US application number must be searchable in its formatted form');
assert.match(pages.patents,/data-patent-search="[^"]*10-2025-0091536[^"]*10-3029711/,'The PVA application and registration numbers must both be searchable');
const pvaPatent=data.patents.find(item=>item.id==='patent-06');
assert.equal(pvaPatent.status,'Registered');
assert.equal(pvaPatent.registrationDate,'2026-10-01');
for(const status of ['all','registered','application']) assert.ok(pages.patents.includes(`data-patent-filter="${status}"`));
assert.ok(pages.patents.includes('id="patent-search"'));
assert.equal((pages.patents.match(/class="output-entry patent-family-entry"/g)||[]).length,6);
assert.equal((pages.patents.match(/class="patent-filing patent-filing-(?:domestic|overseas)" id="patent-/g)||[]).length,11);
assert.ok(!pages.patents.includes('class="output-year"')&&!pages.patents.includes('data-patent-year'),'Patents should be one continuous list');
const patentIds=[...pages.patents.matchAll(/class="patent-filing patent-filing-(?:domestic|overseas)" id="([^"]+)"/g)].map(match=>match[1]);
assert.deepEqual(patentIds,['patent-09','patent-06','patent-01','patent-02','patent-03','patent-08','patent-04','patent-10','patent-11','patent-07','patent-05'],'Patent families should follow their latest filing or registration, with the domestic record first');
assert.equal((pages.patents.match(/>Multifunctional low-power optoelectronic memristors<\/h3>/g)||[]).length,1,'Confirmed KR and US filings should share one family heading');
assert.equal((pages.patents.match(/>Method of manufacturing semiconductor memory devices<\/h3>/g)||[]).length,1,'Confirmed KR and US memory filings should share one family heading');
assert.ok(!pages.conferences.includes('class="output-entry conference-entry"'));
assert.ok(!pages.conferences.includes('class="output-year"'),'Conferences should not have year headings');
const conferenceSample=conferences({...data,conferences:[
  {id:'older',title:'Older presentation',conferenceName:'Older event',date:'2023-06',year:2023,sortDate:'2023-06-01',order:1},
  {id:'recent',title:'Recent presentation',conferenceName:'Recent event',date:'July 2025',year:2025,sortDate:'2025-07-01',order:9},
  {id:'newest',title:'New presentation',conferenceName:'New event',year:2026,sortDate:'2026-01-01',order:99}
]});
assert.deepEqual([...conferenceSample.matchAll(/class="output-entry conference-entry" id="([^"]+)"/g)].map(match=>match[1]),['newest','recent','older'],'Conferences should sort by sortDate, independent of order');
assert.ok(!conferenceSample.includes('class="output-year"'),'Populated Conferences should remain a continuous list');
assert.ok(pages.activities.includes('>Archive</h2>')&&!pages.activities.includes('Selected activities'));
for(const filter of ['all','awards','media']) assert.ok(pages.activities.includes(`data-activity-filter="${filter}"`));
assert.ok(!pages.activities.includes('data-activity-filter="research"'),'Empty Research highlights filter should be hidden');
assert.ok(activities({...data,news:[...data.news,{id:'sample-research',title:'Sample research',date:'2026-01-01',type:'Research highlight'}]}).includes('data-activity-filter="research"'),'Research highlights filter should return if a matching record is added');
assert.equal((pages.activities.match(/class="activity-entry"/g)||[]).length,9,'Six verified awards and three research/media records should appear without duplicate award cards');
assert.ok(pages.activities.includes('id="chiral-perovskite-university-highlight"')&&pages.activities.includes('Korea University News'),'Chiral paper should have official university coverage');
const chiralRecord=data.news.find(item=>item.id==='chiral-perovskite-university-highlight');
assert.equal(chiralRecord.type,'Media');
assert.equal(chiralRecord.institutionalLinks.length+chiralRecord.mediaLinks.length,9,'Chiral media coverage must retain nine links');
assert.ok(pages.activities.includes('Media Coverage of Helicity-Defined Analog Memory')&&pages.activities.includes('9 coverage links')&&pages.activities.includes('data-activity-category="media"'),'Chiral coverage should appear in Media');
assert.ok(pages.activities.includes('72.3 states; 72 states were experimentally distinguished'),'Estimated and measured state counts must remain distinct');
assert.ok(pages.activities.includes('A chronological archive of research awards and media coverage.'));
assert.ok(pages.activities.includes('13 coverage links')&&pages.activities.includes('12 coverage links'));
assert.ok(pages.activities.includes('https://n.news.naver.com/mnews/article/003/0013541442?sid=102'));
assert.ok(pages.activities.includes('https://www.youtube.com/watch?v=t0I_C4Qzbdk'));
assert.ok(!pages.activities.includes('shimgrp.korea.ac.kr/notices/'),'Source laboratory links should not appear on the public page');
assert.ok(!pages.index.includes('Outstanding Graduate Research Achievement')&&pages.activities.includes('Outstanding Graduate Research Achievement'),'Awards belong in Activities');
assert.ok(!pages.index.includes('home-evidence-strip')&&!pages.index.includes('Selected highlights'),'Home must not show achievement counters');
assert.ok(!pages.index.includes('home-activity-list'),'Home must not repeat Activities');
assert.ok(!pages.activities.includes('id="gallery"'),'Gallery should be hidden until an image is provided');
const sectionOrder=['class="home-hero shell"','id="research"','id="featured"','id="outlook"','class="site-footer" id="contact"'].map(marker=>pages.index.indexOf(marker));
assert.ok(sectionOrder.every((position,index)=>position>=0&&(index===0||position>sectionOrder[index-1])),'Home section order is incorrect');
const heroHtml=pages.index.split('class="home-hero shell"')[1].split('</section>')[0];
assert.ok(heroHtml.includes('home-hero-device-physics-v1.jpg')&&!heroHtml.includes('<figcaption>')&&!heroHtml.includes('concept-device-layers.jpg'),'Home hero should use the supplied image without a caption');
assert.ok(!pages.index.includes("Let's Explore What We Can Build.")&&!pages.index.includes('class="editorial-contact"'),'Home marketing CTA must be removed');
assert.ok(pages.index.includes('research.html#neuromorphic')&&!pages.index.includes('research.html#chiral-memory'),'Home neuromorphic link must use the broader anchor');
assert.ok(pages.index.includes('Interface and Device Physics for Emerging Electronics.'));
assert.ok(pages.index.includes('Interface control, measured across devices and arrays.'));
assert.ok(pages.index.includes('I combine interface engineering, electrical measurements, and array-level evaluation'));
const researchTitles=['Memory Device Physics &amp; Reliability','Neuromorphic Devices &amp; Array-Level Computing','Semiconductor Interfaces &amp; Oxide Electronics','Flexible, Stretchable &amp; Optoelectronic Devices'];
const homeResearch=pages.index.split('class="editorial-research-groups"')[1].split('</section>')[0];
assert.ok(researchTitles.every((title,index)=>homeResearch.includes(title)&&(index===0||homeResearch.indexOf(title)>homeResearch.indexOf(researchTitles[index-1]))),'Home research area order is incorrect');
assert.equal((homeResearch.match(/class="is-core"/g)||[]).length,2,'Home should emphasize exactly two core research areas');
const featuredHtml=pages.index.split('id="featured"')[1].split('</section>')[0];
assert.equal((featuredHtml.match(/class="editorial-work" id=/g)||[]).length,2,'Home should feature exactly two equally weighted papers');
assert.ok(featuredHtml.includes('Hydrogen-Bonded Analog Memory'));
assert.ok(featuredHtml.includes('Helicity-Encoded Analog Memory'));
assert.ok(featuredHtml.includes('featured-neuromorphic-user-photo.jpg')&&featuredHtml.includes('featured-chiral-user-photo.jpg')&&!featuredHtml.includes('featured-opto-memory.jpg'),'Only the two Advanced Materials featured images should appear');
assert.ok(featuredHtml.includes('7 × 7 crossbar')&&featuredHtml.includes('image-classification evaluation')&&featuredHtml.includes('ADC/FPGA readout')&&featuredHtml.includes('vector–matrix multiplication'),'Hardware validation is missing');
assert.ok(featuredHtml.includes('&gt;8× lower interfacial trap density')&&featuredHtml.includes('72 distinguishable states'),'Verified paper metrics are missing');
assert.ok(!featuredHtml.includes('Conceptual scientific artwork')&&!featuredHtml.includes('<figcaption>'),'Featured images should have no visible caption');
assert.ok(featuredHtml.includes('https://doi.org/10.1002/adma.202511728')&&featuredHtml.includes('https://doi.org/10.1002/adma.75308'));
assert.ok(!featuredHtml.includes('Korea University News'),'Press links belong in Activities');
assert.ok(!pages.index.includes('Research Across Electronic Platforms')&&!pages.index.includes('class="editorial-breadth"'),'Home should omit the duplicate platform section');
assert.equal((featuredHtml.match(/>Explore All Publications<\/a>/g)||[]).length,1,'The publications link should follow the featured studies');
assert.ok(pages.index.includes('Predictive Memory Reliability')&&pages.index.includes('Hardware-Aware Memory Computing')&&pages.index.includes('Integrated &amp; Adaptive Electronics'));
assert.ok(pages.index.includes('mailto:minjong_lee@korea.ac.kr')&&pages.index.includes('Download CV')&&pages.index.includes('Google Scholar'));
for(const banned of ['Three connected lines of inquiry','Additional evidence across platforms','Research expertise &amp; methods','Current Research &amp; Future Directions']) assert.ok(!pages.research.includes(banned),'Research retains redundant section: '+banned);
const researchOrder=['Interface and Device Physics for Emerging Electronics.','id="expertise"','id="methods"','id="selected-contributions"','id="directions"','id="contributions"'].map(marker=>pages.research.indexOf(marker));
assert.ok(researchOrder.every((position,index)=>position>=0&&(index===0||position>researchOrder[index-1])),'Research section order is incorrect');
assert.equal((pages.research.match(/class="editorial-area-group"/g)||[]).length,2,'Research should separate core and connected areas');
assert.equal((pages.research.match(/class="editorial-area-card"/g)||[]).length,4,'Research should show four matching area cards');
assert.equal((pages.research.match(/class="editorial-area-details"/g)||[]).length,4,'Each research area should connect a question with methods and evidence');
assert.equal((pages.research.match(/class="research-method"/g)||[]).length,4,'Technical expertise should connect methods with published evidence');
assert.equal((pages.research.match(/class="editorial-contribution"/g)||[]).length,5,'Research should show five selected contributions');
for(const id of data.pages.research.selectedContributions) assert.ok(pages.research.includes(`id="contribution-${id}"`)&&pages.projects.includes(`id="${id}"`),`Selected contribution missing: ${id}`);
const contributionHtml=pages.research.split('id="selected-contributions"')[1].split('</section>')[0];
assert.ok(!contributionHtml.includes('<dl>')&&!contributionHtml.includes('My contribution'),'Research contributions should show concise summaries, not full project records');
assert.equal((contributionHtml.match(/>Project details<\/a>/g)||[]).length,5,'Every research summary should link to its detailed project');
for(const id of ['memory','neuromorphic','chiral-memory','interfaces','flexible','platforms','optoelectronics','integration']) assert.ok(pages.research.includes('id="'+id+'"'),'Research anchor missing: '+id);
assert.equal((pages.research.match(/class="editorial-area-image"/g)||[]).length,4,'Research should display four area images');
for(const file of ['memory-probe-station.jpg','neuromorphic-chip.jpg','semiconductor-interfaces.jpg','flexible-electronics.jpg']) assert.ok(pages.research.includes('assets/images/research/'+file),'Research area image missing: '+file);
assert.ok(pages.research.includes('Core research')&&pages.research.includes('Future research directions'));
assert.ok(pages.about.includes('Experimental and Analytical Experience'),'About should describe documented research methods');
assert.ok(pages.research.includes('Future questions building on published device and array studies.')&&pages.research.includes('Integrated Semiconductor Interfaces'),'Research outlook should remain prospective and concise');
assert.ok(pages.research.includes('Explore Research Projects')&&pages.research.includes('View Publications'));
const selectedProjects=pages.projects.split('id="selected-projects"')[1].split('</section>')[0];
assert.equal((selectedProjects.match(/class="project-case" id=/g)||[]).length,5,'Projects should preserve five selected studies');
assert.equal((selectedProjects.match(/<details class="project-case-details">/g)||[]).length,5,'Selected project details should be collapsed by default');
assert.ok(selectedProjects.includes('Physical mechanism &amp; approach')&&selectedProjects.includes('Experimental evidence &amp; results')&&selectedProjects.includes('My contribution'),'Expanded project records should preserve technical evidence and personal contribution');
assert.ok(selectedProjects.includes('https://doi.org/10.1002/adma.202511728')&&selectedProjects.includes('https://doi.org/10.1002/adma.75308'),'Expanded project records should retain DOI links');
assert.equal((pages.about.match(/class="about-expertise-paper"/g)||[]).length,4,'About should show one representative paper per expertise area');
assert.ok(pages.about.includes('View all publications'),'About should link to the complete paper list');
assert.ok(pages.about.includes('Representative paper: Advanced Materials · 2026')&&pages.about.includes('Representative paper: Journal of Flexible and Printed Electronics · 2026 (Accepted)'),'About should link representative array work and label the accepted paper accurately');
const stretchableProject=pages.projects.split('id="stretchable-pcb"')[1].split('</article>')[0];
assert.ok(stretchableProject.includes('publications.html#paper-24'),'Stretchable PCB project should link the accepted paper');
for(const id of ['ald-electrodes-industry','flexible-fpcb','stretchable-pcb']) assert.ok(pages.projects.split('id="'+id+'"')[1].split('</article>')[0].includes('Technical relevance'),'Project relevance missing: '+id);
assert.ok(pages.cv.includes('Printed Thickness and Trace-to-Trace Electrical Variability in Liquid Metal Particle Stretchable Interconnects')&&pages.cv.includes('Journal of Flexible and Printed Electronics</em> 2026 (Accepted)'),'Web CV must preserve the accepted paper');
assert.ok(pages.cv.includes('Download CV (December 2026 PDF)'));
assert.ok(pages.cv.includes('10-2026-0214010')&&pages.cv.includes('10-3029711')&&!pages.cv.includes('10-2025-0091536'),'Web CV must show the new application and only the PVA registration number');
assert.ok(pages.projects.includes('patents.html#patent-09')&&pages.projects.includes('patents.html#patent-06'),'Related project records must link to the updated patents');
assert.ok(pages.cv.includes('Vol. 36 · Issue 87 · Article e78448'));
const chiralActivity=pages.activities.split('id="chiral-perovskite-university-highlight"')[1].split('</details>')[0];
for(const name of ['한국강사신문','내일신문','이뉴스투데이','이데일리','뉴스티앤티','팝콘뉴스','베리타스알파']) assert.ok(chiralActivity.includes(name),'Missing media outlet: '+name);
assert.ok(chiralActivity.includes('Institutional coverage')&&chiralActivity.includes('Media coverage · 7 outlets')&&chiralActivity.includes('https://doi.org/10.1002/adma.75308'));
assert.equal((pages.activities.match(/id="chiral-perovskite-university-highlight"/g)||[]).length,1,'Chiral media coverage must remain one activity');
const chiralNews=data.news.find(item=>item.id==='chiral-perovskite-university-highlight');
assert.equal(chiralNews.institutionalLinks.length,2);
assert.equal(chiralNews.mediaLinks.length,7);
for(const link of [...chiralNews.institutionalLinks,...chiralNews.mediaLinks]) assert.ok(chiralActivity.includes(link.url.replaceAll('&','&amp;')),'Coverage URL missing: '+link.url);
for(const file of ['samsung-award-presentation.jpg','samsung-award-ceremony.jpg','samsung-award-certificate.png','next-generation-engineering-award.jpg','hydrogen-synapse-press-figure.jpg','optoelectronic-memristor-press-02.jpg']) assert.ok(pages.activities.includes('assets/images/activities/'+file),'Activity image missing: '+file);
assert.ok(pages.activities.includes('id="activity-lightbox"')&&pages.activities.includes('class="activity-image-open"'));
for(const item of [...data.publications,...data.research,...data.news]) for(const value of [item.image,item.thumbnail,...(item.images??[]).map(image=>image.image)].filter(Boolean)) if(value.startsWith('assets/')) assert.ok(fs.existsSync(path.join(defaultRoot,value)),'Missing local image: '+value);

assert.ok(!projects({...data,projects:data.projects.filter(item=>item.category!=='industry')}).includes('id="industry"'),'Empty project groups should be omitted');
assert.ok(!about({...data,awards:[]}).includes('id="recognition"'),'Empty honors section should be omitted');
console.log('Navigation, secondary tabs, migrated records, patent filters, and empty-state content checks passed.');
