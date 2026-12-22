import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { IncomingMessage } from 'node:http';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
// @ts-expect-error baseline-data.mjs is a plain JS module retained for baseline extraction
import { extractBaseline } from './scripts/baseline-data.mjs';
import { createAuthoringApp } from './server/app.js';
import { openLocalD1, type LocalD1Session } from './server/local-d1.js';

function readNodeRequestBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolveBody, rejectBody) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer | string) => {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    });
    req.on('end', () => resolveBody(Buffer.concat(chunks)));
    req.on('error', rejectBody);
  });
}

/**
 * Dev-only middleware serving:
 * 1. `/__dev/baseline.json` — extracted directly from `site/index.html` (ADR-0013)
 * 2. `/api/*` — local Hono + Wrangler D1 SQLite authoring API (Q18.01, zero cloud account)
 */
function devLocalBackendPlugin(): Plugin {
  let cachedJson: string | null = null;
  let d1Promise: Promise<LocalD1Session> | null = null;

  const getSession = () => {
    if (!d1Promise) {
      d1Promise = openLocalD1({ rootDir: process.cwd(), persistPath: true });
    }
    return d1Promise;
  };

  const apiApp = createAuthoringApp(async () => (await getSession()).db);

  return {
    name: 'dev-local-backend',
    configureServer(server) {
      server.httpServer?.once('close', () => {
        if (d1Promise) {
          void d1Promise.then((s) => s.dispose());
          d1Promise = null;
        }
      });

      server.middlewares.use('/__dev/baseline.json', (_req, res) => {
        if (!cachedJson) {
          const html = readFileSync(resolve(process.cwd(), 'site/index.html'), 'utf8');
          const extracted = extractBaseline(html);
          cachedJson = JSON.stringify(extracted);
        }
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(cachedJson);
      });

      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) {
          next();
          return;
        }
        try {
          const method = req.method ?? 'GET';
          const origin = `http://${req.headers.host ?? '127.0.0.1:5179'}`;
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) {
            if (typeof v === 'string') headers.set(k, v);
            else if (Array.isArray(v)) headers.set(k, v.join(', '));
          }
          const hasBody = method !== 'GET' && method !== 'HEAD';
          const rawBody = hasBody ? await readNodeRequestBody(req) : undefined;
          const webReq = new Request(new URL(req.url, origin), {
            method,
            headers,
            ...(rawBody ? { body: new Uint8Array(rawBody) } : {}),
          });
          const webRes = await apiApp.fetch(webReq);
          res.statusCode = webRes.status;
          webRes.headers.forEach((value, key) => {
            res.setHeader(key, value);
          });
          const buf = Buffer.from(await webRes.arrayBuffer());
          res.end(buf);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), devLocalBackendPlugin()],
  // MapLibre 按模块地址查找同目录的 Worker。开发预打包会改变该地址。
  optimizeDeps: { exclude: ['maplibre-gl'] },
  server: {
    port: 5179,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true,
  },
});
