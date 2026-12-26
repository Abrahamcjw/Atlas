import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import records from '../records.json';

it('C01.AC.route-source · 核验内容只在案例主档维护，旧址只保留标题和原件链接', () => {
  const name = '1960-珠穆朗玛峰北坡首登-史料核验.md';
  const source = 'cases/everest-1960-north/sources/' + name;
  const pointer = 'data/references/' + name;
  expect(records.id).toBe('C01');
  expect(records.sources).toContainEqual({ source, pointer });
  const root = new URL('../../../', import.meta.url);
  const read = file => readFileSync(new URL(file, root), 'utf8').trim();
  expect(read(source)).not.toBe('');
  const index = read(pointer);
  const match = index.match(/^# [^\r\n]+\s+\[[^\]]+\]\(\s*([^\s)]+)\s*\)$/);
  expect(match?.[1]).toBe('../../' + source);
});
