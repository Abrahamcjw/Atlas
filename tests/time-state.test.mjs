// Q06-S13: executable reference for dated rows, not a browser or Demo test.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const html = readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
const data = extractBaseline(html);
const routes = ['ROUTES','TRADE_ROUTES','CULTURE_ROUTES'].flatMap(k=>data[k].value);
const events = data.GLOBAL_EVENTS.value;
const legend = [...html.matchAll(/class="legend-clickable" data-ys="(\d+)" data-ye="(\d+)" onclick="zoomToFlash\('([^']+)'/g)]
  .map(([,a,b,id])=>({id,start:Number(a),end:Number(b)}));
const defaults = {manual:[1797,1921], selected:[], visible:true};
const ids = rows=>rows.map(r=>r.id).sort();

function project({manual,selected,visible}) {
  const [a,b] = manual ?? [-Infinity,Infinity];
  const periods = data.PERIODS.value.filter(p=>selected.includes(p.id));
  const spans = selected.length
    ? periods.map(p=>[Math.max(a,p.start),Math.min(b,p.end)]).filter(([x,y])=>x<=y)
    : [[a,b]];
  const hit = (start,end)=>spans.some(([x,y])=>start<=y && end>=x);
  const rows = routes.filter(r=>hit(r.year_start,r.year_end));
  const matched = new Set(ids(rows));
  return {
    routes:ids(rows),
    legend:ids(legend.filter(l=>matched.has(l.id))),
    started:ids(rows.filter(r=>hit(r.year_start,r.year_start))),
    lines:visible ? ids(rows.filter(r=>r.coords.length>1)) : [],
    // Group by year only for presentation. One source event may have many locations.
    byYear:Object.groupBy(events.filter(e=>hit(e.y,e.y)),e=>e.y),
  };
}

function apply(...changes) {
  let state=defaults;
  for (const change of changes) state={...state,...change};
  return project(state);
}

test('Q06-S13: each clickable legend row corresponds to its dated route',()=>{
  assert.equal(legend.length,187);
  assert.deepEqual(ids(legend),ids(routes));
  for(const l of legend) {
    const r=routes.find(r=>r.id===l.id);
    assert.deepEqual([l.start,l.end],[r.year_start,r.year_end]);
  }
  assert.equal(events.length,309);
});

test('Q06-S13: either order and independent clearing, including empty intersections',()=>{
  const ranges=[[1800,1800],[1828,1828],[1830,1880],[1820,1890],[1717,1717]];
  for(const manual of ranges) for(const selected of [['P1'],['P0','P1'],['P0','P4']]) {
    const result=apply({manual},{selected});
    assert.deepEqual(result,apply({selected},{manual}));
    assert.deepEqual(apply({manual},{selected},{selected:[]}),apply({manual}));
    assert.deepEqual(apply({selected},{manual},{manual:null}),project({...defaults,manual:null,selected}));
    // Independent oracle uses actual legend intervals and individual event years.
    const years=Array.from({length:manual[1]-manual[0]+1},(_,i)=>manual[0]+i)
      .filter(y=>data.PERIODS.value.some(p=>selected.includes(p.id)&&p.start<=y&&y<=p.end));
    assert.deepEqual(result.legend,ids(legend.filter(l=>years.some(y=>l.start<=y&&y<=l.end))));
    assert.deepEqual(result.routes,result.legend);
    assert.deepEqual(result.byYear,Object.groupBy(events.filter(e=>years.includes(e.y)),e=>e.y));
  }
  const empty=apply({manual:[1800,1800]},{selected:['P1']});
  assert.equal(empty.routes.length,0);
  assert.equal(Object.keys(empty.byYear).length,0);
  assert.equal(apply({manual:[1800,1800],selected:['P1']},{manual:null}).routes.length,56);
  assert.equal(apply({manual:[1800,1800],selected:['P1']},{selected:[]}).routes.length,10);
});

test('Q06-S13: shared endpoints, disjoint periods, multi-location event and visibility',()=>{
  const endpoint=apply({manual:[1828,1828],selected:['P0','P1']});
  assert.equal(endpoint.routes.length,16);
  assert.equal(endpoint.byYear[1828].length,4);
  const split=apply({manual:[1820,1890],selected:['P0','P4']});
  assert.equal(split.legend.length,42);
  assert.equal(Object.values(split.byYear).flat().length,41);
  assert.equal(split.byYear[1820].length,2);
  assert.equal(split.byYear[1820].find(e=>e.r==='欧洲').locs.length,3);
  const early=apply({manual:[1717,1717]});
  assert.deepEqual(early.routes,['bekovich','trade_bukhara_herat_persia']);
  assert.deepEqual(early.started,['bekovich']);
  assert.equal(early.lines.length,2);
  assert.deepEqual(apply({manual:[1717,1717]},{visible:false}),{...early,lines:[]});
  assert.deepEqual(apply({manual:[1717,1717]},defaults),apply());
  assert.equal(apply().routes.length,186);
  assert.equal(apply({manual:null}).routes.length,187);
});
