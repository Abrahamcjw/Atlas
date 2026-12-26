/// <reference types="vite/client" />
import notes from '../sources/1960-珠穆朗玛峰北坡首登-史料核验.md?raw';

// These are lines in the repository's compilation, not page numbers in the cited originals.
const rows = notes.split(/\r?\n/);
const loci: Record<string, number[]> = {
  acc_0:[63], acc_1:[64], acc_2:[65], acc_3:[66,67],
  day_0517:[82], day_0518:[83], day_0519:[84], day_0520:[85], day_0521:[86],
  day_0522:[87], day_0523:[88], day_0524:[89], day_0525:[90], day_0526_28:[91,92,93],
  day_0529:[94], day_0530:[95],
  hr_01:[105,106], hr_02:[107,108], hr_03:[109,110,111,112], hr_04:[113,114],
  hr_05:[115,116,117,118,142], hr_06:[119,125,126,127,128,129,130,131,132],
  hr_07:[143,144,145], hr_08:[146,147,148],
};
export function evidence(id: string) {
  if (!Object.hasOwn(loci, id)) return [];
  return loci[id].map(n => ({
    line: n, fields: rows[n - 1].split('|').slice(1,-1)
      .map(s => s.trim().replaceAll('**','').replace(/<br\s*\/?>/gi, ' ')),
  }));
}
