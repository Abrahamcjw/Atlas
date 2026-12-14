import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { extractBaseline, checkBaseline } from './baseline-data.mjs';

const source = new URL('../site/index.html', import.meta.url);
const output = new URL('../.local-data/baseline-data.json', import.meta.url);
const bytes = await readFile(source);
const datasets = extractBaseline(bytes.toString('utf8'));
const summary = checkBaseline(datasets);
const report = { source: 'site/index.html', sha256: createHash('sha256').update(bytes).digest('hex'), summary, datasets };
await mkdir(new URL('../.local-data/', import.meta.url), { recursive: true });
await writeFile(output, JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(summary, null, 2));
console.log('Output: .local-data/baseline-data.json');
