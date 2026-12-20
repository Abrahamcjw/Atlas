// Reference checks only. No UI, database, or release path.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const html = readFileSync(new URL('../site/index.html', import.meta.url),'utf8');
const data = extractBaseline(html);
const routes = ['ROUTES','TRADE_ROUTES','CULTURE_ROUTES'].flatMap(k => data[k].value);
const periods = data.PERIODS.value;

test('Q02-S07.01 preserve source positions, including conflicting narratives', () => {
  const select = () => ['MARKERS','TW_MARKERS','EN_MARKERS','RU_MARKERS'].map(table =>
    data[table].value.map((row,index) => ({source:table+'#'+index,row}))
      .filter(x => x.row.id === 'st_petersburg_1907_mk'));
  const groups = select();
  assert.deepEqual(groups.map(g=>g.length), [2,2,2,1]);
  const rows = groups.flat();
  const snapshot=structuredClone(rows);
  assert.equal(new Set(rows.map(x=>x.source)).size,7);
  function candidates(input) {
    const result = new Map();
    for (const {source,row} of input) {
      const key = JSON.stringify([row.id,row.lat,row.lon,row.references]);
      if (!result.has(key)) result.set(key,[]);
      result.get(key).push(source);
    }
    return [...result.values()].map(g=>g.sort()).sort((a,b)=>a[0].localeCompare(b[0]));
  }
  const first=candidates(rows);
  assert.deepEqual(first,candidates([...rows].reverse()));
  assert.deepEqual(first.map(g=>g.length).sort(),[3,4]);
  const find=(n,x)=>groups[n].find(r=>r.row.lon===x)?.row;
  assert.equal(find(3,30.33),undefined);
  assert.match(find(0,30.33).events[0],/正式终点/);
  assert.match(find(2,30.33).events[0],/nominal/);
  assert.equal(find(2,30.33).events[0],find(2,30.31).events[0]);
  const changed=structuredClone(rows);
  changed[0].row.references=['Unrelated test reference'];
  assert.ok(candidates(changed).some(g=>g.length===1 && g[0]===rows[0].source));
  assert.deepEqual(rows,snapshot);
});

test('Q15-S02.03 compare interval intersection to year enumeration for every period subset', () => {
  assert.equal(routes.length,187);
  assert.equal(periods.length,6);
  const ids = rows => rows.map(r=>r.id).sort();
  const ranges = [[1800,1800],[1828,1828],[1830,1880],[1820,1890],[1717,1717],[1700,1921],[1797,1921]];
  for (let mask=0;mask<64;mask++) {
    const chosen=periods.filter((p,i)=>mask & (1<<i));
    for (const [a,b] of ranges) {
      const years=Array.from({length:b-a+1},(_,i)=>a+i)
        .filter(y=>!mask || chosen.some(p=>p.start<=y && y<=p.end));
      const enumerated=routes.filter(r=>years.some(y=>r.year_start<=y && y<=r.year_end));
      function intersect(ps) {
        const spans=ps.length ? ps : [{start:a,end:b}];
        return routes.filter(r=>spans.some(p=>Math.max(a,r.year_start,p.start)<=Math.min(b,r.year_end,p.end)));
      }
      const result=intersect(chosen);
      assert.deepEqual(ids(result),ids(enumerated),JSON.stringify({mask,a,b}));
      assert.deepEqual(ids(result),ids(intersect([...chosen].reverse())));
      if(mask===2 && a===1800) assert.equal(result.length,0);
      if(mask===2 && a===1828) {
        assert.equal(result.length,16);
        assert.ok(ids(result).includes('trade_bukhara_herat_persia'));
      }
      if(mask===17 && a===1830) assert.equal(result.length,0);
      if(mask===17 && a===1820) assert.equal(result.length,42);
      if(!mask && a===1717) {
        assert.equal(result.length,2);
        assert.deepEqual(ids(result.filter(r=>r.year_start===1717)),['bekovich']);
      }
    }
  }
});
