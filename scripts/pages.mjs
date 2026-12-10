import {escape as e, textLink, paperLink, doiHref, isPublicationVisible, isUnpublished, label, profiles, portrait, scientificVisual, imagePosition, publication, featured, pageHero, authors, authorRoleLabel, publicationCitation, arrow, arrowLeft, arrowRight, chevron, closeIcon, formatPeriod, sectionTabs, patentIdentifier, patentRecordDate, bySortDateDesc} from './components.mjs';

const citationDoi = p => {
  const href=doiHref(p);
  if(!href) return '';
  const doi=String(p.doi||href).match(/10\.\d{4,9}\/[^?#\s]+/)?.[0];
  return ` <a href="${e(href)}">${doi?`doi:${e(doi)}`:'DOI'}</a>`;
};
const rightArrow='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const downloadIcon='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 4v11m-4-4 4 4 4-4M5 20h14"/></svg>';
const contactIcon='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="1"/><path d="m4 7 8 6 8-6"/></svg>';

const projectStatus = p => p.status || (p.endDate?'Completed':'Ongoing');
const projectPeriod = p => {
  if(p.periodDisplay) return p.periodDisplay;
  if(p.startDate) return `${p.startDate.replace('-', '.')}${p.endDate?` – ${p.endDate.replace('-', '.')}`:projectStatus(p)==='Ongoing'?' – Present':''}`;
  return String(p.period||'').replaceAll('–',' – ').replace(/present/i,'Present');
};
const patentCountry=value=>({Korea:'KR',Republic:'KR',China:'CN',Taiwan:'TW','United States':'US'}[String(value??'').trim()]||String(value??'').trim());
const patentNumber=value=>String(value??'').replace(/^(\d{2}\/)(\d{3})(\d{3})$/,'$1$2,$3');
const byOverseasCountry=(a,b)=>Number(b==='US')-Number(a==='US')||a.localeCompare(b);
const projectEntry = (d,p,inlineCase=false) => {
  const study=p.caseStudyId?d.researchProjects.find(item=>item.id===p.caseStudyId):null;
  const links=[study&&!inlineCase?textLink(`#${p.caseStudyId}`,'Research detail'):'',...(p.relatedResearch??[]).map(id=>d.research.some(item=>item.id===id)?textLink(`research.html#${id}`,'Research area'):''),...(p.relatedPublications??[]).map(id=>d.publications.some(item=>item.id===id)?textLink(`publications.html#${id}`,'Related paper'):''),p.externalUrl?textLink(p.externalUrl,'Project link'):''].filter(Boolean).join('');
  const title=p.englishTitle||p.title;
  const official=p.englishTitle&&p.title&&p.englishTitle!==p.title?p.title:'';
  const meta=[p.fundingAgency||p.sponsor,projectPeriod(p)].filter(Boolean).join(' · ');
  const summary=p.summary||p.description||(p.category==='industry'?p.technicalRelevance:'')||(inlineCase?study?.question:'');
  const detail=[p.program?`<p class="project-program">Program: ${e(p.program)}</p>`:'',p.technicalRelevance&&p.technicalRelevance!==summary?`<div class="project-relevance"><span>Technical relevance</span><p>${e(p.technicalRelevance)}</p></div>`:'',p.myContribution?`<div class="project-contribution"><span>My contribution</span><p>${e(p.myContribution)}</p></div>`:'',p.image?scientificVisual(p.image,p.imageAlt,{label:p.imageCaption,position:p.imagePosition,className:'project-science'}):'',links?`<div class="project-links">${links}</div>`:'',study&&inlineCase?caseStudy(d,study):''].filter(Boolean).join('');
  return `<article class="project-entry" id="${e(p.id)}"><h3 ${/[가-힣]/.test(title)?'lang="ko"':''}>${e(title)}</h3>${official?`<p class="project-translation" lang="ko">${e(official)}</p>`:''}${meta?`<p class="project-agency">${e(meta)}</p>`:''}${p.personalRole?`<p class="project-role">Role: ${e(p.personalRole)}</p>`:''}${p.personalParticipationPeriod?`<p class="project-participation">My participation: ${e(formatPeriod(p.personalParticipationPeriod))}</p>`:''}${summary?`<p class="project-summary">${p.category==='industry'&&summary===p.technicalRelevance?'Technical relevance: ':''}${e(summary)}</p>`:''}${detail?`<details class="project-entry-details"${study&&inlineCase?` id="${e(study.id)}"`:''}><summary>View project record ${chevron}</summary><div class="project-entry-detail-body">${detail}</div></details>`:''}</article>`;
};
const caseStudy = (d,p) => {
  const published=(p.papers??[]).length>0;
  const facts=[['Research question',p.question],['Physical mechanism & approach',[p.mechanism,p.approach].filter(Boolean).join(' ')],[(published?'Experimental evidence & results':'Current research status'),[p.evidence,p.achievement||p.outcome].filter(Boolean).join(' ')],['My contribution',p.myContribution||p.role]].filter(([,value])=>value);
  const papers=(p.papers??[]).map(id=>{const paper=d.publications.find(item=>item.id===id);if(!paper) throw new Error(`Missing publication ${id} for ${p.id}`);return `<li><a href="publications.html#${e(id)}">${e(paper.title)}</a><span>${e(paper.journalName||paper.journal)} · ${e(paper.year)}</span>${doiHref(paper)?`<a class="project-paper-doi" href="${e(doiHref(paper))}" target="_blank" rel="noopener noreferrer">DOI</a>`:''}</li>`;}).join('');
  return `<div class="project-detail"><dl class="project-facts">${facts.map(([heading,value])=>`<div><dt>${e(heading)}</dt><dd>${e(value)}</dd></div>`).join('')}</dl>${papers?`<h4 class="small-heading">Related publications</h4><ul class="paper-references">${papers}</ul>`:''}${(p.patents??[]).length?`<h4 class="small-heading">Related patents</h4><ul class="paper-references">${p.patents.map(id=>{const patent=d.patents.find(item=>item.id===id);return patent?`<li><a href="patents.html#${e(patent.id)}">${e(patent.englishTitle||patent.title)}</a><span>${e(patent.status)} · ${e(patentIdentifier(patent))}</span></li>`:''}).join('')}</ul>`:''}</div>`;
};
const selectedCase=(d,item)=>{
  const paper=d.publications.find(entry=>entry.id===item.papers?.[0]);
  if(!paper) throw new Error(`Missing primary publication for ${item.id}`);
  const citation=`${paper.journalName||paper.journal} · ${paper.year}${paper.publicationStatus==='Accepted'?' (Accepted)':''}`;
  return `<article class="project-case" id="${e(item.id)}"><div class="project-case-overview"><p class="project-case-meta">${e(citation)}</p><h3>${e(item.title)}</h3><p class="project-case-teaser">${e(item.teaser||item.outcome||item.question)}</p>${item.highlights?`<p class="project-case-highlights">${e(item.highlights)}</p>`:''}</div><details class="project-case-details"><summary>View details ${chevron}</summary>${caseStudy(d,item)}</details></article>`;
};

const richLinks=links=>(links??[]).map(link=>textLink(link.href,link.label)).join('');
const activityUrl=value=>{
  const url=String(value??'').trim();
  return url&&url!=='#'&&!/^javascript:/i.test(url)?url:'';
};
const activityItems=(d,featuredOnly=false)=>{
  const represented=new Set(d.news.map(item=>item.relatedAwardId).filter(Boolean));
  return [
    ...d.news.filter(item=>!featuredOnly||item.featured),
    ...d.awards.filter(item=>(!featuredOnly||item.featured)&&!represented.has(item.id)).map(item=>({id:`award-${item.id}`,date:item.date||String(item.year),type:item.type||'Award',source:item.englishOrganization||item.organization||'',title:item.englishTitle||item.title,shortDescription:item.description||'',url:activityUrl(item.url),featured:item.featured}))
  ].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(a.id).localeCompare(String(b.id)));
};
const activityCategory=item=>['Award','Scholarship','Honor','Fellowship'].includes(item.type)?'awards':['Media','Press Release','Interview'].includes(item.type)?'media':'research';
const heroFrom=data=>pageHero(e(data.hero.kicker),e(data.hero.title),e(data.hero.description));
const publicationsTabs=(d,file)=>sectionTabs([{label:'Papers',href:'publications.html'},{label:'Patents',href:'patents.html'},...(d.conferences.length?[{label:'Conferences',href:'conferences.html'}]:[])],file,'Publications sections');
const researchTabs=file=>sectionTabs([{label:'Overview',href:'research.html'},{label:'Projects',href:'projects.html'}],file,'Research sections');
const researchMetrics=metrics=>{const verified=Array.isArray(metrics)?metrics.filter(metric=>metric?.value&&metric?.label):[];return verified.length?`<dl class="research-metrics">${verified.map(metric=>`<div><dt>${e(metric.value)}</dt><dd>${e(metric.label)}</dd></div>`).join('')}</dl>`:'';};
const outputHero=(title,description)=>`<header class="shell publications-hero"><h1>${e(title)}</h1><p>${e(description)}</p></header>`;
export {home,research} from './home-research.mjs';

export function publications(d) {
  const page=d.pages.publications;
  const published=d.publications.filter(isPublicationVisible).sort(bySortDateDesc);
  const years=[...new Set(published.map(p=>p.year))].sort((a,b)=>b-a);
  const allYears=[...new Set(published.map(p=>p.year))].sort((a,b)=>b-a);
  return `${outputHero(page.hero.title,page.hero.description)}${publicationsTabs(d,'publications.html')}
  <section class="shell publications-section" id="publications" aria-label="Publication list"><div class="publication-controls"><label class="sr-only" for="publication-search">Search publications</label><input id="publication-search" type="search" placeholder="Search title, author, journal or year" autocomplete="off"><label class="sr-only" for="publication-year-filter">Filter by year</label><select id="publication-year-filter"><option value="all">All years</option>${allYears.map(year=>`<option value="${e(year)}">${e(year)}</option>`).join('')}</select></div><p class="publication-count" id="publication-count" role="status" aria-live="polite">${published.length} publications · ${published.filter(authorRoleLabel).length} first-author papers</p><div id="publication-list">${years.map(year=>`<section class="publication-year" data-year-group><h2>${e(year)}</h2>${published.filter(p=>p.year===year).map(p=>publication(d,p)).join('')}</section>`).join('')}</div><p id="publication-empty" class="publication-empty" hidden>No publications match this search and year.</p><p class="record-note">${e(d.notes.authors)}</p></section>`;
}

export function projects(d) {
  const page=d.pages.projects;
  const order=(a,b)=>Number(projectStatus(a)!=='Ongoing')-Number(projectStatus(b)!=='Ongoing')||String(b.startDate||'').localeCompare(String(a.startDate||''))||Number(a.order??999)-Number(b.order??999);
  const group=(id,title,entries,inlineCase=false)=>entries.length?`<section class="section shell project-group" id="${id}"><h2>${e(title)}</h2><div class="project-list">${entries.sort(order).map(p=>projectEntry(d,p,inlineCase)).join('')}</div></section>`:'';
  const selected=(d.pages.research.selectedContributions??[]).map(id=>{
    const item=d.researchProjects.find(entry=>entry.id===id);
    if(!item) throw new Error(`Missing selected research project: ${id}`);
    return item;
  });
  const selectedSection=page.caseStudiesVisible!==false&&selected.length?`<section class="section shell project-cases" id="selected-projects"><h2>${e(page.selectedTitle||page.caseStudiesTitle)}</h2>${page.selectedIntro?`<p class="section-intro">${e(page.selectedIntro)}</p>`:''}<div class="project-case-list">${selected.map(item=>selectedCase(d,item)).join('')}</div></section>`:'';
  const independent=group('independent',page.independentTitle||page.ongoingTitle,d.projects.filter(p=>p.category==='independent'),true);
  const industry=group('industry',page.industryTitle||'Industry–Academic R&D',d.projects.filter(p=>p.category==='industry'));
  const funded=group('funded',page.fundedTitle||'Funded Research Programs',d.projects.filter(p=>p.category!=='independent'&&p.category!=='industry'));
  return `${heroFrom(page)}${researchTabs('projects.html')}${selectedSection}${independent}${industry}${funded}<div class="shell project-endnote"><p class="record-note">${e(page.note)}</p>${textLink(page.outputsUrl,e(page.outputsLabel))}</div>`;
}

export function patents(d) {
  const page=d.pages.patents;
  const ordered=[...d.patents].sort(bySortDateDesc);
  const families=new Map();
  for(const patent of ordered){
    const key=patent.familyId||patent.id;
    if(!families.has(key)) families.set(key,{key,title:patent.familyTitle||patent.englishTitle||patent.title,filings:[]});
    families.get(key).filings.push(patent);
  }
  const entry=family=>{
    const first=family.filings[0];
    const original=family.filings.find(p=>/[가-힣]/.test(p.title||''))?.title||(first.englishTitle&&first.title!==first.englishTitle?first.title:'');
    const records=family.filings.map(p=>({...p,code:patentCountry(p.country||p.jurisdiction||'')}));
    const recordedCodes=new Set(records.map(p=>p.code));
    const additionalCodes=[...new Set(records.flatMap(p=>String(p.jurisdiction||'').split(/\s*[·,]\s*/).map(patentCountry)))]
      .filter(code=>code&&!recordedCodes.has(code)).sort(byOverseasCountry);
    const search=[family.title,original,first.inventors,...additionalCodes,...records.flatMap(p=>[p.title,p.englishTitle,p.status,p.code,p.jurisdiction,p.applicationNumber,p.applicationNumber?.replaceAll(',',''),patentNumber(p.applicationNumber),p.registrationNumber,patentNumber(p.registrationNumber)])].filter(Boolean).join(' ').toLocaleLowerCase();
    const filing=p=>{
      const registered=['Registered','Granted'].includes(p.status);
      const identifier=patentNumber(registered?patentIdentifier(p):p.applicationNumber||patentIdentifier(p));
      const date=patentRecordDate(p);
      const number=p.externalUrl
        ? `<a href="${e(p.externalUrl)}" aria-label="${e(`${p.code} patent record ${identifier}`)}">${e(identifier||'Record')}</a>`
        : e(identifier);
      return `<div class="patent-filing patent-filing-${p.code==='KR'?'domestic':'overseas'}" id="${e(p.id)}"><p class="patent-filing-id"><span class="patent-filing-country">${e(p.code)}</span> ${number}</p>${date?`<time datetime="${e(date)}">${e(date.replaceAll('-','.'))}</time>`:''}</div>`;
    };
    const statuses=[...new Set(records.map(p=>p.status))];
    const filings=statuses.map(status=>{
      const filter=['Registered','Granted'].includes(status)?'registered':'application';
      const group=records.filter(p=>p.status===status)
        .sort((a,b)=>Number(b.code==='KR')-Number(a.code==='KR')||byOverseasCountry(a.code,b.code));
      return `<div class="patent-status-group" data-patent-status="${filter}"><p class="patent-filing-status">${e(status)}</p><div class="patent-filing-grid">${group.map(filing).join('')}</div></div>`;
    }).join('');
    const additional=additionalCodes.length?`<p class="patent-additional">Additional jurisdictions: <strong>${e(additionalCodes.join(' · '))}</strong></p>`:'';
    return `<article class="output-entry patent-family-entry" data-patent-search="${e(search)}"><div class="patent-identity"><h3 class="output-title">${e(family.title)}${first.englishTitleNote?` <span class="patent-english-note">${e(first.englishTitleNote)}</span>`:''}</h3>${original?`<p class="patent-original" lang="ko">${e(original)}</p>`:''}<p class="output-authors" lang="ko">${e(first.inventors)}</p>${first.assignee?`<p class="patent-extra">Assignee: ${e(first.assignee)}</p>`:''}${first.description?`<p class="output-description">${e(first.description)}</p>`:''}</div><div class="patent-filings">${filings}${additional}</div></article>`;
  };
  return `${outputHero('Patents',page.hero.description)}${publicationsTabs(d,'patents.html')}<section class="shell output-section"><div class="patent-controls"><label class="sr-only" for="patent-search">Search patents</label><input id="patent-search" type="search" placeholder="Search title, inventor, country or number" autocomplete="off"><div class="patent-filters" role="group" aria-label="Filter patents by status"><button type="button" data-patent-filter="all" aria-pressed="true">All</button><button type="button" data-patent-filter="registered" aria-pressed="false">Registered</button><button type="button" data-patent-filter="application" aria-pressed="false">Application</button></div></div><div class="output-list patent-list">${[...families.values()].map(entry).join('')}</div><p class="output-empty" id="patent-empty" hidden>No patents match this filter.</p><p class="record-note">${e(page.intro)}</p></section>`;
}

export function conferences(d) {
  const page=d.pages.conferences;
  const ordered=[...d.conferences].sort(bySortDateDesc);
  const entry=item=>`<article class="output-entry conference-entry" id="${e(item.id)}">${item.title?`<p class="output-source">${e(item.conferenceName)}</p><h3 class="output-title">${e(item.title)}</h3>`:`<h3 class="output-title">${e(item.conferenceName)}</h3>`}${item.authors?`<p class="output-authors">${authors(item.authors)}</p>`:''}<div class="conference-details">${item.presentationType?`<span class="output-badge">${e(item.presentationType)}</span>`:''}${item.date?`<span>${e(item.date)}</span>`:''}${item.location?`<span>${e(item.location)}</span>`:''}</div>${item.description?`<p class="output-description">${e(item.description)}</p>`:''}${item.url?textLink(item.url,'Conference record'):''}</article>`;
  return `${outputHero(page.hero.title,page.hero.description)}${publicationsTabs(d,'conferences.html')}<section class="shell output-section">${ordered.length?`<div class="output-list conference-list">${ordered.map(entry).join('')}</div>`:''}</section>`;
}

export function about(d) {
  const page=d.pages.about;
  const education=d.education.map(item=>{const [university,...location]=String(item.school||'').split(', ');const details=[item.gpa?`GPA ${item.gpa}`:'',item.honor,item.advisor?`Advisor: ${item.advisor}`:''].filter(Boolean);return `<article class="about-entry" id="${e(item.id)}"><p class="about-entry-date">${e(item.period||'')}</p><div><h3>${e(university)}</h3><p class="about-entry-role">${e(item.degree)}</p>${location.length?`<p class="about-entry-meta">${e(location.join(', '))}</p>`:''}${details.length?`<p class="about-entry-meta">${e(details.join(' · '))}</p>`:''}</div></article>`}).join('');
  const distinctExperience=d.experience.filter(item=>!(item.organization===d.profile.institution&&item.title?.toLowerCase()===d.profile.position?.toLowerCase()));
  const experience=distinctExperience.map(item=>`<article class="about-entry" id="${e(item.id)}"><p class="about-entry-date">${e(item.period||'')}</p><div><h3>${e(item.organization)}</h3><p class="about-entry-role">${e(item.title)}</p>${item.department?`<p class="about-entry-meta">${e(item.department)}</p>`:''}${item.description?`<p class="about-entry-meta">${e(item.description)}</p>`:''}</div></article>`).join('');
  const expertise=(page.expertise??[]).map(item=>{
    for(const id of item.papers??[]) if(!d.publications.some(paper=>paper.id===id)) throw new Error(`Missing expertise publication: ${id}`);
    const paper=d.publications.find(entry=>entry.id===item.papers?.[0]);
    return `<article class="about-expertise-item"><h3>${e(item.title)}</h3><p>${e(item.description)}</p>${paper?`<a class="about-expertise-paper" href="publications.html#${e(paper.id)}">Representative paper: ${e(paper.journalName||paper.journal)} · ${e(paper.year)}${paper.publicationStatus==='Accepted'?' (Accepted)':''}</a>`:''}</article>`;
  }).join('');
  const awards=[...d.awards].sort((a,b)=>Number(b.year)-Number(a.year)||Number(a.order??999)-Number(b.order??999));
  return `<section class="about-intro shell about-page" id="profile">${portrait(d)}<div class="about-intro-copy"><p class="about-field">${e(page.field)}</p><h1>${e(d.profile.name)}</h1><p class="about-position">${page.positionLines.map(e).join('<br>')}</p><div class="about-biography"><h2>${e(page.biographyTitle)}</h2><p>${e(d.profile.bio)}</p><p>${e(d.profile.vision)}</p></div>${profiles(d)}<p class="about-affiliation">${e(d.profile.lab)} · Advisor: <a href="${e(d.profile.advisorUrl)}">${e(d.profile.advisor)}</a></p></div></section>
  <section class="section shell about-page about-section" id="education"><h2>${e(page.educationTitle)}</h2><div class="about-entry-list">${education}</div></section>
${experience?`  <section class="section shell about-page about-section" id="experience"><h2>Experience</h2><div class="about-entry-list">${experience}</div></section>`:''}
  ${expertise?`<section class="section shell about-page about-section" id="expertise"><h2>${e(page.expertiseTitle||'Experimental experience')}</h2>${page.expertiseIntro?`<p class="section-intro">${e(page.expertiseIntro)}</p>`:''}<div class="about-expertise-list">${expertise}</div><p class="about-expertise-all">${textLink('research.html#methods','Methods and evidence')}${textLink('publications.html','View all publications')}</p>${page.independence?`<p class="about-independence">Independent research: ${e(page.independence)} · <a href="projects.html#independent">Project record</a></p>`:''}</section>`:''}
  ${awards.length?`<section class="section shell about-page about-section about-recognition" id="recognition"><h2>Honors &amp; Scholarships</h2><div class="award-list">${awards.map(item=>`<article class="award-entry" id="${e(item.id)}"><div class="award-main"><h3>${e(item.englishTitle||item.title)}</h3><p class="award-meta">${e([item.englishOrganization||item.organization,item.type].filter(Boolean).join(' · '))}</p>${item.englishTitle&&item.title!==item.englishTitle?`<p class="award-original" lang="ko">${e(item.title)}</p>`:''}${item.description?`<p>${e(item.description)}</p>`:''}${item.url?textLink(item.url,'Award record'):''}</div><span class="award-item-year">${e(item.year)}</span></article>`).join('')}</div><div class="about-related"><div><p class="about-related-title">${e(page.activitiesTitle)}</p><p>${e(page.activitiesIntro)}</p></div>${textLink('activities.html',e(page.activitiesLinkLabel))}</div></section>`:''}`;
}

export function activities(d) {
  const page=d.pages.activities;
  const items=activityItems(d);
  const photos=d.gallery.filter(item=>item.image);
  const gallery=photos.length
    ? `<div class="gallery-grid">${photos.map((item,i)=>`<figure class="gallery-item"><button type="button" class="gallery-open" data-gallery-index="${i}" data-gallery-title="${e(item.title)}" data-gallery-category="${e(item.category)}" data-gallery-location="${e(item.location??'')}" data-gallery-date="${e(item.date||item.year||'')}" data-gallery-caption="${e(item.caption??'')}" aria-label="Open image: ${e(item.title)}"><img src="${e(item.image)}" alt="${e(item.alt)}" width="900" height="675" style="object-position:${imagePosition(item.imagePosition)}" loading="lazy" decoding="async"></button><figcaption><p class="gallery-category">${e(item.category)}</p><h3>${e(item.title)}</h3><p>${e([item.location,item.date||item.year].filter(Boolean).join(' · '))}</p>${item.caption?`<p>${e(item.caption)}</p>`:''}${item.url?textLink(item.url,'Related link'):''}</figcaption></figure>`).join('')}</div><dialog class="gallery-dialog" id="gallery-dialog" aria-label="Gallery image"><div class="gallery-dialog-inner"><button type="button" class="gallery-close" aria-label="Close image">Close ${closeIcon}</button><img alt=""><div class="gallery-dialog-copy"><p class="gallery-dialog-meta"></p><h2 class="gallery-dialog-title"></h2><p class="gallery-dialog-caption"></p><div class="gallery-dialog-controls"><button type="button" class="gallery-prev">${arrowLeft} Previous</button><button type="button" class="gallery-next">Next ${arrowRight}</button></div></div></div></dialog>`
    : '';
  const itemHtml=item=>{
    const category=activityCategory(item);
    const images=(item.images??[]).filter(image=>image?.image);
    const thumbnail=item.thumbnail||images[0]?.image;
    const thumbnailAlt=item.thumbnailAlt||images[0]?.alt||item.title;
    const safeLinks=links=>(links??[]).filter(link=>link?.outlet&&/^https?:\/\//i.test(link.url||''));
    const institutionalLinks=safeLinks(item.institutionalLinks);
    const mediaLinks=safeLinks(item.mediaLinks);
    const coverageCount=institutionalLinks.length+mediaLinks.length;
    const relatedPaper=d.publications.find(p=>p.id===item.relatedPublicationId);
    const hasDetail=Boolean(item.detailText||images.length||coverageCount||relatedPaper||activityUrl(item.url));
    const fit=item.thumbnailFit==='contain'?'contain':'cover';
    const image=thumbnail?`<img src="${e(thumbnail)}" alt="${e(thumbnailAlt)}" width="1600" height="1000" style="object-fit:${fit};object-position:${imagePosition(item.thumbnailPosition)}" loading="lazy" decoding="async">`:'';
    const summary=`${image}<div class="activity-card-copy"><p class="activity-card-meta">${e(item.date)} · ${e(item.type||'Activity')}${item.source?` · ${e(item.source)}`:''}</p><h3>${e(item.title)}</h3>${item.shortDescription?`<p class="activity-card-description">${e(item.shortDescription)}</p>`:''}${coverageCount?`<p class="activity-coverage-count">${coverageCount} coverage links</p>`:''}${hasDetail?`<span class="activity-detail-cue">View details ${chevron}</span>`:''}</div>`;
    const coverage=(title,links)=>links.length?`<div class="activity-coverage"><h4>${e(title)}</h4><ul>${links.map(link=>`<li><a href="${e(link.url)}" target="_blank" rel="noopener noreferrer">${e(link.outlet)} ${arrow}</a></li>`).join('')}</ul></div>`:'';
    const detail=`${item.detailText?`<p>${e(item.detailText)}</p>`:''}${images.length?`<div class="activity-image-grid">${images.map(image=>`<figure><button type="button" class="activity-image-open" data-activity-image aria-label="Open larger image: ${e(image.alt||item.title)}"><img src="${e(image.image)}" alt="${e(image.alt||item.title)}" width="1600" height="1200" loading="lazy" decoding="async"></button>${image.caption?`<figcaption>${e(image.caption)}</figcaption>`:''}</figure>`).join('')}</div>`:''}${relatedPaper?`<p>${textLink(`publications.html#${e(relatedPaper.id)}`,'Related paper')}${doiHref(relatedPaper)?` · ${textLink(doiHref(relatedPaper),'Paper DOI','target="_blank" rel="noopener noreferrer"')}`:''}</p>`:''}${coverage(institutionalLinks.length?'Institutional coverage':'Coverage links',institutionalLinks)}${coverage(institutionalLinks.length?`Media coverage · ${mediaLinks.length} outlets`:'Coverage links',mediaLinks)}${activityUrl(item.url)&&![...institutionalLinks,...mediaLinks].some(link=>link.url===item.url)?`<p>${textLink(item.url,'Related external link','target="_blank" rel="noopener noreferrer"')}</p>`:''}`;
    return hasDetail?`<details class="activity-entry" id="${e(item.id)}" data-activity-category="${category}"><summary class="activity-summary${image?' has-image':''}">${summary}</summary><div class="activity-detail">${detail}</div></details>`:`<article class="activity-entry" id="${e(item.id)}" data-activity-category="${category}"><div class="activity-summary${image?' has-image':''}">${summary}</div></article>`;
  };
  const filters=[['all','All'],['awards','Awards'],['research','Research highlights'],['media','Media']]
    .filter(([category])=>category==='all'||items.some(item=>activityCategory(item)===category))
    .map(([category,title])=>`<button type="button" data-activity-filter="${category}" aria-pressed="${category==='all'}">${title}</button>`).join('');
  const archive=items.length?`<section class="section shell activities-archive" id="news"><div class="section-heading"><div><h2>${e(page.newsTitle||'Activity archive')}</h2>${page.newsIntro?`<p class="section-intro">${e(page.newsIntro)}</p>`:''}</div></div><div class="activity-filters" role="group" aria-label="Filter activities">${filters}</div><div class="activity-list">${items.map(itemHtml).join('')}</div><p class="output-empty" id="activity-empty" hidden>No activities match this filter.</p></section>`:'';
  const activityLightbox=items.some(item=>item.images?.some(image=>image?.image))?`<dialog class="activity-lightbox" id="activity-lightbox" aria-label="Activity image"><div class="activity-lightbox-inner"><button type="button" class="activity-lightbox-close" aria-label="Close image">Close ${closeIcon}</button><img alt="Expanded activity image" width="1600" height="1000"><p class="activity-lightbox-caption"></p><div class="activity-lightbox-controls"><button type="button" class="activity-lightbox-prev">${arrowLeft} Previous</button><button type="button" class="activity-lightbox-next">Next ${arrowRight}</button></div></div></dialog>`:'';
  return `${heroFrom(page)}${archive}${activityLightbox}${gallery?`<section class="section shell activities-gallery" id="gallery"><div class="section-heading"><div><h2>${e(page.galleryTitle)}</h2>${page.galleryIntro?`<p class="section-intro">${e(page.galleryIntro)}</p>`:''}</div></div>${gallery}</section>`:''}`;
}

const patentCvOverseas=p=>{
  const codes=[...new Set([p.country,...String(p.jurisdiction||'').split(/\s*[·,]\s*/)].map(patentCountry))].filter(Boolean);
  const overseas=codes.filter(country=>country!=='KR');
  return codes.length>1&&overseas.length?`<br>Overseas jurisdictions: ${e(overseas.join(' · '))}`:'';
};

export function cv(d) {
  const page=d.pages.cv;
  const pubs=d.publications.filter(p=>!isUnpublished(p)).sort(bySortDateDesc);
  const education=d.education.map(item=>`<p><strong>${e(item.degree)}</strong> · ${e(item.period||'')}<br>${e(item.school)}${item.gpa?`<br>GPA: ${e(item.gpa)}`:''}${item.honor?` · ${e(item.honor)}`:''}${item.advisor?`<br>Advisor: ${e(item.advisor)}`:''}</p>`).join('');
  return `<div class="shell cv-toolbar">${textLink(d.profile.cv,e(page.downloadLabel),'download')}<button class="text-link print-button" type="button" hidden>Print CV ${arrow}</button><span>${e(page.updatedPrefix)} ${e(d.profile.updated)}</span></div><article class="cv-document shell"><header><p class="eyebrow">Curriculum vitae</p><h1>${e(d.profile.name)}</h1><p>${e(d.profile.department)}, ${e(d.profile.institution)}<br>${e(d.profile.location)} · <a href="mailto:${e(d.profile.email)}">${e(d.profile.email)}</a><br><a href="${e(d.site.baseUrl)}">${e(new URL(d.site.baseUrl).hostname)}</a> · <a href="${e(d.scholar)}">Google Scholar</a></p></header><section><h2>${e(page.researchIdentityTitle)}</h2><p>${e(page.researchIdentity)}</p><p>${e(page.researchInterests)}</p></section><section><h2>Education</h2>${education}</section><section><h2>Publications</h2><ol class="cv-publications">${pubs.map(p=>`<li><p>${authors(p.authors)}. “${e(p.title)}.” <em>${e(p.journalName||p.journal)}</em> ${e(publicationCitation(p))}.${authorRoleLabel(p)?` <strong>[${e(authorRoleLabel(p))}]</strong>`:''}${citationDoi(p)}</p></li>`).join('')}</ol></section><section><h2>Patents</h2><ol>${d.patents.map(p=>`<li><p><span lang="ko">${e(p.inventors)}</span>. “<span ${/[가-힣]/.test(p.title)?'lang="ko"':''}>${e(p.title)}</span>.” ${e(p.status)} · ${e(patentCountry(p.country||p.jurisdiction))} · ${p.numberLabel?`${e(p.numberLabel)}: `:''}${e(patentIdentifier(p))} · ${e(patentRecordDate(p))}.${patentCvOverseas(p)}</p></li>`).join('')}</ol></section><section><h2>Research projects</h2>${d.projects.map(p=>`<div class="cv-entry"><p><strong>${e(p.englishTitle||p.title)}</strong>${p.englishTitle&&p.title?`<br><span lang="ko">${e(p.title)}</span>`:''}<br>${e(p.sponsor||p.fundingAgency||'')}<br>Program period: ${e(projectPeriod(p))}${p.personalRole?` · Role: ${e(p.personalRole)}`:''}${p.personalParticipationPeriod?`<br>My participation: ${e(formatPeriod(p.personalParticipationPeriod))}`:''}</p></div>`).join('')}</section><section><h2>Awards &amp; academic programs</h2>${d.awards.map(a=>`<div class="cv-entry"><p><strong>${a.year} · ${e(a.englishTitle)}</strong><br><span lang="ko">${e(a.title)}</span></p></div>`).join('')}</section><p class="cv-source">${e(page.sourceNote)}</p></article>`;
}
