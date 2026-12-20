// Read-only sample controls, separate from independent main-repo tests.
// The local fixtures are teaching examples. No sample values are saved or fetched.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {compareSources} from './quality-compare.mjs';

const root=new URL('../../great-game-demo/',import.meta.url);
const XLSX=createRequire(new URL('package.json',root))('xlsx-js-style');
const git=(...args)=>execFileSync('git',['--no-optional-locks',...args],{cwd:root,encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),'da6ba24448759bf9f3b32ead81dcb7c01a9dc9ac');
assert.equal(git('status','--porcelain','--','src','package.json','package-lock.json'),'');
const {normalizeBaseline}=await import(new URL('src/domain/queryEngine.ts',root));
function fixture(name,hash) {
  const bytes=readFileSync(new URL('discovery/external-samples/'+name,root));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,name);
  return bytes;
}
const snapshot='36f3723cb347f3a607a6e610fb26d2dc2092cf7ba8f993bbe68615b188a5c9af';
const model=JSON.parse(fixture('palladio_sample.json',snapshot));
const book=XLSX.read(fixture('palladio_sample_People_Places.xlsx',
  '43ad9217870929962de4452b6a4dca0669800a8ba5c4c67ff420073705f3bf4f'));
const bindings=model.links.map(link=>[link.source.file.uniqueId,link.source.field.key,
  link.lookup.file.uniqueId,link.lookup.field.key]);
assert.deepEqual(bindings, ['Birthplace','Arrival Point','Place of Death'].map(k=>[0,k,1,'Place']));
assert.deepEqual(model.files.map(f=>[f.uniqueId,f.label,f.data.length]),[[0,'People',73],[1,'Places',69]]);
const [people,places]=model.files;
const at=(table,i)=>['palladio-example',snapshot,'en',table,i];
const original=model.files.flatMap(f=>f.data.map((fields,i)=>({at:at(f.label,i),fields})));

function readTables() {
  assert.deepEqual(book.SheetNames,['People','Places']);
  return model.files.flatMap(f=>{
    const ws=book.Sheets[f.label], headers=f.fields.map(x=>x.key);
    assert.equal(ws['!ref'],f===people?'A1:K74':'A1:B70');
    const [head,...rows]=XLSX.utils.sheet_to_json(ws,{header:1,blankrows:true});
    assert.deepEqual(head,headers);
    assert.equal(rows.length,f.data.length);
    const key=f.fields.find(x=>x.uniqueKey).key;
    const index=new Map(f.data.map((row,i)=>[row[key],i]));
    assert.equal(index.size,rows.length);
    return rows.map(row=>{
      assert.equal(row.length,headers.length);
      const fields=Object.fromEntries(headers.map((name,j)=>{
        assert.ok(Object.hasOwn(row,j),name);
        return [name,row[j]];
      }));
      // Unique only in this pinned sample. Verify each value separately.
      assert.ok(index.has(fields[key]));
      return {at:at(f.label,index.get(fields[key])),fields};
    });
  });
}

// A link is keyed by the source occurrence AND the role. Equal endpoints can have different roles.
function links(rows,roles) {
  // Only the three mappings supplied with this version have been reviewed.
  assert.ok(roles.every(rule=>bindings.some(known=>JSON.stringify(known)===JSON.stringify(rule))),
    'unrecognised binding');
  assert.equal(new Set(roles.map(rule=>rule[1])).size,roles.length,'duplicate binding');
  for (const {at:ref} of rows) {
    assert.deepEqual(ref.slice(0,3),at('People',0).slice(0,3),'wrong project or version');
    assert.ok(['People','Places'].includes(ref[3]),'unclassified table');
  }
  const targets=Map.groupBy(rows.filter(x=>x.at[3]==='Places'),x=>x.fields.Place);
  return rows.filter(x=>x.at[3]==='People').flatMap(person=>roles.flatMap(([,role])=>{
    const text=person.fields[role];
    if (text==='') return [];
    assert.ok(typeof text==='string' && text.trim());
    const matches=targets.get(text);
    assert.equal(matches?.length,1,'missing or ambiguous place');
    const place=matches[0];
    assert.deepEqual(place.at.slice(0,3),person.at.slice(0,3),'wrong project or version');
    return [{at:at('People.'+role,person.at.at(-1)),fields:{target:place.at}}];
  }));
}

test('Palladio: compare values, explicit blanks and association rules separately',()=>{
  const rows=readTables();
  const values=rows.flatMap(r=>Object.values(r.fields));
  assert.equal(values.length,941);
  assert.equal(values.filter(x=>x==='').length,138);
  assert.deepEqual(compareSources(original,rows.reverse()),[]);
  const expected=links(original,bindings);
  assert.equal(new Set(expected.map(row=>row.fields.target[4])).size,57);
  assert.deepEqual(bindings.map(rule=>links(rows,[rule]).length),[72,73,45]);
  assert.deepEqual(compareSources(expected,links(rows,bindings)),[]);
  // No supplied mapping must not be silently treated as "zero relationships expected".
  const diff=compareSources(expected,links(rows,[]));
  assert.equal(diff.length,190);
  assert.ok(diff.every(d=>d.kind==='missing'));
});

test('Palladio: reject mismatched table IDs or fields and retain unreferenced places',()=>{
  const rows=readTables();
  for (const [i,value] of [[0,999],[1,'Name'],[2,0],[3,'wrong']]) {
    assert.throws(()=>links(rows,[bindings[0].with(i,value)]),/unrecognised binding/);
  }
  assert.throws(()=>links(rows,[[1,'Birthplace',0,'Place']]),/unrecognised binding/);
  assert.throws(()=>links(rows,[...bindings,bindings[0]]),/duplicate binding/);
  assert.throws(()=>links([...rows,{at:at('Other',0),fields:{}}],bindings),/unclassified table/);
  const expected=links(original,bindings);
  const used=new Set(expected.map(row=>row.fields.target[4]));
  const reduced=rows.filter(row=>row.at[3]!=='Places'||used.has(row.at[4]));
  assert.deepEqual(compareSources(expected,links(reduced,bindings)),[]);
  const missing=compareSources(original,reduced);
  assert.equal(missing.length,12);
  assert.ok(missing.every(d=>d.kind==='missing' && d.at[3]==='Places'));
});

test('Palladio: exchanged roles and changed targets pass total-count checks only',()=>{
  const rows=readTables(), expected=links(original,bindings);
  const first=rows[0].fields;
  assert.deepEqual([first.Birthplace,first['Arrival Point']],['Cincinnati','Monaco']);
  [first.Birthplace,first['Arrival Point']]=[first['Arrival Point'],first.Birthplace];
  const actual=links(rows,bindings);
  assert.equal(actual.length,expected.length);
  assert.deepEqual(compareSources(expected,actual).map(d=>d.at[3]),
    ['People.Birthplace','People.Arrival Point']);
  assert.equal(compareSources(original,rows).length,2);
  const target=rows.find(r=>r.fields.Place==='Monaco');
  assert.throws(()=>links([...rows,target],bindings),/ambiguous/);
  assert.throws(()=>links(rows.filter(r=>r!==target),bindings),/missing/);
  target.at[0]='other-project';
  assert.throws(()=>links(rows,bindings),/wrong project/);
});

test('Palladio: retain nonpadded dates, year-only values and empty strings',()=>{
  const dates=people.data.flatMap(r=>[r.Birthdate,r['Date of Death']]);
  assert.equal(dates.filter(x=>x==='').length,34);
  assert.equal(dates.filter(x=>/^\d{4}$/.test(x)).length,11);
  assert.equal(dates.filter(x=>/^\d{4}-\d\d?-\d\d?$/.test(x)).length,101);
  assert.equal(dates.filter(x=>x.includes('-') && x.length!==10).length,69);
  assert.equal(people.data[0].Birthdate,'1883-11-7');
  const changed=readTables();
  changed[0].fields.Birthdate='1883-11-07';
  assert.deepEqual(compareSources(original,changed),[{at:at('People',0),field:'Birthdate',kind:'changed'}]);
});

test('OpenAtlas: numeric CSV inference loses original spelling and changes Demo year recognition',()=>{
  const hash='78302845ade1b2f61b9817906f9b287058bed88b1335e54c6d452791191e9e1a';
  const bytes=fixture('openatlas_example_persons.csv',hash);
  function read(raw) {
    const sheet=XLSX.read(bytes,{raw}).Sheets.Sheet1;
    return XLSX.utils.sheet_to_json(sheet,{defval:''}).map((row,i)=>({
      at:['openatlas-example',hash,'en','persons',i],
      fields:{begin_from:row.begin_from,end_to:row.end_to}
    }));
  }
  const strings=read(true), inferred=read(false);
  assert.equal(strings.length,4);
  assert.equal(compareSources(strings,inferred).length,8);
  // Inject just a scalar into a temporary marker to exercise the existing year parser.
  // No claim that this application supports OpenAtlas or maps a person to a map marker.
  function query(date_start) {
    const data={routes:[],tradeRoutes:[],cultureRoutes:[],markers:[{id:'probe',name:'probe',date_start}],
      noncombatantMarkers:[],periodizationMarkers:[],globalEvents:[],syncPairs:[]};
    return normalizeBaseline(data)[0].yearStart;
  }
  for (const [i,rec] of strings.entries()) for (const [k,v] of Object.entries(rec.fields)) {
    assert.match(v,/^0\d{3}$/);
    assert.equal(inferred[i].fields[k],Number(v));
    assert.equal(query(v),null);
    assert.equal(query(Number(v)),Number(v));
  }
});

test('Linked Places: detect time and certainty moved between geometries even when points stay fixed',()=>{
  const hash='591706f31a5db91d12dde6b4ef6412cb9f5565bb0c9732f6b84ae6b97e1dbf2c';
  const input=JSON.parse(fixture('whg_linkedplaces_sample_v1.2.2.geojson',hash));
  assert.equal(input.features.length,1);
  const feature=input.features[0], shapes=feature.geometry.geometries;
  assert.equal(feature.geometry.type,'GeometryCollection');
  const rows=shapes.map((fields,i)=>({at:['linked-places-example',hash,'en','features',feature['@id'],i],fields}));
  assert.deepEqual(shapes.map(s=>[s.type,s.when.timespans[0].start.in,s.when.timespans[0].end?.in,s.certainty]),
    [['Point','1600','1699','certain'],['Point','1700',undefined,'uncertain']]);
  const derived=structuredClone(rows);
  for (const k of ['when','certainty']) {
    const [a,b]=derived.map(r=>r.fields);
    [a[k],b[k]]=[b[k],a[k]];
  }
  assert.deepEqual(derived.map(r=>r.fields.coordinates),shapes.map(s=>s.coordinates));
  assert.deepEqual(compareSources(rows,derived).map(x=>x.field).sort(),['certainty','certainty','when','when']);
  assert.equal(compareSources(rows,rows.slice(0,1))[0].kind,'missing');
});
