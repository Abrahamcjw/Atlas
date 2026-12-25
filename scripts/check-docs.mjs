import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const errors = [];

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function walkMarkdown(dir, acc = []) {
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
      walkMarkdown(full, acc);
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      acc.push(path.relative(ROOT, full).replace(/\\/g, '/'));
    }
  }
  return acc;
}

// 1. Check all markdown files for unresolved Git conflict markers
const allMd = walkMarkdown(ROOT);
const conflictRe = /^(<{7} |={7}$|>{7} )/m;
for (const rel of allMd) {
  const text = readText(rel);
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

// 3. Check adr/README.md ADR-xxxx uniqueness and completeness against adr/*.md
{
  const text = readText('adr/README.md');
  const seen = new Set();
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\|\s*\[(\d{4}-[^\]]+\.md)\]\((\1)\)\s*\|/);
    if (!m) continue;
    const file = m[1];
    const num = file.slice(0, 4);
    const id = `ADR-${num}`;
    if (seen.has(id)) {
      errors.push(`[duplicate-id] Duplicate ADR ID ${id} in adr/README.md`);
    }
    seen.add(id);
  }
  const adrFiles = fs
    .readdirSync(path.join(ROOT, 'adr'))
    .filter((f) => /^\d{4}-.*\.md$/.test(f))
    .sort();
  for (const file of adrFiles) {
    const num = file.slice(0, 4);
    const expectedId = `ADR-${num}`;
    if (!seen.has(expectedId)) {
      errors.push(`[missing-index] adr/${file} (${expectedId}) is not indexed in adr/README.md`);
    }
  }
}

// 4. Check relative markdown file links in core structured docs
const coreDocs = [
  'README.md',
  'TASKS.md',
  'discovery/index.md',
  'adr/README.md',
  'business-experience.md',
  'glossary.md',
  'cases/everest-1960-north/README.md',
  'cases/everest-1960-north/TASKS.md',
];

const linkRe = /\[[^\]]*\]\(([^)]+)\)/g;
for (const rel of coreDocs) {
  if (!fs.existsSync(path.join(ROOT, rel))) {
    errors.push(`[missing-core-doc] Expected core doc not found: ${rel}`);
    continue;
  }
  const text = readText(rel);
  const baseDir = path.dirname(path.join(ROOT, rel));
  for (const match of text.matchAll(linkRe)) {
    const rawTarget = match[1].trim();
    if (
      !rawTarget ||
      rawTarget.startsWith('#') ||
      rawTarget.startsWith('http://') ||
      rawTarget.startsWith('https://') ||
      rawTarget.startsWith('mailto:')
    ) {
      continue;
    }
    const targetPathOnly = rawTarget.split('#')[0];
    if (!targetPathOnly) continue;
    const resolved = path.resolve(baseDir, decodeURIComponent(targetPathOnly));
    // Skip explicit sibling-repo references outside this repo root
    const relFromRoot = path.relative(ROOT, resolved);
    if (relFromRoot.startsWith('..')) {
      continue;
    }
    if (!fs.existsSync(resolved)) {
      errors.push(`[broken-link] ${rel} -> (${rawTarget}) target does not exist`);
    }
  }
}

if (errors.length > 0) {
  console.error(`check-docs FAILED (${errors.length} issue(s)):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(`check-docs PASS (${allMd.length} markdown files scanned, 0 conflicts, unique Dxx/ADR IDs, core links valid).`);
