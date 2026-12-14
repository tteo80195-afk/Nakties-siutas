#!/usr/bin/env node
/* V2-E7 (agentas MM): medžiagų katalogas ir paletės.
   1. data/materials/MAT-*.json – rankomis prižiūrimi įrašai (36 + 3 pavyzdinės medžiagos iš ARCHITEKTURA-v2-moduliai.txt
      „Medžiagų katalogas“ ir 8 produktų apdailos lizdams front / carcass / frame / fabric / fence).
   2. data/materials/legacy/<grupė>.json – SUGENERUOJAMA iš N.MAT (catalog.js, catalog-plus.js, kat-import.js): kiekvienas N.MAT id,
      kurio dar neturi rankinis įrašas (legacyId), gauna įrašą MAT-N-<ID>. Taip aprėptis pilna – 0 trūkstamų.
   3. data/rules/materials/*.json – medžiagų taisyklės (R-MAT-COMPLEX-INSUL), įterpiamos į JS.
   4. data/palettes/*.json – SUGENERUOJAMA: 15 stilių (N.STYLES, styles.js) → paletės su išorės ir vidaus vaidmenimis;
      8 interjero paketai (data/styles/*.json) → paletės (paletė + baldų rinkinys = stiliaus paketas).
   5. app/js/core/materials-data.js – visa tai įterpta į JS (programa veikia ir be serverio), N.Core.MATERIALS_DATA.
   Viskas tikrinama pagal data/materials/schema.json (tools/json-schema-lite.js); klaida – išeitis 1, niekas neįrašoma.
   Naudojimas: node tools/materials-gen.js          (tests/materials.node.js tikrina, kad JSON ir JS kopijos sutampa)
               node tools/materials-gen.js --check  (tik patikra, nieko nerašo) */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { validate } = require('./json-schema-lite');
const root = path.join(__dirname, '..');
const MDIR = path.join(root, 'data/materials');
const LDIR = path.join(MDIR, 'legacy');
const PDIR = path.join(root, 'data/palettes');
const OUT = path.join(root, 'app/js/core/materials-data.js');
const CHECK = process.argv.includes('--check');

/* ---------- programos duomenys (N.MAT, N.PRICES, N.STYLES) be naršyklės ---------- */
/** Programos JS failai vm kontekste (be naršyklės). extra – papildomi app/js failai po jų (pvz. core/materials-data.js, core/materials.js). */
function loadApp(extra = []) {
  const ctx = { console: { log() {}, warn() {}, error() {}, info() {} }, setTimeout, clearTimeout };
  ctx.window = ctx;
  ctx.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  vm.createContext(ctx);
  const JS = path.join(root, 'app/js');
  for (const f of ['i18n.js', 'core/structure.js', 'core/format.js', 'core/pricebook.js', 'model.js', 'catalog.js', 'catalog-plus.js', 'styles.js',
    'prices-sheet.js', 'prices.js', 'prices-site.js', 'site-prices.js', 'kat-data.js', 'kat-import.js'].concat(extra)) {
    vm.runInContext(fs.readFileSync(path.join(JS, f), 'utf8'), ctx, { filename: f });
  }
  return ctx.N;
}
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

/* ---------- legacy N.MAT → medžiagos įrašas ---------- */
const SETS = readJson(path.join(MDIR, 'sets.json')).sets;
const DEFAULT_SET = {};
for (const [id, s] of Object.entries(SETS)) for (const t of s.defaultFor || []) DEFAULT_SET[t] = id;
const idOf = (legacy) => 'MAT-N-' + String(legacy).toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');
// tileDims (parts3d/a-core.js) – tas pats algoritmas, kad plytelių mastelis nepasikeistų
function tileDimsCm(m) {
  if (m.tex !== 'tile' && m.tex !== 'marble') return null;
  if (m.tileWH) return m.tileWH.slice(0, 2).map(Number);
  const r = /(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)/.exec(m.name || '');
  if (r) return [parseFloat(r[1].replace(',', '.')), parseFloat(r[2].replace(',', '.'))];
  const t = m.tile || 60;
  return [t, t];
}
const WOOD_TEX = new Set(['wood', 'herring', 'woodfine', 'deck', 'sidingH', 'sidingV']);
const isPaint = (m) => !!m.paint || m.price === 'SAP-02' || /^Dažai/.test(m.name || '');
/** Kuris skenuotas rinkinys: šeimos taisyklės iš pavyzdžių (MAT-PAINT-*, MAT-CEIL-GK, MAT-FLR-EPOXY, MAT-ROOF-SEAM – procedūrinės;
    MAT-DECK-COMP – WoodSiding008), kitaip – buvęs a-scan.js SCAN_PBR pagal tex. */
function setOf(m) {
  if (m.tex === 'plaster' && (isPaint(m) || m.price === 'LUB-01' || m.price === 'LUB-02')) return null;
  if (m.price === 'GRI-17') return null;
  if (m.tex === 'seam' && m.price === 'STD-03') return null;
  if (m.tex === 'deck') return 'WoodSiding008';
  return DEFAULT_SET[m.tex] || null;
}
/** Lentos (mm) pagal kainos kodą / pavadinimą – kaip pavyzdžiuose (GRI-12 180×1800, GRI-03 190×1285, GRI-04 180×1220…). */
function boardsOf(m) {
  const n = m.name || '', c = m.price || '';
  if (m.tex === 'deck') return { type: 'boards', w: 140, h: 4000, joint: 5 };
  if (m.tex === 'sidingH' || m.tex === 'sidingV') {
    const w = /lamel/i.test(n) ? 60 : c === 'FAS-08' ? 140 : c === 'FAS-02' ? 140 : 120;
    return Object.assign({ type: 'siding', w }, m.tex === 'sidingV' ? { dir: 'v' } : {});
  }
  if (m.tex === 'wood') {
    if (m.group === 'worktop') return null;
    if (c === 'GRI-07' || /plytel/i.test(n)) return { type: 'boards', w: 200, h: 1200 }; // medžio imitacijos plytelės
    if (c === 'GRI-03' || c === 'GRI-10' || /laminat/i.test(n)) return { type: 'boards', w: 190, h: 1285 };
    if (c === 'GRI-04' || /vinil|SPC/i.test(n)) return { type: 'boards', w: 180, h: 1220 };
    if (c === 'GRI-14') return { type: 'boards', w: 180, h: 1092 };
    if (m.group === 'floor') return { type: 'boards', w: 180, h: 1800 };
    return null;
  }
  if (m.tex === 'herring') return { type: 'herringbone', w: 150, h: 600 }; // a-pbr.js herring: 8 lentų pločiai 1,2 m, L = 4W
  return null;
}
function patternOf(m) {
  const td = tileDimsCm(m);
  if (td) return { type: 'tiles', w: Math.round(td[0] * 100) / 10, h: Math.round(td[1] * 100) / 10, joint: m.tex === 'marble' ? 2 : 3 };
  if (WOOD_TEX.has(m.tex)) return boardsOf(m);
  if (m.tex === 'brick') return { type: 'bricks' };
  if (m.tex === 'rooftile') return { type: 'rooftiles' };
  if (m.tex === 'seam') return { type: m.price === 'STD-03' ? 'seam' : 'corrugated', w: m.price === 'STD-03' ? 500 : 250 };
  return null;
}
const HATCH = { wood: 'wood', herring: 'wood', woodfine: 'wood', deck: 'wood', sidingH: 'wood', sidingV: 'wood', tile: 'tile', marble: 'tile', stone: 'stone',
  concrete: 'concrete', plaster: 'plaster', brick: 'brick', rooftile: 'rooftile', seam: 'metal', grass: 'grass', gravel: 'earth', paving: 'paving', carpet: 'fabric', water: 'water' };
function hatchOf(m) {
  if (m.tex === 'plaster' && isPaint(m)) return 'none';
  if (m.tex === 'panel') return m.group === 'facade' ? 'concrete' : 'none';
  return HATCH[m.tex] || 'none';
}
function slotsOf(m) {
  switch (m.group) {
    case 'floor': return ['floor'];
    case 'wall': case 'tile': return ['wall.in'];
    case 'ceil': return ['ceiling'];
    case 'facade': return ['brick', 'stone', 'panel', 'concrete'].includes(m.tex) ? ['facade', 'plinth'] : ['facade'];
    case 'roof': return ['roof.cover'];
    case 'worktop': return ['top'];
    case 'out': return m.tex === 'deck' ? ['deck'] : m.tex === 'grass' ? ['lawn'] : m.tex === 'water' ? ['water'] : ['paving'];
    default: throw new Error('Nežinoma N.MAT grupė: ' + m.group + ' (' + m.id + ')');
  }
}
const COMPLEX = new Set(['FAS-01', 'FAS-12']); // tinkuojamas fasadas su šiltinimu (EPS / akmens vata 20 cm)
const COMPLEX_INS = { 'FAS-01': 'SIL-01', 'FAS-12': 'SIL-02' };
function fromLegacy(m, P) {
  const set = setOf(m), pattern = patternOf(m);
  const fit = set && pattern && (pattern.type === 'tiles' || ((pattern.type === 'boards' || pattern.type === 'siding') && SETS[set].strips)) ? 'pattern' : 'real';
  const pr = m.price ? P[m.price] : null;
  const rec = {
    id: idOf(m.id), name: m.name, short: m.short || undefined, code: m.code || undefined, legacyId: m.id, group: m.group, slots: slotsOf(m),
    color: (m.color || '#cccccc').toLowerCase(), tint: true,
    pbr: Object.assign({ tex: m.tex, set, realSize: set ? SETS[set].realSize : null, fit }, m.tex === 'sidingV' ? { rotate: true } : {}, { lod: { preview: '1K', render: '1K' }, fallback: 'procedural' }),
    pattern,
    hatch: hatchOf(m),
    build: Object.assign(
      { price: m.price ? { code: m.price, mult: m.mult != null ? m.mult : 1 } : null },
      m.price ? {} : { pricedBy: 'none' },
      { unit: (pr && pr.u) || 'm²', complex: COMPLEX.has(m.price) },
      COMPLEX.has(m.price) ? { includes: [{ code: COMPLEX_INS[m.price], thicknessMM: 200, note: 'Šiltinimas 20 cm įskaičiuotas ' + m.price + ' kainoje' }] } : {},
      m.group === 'roof' ? { pitchDeg: m.flat ? [1, 5] : [14, 60] } : {}),
    source: set ? { license: 'CC0', name: 'ambientCG ' + set, url: SETS[set].url } : { license: 'own', name: 'Procedūrinė tekstūra (parts3d/a-pbr.js) – ' + m.tex },
    kat: m.kat || undefined,
    generated: true,
  };
  if (m.tex === 'water') rec.pbr.fallback = 'procedural';
  return JSON.parse(JSON.stringify(rec)); // be undefined laukų
}

/* ---------- paletės ---------- */
function palettes(N, matByLegacy) {
  const out = [];
  const ref = (legacy, extra) => {
    if (legacy == null) return null;
    const m = matByLegacy.get(legacy);
    return m ? Object.assign({ mat: m.id }, extra || {}) : Object.assign({ product: legacy }, extra || {});
  };
  const col = (mat, color) => (color ? { mat, color: String(color).toLowerCase() } : null);
  for (const [key, S] of Object.entries(N.STYLES)) {
    const ext = {
      'facade.main': ref(S.facade), 'facade.accent': ref(S.upper), plinth: col('MAT-PLINTH-GRAPHITE', S.plinth),
      'roof.cover': ref(S.roofPitched), 'roof.cover.flat': ref(S.roofFlat), 'frame.out': col('MAT-FRAME-PVC', S.frame),
      paving: { mat: 'MAT-PAV-BLOCK' }, fence: col('MAT-FENCE-PAINT', S.extDoorColor),
    };
    const fl = S.floor || {};
    const int = {
      'floor.day': ref(fl.day), 'floor.night': ref(fl.night), 'floor.wet': ref(fl.wet), 'floor.hall': ref(fl.hall), 'floor.tech': ref(fl.tech),
      'wall.in': ref(S.wall), 'wall.in.bed': ref(S.bed), 'wall.in.kids': ref(S.kids), 'wall.in.office': ref(S.office), 'wall.accent': ref(S.accent),
      ceiling: ref(S.ceil), 'wall.in.wet': ref(S.tile), front: col('MAT-FIN-LAMINATE', S.kitchen), top: ref(S.worktop),
      fabric: col('MAT-FABRIC-WOVEN', S.fabric), carcass: col('MAT-FIN-OAK-VENEER', S.wood), 'frame.in': col('MAT-FRAME-PVC', S.frame),
    };
    out.push({
      id: 'PAL-' + key, kind: 'style', style: key, name: S.name, note: S.note, generated: true, source: 'app/js/styles.js N.STYLES.' + key,
      exterior: ext, interior: int,
      products: { intDoor: S.intDoor || null, door: S.door || null, extDoor: S.extDoor || null, extDoorColor: S.extDoorColor || null },
      swatch: S.swatch || [],
    });
  }
  const SD = path.join(root, 'data/styles');
  const order = readJson(path.join(SD, 'index.json')).order;
  for (const id of order) {
    const K = readJson(path.join(SD, id + '.json'));
    const k = K.kitchen || {}, b = K.bath || {};
    out.push({
      id: 'PACK-' + id, kind: 'pack', pack: id, name: K.name, note: K.note, generated: true, source: 'data/styles/' + id + '.json',
      interior: {
        'wall.in': ref(K.walls), 'wall.accent': ref(K.accent && K.accent.id, K.accent && K.accent.qty ? { qty: K.accent.qty } : null),
        'wall.accent.bed': ref(K.accentBedroom && K.accentBedroom.id), 'floor.day': ref(K.floor), 'floor.wet': ref(b.floor), 'wall.in.wet': ref(b.walls),
        top: ref(k.worktop), splash: ref(k.splash), front: ref(k.fronts && k.fronts[0] && k.fronts[0].id),
      },
      furniture: 'data/styles/' + id + '.json',
      swatch: (K.palette || []).map((x) => ({ role: x.role, id: x.id })),
    });
  }
  // null vaidmenys paliekami (stilius sąmoningai be akcento / be viršutinio fasado)
  return out;
}

/* ---------- surinkimas ---------- */
function build() {
  const N = loadApp();
  const schema = readJson(path.join(MDIR, 'schema.json'));
  const slots = readJson(path.join(MDIR, 'slots.json'));
  const errs = [];
  const hand = fs.readdirSync(MDIR).filter((f) => /^MAT-.*\.json$/.test(f)).sort().map((f) => {
    const r = readJson(path.join(MDIR, f));
    if (r.id + '.json' !== f) errs.push(f + ': id „' + r.id + '“ nesutampa su failo vardu');
    return r;
  });
  const claimed = new Map();
  for (const r of hand) if (r.legacyId) {
    if (claimed.has(r.legacyId)) errs.push(`legacyId ${r.legacyId}: ${claimed.get(r.legacyId)} ir ${r.id}`);
    claimed.set(r.legacyId, r.id);
    if (!N.MAT[r.legacyId]) errs.push(r.id + ': legacyId „' + r.legacyId + '“ nėra N.MAT');
  }
  const groups = {};
  for (const m of Object.values(N.MAT)) {
    if (claimed.has(m.id)) continue;
    (groups[m.group] = groups[m.group] || []).push(fromLegacy(m, N.PRICES));
  }
  const all = hand.concat(...Object.keys(groups).sort().map((g) => groups[g]));
  const ids = new Set();
  for (const r of all) {
    if (ids.has(r.id)) errs.push('pasikartojantis id ' + r.id);
    ids.add(r.id);
    for (const e of validate(schema, r)) errs.push(r.id + ' ' + e);
  }
  const matByLegacy = new Map(all.filter((r) => r.legacyId).map((r) => [r.legacyId, r]));
  const pals = palettes(N, matByLegacy);
  for (const p of pals) for (const part of ['exterior', 'interior']) for (const [role, v] of Object.entries(p[part] || {})) {
    if (v && v.mat && !ids.has(v.mat)) errs.push(`${p.id}.${part}.${role}: nėra medžiagos ${v.mat}`);
    if (!(role in slots.roles[part])) errs.push(`${p.id}.${part}: nežinomas vaidmuo ${role}`);
  }
  return { N, schema, slots, hand, groups, all, pals, errs };
}
function main() {
  const t0 = Date.now();
  const B = build();
  if (B.errs.length) { console.error('KLAIDOS (' + B.errs.length + '):\n  ' + B.errs.slice(0, 40).join('\n  ')); process.exit(1); }
  const files = new Map();
  const legacyFile = (g) => path.join(LDIR, g + '.json');
  for (const g of Object.keys(B.groups).sort()) {
    const body = '{\n "generated": true,\n "source": "N.MAT grupė „' + g + '“ (catalog.js, catalog-plus.js, kat-import.js) – node tools/materials-gen.js; rankomis neredaguoti, keisti N.MAT arba perkelti įrašą į data/materials/MAT-*.json",\n "materials": [\n  ' +
      B.groups[g].map((r) => JSON.stringify(r)).join(',\n  ') + '\n ]\n}\n';
    files.set(legacyFile(g), body);
  }
  for (const p of B.pals) files.set(path.join(PDIR, p.id + '.json'), JSON.stringify(p, null, 1) + '\n');
  const RDIR = path.join(root, 'data/rules/materials');
  const rules = [].concat(...fs.readdirSync(RDIR).filter((f) => f.endsWith('.json')).sort().map((f) => readJson(path.join(RDIR, f)).rules.map((r) => Object.assign({}, r, { file: 'data/rules/materials/' + f }))));
  // id unikalūs tarp visų N.Core.Rules taisyklių (data/rules/interior – tools/rules-gen.js)
  const IDIR = path.join(root, 'data/rules/interior'), seen = new Set();
  if (fs.existsSync(IDIR)) for (const f of fs.readdirSync(IDIR).filter((x) => x.endsWith('.json'))) for (const r of readJson(path.join(IDIR, f)).rules || []) seen.add(r.id);
  for (const r of rules) { if (seen.has(r.id)) { console.error('Taisyklės id kartojasi: ' + r.id); process.exit(1); } seen.add(r.id); }
  for (const r of rules) { // N.Core.Rules formatas (core/rules.js, tools/rules-gen.js)
    const bad = [!/^R-[A-Z]+-[A-Z-]+$/.test(r.id) && 'id', !['block', 'warn', 'auto'].includes(r.level) && 'level', !r.scope && 'scope', !r.assert && 'assert', !(r.fix && r.fix.action) && 'fix.action'].filter(Boolean);
    if (bad.length) { console.error('Taisyklė ' + r.id + ': ' + bad.join(', ')); process.exit(1); }
  }
  const data = { sets: readJson(path.join(MDIR, 'sets.json')).sets, slots: B.slots, materials: B.all, palettes: B.pals, rules };
  const js = `/* Sugeneruota iš data/materials/*.json, data/materials/legacy/*.json ir data/palettes/*.json (node tools/materials-gen.js) – rankomis neredaguoti.
   ${B.all.length} medžiagos (${B.hand.length} rankinės, ${B.all.length - B.hand.length} sugeneruotos iš N.MAT), ${B.pals.length} paletės. API – core/materials.js (N.Core.materials). */
(function () {
  const N = (window.N = window.N || {});
  N.Core = N.Core || {};
  N.Core.MATERIALS_DATA = {
  "sets": ${JSON.stringify(data.sets)},
  "slots": ${JSON.stringify(data.slots)},
  "materials": [
${data.materials.map((r) => '   ' + JSON.stringify(r)).join(',\n')}
  ],
  "palettes": [
${data.palettes.map((r) => '   ' + JSON.stringify(r)).join(',\n')}
  ],
  "rules": ${JSON.stringify(data.rules)}
  };
  // N.Core.Rules (core/rules.js): tik medžiagų skyrius – kitų skyrių (interior – tools/rules-gen.js) neliečiame
  N.RULES_DATA = N.RULES_DATA || {};
  N.RULES_DATA.materials = N.Core.MATERIALS_DATA.rules;
})();
`;
  files.set(OUT, js);
  // pasenę sugeneruoti failai (grupė / paletė išnyko)
  const stale = [];
  for (const [dir, re] of [[LDIR, /\.json$/], [PDIR, /^(PAL|PACK)-.*\.json$/]]) if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (re.test(f) && !files.has(path.join(dir, f))) stale.push(path.join(dir, f));
  let diff = stale.length;
  for (const [f, body] of files) if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== body) diff++;
  if (CHECK) {
    console.log(diff ? `NESUTAMPA: ${diff} failai pasenę – paleiskite node tools/materials-gen.js` : `OK: ${B.all.length} medžiagos, ${B.pals.length} paletės, sugeneruoti failai atnaujinti`);
    process.exit(diff ? 1 : 0);
  }
  fs.mkdirSync(LDIR, { recursive: true });
  fs.mkdirSync(PDIR, { recursive: true });
  for (const f of stale) fs.unlinkSync(f);
  for (const [f, body] of files) if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== body) fs.writeFileSync(f, body);
  console.log(`Įrašyta: ${B.all.length} medžiagos (${B.hand.length} rankinės + ${B.all.length - B.hand.length} iš N.MAT, ${Object.keys(B.groups).length} grupės), ${B.pals.length} paletės, ` +
    `${path.relative(root, OUT)} ${(js.length / 1024).toFixed(0)} KB, ${Date.now() - t0} ms`);
}
if (require.main === module) main();
module.exports = { build, loadApp, fromLegacy, idOf };
