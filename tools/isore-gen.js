#!/usr/bin/env node
/* Išorės gaminių duomenys (X / Išorė): data/isore/*.json → app/js/isore-data.js (+ tingiai kraunami app/js/isore-data/<raktas>.js; N.ISORE_DATA).
   Raktas = failo pavadinimas be plėtinio, kabliataškiai → camelCase (stogai-formos → stogaiFormos). Failai, prasidedantys „_“, praleidžiami.
   Naudojimas: node tools/isore-gen.js   (--check – tik patikrina, ar app/js/isore-data.js sutampa su JSON). */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const dir = path.join(root, 'data/isore');
const camel = (s) => s.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
const data = {};
fs.readdirSync(dir).filter((f) => f.endsWith('.json') && !f.startsWith('_')).sort().forEach((f) => {
  data[camel(f.replace(/\.json$/, ''))] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
});
const EAGER = ['stogaiFormos']; // maži – kraunami iškart; kiti – tingiai (app/js/isore-data/<raktas>.js), kai prireikia
const lazyKeys = Object.keys(data).filter((k) => !EAGER.includes(k));
const outs = {};
const head = '/* Sugeneruota iš data/isore/*.json (node tools/isore-gen.js) – rankomis neredaguoti. */\n';
const eager = {}; EAGER.forEach((k) => { if (data[k] !== undefined) eager[k] = data[k]; });
// Krovimo logika: N.Isore.load(raktai | rūšis) → Promise; skriptai kraunami per <script> (veikia ir iš file://).
outs['app/js/isore-data.js'] = head + `(function () {
  const N = (window.N = window.N || {});
  const I = (N.Isore = N.Isore || {});
  N.ISORE_DATA = Object.assign(N.ISORE_DATA || {}, ${JSON.stringify(eager)});
  const KEYS = ${JSON.stringify(lazyKeys)};
  const KIND = { facade: 'fasadai', roof: 'stogaiDangos', outdoor: 'laukoDangos', fences: 'tvoros', accessories: 'stogoPriedai', railings: 'turekliai', garageDoors: 'garazoVartai' };
  const cs = document.currentScript, src = cs && cs.src ? cs.src : '';
  const base = src ? src.replace(/[^/]*$/, '') : 'js/';
  const pending = {};
  const loadKey = (k) => {
    if (N.ISORE_DATA[k] !== undefined) return Promise.resolve(k);
    if (pending[k]) return pending[k];
    pending[k] = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = base + 'isore-data/' + k + '.js';
      s.onload = () => res(k);
      s.onerror = () => { delete pending[k]; rej(new Error('isore-data: nepavyko įkelti ' + k)); };
      document.head.appendChild(s);
    });
    return pending[k];
  };
  /** load('facade') | load(['fasadai','tvoros']) | load() – visi. Grąžina Promise. */
  I.load = (what) => {
    const list = what == null ? KEYS : [].concat(what).map((w) => KIND[w] || w);
    return Promise.all(list.map(loadKey)).then(() => N.ISORE_DATA);
  };
  I.loaded = (what) => [].concat(what == null ? KEYS : what).map((w) => KIND[w] || w).every((k) => N.ISORE_DATA[k] !== undefined);
  I.dataKinds = KIND;
})();
`;
lazyKeys.forEach((k) => {
  outs['app/js/isore-data/' + k + '.js'] = head + `(window.N = window.N || {}).ISORE_DATA = Object.assign((window.N.ISORE_DATA || {}), { ${JSON.stringify(k)}: ${JSON.stringify(data[k])} });\n`;
});
const check = process.argv.includes('--check');
let ok = true, tot = 0;
Object.keys(outs).forEach((f) => {
  const out = path.join(root, f);
  tot += outs[f].length;
  if (check) { const cur = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : ''; if (cur !== outs[f]) { ok = false; console.log('PASENĘS: ' + f); } }
  else { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, outs[f]); }
});
if (check) { console.log(ok ? 'isore-data atnaujintas' : 'isore-data PASENĘS – paleiskite node tools/isore-gen.js'); process.exit(ok ? 0 : 1); }
console.log('isore-data: ' + Object.keys(data).join(', ') + ' (' + tot + ' B, ' + Object.keys(outs).length + ' failai)');
