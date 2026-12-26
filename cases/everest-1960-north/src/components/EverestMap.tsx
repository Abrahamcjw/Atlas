import { localAsset } from '../localAsset';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { EverestNode } from '../data/everest1960';
import {
  EVEREST_MEDIA,
  type GeoMediaItem,
  type PersonProfile,
  type TimelineBeat,
} from '../data/everestEntities';

import { BASE_BOUNDS, OFFLINE_RASTERS } from './offlineLayers';
import { readingScene, displayPoint } from './mapScene';

import {
  focusTarget, focusView, moveCamera, pivotOptions, suggestedBearing,
  syncTerrainHeight, terrainUpdate, visiblePadding,
} from './camera';

export type LayerFilterMode = 'routes_only' | 'media_only' | 'both';
export type HistoricalOverlayMode = 'off' | 'tps' | 'linear';

// Held by the current App only. The editor unmounts the WebGL map.
export interface MapView {
  center: [number, number];
  zoom: number;
  bearing: number;
  pitch: number;
  selectedNodeId: string | null;
  selectedBeatId: string | null;
}

interface EverestMapProps {
  readonly mapView: RefObject<MapView | null>;
  readonly beats: readonly TimelineBeat[];
  readonly rangePct: readonly [number, number];
  readonly selectedNodeId: string | null;
  readonly selectedBeatId: string | null;
  readonly selectedPerson: PersonProfile | null;
  readonly layerFilterMode: LayerFilterMode;
  readonly historicalMode: HistoricalOverlayMode;
  readonly historicalOpacity: number;
  readonly is3D: boolean;
  readonly compareLegacy: boolean;
  readonly sidebarOpen: boolean;
  readonly focusTicket: number;
  readonly onSelectNode: (node: EverestNode) => void;
  readonly onOpenLightbox: (media: GeoMediaItem) => void;
}

const TERRAIN = { source: 'dem_terrain', exaggeration: 1 };
const OVERVIEW_ZOOM = 11.0;

function mapPadding(map: maplibregl.Map) {
  const host = map.getContainer();
  const rect = (selector: string) => host.parentElement?.querySelector(selector)?.getBoundingClientRect();
  return visiblePadding(host.getBoundingClientRect(), {
    header: rect('.top-left-capsule'), panel: rect('.context-sidebar'),
    drawer: rect('.map-drawer-card'), note: rect('.map-note'),
  });
}

export function EverestMap({
  mapView,
  beats,
  rangePct,
  selectedNodeId,
  selectedBeatId,
  selectedPerson,
  layerFilterMode,
  historicalMode,
  historicalOpacity,
  is3D,
  compareLegacy,
  sidebarOpen,
  focusTicket,
  onSelectNode,
  onOpenLightbox,
}: EverestMapProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const restored = useRef(mapView.current).current;
  const lastPitch = useRef(restored?.pitch ?? 36);
  const lastRequest = useRef<{
    map: maplibregl.Map; ticket: number; selectedBeatId: string | null; selectedNodeId: string | null;
  } | null>(null);
  const [readyMap, setReadyMap] = useState<maplibregl.Map | null>(null);
  const [mapFailure, setMapFailure] = useState('');
  const [avoidance, setAvoidance] = useState<{ bearing: number; left: number; top: number } | null>(null);
  const cancelRotation = useRef<(() => void) | null>(null);
  const photoMarkersRef = useRef<maplibregl.Marker[]>([]);
  const scene = useMemo(() => readingScene(beats, rangePct, selectedPerson, compareLegacy), [beats, rangePct, selectedPerson, compareLegacy]);

  const showRoutes = layerFilterMode === 'routes_only' || layerFilterMode === 'both';
  const target = useMemo(() => focusTarget(scene.nodes, selectedNodeId, {
    showRoutes, compareLegacy, placeIndex: !selectedBeatId && !selectedPerson,
  }), [scene, selectedNodeId, selectedBeatId, selectedPerson, showRoutes, compareLegacy]);
  // Photo coordinates are old place-index anchors, not verified camera positions.
  // These DOM markers bypass the GeoJSON layers, so gate their lifecycle separately.
  const showMedia = compareLegacy && layerFilterMode !== 'routes_only';

  // Initialize MapLibre once
  useEffect(() => {
    if (!hostRef.current || mapRef.current) return;

    const options: maplibregl.MapOptions = {
      container: hostRef.current,
      ...pivotOptions,
      transformRequest: (url) => ({ url: localAsset(url) }),
      transformCameraUpdate: view => terrainUpdate(mapRef.current, view.center),
      center: restored?.center ?? [86.895, 28.064],
      zoom: restored?.zoom ?? OVERVIEW_ZOOM,
      minZoom: 9.5,
      maxZoom: 16.5,
      maxBounds: BASE_BOUNDS,
      renderWorldCopies: false,
      pitch: is3D ? lastPitch.current : 0,
      bearing: restored?.bearing ?? 0,
      pixelRatio: Math.min(2, window.devicePixelRatio || 1),
      attributionControl: false,
      style: {
        version: 8,
        terrain: is3D ? TERRAIN : undefined,
        sources: {
          ...OFFLINE_RASTERS,
          corridor_active: { type: 'geojson', data: scene.lines },
          zones: { type: 'geojson', data: scene.zones },
          nodes: {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: [] },
          },
        },
        layers: [
          { id: 'overview', type: 'raster', source: 'satellite_overview', maxzoom: 12.5,
            paint: { 'raster-fade-duration': 0 } },
          { id: 'esri-layer', type: 'raster', source: 'esri', paint: { 'raster-fade-duration': 0 } },
          { id: 'satellite-14', type: 'raster', source: 'sat_14', minzoom: 12.5 },
          { id: 'satellite-15', type: 'raster', source: 'sat_15', minzoom: 13.5 },
          {
            id: 'hillshade-layer',
            type: 'hillshade',
            source: 'dem_hillshade',
            paint: {
              'hillshade-exaggeration': 0.35,
              'hillshade-shadow-color': '#1e293b',
              'hillshade-highlight-color': '#ffffff',
            },
          },
          {
            id: 'rgs-tps-layer',
            type: 'raster',
            source: 'rgs_tps',
            layout: { visibility: 'none' },
            paint: { 'raster-opacity': 0.72, 'raster-fade-duration': 150 },
          },
          {
            id: 'rgs-linear-layer',
            type: 'raster',
            source: 'rgs_linear',
            layout: { visibility: 'none' },
            paint: { 'raster-opacity': 0.72, 'raster-fade-duration': 150 },
          },
          {
            id: 'zones-fill',
            type: 'fill',
            source: 'zones',
            paint: {
              'fill-color': ['match', ['get', 'kind'], 'geological_band', '#d97706', '#2563eb'],
              'fill-opacity': 0.16,
            },
          },
          {
            id: 'zones-outline',
            type: 'line',
            source: 'zones',
            paint: {
              'line-color': ['match', ['get', 'kind'], 'geological_band', '#b45309', '#1d4ed8'],
              'line-width': 1.2,
              'line-dasharray': [3, 2],
              'line-opacity': 0.7,
            },
          },
          {
            id: 'corridor-active-casing',
            type: 'line',
            source: 'corridor_active',
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: {
              'line-color': '#ffffff',
              'line-width': 5.3,
              'line-offset': ['get', 'offset'],
              'line-opacity': 0.88,
            },
          },
          {
            id: 'corridor-active-line',
            filter: ['==', ['get', 'approximate'], false],
            type: 'line',
            source: 'corridor_active',
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: {
              'line-color': ['get', 'color'],
              'line-width': 3.4,
              'line-offset': ['get', 'offset'],
            },
          },
          {
            id: 'corridor-approximate',
            type: 'line',
            source: 'corridor_active',
            filter: ['==', ['get', 'approximate'], true],
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: {
              'line-color': ['get', 'color'],
              'line-dasharray': [1.5, 1.8],
              'line-offset': ['get', 'offset'],
              'line-width': 3.4,
            },
          },
          {
            id: 'nodes-halo',
            type: 'circle',
            source: 'nodes',
            filter: ['==', ['get', 'selected'], true],
            paint: {
              'circle-radius': 15,
              'circle-color': '#b91c1c',
              'circle-opacity': 0.2,
              'circle-stroke-width': 1.5,
              'circle-stroke-color': '#b91c1c',
              'circle-stroke-opacity': 0.55,
            },
          },
          {
            id: 'nodes-circle',
            type: 'circle',
            source: 'nodes',
            layout: { 'circle-sort-key': ['case', ['get', 'selected'], 1, 0] },
            paint: {
              'circle-radius': ['case', ['==', ['get', 'selected'], true], 7, 5.2],
              'circle-color': [
                'case',
                ['==', ['get', 'selected'], true],
                '#b91c1c',
                '#0f172a',
              ],
              'circle-stroke-color': '#ffffff',
              'circle-stroke-width': ['case', ['==', ['get', 'selected'], true], 2.4, 1.8],
              'circle-opacity': ['get', 'opacity'],
              'circle-stroke-opacity': ['get', 'opacity'],
            },
          },
          {
            id: 'nodes-label',
            type: 'symbol',
            source: 'nodes',
            layout: {
              'text-field': ['get', 'shortName'],
              'symbol-sort-key': ['case', ['get', 'selected'], 0,
                ['match', ['get', 'id'], 'summit_everest', 1, 'c4_north_col', 2, 'base_camp_1960', 3, 'c8_8500', 4, 5]],
              'text-padding': 6,
              'text-size': ['case', ['==', ['get', 'selected'], true], 12.5, 11],
              'text-offset': [0, 1.35],
              'text-anchor': 'top',
              'text-allow-overlap': false,
            },
            paint: {
              'text-color': ['case', ['==', ['get', 'selected'], true], '#0f172a', '#1e293b'],
              'text-halo-color': '#ffffff',
              'text-halo-width': 1.8,
              'text-opacity': ['get', 'opacity'],
            },
          },
        ],
      },
    };
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map(options);
      setMapFailure('');
    } catch (error) {
      console.error('无法初始化珠峰地图', error);
      setMapFailure('地图无法启动，请确认浏览器支持 WebGL 2。行程、人物与史料仍可查阅。');
      return;
    }
    map.on('webglcontextlost', () => setMapFailure('地图暂时失去图形连接，恢复期间可继续查阅行程和史料。'));
    map.on('webglcontextrestored', () => setMapFailure(''));

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 110, unit: 'metric' }), 'bottom-left');

    // 'load' only fires once. Subsequent tile/GeoJSON updates must not queue
    // brush or layer changes waiting for an event that will never recur.
    map.once('styledata', () => setReadyMap(map));
    map.on('idle', () => syncTerrainHeight(map));
    map.on('mouseenter', ['nodes-circle', 'nodes-label'], () => {
      map.getCanvas().style.cursor = 'pointer';
    });
    map.on('mouseleave', ['nodes-circle', 'nodes-label'], () => {
      map.getCanvas().style.cursor = '';
    });

    mapRef.current = map;

    return () => {
      const request = lastRequest.current;
      if (request?.map === map) {
        mapView.current = {
          center: map.getCenter().toArray(), zoom: map.getZoom(), bearing: map.getBearing(),
          pitch: map.getTerrain() ? map.getPitch() : lastPitch.current,
          selectedBeatId: request.selectedBeatId, selectedNodeId: request.selectedNodeId,
        };
      }
      map.stop();
      photoMarkersRef.current.forEach((m) => m.remove());
      photoMarkersRef.current = [];
      map.remove();
      mapRef.current = null;
      setReadyMap(null);
    };
  }, []);

  useEffect(() => {
    if (!readyMap || !showRoutes) return;
    const select = (e: maplibregl.MapLayerMouseEvent) => {
      const features = e.features ?? [];
      const hit = features.find(f => f.layer.id === 'nodes-circle') ?? features[0];
      // The worker can finish a previous frame after a brush or layer change.
      const found = scene.nodes.find(n => n.id === hit?.properties?.id);
      if (found) onSelectNode(found);
    };
    const layers = ['nodes-circle', 'nodes-label'];
    readyMap.on('click', layers, select);
    return () => { readyMap.off('click', layers, select); };
  }, [readyMap, showRoutes, scene, onSelectNode]);

  useEffect(() => {
    if (!readyMap) return;
    readyMap.getSource<maplibregl.GeoJSONSource>('corridor_active')?.setData(scene.lines);
    readyMap.getSource<maplibregl.GeoJSONSource>('zones')?.setData(scene.zones);
  }, [readyMap, scene]);

  useEffect(() => {
    if (!readyMap) return;
    const hasSelection = scene.nodes.some(n => n.id === selectedNodeId);
    const features: GeoJSON.Feature<GeoJSON.Point>[] = scene.nodes.map((n) => {
      const selected = n.id === selectedNodeId;
      return {
        type: 'Feature',
        properties: {
          id: n.id,
          shortName: (compareLegacy ? '旧点 · ' : '现代地标 · ') + n.name.replace(/（.*?）/g, ''),
          selected,
          opacity: selected || !hasSelection ? 1 : 0.5,
        },
        geometry: { type: 'Point', coordinates: displayPoint(n)! },
      };
    });
    readyMap.getSource<maplibregl.GeoJSONSource>('nodes')?.setData({ type: 'FeatureCollection', features });
  }, [readyMap, scene, selectedNodeId, compareLegacy]);

  useEffect(() => {
    if (!readyMap) return;
    for (const lid of [
      'zones-fill', 'zones-outline', 'corridor-active-casing', 'corridor-active-line',
      'corridor-approximate', 'nodes-halo', 'nodes-circle', 'nodes-label',
    ]) readyMap.setLayoutProperty(lid, 'visibility', showRoutes ? 'visible' : 'none');
  }, [readyMap, showRoutes]);

  useEffect(() => {
    if (!readyMap) return;
    for (const mode of ['tps', 'linear']) {
      const layer = `rgs-${mode}-layer`;
      readyMap.setLayoutProperty(layer, 'visibility', historicalMode === mode ? 'visible' : 'none');
      readyMap.setPaintProperty(layer, 'raster-opacity', historicalOpacity);
    }
  }, [readyMap, historicalMode, historicalOpacity]);

  useEffect(() => {
    if (!readyMap || Boolean(readyMap.getTerrain()) === is3D) return;
    if (!is3D) lastPitch.current = readyMap.getPitch();
    readyMap.setTerrain(is3D ? TERRAIN : null);
    return moveCamera(readyMap, { pitch: is3D ? lastPitch.current : 0 });
  }, [readyMap, is3D]);

  // Only an explicit selection or reset requests travel. Changing the time
  // window, loading a tile or opening a panel never resets the user's view.
  useEffect(() => {
    if (!readyMap) return;
    const previous = lastRequest.current;
    const first = previous?.map !== readyMap;
    const requested = first || previous.ticket !== focusTicket;
    lastRequest.current = { map: readyMap, ticket: focusTicket, selectedBeatId, selectedNodeId };
    if (!requested) return;
    if (first && restored?.selectedBeatId === selectedBeatId && restored.selectedNodeId === selectedNodeId) return;
    const padding = mapPadding(readyMap);
    if (target) {
      return moveCamera(readyMap, { ...focusView(target.center, readyMap.getZoom()), padding });
    }
    if (!first && !selectedBeatId && !selectedNodeId && !selectedPerson) {
      return moveCamera(readyMap, { center: [86.895, 28.064], zoom: OVERVIEW_ZOOM, padding, duration: 520 });
    }
  }, [readyMap, selectedBeatId, selectedNodeId, selectedPerson, focusTicket, compareLegacy, showRoutes]);

  useEffect(() => {
    if (!readyMap) return;
    // MapLibre observes the canvas. Our overlaid controls can resize independently.
    // Preserve the current geographic center, even after an interrupted move.
    const sync = () => {
      if (readyMap.isMoving() || !readyMap.getContainer().isConnected) return;
      const padding = mapPadding(readyMap);
      const current = readyMap.getPadding();
      if (Object.entries(padding).some(([key, value]) => Math.abs((current[key as keyof typeof padding] ?? 0) - value) > .5)) {
        readyMap.setPadding(padding);
      }
    };
    const observer = new ResizeObserver(sync);
    readyMap.getContainer().parentElement?.querySelectorAll(
      '.context-sidebar, .top-left-capsule, .top-right-drawer-wrap, .map-note',
    ).forEach(el => observer.observe(el));
    readyMap.on('moveend', sync);
    sync();
    return () => { observer.disconnect(); readyMap.off('moveend', sync); };
  }, [readyMap, sidebarOpen, selectedBeatId, selectedNodeId, selectedPerson]);

  useEffect(() => {
    if (!readyMap || !target || !is3D) return;
    const clear = () => setAvoidance(null);
    const inspect = () => {
      const bearing = suggestedBearing(readyMap, target.center);
      if (bearing === null) return clear();
      const pad = mapPadding(readyMap);
      const left = (readyMap.getContainer().clientWidth + pad.left - pad.right) / 2;
      setAvoidance({ bearing, left, top: pad.top });
    };
    readyMap.on('movestart', clear);
    readyMap.on('idle', inspect);
    if (readyMap.loaded()) inspect();
    return () => {
      readyMap.off('movestart', clear);
      readyMap.off('idle', inspect);
      cancelRotation.current?.();
      cancelRotation.current = null;
      clear();
    };
  }, [readyMap, target, is3D]);

  // Browsing the complete place index is independent from event membership.
  // Show a separate reference without inserting it into the filtered GeoJSON.
  useEffect(() => {
    if (!readyMap || !target?.external) return;
    const { node, center: point } = target;
    const tag = document.createElement('span');
    tag.textContent = '旧点待核 · ' + node.name.replace(/（.*?）/g, '');
    Object.assign(tag.style, {
      maxWidth: '210px', padding: '5px 8px', background: '#fff', border: '1px dashed #475569',
      borderRadius: '6px', fontSize: '12px', color: '#334155', pointerEvents: 'none',
    });
    const marker = new maplibregl.Marker({ element: tag, anchor: 'bottom' }).setLngLat(point).addTo(readyMap);
    return () => { marker.remove(); };
  }, [readyMap, target]);

  // C01.Q08 Apple Photos-style Photo Marker Layer (Marker Anchoring + Marker Offset + Zoom-dependent Clustering)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const clearMarkers = () => {
      photoMarkersRef.current.forEach((m) => m.remove());
      photoMarkersRef.current = [];
    };

    if (!showMedia) {
      clearMarkers();
      return;
    }

    let cancelZoom: (() => void) | undefined;
    const rebuildClusters = () => {
      if (!map.getContainer().isConnected) return;
      const focused = photoMarkersRef.current.find(m => m.getElement() === document.activeElement)
        ?.getElement().dataset.photo;
      clearMarkers();
      const clusterRadiusPx = 68;
      const projected = EVEREST_MEDIA.map((item) => ({
        item,
        pt: map.project([item.legacyCoordinates[0], item.legacyCoordinates[1]]),
      }));

      const visited = new Set<number>();
      const clusters: { items: GeoMediaItem[]; anchor: [number, number] }[] = [];

      for (let i = 0; i < projected.length; i++) {
        if (visited.has(i)) continue;
        visited.add(i);
        const group: GeoMediaItem[] = [projected[i].item];
        for (let j = i + 1; j < projected.length; j++) {
          if (visited.has(j)) continue;
          const dist = Math.hypot(projected[i].pt.x - projected[j].pt.x, projected[i].pt.y - projected[j].pt.y);
          if (dist < clusterRadiusPx) {
            visited.add(j);
            group.push(projected[j].item);
          }
        }
        clusters.push({
          items: group,
          anchor: [projected[i].item.legacyCoordinates[0], projected[i].item.legacyCoordinates[1]],
        });
      }

      // Marker Offset: lift above underlying dot when showing both routes & media
      const offsetY = layerFilterMode === 'both' ? -12 : -4;

      for (const c of clusters) {
        const lead = c.items[0];
        const el = document.createElement('button');
        el.type = 'button';
        el.dataset.photo = lead.id;
        el.className = `photo-marker ${c.items.length > 1 ? 'is-cluster' : ''}`;
        const label = c.items.length > 1 ? `${lead.title} 等 ${c.items.length} 张影像（点击放大展开）` : lead.title;
        el.title = `旧图影像索引 · 拍摄机位待核 · ${label}`;
        el.setAttribute('aria-label', el.title);

        const frame = document.createElement('div');
        frame.className = 'photo-marker-frame';
        const img = document.createElement('img');
        img.src = localAsset(lead.thumbUrl);
        img.alt = lead.title;
        img.loading = 'lazy';
        frame.appendChild(img);

        if (c.items.length > 1) {
          const badge = document.createElement('span');
          badge.className = 'photo-cluster-badge';
          badge.textContent = String(c.items.length);
          frame.appendChild(badge);
        }

        const tri = document.createElement('div');
        tri.className = 'photo-marker-triangle';

        el.appendChild(frame);
        el.appendChild(tri);

        el.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (c.items.length > 1) {
            cancelZoom = moveCamera(map, {
              center: c.anchor,
              zoom: Math.min(map.getMaxZoom(), map.getZoom() + 1.6),
              duration: 480,
            });
          } else {
            onOpenLightbox(lead);
          }
        });

        const marker = new maplibregl.Marker({
          element: el,
          anchor: 'bottom',
          offset: [0, offsetY],
        })
          .setLngLat(c.anchor)
          .addTo(map);
        photoMarkersRef.current.push(marker);
        if (focused && c.items.some(item => item.id === focused)) el.focus({ preventScroll: true });
      }
    };

    rebuildClusters();
    map.on('moveend', rebuildClusters);
    return () => {
      map.off('moveend', rebuildClusters);
      cancelZoom?.();
      clearMarkers();
    };
  }, [showMedia, layerFilterMode, onOpenLightbox]);

  return (
    <>
      <div ref={hostRef} className="everest-map-canvas" />
      {readyMap && avoidance && target && is3D && (
        <button type="button" className="map-avoidance" style={{
          position: 'absolute', left: avoidance.left, top: avoidance.top, transform: 'translateX(-50%)',
          border: '1px solid #cbd5e1', background: 'white', color: '#0f172a', borderRadius: 6,
          padding: '9px 12px', fontSize: 13, cursor: 'pointer',
        }} onClick={() => {
          readyMap.getCanvas().focus({ preventScroll: true });
          cancelRotation.current = moveCamera(readyMap, { bearing: avoidance.bearing, duration: 360 });
        }}>转动视角避开山体</button>
      )}
      {mapFailure && (
        <div role="status" style={{
          position: 'absolute', top: '40%', left: sidebarOpen ? '55%' : '20%', right: '8%',
          padding: '16px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8,
          fontSize: '14px', lineHeight: 1.65,
        }}>
          {mapFailure}
        </div>
      )}
    </>
  );
}
