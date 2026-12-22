import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAuthoringApp } from '../../server/app.js';
import { openLocalD1, type LocalD1Session } from '../../server/local-d1.js';
import type {
  AuthoringCitation,
  AuthoringPlace,
  AuthoringRoute,
  AuthoringSnapshot,
  DeleteBlockedResponse,
  PlaceMatchResult,
  PlaceUpdateImpact,
} from '../../shared/index.js';

describe('Slice B · Local Wrangler D1 + Hono Authoring API (D06 & Q19.01/Q19.02)', () => {
  let tempDir: string;
  let session: LocalD1Session;
  let app: ReturnType<typeof createAuthoringApp>;

  beforeAll(async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'great-game-d1-test-'));
    session = await openLocalD1({ rootDir: process.cwd(), persistPath: tempDir });
    app = createAuthoringApp(() => session.db);
  }, 30_000);

  afterAll(async () => {
    await session.dispose();
    rmSync(tempDir, { recursive: true, force: true });
  });

  async function reqJson<T>(path: string, init?: RequestInit): Promise<{ status: number; data: T }> {
    const res = await app.request(path, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
    const data = (await res.json()) as T;
    return { status: res.status, data };
  }

  it('loads seeded Great Game places and sources and matches SKOS aliases (Q19.01)', async () => {
    const { status, data } = await reqJson<AuthoringSnapshot>('/api/projects/great-game/snapshot');
    expect(status).toBe(200);
    expect(data.places.some((p) => p.placeId === 'pl_bukhara')).toBe(true);
    expect(data.sources.some((s) => s.sourceId === 'src_meyendorff_1826')).toBe(true);

    const search = await reqJson<PlaceMatchResult>(
      '/api/projects/great-game/places/search?q=Bokhara',
    );
    expect(search.status).toBe(200);
    expect(search.data.status).toBe('exact_match');
    expect(search.data.exactPlace?.placeId).toBe('pl_bukhara');
  });

  it('supports name-only unlocated place draft and later coordinate resume (D06 Task 4, Q16.03)', async () => {
    const created = await reqJson<{ place: AuthoringPlace }>('/api/projects/great-game/places', {
      method: 'POST',
      body: JSON.stringify({ name: '赫拉特（待考坐标）' }),
    });
    expect(created.status).toBe(201);
    expect(created.data.place.coordinates).toBeNull();
    expect(created.data.place.unlocatedReason).toBe('待补坐标');

    const placeId = created.data.place.placeId;
    const updated = await reqJson<{ place: AuthoringPlace; impact: PlaceUpdateImpact }>(
      `/api/projects/great-game/places/${placeId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          coordinates: [62.203, 34.3529],
          notes: '补录现代参考坐标',
          expectedRevision: 1,
        }),
      },
    );
    expect(updated.status).toBe(200);
    expect(updated.data.place.coordinates).toEqual([62.203, 34.3529]);
    expect(updated.data.place.revision).toBe(2);

    // Unreferenced place can be deleted cleanly
    const del = await reqJson<{ deleted: boolean }>(`/api/projects/great-game/places/${placeId}`, {
      method: 'DELETE',
    });
    expect(del.status).toBe(200);
    expect(del.data.deleted).toBe(true);
  });

  it('reuses Bukhara across two routes with distinct rawCoords, draws undated polyline, attaches 4-level citations, enforces Q19.02 cascade & delete protection, and exports losslessly', async () => {
    // 1. Meyendorff 1820 (derived_from_stops, NO stop dates -> still draws polyline!)
    const r1 = await reqJson<{ route: AuthoringRoute }>('/api/projects/great-game/routes', {
      method: 'POST',
      body: JSON.stringify({
        name: '1820 梅延多夫使团赴布哈拉',
        startYear: 1820,
        endYear: 1821,
        stops: [
          { placeId: 'pl_orenburg' },
          { placeId: 'pl_bukhara', rawCoords: [64.4167, 39.7667] },
        ],
      }),
    });
    expect(r1.status).toBe(201);
    expect(r1.data.route.isDrawablePolyline).toBe(true);
    expect(r1.data.route.derivedGeometry?.type).toBe('LineString');
    expect(r1.data.route.stops[1]?.rawCoords).toEqual([64.4167, 39.7667]);

    // 2. Demaison 1834 (custom_override curve + different rawCoords for Bukhara)
    const customCurve = {
      type: 'LineString' as const,
      coordinates: [
        [55.1, 51.77] as const,
        [60.0, 45.5] as const,
        [64.42, 39.77] as const,
      ],
    };
    const r2 = await reqJson<{ route: AuthoringRoute }>('/api/projects/great-game/routes', {
      method: 'POST',
      body: JSON.stringify({
        name: '1834 德梅松使团赴布哈拉',
        startYear: 1834,
        endYear: 1834,
        customGeometry: customCurve,
        stops: [
          { placeId: 'pl_orenburg' },
          { placeId: 'pl_bukhara', rawCoords: [64.42, 39.77] },
        ],
      }),
    });
    expect(r2.status).toBe(201);
    expect(r2.data.route.geometrySource).toBe('custom_override');

    // 3. Attach 3rd-level stop citation (p. 112) & verify dedupe
    const stopId = r1.data.route.stops[1]?.stopId;
    expect(stopId).toBeTruthy();
    const cit1 = await reqJson<{ citation: AuthoringCitation; deduplicated: boolean }>(
      '/api/projects/great-game/citations',
      {
        method: 'POST',
        body: JSON.stringify({
          targetType: 'route_stop',
          targetId: stopId,
          targetField: 'arrivalDateRaw',
          sourceId: 'src_meyendorff_1826',
          locator: 'p. 112',
          stance: 'supporting',
        }),
      },
    );
    expect(cit1.status).toBe(201);
    expect(cit1.data.deduplicated).toBe(false);

    const citDup = await reqJson<{ citation: AuthoringCitation; deduplicated: boolean }>(
      '/api/projects/great-game/citations',
      {
        method: 'POST',
        body: JSON.stringify({
          targetType: 'route_stop',
          targetId: stopId,
          targetField: 'arrivalDateRaw',
          sourceId: 'src_meyendorff_1826',
          locator: 'p. 112',
          stance: 'supporting',
        }),
      },
    );
    expect(citDup.status).toBe(200);
    expect(citDup.data.deduplicated).toBe(true);

    // 4. Cross-Referenced reverse lookup on Bukhara lists both missions
    const refs = await reqJson<{ referenceCount: number; references: Array<{ routeUid?: string }> }>(
      '/api/projects/great-game/places/pl_bukhara/references',
    );
    expect(refs.status).toBe(200);
    expect(refs.data.referenceCount).toBe(2);

    // 5. Q19.02 friendly delete-reference protection blocks deleting Bukhara (409)
    const blockedDel = await reqJson<DeleteBlockedResponse>(
      '/api/projects/great-game/places/pl_bukhara',
      { method: 'DELETE' },
    );
    expect(blockedDel.status).toBe(409);
    expect(blockedDel.data.blocked).toBe(true);
    expect(blockedDel.data.referenceCount).toBe(2);

    // 6. Q19.02 layered coordinate cascade: update Bukhara coords
    const cascade = await reqJson<{ place: AuthoringPlace; impact: PlaceUpdateImpact }>(
      '/api/projects/great-game/places/pl_bukhara',
      {
        method: 'PATCH',
        body: JSON.stringify({ coordinates: [64.45, 39.79] }),
      },
    );
    expect(cascade.status).toBe(200);
    expect(cascade.data.impact.autoUpdatedRoutes.map((x) => x.routeUid)).toContain(
      r1.data.route.routeUid,
    );
    expect(cascade.data.impact.reviewNeededRoutes.map((x) => x.routeUid)).toContain(
      r2.data.route.routeUid,
    );

    // Verify snapshot & lossless export:
    // - r1 derivedGeometry updated to [64.45, 39.79], while r1 stop rawCoords STILL [64.4167, 39.7667]
    // - r2 customGeometry NOT overwritten, and needsGeometryReview === true
    // - stop-level citation p. 112 preserved in export JSON
    const exported = await reqJson<AuthoringSnapshot & { schemaVersion: string }>(
      '/api/projects/great-game/export.json',
    );
    expect(exported.status).toBe(200);
    const expR1 = exported.data.routes.find((r) => r.routeUid === r1.data.route.routeUid);
    const expR2 = exported.data.routes.find((r) => r.routeUid === r2.data.route.routeUid);
    expect(expR1?.derivedGeometry).toEqual({
      type: 'LineString',
      coordinates: [
        [55.1, 51.77],
        [64.45, 39.79],
      ],
    });
    expect(expR1?.stops[1]?.rawCoords).toEqual([64.4167, 39.7667]);
    expect(expR2?.derivedGeometry).toEqual(customCurve);
    expect(expR2?.needsGeometryReview).toBe(true);
    expect(
      exported.data.citations.some((c) => c.targetId === stopId && c.locator === 'p. 112'),
    ).toBe(true);
  });
});
