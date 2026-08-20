import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const upstreamPath = resolve(projectDir, 'upstream/index.original.html');
const sitePath = resolve(projectDir, 'site/index.html');
const [upstreamBuffer, site, upstreamInfo] = await Promise.all([
  readFile(upstreamPath),
  readFile(sitePath, 'utf8'),
  stat(upstreamPath)
]);

const upstream = upstreamBuffer.toString('utf8');
const expectedHash = '8272A8349A694BE79C96C3FF93E8DBE29214A76A33BF8E11A81D2D697E5B9294';
const actualHash = createHash('sha256').update(upstreamBuffer).digest('hex').toUpperCase();
const feedbackConfigPattern = /var SUPA_URL='[^']*';\s*var SUPA_KEY='[^']*';/;
const upstreamWithoutFeedbackConfig = upstream.replace(feedbackConfigPattern, '<feedback-config>');
const siteWithoutFeedbackConfig = site.replace(feedbackConfigPattern, '<feedback-config>');

const checks = [
  ['upstream snapshot is substantial', upstreamInfo.size > 3_000_000],
  ['upstream snapshot hash matches capture', actualHash === expectedHash],
  ['only feedback configuration changed', upstreamWithoutFeedbackConfig === siteWithoutFeedbackConfig]
];

const failed = checks.filter(([, passed]) => !passed);
for (const [label, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${label}`);
}

if (failed.length) {
  process.exitCode = 1;
}
