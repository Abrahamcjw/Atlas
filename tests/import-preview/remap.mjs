// Q10-S01.02. Real workbook, simulated mapping registry and decisions. No writes.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {XLSX,buf,col,sheets,inspect} from './control.mjs';
import {exportAnnotatedWorkbookBytes,FEEDBACK_COL_NAME as feedback}
  from '../../../great-game-demo/src/domain/xlsxImporter.ts';

const {decode_range,encode_cell,sheet_add_aoa}=XLSX.utils;
const write=book=>XLSX.write(book,{type:'array',bookType:'xlsx'});
const digest=bytes=>createHash('sha256').update(new Uint8Array(bytes)).digest('hex');
const trustedFeedback=new Map();
const key=(...parts)=>JSON.stringify(parts);
const norm=value=>String(value??'').normalize('NFKC').trim();
const template=XLSX.read(buf);
function headers(ws) {
  return Array.from({length:decode_range(ws['!ref']).e.c+1},
    (_,c)=>ws[encode_cell({r:0,c})]?.v??'');
}
// The fixed template supplies the core columns. All other names are untrusted.
const core=new Map(sheets.map(s=>[s,new Set(headers(template.Sheets[s]).filter(h=>h!==col))]));
function scan(bytes,project,batch) {
  const version=digest(bytes);
  const book=XLSX.read(bytes), columns=[];
  for(const sheet of sheets){
    const ws=book.Sheets[sheet], names=headers(ws), clean=names.map(norm);
    for(const [c,name] of names.entries()){
      if(trustedFeedback.get(key(project,version,sheet))===c && name===feedback)continue;
      const duplicate=clean.filter(n=>n===clean[c]).length>1;
      if(!duplicate && core.get(sheet).has(name))continue;
      const source=key(project,batch,version,sheet,c);
      const blocked=duplicate || !clean[c] || clean[c]===feedback || core.get(sheet).has(clean[c]);
      const entries=[];
      for(let r=1;r<=decode_range(ws['!ref']).e.r;r++){
        const address=encode_cell({r,c}), cell=ws[address];
        if(cell)entries.push({address,type:cell.t,value:cell.v});
      }
      columns.push({source,project,sheet,name,blocked,entries});
    }
  }
  return columns;
}

// Each mapping needs a fresh source choice. A grant also needs the current
// decision revision, kept outside the uploaded workbook.
const fields=new Map(sheets.flatMap(sheet=>['f1','f2'].map(id=>
  [key('A',sheet,id),{project:'A',sheet}])));
const bindings=new Map(), grants=new Map(), revision=new Map(), mappingRevision=new Map();
function invalidate(source){
  grants.delete(source);
  mappingRevision.set(source,(mappingRevision.get(source)??0)+1);
}
const scope=source=>key(...JSON.parse(source).slice(0,4));
const competingSources=(c,field)=>[...bindings].filter(([source,current])=>
  current===field && source!==c.source && scope(source)===scope(c.source));
function bind(c,field){
  const target=fields.get(field);
  if(c.blocked || target?.project!==c.project || target.sheet!==c.sheet)field=undefined;
  if(bindings.get(c.source)===field)return;
  invalidate(c.source);
  if(!field)return bindings.delete(c.source);
  bindings.set(c.source,field);
  // Only invalidate competing source columns in this version of this batch.
  for(const [source] of competingSources(c,field)){
    invalidate(source);
  }
}
function revoke(field){
  revision.set(field,(revision.get(field)??0)+1);
}
function select(c,field){
  if(!field || c.blocked || bindings.get(c.source)!==field || competingSources(c,field).length)return null;
  return Object.freeze({source:c.source,field,authorization:revision.get(field)??0,
    mapping:mappingRevision.get(c.source)});
}
function current(req){
  if(!req || !req.field || bindings.get(req.source)!==req.field)return false;
  return req.authorization===(revision.get(req.field)??0) &&
    req.mapping===mappingRevision.get(req.source) && !competingSources(req,req.field).length;
}
function approve(req){
  if(!current(req))return false;
  grants.set(req.source,req);
  return true;
}
function preview(columns) {
  // A page only selects rows to display. The full registry determines conflicts.
  return columns.map(c=>{
    const field=bindings.get(c.source)??null;
    const mode=!select(c,field)?'private':current(grants.get(c.source))?'candidate':'internal';
    return {...c,field,mode};
  });
}
const get=(rows,s,name)=>rows.find(c=>c.sheet===s && c.name===name);
const mode=(rows,c)=>preview(rows).find(r=>r.source===c.source).mode;
const wb=XLSX.read(buf);
for(const s of sheets){
  const ws=wb.Sheets[s];
  sheet_add_aoa(ws,[['档案馆批注','variant',feedback],['memo-'+s,0,'author-'+s],
    [false,'0']],{origin:{r:0,c:headers(ws).length}});
}
const input=write(wb), original=scan(input,'A','one');
assert.equal(original.length,12);
// Candidate export appends a distinct physical column. Trust its identity
// only from the locally held export record, never from uploaded labels.
const exportBook=XLSX.read(input);
const added=new Map();
for(const s of sheets){
  const ws=exportBook.Sheets[s], c=headers(ws).length;
  added.set(s,c);
  sheet_add_aoa(ws,[[feedback],['generated-'+s]],{origin:{r:0,c}});
}
const annotated=write(exportBook);
for(const [s,c] of added)trustedFeedback.set(key('A',digest(annotated),s),c);
const reread=scan(annotated,'A','roundtrip');
assert.equal(reread.length,12);
for(const s of sheets){
  const note=get(reread,s,feedback);
  assert.deepEqual(note.entries,get(original,s,feedback).entries);
  assert.equal(note.blocked,true);
  const address=encode_cell({r:1,c:added.get(s)});
  assert.equal(XLSX.read(annotated).Sheets[s][address].v,'generated-'+s);
}
assert.equal(scan(annotated,'B','roundtrip').length,15);
exportBook.Sheets.Routes.T2={t:'s',v:'edited'};
const untrusted=scan(write(exportBook),'A','edited');
assert.equal(untrusted.filter(c=>c.name===feedback && c.blocked).length,6);
console.log('Trusted correction roundtrip: 3 author notes retained, 3 system notes identified; modified bytes lose trust.');
const route=key('A','Routes','f1');
for(const s of sheets){
  const c=get(original,s,'档案馆批注'), aux=get(original,s,'variant');
  assert.deepEqual(c.entries.map(e=>e.value),['memo-'+s,false]);
  assert.deepEqual(aux.entries.map(e=>e.value),[0,'0']);
  const reserved=get(original,s,feedback);
  assert.equal(reserved.entries[0].value,'author-'+s);
  const field=key('A',s,'f1');
  bind(reserved,field);approve(select(reserved,field));
  assert.equal(mode(original,reserved),'private');
  bind(c,route);approve(select(c,route));
  assert.equal(mode(original,c),s==='Routes'?'candidate':'private');
}
assert.equal(preview(original).filter(c=>c.mode==='candidate').length,1);
const origin=get(original,'Routes','档案馆批注');
const queued=select(origin,route);
assert.ok(Object.isFrozen(queued));
revoke(route);
assert.equal(approve(queued),false);
assert.equal(mode(original,origin),'internal');
assert.equal(mode(scan(input,'A','one'),origin),'internal'); // old grant replay
assert.equal(approve(select(origin,route)),true);
assert.equal(mode(original,origin),'candidate');
const oldMapping=select(origin,route);
bind(origin,key('A','Routes','f2'));
assert.equal(mode(original,origin),'internal');
bind(origin,route);
assert.equal(approve(oldMapping),false);
assert.equal(mode(original,origin),'internal');
approve(select(origin,route));
const foreign=scan(input,'B','one'), copy=get(foreign,'Routes','档案馆批注');
bind(copy,route);approve(select(copy,route));
assert.equal(mode(foreign,copy),'private');
assert.ok(preview(scan(input,'A','two')).every(c=>c.mode==='private'));

// Old exporter silently replaces a user's same-name note. Verify that the
// original column survives separately, without treating it as public data.
const corrected=XLSX.read(exportAnnotatedWorkbookBytes(inspect(input)));
corrected.SheetNames.reverse();
for(const s of sheets){
  const ws=corrected.Sheets[s], names=headers(ws);
  const at=(name,r)=>encode_cell({r,c:names.indexOf(name)});
  assert.equal(names.filter(h=>h===feedback).length,1);
  assert.notEqual(ws[at(feedback,1)]?.v,'author-'+s);
  for(const r of [0,1,2]){
    const a=at('档案馆批注',r), b=at('variant',r);
    [ws[a],ws[b]]=[ws[b],ws[a]];
  }
  ws[at('variant',0)]={t:'s',v:'修订批注'};
  ws[at('variant',1)]={t:'s',v:'revised-'+s};
}
const returned=scan(write(corrected),'A','three');
assert.ok(preview(returned).every(c=>c.mode==='private'));
const moved=get(returned,'Routes','修订批注');
assert.notEqual(origin.entries[0].address,moved.entries[0].address);
assert.equal(moved.entries[0].value,'revised-Routes');
bind(moved,route);
assert.equal(mode(returned,moved),'internal');
approve(select(moved,route));
assert.equal(mode(returned,moved),'candidate');
const beforeConflict=select(moved,route);
const competing=get(returned,'Routes','variant');
bind(competing,route);
assert.equal(approve(beforeConflict),false);
assert.equal(select(moved,route),null);
assert.deepEqual(preview(returned).filter(c=>c.field===route).map(c=>c.mode),['private','private']);
for(const c of [moved,competing])assert.equal(mode([c],c),'private');
assert.equal(mode([origin],origin),'candidate'); // separate batch unaffected
bind(competing,null);
assert.equal(approve(beforeConflict),false);
assert.equal(mode(returned,moved),'internal'); // conflict cleared, prior approval stays revoked
assert.equal(mode([moved],moved),'internal');
assert.equal(approve(select(moved,route)),true);
const delayed=select(moved,route);
revoke(route);
assert.equal(approve(delayed),false);
assert.equal(mode([moved],moved),'internal');
assert.equal(mode(returned,moved),'internal');
console.log('PASS: delayed decisions denied after revoke, rebind and conflict resolution; paginated and full previews agree.');
assert.deepEqual(scan(input,'A','one'),original);

const ws=wb.Sheets.Routes;
sheet_add_aoa(ws,[['　档案馆批注 '],['second']],{origin:{r:0,c:headers(ws).length}});
const duplicates=scan(write(wb),'A','four');
const conflict=duplicates.filter(c=>c.sheet==='Routes' && norm(c.name)==='档案馆批注');
assert.deepEqual(conflict.map(c=>c.entries[0].value),['memo-Routes','second']);
for(const c of conflict){
  bind(c,route);approve(select(c,route));
  assert.equal(mode(duplicates,c),'private');
}
console.log('Q10-S01.02 PASS: 3 sheets, 12 source columns, typed values, renamed and moved column, stale grants, scope, conflicts.');
console.log('Original exporter defect reproduced: user-supplied feedback column replaced on all 3 sheets.');
