import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  CORRIDOR_DEM,
  EVEREST_1960_NODES,
  type EverestNode,
} from '../data/everest1960';
import {
  EVEREST_MEDIA,
  type GeoMediaItem,
  type PersonProfile,
} from '../data/everestEntities';

import { mapPosition, type routeFor } from '../data/route';
import { focusBearing } from '../data/camera';

export type LayerFilterMode = 'routes_only' | 'media_only' | 'both';
export type HistoricalOverlayMode = 'off' | 'tps' | 'linear';

interface EverestMapProps {
  readonly route: ReturnType<typeof routeFor>;
  readonly full: boolean;
  readonly resetTicket: number;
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

const CENTER_INIT: [number, number] = [86.89, 28.078];
const initialView = (is3D: boolean, height: number) => ({
  center: CENTER_INIT,
  zoom: Math.min(11.3, Math.max(9.5, 10.3 + Math.log2(height / 650))),
  pitch: is3D ? 38 : 0, bearing: is3D ? 162 : 0,
});

function focusPadding(map: maplibregl.Map, sidebar: boolean) {
  const width = map.getContainer().clientWidth;
  const height = map.getContainer().clientHeight;
  const compact = width <= 720;
  return {
    top: Math.min(64, height / 4), right: 24,
    left: sidebar && !compact ? Math.min(406, width * 0.56) : 24,
    bottom: sidebar && compact ? Math.round(height * 0.49) : 28,
  };
}

export function EverestMap({
  route, full, resetTicket,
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
  const [ready, setReady] = useState(false);
  const photoMarkersRef = useRef<maplibregl.Marker[]>([]);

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
      ...initialView(is3D, hostRef.current.clientHeight),
      // The animated camera in 5.24 can retain the previous center's height.
      // Sample the rendered terrain at the moving center, including exaggeration.
      transformCameraUpdate: view => {
        const elevation = mapRef.current?.queryTerrainElevation(view.center);
        return elevation && elevation > 0 ? { elevation } : {};
      },
      minZoom: 9.5,
      maxZoom: 16.5,
      maxBounds: [[86.62, 27.81], [87.22, 28.26]],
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
            maxzoom: 13,
            bounds: [86.616255, 27.800249, 87.231401, 28.265644],
          },
          // The extra zoom levels cover two smaller rectangles. Keep the z13
          // base underneath; never request nonexistent z14/z15 fringe tiles.
          sat14: {
            type: 'raster', tiles: ['/tiles/sat/{z}/{x}/{y}.jpg'], tileSize: 256,
            minzoom: 14, maxzoom: 14, bounds: [86.813987, 27.95561, 86.967751, 28.168856],
          },
          sat15: {
            type: 'raster', tiles: ['/tiles/sat/{z}/{x}/{y}.jpg'], tileSize: 256,
            minzoom: 15, maxzoom: 15, bounds: [86.901866, 27.975008, 86.956776, 28.042885],
          },
          dem_terrain: {
            type: 'raster-dem',
            tiles: ['/tiles/dem/{z}/{x}/{y}.png'],
            tileSize: 256,
            encoding: 'terrarium',
            minzoom: 9,
            maxzoom: 12,
            bounds: [86.572354, 27.761408, 87.275303, 28.304303],
          },
          dem_hillshade: {
            type: 'raster-dem',
            tiles: ['/tiles/dem/{z}/{x}/{y}.png'],
            tileSize: 256,
            encoding: 'terrarium',
            minzoom: 9,
            maxzoom: 12,
            bounds: [86.572354, 27.761408, 87.275303, 28.304303],
          },
          rgs_tps: {
            type: 'raster',
            tiles: ['/maps/rgs1922-tps-tiles/{z}/{x}/{y}.webp'],
            tileSize: 256,
            minzoom: 10,
            maxzoom: 14,
            // Western z14 column has four missing TPS tiles. Use the common comparison area.
            bounds: [86.726096, 27.86, 87.16, 28.18],
          },
          rgs_linear: {
            type: 'raster',
            tiles: ['/maps/rgs1922-linear-tiles/{z}/{x}/{y}.webp'],
            tileSize: 256,
            minzoom: 10,
            maxzoom: 14,
            // Western z14 column has four missing TPS tiles. Use the common comparison area.
            bounds: [86.726096, 27.86, 87.16, 28.18],
          },
          corridor_full: { type: 'geojson', data: fullLineGeoJson },
          corridor_active: {
            type: 'geojson',
            data: route.collection,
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
          { id: 'sat14', type: 'raster', source: 'sat14', minzoom: 13 },
          { id: 'sat15', type: 'raster', source: 'sat15', minzoom: 14 },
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
              'line-width': ['case', ['==', ['get', 'current'], true], 4.5, 3.4],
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
              'circle-radius': ['case', ['==', ['get', 'selected'], true], 7, ['get', 'zone'], 4, 5.2],
              'circle-color': [
                'case',
                ['==', ['get', 'selected'], true],
                '#b91c1c',
                ['get', 'zone'],
                '#ffffff',
                '#0f172a',
              ],
              'circle-stroke-color': ['case', ['get', 'zone'], '#334155', '#ffffff'],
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
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 110, unit: 'metric' }), 'bottom-left');

    map.once('load', () => setReady(true));
    // A higher-resolution tile can arrive after the animation finishes. Correct
    // height only, at the current center, so an interrupted move stays cancelled.
    map.on('idle', () => {
      const h = map.queryTerrainElevation(map.getCenter());
      if (h && h > 0 && Math.abs(h - map.getCenterElevation()) > 1) map.setCenterElevation(h);
    });

    map.on('click', ['nodes-circle', 'nodes-label', 'zones-fill'], (e) => {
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
      setReady(false);
    };
  }, []);

  // Sync clipped active corridor, node styles (Focus + Context), and layer visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    const sync = () => {
      const activeSrc = map.getSource('corridor_active') as maplibregl.GeoJSONSource | undefined;
      if (activeSrc) {
        activeSrc.setData(route.collection);
      }

      const nodesSrc = map.getSource('nodes') as maplibregl.GeoJSONSource | undefined;
      if (nodesSrc) {
        const hasSel = !!selectedNodeId && route.ids.has(selectedNodeId);
        const features: GeoJSON.Feature<GeoJSON.Point>[] = EVEREST_1960_NODES.map((n) => {
          const coord = mapPosition(n);
          if (!coord || !route.ids.has(n.id)) return null;
          const selected = n.id === selectedNodeId;
          // Focus + Context: dim non-selected markers when one is focused
          const opacity = selected || !hasSel ? 1 : 0.42;
          return {
            type: 'Feature' as const,
            properties: {
              id: n.id,
              shortName: n.name.replace(/（.*?）/g, ''),
              zone: !!n.zonePolygon,
              selected,
              opacity,
            },
            geometry: { type: 'Point' as const, coordinates: coord },
          };
        }).filter((f): f is NonNullable<typeof f> => f !== null);
        nodesSrc.setData({ type: 'FeatureCollection', features });
      }

      for (const id of ['zones-fill', 'zones-outline']) {
        map.setFilter(id, ['in', ['get', 'id'], ['literal', Array.from(route.ids)]]);
      }
      map.setLayoutProperty('corridor-ghost', 'visibility',
        showRoutes && full && !selectedPerson ? 'visible' : 'none');
      const routeVis = showRoutes ? 'visible' : 'none';
      for (const lid of [
        'zones-fill',
        'zones-outline',
        'corridor-active-casing',
        'corridor-active-line',
        'nodes-halo',
        'nodes-circle',
        'nodes-label',
      ]) {
        if (map.getLayer(lid)) map.setLayoutProperty(lid, 'visibility', routeVis);
      }
    };

    sync();
  }, [ready, route, selectedNodeId, showRoutes, full, selectedPerson]);

  // Sync Historical Map XYZ Tile Overlay (TPS vs Linear vs Off) & Opacity
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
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
    apply();
  }, [ready, historicalMode, historicalOpacity]);

  // Sync 3D Terrain Mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const apply = () => {
      if (is3D === Boolean(map.getTerrain())) return;
      if (is3D) {
        map.setTerrain({ source: 'dem_terrain', exaggeration: 1.35 });
        if (map.getPitch() < 20) {
          map.easeTo({ pitch: 45, duration: 550 });
        }
      } else {
        map.setTerrain(null);
        map.easeTo({ pitch: 0, duration: 450 });
      }
    };
    apply();
  }, [ready, is3D]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || resetTicket === 0) return;
    map.easeTo({ ...initialView(Boolean(map.getTerrain()), map.getContainer().clientHeight),
      padding: { top: 0, right: 0, bottom: 0, left: 0 }, duration: 500 });
  }, [ready, resetTicket]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !selectedNodeId || !showRoutes) return;
    const node = EVEREST_1960_NODES.find(n => n.id === selectedNodeId);
    if (!node) return;
    const center = mapPosition(node);
    if (!center || !route.ids.has(node.id)) return;
    const zoom = Math.max(map.getZoom(), node.spatialCertainty === 'geological_band' ? 12.6 : 13.4);
    const bearing = focusBearing(map, center, zoom);
    map.easeTo({ center, zoom, padding: focusPadding(map, sidebarOpen), duration: 620,
      ...(bearing === null ? {} : { bearing }) });
  }, [ready, selectedNodeId, focusTicket, sidebarOpen, showRoutes]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !selectedPerson || selectedNodeId || !showRoutes) return;
    const bounds = new maplibregl.LngLatBounds();
    for (const n of EVEREST_1960_NODES) {
      const loc = mapPosition(n);
      if (loc && route.ids.has(n.id)) bounds.extend(loc);
    }
    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, { padding: focusPadding(map, sidebarOpen),
        maxZoom: 13.8, duration: 550, bearing: map.getBearing() });
    }
    // Only reframe on profile selection. Scrubbing must not reset a manually adjusted view.
  }, [ready, selectedPerson, showRoutes]);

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
    map.on('moveend', rebuildClusters);
    return () => {
      map.off('moveend', rebuildClusters);
      clearMarkers();
    };
  }, [showMedia, layerFilterMode, onOpenLightbox]);

  return <div ref={hostRef} className="everest-map-canvas" />;
}
