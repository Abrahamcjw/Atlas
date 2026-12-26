import { localAsset } from '../localAsset';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  EVEREST_1960_NODES,
  type EverestNode,
} from '../data/everest1960';
import {
  EVEREST_MEDIA,
  type GeoMediaItem,
  type PersonProfile,
  type TimelineBeat,
} from '../data/everestEntities';

import { BASE_BOUNDS, OFFLINE_RASTERS } from './offlineLayers';
import { readingScene, displayPoint } from './mapScene';

import { focusPoint, focusView, moveCamera, pivotOptions } from './camera';

export type LayerFilterMode = 'routes_only' | 'media_only' | 'both';
export type HistoricalOverlayMode = 'off' | 'tps' | 'linear';

interface EverestMapProps {
  readonly beats: readonly TimelineBeat[];
  readonly rangePct: readonly [number, number];
  readonly selectedNodeId: string | null;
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

function mapPadding(map: maplibregl.Map, sidebarOpen: boolean) {
  const host = map.getContainer();
  const panel = host.parentElement?.querySelector('.context-sidebar');
  const edge = sidebarOpen && panel ? panel.getBoundingClientRect().right - host.getBoundingClientRect().left : 0;
  return {
    top: Math.min(68, host.clientHeight * .2),
    bottom: Math.min(44, host.clientHeight * .15),
    left: edge && edge < host.clientWidth - 110 ? edge + 16 : 28,
    right: Math.min(52, host.clientWidth * .15),
  };
}

export function EverestMap({
  beats,
  rangePct,
  selectedNodeId,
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
  const [readyMap, setReadyMap] = useState<maplibregl.Map | null>(null);
  const [mapFailure, setMapFailure] = useState('');
  const photoMarkersRef = useRef<maplibregl.Marker[]>([]);
  const scene = useMemo(() => readingScene(beats, rangePct, selectedPerson, compareLegacy), [beats, rangePct, selectedPerson, compareLegacy]);

  const showRoutes = layerFilterMode === 'routes_only' || layerFilterMode === 'both';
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
      center: [86.895, 28.064],
      zoom: 10.8,
      minZoom: 9.5,
      maxZoom: 16.5,
      maxBounds: BASE_BOUNDS,
      renderWorldCopies: false,
      pitch: is3D ? 36 : 0,
      bearing: 0,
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

    map.on('click', 'nodes-circle', (e) => {
      const id = e.features?.[0]?.properties?.id as string | undefined;
      if (!id) return;
      const found = EVEREST_1960_NODES.find((n) => n.id === id);
      if (found) onSelectNode(found);
    });
    map.on('mouseenter', 'nodes-circle', () => {
      map.getCanvas().style.cursor = 'pointer';
    });
    map.on('mouseleave', 'nodes-circle', () => {
      map.getCanvas().style.cursor = '';
    });

    mapRef.current = map;

    const ro = new ResizeObserver(() => map.resize());
    ro.observe(hostRef.current);

    return () => {
      ro.disconnect();
      photoMarkersRef.current.forEach((m) => m.remove());
      photoMarkersRef.current = [];
      map.remove();
      mapRef.current = null;
      setReadyMap(null);
    };
  }, []);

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

  const lastPitch = useRef(36);
  useEffect(() => {
    if (!readyMap || Boolean(readyMap.getTerrain()) === is3D) return;
    if (!is3D) lastPitch.current = readyMap.getPitch();
    readyMap.setTerrain(is3D ? TERRAIN : null);
    return moveCamera(readyMap, { pitch: is3D ? lastPitch.current : 0 });
  }, [readyMap, is3D]);

  // Only an explicit selection or reset requests travel. Changing the time
  // window, loading a tile or opening a panel never resets the user's view.
  const lastRequest = useRef<{ map: maplibregl.Map; ticket: number } | null>(null);
  useEffect(() => {
    if (!readyMap) return;
    const previous = lastRequest.current;
    const first = previous?.map !== readyMap;
    const requested = first || previous.ticket !== focusTicket;
    lastRequest.current = { map: readyMap, ticket: focusTicket };
    const padding = mapPadding(readyMap, sidebarOpen);
    const node = scene.nodes.find(n => n.id === selectedNodeId);
    const center = focusPoint(node, compareLegacy, BASE_BOUNDS);
    if (requested && center) {
      return moveCamera(readyMap, { ...focusView(center, readyMap.getZoom()), padding });
    }
    if (!first && requested && !selectedNodeId && !selectedPerson && beats.length > 1) {
      return moveCamera(readyMap, { center: [86.895, 28.064], zoom: 10.8, padding, duration: 520 });
    }
    const current = readyMap.getPadding();
    if (Object.keys(padding).some(key => {
      const k = key as keyof typeof padding;
      return current[k] !== padding[k];
    })) {
      return moveCamera(readyMap, { padding, duration: first ? 0 : 220 });
    }
  }, [readyMap, selectedNodeId, focusTicket, sidebarOpen, compareLegacy]);

  // Browsing the complete place index is independent from event membership.
  // Show a separate reference without inserting it into the filtered GeoJSON.
  useEffect(() => {
    if (!readyMap || !compareLegacy || !showRoutes || !selectedNodeId || scene.nodes.some(n => n.id === selectedNodeId)) return;
    const node = EVEREST_1960_NODES.find(n => n.id === selectedNodeId);
    const point = node && displayPoint(node);
    if (!node || !point) return;
    const tag = document.createElement('span');
    tag.textContent = '旧点待核 · ' + node.name.replace(/（.*?）/g, '');
    Object.assign(tag.style, {
      maxWidth: '210px', padding: '5px 8px', background: '#fff', border: '1px dashed #475569',
      borderRadius: '6px', fontSize: '12px', color: '#334155', pointerEvents: 'none',
    });
    const marker = new maplibregl.Marker({ element: tag, anchor: 'bottom' }).setLngLat(point).addTo(readyMap);
    return () => { marker.remove(); };
  }, [readyMap, showRoutes, selectedNodeId, scene, compareLegacy]);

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

    const rebuildClusters = () => {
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
            moveCamera(map, {
              center: c.anchor,
              zoom: Math.min(15.2, map.getZoom() + 1.6),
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
      }
    };

    rebuildClusters();
    map.on('zoomend', rebuildClusters);
    map.on('moveend', rebuildClusters);
    return () => {
      map.off('zoomend', rebuildClusters);
      map.off('moveend', rebuildClusters);
      clearMarkers();
    };
  }, [showMedia, layerFilterMode, onOpenLightbox]);

  return (
    <>
      <div ref={hostRef} className="everest-map-canvas" />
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
