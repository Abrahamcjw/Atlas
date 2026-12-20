// Diagnostic only. Exercise the original Demo actions in a disposable Node process.
import {readFileSync} from 'node:fs';
import {normalizeBaseline,evaluateQuery} from '../../great-game-demo/src/domain/queryEngine.ts';
import {useResearchStore} from '../../great-game-demo/src/state/researchStore.ts';
const sample=JSON.parse(readFileSync(new URL('../../great-game-demo/public/data/baseline-zh.json',import.meta.url)));
const rows=normalizeBaseline(sample);
const p1=sample.periods.find(p=>p.id==='P1');
const actions=useResearchStore.getState();
const period=()=>actions.selectPeriod(p1);
const year=()=>actions.setYearRange(1800,1800);
function compare(name,steps,expected) {
  actions.resetQuery();
  for (const step of steps) step();
  const {query,layers}=useResearchStore.getState();
  const result=evaluateQuery(rows,query,layers).queriedItems;
  const routes=result.filter(r=>r.kind==='route');
  console.log(name,{expected,actual:routes.length,firstYear:query.yearMin,lastYear:query.yearMax,
    includesKhiva:routes.some(r=>r.rawId==='bekovich'),matchesCount:expected===routes.length});
}
compare('P1 then 1800',[period,year],0);
compare('1800 then P1',[year,period],0);
compare('1717 then clear periods',[period,()=>actions.setYearRange(1717,1717),()=>actions.selectPeriod(null)],2);
