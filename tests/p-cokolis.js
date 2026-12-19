/* P: aplinkos paruošimo pasiūlymas B (cokolinis aukštas) – aukštesnio cokolio plotas patenka į sąmatą (core/takeoff.js, PAM-08 × N.Terrain.prepOptions q.plinth).
   Be naršyklės (vm, kaip tests/core.node.js). Paleidimas: node tests/p-cokolis.js */
const vm = require('vm'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '../app');
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const noop = () => {};
const el = () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, getAttribute: () => null, appendChild: noop, addEventListener: noop, removeEventListener: noop, querySelector: () => null, querySelectorAll: () => [], getContext: () => null, dataset: {}, children: [], hidden: true });
const sb = {
  console, Math, Date, JSON, Promise, setTimeout, clearTimeout, setInterval, clearInterval, Intl, Map, Set, WeakMap, Float32Array, Float64Array, Uint8Array, Uint16Array, Uint32Array, Int32Array, ArrayBuffer, DataView,
  performance: { now: () => Date.now() }, requestAnimationFrame: (f) => setTimeout(f, 0),
  localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
  navigator: { userAgent: 'node', language: 'lt' }, location: { href: 'http://localhost/', search: '', hash: '', reload: noop },
  addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop }),
  document: { readyState: 'complete', documentElement: el(), body: el(), head: el(), createElement: el, createElementNS: el, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener: noop, write: noop, fonts: { ready: Promise.resolve() } },
  innerWidth: 1400, innerHeight: 900, devicePixelRatio: 1,
};
sb.window = sb; sb.self = sb; sb.globalThis = sb;
vm.createContext(sb);
const order = [...fs.readFileSync(path.join(APP, 'index.html'), 'utf8').matchAll(/src="(js\/[^"]+)"/g)].map((m) => m[1]);
const WANT = new Set(['js/i18n.js', 'js/model.js', 'js/catalog.js', 'js/catalog-plus.js', 'js/stairs.js', 'js/styles.js', 'js/prices-sheet.js', 'js/prices.js', 'js/prices-site.js', 'js/site-prices.js', 'js/kat-data.js', 'js/kat-import.js', 'js/catalog-variants.js', 'js/attic.js', 'js/estimate.js', 'js/terrain.js', 'js/roofgeo.js', 'js/norms.js', 'js/templates.js']);
for (const f of order) {
  if (!f.startsWith('js/core/') && !WANT.has(f)) continue;
  vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), sb, { filename: f });
}
const N = sb.N;
const load = () => { const p = N.normalize(JSON.parse(fs.readFileSync(path.join(__dirname, 'golden/projects/seimos-100.json'), 'utf8'))); if (N.Core.migrate) N.Core.migrate(p); return p; };
const slope = (p) => { const s = (p.site = p.site || {}); s.slope = 'slope'; delete s.grid; s.relief = { key: 'slope', dz: 250, dir: 180 }; s.points = N.Terrain.presetPoints(p, 'slope', s.relief); p._rev = (p._rev || 0) + 1; };
const pam08 = (p) => N.Core.derive(p).takeoff.lines.filter((l) => l.code === 'PAM-08' && /cokolis/i.test(l.name || ''));

const p0 = load();
ok(!pam08(p0).length, 'lygus sklypas, be pasiūlymo – cokolio eilutės nėra');
const p = load(); slope(p);
const R = N.Terrain.prepOptions(p), B = R && R.options.find((o) => o.id === 'B');
ok(B && B.q.plinth > 0.1, `šlaitas 2,5 m: pasiūlymas B, cokolis ${B && B.q.plinth.toFixed(1)} m²`);
ok(!pam08(p).length, 'pasiūlymas nepasirinktas – cokolio eilutės nėra');
p.site.prep = 'A'; p._rev++;
ok(!pam08(p).length, 'pasirinktas A – cokolio eilutės nėra');
p.site.prep = 'B'; p._rev++;
const L = pam08(p);
ok(L.length === 1 && Math.abs(L[0].qty - +B.q.plinth.toFixed(1)) < 0.051, `pasirinktas B – PAM-08 ${L[0] && L[0].qty} m² = q.plinth ${B && B.q.plinth.toFixed(2)}`);
ok(L[0] && L[0].basis && /prepOptions|cokol/i.test(JSON.stringify(L[0].basis)), 'eilutė turi pagrindimą (kiekio kilmė)');
ok(L[0] && L[0].stage === 'found', 'etapas – pamatai');
console.log(fails.length ? `KRITO ${fails.length}: ${fails.join(' | ')}` : 'p-cokolis: viskas gerai');
process.exit(fails.length ? 1 : 0);
