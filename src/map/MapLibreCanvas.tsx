import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { GeoGeometry, GeoPosition, HistoricalRecord, PlaceEntity } from '../../shared/types.js';

interface MapLibreCanvasProps {
  readonly records: readonly HistoricalRecord[];
  readonly selectedUid: string | null;
  readonly onSelectUid: (uid: string | null) => void;
  readonly authoringMode: boolean;
  readonly authoringPlaces: readonly PlaceEntity[];
  readonly authoringDraftGeometry: GeoGeometry;
  readonly onAuthoringMapClick: (coords: GeoPosition) => void;
  readonly onAuthoringPlaceClick: (placeId: string) => void;
}

function actorColor(actor: string | null, layerId: string): string {
  if (layerId === 'trade_routes') return '#b4690e';
  if (layerId === 'culture_routes') return '#2e7d5b';
  if (actor === 'British') return '#b83232';
  if (actor === 'Russian') return '#25589c';
  if (actor === 'German') return '#5c5470';
  return '#4b5563';
}

export function MapLibreCanvas({
  records,
  selectedUid,
  onSelectUid,
  authoringMode,
  authoringPlaces,
  authoringDraftGeometry,
  onAuthoringMapClick,
  onAuthoringPlaceClick,
}: MapLibreCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  const authoringModeRef = useRef(authoringMode);
  authoringModeRef.current = authoringMode;
  const onSelectUidRef = useRef(onSelectUid);
  onSelectUidRef.current = onSelectUid;
  const onAuthoringMapClickRef = useRef(onAuthoringMapClick);
  onAuthoringMapClickRef.current = onAuthoringMapClick;
  const onAuthoringPlaceClickRef = useRef(onAuthoringPlaceClick);
  onAuthoringPlaceClickRef.current = onAuthoringPlaceClick;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: {
          version: 8,
          sources: {
            grayBase: {
              type: 'raster',
              tiles: [
                'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
              ],
              tileSize: 256,
              attribution: '© Esri, HERE, Garmin, OpenStreetMap contributors',
            },
            grayRef: {
              type: 'raster',
              tiles: [
                'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
              ],
              tileSize: 256,
            },
            'boundaries-src': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
            'routes-src': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
            'points-src': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
            'authoring-line-src': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
            'authoring-places-src': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
          },
          layers: [
            { id: 'basemap-base', type: 'raster', source: 'grayBase' },
            { id: 'basemap-ref', type: 'raster', source: 'grayRef' },
            {
              id: 'boundaries-fill',
              type: 'fill',
              source: 'boundaries-src',
              filter: ['==', ['geometry-type'], 'Polygon'],
              paint: {
                'fill-color': ['coalesce', ['get', 'fill'], '#94a3b8'],
                'fill-opacity': ['coalesce', ['get', 'opacity'], 0.16],
              },
            },
            {
              id: 'boundaries-line',
              type: 'line',
              source: 'boundaries-src',
              paint: {
                'line-color': ['coalesce', ['get', 'color'], '#64748b'],
                'line-width': 1.8,
                'line-dasharray': [4, 3],
              },
            },
            {
              id: 'routes-line',
              type: 'line',
              source: 'routes-src',
              paint: {
                'line-color': ['get', 'color'],
                'line-width': ['case', ['boolean', ['get', 'selected'], false], 4.2, 2.0],
                'line-opacity': ['case', ['boolean', ['get', 'selected'], false], 1, 0.82],
              },
            },
            {
              id: 'points-circle',
              type: 'circle',
              source: 'points-src',
              paint: {
                'circle-radius': ['case', ['boolean', ['get', 'selected'], false], 7, 4.5],
                'circle-color': ['get', 'color'],
                'circle-stroke-color': '#ffffff',
                'circle-stroke-width': 1.4,
              },
            },
            {
              id: 'authoring-line',
              type: 'line',
              source: 'authoring-line-src',
              paint: {
                'line-color': '#111827',
                'line-width': 3.5,
                'line-dasharray': [3, 2],
              },
            },
            {
              id: 'authoring-places',
              type: 'circle',
              source: 'authoring-places-src',
              paint: {
                'circle-radius': 7,
                'circle-color': '#25589c',
                'circle-stroke-color': '#ffffff',
                'circle-stroke-width': 2,
              },
            },
          ],
        },
        center: [64, 38.5],
        zoom: 4.1,
      });
    } catch (err) {
      setWebglError(err instanceof Error ? err.message : 'WebGL 初始化失败');
      return;
    }

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-left');

    map.on('style.load', () => {
      mapRef.current = map;
      setMapReady(true);
    });

    map.on('click', (e: maplibregl.MapMouseEvent) => {
      if (authoringModeRef.current) {
        const hitPlace = map.queryRenderedFeatures(e.point, { layers: ['authoring-places'] })[0];
        if (hitPlace?.properties?.placeId) {
          onAuthoringPlaceClickRef.current(String(hitPlace.properties.placeId));
          return;
        }
        onAuthoringMapClickRef.current([
          Number(e.lngLat.lng.toFixed(4)),
          Number(e.lngLat.lat.toFixed(4)),
        ]);
        return;
      }

      const hit = map.queryRenderedFeatures(e.point, {
        layers: ['points-circle', 'routes-line', 'boundaries-line', 'boundaries-fill'],
      })[0];
      if (hit?.properties?.uid) {
        onSelectUidRef.current(String(hit.properties.uid));
      } else {
        onSelectUidRef.current(null);
      }
    });

    map.on('mousemove', (e: maplibregl.MapMouseEvent) => {
      if (authoringModeRef.current) {
        map.getCanvas().style.cursor = 'crosshair';
        return;
      }
      const hit = map.queryRenderedFeatures(e.point, {
        layers: ['points-circle', 'routes-line', 'boundaries-line', 'boundaries-fill'],
      });
      map.getCanvas().style.cursor = hit.length > 0 ? 'pointer' : '';
    });

    return () => {
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  // Push filtered records into MapLibre sources
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const boundaryFeatures: GeoJSON.Feature[] = [];
    const routeFeatures: GeoJSON.Feature[] = [];
    const pointFeatures: GeoJSON.Feature[] = [];

    for (const r of records) {
      if (!r.geometry) continue;
      const selected = r.uid === selectedUid;
      if (r.kind === 'boundary') {
        boundaryFeatures.push({
          type: 'Feature',
          geometry: r.geometry as unknown as GeoJSON.Geometry,
          properties: {
            uid: r.uid,
            selected,
            color: r.boundaryStyle?.color ?? '#64748b',
            fill: r.boundaryStyle?.fill ?? '#94a3b8',
            opacity: r.boundaryStyle?.opacity ?? 0.16,
          },
        });
      } else if (r.kind === 'route' && r.geometry.type === 'LineString') {
        routeFeatures.push({
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: r.geometry.coordinates.map((p) => [p[0], p[1]]),
          },
          properties: {
            uid: r.uid,
            selected,
            color: actorColor(r.actor, r.layerId),
          },
        });
      } else if (r.geometry.type === 'Point') {
        pointFeatures.push({
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [r.geometry.coordinates[0], r.geometry.coordinates[1]],
          },
          properties: {
            uid: r.uid,
            selected,
            color: r.kind === 'global_event' ? '#c47d1a' : r.kind === 'route' ? '#2e7d5b' : '#1d242b',
          },
        });
      }
    }

    (map.getSource('boundaries-src') as maplibregl.GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: boundaryFeatures,
    });
    (map.getSource('routes-src') as maplibregl.GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: routeFeatures,
    });
    (map.getSource('points-src') as maplibregl.GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: pointFeatures,
    });
  }, [records, selectedUid, mapReady]);

  // Push ADR-0027 authoring draft places & derived polyline
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const placeFeatures: GeoJSON.Feature[] = authoringMode
      ? authoringPlaces
          .filter((p) => p.coordinates !== null)
          .map((p) => ({
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [p.coordinates![0], p.coordinates![1]],
            },
            properties: { placeId: p.placeId, name: p.name },
          }))
      : [];

    const draftLineFeatures: GeoJSON.Feature[] =
      authoringMode && authoringDraftGeometry?.type === 'LineString'
        ? [
            {
              type: 'Feature',
              geometry: {
                type: 'LineString',
                coordinates: authoringDraftGeometry.coordinates.map((c) => [c[0], c[1]]),
              },
              properties: {},
            },
          ]
        : [];

    (map.getSource('authoring-places-src') as maplibregl.GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: placeFeatures,
    });
    (map.getSource('authoring-line-src') as maplibregl.GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: draftLineFeatures,
    });
  }, [authoringMode, authoringPlaces, authoringDraftGeometry, mapReady]);

  if (webglError) {
    return (
      <div style={{ padding: 24, color: 'var(--danger)', fontSize: 13 }}>
        地图 WebGL 不可用（已按 ADR-0012 降级，时间筛选与详情浏览仍可正常使用）：{webglError}
      </div>
    );
  }

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />;
}
