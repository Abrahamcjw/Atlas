// Local, lossless round-trip control. Both adapters must retain ORIGINAL locators.
// No assumption about language, content type, date format or number of records.
import {isDeepStrictEqual} from 'node:util';

function collect(rows, side, differences) {
  const bySource = new Map();
  for (const [index, entry] of rows.entries()) {
    const at = entry?.at;
    if (!Array.isArray(at) || at.length < 5 ||
        !at.slice(0,4).every(x => typeof x === 'string' && x.trim()) ||
        !at.slice(4).every(x => (Number.isSafeInteger(x) && x >= 0) ||
          (typeof x === 'string' && x.trim())) ||
        !Number.isSafeInteger(at.at(-1)) || !entry.fields ||
        Array.isArray(entry.fields) || typeof entry.fields !== 'object') {
      differences.push({kind:'unlocated',side,index});
      continue;
    }
    const key = JSON.stringify(at);
    if (!bySource.has(key)) bySource.set(key,[]);
    bySource.get(key).push(entry);
  }
  return bySource;
}

export function compareSources(input, output) {
  const differences = [];
  const left = collect(input,'input',differences), right = collect(output,'output',differences);
  for (const key of new Set([...left.keys(),...right.keys()])) {
    const a = left.get(key) ?? [], b = right.get(key) ?? [];
    const at = JSON.parse(key);
    if (a.length !== 1 || b.length !== 1) {
      differences.push({at,kind:a.length>1 || b.length>1 ? 'ambiguous' : a.length ? 'missing' : 'extra',
        before:a.length,after:b.length});
      continue;
    }
    const x = a[0].fields, y = b[0].fields;
    for (const field of new Set([...Object.keys(x),...Object.keys(y)])) {
      if (!Object.hasOwn(x,field) || !Object.hasOwn(y,field) || !isDeepStrictEqual(x[field],y[field])) {
        differences.push({at,field,kind:!Object.hasOwn(y,field) ? 'omitted' :
          !Object.hasOwn(x,field) ? 'introduced' : 'changed'});
      }
    }
  }
  return differences;
}
