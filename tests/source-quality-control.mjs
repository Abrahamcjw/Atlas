// Source occurrences in the fixed baseline, not distinct historical errors.
// No export, mutation, Demo dependency, or automatic correction.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

export function sourceFindings() {
  const data = extractBaseline(readFileSync(new URL('../site/index.html', import.meta.url),'utf8'));
  const get = table=>data[table].value;
  const routeTables = ['ROUTES','TRADE_ROUTES','CULTURE_ROUTES'];
  const tables = [...routeTables,'MARKERS','NONCOMBATANT_MARKERS','PERIODIZATION_MARKERS'];
  const routes = routeTables.flatMap(get);
  const byId = new Map(routes.map(r=>[r.id,r]));
  assert.equal(byId.size,187);
  const findings = [];
  const add = (rule,table,index,id,field,before,after)=>
    findings.push({rule,table,index,id,field,before,after});

  for (const lang of ['','TW_','EN_','RU_']) {
    const rows = tables.flatMap(t=>get(lang+t).map(({id},index)=>({table:lang+t,index,id})));
    const local = new Set(routeTables.flatMap(t=>get(lang+t)).map(r=>r.id));
    const identifiers = Map.groupBy(rows,r=>r.id);
    assert.equal(rows.length,lang==='RU_'?30:331);
    for (const {table,index,id} of rows) {
      const all = identifiers.get(id);
      const count = all.filter(r=>r.table===table).length;
      const kinds = new Set(all.map(r=>r.table)).size;
      if (count>1) add('S01',table,index,id,'id','同表 '+count+' 条','按原序位逐条核对，不合并');
      if (kinds>1) add('S02',table,index,id,'id','跨 '+kinds+' 张表','按表和序位区分引用目标');
    }

    const refs = lang+'routeMapRefs';
    const titles = new Set(get(lang+'pipMaps').map(r=>r.title));
    const entries = Object.entries(get(refs));
    assert.equal(entries.length,180);
    entries.forEach(([id,title],index)=>{
      if (!byId.has(id)) add('S03',refs,index,id,'key','简体路线 0 条','核对原图引用的目标路线');
      else if (!local.has(id)) {
        assert.equal(lang,'RU_');
        add('S05',refs,index,id,'key','简体有，俄文无','保留俄文缺项，核对译文覆盖');
      }
      if (!titles.has(title)) add('S04',refs,index,id,'value','同语目录无完全同名项','核对原图目录标题及对应版本');
    });
  }

  for (const table of routeTables) {
    get(table).forEach(({id,coords},index)=>{
      if (coords.length===1) add('S06',table,index,id,'coords','1 个坐标','核对空间含义，不补点连线');
      coords.forEach(([x,y],i)=>{
        if (i>0 && x===coords[i-1][0] && y===coords[i-1][1])
          add('S07',table,index,id,'coords['+i+']','与前一坐标相同','保留两处原序，核对是否重复');
      });
    });
  }

  const matches = [0,0,0,0];
  Object.entries(get('WAYPOINTS')).forEach(([id,points],index)=>{
    const {coords} = byId.get(id);
    points.forEach(({lon,lat,references},i)=>{
      const slots = coords.flatMap(([x,y],j)=>x===lon && y===lat ? [j] : []);
      const group = slots.length===0 ? 0 : slots.length>1 ? 3 : slots[0]===i ? 1 : 2;
      matches[group]++;
      if (group!==1) {
        const before = !slots.length ? '无精确匹配' : slots.length>1 ? '同坐标候选 '+slots.length+' 个' : '唯一匹配折点序号 '+slots[0];
        add('S08','WAYPOINTS',index,id,'['+i+'].lon,lat',before,'按父路线核对折点，不自动绑定');
      }
      if (!references?.some(ref=>typeof ref==='string' && ref.trim()))
        add('S09','WAYPOINTS',index,id,'['+i+'].references','本条有效书目 0 项','核对本条出处，不自动继承路线书目');
    });
  });
  assert.deepEqual(matches,[138,317,29,25]);

  get('boundaryGeoJSON').features.forEach((feature,index)=>{
    assert.deepEqual(Object.keys(feature).sort(),['geometry','properties','type']);
    assert.deepEqual(Object.keys(feature.geometry).sort(),['coordinates','type']);
    assert.ok(Object.keys(feature.properties).every(k=>['name','name_en','desc','color','dash','fill','opacity'].includes(k)));
    add('S10','boundaryGeoJSON',index,'','features['+index+'].properties','无独立有效期','保留未知，核对适用期间与出处');
  });

  for (const table of tables) {
    get(table).forEach(({id,references=[],ref_urls},index)=>{
      if (references.length!==(ref_urls?.length??0))
        add('S11',table,index,id,'references / ref_urls',references.length+' 条书目，'+
          (ref_urls ? ref_urls.length+' 个网址位' : '无网址字段'),'逐位核对，保留缺项与空位');
    });
  }
  const grouped = Map.groupBy(findings,f=>f.rule);
  assert.deepEqual(Object.fromEntries([...grouped].map(([k,v])=>[k,v.length])),
    {S01:27,S02:18,S03:4,S04:28,S05:168,S06:2,S07:1,S08:192,S09:174,S10:22,S11:73});
  assert.equal(new Set(findings.map(f=>JSON.stringify([f.rule,f.table,f.index,f.field]))).size,findings.length);
  return findings;
}

if (import.meta.main) {
  const rows = sourceFindings();
  console.log('Source occurrences:',rows.length,Object.fromEntries(
    [...Map.groupBy(rows,r=>r.rule)].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,v.length])));
}
