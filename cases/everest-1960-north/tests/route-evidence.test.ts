import { it, expect } from 'vitest';
import { EVEREST_1960_NODES } from '../src/data/everest1960';
import { INITIAL_TIMELINE_BEATS as rows, EVEREST_PEOPLE } from '../src/data/everestEntities';
import { observations, observationsFor, works } from '../src/routeEvidence';
import { readingScene } from '../src/components/mapScene';

const ids = (id: string) => observationsFor(rows.find(r => r.id === id)!, null).map(r => r.id);
it('每条核查记录有来源和定位依据，原始位置均未推定为坐标', () => {
  expect(new Set(observations.map(r => r.id)).size).toEqual(observations.length);
  for (const r of observations) {
    expect(r.geometry).toBeNull();
    expect(r.refs.length).toBeGreaterThan(0);
    for (const key of r.refs) {
      expect(works[key].locator).toBeTruthy();
      expect(new URL(works[key].url).protocol).toBe('https:');
    }
    for (const event of r.eventIds) expect(rows.some(b => b.id === event)).toBe(true);
    for (const place of r.places) expect(EVEREST_1960_NODES.some(n => n.id === place)).toBe(true);
  }
  expect(new Set(['guo','pr','press'].map(k => works[k].work)).size).toBe(1);
});
it('八号营两次设营分列。岩坡地形和旧址不从地点编号传给雪坡', () => {
  expect(ids('acc_3')).toContain('rock');
  expect(ids('acc_3')).not.toContain('snow');
  expect(ids('day_0523')).toContain('snow');
  expect(ids('day_0523')).not.toContain('rock');
  expect(observationsFor(null,'c8_8500').map(r => r.id)).toEqual(expect.arrayContaining(['rock','snow']));
  expect(observations.find(r => r.id==='rock')?.places).toEqual(['first_step','yellow_band','c8_8500']);
});
it('分批返程、缺日、改日和改址不串用证据', () => {
  expect(ids('day_0526_28')).toEqual(['gonpo','pair']);
  for (const id of ['day_0520','day_0529']) expect(ids(id)).toEqual([]);
  const f = rows.find(b => b.id === 'day_0523')!;
  for (const patch of [{date:'1960-05-03'},{nodeId:'c1_5400'},{routeNodeIds:[]},{id:'new'}])
    expect(observationsFor({...f,...patch},null)).toEqual([]);
});
it('只改截止日或时刻也须脱离原路线考证，补全原年份不影响对照', () => {
  const march = rows.find(r => r.id === 'acc_3')!;
  const top = rows.find(r => r.id === 'hr_06')!;
  expect(observationsFor({...march, timeLabel:'1960-04-25 → 04-26'},null)).toEqual([]);
  expect(observationsFor({...top, timeLabel:'1960-05-25 06:00'},null)).toEqual([]);
  expect(observationsFor({...top, timeLabel:'1960-' + top.timeLabel},null)).toEqual(observationsFor(top,null));
});
it('阅读模式不使用旧路线、矩形框和未经定位的点，人物与时间筛选同样适用', () => {
  for (const b of rows) for (const person of [null, ...EVEREST_PEOPLE]) {
    const s = readingScene([b], [0,100],person);
    expect(s.lines.features).toHaveLength(0);
    expect(s.zones.features).toHaveLength(0);
    expect(s.nodes.every(n=>n.id==='summit_everest')).toBe(true);
    expect(s.extentPoints).toHaveLength(s.nodes.length);
  }
  expect(readingScene(rows,[0,100],null).nodes).toHaveLength(1);
  expect(readingScene(rows,[0,100],EVEREST_PEOPLE.find(p=>p.id==='liu_lianman')!).nodes).toHaveLength(0);
});
it('旧版须主动打开，所有线段为未核定的示意，开关可逆', () => {
  const records = rows.filter(b => b.id==='day_0518');
  const s = readingScene(records,[0,100],null,true);
  expect(s.lines.features).toHaveLength(1);
  expect(s.lines.features[0].properties).toMatchObject({approximate:true,origin:'legacy'});
  expect(s.zones.features).toEqual([]);
  expect(readingScene(records,[0,100],null).extentPoints).toEqual([]);
});
