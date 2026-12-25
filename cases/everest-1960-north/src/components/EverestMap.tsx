import { useEffect, useMemo, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  CORRIDOR_DEM,
  EVEREST_1960_NODES,
  type EverestNode,
} from '../data/everest1960';
import {
  EVEREST_MEDIA,
  TIMELINE_STAGE_META,
  getNodeCorridorIndex,
  type GeoMediaItem,
  type PersonProfile,
  type TimelineBeat,
  type TimelineStageId,
} from '../data/everestEntities';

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
  readonly sidebarOpen: boolean;
  readonly focusTicket: number;
  readonly onSelectNode: (node: EverestNode) => void;
  readonly onOpenLightbox: (media: GeoMediaItem) => void;
}

const CENTER_INIT: [number, number] = [86.912, 28.032];

/** Resolve a node's display coordinate (for approx_unlocated, anchor along the DEM corridor) */
function getNodeLngLat(node: EverestNode): [number, number] | null {
  if (node.coordinates) return [node.coordinates[0], node.coordinates[1]];
  const idx = CORRIDOR_DEM.anchorIndices[node.anchorKey];
  const pt = idx !== undefined ? CORRIDOR_DEM.points[idx] : undefined;
  return pt ? [pt.lon, pt.lat] : null;
}

/** Shortest signed delta between two bearings in degrees [-180, 180] */
function angleDiff(fromDeg: number, toDeg: number): number {
  let d = ((toDeg - fromDeg + 540) % 360) - 180;
  if (d < -180) d += 360;
  return d;
}

/**
 * C01.Q06: Check if a target point on Everest's North Slope is occluded behind the ridge
 * from the current 3D camera bearing using local DEM samples + North-facing slope geometry.
 * Returns null if already unobstructed (keep user's bearing!), or the nearest clear bearing.
 */
function computeSmartBearing3D(
  map: maplibregl.Map,
  target: [number, number],
  targetElevM: number,
  is3D: boolean,
): number | null {
  if (!is3D || map.getPitch() < 18) return null;
  const curBearing = map.getBearing();
  const pitchRad = (map.getPitch() * Math.PI) / 180;
  const bearingRad = (curBearing * Math.PI) / 180;

  // Approximate camera ground offset behind map center along opposite of bearing
  const viewDistDeg = Math.max(0.015, 0.22 / Math.pow(2, map.getZoom() - 10));
  const camLon = target[0] - Math.sin(bearingRad) * viewDistDeg;
  const camLat = target[1] - Math.cos(bearingRad) * viewDistDeg;
  const camAlt = targetElevM + (viewDistDeg * 111000) / Math.max(0.35, Math.tan(pitchRad));

  let occludedByDem = false;
  for (let step = 1; step <= 7; step++) {
    const t = step / 8;
    const sx = camLon + (target[0] - camLon) * t;
    const sy = camLat + (target[1] - camLat) * t;
    const rayAlt = camAlt + (targetElevM - camAlt) * t;
    for (const p of CORRIDOR_DEM.points) {
      if (Math.abs(p.lon - sx) < 0.004 && Math.abs(p.lat - sy) < 0.004) {
        if (p.demElevM > rayAlt + 85) {
          occludedByDem = true;
          break;
        }
      }
    }
    if (occludedByDem) break;
  }

  // Looking from South toward North across the summit massif hides North Face nodes behind the ridge
  const normBearing = ((curBearing % 360) + 360) % 360;
  const behindNorthFace = targetElevM >= 6800 && (normBearing < 55 || normBearing > 305);

  if (!occludedByDem && !behindNorthFace) {
    return null; // Unobstructed! Keep user's current bearing untouched.
  }

  // Smoothly rotate by shortest arc to clear North-Northeast viewing angle (155° or 205°)
  const candA = 155;
  const candB = 205;
  return Math.abs(angleDiff(curBearing, candA)) <= Math.abs(angleDiff(curBearing, candB)) ? candA : candB;
}

/** Build multi-color GeoJSON LineString segments clipped strictly to [minIdx, maxIdx] */
function buildClippedStageSegments(
  minIdx: number,
  maxIdx: number,
  overrideColor: string | null,
): GeoJSON.FeatureCollection<GeoJSON.LineString> {
  const pts = CORRIDOR_DEM.points;
  const clampedMin = Math.max(0, Math.min(pts.length - 1, minIdx));
  const clampedMax = Math.max(clampedMin, Math.min(pts.length - 1, maxIdx));
  if (clampedMax <= clampedMin) {
    return { type: 'FeatureCollection', features: [] };
  }

  if (overrideColor) {
    return {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { color: overrideColor },
          geometry: {
            type: 'LineString',
            coordinates: pts.slice(clampedMin, clampedMax + 1).map((p) => [p.lon, p.lat]),
          },
        },
      ],
    };
  }

  const idxC3 = CORRIDOR_DEM.anchorIndices['c3_6400'] ?? 60;
  const idxC8 = CORRIDOR_DEM.anchorIndices['c8_8500'] ?? 138;

  const ranges: { stage: TimelineStageId; a: number; b: number }[] = [
    { stage: 'glacier', a: clampedMin, b: Math.min(clampedMax, idxC3) },
    { stage: 'ridge', a: Math.max(clampedMin, idxC3), b: Math.min(clampedMax, idxC8) },
    { stage: 'summit', a: Math.max(clampedMin, idxC8), b: clampedMax },
  ];

  const features: GeoJSON.Feature<GeoJSON.LineString>[] = [];
  for (const r of ranges) {
    if (r.b > r.a) {
      features.push({
        type: 'Feature',
        properties: { color: TIMELINE_STAGE_META[r.stage].color },
        geometry: {
          type: 'LineString',
          coordinates: pts.slice(r.a, r.b + 1).map((p) => [p.lon, p.lat]),
        },
      });
    }
  }
  return { type: 'FeatureCollection', features };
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
  sidebarOpen,
  focusTicket,
  onSelectNode,
  onOpenLightbox,
}: EverestMapProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const readyRef = useRef(false);
  const photoMarkersRef = useRef<maplibregl.Marker[]>([]);

  // Compute strict corridor index bounds from either selectedPerson or timeline brush range
  const { activeRange, activeNodeIds, personColor } = useMemo(() => {
    if (selectedPerson) {
      const a = getNodeCorridorIndex(selectedPerson.segmentRange[0]);
      const b = getNodeCorridorIndex(selectedPerson.segmentRange[1]);
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      const ids = new Set<string>();
      for (const n of EVEREST_1960_NODES) {
        const idx = CORRIDOR_DEM.anchorIndices[n.anchorKey];
        if (idx !== undefined && idx >= lo && idx <= hi) ids.add(n.id);
      }
      return {
        activeRange: [lo, hi] as readonly [number, number],
        activeNodeIds: ids,
        personColor: selectedPerson.accentColor,
      };
    }

    const inRangeBeats = beats.filter(
      (b) => b.nonlinearX >= rangePct[0] - 0.5 && b.nonlinearX <= rangePct[1] + 0.5,
    );
    if (!inRangeBeats.length) {
      return {
        activeRange: [0, 0] as readonly [number, number],
        activeNodeIds: new Set<string>(),
        personColor: null,
      };
    }
    const indices = inRangeBeats.map((b) => getNodeCorridorIndex(b.nodeId));
    const lo = Math.min(...indices);
    const hi = Math.max(...indices);
    const ids = new Set<string>();
    for (const n of EVEREST_1960_NODES) {
      const idx = CORRIDOR_DEM.anchorIndices[n.anchorKey];
      if (idx !== undefined && idx >= lo && idx <= hi) ids.add(n.id);
    }
    return {
      activeRange: [lo, hi] as readonly [number, number],
      activeNodeIds: ids,
      personColor: null,
    };
  }, [beats, rangePct, selectedPerson]);

  const showRoutes = layerFilterMode === 'routes_only' || layerFilterMode === 'both';
  const showMedia = layerFilterMode === 'media_only' || layerFilterMode === 'both';

  // Initialize MapLibre once
  useEffect(() => {
    if (!hostRef.current || mapRef.current) return;

    const fullLineGeoJson: GeoJSON.Feature<GeoJSON.LineString> = {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'LineString',
        coordinates: CORRIDOR_DEM.points.map((p) => [p.lon, p.lat]),
      },
    };

    const zoneFeatures: GeoJSON.Feature<GeoJSON.Polygon>[] = EVEREST_1960_NODES.filter(
      (n) => n.zonePolygon && n.zonePolygon.length >= 4,
    ).map((n) => ({
      type: 'Feature',
      properties: {
        id: n.id,
        name: n.name,
        kind: n.spatialCertainty,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [n.zonePolygon!.map((c) => [c[0], c[1]])],
      },
    }));

    const map = new maplibregl.Map({
      container: hostRef.current,
      center: CENTER_INIT,
      zoom: 11.8,
      minZoom: 9.5,
      maxZoom: 16.5,
      pitch: is3D ? 56 : 0,
      bearing: is3D ? 162 : 0,
      pixelRatio: 1,
      attributionControl: false,
      style: {
        version: 8,
        terrain: is3D ? { source: 'dem_terrain', exaggeration: 1.35 } : undefined,
        sources: {
          esri: {
            type: 'raster',
            tiles: ['/tiles/sat/{z}/{x}/{y}.jpg'],
            tileSize: 256,
            minzoom: 9,
            maxzoom: 15,
          },
          dem_terrain: {
            type: 'raster-dem',
            tiles: ['/tiles/dem/{z}/{x}/{y}.png'],
            tileSize: 256,
            encoding: 'terrarium',
            minzoom: 9,
            maxzoom: 12,
          },
          dem_hillshade: {
            type: 'raster-dem',
            tiles: ['/tiles/dem/{z}/{x}/{y}.png'],
            tileSize: 256,
            encoding: 'terrarium',
            minzoom: 9,
            maxzoom: 12,
          },
          rgs_tps: {
            type: 'raster',
            tiles: ['/maps/rgs1922-tps-tiles/{z}/{x}/{y}.webp'],
            tileSize: 256,
            minzoom: 10,
            maxzoom: 14,
            bounds: [86.715, 27.86, 87.16, 28.18],
          },
          rgs_linear: {
            type: 'raster',
            tiles: ['/maps/rgs1922-linear-tiles/{z}/{x}/{y}.webp'],
            tileSize: 256,
            minzoom: 10,
            maxzoom: 14,
            bounds: [86.715, 27.86, 87.16, 28.18],
          },
          corridor_full: { type: 'geojson', data: fullLineGeoJson },
          corridor_active: {
            type: 'geojson',
            data: buildClippedStageSegments(0, CORRIDOR_DEM.points.length - 1, null),
          },
          zones: {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: zoneFeatures },
          },
          nodes: {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: [] },
          },
        },
        layers: [
          { id: 'esri-layer', type: 'raster', source: 'esri' },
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
            id: 'corridor-ghost',
            type: 'line',
            source: 'corridor_full',
            paint: {
              'line-color': '#94a3b8',
              'line-width': 2.2,
              'line-dasharray': [4, 4],
              'line-opacity': 0.55,
            },
          },
          {
            id: 'corridor-active-casing',
            type: 'line',
            source: 'corridor_active',
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: {
              'line-color': '#ffffff',
              'line-width': 5.6,
              'line-opacity': 0.88,
            },
          },
          {
            id: 'corridor-active-line',
            type: 'line',
            source: 'corridor_active',
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: {
              'line-color': ['get', 'color'],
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
              'circle-radius': ['case', ['==', ['get', 'selected'], true], 7, ['==', ['get', 'inRange'], true], 5.2, 3.6],
              'circle-color': [
                'case',
                ['==', ['get', 'selected'], true],
                '#b91c1c',
                ['==', ['get', 'inRange'], true],
                '#0f172a',
                '#94a3b8',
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
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 110, unit: 'metric' }), 'bottom-left');

    map.on('load', () => {
      readyRef.current = true;
    });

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
      readyRef.current = false;
    };
  }, []);

  // Sync clipped active corridor, node styles (Focus + Context), and layer visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const sync = () => {
      const activeSrc = map.getSource('corridor_active') as maplibregl.GeoJSONSource | undefined;
      if (activeSrc) {
        activeSrc.setData(buildClippedStageSegments(activeRange[0], activeRange[1], personColor));
      }

      const nodesSrc = map.getSource('nodes') as maplibregl.GeoJSONSource | undefined;
      if (nodesSrc) {
        const hasSel = !!selectedNodeId;
        const features: GeoJSON.Feature<GeoJSON.Point>[] = EVEREST_1960_NODES.map((n) => {
          const coord = getNodeLngLat(n);
          if (!coord) return null;
          const inRange = activeNodeIds.has(n.id);
          const selected = n.id === selectedNodeId;
          // Focus + Context: dim non-selected markers when one is focused
          const opacity = selected ? 1 : hasSel ? (inRange ? 0.42 : 0.2) : inRange ? 1 : 0.35;
          return {
            type: 'Feature' as const,
            properties: {
              id: n.id,
              shortName: `${n.orderLabel} ${n.name.replace(/（.*?）/g, '')}`,
              inRange,
              selected,
              opacity,
            },
            geometry: { type: 'Point' as const, coordinates: coord },
          };
        }).filter((f): f is NonNullable<typeof f> => f !== null);
        nodesSrc.setData({ type: 'FeatureCollection', features });
      }

      const routeVis = showRoutes ? 'visible' : 'none';
      for (const lid of [
        'zones-fill',
        'zones-outline',
        'corridor-ghost',
        'corridor-active-casing',
        'corridor-active-line',
        'nodes-halo',
        'nodes-circle',
        'nodes-label',
      ]) {
        if (map.getLayer(lid)) map.setLayoutProperty(lid, 'visibility', routeVis);
      }
    };

    if (map.isStyleLoaded()) sync();
    else map.once('load', sync);
  }, [activeRange, activeNodeIds, personColor, selectedNodeId, showRoutes]);

  // Sync Historical Map XYZ Tile Overlay (TPS vs Linear vs Off) & Opacity
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      if (map.getLayer('rgs-tps-layer')) {
        map.setLayoutProperty('rgs-tps-layer', 'visibility', historicalMode === 'tps' ? 'visible' : 'none');
        map.setPaintProperty('rgs-tps-layer', 'raster-opacity', historicalOpacity);
      }
      if (map.getLayer('rgs-linear-layer')) {
        map.setLayoutProperty('rgs-linear-layer', 'visibility', historicalMode === 'linear' ? 'visible' : 'none');
        map.setPaintProperty('rgs-linear-layer', 'raster-opacity', historicalOpacity);
      }
    };
    if (map.isStyleLoaded()) apply();
    else map.once('load', apply);
  }, [historicalMode, historicalOpacity]);

  // Sync 3D Terrain Mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      if (is3D) {
        map.setTerrain({ source: 'dem_terrain', exaggeration: 1.35 });
        if (map.getPitch() < 20) {
          map.easeTo({ pitch: 56, duration: 550 });
        }
      } else {
        map.setTerrain(null);
        map.easeTo({ pitch: 0, duration: 450 });
      }
    };
    if (map.isStyleLoaded()) apply();
    else map.once('load', apply);
  }, [is3D]);

  // C01.Q06 Smart Camera: One-way zoom clamping (lure-journal-midterm) + 3D DEM Occlusion Rotation
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedNodeId) return;
    const node = EVEREST_1960_NODES.find((n) => n.id === selectedNodeId);
    if (!node) return;
    const coord = getNodeLngLat(node);
    if (!coord) return;

    const curZoom = map.getZoom();
    const minFocusZoom = node.spatialCertainty === 'geological_band' ? 12.6 : 13.4;
    // One-way zoom clamping: zoom in if too far, keep user's zoom untouched if already within/closer!
    const targetZoom = Math.max(curZoom, minFocusZoom);

    const elevM = node.histElevationNumM ?? 7000;
    const smartBearing = computeSmartBearing3D(map, coord, elevM, is3D);

    const padLeft = sidebarOpen ? 390 : 28;
    const easeOpts: maplibregl.EaseToOptions = {
      center: coord,
      zoom: targetZoom,
      padding: { top: 64, bottom: 32, left: padLeft, right: 32 },
      duration: 620,
      essential: true,
    };
    if (smartBearing !== null) {
      easeOpts.bearing = smartBearing;
    }
    map.easeTo(easeOpts);
  }, [selectedNodeId, focusTicket]);

  // Fit bounds when selecting a Person (Full-route vs Segment-based Participation)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedPerson) return;
    const pts = CORRIDOR_DEM.points.slice(activeRange[0], activeRange[1] + 1);
    if (!pts.length) return;
    const bounds = new maplibregl.LngLatBounds();
    pts.forEach((p) => bounds.extend([p.lon, p.lat]));
    const padLeft = sidebarOpen ? 400 : 40;
    map.fitBounds(bounds, {
      padding: { top: 72, bottom: 48, left: padLeft, right: 48 },
      maxZoom: 13.8,
      duration: 650,
    });
  }, [selectedPerson?.id]);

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
        pt: map.project([item.coordinates[0], item.coordinates[1]]),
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
          anchor: [projected[i].item.coordinates[0], projected[i].item.coordinates[1]],
        });
      }

      // Marker Offset: lift above underlying dot when showing both routes & media
      const offsetY = layerFilterMode === 'both' ? -12 : -4;

      for (const c of clusters) {
        const lead = c.items[0];
        const el = document.createElement('button');
        el.type = 'button';
        el.className = `photo-marker ${c.items.length > 1 ? 'is-cluster' : ''}`;
        el.title = c.items.length > 1 ? `${lead.title} 等 ${c.items.length} 张影像（点击放大展开）` : lead.title;

        const frame = document.createElement('div');
        frame.className = 'photo-marker-frame';
        const img = document.createElement('img');
        img.src = lead.thumbUrl;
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
            map.easeTo({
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

  return <div ref={hostRef} className="everest-map-canvas" />;
}
