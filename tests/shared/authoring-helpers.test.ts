import { describe, expect, it } from 'vitest';
import type { AuthoringPlace } from '../../shared/index.js';
import {
  deriveDraftRoute,
  parseCoordsInput,
} from '../../src/components/authoring/authoringHelpers.js';

describe('authoringHelpers — coordinate parsing & shared draft route derivation', () => {
  it('distinguishes empty, valid (including zero), and invalid coordinate inputs', () => {
    expect(parseCoordsInput('')).toBeNull();
    expect(parseCoordsInput('   ')).toBeNull();

    expect(parseCoordsInput('0, 45')).toEqual([0, 45]);
    expect(parseCoordsInput('60，0')).toEqual([60, 0]);
    expect(parseCoordsInput('64.42 39.77')).toEqual([64.42, 39.77]);

    for (const bad of [',45', '60,', ',', '60,,45', '0,91', '-181,10', '12abc, 30', '64.42']) {
      expect(parseCoordsInput(bad)).toBeUndefined();
    }
  });

  it('derives shared draft geometry and drawable status once for map and routes tab', () => {
    const places: AuthoringPlace[] = [
      {
        placeId: 'pl_a',
        projectId: 'great-game',
        name: '奥伦堡',
        nameEn: 'Orenburg',
        nameRu: null,
        aliases: [],
        coordinates: [55.1, 51.77],
        unlocatedReason: null,
        unknownFlags: [],
        notes: '',
        revision: 1,
        referenceCount: 0,
      },
      {
        placeId: 'pl_b',
        projectId: 'great-game',
        name: '布哈拉',
        nameEn: 'Bukhara',
        nameRu: null,
        aliases: [],
        coordinates: [64.42, 39.77],
        unlocatedReason: null,
        unknownFlags: [],
        notes: '',
        revision: 1,
        referenceCount: 0,
      },
      {
        placeId: 'pl_c',
        projectId: 'great-game',
        name: '待考地',
        nameEn: null,
        nameRu: null,
        aliases: [],
        coordinates: null,
        unlocatedReason: '待补坐标',
        unknownFlags: [],
        notes: '',
        revision: 1,
        referenceCount: 0,
      },
    ];
    const placesById = new Map(places.map((p) => [p.placeId, p]));

    const singleUnlocated = deriveDraftRoute(
      [
        {
          clientKey: '1',
          placeId: 'pl_a',
          placeName: '奥伦堡',
          rawCoordsText: '',
          arrivalDateRaw: '',
          eventsText: '',
        },
        {
          clientKey: '2',
          placeId: 'pl_c',
          placeName: '待考地',
          rawCoordsText: '',
          arrivalDateRaw: '',
          eventsText: '',
        },
      ],
      placesById,
    );
    expect(singleUnlocated.resolvedStopCount).toBe(1);
    expect(singleUnlocated.isDrawablePolyline).toBe(false);
    expect(singleUnlocated.geometry).toEqual({ type: 'Point', coordinates: [55.1, 51.77] });

    const twoLocated = deriveDraftRoute(
      [
        {
          clientKey: '1',
          placeId: 'pl_a',
          placeName: '奥伦堡',
          rawCoordsText: '',
          arrivalDateRaw: '',
          eventsText: '',
        },
        {
          clientKey: '2',
          placeId: 'pl_b',
          placeName: '布哈拉',
          rawCoordsText: '',
          arrivalDateRaw: '',
          eventsText: '',
        },
      ],
      placesById,
    );
    expect(twoLocated.resolvedStopCount).toBe(2);
    expect(twoLocated.isDrawablePolyline).toBe(true);
    expect(twoLocated.geometry).toEqual({
      type: 'LineString',
      coordinates: [
        [55.1, 51.77],
        [64.42, 39.77],
      ],
    });
  });
});
