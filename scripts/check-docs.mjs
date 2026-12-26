import fs from 'node:fs';
import path from 'node:path';
import { checkRecords, isCaseManifest, readAdrStatus } from './check-records.mjs';

const ROOT = process.cwd();
const errors = [];

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function walkDocuments(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (
      entry.name === 'node_modules' ||
      entry.name === 'dist' ||
      entry.name === '.git' ||
      entry.name === '.local-data' ||
      entry.name === '.wrangler' ||
      entry.name === 'upstream'
    ) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDocuments(full, acc);
    } else if (entry.isFile()) {
      const rel = path.relative(ROOT, full).replace(/\\/g, '/');
      if (entry.name.endsWith('.md') || isCaseManifest(rel)) acc.push(rel);
    }
  }
  return acc;
}

const anchorCache = new Map();
function getAnchors(absPath) {
  if (anchorCache.has(absPath)) return anchorCache.get(absPath);
  const txt = fs.readFileSync(absPath, 'utf8');
  const set = new Set();
  for (const m of txt.matchAll(/^#{1,6}\s+(.+)$/gm)) {
    const raw = m[1].trim().replace(/[`*_~]/g, '');
    const slug = raw
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .replace(/\s+/g, '-');
    set.add(slug);
    set.add(raw);
  }
  for (const m of txt.matchAll(/<a\s+id=["']([^"']+)["']/gi)) {
    set.add(m[1]);
  }
  anchorCache.set(absPath, set);
  return set;
}

// 1. Check all markdown files for unresolved Git conflict markers
const files = walkDocuments(ROOT);
const allMd = files.filter(file => file.endsWith('.md'));
const currentDocs = new Map();
const adrStatuses = new Map();
const conflictRe = /^(<{7} |={7}$|>{7} )/m;
for (const rel of allMd) {
  const text = readText(rel);
  if (!rel.startsWith('discovery/archive/')) currentDocs.set(rel, text);
  if (conflictRe.test(text)) {
    errors.push(`[conflict-marker] Unresolved merge conflict marker in ${rel}`);
  }
}

// 2. Check discovery/index.md Dxx ID uniqueness
{
  const text = readText('discovery/index.md');
  const seen = new Map();
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\|\s*(D\d+)\s*\|/);
    if (!m) continue;
    const id = m[1];
    if (seen.has(id)) {
      errors.push(`[duplicate-id] Duplicate discovery ID ${id} in discovery/index.md`);
    }
    seen.set(id, line);
  }
}

// 3. Check adr/README.md ADR-xxxx uniqueness, completeness, and status consistency
{
  const text = readText('adr/README.md');
  const indexedFiles = new Set();
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\|\s*\[(\d{4}-[^\]]+\.md)\]\((\1)\)\s*\|\s*([^|]+?)\s*\|/);
    if (!m) continue;
    const [, file, , idxStatus] = m;
    const num = file.slice(0, 4);
    const id = `ADR-${num}`;
    if (adrStatuses.has(id)) {
      errors.push(`[duplicate-id] Duplicate ADR ID ${id} in adr/README.md`);
    }
    adrStatuses.set(id, idxStatus);
    indexedFiles.add(file);
    const bodyStatus = readAdrStatus(currentDocs.get('adr/' + file) ?? '');
    if (bodyStatus !== idxStatus) {
      errors.push(`[adr-status-mismatch] adr/${file}: index="${idxStatus}" vs body="${bodyStatus}"`);
    }
  }
  const adrFiles = fs
    .readdirSync(path.join(ROOT, 'adr'))
    .filter((f) => /^\d{4}-.*\.md$/.test(f))
    .sort();
  for (const file of adrFiles) {
    if (!indexedFiles.has(file)) {
      errors.push(`[missing-index] adr/${file} is not indexed in adr/README.md`);
    }
  }
}

// 4. Check relative file links and #anchors across all non-archive markdown files
const linkRe = /\[[^\]]*\]\(([^)]+)\)/g;
for (const [rel, text] of currentDocs) {
  const baseDir = path.dirname(path.join(ROOT, rel));
  for (const match of text.matchAll(linkRe)) {
    const rawTarget = match[1].trim();
    if (
      !rawTarget ||
      rawTarget.startsWith('http://') ||
      rawTarget.startsWith('https://') ||
      rawTarget.startsWith('mailto:')
    ) {
      continue;
    }
    let targetPathOnly, anchor;
    try {
      [targetPathOnly, anchor] = rawTarget.split('#').map(decodeURIComponent);
    } catch {
      errors.push(`[broken-link] ${rel} -> (${rawTarget}) invalid URL encoding`);
      continue;
    }
    const resolved = targetPathOnly
      ? path.resolve(baseDir, targetPathOnly)
      : path.join(ROOT, rel);
    const relFromRoot = path.relative(ROOT, resolved);
    if (relFromRoot.startsWith('..')) {
      continue;
    }
    if (!fs.existsSync(resolved)) {
      errors.push(`[broken-link] ${rel} -> (${rawTarget}) target does not exist`);
      continue;
    }
    if (anchor && resolved.endsWith('.md') && !/^L\d+(-L\d+)?$/.test(anchor)) {
      const anchors = getAnchors(resolved);
      if (!anchors.has(anchor) && !anchors.has(anchor.toLowerCase())) {
        errors.push(`[broken-anchor] ${rel} -> (${rawTarget}) anchor #${anchor} not found`);
      }
    }
  }
}

// 5. Only formal declarations are authoritative. A historical reference may be inactive.
const manifests = files.filter(isCaseManifest);
for (const file of manifests) currentDocs.set(file, readText(file));
errors.push(...checkRecords(currentDocs, adrStatuses));

if (errors.length > 0) {
  console.error(`check-docs FAILED (${errors.length} issue(s)):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `check-docs PASS (${allMd.length} markdown files, ${manifests.length} case manifests, conflicts, IDs, ADRs, links, evidence and source pointers checked).`,
);
