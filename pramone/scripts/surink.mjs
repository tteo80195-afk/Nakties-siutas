// Surinkimas į vieną dist/pramone.html. Tipus ir sritis randa pats (žr. docs/SANDARA.md v1.1).
import { build } from 'esbuild';
import { readdirSync, existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SRITYS } from '../src/branduolys/pakrauk.js';
import { iterpkTik } from '../src/branduolys/laikas.js';

const SAKNIS = join(dirname(fileURLToPath(import.meta.url)), '..'), SRC = join(SAKNIS, 'src');
export async function surink({ isvestis = join(SAKNIS, 'dist', 'pramone.html'), suglausti = true } = {}) {
  const prijungta = {
    name: 'prijungta',
    setup(b) {
      // skaičiavimo failams – laiko saugiklis (3D, sąsajai ir pačiam saugikliui – ne)
      b.onLoad({ filter: /[\\/]src[\\/](tipai|vidus|branduolys|statybininkas|normos|kainos|fasadai|konstrukcijos)[\\/].*\.js$/ }, ({ path }) => (/(vaizdas|sasaja|laikas)\.js$/.test(path) ? null : { contents: `import { tik as __tik } from ${JSON.stringify(join(SRC, 'branduolys', 'laikas.js'))}; ${iterpkTik(readFileSync(path, 'utf8'))}`, loader: 'js' }));
      b.onResolve({ filter: /^virtualu:prijungta$/ }, () => ({ path: 'prijungta', namespace: 'v' }));
      b.onLoad({ filter: /.*/, namespace: 'v' }, () => {
        const imp = [], T = [], L = [], V = [], S = [];
        let n = 0;
        const pr = (kur, f) => { const p = join(SRC, f); if (!existsSync(p)) return; const v = `m${n++}`; imp.push(`import ${v} from ${JSON.stringify('./' + f)};`); kur.push(v); };
        for (const d of readdirSync(join(SRC, 'tipai'), { withFileTypes: true })) if (d.isDirectory()) { pr(T, `tipai/${d.name}/index.js`); pr(V, `tipai/${d.name}/vaizdas.js`); }
        for (const s of SRITYS) { pr(L, `${s}/index.js`); pr(V, `${s}/vaizdas.js`); pr(S, `${s}/sasaja.js`); }
        return { contents: `${imp.join('\n')}\nexport const tipai=[${T}],logika=[${L}],vaizdai=[${V}],sasajos=[${S}];`, resolveDir: SRC, loader: 'js' };
      });
    },
  };
  const r = await build({
    entryPoints: [join(SRC, 'sasaja', 'pradzia.js')], bundle: true, write: false, format: 'iife', target: 'es2022', minify: suglausti, legalComments: 'none',
    plugins: [prijungta], loader: { '.json': 'json', '.csv': 'text', '.svg': 'text', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.woff2': 'dataurl', '.glb': 'dataurl' }, logLevel: 'silent', charset: 'utf8', absWorkingDir: SAKNIS,
    logOverride: { 'import-is-undefined': 'error' },
  });
  const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'), css = readFileSync(join(SRC, 'sasaja', 'stilius.css'), 'utf8');
  const html = readFileSync(join(SRC, 'sasaja', 'pramone.html'), 'utf8').replace('/*STILIUS*/', () => css).replace('/*KODAS*/', () => js);
  mkdirSync(dirname(isvestis), { recursive: true });
  writeFileSync(isvestis, html);
  return { isvestis, kb: Math.round(html.length / 1024), ispejimai: r.warnings };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const t = Date.now();
  surink({ suglausti: !process.argv.includes('--derinti') }).then((r) => console.log(`${r.isvestis} – ${r.kb} KB, ${Date.now() - t} ms${r.ispejimai.length ? `, įspėjimų ${r.ispejimai.length}` : ''}`), (e) => { console.error(String(e.message || e).slice(0, 3000)); process.exit(1); });
}
