import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { D1DatabaseLike, D1PreparedStatementLike } from './db-types.js';

function createPreparedStatement(
  sqlite: DatabaseSync,
  query: string,
  params: readonly SQLInputValue[] = [],
): D1PreparedStatementLike {
  return {
    bind(...values: unknown[]) {
      return createPreparedStatement(sqlite, query, values as SQLInputValue[]);
    },
    async first<T = Record<string, unknown>>(colName?: string): Promise<T | null> {
      const stmt = sqlite.prepare(query);
      const row = stmt.get(...params) as Record<string, unknown> | undefined;
      if (!row) return null;
      if (colName !== undefined) {
        return (row[colName] as T | undefined) ?? null;
      }
      return row as T;
    },
    async all<T = Record<string, unknown>>(): Promise<{ results: T[] }> {
      const stmt = sqlite.prepare(query);
      const rows = stmt.all(...params) as T[];
      return { results: rows };
    },
    async run(): Promise<{ success: boolean; meta?: Record<string, unknown> }> {
      const stmt = sqlite.prepare(query);
      const info = stmt.run(...params);
      return {
        success: true,
        meta: {
          changes: Number(info.changes),
          last_row_id: Number(info.lastInsertRowid),
        },
      };
    },
  };
}

function wrapSqliteAsD1(sqlite: DatabaseSync): D1DatabaseLike {
  return {
    prepare(query: string) {
      return createPreparedStatement(sqlite, query);
    },
    async batch<T = unknown>(statements: D1PreparedStatementLike[]): Promise<T[]> {
      const results: T[] = [];
      sqlite.exec('BEGIN');
      try {
        for (const stmt of statements) {
          results.push((await stmt.run()) as T);
        }
        sqlite.exec('COMMIT');
        return results;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },
    async exec(query: string) {
      sqlite.exec(query);
      return { success: true };
    },
  };
}

export interface LocalD1Session {
  readonly db: D1DatabaseLike;
  dispose(): Promise<void>;
}

/**
 * Opens a real local SQLite3 database via Node.js built-in `node:sqlite` (`DatabaseSync`),
 * wrapped in the Cloudflare D1 interface and initialized with `migrations/0001_init.sql`.
 * Zero cloud account, zero billing, zero extra binary downloads; shares identical SQLite DDL
 * and queries with Cloudflare Workers D1 (`server/worker.ts` + `wrangler.jsonc`).
 */
export async function openLocalD1(options?: {
  readonly rootDir?: string;
  readonly persistPath?: string | boolean;
}): Promise<LocalD1Session> {
  const rootDir = options?.rootDir ?? process.cwd();
  const dbPath =
    options?.persistPath === false
      ? ':memory:'
      : typeof options?.persistPath === 'string'
        ? resolve(options.persistPath, 'great-game-d1.sqlite')
        : resolve(rootDir, '.local-data/great-game-d1.sqlite');

  if (dbPath !== ':memory:') {
    mkdirSync(dirname(dbPath), { recursive: true });
  }

  const sqlite = new DatabaseSync(dbPath);
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec('PRAGMA journal_mode = WAL;');

  const sqlPath = resolve(rootDir, 'migrations/0001_init.sql');
  const sql = readFileSync(sqlPath, 'utf8');
  sqlite.exec(sql);

  return {
    db: wrapSqliteAsD1(sqlite),
    async dispose() {
      sqlite.close();
    },
  };
}
