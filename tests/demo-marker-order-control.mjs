// Reproduce the effect of changing only row order in four groups in an in-memory workbook.
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';
import {compareSources} from './quality-compare.mjs';

const root=new URL('../../great-game-demo/',import.meta.url);
const git=(...args)=>execFileSync('git',['--no-optional-locks',...args],{cwd:root,encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),'da6ba24448759bf9f3b32ead81dcb7c01a9dc9ac');
assert.equal(git('status','--porcelain','--','src','package.json','package-lock.json'),'');
const XLSX=createRequire(new URL('package.json',root))('xlsx-js-style');
const {inspectAndParseWorkbook}=await import(new URL('src/domain/xlsxImporter.ts',root));
const {normalizeBaseline}=await import(new URL('src/domain/queryEngine.ts',root));
const file='great-game-baseline-plain.xlsx';
const input=readFileSync(new URL('public/data/'+file,root));
const snapshot=createHash('sha256').update(input).digest('hex');
assert.equal(snapshot,'a1795e9f4b8418a902e5c0dd4f0c92122e7c64968de020c7197e7e3b1d411034');
const baseline=extractBaseline(readFileSync(new URL('../site/index.html',import.meta.url),'utf8'));
const source=['MARKERS','NONCOMBATANT_MARKERS','PERIODIZATION_MARKERS'].flatMap(t=>baseline[t].value);
const rows=XLSX.utils.sheet_to_json(XLSX.read(input).Sheets.Markers,{header:1,defval:''});
const [header,...values]=rows;
for(const k of ['id','name','name_en','date_start','date_end','lat','lon'])
  assert.deepEqual(values.map(r=>r[header.indexOf(k)]),source.map(r=>r[k]??''),k);
// Physical workbook rows include the header and begin at 1.
const groups=[...Map.groupBy(values.map((r,i)=>i+2),n=>rows[n-1][header.indexOf('id')])]
  .filter(([,numbers])=>numbers.length>1);
assert.deepEqual(groups.map(([,numbers])=>numbers),[[64,66],[73,76],[125,131,132],[135,136]]);
function parse(bytes) {
  const p=inspectAndParseWorkbook(bytes,file,baseline.boundaryGeoJSON.value);
  const blocked=p.gateFindings.filter(f=>f.severity==='BLOCK');
  assert.ok(blocked.every(f=>f.sheetName==='Markers'&&f.colName==='id'));
  assert.deepEqual(blocked.map(f=>f.rowIndex+2),[66,76,131,132,136]);
  const result=[...p.dataset.markers,...p.dataset.noncombatantMarkers,...p.dataset.periodizationMarkers];
  assert.equal(result.length,139);
  assert.equal(new Set(result.map(r=>r.id)).size,139);
  const flagged=p.gateFindings.filter(f=>f.sheetName==='Markers'&&f.ruleRef.includes('经纬度顺序疑倒置'));
  const bad=normalizeBaseline(p.dataset).filter(r=>r.kind==='marker'&&r.point&&!r.point.every(Number.isFinite));
  const ids=['mechetnoye','st_petersburg_1907_mk','nc_cossack_deaths','period_anglo_russian_1907'];
  assert.deepEqual(flagged.map(f=>f.targetId),ids);
  assert.deepEqual(bad.map(r=>r.rawId),ids);
  for(const r of bad) {
    assert.ok(r.point.every(Number.isNaN));
    assert.equal(JSON.stringify(r.point),'[null,null]');
  }
  return result;
}
function probe(i,j) {
  const book=XLSX.read(input);
  const copy=structuredClone(rows);
  [copy[i-1],copy[j-1]]=[copy[j-1],copy[i-1]];
  book.Sheets.Markers=XLSX.utils.aoa_to_sheet(copy);
  const bytes=XLSX.write(book,{type:'array',bookType:'xlsx'});
  assert.deepEqual(XLSX.utils.sheet_to_json(XLSX.read(bytes).Sheets.Markers,{header:1,defval:''}),copy);
  return parse(bytes);
}
const control=parse(input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength));
assert.deepEqual(probe(2,2),control);
function compareOrder(list) {
  // Compare output slots only after verifying identical output ID order.
  assert.deepEqual(list.map(x=>x.id),control.map(x=>x.id));
  return list.map((fields,index)=>({at:['great-game',snapshot,'zh','preview',index],fields}));
}
const expected=compareOrder(control);
let trials=0;
for (const [id,[first,...rest]] of groups) for (const n of rest) {
  const changed=probe(first,n);
  const differences=compareSources(expected,compareOrder(changed));
  assert.deepEqual([...new Set(differences.map(x=>control[x.at[4]].id))],[id]);
  const kept=changed.find(x=>x.id===id);
  assert.equal(kept.name_en,source[n-2].name_en);
  if(id==='st_petersburg_1907_mk') {
    assert.equal(source[first-2].lon,30.33);
    assert.equal(source[n-2].lon,30.31);
    assert.ok(Number.isNaN(kept.lon));
  } else assert.equal(kept.lon,source[n-2].lon);
  assert.ok(!isDeepStrictEqual(kept,control.find(x=>x.id===id)));
  console.log(id,first,n,differences.map(d=>d.field).sort().join(','));
  trials++;
}
assert.equal(trials,5);
