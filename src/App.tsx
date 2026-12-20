import { useStore } from 'zustand';
import type { ProjectConfig } from '../shared/types.js';
import { createResearchStore } from './state/researchStore.js';

const shellProjectConfig: ProjectConfig = {
  projectId: 'great-game',
  defaultYearRange: [1797, 1921],
  periods: [
    { id: 'P0', start: 1797, end: 1828 },
    { id: 'P1', start: 1828, end: 1842 },
    { id: 'P2', start: 1842, end: 1856 },
    { id: 'P3', start: 1856, end: 1885 },
    { id: 'P4', start: 1885, end: 1907 },
    { id: 'P5', start: 1907, end: 1921 },
  ],
};

const sessionStore = createResearchStore(shellProjectConfig);

export function App() {
  const projectId = useStore(sessionStore, (s) => s.projectConfig.projectId);
  const manualYearRange = useStore(sessionStore, (s) => s.query.manualYearRange);
  const selectedPeriodIds = useStore(sessionStore, (s) => s.query.selectedPeriodIds);

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '1.5rem', maxWidth: '48rem' }}>
      <h1>多学者历史时空研究平台（阶段 04 工程骨架）</h1>
      <p>
        当前项目配置：<code>{projectId}</code> · 默认年份范围：
        <code>{manualYearRange ? `${manualYearRange[0]}–${manualYearRange[1]}` : '不限'}</code> ·
        已选分期：<code>{selectedPeriodIds.length > 0 ? selectedPeriodIds.join(', ') : '无'}</code>
      </p>
      <p>
        本页面仅验证 React + Vite + TypeScript + Zustand 与 <code>shared/</code> 公共历史领域层的单向依赖与构建链路。
        地图引擎与 Q08.01 时间轴交互待后续专项确认后接入。
      </p>
    </main>
  );
}
