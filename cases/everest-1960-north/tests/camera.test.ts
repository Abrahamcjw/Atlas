import { describe, expect, it } from 'vitest';
import { clearBearing } from '../src/data/camera';

describe('C01.Q06 · 仅在地形遮挡时转动', () => {
  it('无遮挡或高程不足时保持当前方位，包括从南向北观察时', () => {
    expect(clearBearing(0, () => 'clear')).toBeNull();
    expect(clearBearing(350, () => 'unknown')).toBeNull();
  });
  it('向两侧查找较近的可见方向，无可见候选时保持原位', () => {
    expect(clearBearing(5, angle => angle === -15 || angle === 45 ? 'clear' : 'blocked')).toBe(-15);
    expect(clearBearing(175, angle => angle === 185 ? 'clear' : 'blocked')).toBe(185);
    expect(clearBearing(10, () => 'blocked')).toBeNull();
  });
});
