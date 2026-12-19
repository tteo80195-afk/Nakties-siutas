// APDAILA: apdailos taikymas kambariui / tipui / šlapioms / visiems ir akcentinei sienai (N.Apdaila.finish, mat-picker.js) – BE naršyklės (vm).
//  1. scopeOf: room = 1 kambarys; all = visi vidaus; wet – tik šlapios; plytelės – tik šlapioms; sienos / lubos – ne pirčiai.
//  2. quote nekeičia projekto; delta = N.Core.derive(po).cost.total − prieš; apply = tas pats pokytis ir viena _rev.
//  3. Nežinoma medžiaga / lizdas / apimtis / kambarys – klaida, projektas nepasikeitęs; to paties id taikymas – delta 0.
//  4. Akcentinė siena: sideQuote / applySide – tik tos sienos m², id '-' grąžina kambario medžiagą; atspalvis „id~rrggbb“ veikia.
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

const MINE = ['js/apdaila-grindys.js', 'js/mat-picker.js'];
for (const f of MINE) if (!order.includes(f)) order.push(f);
const failed = [];
for (const f of order) {
  if (!f.startsWith('js/core/') && !WANT.has(f) && !MINE.includes(f)) continue;
  const fp = path.join(APP, f);
  if (!fs.existsSync(fp)) continue;
  try { vm.runInContext(fs.readFileSync(fp, 'utf8'), sb, { filename: f }); } catch (e) { failed.push(f + ': ' + e.message.split('\n')[0]); }
}
const N = sb.N, F = N.Apdaila && N.Apdaila.finish;
chk(!failed.length && F && typeof F.quote === 'function', 'N.Apdaila.finish įsikelia be naršyklės', failed.join(' || '));
const load = (id) => { const p = N.normalize(JSON.parse(fs.readFileSync(path.join(__dirname, 'golden/projects', id + '.json'), 'utf8'))); if (N.Core.migrate) N.Core.migrate(p); return p; };
const total = (p) => N.Core.derive(p).cost.total;
const near = (a, b, d = 0.02) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= d;

for (const id of ['seimos-100', 'mansarda-130']) {
  const p = load(id), rooms = p.rooms.filter((r) => !N.isOutdoor(r));
  const r0 = rooms.find((r) => r.type === 'living') || rooms[0], wet = rooms.filter((r) => (N.ROOM_TYPES[r.type] || {}).wet);
  chk(F.scopeOf(p, r0.id, 'floor', 'room').length === 1, id + ': room = 1 kambarys');
  chk(F.scopeOf(p, r0.id, 'floor', 'all').length === rooms.length, id + ': all = visi vidaus kambariai', F.scopeOf(p, r0.id, 'floor', 'all').length + '/' + rooms.length);
  chk(F.scopeOf(p, r0.id, 'tile', 'all').every((r) => (N.ROOM_TYPES[r.type] || {}).wet), id + ': plytelės – tik šlapioms');
  chk(F.scopeOf(p, r0.id, 'floor', 'type').every((r) => r.type === r0.type), id + ': type – to paties tipo');
  // klaidos
  chk(!F.quote(p, r0.id, 'floor', 'room', 'nera-tokios').ok && !F.quote(p, r0.id, 'grindys', 'room', 'fl-oak-white').ok && !F.quote(p, r0.id, 'floor', 'visur', 'fl-oak-white').ok && !F.quote(p, 'nera', 'floor', 'room', 'fl-oak-white').ok, id + ': klaidos – medžiaga, lizdas, apimtis, kambarys');
  const base = total(p), rev0 = p._rev || 0, fl0 = rooms.map((r) => r.floor);
  // quote nekeičia
  const mat = 'fa-pl-azuolas-1';
  const q = F.quote(p, r0.id, 'floor', 'all', mat);
  chk(q.ok && q.rooms.length > 1 && JSON.stringify(rooms.map((r) => r.floor)) === JSON.stringify(fl0) && (p._rev || 0) === rev0, id + ': quote projekto nekeičia, kambarių ' + q.rooms.length + ', delta ' + q.delta + ' €', JSON.stringify([q.rooms.length, q.delta]));
  const a = F.apply(p, r0.id, 'floor', 'all', mat);
  chk(a.ok && near(total(p) - base, a.delta, 0.05) && near(a.delta, q.delta, 0.05), id + ': apply delta = tikras sąmatos pokytis', [total(p) - base, a.delta, q.delta].join(' / '));
  chk(rooms.every((r) => !a.rooms.includes(r.id) || r.floor === mat) && (p._rev || 0) === rev0 + 1, id + ': apply: grindys pakeistos, viena _rev');
  const again = F.quote(p, r0.id, 'floor', 'all', mat);
  chk(again.ok && again.rooms.length === 0 && again.delta === 0, id + ': tos pačios medžiagos taikymas – delta 0, kambarių 0');
  // sienų atspalvis
  const tint = F.quote(p, r0.id, 'wall', 'room', 'paint-white~aabbcc');
  chk(tint.ok === true || /Nežinoma medžiaga/.test(tint.reason), id + ': atspalvis: ' + (tint.ok ? 'delta ' + tint.delta : tint.reason));
  // šlapioms
  if (wet.length) { const wq = F.apply(p, wet[0].id, 'tile', 'wet', 'tile-white-big'); chk(wq.ok, id + ': plytelės šlapioms: ' + (wq.ok ? wq.rooms.length + ' patalpos, ' + wq.delta + ' €' : wq.reason)); }
  // akcentinė siena
  const sq = F.sideQuote(p, r0.id, 0, 'clinker-red');
  const rb = JSON.stringify(r0.sideMat || null);
  chk(sq.ok && JSON.stringify(r0.sideMat || null) === rb, id + ': sideQuote nekeičia, delta ' + sq.delta + ' €');
  const sa = F.applySide(p, r0.id, 0, 'clinker-red');
  chk(sa.ok && r0.sideMat && r0.sideMat[0] === 'clinker-red' && near(sa.delta, sq.delta, 0.05), id + ': applySide: siena 0 = klinkeris, delta ' + sa.delta + ' €');
  const sb2 = F.applySide(p, r0.id, 0, '-');
  chk(sb2.ok && !r0.sideMat, id + ': applySide „-“ grąžina kambario medžiagą');
  chk(!F.applySide(p, r0.id, 99, 'clinker-red').ok, id + ': nėra tokios sienos – klaida');
}
const bad = out.filter((x) => !x.ok);
bad.forEach((x) => console.log('KLAIDA ' + x.name + (x.info ? ' – ' + x.info : '')));
console.log(bad.length ? 'APDAILA TAIKYMAS NEPAVYKO: ' + bad.length + '/' + out.length : 'APDAILA TAIKYMAS OK ' + out.length + '/' + out.length + ' – kambarys / tipas / šlapios / visi, akcentinė siena, delta = tikras sąmatos pokytis');
process.exit(bad.length ? 1 : 0);
