import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {XLSX,sheets,col,buf,fixture} from './control.mjs';
// Independent prototype. Column indices refer to physical Excel positions, never auto-renamed headers.
const modes=['raw_private','internal','release_candidate'];
const project='A',batch='one';
function read(bytes,project,batch) {
 const fileVersion=createHash('sha256').update(new Uint8Array(bytes)).digest('hex');
 const book=XLSX.read(bytes);
 const columns=[];
 for (const sheet of sheets){
  const ws=book.Sheets[sheet],range=XLSX.utils.decode_range(ws['!ref']);
  const headers=Array.from({length:range.e.c+1},(_,c)=>String(ws[XLSX.utils.encode_cell({r:0,c})]?.v??'').trim());
  // Reference sample only. Only the known probe header models an extra column.
  headers.forEach((header,c)=>{
   if(header!==col)return;
   const id=JSON.stringify([project,batch,fileVersion,sheet,c]);
   const entries=[];
   for(let r=1;r<=range.e.r;r++){
    const address=XLSX.utils.encode_cell({r,c});
    const cell=ws[address];
    if(cell && cell.v!==undefined && cell.v!=='')entries.push({address,value:cell.v});
   }
   columns.push({id,project,batch,sheet,column:XLSX.utils.encode_col(c),header,
    conflict:headers.filter(h=>h===header).length!==1,entries});
  });
 }
 return columns;
}
function preview(columns,choices) {
 const groups=Object.fromEntries(modes.map(m=>[m,[]]));
 for(const c of columns){
  const requested=choices.get(c.id);
  const state=!c.conflict && modes.includes(requested)?requested:'raw_private';
  for(const cell of c.entries)groups[state].push({sheet:c.sheet,column:c.column,...cell});
 }
 return groups;
}
const values=(groups,m)=>groups[m].map(e=>e.value).sort();
const unique=read(buf,project,batch);
const targets=sheets.map(s=>'PROBE_'+s);
assert.equal(unique.length,3);
assert.deepEqual(unique.map(c=>c.entries[0].value),targets);
const choices=new Map();
const compare=(columns,expected)=>{
 const groups=preview(columns,choices);
 for(const m of modes)assert.deepEqual(values(groups,m),targets.filter((v,i)=>expected[i]===m).sort());
};
let count=0;
for(const a of modes)for(const b of modes)for(const c of modes){
 const select=[a,b,c];
 unique.forEach((column,i)=>choices.set(column.id,select[i]));
 compare(unique,select);
 count++;
}
assert.equal(count,27);
const priv=sheets.map(()=>modes[0]);
// Even an erroneously reused batch must reject the old public selection.
const replacedBook=XLSX.read(buf);
replacedBook.Sheets.Routes.T2={t:'s',v:'DIFFERENT_PRIVATE'};
const replaced=read(XLSX.write(replacedBook,{type:'array',bookType:'xlsx'}),project,batch);
const afterChange=preview(replaced,choices);
assert.equal(afterChange.release_candidate.length,0);
assert.equal(afterChange.raw_private.length,3);
assert.ok(afterChange.raw_private.some(e=>e.value==='DIFFERENT_PRIVATE'));
compare(read(buf,project,batch),modes.map(()=>modes[2]));
console.log('Same batch, changed workbook: previous selection invalidated');
const shuffle=fixture(true);
const book=XLSX.read(shuffle);
for(const s of sheets){
 const ws=book.Sheets[s];
 const last=XLSX.utils.decode_range(ws['!ref']).e.c;
 for(let r=0;r<=XLSX.utils.decode_range(ws['!ref']).e.r;r++){
  const a=XLSX.utils.encode_cell({r,c:0}),b=XLSX.utils.encode_cell({r,c:last});
  const left=ws[a],right=ws[b];delete ws[a];delete ws[b];
  if(left)ws[b]=left;if(right)ws[a]=right;
 }
}
const write=wb=>XLSX.write(wb,{type:'array',bookType:'xlsx'});
const moved=write(book);
const movedCols=read(moved,project,batch);
assert.ok(movedCols.every(c=>c.column==='A'));
compare(movedCols,priv); // Even the same batch with moved probe columns has no matching key.
compare(read(buf,'B',batch),priv);
compare(read(buf,project,'two'),priv);
compare(read(shuffle,project,'two'),priv);
compare(read(moved,project,'two'),priv);
const dup=XLSX.read(buf);
const ws=dup.Sheets.Routes;
XLSX.utils.sheet_add_aoa(ws,[[col],['SECOND'],[0],[false]],{origin:{r:0,c:XLSX.utils.decode_range(ws['!ref']).e.c+1}});
const duplicate=read(write(dup),project,batch);
const conflicting=duplicate.filter(c=>c.conflict);
assert.equal(conflicting.length,2);
assert.equal(new Set(conflicting.map(c=>c.id)).size,2);
const allPublic=new Map(duplicate.map(c=>[c.id,modes[2]]));
const split=preview(duplicate,allPublic);
assert.deepEqual(split.raw_private.map(e=>e.value),['PROBE_Routes','SECOND',0,false]);
assert.deepEqual(values(split,modes[2]),['PROBE_GlobalEvents','PROBE_Markers']);
assert.equal(new Set(split.raw_private.map(e=>e.address)).size,4);
choices.clear();compare(unique,priv);
choices.set(unique[0].id,'invalid');compare(unique,priv);
console.log('PASS', {combinations:count,originalCells:unique.map(c=>c.sheet+'!'+c.entries[0].address),newProject:'private',newBatch:'private',reorderedSheetsAndColumns:'private',duplicateColumns:conflicting.map(c=>c.column),privateValues:split.raw_private.map(e=>e.value),unknownChoice:'private'});
