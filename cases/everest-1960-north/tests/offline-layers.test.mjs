import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { OFFLINE_RASTERS } from '../src/components/offlineLayers';

const tileX = (lon, z) => ((lon + 180) / 360) * 2 ** z;
const tileY = (lat, z) => (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) * 2 ** (z - 1);

describe('C01.Q07 本地全量瓦片范围', () => {
  for (const [id, source] of Object.entries(OFFLINE_RASTERS)) {
    it(id + ' 每级覆盖范围内 XYZ 均有对应图片，不接受 HTML 回退', () => {
      const [west, south, east, north] = source.bounds;
      let count = 0;
      for (let z = source.minzoom; z <= source.maxzoom; z++) {
        for (let x = Math.floor(tileX(west, z)); x < Math.ceil(tileX(east, z)); x++) {
          for (let y = Math.floor(tileY(north, z)); y < Math.ceil(tileY(south, z)); y++) {
            const path = source.tiles[0].replace('{z}', z).replace('{x}', x).replace('{y}', y);
            const data = readFileSync(new URL('../public' + path, import.meta.url));
            const signature = path.endsWith('.jpg') ? data[0] === 255 && data[1] === 216
              : path.endsWith('.png') ? data.toString('ascii', 1, 4) === 'PNG'
              : data.toString('ascii', 8, 12) === 'WEBP';
            expect(signature, path).toBe(true);
            count++;
          }
        }
      }
      expect(count).toBeGreaterThan(0);
    });
  }
});
