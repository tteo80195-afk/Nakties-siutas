/* K: bendras greitas įkėlimas be naršyklės (kaip tests/core.node.js, bet su visais kainų / grafiko / sąmatos failais) – kitų kainos-* testų įrankis.
   Naudojimas: const { load } = require('./kainos-load.js'); const { N } = load(); Pats failas, paleistas tiesiai, tik patikrina, kad viskas įsikelia. */
const vm = require('vm'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'app');
const WANT = ['i18n.js', 'model.js', 'catalog.js', 'catalog-plus.js', 'stairs.js', 'styles.js', 'prices-sheet.js', 'prices.js', 'prices-site.js', 'site-prices.js', 'kat-data.js', 'kat-import.js', 'catalog-variants.js', 'attic.js', 'estimate.js', 'terrain.js', 'roofgeo.js', 'norms.js', 'plan2d.js', 'furncheck.js', 'struct-data.js', 'tarpatramis.js', 'structcheck.js', 'engineering.js', 'schedule-data.js', 'grk-data.js', 'schedule.js', 'templates.js', 'generator.js', 'price-unc.js', 'pro.js', 'renovacija.js', 'kitchen.js', 'quantities.js', 'qbasis.js', 'trades.js'].map((f) => 'js/' + f);
function load(extra) {
  const noop = () => {};
  const el = () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, getAttribute: () => null, appendChild: noop, addEventListener: noop, removeEventListener: noop, querySelector: () => null, querySelectorAll: () => [], getContext: () => null, dataset: {}, children: [], hidden: true });
  const sb = { console, Math, Date, JSON, Promise, setTimeout, clearTimeout, setInterval, clearInterval, Intl, Map, Set, WeakMap, Float32Array, Float64Array, Uint8Array, Uint16Array, Uint32Array, Int32Array, ArrayBuffer, DataView,
    performance: { now: () => Date.now() }, requestAnimationFrame: (f) => setTimeout(f, 0), localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    navigator: { userAgent: 'node', language: 'lt' }, location: { href: 'http://localhost/', search: '', hash: '', reload: noop }, addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop }),
    document: { readyState: 'complete', documentElement: el(), body: el(), head: el(), createElement: el, createElementNS: el, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener: noop, write: noop, fonts: { ready: Promise.resolve() } }, innerWidth: 1400, innerHeight: 900, devicePixelRatio: 1 };
  sb.window = sb; sb.self = sb; sb.globalThis = sb; vm.createContext(sb);
  const want = new Set(WANT.concat(extra || []));
  const order = [...fs.readFileSync(path.join(APP, 'index.html'), 'utf8').matchAll(/src="(js\/[^"]+)"/g)].map((m) => m[1]);
  const failed = [];
  for (const f of order) {
    if (!f.startsWith('js/core/') && !want.has(f)) continue;
    const fp = path.join(APP, f);
    if (!fs.existsSync(fp)) continue;
    try { vm.runInContext(fs.readFileSync(fp, 'utf8'), sb, { filename: f }); } catch (e) { failed.push(f + ': ' + e.message.split('\n')[0]); }
  }
  // naujus K failus, kurių dar nėra index.html (laukia P), įkeliame po visų: load(['js/sprendimu-lygiai.js'])
  (extra || []).filter((f) => !order.includes(f)).forEach((f) => {
    try { vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), sb, { filename: f }); } catch (e) { failed.push(f + ': ' + e.message.split('\n')[0]); }
  });
  return { N: sb.N, sb, failed };
}
/** Golden projektai (tests/golden/projects/*.json) → normalizuoti projektai. */
function projects(N) {
  const dir = path.join(__dirname, 'golden', 'projects');
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => {
    const p = N.normalize(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
    if (N.Core.migrate) N.Core.migrate(p);
    return { id: f.slice(0, -5), p };
  });
}
module.exports = { load, projects };
if (require.main === module) {
  const { N, failed } = load();
  const ok = N && N.Core && N.PRICES && N.Schedule && !failed.length;
  console.log(ok ? 'KAINOS LOAD: OK (įkelta be naršyklės)' : 'KAINOS LOAD: KLAIDA ' + failed.join(' | '));
  process.exit(ok ? 0 : 1);
}
