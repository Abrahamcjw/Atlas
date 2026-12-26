import type { RasterSourceSpecification, RasterDEMSourceSpecification } from 'maplibre-gl';

// Use only the continuous intersection of each offline pyramid. Detailed satellite
// tiles are smaller overlays so the z13 base remains visible outside their coverage.
export const BASE_BOUNDS: [number, number, number, number] = [86.6163, 27.8003, 87.2314, 28.2656];
// The complete z12 DEM reaches beyond the z13 image crop. Keep this extra rim
// available for a tilted view without expanding the camera's panning limits.
const DEM_BOUNDS: [number, number, number, number] = [86.572354, 27.761408, 87.275303, 28.304303];
const SAT_14: [number, number, number, number] = [86.814, 27.9556, 86.9677, 28.1688];
const SAT_15: [number, number, number, number] = [86.9019, 27.975, 86.9567, 28.0428];
// The westernmost TPS z14 column has four holes. Both comparisons use the same
// contiguous extent, excluding that edge outside the expedition corridor.
const RGS_BOUNDS: [number, number, number, number] = [86.7261, 27.86, 87.16, 28.18];
const SATELLITE = ['/tiles/sat/{z}/{x}/{y}.jpg'];

export const OFFLINE_RASTERS = {
  // The outer rim of a pitched view extends beyond the z13 crop. The two
  // z9 images also cover the first frame while detailed images are loading.
  satellite_overview: {
    type: 'raster', tiles: SATELLITE, tileSize: 256,
    minzoom: 9, maxzoom: 9, bounds: [86.4844, 27.6836, 87.8906, 28.3043],
  },
  esri: {
    type: 'raster', tiles: SATELLITE, tileSize: 256,
    minzoom: 9, maxzoom: 13, bounds: BASE_BOUNDS,
  },
  sat_14: {
    type: 'raster', tiles: SATELLITE, tileSize: 256,
    minzoom: 14, maxzoom: 14, bounds: SAT_14,
  },
  sat_15: {
    type: 'raster', tiles: SATELLITE, tileSize: 256,
    minzoom: 15, maxzoom: 15, bounds: SAT_15,
  },
  dem_terrain: {
    type: 'raster-dem',
    tiles: ['/tiles/dem/{z}/{x}/{y}.png'],
    tileSize: 256,
    encoding: 'terrarium',
    minzoom: 9,
    maxzoom: 12,
    bounds: DEM_BOUNDS,
  },
  dem_hillshade: {
    type: 'raster-dem',
    tiles: ['/tiles/dem/{z}/{x}/{y}.png'],
    tileSize: 256,
    encoding: 'terrarium',
    minzoom: 9,
    maxzoom: 12,
    bounds: DEM_BOUNDS,
  },
  rgs_tps: {
    type: 'raster',
    tiles: ['/maps/rgs1922-tps-tiles/{z}/{x}/{y}.webp'],
    tileSize: 256,
    minzoom: 10,
    maxzoom: 14,
    bounds: RGS_BOUNDS,
  },
  rgs_linear: {
    type: 'raster',
    tiles: ['/maps/rgs1922-linear-tiles/{z}/{x}/{y}.webp'],
    tileSize: 256,
    minzoom: 10,
    maxzoom: 14,
    bounds: RGS_BOUNDS,
  },
} satisfies Record<string, RasterSourceSpecification | RasterDEMSourceSpecification>;
