import type {
  AuthoringCitation,
  AuthoringPlace,
  AuthoringRoute,
  AuthoringSnapshot,
  AuthoringSource,
  CitationStance,
  CitationTargetType,
  DeleteBlockedResponse,
  GeoGeometry,
  GeoPosition,
  PlaceMatchResult,
  PlaceReferenceItem,
  PlaceUpdateImpact,
} from '../../shared/index.js';

const BASE = '/api/projects';

async function parseJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  return (text ? JSON.parse(text) : {}) as T;
}

export async function fetchAuthoringSnapshot(projectId: string): Promise<AuthoringSnapshot> {
  const res = await fetch(`${BASE}/${encodeURIComponent(projectId)}/snapshot`);
  if (!res.ok) throw new Error(`加载录入数据失败 (HTTP ${res.status})`);
  return parseJson<AuthoringSnapshot>(res);
}

export async function searchProjectPlaces(projectId: string, query: string): Promise<PlaceMatchResult> {
  const res = await fetch(
    `${BASE}/${encodeURIComponent(projectId)}/places/search?q=${encodeURIComponent(query)}`,
  );
  if (!res.ok) throw new Error(`搜索地点失败 (HTTP ${res.status})`);
  return parseJson<PlaceMatchResult>(res);
}

export async function createProjectPlace(
  projectId: string,
  payload: {
    readonly name: string;
    readonly nameEn?: string | null;
    readonly nameRu?: string | null;
    readonly aliases?: readonly string[];
    readonly coordinates?: GeoPosition | null;
    readonly notes?: string;
  },
): Promise<AuthoringPlace> {
  const res = await fetch(`${BASE}/${encodeURIComponent(projectId)}/places`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ place?: AuthoringPlace; error?: string }>(res);
  if (!res.ok || !data.place) throw new Error(data.error ?? `新建地点失败 (HTTP ${res.status})`);
  return data.place;
}

export async function updateProjectPlace(
  projectId: string,
  placeId: string,
  payload: {
    readonly name?: string;
    readonly nameEn?: string | null;
    readonly nameRu?: string | null;
    readonly aliases?: readonly string[];
    readonly coordinates?: GeoPosition | null;
    readonly notes?: string;
    readonly expectedRevision?: number;
  },
): Promise<{ readonly place: AuthoringPlace; readonly impact: PlaceUpdateImpact }> {
  const res = await fetch(
    `${BASE}/${encodeURIComponent(projectId)}/places/${encodeURIComponent(placeId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  );
  const data = await parseJson<{
    place?: AuthoringPlace;
    impact?: PlaceUpdateImpact;
    error?: string;
    message?: string;
  }>(res);
  if (!res.ok || !data.place || !data.impact) {
    throw new Error(data.message ?? data.error ?? `更新地点失败 (HTTP ${res.status})`);
  }
  return { place: data.place, impact: data.impact };
}

export async function deleteProjectPlace(
  projectId: string,
  placeId: string,
): Promise<{ readonly deleted: true } | DeleteBlockedResponse> {
  const res = await fetch(
    `${BASE}/${encodeURIComponent(projectId)}/places/${encodeURIComponent(placeId)}`,
    { method: 'DELETE' },
  );
  const data = await parseJson<{ deleted?: true; error?: string } & Partial<DeleteBlockedResponse>>(res);
  if (res.status === 409 && data.blocked) {
    return data as DeleteBlockedResponse;
  }
  if (!res.ok) throw new Error(data.error ?? `删除地点失败 (HTTP ${res.status})`);
  return { deleted: true };
}

export async function fetchPlaceReferences(
  projectId: string,
  placeId: string,
): Promise<{ readonly referenceCount: number; readonly references: readonly PlaceReferenceItem[] }> {
  const res = await fetch(
    `${BASE}/${encodeURIComponent(projectId)}/places/${encodeURIComponent(placeId)}/references`,
  );
  if (!res.ok) throw new Error(`查询反向引用失败 (HTTP ${res.status})`);
  return parseJson<{ referenceCount: number; references: PlaceReferenceItem[] }>(res);
}

export async function createProjectSource(
  projectId: string,
  payload: {
    readonly title: string;
    readonly author?: string;
    readonly year?: string;
    readonly edition?: string;
    readonly notes?: string;
  },
): Promise<AuthoringSource> {
  const res = await fetch(`${BASE}/${encodeURIComponent(projectId)}/sources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ source?: AuthoringSource; error?: string }>(res);
  if (!res.ok || !data.source) throw new Error(data.error ?? `新建书目失败 (HTTP ${res.status})`);
  return data.source;
}

export async function createProjectRoute(
  projectId: string,
  payload: {
    readonly name: string;
    readonly startYear?: number | null;
    readonly endYear?: number | null;
    readonly connectionText?: string;
    readonly customGeometry?: GeoGeometry;
    readonly stops: readonly {
      readonly placeId: string;
      readonly rawCoords?: GeoPosition | null;
      readonly arrivalDateRaw?: string | null;
      readonly eventsText?: string;
    }[];
  },
): Promise<AuthoringRoute> {
  const res = await fetch(`${BASE}/${encodeURIComponent(projectId)}/routes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ route?: AuthoringRoute; error?: string }>(res);
  if (!res.ok || !data.route) throw new Error(data.error ?? `保存路线失败 (HTTP ${res.status})`);
  return data.route;
}

export async function deleteProjectRoute(projectId: string, routeUid: string): Promise<void> {
  const res = await fetch(
    `${BASE}/${encodeURIComponent(projectId)}/routes/${encodeURIComponent(routeUid)}`,
    { method: 'DELETE' },
  );
  if (!res.ok) throw new Error(`删除路线失败 (HTTP ${res.status})`);
}

export async function createProjectCitation(
  projectId: string,
  payload: {
    readonly targetType: CitationTargetType;
    readonly targetId: string;
    readonly targetField?: string;
    readonly sourceId: string;
    readonly locator?: string;
    readonly quoteText?: string;
    readonly stance?: CitationStance;
  },
): Promise<{ readonly citation: AuthoringCitation; readonly deduplicated: boolean }> {
  const res = await fetch(`${BASE}/${encodeURIComponent(projectId)}/citations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{
    citation?: AuthoringCitation;
    deduplicated?: boolean;
    error?: string;
  }>(res);
  if (!res.ok || !data.citation) throw new Error(data.error ?? `挂接出处失败 (HTTP ${res.status})`);
  return { citation: data.citation, deduplicated: Boolean(data.deduplicated) };
}

export async function deleteProjectCitation(projectId: string, citationId: string): Promise<void> {
  const res = await fetch(
    `${BASE}/${encodeURIComponent(projectId)}/citations/${encodeURIComponent(citationId)}`,
    { method: 'DELETE' },
  );
  if (!res.ok) throw new Error(`删除出处失败 (HTTP ${res.status})`);
}
