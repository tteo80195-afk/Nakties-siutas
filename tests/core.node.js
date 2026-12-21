// V2 (agentas S3): branduolio testas BE NARŠYKLĖS – `npm run test:core`.
// vm smėlio dėžėje įkeliami app/js/core/*.js (index.html tvarka) ir minimalūs modelio failai (be UI, be 3D), tada
// N.Core.derive(p) 3 šablonams iš tests/golden/projects/<šablonas>.json (eksportuota iš naršyklės: node tests/v2-derive.js --export).
// Tikrinama: D.areas (naud, bendr, statybinis) ir kiekvieno kambario grynasis plotas = auksinis vaizdas tests/golden/<šablonas>.json;
// D.rooms, D.walls (core/walls.js raktai), D.slabs (core/structure.js), D.takeoff (core/takeoff.js), D tingumas ir talpykla; ≤ 10 s.
// D.cost, D.energy, D.norms – suskaičiuojami be naršyklės; jų sutapimą su naršykle tikrina tests/v2-derive.js (node tests/core.node.js --json).
const vm = require('vm'), fs = require('fs'), path = require('path');
const T0 = Date.now();
const APP = path.join(__dirname, '../app');
const TPL = ((process.argv.slice(2).find((a) => !a.startsWith('--'))) || 'seimos-100,mansarda-130,su-rusiu').split(',');
const out = []; const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : String(info) });

// --- smėlio dėžė: window = globalus objektas, minimalus document / localStorage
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
// minimalus modelis: branduolys + modelis, katalogas, kainos, pastogė, sąmata, reljefas, stogas, normos (be UI / 3D / PDF)
const WANT = new Set(['js/i18n.js', 'js/model.js', 'js/catalog.js', 'js/catalog-plus.js', 'js/stairs.js', 'js/styles.js', 'js/prices-sheet.js', 'js/prices.js', 'js/prices-site.js', 'js/site-prices.js', 'js/kat-data.js', 'js/kat-import.js', 'js/catalog-variants.js', 'js/attic.js', 'js/estimate.js', 'js/terrain.js', 'js/roofgeo.js', 'js/norms.js', 'js/plan2d.js', 'js/furncheck.js', 'js/struct-data.js', 'js/tarpatramis.js', 'js/structcheck.js', 'js/engineering.js', 'js/schedule-data.js', 'js/grk-data.js', 'js/schedule.js', 'js/templates.js', 'js/generator.js', 'js/price-unc.js', 'js/pro.js', 'js/renovacija.js', 'js/kitchen.js']);
const loaded = [], failed = [];
for (const f of order) {
  if (!f.startsWith('js/core/') && !WANT.has(f)) continue;
  const fp = path.join(APP, f);
  if (!fs.existsSync(fp)) continue;
  try { vm.runInContext(fs.readFileSync(fp, 'utf8'), sb, { filename: f }); loaded.push(f); } catch (e) { failed.push(f + ': ' + e.message.split('\n')[0]); }
}
const N = sb.N;
const core = loaded.filter((f) => f.startsWith('js/core/'));
chk(N && N.Core && typeof N.Core.derive === 'function' && typeof N.Core.areas === 'function', `įkelta ${loaded.length} failų (core ${core.length}), N.Core.derive ir N.Core.areas yra`, failed.slice(0, 3).join(' || '));
chk(!failed.some((f) => f.startsWith('js/core/')), 'visi core/*.js įsikelia be naršyklės', failed.filter((f) => f.startsWith('js/core/')).join(' || '));
const JSON_MODE = process.argv.includes('--json'), JSON_OUT = {};

const near = (a, b, d = 0.011) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= d;
for (const id of TPL) {
  const fp = path.join(__dirname, 'golden/projects', id + '.json'), gp = path.join(__dirname, 'golden', id + '.json');
  if (!fs.existsSync(fp)) { chk(false, `${id}: nėra ${path.relative(path.join(__dirname, '..'), fp)} (node tests/v2-derive.js --export)`); continue; }
  const p = N.normalize(JSON.parse(fs.readFileSync(fp, 'utf8')));
  if (N.Core.migrate) N.Core.migrate(p);
  const G = JSON.parse(fs.readFileSync(gp, 'utf8'));
  const t0 = Date.now();
  const D = N.Core.derive(p);
  const lazy = !D.has('cost') && !D.has('areas');
  const A = D.areas;
  const bad = [];
  if (!near(A.naud, G.areas.naud) || !near(A.bendr, G.areas.bendr) || !near(A.build, G.areas.gross)) bad.push(`plotai ${A.naud}/${A.bendr}/${A.build} ≠ auksiniai ${G.areas.naud}/${G.areas.bendr}/${G.areas.gross}`);
  if (!(A.axis > A.bendr && A.build > A.axis)) bad.push('statybinis > ašys > bendrasis nesilaiko');
  let nr = 0;
  Object.entries(G.rooms).forEach(([rid, v]) => {
    const r = p.rooms.find((q) => q.id === rid);
    if (!r) return bad.push('nėra kambario ' + rid);
    if (N.isOutdoor(r)) return;
    nr++;
    const d = D.rooms[rid];
    if (!d || !near(d.netArea, v)) bad.push(`${rid}: D.rooms.netArea ${d && d.netArea} ≠ ${v}`);
  });
  const W = D.walls, wk = N.Core.walls ? N.Core.walls.keys(p) : [];
  const covered = wk.filter((k) => Object.values(W).some((w) => w.keys.includes(k))).length;
  if (wk.length && covered !== wk.length) bad.push(`D.walls aprėpia ${covered}/${wk.length} raktų`);
  const slabsN = N.Core.Structure ? (N.Core.Structure.slabsD || N.Core.Structure.slabs)(p).length : 0;
  if (D.slabs.length !== slabsN) bad.push(`D.slabs ${D.slabs.length} ≠ ${slabsN}`);
  const RL = N.Core.roofs ? N.Core.roofs.list(p) : [];
  if (!RL.length || D.roofs.length !== RL.length || D.roofs.some((r) => !r.id || !r.kind || r.level == null)) bad.push(`D.roofs ${D.roofs.length} ≠ N.Core.roofs.list ${RL.length}`);
  if (D.takeoff.src !== 'core/takeoff' || !D.takeoff.lines.length) bad.push(`D.takeoff ${D.takeoff.src} ${D.takeoff.lines.length}`);
  // sąmata, normos, energija: turi būti suskaičiuojami ir sutapti su seniais keliais (N.estimate, N.Norms); su naršykle lygina tests/v2-derive.js (--json)
  let extra = '';
  const R = { naud: A.naud, bendr: A.bendr, build: A.build, axis: A.axis, rooms: Object.fromEntries(Object.entries(D.rooms).map(([k, v]) => [k, v.netArea])) };
  try { const c = D.cost; R.total = c.total; R.stages = Object.fromEntries(c.stages.map((x) => [x.key, x.cost])); if (!(c.total > 0) || c !== D.cost) bad.push('D.cost'); extra += ` sąmata ${Math.round(c.total)} €`; } catch (e) { bad.push('D.cost: ' + e.message); }
  try { const e = D.energy; R.cls = e && e.cls; const n = D.norms; R.norms = n && n.list.length; if (!e || !n || !Array.isArray(n.list) || !n.counts) bad.push('D.energy / D.norms'); extra += `, klasė ${R.cls}, normų radinių ${R.norms}`; } catch (e) { bad.push('D.norms: ' + e.message); }
  JSON_OUT[id] = R;
  const same = N.Core.derive(p) === D;
  p._rev = (p._rev || 0) + 1;
  const fresh = N.Core.derive(p) !== D;
  if (!lazy || !same || !fresh) bad.push(`tingumas ${lazy}, talpykla ${same}, nauja po _rev ${fresh}`);
  chk(!bad.length, `${id}: D (${Date.now() - t0} ms) – plotai = auksiniai (naud ${A.naud.toFixed(2)}, statybinis ${A.build.toFixed(2)}), ${nr} kambarių netArea, ${covered} sienų raktų, ${D.slabs.length} perdangos, ${D.roofs.length} stogai, takeoff ${D.takeoff.lines.length} eil.${extra}`, bad.slice(0, 4).join(' || '));
}
// A schema: r.tileZones, r.ceilP – netinkama forma duoda tik įspėjimą (ne klaidą)
if (N.Core.validate) {
  const v = N.Core.validate({ schema: 2, settings: {}, walls: [], levels: [{ idx: 0, height: 280 }], rooms: [{ id: 'r1', level: 0, type: 'bath', pts: [[0, 0], [300, 0], [300, 300], [0, 300]], tileZones: [{ preset: 'shower', edge: 0, s0: 50, s1: 10, y0: 0, y1: 'a' }], ceilP: 5 }], openings: [], items: [] });
  const w = (v.warnings || []).join(' | ');
  chk(/tileZones\[0\]\.y1/.test(w) && /s1 < s0/.test(w) && /ceilP – reikia objekto/.test(w) && !(v.errors || []).some((e) => /tileZones|ceilP/.test(e)), 'schema: r.tileZones / r.ceilP – netinkama forma = įspėjimai', w.slice(0, 200));
}
const ms = Date.now() - T0;
chk(ms <= 10000, `trukmė ${ms} ms ≤ 10 s`);
if (JSON_MODE) { console.log(JSON.stringify(JSON_OUT)); process.exit(0); }
out.forEach((c) => console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.info ? ' – ' + c.info : '')));
if (failed.length) console.log('Neįsikėlė (ne core):', failed.join(' | '));
const ok = out.every((c) => c.ok);
console.log(ok ? `CORE (node): OK ${out.length}/${out.length}` : `CORE (node): KLAIDA ${out.filter((c) => !c.ok).length}/${out.length}`);
process.exit(ok ? 0 : 1);
