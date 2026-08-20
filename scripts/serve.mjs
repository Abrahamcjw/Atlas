import { createServer } from 'node:http';
import { appendFile, mkdir, readFile, stat } from 'node:fs/promises';
import { dirname, extname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const siteDir = resolve(projectDir, 'site');
const localDataDir = resolve(projectDir, '.local-data');
const port = Number(process.env.PORT || 4173);
const maxCommentBytes = 32 * 1024;

const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

function send(response, status, body, headers = {}) {
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    ...headers
  });
  response.end(body);
}

async function readRequestBody(request) {
  const chunks = [];
  let received = 0;

  for await (const chunk of request) {
    received += chunk.length;
    if (received > maxCommentBytes) {
      throw new Error('Request body is too large.');
    }
    chunks.push(chunk);
  }

  return Buffer.concat(chunks).toString('utf8');
}

async function saveLocalComment(request, response) {
  try {
    const body = JSON.parse(await readRequestBody(request));
    const language = typeof body.language === 'string' ? body.language.slice(0, 16) : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (!message || message.length > 2000) {
      send(response, 400, JSON.stringify({ error: 'Message must be 1-2000 characters.' }), {
        'Content-Type': 'application/json; charset=utf-8'
      });
      return;
    }

    await mkdir(localDataDir, { recursive: true });
    await appendFile(
      resolve(localDataDir, 'comments.ndjson'),
      `${JSON.stringify({ createdAt: new Date().toISOString(), language, message })}\n`,
      'utf8'
    );

    send(response, 201, JSON.stringify({ ok: true }), {
      'Content-Type': 'application/json; charset=utf-8'
    });
  } catch (error) {
    const status = error instanceof SyntaxError || error.message === 'Request body is too large.' ? 400 : 500;
    send(response, status, JSON.stringify({ error: 'Could not save local feedback.' }), {
      'Content-Type': 'application/json; charset=utf-8'
    });
  }
}

async function serveStatic(request, response, pathname) {
  const requested = resolve(siteDir, `.${pathname}`);
  const isSafe = relative(siteDir, requested) && !relative(siteDir, requested).startsWith('..');
  const candidate = isSafe ? requested : resolve(siteDir, 'index.html');

  let filePath = candidate;
  try {
    const info = await stat(candidate);
    if (info.isDirectory()) {
      filePath = resolve(candidate, 'index.html');
    }
  } catch {
    // This is a single-page app. Historic period paths must load the map shell.
    filePath = resolve(siteDir, 'index.html');
  }

  try {
    const content = await readFile(filePath);
    const type = mimeTypes[extname(filePath).toLowerCase()] || 'application/octet-stream';
    response.writeHead(200, { 'Cache-Control': 'no-store', 'Content-Type': type });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch {
    send(response, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
  }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);

  if (url.pathname === '/rest/v1/comments') {
    if (request.method !== 'POST') {
      send(response, 405, 'Method not allowed', { Allow: 'POST' });
      return;
    }
    await saveLocalComment(request, response);
    return;
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    send(response, 405, 'Method not allowed', { Allow: 'GET, HEAD, POST' });
    return;
  }

  await serveStatic(request, response, decodeURIComponent(url.pathname));
});

server.listen(port, () => {
  console.log(`Great Game rebuild is running at http://localhost:${port}`);
  console.log('Local feedback is stored in .local-data/comments.ndjson (gitignored).');
});
