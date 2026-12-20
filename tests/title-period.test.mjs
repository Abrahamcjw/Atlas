// Q03-S07.01. Source diagnostics only. Do not assign dates to relations,
// states or visits, and do not treat a discrepancy as a historical error.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const html=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
const data=extractBaseline(html);
const prefixes=['','TW_','EN_','RU_'];
const tables=['ROUTES','TRADE_ROUTES','CULTURE_ROUTES'];
const rows=prefixes.flatMap(prefix=>tables.flatMap(table=>
  data[prefix+table].value.map((row,index)=>({
    source:prefix+table+'#'+index,prefix,row
  }))));
const original=structuredClone(rows);

function inspect({source,prefix,row}) {
  const {id,name,year_start,year_end}=row;
  const result={source,prefix,id,name,fields:[year_start,year_end]};
  // Only a single complete parenthesized YYYY–YYYY qualifies.
  const pairs=[...name.matchAll(/[（(]\s*([0-9]{4})\s*[-–—]\s*([0-9]{4})\s*[)）]/g)];
  if(pairs.length!==1) {
    const count=(name.match(/[0-9]{4}/g)??[]).length;
    return {...result,status:count>=2?'review':'uncovered'};
  }
  const title=pairs[0].slice(1).map(Number);
  const start=title[0]!==year_start,end=title[1]!==year_end;
  return {...result,title,start,end,status:start||end?'different':'same'};
}
const report=rows.map(inspect);
const differences=report.filter(r=>r.status==='different');

test('Q03-S07.01 count sources once per name, including titles not compared',()=>{
  assert.equal(rows.length,572);
  assert.equal(new Set(report.map(r=>r.source)).size,572);
  const counts=prefixes.map(p=>['same','different','review','uncovered'].map(status=>
    report.filter(r=>r.prefix===p && r.status===status).length));
  assert.deepEqual(counts,[[79,6,22,80],[79,6,22,80],[92,6,10,79],[5,3,0,3]]);
  const ru=rows.filter(r=>r.prefix==='RU_');
  assert.equal(ru.length,11);
  assert.ok(ru.every(({row})=>row.name===row.name_en));
  assert.deepEqual(rows,original);
});

test('Q03-S07.01 preserve both pairs of years and all 21 differing source rows',()=>{
  // Each row: title start/end, field start/end, number of available language arrays.
  const expected={
    kenesary_1837:[1837,1847,1837,1842,3],
    basmachi_1918:[1918,1926,1918,1921,4],
    trade_transcaspian_samarkand:[1885,1888,1885,1885,3],
    darcys_oil_1901:[1901,1914,1908,1914,4],
    berlin_baghdad_railway:[1903,1914,1907,1914,4],
    culture_masterly_inactivity:[1849,1876,1849,1856,3]
  };
  assert.equal(differences.length,21);
  assert.equal(differences.filter(r=>r.start).length,8);
  assert.equal(differences.filter(r=>r.end).length,13);
  // A looser scan also captures a partial journey and a decade in three languages.
  assert.equal(rows.filter(({row:r})=>
    [...r.name.matchAll(/(?<!\d)(\d{4})\s*[-–—]\s*(\d{4})(?!\d)/g)].length===1).length,305);
  const loose=rows.filter(({row:r})=>{
    const spans=[...r.name.matchAll(/(?<!\d)(\d{4})\s*[-–—]\s*(\d{4})(?!\d)/g)];
    return spans.length===1 && (+spans[0][1]!==r.year_start || +spans[0][2]!==r.year_end);
  });
  assert.equal(loose.length,27);
  const compared=new Set(differences.map(d=>d.source));
  assert.deepEqual(loose.filter(x=>!compared.has(x.source)).map(x=>x.row.id).sort(),
    [...Array(3).fill('forsyth_mission'),...Array(3).fill('ottoman_caliphal_response')]);
  for(const [id,[a,b,c,d,n]] of Object.entries(expected)) {
    const matched=differences.filter(r=>r.id===id);
    assert.deepEqual(matched.map(r=>r.prefix),prefixes.slice(0,n));
    for(const r of matched) {
      assert.deepEqual(r.title,[a,b]);
      assert.deepEqual(r.fields,[c,d]);
    }
  }
});

test('Q03-S07.01 repeated journeys and decades need interpretation, not correction',()=>{
  for(const id of ['forsyth_mission','ottoman_caliphal_response']) {
    const samples=report.filter(r=>r.id===id);
    assert.equal(samples.length,3);
    for(const sample of samples) {
      assert.equal(sample.status,'review');
      assert.ok(!('title' in sample));
    }
  }
  assert.match(report.find(r=>r.id==='forsyth_mission').name,/1870 & 1873–1874/);
  assert.match(report.find(r=>r.id==='ottoman_caliphal_response').name,/1868–1880s/);
});

test('Q03-S07.01 title text and structured-year membership are independent',()=>{
  const match=({row},year)=>({
    text:row.name.includes(String(year)),
    inRange:row.year_start<=year && year<=row.year_end
  });
  for(const [id,fieldEnd,titleEnd] of [['basmachi_1918',1921,1926],['kenesary_1837',1842,1847]]) {
    for(const row of rows.filter(r=>r.row.id===id)) {
      assert.deepEqual(match(row,fieldEnd),{text:false,inRange:true});
      assert.deepEqual(match(row,titleEnd),{text:true,inRange:false});
    }
  }
  const other=rows.find(r=>r.row.id==='kenesary_khan_1842');
  assert.deepEqual(match(other,1847),{text:true,inRange:true});
  assert.deepEqual(rows,original);
});
