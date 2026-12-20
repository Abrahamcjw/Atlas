// Q04-S07.01. Local literal inventory and simulated read decisions only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const data = extractBaseline(readFileSync(new URL('../site/index.html',import.meta.url),'utf8'));
const table = name => data[name].value;
const languages = ['', 'TW_', 'EN_', 'RU_'];
const prefixes = s => s.match(/https?:\/\//gi) ?? [];
// These schemes and literal clues identify review candidates in THIS extract only.
// A bare domain, DOI or human-readable instruction is never converted to a link.
function clues(s) {
  const rest = s.replace(/https?:\/\/[^\s'"<>]+/gi,'');
  const domains = rest.match(/\b(?:[a-z0-9-]+\.)+(?:info|ru|org|kz|ir|uz|gov)\b(?:\/[\w./-]+)?/gi) ?? [];
  const dois = rest.match(/\bDOI:\s*10\.\d+\/[^\s<]+/gi) ?? [];
  return {domains, dois};
}
function* strings(value, path=[]) {
  if (typeof value==='string') yield [path,value];
  else if (value && typeof value==='object') {
    for (const [key,child] of Object.entries(value)) yield* strings(child,[...path,key]);
  }
}

test('Q04-S07.01 count literal occurrences in all tables, not distinct resources or permissions',()=>{
  assert.equal(Object.keys(data).length,44);
  const histogram = {};
  for (const [name,{value}] of Object.entries(data)) {
    const lang = name==='boundaryGeoJSON' ? 'shared' : name.match(/^(TW|EN|RU)_/)?.[1] ?? 'ZH';
    const add = (field,n) => {
      histogram[lang] ??= {};
      histogram[lang][field] = (histogram[lang][field] ?? 0) + n;
    };
    for (const [path,s] of strings(value)) {
      const field = /^\d+$/.test(path.at(-1)) ? path.at(-2) : path.at(-1);
      const n = prefixes(s).length;
      if (n) {
        assert.equal(name.endsWith('WAYPOINTS'),false);
        if (field==='desc') assert.equal(name,'boundaryGeoJSON');
        if (field==='url') assert.ok(name.endsWith('pipMaps'));
        add(field,n);
      }
      const {domains,dois} = clues(s);
      if (domains.length) add(name.endsWith('WAYPOINTS')?'nodeHints':field+'Hints',domains.length);
      if (dois.length) add(field+'DOIs',dois.length);
    }
  }
  const full = {ref_urls:248,figure_urls:199,url:24,references:3,
    referencesHints:8,nodeHints:1,searchHints:5,referencesDOIs:2};
  assert.deepEqual(histogram,{ZH:full,TW:full,EN:full,
    RU:{ref_urls:19,figure_urls:15,url:24,referencesHints:4,searchHints:5},shared:{desc:27,descDOIs:5}});
  const descriptions = table('boundaryGeoJSON').features.map(f=>f.properties.desc);
  assert.equal(descriptions.length,22);
  assert.equal(descriptions.filter(s=>prefixes(s).length).length,11);
  assert.equal(descriptions.flatMap(s=>s.match(/href=['"]https?:\/\/[^'"]+/gi)??[]).length,27);
});

test('Q04-S07.01 empty map URLs, misplaced text and unpaired figure URLs stay unresolved',()=>{
  for (const lang of languages) {
    const nodes = Object.values(table(lang+'WAYPOINTS')).flat();
    assert.deepEqual([nodes.length,nodes.flatMap(n=>n.references).length],lang==='RU_'?[57,0]:[509,335]);
    const maps = table(lang+'pipMaps');
    assert.deepEqual([maps.length,maps.filter(r=>r.url==='').length],[29,5]);
    const misplaced = [], orphans = [];
    for (const name of ['ROUTES','CULTURE_ROUTES','TRADE_ROUTES','MARKERS','NONCOMBATANT_MARKERS','PERIODIZATION_MARKERS']) {
      for (const row of table(lang+name)) {
        for (const [i,u] of (row.figure_urls??[]).entries()) {
          if (!u) continue;
          if (!/^https?:\/\/\S+$/i.test(u)) misplaced.push([row.id,i]);
          else if (!row.figures?.[i]) orphans.push([row.id,i]);
        }
      }
    }
    assert.deepEqual(misplaced,lang==='RU_'?[]:[3,4,5].map(i=>['ottoman_caliphal_diplomacy',i]));
    assert.deepEqual(orphans,lang==='RU_'?[]:[['period_hopkirk_1837',0]]);
  }
});

// A small, fixed set of readable candidates. Only the caller's current read scope
// and these exact field occurrences are modeled. Each evaluation starts empty.
function item(source,position,field,text,url) {
  const {domains,dois}=clues(text);
  const embedded=[...(text.match(/https?:\/\/[^\s'"<>]+/gi)??[]), ...domains, ...dois];
  return {project:'study',version:'fixture',source,position,field,text,url,embedded};
}
const maps = languages.map(lang=>{
  const name=lang+'pipMaps', row=table(name)[7];
  return item(name,7,'title',row.title,row.url);
});
const steps = item('pipMaps',7,'search',table('pipMaps')[7].search);
const nodes = languages.slice(0,3).map(lang=>{
  const name=lang+'WAYPOINTS';
  return item(name,'bekovich/4','references/0',table(name).bekovich[4].references[0]);
});
const person = table('RU_CULTURE_ROUTES')[0];
const figure = item('RU_CULTURE_ROUTES',0,'figures/0',person.figures[0],person.figure_urls[0]);
const treaty = table('boundaryGeoJSON').features[0].properties;
const summary = item('boundaryGeoJSON',0,'name',treaty.name);
const description = item('boundaryGeoJSON',0,'desc',treaty.desc);
const album = table('EN_CULTURE_ROUTES')[17];
const citation = item('EN_CULTURE_ROUTES',17,'references/0',album.references[0],album.ref_urls[0]);
const pool = [...maps,steps,...nodes,figure,summary,description,citation];
const object = r => JSON.stringify([r.project,r.version,r.source,r.position]);
const slot = r => JSON.stringify([object(r),r.field]);
const reviewed = new Map(pool.map(r=>[slot(r),structuredClone(r)]));

function simulation() {
  const texts=new Set(), permissions=new Set();
  const token=(r,i)=>JSON.stringify([slot(r),i,i==='link'?r.url:r.embedded[i]]);
  const verified=r=>isDeepStrictEqual(reviewed.get(slot(r)),r);
  function project(r) {
    const original=reviewed.get(slot(r));
    if (!original || !texts.has(slot(r)) || original.text!==r.text) return;
    if (!original.embedded.every((_,i)=>permissions.has(token(original,i)))) return;
    if (original.field.startsWith('references/') && prefixes(original.text).length &&
        (original.embedded.length!==1 || original.embedded[0]!==original.url ||
         original.url!==r.url || !permissions.has(token(original,'link')))) return;
    const result={text:original.text};
    if (original.url && original.url===r.url && permissions.has(token(original,'link'))) result.link=original.url;
    return result;
  }
  return {
    read:r=>verified(r) && texts.add(slot(r)), hide:r=>texts.delete(slot(r)),
    allow:(r,i='link')=>verified(r) && permissions.add(token(r,i)), revoke:(r,i='link')=>permissions.delete(token(r,i)),
    project,
    search(records,word,scope,global=false) {
      const hits=new Map();
      for (const row of records) {
        const result=project(row);
        if (result?.text.includes(word)) hits.set(object(row),scope.has(object(row)));
      }
      const outside=[...hits.values()].filter(inScope=>!inScope).length;
      return {count:global?hits.size:hits.size-outside,outside};
    }
  };
}

test('Q04-S07.01 map and person text stays readable independently of the link or another language',()=>{
  const g=simulation();
  const changed={...figure,text:'unreviewed figure'};
  g.read(changed);
  g.allow(changed);
  assert.equal(g.project(figure),undefined);
  g.read(figure);
  assert.deepEqual(g.project(figure),{text:figure.text});
  g.hide(figure);
  for (const r of [figure,...maps]) {
    g.allow(r);
    assert.equal(g.project(r),undefined);
    g.read(r);
    assert.deepEqual(g.project(r),{text:r.text,link:r.url});
    g.revoke(r);
    assert.deepEqual(g.project(r),{text:r.text});
  }
  assert.equal(new Set(maps.map(r=>r.url)).size,1);
  g.allow(maps[0]);
  for (const r of maps.slice(1)) assert.deepEqual(g.project(r),{text:r.text});
  assert.equal(g.project({...maps[0],url:figure.url}).link,undefined);
  for (const changed of [{project:'other'},{version:'new'},{text:'replacement'},{position:100}])
    assert.equal(g.project({...maps[0],...changed}),undefined);
  g.read(steps);
  assert.equal(g.project(steps),undefined);
  g.allow(steps,0);
  assert.equal(g.project(steps).link,undefined);
  assert.match(g.project(steps).text,/hdl\.loc\.gov/);
  g.revoke(steps,0);
  assert.equal(g.project(steps),undefined);
});

test('Q04-S07.01 bare waypoint hints do not become clickable or leak into global counts',()=>{
  const g=simulation(), scope=new Set([object(nodes[0])]);
  const word='Xorazmiy.uz';
  nodes.forEach(g.read);
  const query=global=>g.search(nodes,word,scope,global);
  assert.deepEqual(query(true),{count:0,outside:0});
  g.allow(nodes[2],0);
  assert.deepEqual(g.project(nodes[2]),{text:word});
  assert.deepEqual(query(false),{count:0,outside:1});
  assert.deepEqual(query(true),{count:1,outside:1});
  g.revoke(nodes[2],0);
  for (const global of [false,true]) assert.deepEqual(query(global),{count:0,outside:0});
  g.allow(nodes[0],0);
  assert.deepEqual(query(false),{count:1,outside:0});
  g.hide(nodes[0]);
  assert.deepEqual(query(true),{count:0,outside:0});
});

test('Q04-S07.01 a mixed boundary paragraph requires every embedded target; the name remains independent',()=>{
  // Three href values, plus the DOI printed in the first anchor's visible text.
  assert.equal(description.embedded.length,4);
  assert.equal(description.embedded[3],'DOI: 10.1163/9789004445161');
  const scope=new Set([object(summary)]);
  for (const missing of description.embedded.keys()) {
    const g=simulation();
    g.read(summary); g.read(description);
    const term='9789004445161';
    const omitted={...description,embedded:[]};
    g.allow(omitted,missing);
    for (const i of description.embedded.keys()) if (i!==missing) g.allow(description,i);
    assert.equal(g.project(description),undefined);
    assert.equal(g.project(omitted),undefined);
    assert.deepEqual(g.search(pool,term,scope,true),{count:0,outside:0});
    g.allow(description,missing);
    assert.equal(g.project(description).text,treaty.desc);
    assert.equal(g.project({...description,text:treaty.desc+' Xorazmiy.uz'}),undefined);
    assert.deepEqual(g.search(pool,term,scope),{count:1,outside:0});
    assert.deepEqual(g.search(pool,'古利斯坦',scope),{count:1,outside:0});
    g.revoke(description,missing);
    assert.deepEqual(g.search(pool,term,new Set(),true),{count:0,outside:0});
    assert.deepEqual(g.project(summary),{text:treaty.name});
    assert.equal(g.project(description),undefined);
  }
});

test('Q04-S07.01 embedded book URL requires its matching original link and both read decisions',()=>{
  const g=simulation();
  g.read(citation);
  g.allow(citation,0);
  assert.equal(g.project(citation),undefined);
  g.allow(citation);
  assert.equal(g.project(citation).link,citation.url);
  assert.equal(g.project({...citation,url:figure.url}),undefined);
  assert.equal(g.project({...citation,url:undefined}),undefined);
  g.revoke(citation,0);
  assert.equal(g.project(citation),undefined);
  g.allow(citation,0);
  g.revoke(citation);
  assert.deepEqual(g.search([citation],'Turkestan',new Set(),true),{count:0,outside:0});
});
