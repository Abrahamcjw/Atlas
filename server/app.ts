import { Hono } from 'hono';
import {
  computeCitationDedupeHash,
  computeFieldDiff,
  deriveRouteGeometryFromStops,
  matchPlaceCandidates,
  type AuthoringCitation,
  type AuthoringPlace,
  type AuthoringRoute,
  type AuthoringSnapshot,
  type AuthoringSource,
  type AuthoringStop,
  type CitationStance,
  type CitationTargetType,
  type DeleteBlockedResponse,
  type GeoGeometry,
  type GeoPosition,
  type PlaceEntity,
  type PlaceReferenceItem,
  type PlaceUpdateImpact,
  type RouteStop,
} from '../shared/index.js';
import type { D1DatabaseLike } from './db-types.js';

interface PlaceRow {
  place_id: string;
  project_id: string;
  name: string;
  name_en: string | null;
  name_ru: string | null;
  aliases_json: string;
  lon: number | null;
  lat: number | null;
  unlocated_reason: string | null;
  unknown_flags_json: string;
  notes: string;
  revision: number;
  deleted_at: string | null;
}

interface SourceRow {
  source_id: string;
  project_id: string;
  title: string;
  author: string;
  year: string;
  edition: string;
  url: string | null;
  notes: string;
  revision: number;
  deleted_at: string | null;
}

interface RouteRow {
  route_uid: string;
  project_id: string;
  name: string;
  name_en: string | null;
  name_ru: string | null;
  actor: string;
  legacy_type: string;
  start_year: number | null;
  end_year: number | null;
  start_date_raw: string | null;
  end_date_raw: string | null;
  connection_text: string;
  events_text: string;
  geometry_source: string;
  custom_geometry_json: string | null;
  needs_geometry_review: number;
  revision: number;
  deleted_at: string | null;
}

interface StopRow {
  stop_id: string;
  route_uid: string;
  project_id: string;
  stop_order: number;
  place_id: string;
  raw_lon: number | null;
  raw_lat: number | null;
  arrival_date_raw: string | null;
  events_text: string;
}

interface CitationRow {
  citation_id: string;
  project_id: string;
  target_type: string;
  target_id: string;
  target_field: string;
  source_id: string;
  source_title: string;
  locator: string;
  quote_text: string;
  stance: string;
  dedupe_hash: string;
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function safeParseArray(json: string | null | undefined): string[] {
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function safeParseGeometry(json: string | null | undefined): GeoGeometry {
  if (!json) return null;
  try {
    return JSON.parse(json) as GeoGeometry;
  } catch {
    return null;
  }
}

function isValidCoords(coords: unknown): coords is GeoPosition {
  if (!Array.isArray(coords) || coords.length !== 2) return false;
  const [lon, lat] = coords;
  return (
    typeof lon === 'number' &&
    typeof lat === 'number' &&
    Number.isFinite(lon) &&
    Number.isFinite(lat) &&
    lon >= -180 &&
    lon <= 180 &&
    lat >= -90 &&
    lat <= 90
  );
}

async function ensureProjectExists(db: D1DatabaseLike, projectId: string): Promise<string> {
  const existing = await db
    .prepare('SELECT name FROM projects WHERE project_id = ?')
    .bind(projectId)
    .first<{ name: string }>();
  if (existing) return existing.name;
  const name = projectId === 'great-game' ? '大博弈中亚历史地理（1797–1921）' : projectId;
  await db
    .prepare('INSERT OR IGNORE INTO projects (project_id, name, era_summary) VALUES (?, ?, ?)')
    .bind(projectId, name, '')
    .run();
  return name;
}

async function recordRevision(
  db: D1DatabaseLike,
  projectId: string,
  entityType: 'place' | 'source' | 'route',
  entityId: string,
  revisionNo: number,
  diff: Record<string, unknown>,
): Promise<void> {
  if (Object.keys(diff).length === 0) return;
  await db
    .prepare(
      'INSERT INTO revisions (revision_id, project_id, entity_type, entity_id, revision_no, diff_json) VALUES (?, ?, ?, ?, ?, ?)',
    )
    .bind(makeId('rev'), projectId, entityType, entityId, revisionNo, JSON.stringify(diff))
    .run();

  // Q18.03 rolling retention: keep latest 20 revisions per entity
  await db
    .prepare(
      `DELETE FROM revisions
       WHERE project_id = ? AND entity_type = ? AND entity_id = ?
         AND revision_id NOT IN (
           SELECT revision_id FROM revisions
           WHERE project_id = ? AND entity_type = ? AND entity_id = ?
           ORDER BY revision_no DESC, created_at DESC
           LIMIT 20
         )`,
    )
    .bind(projectId, entityType, entityId, projectId, entityType, entityId)
    .run();
}

async function loadSnapshot(db: D1DatabaseLike, projectId: string): Promise<AuthoringSnapshot> {
  const projectName = await ensureProjectExists(db, projectId);

  const [placeRes, sourceRes, routeRes, stopRes, citRes] = await Promise.all([
    db
      .prepare('SELECT * FROM places WHERE project_id = ? AND deleted_at IS NULL ORDER BY created_at ASC, name ASC')
      .bind(projectId)
      .all<PlaceRow>(),
    db
      .prepare('SELECT * FROM sources WHERE project_id = ? AND deleted_at IS NULL ORDER BY year ASC, title ASC')
      .bind(projectId)
      .all<SourceRow>(),
    db
      .prepare('SELECT * FROM routes WHERE project_id = ? AND deleted_at IS NULL ORDER BY start_year ASC, created_at DESC')
      .bind(projectId)
      .all<RouteRow>(),
    db
      .prepare(
        `SELECT rs.* FROM route_stops rs
         INNER JOIN routes r ON r.route_uid = rs.route_uid
         WHERE rs.project_id = ? AND r.deleted_at IS NULL
         ORDER BY rs.route_uid ASC, rs.stop_order ASC`,
      )
      .bind(projectId)
      .all<StopRow>(),
    db
      .prepare(
        `SELECT c.*, s.title AS source_title FROM citations c
         INNER JOIN sources s ON s.source_id = c.source_id
         WHERE c.project_id = ? AND s.deleted_at IS NULL
         ORDER BY c.created_at ASC`,
      )
      .bind(projectId)
      .all<CitationRow>(),
  ]);

  // Count active references per place and per source
  const placeRefCounts = new Map<string, number>();
  for (const s of stopRes.results) {
    placeRefCounts.set(s.place_id, (placeRefCounts.get(s.place_id) ?? 0) + 1);
  }
  const sourceRefCounts = new Map<string, number>();
  for (const c of citRes.results) {
    sourceRefCounts.set(c.source_id, (sourceRefCounts.get(c.source_id) ?? 0) + 1);
    if (c.target_type === 'place') {
      placeRefCounts.set(c.target_id, (placeRefCounts.get(c.target_id) ?? 0) + 1);
    }
  }

  const places: AuthoringPlace[] = placeRes.results.map((r) => ({
    placeId: r.place_id,
    projectId: r.project_id,
    name: r.name,
    nameEn: r.name_en,
    nameRu: r.name_ru,
    aliases: safeParseArray(r.aliases_json),
    coordinates: r.lon !== null && r.lat !== null ? ([r.lon, r.lat] as const) : null,
    unlocatedReason: r.unlocated_reason,
    unknownFlags: safeParseArray(r.unknown_flags_json),
    notes: r.notes,
    revision: r.revision,
    referenceCount: placeRefCounts.get(r.place_id) ?? 0,
  }));

  const placesById = new Map<string, PlaceEntity>(places.map((p) => [p.placeId, p]));

  const sources: AuthoringSource[] = sourceRes.results.map((r) => ({
    sourceId: r.source_id,
    projectId: r.project_id,
    title: r.title,
    author: r.author,
    year: r.year,
    edition: r.edition,
    url: r.url,
    notes: r.notes,
    revision: r.revision,
    referenceCount: sourceRefCounts.get(r.source_id) ?? 0,
  }));

  const stopsByRoute = new Map<string, AuthoringStop[]>();
  for (const s of stopRes.results) {
    const place = placesById.get(s.place_id);
    const list = stopsByRoute.get(s.route_uid) ?? [];
    list.push({
      stopId: s.stop_id,
      routeUid: s.route_uid,
      stopOrder: s.stop_order,
      placeId: s.place_id,
      placeName: place?.name ?? s.place_id,
      rawCoords: s.raw_lon !== null && s.raw_lat !== null ? ([s.raw_lon, s.raw_lat] as const) : null,
      arrivalDateRaw: s.arrival_date_raw,
      eventsText: s.events_text,
    });
    stopsByRoute.set(s.route_uid, list);
  }

  const routes: AuthoringRoute[] = routeRes.results.map((r) => {
    const stops = stopsByRoute.get(r.route_uid) ?? [];
    const customGeometry =
      r.geometry_source === 'custom_override' ? safeParseGeometry(r.custom_geometry_json) : null;
    const builderStops: RouteStop[] = stops.map((s) => ({
      routeUid: s.routeUid,
      stopOrder: s.stopOrder,
      placeId: s.placeId,
      placeName: s.placeName,
      arrivalDateRaw: s.arrivalDateRaw,
      eventsText: s.eventsText,
      references: [],
    }));
    const derived = deriveRouteGeometryFromStops(builderStops, placesById, customGeometry);

    return {
      routeUid: r.route_uid,
      projectId: r.project_id,
      name: r.name,
      nameEn: r.name_en,
      nameRu: r.name_ru,
      actor: r.actor,
      legacyType: r.legacy_type,
      startYear: r.start_year,
      endYear: r.end_year,
      startDateRaw: r.start_date_raw,
      endDateRaw: r.end_date_raw,
      connectionText: r.connection_text,
      eventsText: r.events_text,
      geometrySource: derived.geometrySource,
      customGeometry,
      derivedGeometry: derived.geometry,
      isDrawablePolyline: derived.isDrawablePolyline,
      needsGeometryReview: r.needs_geometry_review === 1,
      revision: r.revision,
      stops,
    };
  });

  const citations: AuthoringCitation[] = citRes.results.map((c) => ({
    citationId: c.citation_id,
    projectId: c.project_id,
    targetType: c.target_type as CitationTargetType,
    targetId: c.target_id,
    targetField: c.target_field,
    sourceId: c.source_id,
    sourceTitle: c.source_title,
    locator: c.locator,
    quoteText: c.quote_text,
    stance: c.stance as CitationStance,
    dedupeHash: c.dedupe_hash,
  }));

  return { projectId, projectName, places, sources, routes, citations };
}

export function createAuthoringApp(getDb: (env: unknown) => Promise<D1DatabaseLike> | D1DatabaseLike) {
  const app = new Hono();

  app.get('/api/health', (c) => c.json({ ok: true, mode: 'local-d1' }));

  app.get('/api/projects/:projectId/snapshot', async (c) => {
    const db = await getDb(c.env);
    const snapshot = await loadSnapshot(db, c.req.param('projectId'));
    return c.json(snapshot);
  });

  app.get('/api/projects/:projectId/export.json', async (c) => {
    const db = await getDb(c.env);
    const snapshot = await loadSnapshot(db, c.req.param('projectId'));
    c.header('Content-Disposition', `attachment; filename="${snapshot.projectId}-authoring-backup.json"`);
    return c.json({
      exportedAt: new Date().toISOString(),
      schemaVersion: 'slice-b-v1',
      ...snapshot,
    });
  });

  app.get('/api/projects/:projectId/places/search', async (c) => {
    const db = await getDb(c.env);
    const projectId = c.req.param('projectId');
    const q = c.req.query('q') ?? '';
    const snapshot = await loadSnapshot(db, projectId);
    const match = matchPlaceCandidates(q, snapshot.places);
    return c.json(match);
  });

  app.post('/api/projects/:projectId/places', async (c) => {
    const db = await getDb(c.env);
    const projectId = c.req.param('projectId');
    await ensureProjectExists(db, projectId);

    const body = (await c.req.json()) as {
      name?: string;
      nameEn?: string | null;
      nameRu?: string | null;
      aliases?: string[];
      coordinates?: GeoPosition | null;
      unlocatedReason?: string | null;
      unknownFlags?: string[];
      notes?: string;
    };

    const name = body.name?.trim() ?? '';
    if (!name) {
      return c.json({ error: '地点名称不能为空' }, 400);
    }

    let lon: number | null = null;
    let lat: number | null = null;
    if (body.coordinates !== undefined && body.coordinates !== null) {
      if (!isValidCoords(body.coordinates)) {
        return c.json({ error: '经纬度格式无效，需为 [经度, 纬度]（WGS 84）' }, 400);
      }
      [lon, lat] = body.coordinates;
    }

    const placeId = makeId('pl');
    const aliases = Array.isArray(body.aliases)
      ? body.aliases.map((a) => a.trim()).filter(Boolean)
      : [];
    const unknownFlags = Array.isArray(body.unknownFlags)
      ? body.unknownFlags.map((f) => f.trim()).filter(Boolean)
      : [];
    const unlocatedReason = lon === null ? (body.unlocatedReason ?? '待补坐标') : null;

    const place: AuthoringPlace = {
      placeId,
      projectId,
      name,
      nameEn: body.nameEn?.trim() || null,
      nameRu: body.nameRu?.trim() || null,
      aliases,
      coordinates: lon !== null && lat !== null ? [lon, lat] : null,
      unlocatedReason,
      unknownFlags,
      notes: body.notes?.trim() ?? '',
      revision: 1,
      referenceCount: 0,
    };

    await db
      .prepare(
        `INSERT INTO places
         (place_id, project_id, name, name_en, name_ru, aliases_json, lon, lat, unlocated_reason, unknown_flags_json, notes, revision)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      )
      .bind(
        placeId,
        projectId,
        name,
        place.nameEn,
        place.nameRu,
        JSON.stringify(aliases),
        lon,
        lat,
        unlocatedReason,
        JSON.stringify(unknownFlags),
        place.notes,
      )
      .run();

    return c.json({ place }, 201);
  });

  app.patch('/api/projects/:projectId/places/:placeId', async (c) => {
    const db = await getDb(c.env);
    const projectId = c.req.param('projectId');
    const placeId = c.req.param('placeId');

    const existing = await db
      .prepare('SELECT * FROM places WHERE project_id = ? AND place_id = ? AND deleted_at IS NULL')
      .bind(projectId, placeId)
      .first<PlaceRow>();

    if (!existing) {
      return c.json({ error: '未找到该地点记录' }, 404);
    }

    const body = (await c.req.json()) as {
      name?: string;
      nameEn?: string | null;
      nameRu?: string | null;
      aliases?: string[];
      coordinates?: GeoPosition | null;
      unlocatedReason?: string | null;
      unknownFlags?: string[];
      notes?: string;
      expectedRevision?: number;
    };

    if (body.expectedRevision !== undefined && body.expectedRevision !== existing.revision) {
      return c.json(
        {
          conflict: true,
          message: '这条地点记录刚才已被更新，请刷新核对后再保存。',
          currentRevision: existing.revision,
        },
        409,
      );
    }

    const nextName = body.name !== undefined ? body.name.trim() : existing.name;
    if (!nextName) {
      return c.json({ error: '地点名称不能为空' }, 400);
    }

    let nextLon = existing.lon;
    let nextLat = existing.lat;
    if (body.coordinates !== undefined) {
      if (body.coordinates === null) {
        nextLon = null;
        nextLat = null;
      } else {
        if (!isValidCoords(body.coordinates)) {
          return c.json({ error: '经纬度格式无效，需为 [经度, 纬度]（WGS 84）' }, 400);
        }
        [nextLon, nextLat] = body.coordinates;
      }
    }

    const nextNameEn = body.nameEn !== undefined ? body.nameEn?.trim() || null : existing.name_en;
    const nextNameRu = body.nameRu !== undefined ? body.nameRu?.trim() || null : existing.name_ru;
    const nextAliases =
      body.aliases !== undefined
        ? body.aliases.map((a) => a.trim()).filter(Boolean)
        : safeParseArray(existing.aliases_json);
    const nextUnknownFlags =
      body.unknownFlags !== undefined
        ? body.unknownFlags.map((f) => f.trim()).filter(Boolean)
        : safeParseArray(existing.unknown_flags_json);
    const nextNotes = body.notes !== undefined ? body.notes.trim() : existing.notes;
    const nextUnlocatedReason =
      nextLon === null ? (body.unlocatedReason ?? existing.unlocated_reason ?? '待补坐标') : null;

    const coordsChanged = nextLon !== existing.lon || nextLat !== existing.lat;
    const nextRevision = existing.revision + 1;

    const diff = computeFieldDiff(
      {
        name: existing.name,
        nameEn: existing.name_en,
        nameRu: existing.name_ru,
        aliases: safeParseArray(existing.aliases_json),
        lon: existing.lon,
        lat: existing.lat,
        notes: existing.notes,
        unknownFlags: safeParseArray(existing.unknown_flags_json),
      },
      {
        name: nextName,
        nameEn: nextNameEn,
        nameRu: nextNameRu,
        aliases: nextAliases,
        lon: nextLon,
        lat: nextLat,
        notes: nextNotes,
        unknownFlags: nextUnknownFlags,
      },
    );

    await db
      .prepare(
        `UPDATE places
         SET name = ?, name_en = ?, name_ru = ?, aliases_json = ?, lon = ?, lat = ?,
             unlocated_reason = ?, unknown_flags_json = ?, notes = ?, revision = ?, updated_at = datetime('now')
         WHERE project_id = ? AND place_id = ?`,
      )
      .bind(
        nextName,
        nextNameEn,
        nextNameRu,
        JSON.stringify(nextAliases),
        nextLon,
        nextLat,
        nextUnlocatedReason,
        JSON.stringify(nextUnknownFlags),
        nextNotes,
        nextRevision,
        projectId,
        placeId,
      )
      .run();

    await recordRevision(db, projectId, 'place', placeId, nextRevision, diff);

    // Q19.02 layered coordinate cascade:
    // - derived_from_stops routes recalculate automatically from place coordinates
    // - custom_override routes are NEVER overwritten; only flagged needs_geometry_review = 1
    // - route_stops.raw_lon / raw_lat are NEVER modified
    const autoUpdatedRoutes: { routeUid: string; name: string }[] = [];
    const reviewNeededRoutes: { routeUid: string; name: string }[] = [];

    if (coordsChanged) {
      const affected = await db
        .prepare(
          `SELECT DISTINCT r.route_uid, r.name, r.geometry_source
           FROM routes r
           INNER JOIN route_stops rs ON rs.route_uid = r.route_uid
           WHERE r.project_id = ? AND r.deleted_at IS NULL AND rs.place_id = ?`,
        )
        .bind(projectId, placeId)
        .all<{ route_uid: string; name: string; geometry_source: string }>();

      for (const row of affected.results) {
        if (row.geometry_source === 'custom_override') {
          await db
            .prepare("UPDATE routes SET needs_geometry_review = 1, updated_at = datetime('now') WHERE route_uid = ?")
            .bind(row.route_uid)
            .run();
          reviewNeededRoutes.push({ routeUid: row.route_uid, name: row.name });
        } else {
          autoUpdatedRoutes.push({ routeUid: row.route_uid, name: row.name });
        }
      }
    }

    const impact: PlaceUpdateImpact = { autoUpdatedRoutes, reviewNeededRoutes };
    const snapshot = await loadSnapshot(db, projectId);
    const updated = snapshot.places.find((p) => p.placeId === placeId);

    return c.json({ place: updated, impact });
  });

  app.get('/api/projects/:projectId/places/:placeId/references', async (c) => {
    const db = await getDb(c.env);
    const projectId = c.req.param('projectId');
    const placeId = c.req.param('placeId');

    const [stopsRes, citsRes] = await Promise.all([
      db
        .prepare(
          `SELECT rs.stop_id, rs.route_uid, rs.stop_order, rs.raw_lon, rs.raw_lat, rs.arrival_date_raw, r.name AS route_name
           FROM route_stops rs
           INNER JOIN routes r ON r.route_uid = rs.route_uid
           WHERE rs.project_id = ? AND rs.place_id = ? AND r.deleted_at IS NULL
           ORDER BY r.start_year ASC, rs.stop_order ASC`,
        )
        .bind(projectId, placeId)
        .all<{
          stop_id: string;
          route_uid: string;
          stop_order: number;
          raw_lon: number | null;
          raw_lat: number | null;
          arrival_date_raw: string | null;
          route_name: string;
        }>(),
      db
        .prepare(
          `SELECT c.citation_id, c.target_field, c.locator, s.title AS source_title
           FROM citations c
           INNER JOIN sources s ON s.source_id = c.source_id
           WHERE c.project_id = ? AND c.target_type = 'place' AND c.target_id = ? AND s.deleted_at IS NULL`,
        )
        .bind(projectId, placeId)
        .all<{
          citation_id: string;
          target_field: string;
          locator: string;
          source_title: string;
        }>(),
    ]);

    const references: PlaceReferenceItem[] = [
      ...stopsRes.results.map((s) => ({
        kind: 'route_stop' as const,
        id: s.stop_id,
        routeUid: s.route_uid,
        routeName: s.route_name,
        stopOrder: s.stop_order,
        rawCoords: s.raw_lon !== null && s.raw_lat !== null ? ([s.raw_lon, s.raw_lat] as const) : null,
        arrivalDateRaw: s.arrival_date_raw,
        summary: `路线《${s.route_name}》第 ${s.stop_order} 站${s.arrival_date_raw ? `（${s.arrival_date_raw}）` : ''}`,
      })),
      ...citsRes.results.map((cit) => ({
        kind: 'citation' as const,
        id: cit.citation_id,
        summary: `出处《${cit.source_title}》${cit.locator ? `（${cit.locator}）` : ''}${cit.target_field ? ` · 字段 ${cit.target_field}` : ''}`,
      })),
    ];

    return c.json({ placeId, referenceCount: references.length, references });
  });

  app.delete('/api/projects/:projectId/places/:placeId', async (c) => {
    const db = await getDb(c.env);
    const projectId = c.req.param('projectId');
    const placeId = c.req.param('placeId');

    const existing = await db
      .prepare('SELECT place_id, name FROM places WHERE project_id = ? AND place_id = ? AND deleted_at IS NULL')
      .bind(projectId, placeId)
      .first<{ place_id: string; name: string }>();

    if (!existing) {
      return c.json({ error: '未找到该地点记录' }, 404);
    }

    const [stopsRes, citsRes] = await Promise.all([
      db
        .prepare(
          `SELECT rs.stop_id, rs.route_uid, rs.stop_order, r.name AS route_name
           FROM route_stops rs
           INNER JOIN routes r ON r.route_uid = rs.route_uid
           WHERE rs.project_id = ? AND rs.place_id = ? AND r.deleted_at IS NULL`,
        )
        .bind(projectId, placeId)
        .all<{ stop_id: string; route_uid: string; stop_order: number; route_name: string }>(),
      db
        .prepare(
          `SELECT c.citation_id, c.locator, s.title AS source_title
           FROM citations c
           INNER JOIN sources s ON s.source_id = c.source_id
           WHERE c.project_id = ? AND c.target_type = 'place' AND c.target_id = ? AND s.deleted_at IS NULL`,
        )
        .bind(projectId, placeId)
        .all<{ citation_id: string; locator: string; source_title: string }>(),
    ]);

    const references: PlaceReferenceItem[] = [
      ...stopsRes.results.map((s) => ({
        kind: 'route_stop' as const,
        id: s.stop_id,
        routeUid: s.route_uid,
        routeName: s.route_name,
        stopOrder: s.stop_order,
        summary: `路线《${s.route_name}》第 ${s.stop_order} 站`,
      })),
      ...citsRes.results.map((cit) => ({
        kind: 'citation' as const,
        id: cit.citation_id,
        summary: `出处《${cit.source_title}》${cit.locator ? `（${cit.locator}）` : ''}`,
      })),
    ];

    // Q19.02 friendly delete-reference protection
    if (references.length > 0) {
      const blocked: DeleteBlockedResponse = {
        blocked: true,
        message: `「${existing.name}」目前正被 ${references.length} 处路线或出处引用，为防误删已暂缓删除。请先查看下方关联记录并解除或替换关联。`,
        referenceCount: references.length,
        references,
      };
      return c.json(blocked, 409);
    }

    await db
      .prepare("UPDATE places SET deleted_at = datetime('now'), updated_at = datetime('now') WHERE project_id = ? AND place_id = ?")
      .bind(projectId, placeId)
      .run();

    return c.json({ deleted: true, placeId });
  });

  app.post('/api/projects/:projectId/sources', async (c) => {
    const db = await getDb(c.env);
    const projectId = c.req.param('projectId');
    await ensureProjectExists(db, projectId);

    const body = (await c.req.json()) as {
      title?: string;
      author?: string;
      year?: string;
      edition?: string;
      url?: string | null;
      notes?: string;
    };

    const title = body.title?.trim() ?? '';
    if (!title) {
      return c.json({ error: '书目或档案标题不能为空' }, 400);
    }

    const sourceId = makeId('src');
    await db
      .prepare(
        `INSERT INTO sources (source_id, project_id, title, author, year, edition, url, notes, revision)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      )
      .bind(
        sourceId,
        projectId,
        title,
        body.author?.trim() ?? '',
        body.year?.trim() ?? '',
        body.edition?.trim() ?? '',
        body.url?.trim() || null,
        body.notes?.trim() ?? '',
      )
      .run();

    const snapshot = await loadSnapshot(db, projectId);
    const created = snapshot.sources.find((s) => s.sourceId === sourceId);
    return c.json({ source: created }, 201);
  });

  app.delete('/api/projects/:projectId/sources/:sourceId', async (c) => {
    const db = await getDb(c.env);
    const projectId = c.req.param('projectId');
    const sourceId = c.req.param('sourceId');

    const existing = await db
      .prepare('SELECT source_id, title FROM sources WHERE project_id = ? AND source_id = ? AND deleted_at IS NULL')
      .bind(projectId, sourceId)
      .first<{ source_id: string; title: string }>();

    if (!existing) {
      return c.json({ error: '未找到该书目记录' }, 404);
    }

    const cits = await db
      .prepare('SELECT citation_id, target_type, target_id, locator FROM citations WHERE project_id = ? AND source_id = ?')
      .bind(projectId, sourceId)
      .all<{ citation_id: string; target_type: string; target_id: string; locator: string }>();

    if (cits.results.length > 0) {
      const blocked: DeleteBlockedResponse = {
        blocked: true,
        message: `《${existing.title}》目前被 ${cits.results.length} 条出处引用，暂不可直接删除。请先解除相关出处挂接。`,
        referenceCount: cits.results.length,
        references: cits.results.map((cit) => ({
          kind: 'citation',
          id: cit.citation_id,
          summary: `${cit.target_type} (${cit.target_id})${cit.locator ? ` · ${cit.locator}` : ''}`,
        })),
      };
      return c.json(blocked, 409);
    }

    await db
      .prepare("UPDATE sources SET deleted_at = datetime('now'), updated_at = datetime('now') WHERE project_id = ? AND source_id = ?")
      .bind(projectId, sourceId)
      .run();

    return c.json({ deleted: true, sourceId });
  });

  app.post('/api/projects/:projectId/routes', async (c) => {
    const db = await getDb(c.env);
    const projectId = c.req.param('projectId');
    await ensureProjectExists(db, projectId);

    const body = (await c.req.json()) as {
      name?: string;
      nameEn?: string | null;
      nameRu?: string | null;
      actor?: string;
      legacyType?: string;
      startYear?: number | null;
      endYear?: number | null;
      startDateRaw?: string | null;
      endDateRaw?: string | null;
      connectionText?: string;
      eventsText?: string;
      customGeometry?: GeoGeometry;
      stops?: Array<{
        placeId: string;
        rawCoords?: GeoPosition | null;
        arrivalDateRaw?: string | null;
        eventsText?: string;
      }>;
    };

    const name = body.name?.trim() ?? '';
    if (!name) {
      return c.json({ error: '路线名称不能为空' }, 400);
    }

    const stops = Array.isArray(body.stops) ? body.stops : [];
    for (const [index, stop] of stops.entries()) {
      if (stop?.rawCoords != null && !isValidCoords(stop.rawCoords)) {
        return c.json({ error: `第 ${index + 1} 站的原坐标无效，需为 [经度, 纬度]（WGS 84）` }, 400);
      }
    }

    const routeUid = makeId('rt');
    const geometrySource = body.customGeometry ? 'custom_override' : 'derived_from_stops';

    await db
      .prepare(
        `INSERT INTO routes
         (route_uid, project_id, name, name_en, name_ru, actor, legacy_type, start_year, end_year,
          start_date_raw, end_date_raw, connection_text, events_text, geometry_source, custom_geometry_json, needs_geometry_review, revision)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1)`,
      )
      .bind(
        routeUid,
        projectId,
        name,
        body.nameEn?.trim() || null,
        body.nameRu?.trim() || null,
        body.actor?.trim() || 'Draft',
        body.legacyType?.trim() || 'actual',
        body.startYear ?? null,
        body.endYear ?? null,
        body.startDateRaw?.trim() || null,
        body.endDateRaw?.trim() || null,
        body.connectionText?.trim() ?? '',
        body.eventsText?.trim() ?? '',
        geometrySource,
        body.customGeometry ? JSON.stringify(body.customGeometry) : null,
      )
      .run();

    for (let i = 0; i < stops.length; i++) {
      const stop = stops[i];
      if (!stop?.placeId) continue;
      const [rawLon, rawLat] = stop.rawCoords ?? [null, null];
      await db
        .prepare(
          `INSERT INTO route_stops
           (stop_id, route_uid, project_id, stop_order, place_id, raw_lon, raw_lat, arrival_date_raw, events_text)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          makeId('st'),
          routeUid,
          projectId,
          i + 1,
          stop.placeId,
          rawLon,
          rawLat,
          stop.arrivalDateRaw?.trim() || null,
          stop.eventsText?.trim() ?? '',
        )
        .run();
    }

    const snapshot = await loadSnapshot(db, projectId);
    const created = snapshot.routes.find((r) => r.routeUid === routeUid);
    return c.json({ route: created }, 201);
  });

  app.delete('/api/projects/:projectId/routes/:routeUid', async (c) => {
    const db = await getDb(c.env);
    const projectId = c.req.param('projectId');
    const routeUid = c.req.param('routeUid');

    await db
      .prepare("UPDATE routes SET deleted_at = datetime('now'), updated_at = datetime('now') WHERE project_id = ? AND route_uid = ?")
      .bind(projectId, routeUid)
      .run();

    return c.json({ deleted: true, routeUid });
  });

  app.post('/api/projects/:projectId/citations', async (c) => {
    const db = await getDb(c.env);
    const projectId = c.req.param('projectId');

    const body = (await c.req.json()) as {
      targetType?: CitationTargetType;
      targetId?: string;
      targetField?: string;
      sourceId?: string;
      locator?: string;
      quoteText?: string;
      stance?: CitationStance;
    };

    if (!body.targetType || !body.targetId?.trim() || !body.sourceId?.trim()) {
      return c.json({ error: '请同时指定引用对象与来源书目' }, 400);
    }

    const targetField = body.targetField?.trim() ?? '';
    const locator = body.locator?.trim() ?? '';
    const stance: CitationStance = body.stance ?? 'supporting';
    const dedupeHash = computeCitationDedupeHash({
      targetType: body.targetType,
      targetId: body.targetId,
      targetField,
      sourceId: body.sourceId,
      locator,
      stance,
    });

    const existing = await db
      .prepare('SELECT citation_id FROM citations WHERE project_id = ? AND dedupe_hash = ?')
      .bind(projectId, dedupeHash)
      .first<{ citation_id: string }>();

    if (existing) {
      const snapshot = await loadSnapshot(db, projectId);
      const cit = snapshot.citations.find((x) => x.citationId === existing.citation_id);
      return c.json({ citation: cit, deduplicated: true }, 200);
    }

    const citationId = makeId('cit');
    await db
      .prepare(
        `INSERT INTO citations
         (citation_id, project_id, target_type, target_id, target_field, source_id, locator, quote_text, stance, dedupe_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        citationId,
        projectId,
        body.targetType,
        body.targetId.trim(),
        targetField,
        body.sourceId.trim(),
        locator,
        body.quoteText?.trim() ?? '',
        stance,
        dedupeHash,
      )
      .run();

    const snapshot = await loadSnapshot(db, projectId);
    const created = snapshot.citations.find((x) => x.citationId === citationId);
    return c.json({ citation: created, deduplicated: false }, 201);
  });

  app.delete('/api/projects/:projectId/citations/:citationId', async (c) => {
    const db = await getDb(c.env);
    const projectId = c.req.param('projectId');
    const citationId = c.req.param('citationId');

    await db
      .prepare('DELETE FROM citations WHERE project_id = ? AND citation_id = ?')
      .bind(projectId, citationId)
      .run();

    return c.json({ deleted: true, citationId });
  });

  return app;
}
