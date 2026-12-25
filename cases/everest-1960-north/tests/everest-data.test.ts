import { describe, expect, it } from 'vitest';
import {
  CORRIDOR_DEM,
  EVEREST_1960_NODES,
  HISTORICAL_MAP_CONFIG,
  TIMELINE_ENTRIES,
} from '../src/data/everest1960';

describe('Case-01 · 1960 珠峰北坡首登数据与空间确定度核验', () => {
  it('高密度真实 DEM 走廊包含 100+ 顶点且高程从 5000m 爬升至 8700m+', () => {
    expect(CORRIDOR_DEM.pointCount).toBeGreaterThanOrEqual(100);
    expect(CORRIDOR_DEM.points).toHaveLength(CORRIDOR_DEM.pointCount);
    expect(CORRIDOR_DEM.minDemElevM).toBeGreaterThan(4900);
    expect(CORRIDOR_DEM.maxDemElevM).toBeGreaterThan(8700);
  });

  it('严格区分四级空间确定度，且无精确坐标节点保持 geometry/coordinates 为 null', () => {
    const tiers = new Set(EVEREST_1960_NODES.map((n) => n.spatialCertainty));
    expect(tiers).toEqual(
      new Set(['exact_landmark', 'camp_zone', 'geological_band', 'approx_unlocated']),
    );

    const liuNiche = EVEREST_1960_NODES.find((n) => n.id === 'liu_niche_8700');
    expect(liuNiche?.coordinates).toBeNull();
    expect(liuNiche?.corridorElevRange).toBeDefined();

    const yellowBand = EVEREST_1960_NODES.find((n) => n.id === 'yellow_band');
    expect(yellowBand?.zonePolygon?.length).toBeGreaterThanOrEqual(4);
  });

  it('保留 1960 历史高程口径（8882m/8500m/7007m）、显式缺项（5.20/5.29）与多源异说', () => {
    const summit = EVEREST_1960_NODES.find((n) => n.id === 'summit_everest');
    expect(summit?.histElevationNumM).toBe(8882);
    expect(summit?.variants.length).toBeGreaterThan(0);

    const c8 = EVEREST_1960_NODES.find((n) => n.id === 'c8_8500');
    expect(c8?.histElevationNumM).toBe(8500);

    const missingDates = TIMELINE_ENTRIES.filter((e) => e.timeCertainty === 'unknown').map(
      (e) => e.timeLabel,
    );
    expect(missingDates).toEqual(['1960-05-20', '1960-05-29']);
    expect(HISTORICAL_MAP_CONFIG.boundsCorners).toHaveLength(4);
  });
});
