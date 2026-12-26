import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { createDraftMiddleware } from './scripts/draft-store.mjs';

const drafts: Plugin = {
  name: 'case01-local-drafts',
  configureServer(server) {
    server.middlewares.use(createDraftMiddleware(server.config.root));
  },
  configurePreviewServer(server) {
    server.middlewares.use(createDraftMiddleware(server.config.root));
  },
};

export default defineConfig({
  plugins: [react(), drafts],
  server: {
    host: '127.0.0.1',
    port: 5181,
    strictPort: true,
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.local-data/**'] },
    watch: { ignored: ['**/.local-data/**'] },
  },
});
