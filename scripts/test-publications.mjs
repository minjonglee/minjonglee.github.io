import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {defaultRoot,loadContent} from './content.mjs';
import {doiHref,isPublicationVisible,publication} from './components.mjs';

const context={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(defaultRoot,'content.js'),'utf8'),context);
const old=context.window.SITE_CONTENT.publications;
const current=loadContent();
for(const id of ['paper-22','paper-23','paper-24']) assert.ok(current.publications.some(p=>p.id===id),`missing verified new paper ${id}`);
for(const before of old){
  const after=current.publications.find(p=>p.id===before.id);
  if(!after){
    assert.ok(!isPublicationVisible(before),`missing published legacy paper ${before.id}`);
    continue;
  }
  for(const key of ['title','authors','journal','year','doi','status','type'])
    if(key in before) assert.deepEqual(after[key],before[key],`${before.id}: ${key} changed`);
  assert.equal(after.journalName,(before.journal||'').split(' · ')[0]);
}

const config=JSON.parse(fs.readFileSync(path.join(defaultRoot,'.pages.yml'),'utf8'));
const editor=config.content.flatMap(group=>group.items).find(item=>item.name==='publications');
const fields=new Map(editor.fields.map(field=>[field.name,field]));
for(const key of ['title','authors','journalName','publicationType','publicationStatus','year','sortDate','publicationDate','onlinePublicationDate','volume','issue','startPage','endPage','pages','articleNumber','eLocationId','doi','doiUrl','publisherUrl','journalUrl','pdfUrl','supplementaryUrl','publisher','issn','eIssn','researchCategory','keywords','topics','relatedResearch','relatedProjects','myAuthorRole','firstAuthor','coFirstAuthor','correspondingAuthor','coCorrespondingAuthor','authorNotes','featured','visible','id'])
  assert.ok(fields.has(key),`CMS missing ${key}`);
for(const paper of current.publications) for(const key of Object.keys(paper)) if(key!=='order') assert.ok(fields.has(key),`CMS would omit ${paper.id}.${key}`);
assert.ok(!fields.has('order'),'Papers should not expose manual display order');
assert.equal(fields.get('sortDate').type,'date');
assert.equal(fields.get('sortDate').required,true);
assert.ok(!Object.hasOwn(fields.get('sortDate'),'default'),'New Papers should default to the current local date in Pages CMS');
assert.equal(editor.view.default.sort,'sortDate');
assert.equal(editor.view.default.order,'desc');
assert.equal(fields.get('visible').default,true);
assert.equal(fields.get('publicationDate').default,'');
assert.equal(fields.get('publicationStatus').default,'Published');
assert.ok(editor.fields.findIndex(f=>f.name==='title')<editor.fields.findIndex(f=>f.name==='volume'));
assert.ok(fields.get('publicationStatus').options.values.includes('Manuscript'));
const pageText=config.content.flatMap(group=>group.items).find(item=>item.name==='publications-page');
assert.ok(!pageText.fields.some(field=>field.name.startsWith('manuscripts')),'CMS still exposes a manuscript display section');

for(const status of ['Accepted','In Press','ASAP','Early View','Online Published','Published'])
  assert.ok(isPublicationVisible({publicationStatus:status}),`${status} must be shown`);
for(const status of ['Manuscript','In Revision','Submitted','Under Review'])
  assert.ok(!isPublicationVisible({publicationStatus:status}),`${status} must be hidden`);

const sample={id:'test',title:'Example paper',authors:'A. Researcher, Min Jong Lee*',journalName:'Example Journal',year:2027,publicationStatus:'Published',volume:'38',issue:'12',startPage:'1234',endPage:'1246',doi:'10.1234/example',keywords:['ionic memory']};
let html=publication(current,sample);
for(const value of ['Vol. 38','Issue 12','pp. 1234–1246','https://doi.org/10.1234/example','ionic memory']) assert.ok(html.includes(value),`missing ${value}`);
assert.ok(html.indexOf('pp. 1234–1246')<html.indexOf('<h3>'),'bibliographic metadata must precede the title');
assert.ok(html.indexOf('publication-doi')<html.indexOf('<h3>'),'DOI must align with metadata');
assert.match(html,/class="publication-doi"[^>]*aria-label="Open DOI" title="Open DOI"/);
assert.match(html,/class="publication-doi"[^>]*target="_blank"[^>]*>\s*<svg/);
assert.ok(!html.includes('DOI ↗'),'DOI text must not be visible');
assert.ok(!html.includes('publication-bibliography'),'separate bibliography line remains');
assert.equal(doiHref({...sample,doiUrl:'https://publisher.example/article'}),'https://publisher.example/article');
assert.equal(doiHref({...sample,doi:'https://publisher.example/doi/10.1234/example',doiUrl:''}),'https://publisher.example/doi/10.1234/example');
html=publication(current,{...sample,volume:'',issue:'',startPage:'',endPage:'',articleNumber:'e2456789',doi:'',doiUrl:''});
assert.ok(html.includes('Article e2456789'));
assert.ok(!html.includes('publication-doi'));
assert.ok(!html.includes('undefined')&&!html.includes('null'));
html=publication(current,{...sample,publicationStatus:'Accepted',volume:'',issue:'',startPage:'',endPage:'',articleNumber:'',doi:'',doiUrl:''});
assert.ok(html.includes('2027 (Accepted)'));
assert.ok(!html.includes('Vol.')&&!html.includes('Issue')&&!html.includes('pp. –')&&!html.includes('Article '));
const page=fs.readFileSync(path.join(defaultRoot,'publications.html'),'utf8');
const visiblePapers=current.publications.filter(isPublicationVisible);
assert.equal(visiblePapers.length,24);
assert.equal(visiblePapers.filter(p=>p.type==='first').length,7);
assert.equal(visiblePapers.filter(p=>p.type==='co').length,17);
const chiralPaper=current.publications.find(p=>p.id==='paper-22');
assert.ok(chiralPaper&&isPublicationVisible(chiralPaper));
assert.equal(chiralPaper.doi,'10.1002/adma.75308');
assert.equal(chiralPaper.publicationStatus,'Published');
const flexiblePaper=current.publications.find(p=>p.id==='paper-24');
assert.equal(flexiblePaper.title,'Printed Thickness and Trace-to-Trace Electrical Variability in Liquid Metal Particle Stretchable Interconnects');
assert.equal(flexiblePaper.authors,'Min Jong Lee, Sang Heon Lee, and Jae Won Shim*');
assert.equal(flexiblePaper.journalName,'Journal of Flexible and Printed Electronics');
assert.equal(flexiblePaper.publicationStatus,'Accepted');
assert.equal(flexiblePaper.firstAuthor,true);
for(const field of ['doi','doiUrl','volume','issue','pages','articleNumber']) assert.ok(!flexiblePaper[field],`Unpublished bibliographic detail ${field} must remain empty`);
assert.equal(current.publications.find(p=>p.id==='paper-07').articleNumber,'e74660');
assert.equal((page.match(/class="publication-item"/g)||[]).length,visiblePapers.length);
assert.ok(!page.includes('id="paper-01"')&&!page.includes('Chiral Neuromorphic Memory IC'));
const chiralRow=page.split('id="paper-22"')[1].split('</article>')[0];
assert.ok(chiralRow.includes('Vol. 38')&&chiralRow.includes('Article e75308'),'Published chiral paper should show verified bibliographic metadata');
assert.equal(chiralRow.includes('class="publication-doi"'),Boolean(doiHref(chiralPaper)),'DOI icon visibility should follow CMS DOI data');
assert.ok(chiralRow.includes('publication-author-role')&&chiralRow.includes('<strong>Min Jong Lee</strong>'),'First author and name should be visible');
assert.ok(chiralRow.includes('>First author</span>')&&chiralRow.includes('<strong>Min Jong Lee</strong>†, Hyoungwook Cho†'),'Chiral paper should show the First author badge and equal-contribution marks');
assert.ok(!chiralRow.includes('Korea University news'),'Press coverage belongs in Activities, not the publication row');
const afmPaper=current.publications.find(p=>p.id==='paper-23');
const afmRow=page.split('id="paper-23"')[1].split('</article>')[0];
assert.equal(afmPaper.publicationStatus,'Published');
assert.ok(afmRow.includes('Vol. 36 · Issue 87 · Article e78448')&&afmRow.includes('https://doi.org/10.1002/adfm.78448'));
assert.ok(!afmRow.includes('publication-author-role'),'Co-authored AFM paper must not have a first-author badge');
const flexibleRow=page.split('id="paper-24"')[1].split('</article>')[0];
assert.ok(flexibleRow.includes('First author')&&flexibleRow.includes('2026 (Accepted)'),'New accepted paper must show first authorship and accepted status');
assert.ok(!flexibleRow.includes('publication-doi')&&!flexibleRow.includes('Vol.')&&!flexibleRow.includes('Issue '),'No unverified bibliographic data should render');
assert.ok(!page.includes('publication-manuscripts')&&!page.includes('A manuscript in revision'));
assert.ok(page.indexOf('>2026</h2>')<page.indexOf('>2025</h2>'));
assert.ok(page.includes('id="publication-search"')&&page.includes('id="publication-year-filter"'));
const reviewRow=page.split('id="paper-25"')[1].split('</article>')[0];
assert.ok(reviewRow.includes('2027 (Accepted)')&&reviewRow.includes('https://doi.org/10.1039/D6NH00418K')&&!reviewRow.includes('publication-author-role'),'Accepted Nanoscale Horizons paper should show its DOI without a first-author badge');
const expectedIds=['paper-25','paper-24','paper-22','paper-07','paper-23','paper-08','paper-09','paper-10','paper-11','paper-02','paper-03','paper-12','paper-13','paper-14','paper-15','paper-16','paper-17','paper-04','paper-05','paper-18','paper-19','paper-20','paper-21','paper-06'];
assert.deepEqual([...page.matchAll(/class="publication-item" id="([^"]+)"/g)].map(match=>match[1]),expectedIds,'New paper should lead while preserving legacy published order');
console.log(`Preserved published legacy records and verified ${visiblePapers.length} visible papers, CMS fields, metadata, and status filtering.`);
