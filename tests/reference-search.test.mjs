// Q04-S01.02. Local reference-only search. Simulated grants, no real account or publication.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const data=extractBaseline(readFileSync(new URL('../site/index.html',import.meta.url),'utf8'));
const rows=['ROUTES','TRADE_ROUTES','CULTURE_ROUTES'].flatMap(table=>
  data[table].value.map(row=>({project:'study',version:'v1',row})));
assert.equal(new Set(rows.map(x=>x.row.id)).size,187); // Route-only keys for this snapshot.
const permissions=()=>({
  project:'study',version:'v1',readProject:true,readVersion:true,
  routes:new Set(rows.map(x=>x.row.id)),
  references:new Set(rows.flatMap(({row})=>row.references.map((_,i)=>row.id+'/'+i))),
  urls:new Set()
});

// The simulated grants are scoped to exact text and URL slots in this fixed snapshot.
// Probe literal HTTP(S) in this corpus only. This is not a general publication filter.
const reviewed=new Map(rows.flatMap(({row})=>row.references.map((text,i)=>
  [row.id+'/'+i,{text,url:row.ref_urls?.[i]}])));
function readableCitation(text,url,key,g){
  const known=reviewed.get(key);
  if(!known || known.text!==text || !g.references.has(key))return false;
  const embedded=text.match(/https?:\/\/[^\s]+/gi)??[];
  if(!embedded.length)return true;
  return embedded.length===1 && embedded[0]===url && known.url===url && g.urls.has(key);
}

// Return only public projections. Global changes the time scope, never the grants.
function search(pool,grants,q,year,global=false) {
  const results=[];
  let outside=0;
  const needle=q.trim().toLowerCase();
  if(!needle || !grants.readProject || !grants.readVersion)return {results,outside};
  for(const {project,version,row} of pool){
    if(project!==grants.project || version!==grants.version || !grants.routes.has(row.id))continue;
    const citations=[];
    for(let i=0;i<row.references.length;i++){
      const key=row.id+'/'+i;
      const text=row.references[i];
      if(!readableCitation(text,row.ref_urls?.[i],key,grants))continue;
      if(!text.toLowerCase().includes(needle))continue;
      const citation={text};
      if(grants.urls.has(key) && row.ref_urls?.[i] && reviewed.get(key).url===row.ref_urls[i]){
        citation.url=row.ref_urls[i];
      }
      citations.push(citation);
    }
    if(!citations.length)continue;
    const inRange=row.year_start<=year && year<=row.year_end;
    if(!inRange)outside++;
    if(inRange || global)results.push({id:row.id,inRange,citations});
  }
  return {results,outside};
}

test('Q04-S01.02 a revoked route or reference leaves no searchable result or count',()=>{
  const id='basmachi_1918';
  const item=rows.find(x=>x.row.id===id);
  assert.match(item.row.references[0],/Sonyel/);
  const permitted=permissions();
  const query=(grants,pool=rows)=>[1921,1926].flatMap(year=>[false,true].map(global=>
    search(pool,grants,'Sonyel',year,global)));
  const before=query(permitted);
  assert.deepEqual(search(rows,permitted,'  sOnYeL  ',1921),before[0]);
  assert.deepEqual(search(rows,permitted,'  ',1921,true),{results:[],outside:0});
  assert.deepEqual(before.map(x=>[x.results.length,x.outside]),[[1,0],[1,0],[0,1],[1,1]]);
  assert.equal(before[3].results[0].inRange,false);
  const removed=query(permitted,rows.filter(x=>x!==item));
  assert.ok(removed.every(x=>!x.results.length && !x.outside));
  for(const deny of [p=>p.readProject=false,p=>p.readVersion=false,
    p=>p.routes.delete(id),p=>p.references.delete(id+'/0')]){
    const g=permissions();
    deny(g);
    const foreign=[...rows,{...item,project:'other'},{...item,version:'v2'}];
    assert.deepEqual(query(g,foreign),removed);
    assert.deepEqual(query(permitted,foreign),before);
  }
});

test('Q04-S01.02 permitted text does not grant its URL or expose hidden siblings',()=>{
  const item=rows.find(x=>x.row.id==='basmachi_1918');
  const key=item.row.id+'/2';
  const url=item.row.ref_urls[2];
  assert.ok(url);
  const g=permissions();
  const find=()=>search(rows,g,'Nourzhanov, Kirill',1921,true).results.find(r=>r.id===item.row.id);
  assert.deepEqual(find().citations,[{text:item.row.references[2]}]);
  g.urls.add(key);
  assert.deepEqual(find().citations,[{text:item.row.references[2],url}]);
  const changed=structuredClone(item);
  changed.row.ref_urls[2]=rows.find(x=>x.row.id==='sindh_1843').row.ref_urls[0];
  assert.deepEqual(search([changed],g,'Nourzhanov, Kirill',1921).results[0].citations,
    [{text:item.row.references[2]}]);
  g.urls.delete(key);
  assert.deepEqual(find().citations,[{text:item.row.references[2]}]);
  g.urls.add(key);
  g.references.delete(key);
  assert.equal(find(),undefined);
  assert.equal(search(rows,g,'Sonyel',1921).results[0].citations.length,1);
});

test('Q04-S01.02 count routes once and distinguish substring search from exact-text reuse',()=>{
  const g=permissions();
  const hedin=()=>search(rows,g,'斯文·赫定《',1895,true);
  assert.deepEqual(hedin().results.map(r=>[r.id,r.inRange,r.citations.length]),[
    ['hedin_central_asia_1890',true,2],['culture_hedin_scientific',false,2]]);
  assert.equal(hedin().outside,1);
  g.references.delete('culture_hedin_scientific/1');
  assert.equal(hedin().outside,1);
  assert.equal(hedin().results[1].citations.length,1);
  g.references.delete('culture_hedin_scientific/2');
  assert.equal(hedin().outside,0);
  assert.equal(hedin().results.length,1);
  const q='蓝琪《中亚史》. 商务印书馆.';
  const lan=search(rows,g,q,1919,true);
  assert.equal(lan.results.length,39);
  assert.equal(lan.outside,38);
  assert.equal(lan.results.flatMap(r=>r.citations).filter(c=>c.text===q).length,38);
  assert.deepEqual(lan.results.filter(r=>r.citations.some(c=>c.text!==q)).map(r=>r.id),
    ['ottoman_caliphal_response']);
});

test('Q04-S01.02 embedded URLs require per-occurrence grants before matching or counting',()=>{
  const g=permissions();
  const doi='CBO9781139198516',album='287_turkestan.html';
  const napier='W.F.P. Napier';
  const linked=['sindh_1843','miani_1843','culture_turkestan_album'];
  const scan=(q,year=1926,global=true,pool=rows)=>search(pool,g,q,year,global);
  const none={results:[],outside:0};
  const clean=rows.filter(x=>!linked.includes(x.row.id));
  const originals=structuredClone(rows);
  for(const q of [doi,album]){
    for(const year of [1843,1871,1926])for(const global of [true,false]){
      assert.deepEqual(scan(q,year,global),none);
    }
  }
  assert.deepEqual(scan(napier),scan(napier,1926,true,clean));
  assert.deepEqual(scan(napier).results.map(r=>r.id),['dubba_1843']);
  for(const id of linked){
    const key=id+'/0', q=id===linked[2]?album:doi;
    const year=q===album?1871:1843;
    const {row}=rows.find(x=>x.row.id===id);
    assert.ok(row.references[0].endsWith(row.ref_urls[0]));
    g.urls.add(key);
    assert.deepEqual(scan(q,year,false),{results:[{id,inRange:true,
      citations:[{text:row.references[0],url:row.ref_urls[0]}]}],outside:0});
    assert.equal(scan(q).outside,1);
    assert.equal(scan(q,1926,false).outside,1);
    assert.equal(scan(napier).outside,q===doi?2:1);
    for(const wrongScope of [{project:'another-study'},{version:'v0'}]){
      const otherScope=[{...rows.find(x=>x.row.id===id),...wrongScope}];
      for(const when of [year,1926])for(const global of [false,true]){
        assert.deepEqual(scan(q,when,global,otherScope),none);
      }
    }
    g.references.delete(key);
    assert.deepEqual(scan(q),none);
    g.references.add(key);
    assert.equal(scan(q).results.length,1);
    g.urls.delete(key);
    assert.deepEqual(scan(q),none);
  }
  assert.deepEqual(rows,originals);
});

test('Q04-S01.02 changed or ambiguous links do not inherit permission or hide other citations',()=>{
  const g=permissions();
  const sample=rows.find(x=>x.row.id==='sindh_1843');
  const {row}=sample;
  const key=row.id+'/0';
  const url=row.ref_urls[0];
  const other=rows.find(x=>x.row.id==='culture_turkestan_album').row.ref_urls[0];
  const find=(x,q)=>search([x],g,q,1843,true);
  g.urls.add(key);
  assert.equal(find(sample,'Napier').results[0].citations.length,2);
  for(const mutate of [
    r=>delete r.ref_urls,
    r=>r.ref_urls[0]=other,
    r=>r.references[0]+=' '+other,
    r=>{r.references[0]=r.references[0].replace(url,other); r.ref_urls[0]=other;}
  ]){
    const copy=structuredClone(sample);
    mutate(copy.row);
    for(const q of ['W.F.P. Napier',url,other]){
      assert.deepEqual(find(copy,q),{results:[],outside:0});
    }
    // Lambrick's book also mentions Napier and remains independently searchable.
    assert.deepEqual(find(copy,'Napier').results[0].citations,[{text:row.references[1]}]);
  }
  g.urls.delete(key);
  assert.ok(row.references.length>1);
  const sibling=row.references[1];
  assert.deepEqual(find(sample,sibling).results[0].citations,[{text:sibling}]);
});
