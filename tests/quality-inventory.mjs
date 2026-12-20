// Fixed local evidence only. Normal use reads and compares, never updates expectations.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {sourceFindings} from './source-quality-control.mjs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const labels = {
  S01:'同表标识重复',S02:'跨表共用标识',S03:'地图引用在简体基线中无路线',
  S04:'地图标题与本语目录不完全匹配',S05:'俄文缺少简体已有路线',
  S06:'单点路线',S07:'相邻坐标重复',S08:'途经记录与折点需核对',
  S09:'途经记录未单列有效书目',S10:'边界缺少独立有效期',S11:'书目与网址位数不等',
  D01:'重复标识被拦截',D02:'起始日期精度下降',D03:'查询类别改变',
  D04:'未带入的途经记录组',D05:'由外部补入的边界',D06:'路线书目条数增加',
  D07:'网址配文变化',D08:'直接查询遗漏多地点事件的位置'
};
const file = path => new URL('../'+path,import.meta.url);
const html = readFileSync(file('site/index.html'));
const fingerprint = createHash('sha256').update(html).digest('hex');
assert.equal(fingerprint,'db4dbfcc37331cdeb218dbe06cd23c608f4c3738f357e8479f0edc2bcc2b7b39');
const data = extractBaseline(html.toString('utf8'));
const args=process.argv.slice(2);
assert.ok(args.every(arg=>['--demo','--create'].includes(arg)));
const clean = v=>String(v).replaceAll('|','&#124;').replace(/[\r\n]+/g,' ');
function check(rows,demo) {
  const target = file(demo?'data/demo-findings.md':'data/source-findings.md');
  const groups = Object.groupBy(rows,x=>x.rule);
  const codes=Object.keys(labels).filter(k=>k.startsWith(demo?'D':'S'));
  assert.deepEqual(Object.keys(groups).sort(),codes);
  const positions = new Set();
  const out = ['# 大博弈 · '+(demo?'导入预览和查询差异':'原始资料待核明细'),'',
    '[核查说明与处理条件](quality.md) · 原版 b67eb22'+(demo?' · 原型 da6ba24，简体平铺样表。D08 直接读取简体 JSON。':'。'),
    '', '共 '+rows.length+' 条检查记录。不同项目、语种和检查条件分别计算，同一来源可重复出现。不能据此推算史实错误数。',
    '', '表内序号从 0 开始。无前缀为简体，TW、EN、RU 分别为繁体、英语、俄语。字典按键出现顺序，边界按 features 顺序，途经记录另看组内下标。空标识表示原件无该项。','',
    '| 检查项 | 记录数 |','|---|---:|',...codes.map(k=>'| ['+k+'](#'+k.toLowerCase()+') '+labels[k]+' | '+groups[k].length+' |'),''];
  for (const code of codes) {
    out.push('## '+code,'',labels[code],'',
      '| 原表 | 序号 | 原标识或父键 | 字段 | '+(demo?'原值或来源 | 观察到的结果':'原件情况 | 核对方法')+' |',
      '|---|---:|---|---|---|---|');
    for (const {table,index,id,field,before,after} of groups[code]) {
      const value=data[table].value;
      const list=Array.isArray(value)?value:value.features??Object.keys(value);
      assert.ok(Number.isSafeInteger(index) && index>=0 && index<list.length);
      const row=list[index];
      assert.equal(typeof row==='string'?row:row.id??'',id);
      const key=JSON.stringify([code,table,index,field]);
      assert.ok(!positions.has(key),key);
      positions.add(key);
      out.push('| '+[table,index,id,field,before,after].map(clean).join(' | ')+' |');
    }
    out.push('');
  }
  const report = out.join('\n');
  if (args.includes('--create')) {
    try { writeFileSync(target,report,{flag:'wx'}); }
    catch (e) { if (e.code!=='EEXIST') throw e; }
  }
  const existing=readFileSync(target,'utf8').replaceAll('\r\n','\n');
  if (existing!==report) {
    const saved=existing.split('\n'), generated=report.split('\n');
    const i=Array.from({length:Math.max(saved.length,generated.length)},(_,n)=>n).find(n=>saved[n]!==generated[n]);
    throw Error(target.pathname+' line '+(i+1)+' differs. Saved: '+saved[i]+' Actual: '+generated[i]);
  }
  console.log(decodeURIComponent(target.pathname),rows.length,'occurrences reproduced. Unresolved findings remain.');
}
check(sourceFindings(),false);
if (args.includes('--demo')) check((await import('./demo-quality-control.mjs')).demoFindings(),true);
