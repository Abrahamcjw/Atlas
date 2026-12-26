import { afterEach, expect, it, vi } from 'vitest';
import { LngLat, type Map as TerrainMap } from 'maplibre-gl';
import {
  focusPoint, focusTarget, focusView, moveCamera, pivotOptions, suggestedBearing,
  syncTerrainHeight, terrainUpdate, visiblePadding,
} from '../src/components/camera';
import { BASE_BOUNDS } from '../src/components/offlineLayers';
import { EVEREST_1960_NODES } from '../src/data/everest1960';

afterEach(() => { vi.unstubAllGlobals(); });

it('常规阅读仅对焦峰顶，旧图对照也不飞向未定位点或越界坐标', () => {
  const targets = EVEREST_1960_NODES.filter(n => focusPoint(n, false, BASE_BOUNDS));
  expect(targets.map(n => n.id)).toEqual(['summit_everest']);
  const old = EVEREST_1960_NODES.find(n => n.id === 'c3_6400')!;
  expect(focusPoint(old, true, BASE_BOUNDS)).toEqual(old.coordinates);
  expect(focusPoint(undefined, true, BASE_BOUNDS)).toBeNull();
  expect(focusPoint({ ...old, coordinates: null }, true, BASE_BOUNDS)).toBeNull();
  expect(focusPoint({ ...old, spatialCertainty: 'approx_unlocated' }, true, BASE_BOUNDS)).toBeNull();
  expect(focusPoint({ ...old, coordinates: [NaN, 28] }, true, BASE_BOUNDS)).toBeNull();
  expect(focusPoint({ ...old, coordinates: [28, 86] }, true, BASE_BOUNDS)).toBeNull();
});

it('触控、鼠标、滚轮共用可视中心，选点保留俯仰、方向和近景缩放', () => {
  expect(pivotOptions).toMatchObject({
    bearingSnap: 0, aroundCenter: true,
    scrollZoom: { around: 'center' }, touchZoomRotate: { around: 'center' },
  });
  const view = focusView([86.925, 27.9881], 15);
  expect(view.zoom).toBe(15);
  expect(view.bearing).toBeUndefined();
  expect(view.pitch).toBeUndefined();
});

it('旧点只在单独浏览地点索引时允许越出筛选，影像层和未定位事件均不能借此飞行', () => {
  const index = { showRoutes: true, compareLegacy: true, placeIndex: true };
  const old = EVEREST_1960_NODES.find(n => n.id === 'c3_6400')!;
  expect(focusTarget([], old.id, index)).toMatchObject({ center: old.coordinates, external: true });
  expect(focusTarget([old], old.id, index)?.external).toBe(false);
  expect(focusTarget([], old.id, { ...index, placeIndex: false })).toBeNull();
  expect(focusTarget([], old.id, { ...index, compareLegacy: false })).toBeNull();
  expect(focusTarget([old], old.id, { ...index, showRoutes: false })).toBeNull();
  for (const id of ['wind_gap_7500', 'liu_niche_8700', 'unknown', null])
    expect(focusTarget([], id, index)).toBeNull();
});

it('按容器和实际面板边界留出可视中心，兼容侧栏、底部面板、图层抽屉和极小视口', () => {
  const rect = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });
  const desktop = visiblePadding(rect(24, 40, 1304, 740), {
    header: rect(38, 54, 345, 92), panel: rect(38, 102, 414, 696),
    drawer: rect(970, 100, 1290, 590), note: rect(520, 700, 800, 730),
  });
  expect(desktop).toEqual({ left: 406, right: 346, top: 64, bottom: 48 });
  const phone = visiblePadding(rect(0, 0, 390, 640), {
    header: rect(6, 8, 332, 46), panel: rect(6, 320, 384, 634),
  });
  expect(phone).toMatchObject({ top: 58, bottom: 332 });
  expect((640 + phone.top - phone.bottom) / 2).toBeLessThan(320 - 24);
  const note = visiblePadding(rect(0, 0, 390, 640), {
    header: rect(6, 8, 332, 46), panel: rect(6, 314, 384, 634), note: rect(6, 278, 270, 308),
  });
  expect(note.bottom).toBe(370);
  const tiny = visiblePadding(rect(0, 0, 120, 80), { panel: rect(0, 5, 110, 76) });
  expect(tiny.top + tiny.bottom).toBeLessThan(80);
  expect(tiny.left + tiny.right).toBeLessThan(120);
});

it('移动时查询新中心，瓦片迟到仅修正当前中心的高度，忽略空值、噪声和未结束的手势', () => {
  const getCenter = () => new LngLat(86.925, 27.9881);
  const map = {
    getCenter, getTerrain: () => ({}), isMoving: vi.fn(() => false),
    getCenterElevation: () => 7900,
    queryTerrainElevation: vi.fn(() => 8732), setCenterElevation: vi.fn(),
  } as unknown as TerrainMap;
  const next = new LngLat(86.9325, 28.0345);
  expect(terrainUpdate(map, next)).toEqual({ elevation: 8732 });
  expect(map.queryTerrainElevation).toHaveBeenCalledWith(next);
  syncTerrainHeight(map);
  expect(map.queryTerrainElevation).toHaveBeenLastCalledWith(getCenter());
  expect(map.setCenterElevation).toHaveBeenCalledWith(8732);
  for (const h of [null, 0, NaN, -1, Infinity, 7900.5]) {
    vi.mocked(map.queryTerrainElevation).mockReturnValueOnce(h);
    syncTerrainHeight(map);
  }
  vi.mocked(map.isMoving).mockReturnValue(true);
  syncTerrainHeight(map);
  expect(map.setCenterElevation).toHaveBeenCalledTimes(1);
});

it('只对仍在中心且确被山体遮挡的点计算备用角度，计算期间不动原相机', () => {
  const point: [number, number] = [86.925, 27.9881];
  const center = new LngLat(...point);
  let candidate = 0;
  const view = {
    setBearing: (angle: number) => { candidate = angle; },
    getCameraAltitude: () => 9400,
    getCameraLngLat: () => new LngLat(center.lng + (candidate === -10 ? -.01 : .01), center.lat),
  };
  const map = {
    isMoving: () => false, getPitch: () => 55, getBearing: () => 0,
    getTerrain: () => ({}), getCenter: () => center,
    terrain: { getElevationForLngLatZoom: vi.fn((p: LngLat) => p.lng > center.lng ? 9250 : 8200) },
    transform: { clone: () => view, setBearing: vi.fn() },
  } as unknown as TerrainMap;
  expect(suggestedBearing(map, point)).toBe(-10);
  expect(map.transform.setBearing).not.toHaveBeenCalled();
  expect(suggestedBearing(map, [86.91, 27.99])).toBeNull();
  vi.mocked(map.terrain.getElevationForLngLatZoom).mockReturnValue(8200);
  expect(suggestedBearing(map, point)).toBeNull();
  vi.mocked(map.terrain.getElevationForLngLatZoom).mockReturnValue(0);
  expect(suggestedBearing(map, point)).toBeNull();
});

function camera() {
  const host = new EventTarget();
  const events = new EventTarget();
  const map = {
    getContainer: () => host,
    on: events.addEventListener.bind(events),
    off: events.removeEventListener.bind(events),
    easeTo: vi.fn(),
    stop: vi.fn(() => events.dispatchEvent(new Event('moveend'))),
  };
  return { host, events, map: map as unknown as TerrainMap };
}

it.each(['pointerdown','touchstart','wheel','keydown'])('%s 立即打断过渡，不阻止原生手势', type => {
  const { map, host } = camera();
  const cancel = moveCamera(map, focusView([86.925, 27.9881], 11));
  const event = new Event(type, { cancelable: true });
  host.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(false);
  expect(map.stop).toHaveBeenCalledTimes(2);
  cancel();
  host.dispatchEvent(event);
  expect(map.stop).toHaveBeenCalledTimes(2);
});

it('快速切换后旧回调不停止新动画，完成后无延迟旋转', () => {
  const { map, events, host } = camera();
  const old = moveCamera(map, { zoom: 11 });
  moveCamera(map, { zoom: 14 });
  old();
  events.dispatchEvent(new Event('moveend'));
  events.dispatchEvent(new Event('idle'));
  host.dispatchEvent(new Event('wheel'));
  expect(map.stop).toHaveBeenCalledTimes(2);
  expect(map.easeTo).toHaveBeenCalledTimes(2);
});

it('系统要求减少动态效果时过渡时长为零', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  const { map } = camera();
  moveCamera(map, { duration: 500, pitch: 36 });
  expect(map.easeTo).toHaveBeenCalledWith({ duration: 0, pitch: 36, essential: false });
});
