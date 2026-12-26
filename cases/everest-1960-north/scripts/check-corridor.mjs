// Diagnostic only. Even a perfect match cannot establish the 1960 route.
import { readFileSync } from 'node:fs';
const {points, anchorIndices} = JSON.parse(readFileSync(new URL('../src/data/corridor-dem.json',import.meta.url),'utf8'));
const anchors = Object.values(anchorIndices).sort((a,b) => a-b);
let aligned = 0;
// Stored longitude and latitude are rounded to six decimals.
for (let j=1; j<anchors.length; j++) {
  const a = anchors[j-1], b = anchors[j];
  for (let i=a+1; i<b; i++) {
    const f = (i-a)/(b-a);
    if (['lon','lat'].every(k => Math.abs(points[i][k] - (points[a][k]*(1-f)+points[b][k]*f)) <= 0.00000051))
      aligned++;
  }
}
console.log(`共 ${points.length} 点，${anchors.length} 个锚点。其余 ${points.length-anchors.length} 点中，${aligned} 点符合相邻锚点间的等分直线插值。`);
for (const [key,index] of Object.entries(anchorIndices)) console.log(key, points[index].demElevM, '米');
console.log('以上为仓内示意走廊的现代地形记录，需对照史料核实锚点与路径。');
