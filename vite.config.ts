import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
// @ts-expect-error baseline-data.mjs is a plain JS module retained for baseline extraction
import { extractBaseline } from './scripts/baseline-data.mjs';

/**
 * Dev-only middleware serving the extracted baseline directly from site/index.html.
 * Keeps derived baseline JSON out of git and out of production `dist/` bundles (ADR-0013).
 */
function devBaselinePlugin(): Plugin {
  let cachedJson: string | null = null;
  return {
    name: 'dev-baseline-endpoint',
    configureServer(server) {
      server.middlewares.use('/__dev/baseline.json', (_req, res) => {
        if (!cachedJson) {
          const html = readFileSync(resolve(process.cwd(), 'site/index.html'), 'utf8');
          const extracted = extractBaseline(html);
          cachedJson = JSON.stringify(extracted);
        }
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(cachedJson);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), devBaselinePlugin()],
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
