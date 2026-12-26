import { afterEach, expect, it, vi } from 'vitest';
import type { Map as TerrainMap } from 'maplibre-gl';
import { focusPoint, focusView, moveCamera, pivotOptions } from '../src/components/camera';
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
