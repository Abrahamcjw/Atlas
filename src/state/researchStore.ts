import { createStore } from 'zustand/vanilla';
import type { ProjectConfig, ResearchQuery } from '../../shared/types.js';

export interface ResearchStoreState {
  readonly projectConfig: ProjectConfig;
  readonly query: ResearchQuery;
  setManualYearRange: (range: readonly [number, number] | null) => void;
  togglePeriod: (periodId: string) => void;
  setSearchText: (text: string) => void;
  setVisibleLayers: (layers: readonly string[] | null) => void;
  resetToProjectDefault: () => void;
}

export function createDefaultQuery(projectConfig: ProjectConfig): ResearchQuery {
  return {
    manualYearRange: projectConfig.defaultYearRange,
    selectedPeriodIds: [],
    includeUnknownTime: true,
    kinds: null,
    searchText: '',
    includeReferencesInSearch: true,
    visibleLayers: null,
  };
}

/**
 * Session-scoped Zustand store factory (ADR-0009 / ADR-0010).
 * Accepts ProjectConfig so no single scholar project is hardcoded into state logic.
 */
export function createResearchStore(projectConfig: ProjectConfig) {
  return createStore<ResearchStoreState>((set) => ({
    projectConfig,
    query: createDefaultQuery(projectConfig),
    setManualYearRange: (range) =>
      set((state) => ({ query: { ...state.query, manualYearRange: range } })),
    togglePeriod: (periodId) =>
      set((state) => {
        const exists = state.query.selectedPeriodIds.includes(periodId);
        const next = exists
          ? state.query.selectedPeriodIds.filter((id) => id !== periodId)
          : [...state.query.selectedPeriodIds, periodId];
        return { query: { ...state.query, selectedPeriodIds: next } };
      }),
    setSearchText: (text) =>
      set((state) => ({ query: { ...state.query, searchText: text } })),
    setVisibleLayers: (layers) =>
      set((state) => ({ query: { ...state.query, visibleLayers: layers } })),
    resetToProjectDefault: () =>
      set((state) => ({ query: createDefaultQuery(state.projectConfig) })),
  }));
}
