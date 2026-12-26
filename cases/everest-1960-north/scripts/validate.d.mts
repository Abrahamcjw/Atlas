import type { TimelineBeat } from '../src/data/everestEntities';

export const nodeIds: readonly string[];
export const personIds: readonly string[];
export function validTimeLabel(date: string, label: string): boolean;
export function validDraft(rows: unknown): rows is readonly TimelineBeat[];
