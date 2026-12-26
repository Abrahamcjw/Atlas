// Turn one local production build into a double-click, browser-only review copy.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const files = {};
function collect(path) {
  for (const f of readdirSync(path, {withFileTypes:true})) {
    const full = join(path, f.name);
    if (f.isDirectory()) collect(full);
    else if (f.isFile() && /\.(png|webp|jpg)$/.test(f.name))
      files['/' + relative(root,full).split(sep).join('/')] = readFileSync(full).toString('base64');
  }
}
for (const dir of ['tiles','maps/rgs1922-linear-tiles','maps/rgs1922-tps-tiles','media']) collect(join(root,dir));
const html = readFileSync(join(root, 'index.html'), 'utf8');
const css = readFileSync(join(root,html.match(/href="(\/assets\/[^"]+\.css)"/)[1]), 'utf8');
const js = readFileSync(join(root,html.match(/src="(\/assets\/[^"]+\.js)"/)[1]), 'utf8');
const out = html.replace(/<script [^>]+><\/script>/, '').replace(/<link [^>]+>/, () => '<style>'+css+'</style>')
  .replace('</body>', () => '<script>window.everestOffline='+JSON.stringify(files)+'</script>\n<script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'\n</script></body>');
writeFileSync(process.argv[2] ?? 'dist/everest.html',out);
console.log(Object.keys(files).length, 'offline images');
