// APDAILA: langų ir durų keitimas su kaina (app/js/apdaila-angos.js) – BE naršyklės (vm, kaip tests/core.node.js).
//  1. Ribos ir laukai: už ribų, nežinomas rėmas / tipas, neleidžiamas laukas (x), blogas HEX – atmetama, anga nekeičiama.
//  2. quote: kaina prieš keičiant = N.Core.openingCost; delta = po − prieš; Uw keičiasi pagal rėmą.
//  3. apply / applyMany keičia projektą; langų + durų sąmatos pokytis (N.estimate) ≈ Σ delta (+ priedai ≤ 15 %); vienas atšaukimas = viena _rev.
//  4. matrix: kiekviena ląstelė = N.Core.openingCost su tuo pačiu rėmu ir dydžiu.
//  5. Masinis rėmo keitimas visame projekte ≤ 50 ms (ARCHITEKTURA-v2 testų strategija).
const vm = require('vm'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '../app');
const out = []; const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : String(info) });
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
const WANT = new Set(['js/i18n.js', 'js/model.js', 'js/catalog.js', 'js/catalog-plus.js', 'js/stairs.js', 'js/styles.js', 'js/prices-sheet.js', 'js/prices.js', 'js/prices-site.js', 'js/site-prices.js', 'js/kat-data.js', 'js/kat-import.js', 'js/catalog-variants.js', 'js/attic.js', 'js/estimate.js', 'js/terrain.js', 'js/roofgeo.js', 'js/norms.js', 'js/plan2d.js', 'js/furncheck.js', 'js/struct-data.js', 'js/tarpatramis.js', 'js/structcheck.js', 'js/engineering.js', 'js/schedule-data.js', 'js/grk-data.js', 'js/schedule.js', 'js/templates.js', 'js/generator.js', 'js/price-unc.js', 'js/pro.js', 'js/renovacija.js', 'js/kitchen.js']);
const MINE = ['js/apdaila-grindys.js', 'js/apdaila-angos.js'];
for (const f of MINE) if (!order.includes(f)) order.push(f); // index.html tag'us prideda P – testas veikia ir be jų
const failed = [];
for (const f of order) {
  if (!f.startsWith('js/core/') && !WANT.has(f) && !MINE.includes(f)) continue;
  const fp = path.join(APP, f);
  if (!fs.existsSync(fp)) continue;
  try { vm.runInContext(fs.readFileSync(fp, 'utf8'), sb, { filename: f }); } catch (e) { failed.push(f + ': ' + e.message.split('\n')[0]); }
}
const N = sb.N, O = N.Apdaila && N.Apdaila.openings;
chk(!failed.length && O && typeof O.quote === 'function', 'apdaila-angos.js įsikelia be naršyklės', failed.join(' || '));
const near = (a, b, d = 0.011) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= d;
const load = (id) => { const p = N.normalize(JSON.parse(fs.readFileSync(path.join(__dirname, 'golden/projects', id + '.json'), 'utf8'))); if (N.Core.migrate) N.Core.migrate(p); return p; };

const win = { id: 'w1', kind: 'window', level: 0, w: 120, h: 140, sill: 90, style: 'double', frame: 'pvc' };
const door = { id: 'd1', kind: 'door', level: 0, w: 90, h: 210, type: 'int-flat', handle: 'lever' };
// 1. ribos ir laukai
chk(!O.quote(win, { w: 999 }).ok, 'langas 999 cm atmestas');
chk(!O.quote(win, { w: 10 }).ok, 'langas 10 cm atmestas');
chk(!O.quote(win, { frame: 'nera' }).ok, 'nežinomas rėmas atmestas');
chk(!O.quote(win, { x: 5 }).ok, 'neleidžiamas laukas (x) atmestas');
chk(!O.quote(win, { color: 'raudona' }).ok, 'blogas HEX atmestas');
chk(!O.quote(door, { type: 'nera' }).ok && !O.quote(door, { frame: 'pvc' }).ok, 'durims: nežinomas tipas ir „frame“ atmesti');
chk(O.quote(win, { w: 400 }).ok && !O.quote(win, { w: 401 }).ok, 'langas: riba 400 cm (N.WIN_MAX)');
// 2. quote
const q = O.quote(win, { frame: 'alu', w: 150 });
const c0 = N.Core.openingCost(win), c1 = N.Core.openingCost(Object.assign({}, win, { frame: 'alu', w: 150 }));
chk(q.ok && near(q.before, c0) && near(q.cost, c1) && near(q.delta, c1 - c0), 'quote: kaina = N.Core.openingCost, delta = po − prieš', JSON.stringify([q.before, q.cost, q.delta, c0, c1]));
chk(win.frame === 'pvc' && win.w === 120, 'quote anga nekeičia');
chk(q.uw > q.uwBefore, 'aliuminio Uw > PVC Uw', q.uwBefore + ' → ' + q.uw);
// 4. matrix
const M = O.matrix(win, {});
const badCell = M.cells.find((c) => !near(c.cost, N.Core.openingCost(Object.assign({}, win, { frame: c.frame, w: c.w, h: c.h }))));
chk(M.cells.length > 100 && !badCell, 'matrix: ' + M.cells.length + ' ląstelių = openingCost', badCell && JSON.stringify(badCell));
const Md = O.matrix(door, {});
chk(Md.cells.length > 20 && Md.cells.every((c) => N.DOOR_TYPES[c.frame] && !N.DOOR_TYPES[c.frame].ext), 'durų matrica: tik vidaus tipai vidaus durims', Md.cells.length);
// 3. projektas
for (const id of ['seimos-100', 'mansarda-130']) {
  const p = load(id), ws = p.openings.filter((o) => o.kind === 'window');
  chk(ws.length > 3, id + ': langų ' + ws.length);
  const e0 = N.estimate(p).total, rev0 = p._rev || 0;
  const t0 = Date.now();
  const r = O.applyMany(p, (o) => o.kind === 'window' && o.frame !== 'alu', { frame: 'alu' });
  const ms = Date.now() - t0;
  const e1 = N.estimate(p).total;
  chk(r.ok && r.count > 0 && ws.every((o) => o.frame === 'alu'), id + ': applyMany – visi langai aliuminio', JSON.stringify(r));
  chk(e1 - e0 >= r.delta - 1 && e1 - e0 <= r.delta * 1.15 + 1, id + ': sąmatos pokytis ' + Math.round(e1 - e0) + ' € ≈ Σ delta ' + Math.round(r.delta) + ' € (+ priedai)', [e0, e1, r.delta]);
  chk(ms <= 50, id + ': masinis rėmo keitimas ' + ms + ' ms ≤ 50', ms);
  const rev1 = p._rev || 0;
  chk(rev1 === rev0 + 1, id + ': masinis keitimas = viena _rev', rev0 + ' → ' + rev1);
  // vienas langas
  const w0 = ws[0], wb = Object.assign({}, w0);
  const a = O.apply(p, w0.id, { w: Math.min(w0.w + 30, 400) });
  chk(a.ok === true || /netelpa/.test(a.reason || ''), id + ': apply w + 30 → ' + (a.ok ? 'ok, +' + a.delta + ' €' : a.reason));
  if (!a.ok) chk(w0.w === wb.w, id + ': atmetus anga nepasikeitė');
  const b = O.apply(p, 'nera-tokios', { w: 100 });
  chk(!b.ok, id + ': nežinoma anga – klaida');
  const dr = p.openings.find((o) => o.kind === 'door' && !(N.DOOR_TYPES[o.type] || {}).ext);
  if (dr) { const dq = O.apply(p, dr.id, { type: 'int-oak', handle: 'brass' }); chk(dq.ok && dr.type === 'int-oak' && dr.handle === 'brass', id + ': durų tipas ir rankena pakeisti, ' + (dq.delta >= 0 ? '+' : '') + dq.delta + ' €'); }
}
const bad = out.filter((x) => !x.ok);
bad.forEach((x) => console.log('KLAIDA ' + x.name + (x.info ? ' – ' + x.info : '')));
console.log(bad.length ? 'APDAILA ANGOS NEPAVYKO: ' + bad.length + '/' + out.length : 'APDAILA ANGOS OK ' + out.length + '/' + out.length + ' – langų ir durų keitimo kaina = openingCost, matrica, masinis keitimas');
process.exit(bad.length ? 1 : 0);
