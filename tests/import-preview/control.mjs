import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {inspectAndParseWorkbook,applyColumnDispositions} from '../../../great-game-demo/src/domain/xlsxImporter.ts';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../../great-game-demo/',import.meta.url));
export const XLSX=createRequire(root+'package.json')('xlsx-js-style');
const file='great-game-baseline-plain.xlsx';
const input=readFileSync(root+'public/data/'+file);
const boundaries=JSON.parse(readFileSync(root+'public/data/baseline-zh.json')).boundaryGeoJSON;
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(sha(input),'a1795e9f4b8418a902e5c0dd4f0c92122e7c64968de020c7197e7e3b1d411034');
export const sheets=['Routes','Markers','GlobalEvents'], col='audit_note';
export function fixture(reversed=false){
 const wb=XLSX.read(input);
 for(const sheet of sheets){
  const ws=wb.Sheets[sheet];
  XLSX.utils.sheet_add_aoa(ws,[[col],['PROBE_'+sheet]],{origin:{r:0,c:XLSX.utils.decode_range(ws['!ref']).e.c+1}});
 }
 if(reversed)wb.SheetNames.reverse();
 return XLSX.write(wb,{type:'array',bookType:'xlsx'});
}
export function inspect(bytes,fn=inspectAndParseWorkbook){return fn(bytes,file,boundaries)}
export function readProbes(dataset,field){
 const records=Object.values(dataset).filter(Array.isArray).flat();
 return records.map(r=>r[field]?.[col]).filter(Boolean).sort();
}
export const buf=fixture();
const original=inspect(buf);
assert.equal(original.unknownColumns.filter(c=>c.colName===col).length,3);
assert.equal(original.dataset.globalEvents.length,309);
const apply=(choice)=>applyColumnDispositions(original.dataset,{[col]:choice});
const publicBoth=readProbes(apply('promote_public'),'customFields');
const kept=readProbes(original.dataset,'rawExtra');
assert.deepEqual(kept,['PROBE_Markers','PROBE_Routes']);
assert.deepEqual(publicBoth,kept);
assert.deepEqual(apply('promote_private'),apply('raw_extra_private'));
assert.deepEqual(readProbes(applyColumnDispositions(original.dataset,{'Routes::audit_note':'promote_public'}),'customFields'),[]);
console.log('Original control (defects reproduced)',{kept,publicBoth,eventCount:original.dataset.globalEvents.length,importer:sha(readFileSync(root+'src/domain/xlsxImporter.ts')),source:sha(input)});
