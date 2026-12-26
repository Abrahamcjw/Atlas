import { randomUUID } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { validDraft } from './validate.mjs';

const maxBytes = 2 * 1024 * 1024;
const revisionOK = (rev) => Number.isSafeInteger(rev) && rev >= 0 && rev <= Number.MAX_SAFE_INTEGER;
const stat = (path) => lstatSync(path, { throwIfNoEntry: false });
const parse = (bytes) => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));

function send(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(body));
}

function localOrigin(req) {
  const { remoteAddress, localPort } = req.socket;
  if (!['127.0.0.1', '::ffff:127.0.0.1', '::1'].includes(remoteAddress)) return false;
  const host = req.headers.host;
  if (!['127.0.0.1', 'localhost', '[::1]'].some((h) => host === h + ':' + localPort)) return false;
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin' && site !== 'none') return false;
  const origin = req.headers.origin;
  return (req.method === 'GET' && origin === undefined) || origin === 'http://' + host;
}

function load(dir, file) {
  const folder = stat(dir);
  if (folder && !folder.isDirectory()) throw new Error('Invalid local data directory');
  const entry = stat(file);
  if (!entry) return { revision: 0, rows: null };
  if (!entry.isFile() || entry.nlink !== 1 || entry.size > maxBytes + 32) throw new Error('Invalid draft file');
  const doc = parse(readFileSync(file));
  if (!revisionOK(doc?.revision) || !doc.revision || !validDraft(doc.rows)) throw new Error('Invalid saved draft');
  return { revision: doc.revision, rows: doc.rows };
}

function save(dir, file, doc) {
  if (!stat(dir)) mkdirSync(dir, { mode: 0o700 });
  if (!stat(dir).isDirectory()) throw new Error('Invalid local data directory');
  const body = JSON.stringify(doc);
  if (Buffer.byteLength(body) > maxBytes + 32) throw new Error('Draft too large');
  const temp = join(dir, 'draft-' + randomUUID() + '.tmp');
  try {
    writeFileSync(temp, body, { encoding: 'utf8', mode: 0o600, flag: 'wx', flush: true });
    renameSync(temp, file);
  } finally {
    rmSync(temp, { force: true });
  }
}

async function readBody(req) {
  const parts = [];
  let size = 0;
  for await (const part of req.iterator({ destroyOnReturn: false })) {
    size += part.length;
    if (size > maxBytes) return null;
    parts.push(part);
  }
  return { data: parse(Buffer.concat(parts)) };
}

// The development server and the offline reader use this same local endpoint.
// The revision check and rename run without an await between them on this single server.
export function createDraftMiddleware(rootDir) {
  const dir = join(realpathSync(rootDir), '.local-data');
  const file = join(dir, 'draft.json');
  return async (req, res, next) => {
    if (req.url?.split('?')[0] !== '/api/draft') return next();
    if (!['GET', 'PUT'].includes(req.method)) {
      res.setHeader('Allow', 'GET, PUT');
      return send(res, 405, { error: '只支持读取和保存草稿' });
    }
    if (!localOrigin(req)) return send(res, 403, { error: '请从当前本机页面访问草稿' });
    let draft;
    if (req.method === 'PUT') {
      if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
        return send(res, 415, { error: '保存草稿需要 JSON' });
      }
      try {
        const body = Number(req.headers['content-length']) > maxBytes ? null : await readBody(req);
        if (!body) {
          req.resume();
          return send(res, 413, { error: '草稿超过 2 MiB' });
        }
        draft = body.data;
        if (!revisionOK(draft?.revision) || draft.revision === Number.MAX_SAFE_INTEGER ||
            Object.keys(draft).length !== 2 || !validDraft(draft.rows)) {
          return send(res, 422, { error: '请检查草稿版本、三层事件顺序、引用及缺项' });
        }
      } catch {
        return send(res, 400, { error: '草稿 JSON 不完整' });
      }
    }
    try {
      const current = load(dir, file);
      if (req.method === 'GET') return send(res, 200, current);
      if (draft.revision !== current.revision) {
        return send(res, 409, { error: '草稿已有新版本，未覆盖', revision: current.revision });
      }
      const updated = { revision: current.revision + 1, rows: draft.rows };
      save(dir, file, updated);
      return send(res, 200, updated);
    } catch {
      return send(res, 500, { error: '无法读写本机草稿，请检查 .local-data 目录和文件，原文件已保留' });
    }
  };
}
