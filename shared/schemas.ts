import Ajv2020 from 'ajv/dist/2020.js';
import type { HistoricalRecord, ResearchQuery } from './types.js';

const ajv = new Ajv2020({ allErrors: true, strict: true });

export const historicalRecordSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://gis.606935.xyz/schemas/historical-record.v1.json',
  type: 'object',
  additionalProperties: false,
  required: [
    'uid',
    'projectId',
    'kind',
    'source',
    'revision',
    'readable',
    'name',
    'nameEn',
    'actor',
    'legacyType',
    'connectionText',
    'eventsText',
    'figures',
    'figureOccurrences',
    'temporal',
    'geometry',
    'unlocatedReason',
    'isDrawablePolyline',
    'layerId',
    'mapRefTitle',
    'boundaryStyle',
    'parentRouteLegacyId',
    'waypointCandidateVertexIndices',
    'references',
  ],
  properties: {
    uid: { type: 'string', minLength: 1 },
    projectId: { type: 'string', minLength: 1 },
    kind: { enum: ['route', 'marker', 'waypoint', 'global_event', 'boundary'] },
    source: {
      type: 'object',
      additionalProperties: false,
      required: ['snapshot', 'language', 'table', 'index'],
      properties: {
        snapshot: { type: 'string', minLength: 1 },
        language: { enum: ['zh', 'tw', 'en', 'ru'] },
        table: { type: 'string', minLength: 1 },
        index: { type: 'integer', minimum: 0 },
        legacyId: { type: 'string', minLength: 1 },
      },
    },
    revision: { type: 'integer', minimum: 1 },
    readable: { type: 'boolean' },
    name: { type: 'string' },
    nameEn: { type: ['string', 'null'] },
    actor: { type: ['string', 'null'] },
    legacyType: { type: ['string', 'null'] },
    connectionText: { type: 'string' },
    eventsText: { type: 'string' },
    figures: { type: 'array', items: { type: 'string' } },
    figureOccurrences: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['slot', 'name', 'url'],
        properties: {
          slot: { type: 'integer', minimum: 0 },
          name: { type: 'string' },
          url: { type: ['string', 'null'] },
        },
      },
    },
    temporal: {
      type: 'object',
      additionalProperties: false,
      required: ['start', 'end', 'isContinuous'],
      properties: {
        start: { $ref: '#/$defs/parsedDateOrNull' },
        end: { $ref: '#/$defs/parsedDateOrNull' },
        isContinuous: { type: 'boolean' },
      },
    },
    geometry: {
      oneOf: [
        { type: 'null' },
        {
          type: 'object',
          additionalProperties: false,
          required: ['type', 'coordinates'],
          properties: {
            type: { const: 'Point' },
            coordinates: { $ref: '#/$defs/position' },
          },
        },
        {
          type: 'object',
          additionalProperties: false,
          required: ['type', 'coordinates'],
          properties: {
            type: { const: 'LineString' },
            coordinates: { type: 'array', minItems: 2, items: { $ref: '#/$defs/position' } },
          },
        },
        {
          type: 'object',
          additionalProperties: false,
          required: ['type', 'coordinates'],
          properties: {
            type: { const: 'MultiPoint' },
            coordinates: { type: 'array', minItems: 1, items: { $ref: '#/$defs/position' } },
          },
        },
        {
          type: 'object',
          additionalProperties: false,
          required: ['type', 'coordinates'],
          properties: {
            type: { const: 'Polygon' },
            coordinates: {
              type: 'array',
              minItems: 1,
              items: { type: 'array', minItems: 4, items: { $ref: '#/$defs/position' } },
            },
          },
        },
      ],
    },
    unlocatedReason: { type: ['string', 'null'] },
    isDrawablePolyline: { type: 'boolean' },
    layerId: { type: 'string', minLength: 1 },
    mapRefTitle: { type: ['string', 'null'] },
    boundaryStyle: {
      oneOf: [
        { type: 'null' },
        {
          type: 'object',
          additionalProperties: false,
          required: ['color', 'dash', 'fill', 'opacity'],
          properties: {
            color: { type: ['string', 'null'] },
            dash: { type: ['string', 'null'] },
            fill: { type: ['string', 'null'] },
            opacity: { type: ['number', 'null'] },
          },
        },
      ],
    },
    parentRouteLegacyId: { type: ['string', 'null'] },
    waypointCandidateVertexIndices: { type: 'array', items: { type: 'integer', minimum: 0 } },
    references: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['slot', 'text', 'url', 'readable'],
        properties: {
          slot: { type: 'integer', minimum: 0 },
          text: { type: 'string' },
          url: { type: ['string', 'null'] },
          readable: { type: 'boolean' },
        },
      },
    },
  },
  $defs: {
    position: {
      type: 'array',
      prefixItems: [
        { type: 'number', minimum: -180, maximum: 180 },
        { type: 'number', minimum: -90, maximum: 90 },
      ],
      items: false,
      minItems: 2,
      maxItems: 2,
    },
    parsedDateOrNull: {
      oneOf: [
        { type: 'null' },
        {
          type: 'object',
          additionalProperties: false,
          required: ['raw', 'precision', 'minDay', 'maxDay'],
          properties: {
            raw: { type: 'string' },
            precision: { enum: ['year', 'month', 'day', 'unknown'] },
            minDay: { type: ['string', 'null'] },
            maxDay: { type: ['string', 'null'] },
          },
        },
      ],
    },
  },
} as const;

export const researchQuerySchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://gis.606935.xyz/schemas/research-query.v1.json',
  type: 'object',
  additionalProperties: false,
  required: [
    'manualYearRange',
    'selectedPeriodIds',
    'includeUnknownTime',
    'kinds',
    'searchText',
    'includeReferencesInSearch',
    'visibleLayers',
  ],
  properties: {
    manualYearRange: {
      oneOf: [
        { type: 'null' },
        {
          type: 'array',
          prefixItems: [{ type: 'integer' }, { type: 'integer' }],
          items: false,
          minItems: 2,
          maxItems: 2,
        },
      ],
    },
    selectedPeriodIds: { type: 'array', items: { type: 'string', minLength: 1 } },
    includeUnknownTime: { type: 'boolean' },
    kinds: {
      oneOf: [
        { type: 'null' },
        { type: 'array', items: { enum: ['route', 'marker', 'waypoint', 'global_event', 'boundary'] } },
      ],
    },
    searchText: { type: 'string' },
    includeReferencesInSearch: { type: 'boolean' },
    visibleLayers: {
      oneOf: [{ type: 'null' }, { type: 'array', items: { type: 'string', minLength: 1 } }],
    },
  },
} as const;

const validateRecordFn = ajv.compile<HistoricalRecord>(historicalRecordSchema);
const validateQueryFn = ajv.compile<ResearchQuery>(researchQuerySchema);

export interface ValidationOutcome {
  readonly valid: boolean;
  readonly errors: readonly string[];
}

export function validateHistoricalRecord(input: unknown): ValidationOutcome {
  const valid = Boolean(validateRecordFn(input));
  const errors = valid
    ? []
    : (validateRecordFn.errors ?? []).map((e) => `${e.instancePath || '/'} ${e.message ?? 'invalid'}`);
  return { valid, errors };
}

export function validateResearchQuery(input: unknown): ValidationOutcome {
  const valid = Boolean(validateQueryFn(input));
  const errors = valid
    ? []
    : (validateQueryFn.errors ?? []).map((e) => `${e.instancePath || '/'} ${e.message ?? 'invalid'}`);
  return { valid, errors };
}
