import { createReadStream, lstatSync, realpathSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createDraftMiddleware } from './draft-store.mjs';

const mime = new Map(Object.entries({
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg',
  jpeg: 'image/jpeg', svg: 'image/svg+xml', ico: 'image/x-icon', woff2: 'font/woff2',
}));

function serveStatic(req, res, dist) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  try {
    const raw = decodeURIComponent(req.url.split('?')[0]);
    const path = raw === '/' ? '/index.html' : raw;
    if (!path.startsWith('/') || /[\\:\0]/.test(path) ||
        path.slice(1).split('/').some((part) => !part || part.startsWith('.'))) {
      res.writeHead(404).end();
      return;
    }
    const absolute = realpathSync(join(dist, path.slice(1)));
    const type = mime.get(absolute.split('.').at(-1).toLowerCase());
    if (!absolute.startsWith(dist + sep) || !type) {
      res.writeHead(404).end();
      return;
    }
    const info = statSync(absolute);
    if (!info.isFile()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      'Content-Type': type, 'Content-Length': info.size,
      'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache',
    });
    if (req.method === 'HEAD') res.end();
    else {
      const stream = createReadStream(absolute);
      res.on('close', () => stream.destroy());
      stream.on('error', () => res.destroy()).pipe(res);
    }
  } catch {
    res.writeHead(404).end();
  }
}

export function createCaseServer(rootDir) {
  const dist = join(realpathSync(rootDir), 'dist');
  if (!lstatSync(dist, { throwIfNoEntry: false })?.isDirectory() ||
      !lstatSync(join(dist, 'index.html'), { throwIfNoEntry: false })?.isFile()) {
    throw new Error('未找到 dist/index.html，请先构建案例或解压完整离线包。');
  }
  const middleware = createDraftMiddleware(rootDir);
  return createServer((req, res) => middleware(req, res, () => serveStatic(req, res, dist)));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const server = createCaseServer(fileURLToPath(new URL('../', import.meta.url)));
    server.on('error', (error) => {
      console.error(error.code === 'EADDRINUSE' ? '5181 端口已占用，请先关闭旧服务。' : error.message);
      process.exitCode = 1;
    });
    server.listen(5181, '127.0.0.1', () => console.log('珠峰北坡  http://127.0.0.1:5181/'));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
