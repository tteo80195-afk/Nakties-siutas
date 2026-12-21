// V2-E7 medžiagų sistema (agentas MM) – patikra be naršyklės (node tests/materials.node.js).
//  1. data/materials/*.json ir legacy/*.json validuojasi pagal data/materials/schema.json; visos pavyzdinės medžiagos įtrauktos.
//  2. JSON = app/js/core/materials-data.js (node tools/materials-gen.js --check), paletės ir taisyklės – irgi.
//  3. Kiekvienas N.MAT id turi lygiai vieną atitikmenį (legacyId) – 0 trūkstamų; kaina, tex ir spalva sutampa su N.MAT.
//  4. Kiekvienas build.price kodas yra kainyne; €/m² lentelė (ARCHITEKTURA-v2-moduliai.txt) = PriceBook (m + d) × mult – visa lentelė.
//  5. source.license ∈ {CC0, MIT, Zlib, own}; kiekvienas šaltinis įrašytas docs/licencijos.md.
//  6. R-MAT-COMPLEX-INSUL: rinkinys su kompleksine medžiaga ir atskiru šiltinimo sluoksniu atmetamas (block).
//  7. Lizdai ir paletės: 15 dokumento lizdų, 15 stilių ir 8 paketai – paletė atkuria N.STYLES / data/styles; API fasadui ir produktams.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..');
const { validate } = require(path.join(root, 'tools/json-schema-lite.js'));
const gen = require(path.join(root, 'tools/materials-gen.js'));
const MDIR = path.join(root, 'data/materials');
const fails = [], notes = [];
let checks = 0;
const chk = (ok, msg, extra) => { checks++; if (!ok) fails.push(msg + (extra !== undefined ? ' – ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 300) : '')); };
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

// Dokumento lentelė „35 pavyzdinės medžiagos“ (iš tikrųjų 36 eilutės) + 3 nevizualinės: id, lizdai, PBR rinkinys (null – proced.), kodas, €/m²
const TABLE = [
  ['MAT-FLR-OAK-1S', 'floor', 'WoodFloor051', 'GRI-12', 50], ['MAT-FLR-OAK-HB', 'floor', null, 'GRI-13', 57], ['MAT-FLR-OAK-6S', 'floor', 'WoodFloor051', 'GRI-14', 28],
  ['MAT-FLR-LAM-OAK', 'floor', 'WoodFloor051', 'GRI-03', 20], ['MAT-FLR-LAM-WET', 'floor', 'WoodFloor051', 'GRI-10', 23], ['MAT-FLR-VINYL-OAK', 'floor', 'WoodFloor051', 'GRI-04', 30],
  ['MAT-FLR-TILE-60', 'floor,wall.in', 'Tiles107', 'GRI-07', 46], ['MAT-FLR-TILE-120', 'floor', 'Tiles107', 'GRI-15', 83], ['MAT-FLR-MOSAIC', 'floor,wall.in', 'Tiles107', 'GRI-16', 90],
  ['MAT-FLR-MICRO', 'floor,wall.in', 'Concrete034', 'GRI-08', 75], ['MAT-FLR-EPOXY', 'floor', null, 'GRI-17', 46], ['MAT-FLR-CARPET', 'floor', null, 'GRI-18', 20],
  ['MAT-PAINT-W01', 'wall.in,ceiling', null, 'SAP-02', 20], ['MAT-PAINT-SAGE', 'wall.in', null, 'SAP-02', 20], ['MAT-TILE-WALL-30x60', 'wall.in', 'Tiles107', 'SAP-04', 52],
  ['MAT-PLASTER-DECO', 'wall.in', 'Plaster001', 'SAP-05', 28], ['MAT-CLINKER-INT', 'wall.in', 'Bricks105', 'SAP-07', 61], ['MAT-CEIL-GK', 'ceiling', null, 'LUB-01', 38],
  ['MAT-CEIL-WOOD', 'ceiling', 'WoodSiding008', 'LUB-03', 32], ['MAT-PLASTER-EXT-W', 'facade', 'Plaster001', 'FAS-10', 23], ['MAT-PLASTER-EPS', 'facade', 'Plaster001', 'FAS-01', 60],
  ['MAT-LARCH-GREY', 'facade', 'WoodSiding008', 'FAS-09', 54], ['MAT-THERMOWOOD', 'facade', 'WoodSiding008', 'FAS-08', 61], ['MAT-CLINKER-RED', 'facade', 'Bricks105', 'FAS-03', 66],
  ['MAT-FIBRE-GREY', 'facade', null, 'FAS-04', 90], ['MAT-SLATE-FAC', 'facade', null, 'FAS-07', 99], ['MAT-PLINTH-GRAPHITE', 'plinth', 'Concrete034', 'FAS-06', 50],
  ['MAT-ROOF-CONC', 'roof.cover', 'RoofingTiles014A', 'STD-01', 54], ['MAT-ROOF-CERAMIC', 'roof.cover', 'RoofingTiles014A', 'STD-02', 81], ['MAT-ROOF-SEAM', 'roof.cover', null, 'STD-03', 72],
  ['MAT-ROOF-PROFILE', 'roof.cover', 'CorrugatedSteel007A', 'STD-04', 42], ['MAT-ROOF-GREEN', 'roof.cover', 'Grass004', 'STD-07', 90], ['MAT-PAV-BLOCK', 'paving', 'PavingStones128', 'APL-03', 65],
  ['MAT-GRAVEL', 'paving', null, 'APL-04', 18], ['MAT-LAWN', 'lawn', 'Grass004', 'APL-05', 3.5], ['MAT-DECK-COMP', 'deck', 'WoodSiding008', 'APL-06', 95],
  // nevizualinės: €/m² už 5 cm
  ['MAT-EPS-031', 'layer', null, 'SIL-01', 6.3], ['MAT-WOOL-035', 'layer', null, 'SIL-02', 9.0], ['MAT-PIR-022', 'layer', null, 'SIL-03', 11.0],
];
// Lauko dangos: vienintelis šaltinis – kainų lentelės lapas „Aplinka“ (V2-E8, app/js/site-prices.js; koordinatoriaus sprendimas,
// CEDREO.md). Dokumento APL-* lentelė – tik pavyzdys: jos kodai tikrinami tik kaip „nukrypimas įrašytas“ (build.note), nekrenta.
// Medžiagos kodas = N.MAT kodas (lapo „Aplinka“), €/m² = PriceBook to kodo.
const E8 = new Set(['MAT-PAV-BLOCK', 'MAT-GRAVEL', 'MAT-LAWN', 'MAT-DECK-COMP']);
const e8info = [];
// mastelis ir raštas, mm (dokumento stulpeliai „Mastelis“, „Raštas“)
const SCALE = {
  'MAT-FLR-OAK-1S': [[1800, 1800], { type: 'boards', w: 180, h: 1800 }], 'MAT-FLR-OAK-HB': [null, { type: 'herringbone', w: 110, h: 660 }], 'MAT-FLR-OAK-6S': [[1800, 1800], { w: 180, h: 1092 }],
  'MAT-FLR-LAM-OAK': [[1800, 1800], { w: 190, h: 1285 }], 'MAT-FLR-LAM-WET': [[1800, 1800], { w: 190, h: 1285 }], 'MAT-FLR-VINYL-OAK': [[1800, 1800], { w: 180, h: 1220 }],
  'MAT-FLR-TILE-60': [null, { type: 'tiles', w: 600, h: 600, joint: 2 }], 'MAT-FLR-TILE-120': [null, { w: 1200, h: 1200, joint: 2 }], 'MAT-FLR-MOSAIC': [null, { w: 25, h: 25, joint: 2 }],
  'MAT-FLR-MICRO': [[1100, 550], null], 'MAT-TILE-WALL-30x60': [null, { w: 300, h: 600, joint: 2 }], 'MAT-PLASTER-DECO': [[2000, 2000], null], 'MAT-CLINKER-INT': [[2400, 1200], { w: 240, h: 71 }],
  'MAT-CEIL-WOOD': [[1200, 1200], { w: 120 }], 'MAT-PLASTER-EXT-W': [[2000, 2000], null], 'MAT-PLASTER-EPS': [[2000, 2000], null], 'MAT-LARCH-GREY': [[1200, 1200], { w: 120 }],
  'MAT-THERMOWOOD': [[1200, 1200], { w: 140 }], 'MAT-CLINKER-RED': [[2400, 1200], { w: 240, h: 71 }], 'MAT-FIBRE-GREY': [null, { w: 1200, h: 2500 }], 'MAT-SLATE-FAC': [null, { w: 300, h: 600 }],
  'MAT-PLINTH-GRAPHITE': [[1100, 550], null], 'MAT-ROOF-CONC': [[2900, 2900], { w: 220, h: 290 }], 'MAT-ROOF-CERAMIC': [[2900, 2900], { w: 220, h: 290 }], 'MAT-ROOF-SEAM': [null, { w: 500 }],
  'MAT-ROOF-PROFILE': [[1000, 1000], { w: 250 }], 'MAT-ROOF-GREEN': [[1400, 1400], null], 'MAT-PAV-BLOCK': [[3500, 3500], null], 'MAT-LAWN': [[1400, 1400], null], 'MAT-DECK-COMP': [[1200, 1200], { w: 140, h: 4000 }],
};
const DOC_SLOTS = ['wall.in', 'wall.out', 'floor', 'ceiling', 'facade', 'plinth', 'roof.cover', 'frame.in', 'frame.out', 'front', 'carcass', 'top', 'fabric', 'paving', 'deck'];
const EXT_ROLES = ['facade.main', 'facade.accent', 'plinth', 'roof.cover', 'frame.out', 'paving', 'fence'];

/* ---------- 1. schema ---------- */
const schema = readJson(path.join(MDIR, 'schema.json'));
const handFiles = fs.readdirSync(MDIR).filter((f) => /^MAT-.*\.json$/.test(f)).sort();
const hand = handFiles.map((f) => readJson(path.join(MDIR, f)));
const legacyFiles = fs.readdirSync(path.join(MDIR, 'legacy')).filter((f) => f.endsWith('.json')).sort();
const generated = [].concat(...legacyFiles.map((f) => { const j = readJson(path.join(MDIR, 'legacy', f)); chk(j.generated === true && Array.isArray(j.materials), 'legacy/' + f + ': {generated: true, materials: [...]}'); return j.materials; }));
const recs = hand.concat(generated);
let schemaErrs = 0;
for (const r of recs) { const e = validate(schema, r); schemaErrs += e.length; chk(!e.length, r.id + ' neatitinka schemos', e.slice(0, 3).join('; ')); }
handFiles.forEach((f, i) => chk(hand[i].id + '.json' === f, f + ': id ≠ failo vardas'));
chk(generated.every((r) => r.generated === true && (/^MAT-N-/.test(r.id) || (/^MAT-APD-/.test(r.id) && r.shop))), 'sugeneruoti įrašai pažymėti generated: MAT-N-* (N.MAT) ir MAT-APD-* (parduotuvės apdaila)');
const byId = new Map(recs.map((r) => [r.id, r]));
chk(byId.size === recs.length, 'id unikalūs', recs.length - byId.size);
for (const [id] of TABLE) chk(byId.has(id) && byId.get(id).sample === true && !byId.get(id).generated, 'pavyzdinė medžiaga ' + id + ' įtraukta (sample: true)');
// tikrintuvas pats veikia (neigiamas atvejis)
chk(validate(schema, Object.assign({}, hand[0], { slots: ['nėra'], source: { license: 'GPL', name: 'x' } })).length >= 2, 'schemos tikrintuvas atmeta blogą lizdą ir licenciją');

/* ---------- 2. JSON = JS kopija ---------- */
const N = gen.loadApp(['core/rules.js', 'core/materials-data.js', 'core/materials.js']);
const MD = N.Core.MATERIALS_DATA, M = N.Core.materials;
const canon = (o) => JSON.parse(JSON.stringify(o));
chk(JSON.stringify(canon(recs)) === JSON.stringify(canon(MD.materials)), 'data/materials/*.json + legacy/*.json = app/js/core/materials-data.js (node tools/materials-gen.js)');
const pals = fs.readdirSync(path.join(root, 'data/palettes')).filter((f) => f.endsWith('.json')).sort().map((f) => readJson(path.join(root, 'data/palettes', f)));
const sortById = (a) => a.slice().sort((x, y) => (x.id < y.id ? -1 : 1));
chk(JSON.stringify(sortById(pals)) === JSON.stringify(sortById(canon(MD.palettes))), 'data/palettes/*.json = materials-data.js paletės');
chk(JSON.stringify(readJson(path.join(MDIR, 'sets.json')).sets) === JSON.stringify(canon(MD.sets)), 'sets.json = materials-data.js');
chk(JSON.stringify(readJson(path.join(MDIR, 'slots.json'))) === JSON.stringify(canon(MD.slots)), 'slots.json = materials-data.js');
const rules = readJson(path.join(root, 'data/rules/materials/lt-medziagos.json')).rules.map((r) => Object.assign({}, r, { file: 'data/rules/materials/lt-medziagos.json' }));
chk(JSON.stringify(rules) === JSON.stringify(canon(MD.rules)), 'data/rules/materials = materials-data.js taisyklės');
const g = cp.spawnSync(process.execPath, [path.join(root, 'tools/materials-gen.js'), '--check'], { encoding: 'utf8' });
chk(g.status === 0, 'tools/materials-gen.js --check: sugeneruoti failai atnaujinti (N.MAT ir N.STYLES nepasikeitė)', (g.stdout + g.stderr).trim());

/* ---------- 3. N.MAT aprėptis ---------- */
const mat = Object.keys(N.MAT);
const cov = M.coverage();
chk(cov.missing.length === 0, 'kiekvienas N.MAT id turi atitikmenį (legacyId) – trūksta ' + cov.missing.length, cov.missing.slice(0, 10).join(', '));
chk(cov.extra.length === 0, 'nėra legacyId be N.MAT', cov.extra.join(', '));
const leg = new Map();
for (const r of recs) if (r.legacyId) { chk(!leg.has(r.legacyId), 'legacyId ' + r.legacyId + ' tik vienas (' + (leg.get(r.legacyId) || '') + ', ' + r.id + ')'); leg.set(r.legacyId, r.id); }
let consist = 0;
for (const r of recs) if (r.legacyId && N.MAT[r.legacyId]) {
  const m = N.MAT[r.legacyId];
  const okPrice = (m.price || null) === (r.build.price ? r.build.price.code : null) && (!r.build.price || (m.mult != null ? m.mult : 1) === r.build.price.mult);
  chk(okPrice, r.id + ': kainos kodas × daugiklis = N.MAT ' + r.legacyId + ' (sąmata nepasikeičia)', [m.price, m.mult, r.build.price]);
  chk(m.tex === r.pbr.tex, r.id + ': tex = N.MAT', [m.tex, r.pbr.tex]);
  chk(String(m.color).toLowerCase() === r.color.toLowerCase(), r.id + ': spalva = N.MAT', [m.color, r.color]);
  if (okPrice) consist++;
}

/* ---------- 4. kainos ---------- */
const PB = N.Core.PriceBook;
const MK = (PB.market && PB.market.price) || 1; // rinka +10 % (savininko sprendimas 2026-12-20, K core/pricebook.js)
for (const r of recs) if (r.build.price) chk(!!PB.get(r.build.price.code), r.id + ': kodas ' + r.build.price.code + ' yra kainyne');
for (const r of recs) if (r.build.includes) for (const x of r.build.includes) chk(!!PB.get(x.code), r.id + ': includes ' + x.code + ' yra kainyne');
let tableOk = 0;
for (const [id, slots, set, code, eur] of TABLE) {
  const r = byId.get(id);
  if (!r) continue;
  const u = PB.unit(code, 1).t, got = M.pricePerM2(id);
  if (E8.has(id)) {
    const m = N.MAT[r.legacyId], rc = r.build.price && r.build.price.code;
    chk(m && rc === m.price && /^(DNG|TER|AUG)-/.test(rc), `${id}: kodas = N.MAT ${r.legacyId} (lapas „Aplinka“)`, [rc, m && m.price]);
    chk(got != null && Math.abs(got - PB.unit(rc, r.build.price.mult).t) < 1e-9, `${id}: pricePerM2 = PriceBook ${rc}`, got);
    chk(new RegExp('dokumento lentelėje – ' + code).test(r.build.note || ''), `${id}: nukrypimas nuo dokumento kodo ${code} įrašytas build.note`, r.build.note);
    e8info.push(`${id} ${rc} ${Math.round(got * 100) / 100} (dok. ${code} ${eur})`);
    if (got != null) tableOk++;
  } else {
    chk(r.build.price && r.build.price.code === code, id + ': kodas ' + code, r.build.price);
    const mk = (PB.market && PB.market.price) || 1; // savininko sprendimas 2026-12-20: rinka +10 % (K, core/pricebook.js PriceBook.market) – dokumento kaina × rinkos koef.
    chk(Math.abs(u - eur * mk) < 0.005, `${id}: kainų lentelė ${code} (m + d) = ${eur} €/m² (dokumentas) × rinka ${mk}`, u);
    chk(got != null && Math.abs(got - eur * mk) < 0.005 && Math.abs(got - u) < 1e-9, `${id}: pricePerM2 = PriceBook = ${eur} × ${mk}`, got);
    if (Math.abs(got - eur) < 0.005 && Math.abs(u - eur) < 0.005) tableOk++;
  }
  chk(JSON.stringify(r.slots) === JSON.stringify(slots.split(',')), id + ': lizdai ' + slots, r.slots);
  chk(r.pbr.set === set, id + ': PBR rinkinys ' + (set || 'proced.'), r.pbr.set);
  const sc = SCALE[id];
  if (sc) {
    chk(JSON.stringify(r.pbr.realSize) === JSON.stringify(sc[0]), id + ': mastelis ' + JSON.stringify(sc[0]) + ' mm', r.pbr.realSize);
    if (sc[1]) for (const [k, v] of Object.entries(sc[1])) chk(r.pattern && r.pattern[k] === v, `${id}: raštas ${k} = ${v}`, r.pattern);
  }
}
// visų įrašų €/m² = PriceBook (ne tik lentelės): (m + d) × mult
let allPriced = 0;
for (const r of recs) if (r.build.price && PB.get(r.build.price.code)) { const want = PB.unit(r.build.price.code, r.build.price.mult).t; chk(Math.abs(M.pricePerM2(r.id) - want) < 1e-9, r.id + ': pricePerM2 = PriceBook'); allPriced++; }
// sluoksnio kaina pagal storį: EPS 20 cm = 4 × SIL-01
chk(Math.abs(M.pricePerM2('MAT-EPS-031', { thicknessMM: 200 }) - 4 * PB.unit('SIL-01', 1).t) < 1e-9, 'MAT-EPS-031 20 cm = 4 × SIL-01');
const pl = M.priceLines('MAT-WOOL-035', 100, { thicknessMM: 150 })[0];
chk(pl && pl.code === 'SIL-02' && pl.qty === 300, 'priceLines: 100 m² akmens vatos 15 cm = 300 SIL-02 (5 cm) eilučių', pl);
chk(M.pricePerM2('MAT-FIN-LAMINATE') === null && M.build('MAT-FIN-LAMINATE').pricedBy === 'product', 'produkto apdaila – kaina produkto (pricedBy)');

/* ---------- 5. licencijos ---------- */
const LIC = fs.readFileSync(path.join(root, 'docs/licencijos.md'), 'utf8');
const lic = {};
for (const r of recs) { lic[r.source.license] = (lic[r.source.license] || 0) + 1; chk(['CC0', 'MIT', 'Zlib', 'own'].includes(r.source.license), r.id + ': licencija ' + r.source.license); }
for (const [id, s] of Object.entries(MD.sets)) {
  chk(s.license === 'CC0' && LIC.includes(s.url), 'rinkinys ' + id + ': CC0 ir ' + s.url + ' įrašytas docs/licencijos.md');
  for (const k of ['color', 'normal', 'rough']) chk(fs.existsSync(path.join(root, 'app/assets/pbr', id + '_' + k + '.jpg')), 'app/assets/pbr/' + id + '_' + k + '.jpg yra');
}
for (const r of recs) if (r.pbr.set) chk(r.source.license === 'CC0' && r.source.url === MD.sets[r.pbr.set].url, r.id + ': šaltinis = rinkinio ' + r.pbr.set + ' URL');
chk(/a-pbr\.js[^\n]*\|\s*own\s*\|/.test(LIC) || /\|\s*own\s*\|[^\n]*a-pbr\.js/.test(LIC), 'docs/licencijos.md: procedūrinės tekstūros (a-pbr.js) – own');
chk(/data\/materials[^\n]*\|\s*own\s*\|/.test(LIC), 'docs/licencijos.md: medžiagų katalogas data/materials – own');

/* ---------- 6. taisyklė R-MAT-COMPLEX-INSUL ---------- */
const ASM = {};
for (const f of fs.readdirSync(path.join(root, 'data/assemblies'))) if (f.endsWith('.json')) { const a = readJson(path.join(root, 'data/assemblies', f)); ASM[a.id] = a; }
const complex = recs.filter((r) => r.build.complex), facades = recs.filter((r) => r.slots.includes('facade') && !r.build.complex);
chk(complex.length >= 2 && complex.every((r) => ['FAS-01', 'FAS-12'].includes(r.build.price.code)), 'kompleksinės = FAS-01 / FAS-12 (' + complex.length + ')');
let rejected = 0, accepted = 0;
const extIns = Object.values(ASM).filter((a) => a.role === 'ext' && a.layers.some((l) => l.k === 'ins'));
chk(extIns.length >= 3, 'išorės rinkiniai su šiltinimo sluoksniu', extIns.length);
for (const a of extIns) {
  for (const r of complex) { const c = M.checkAssembly(a, { finish: r.id }); if (!c.ok && c.level === 'block' && c.violations[0].rule === 'R-MAT-COMPLEX-INSUL') rejected++; else fails.push(`${a.id} + ${r.id}: turi būti atmesta (block)`); checks++; }
  for (const r of facades.slice(0, 20)) { const c = M.checkAssembly(a, { finish: r.id }); if (c.ok) accepted++; else fails.push(`${a.id} + ${r.id}: neturi būti atmesta`); checks++; }
  const c0 = M.checkAssembly(a); chk(c0.ok, a.id + ' be kompleksinės apdailos – leidžiama', c0.violations);
}
const custom = { id: 'T', layers: [{ id: 'fin-out', material: 'MAT-PLASTER-EPS', k: 'fin', t: 5 }, { id: 'ins2', material: 'MAT-EPS-031', k: 'ins', t: 100 }, { id: 'core', mat: 'cer', k: 'str', t: 250 }] };
const cc = M.checkAssembly(custom);
chk(!cc.ok && cc.level === 'block' && cc.violations[0].a === 'fin-out' && cc.violations[0].b.includes('ins2'), 'sluoksniai MAT-PLASTER-EPS + MAT-EPS-031 → block', cc);
chk(M.checkAssembly({ layers: [custom.layers[0], custom.layers[2]] }).ok, 'kompleksinė be atskiro šiltinimo – leidžiama');
chk(M.checkAssembly({ layers: [{ id: 'fin-out', material: 'MAT-PLASTER-EXT-W', k: 'fin' }, custom.layers[1], custom.layers[2]] }).ok, 'FAS-10 + SIL-* sluoksnis – leidžiama (kaina nesidubliuoja)');
chk(M.facade.check(ASM['ASM-EXT-SIE01'], 'MAT-N-FAC-WOOL-WHITE').level === 'block', 'FAS-12 (tinkas ant vatos) + rinkinio šiltinimas → block');
// taisyklę vertina core/rules.js (N.Core.Rules: evaluate, check, allowed), „Pataisyti“ – Rules.fix (registras fixes['mat.splitComplex'])
const RL = N.Core.Rules, MR = MD.rules.filter((r) => r.scope === 'assembly');
chk(RL && MR.length === 1 && MR[0].id === 'R-MAT-COMPLEX-INSUL' && MR[0].assert && MR[0].fix.action === 'mat.splitComplex', 'R-MAT-COMPLEX-INSUL – N.Core.Rules formatas (assert, fix.action)');
const tgt = { asm: ASM['ASM-EXT-SIE01'], finish: 'MAT-PLASTER-EPS' };
const v0 = RL.evaluate(MR, M.assemblyFacts(tgt))[0];
chk(v0 && v0.id === 'R-MAT-COMPLEX-INSUL' && v0.level === 'block' && /FAS-01/.test(v0.msg), 'Rules.evaluate: pažeidimas su pranešimu', v0);
chk(v0 && RL.fix(v0, tgt) && tgt.finish === 'MAT-PLASTER-EXT-W' && !RL.evaluate(MR, M.assemblyFacts(tgt)).length, '„Pataisyti“: FAS-01 → FAS-10 (MAT-PLASTER-EXT-W), rinkinys leidžiamas', tgt.finish);
const tg2 = { asm: JSON.parse(JSON.stringify(custom)) }, v2 = RL.evaluate(MR, M.assemblyFacts(tg2))[0];
chk(v2 && RL.fix(v2, tg2) && M.checkAssembly(tg2.asm).ok, '„Pataisyti“ sluoksnyje: kompleksinė → FAS-10');
chk(N.RULES_DATA && N.RULES_DATA.materials === MD.rules && RL.list('assembly').some((r) => r.id === 'R-MAT-COMPLEX-INSUL'), 'N.RULES_DATA.materials registruota; Rules.list(assembly) mato taisyklę');
const ids = RL.list().map((r) => r.id);
chk(new Set(ids).size === ids.length, 'taisyklių id unikalūs visame Rules.list()', ids.length);
const tg3 = { asm: ASM['ASM-EXT-SIE01'], finish: 'MAT-PLASTER-EPS' };
chk(RL.allowed('assembly', tg3) === false && RL.check('assembly', tg3).violations[0].id === 'R-MAT-COMPLEX-INSUL', 'Rules.allowed / check(assembly): block');
const ra = RL.check('assembly', tg3, { auto: true });
chk(ra.violations.length === 1 && !ra.log.length, 'block lygis automatiškai netaisomas', ra.log);

/* ---------- 7. lizdai ir paletės ---------- */
const SL = M.slots().map((s) => s.id);
for (const s of DOC_SLOTS) chk(SL.includes(s), 'lizdas ' + s);
for (const r of recs) for (const s of r.slots) chk(SL.includes(s), r.id + ': lizdas ' + s + ' aprašytas slots.json');
const roleEx = M.roles('exterior');
for (const role of EXT_ROLES) chk(role in roleEx, 'išorės paletės vaidmuo ' + role);
const styles = M.palettes('style'), packs = M.palettes('pack');
chk(styles.length === 15 && Object.keys(N.STYLES).length === 15, '15 stilių → 15 paletių', styles.length);
chk(packs.length === 8, '8 paketai → 8 paletės', packs.length);
for (const key of Object.keys(N.STYLES)) {
  const P = M.paletteForStyle(key);
  chk(!!P, 'stiliaus ' + key + ' paletė');
  if (!P) continue;
  for (const role of EXT_ROLES) chk(role in P.exterior, `${P.id}: išorės vaidmuo ${role}`);
  chk(JSON.stringify(M.styleOf(P.id)) === JSON.stringify(N.STYLES[key]), P.id + ': paletė atkuria N.STYLES.' + key + ' (visi laukai)', { got: M.styleOf(P.id), want: N.STYLES[key] });
  for (const part of ['exterior', 'interior']) for (const [role, v] of Object.entries(P[part])) if (v && v.mat) {
    const r = byId.get(v.mat), slot = M.roles(part)[role];
    chk(r && r.slots.includes(slot), `${P.id}.${role}: ${v.mat} tinka lizdui ${slot}`, r && r.slots);
  }
}
const SD = path.join(root, 'data/styles');
for (const P of packs) {
  const K = readJson(path.join(SD, P.pack + '.json')), got = M.packOf(P.id);
  const want = { walls: K.walls, accent: K.accent ? Object.assign({ id: K.accent.id }, K.accent.qty ? { qty: K.accent.qty } : {}) : null, floor: K.floor, bath: { walls: K.bath.walls, floor: K.bath.floor },
    kitchen: { worktop: K.kitchen.worktop, splash: K.kitchen.splash, front: K.kitchen.fronts[0].id }, furniture: 'data/styles/' + P.pack + '.json' };
  chk(JSON.stringify(got) === JSON.stringify(want), P.id + ': paletė atkuria paketo medžiagas + baldų rinkinys', { got, want });
}
// API fasadui (MC) ir produktams (MA)
for (const z of M.facade.zones()) chk(M.facade.options(z).length > 0, 'fasado zona ' + z + ': yra medžiagų', M.facade.zoneSlot(z));
const fz = M.facade.palette('scandi');
chk(fz && fz.main && fz.main.mat && fz.plinth && fz.plinth.color && fz.roof && fz.roof.legacyId === N.STYLES.scandi.roofPitched, 'facade.palette(scandi): zonos, cokolio spalva, stogas', fz && { main: fz.main.mat, roof: fz.roof.legacyId });
const ff = M.facade.finish('MAT-LARCH-GREY');
chk(ff && ff.price.code === 'FAS-09' && Math.abs(ff.price.perM2 - 54 * MK) < 1e-6 && ff.ventilated && ff.pbr.pattern.w === 120, 'facade.finish(MAT-LARCH-GREY): kodas, €/m², ventiliuojamas, raštas', ff && ff.price);
for (const s of ['front', 'carcass', 'top', 'fabric', 'frame.in', 'frame.out']) chk(M.product.options(s).length > 0, 'produkto lizdas ' + s + ': yra medžiagų');
const pd = M.product.defaults('PAL-scandi');
chk(pd && pd.front.color === N.STYLES.scandi.kitchen && pd.top.legacyId === N.STYLES.scandi.worktop, 'product.defaults(PAL-scandi): fasadų spalva ir stalviršis = stilius', pd && { front: pd.front.color, top: pd.top.legacyId });

/* ---------- parduotuvės apdaila (lapas „Apdaila“, APD-*: data/catalog/kat-papildymas.json, S5) ---------- */
const KX = readJson(path.join(root, 'data/catalog/kat-papildymas.json'));
const APD = KX.rows.map((a) => { const o = {}; KX.cols.forEach((k, i) => (o[k] = a[i])); return o; }).filter((o) => /Apdaila APD-/.test(o.note || ''));
const kinds = {};
let apdOk = 0;
for (const o of APD) {
  const code = /APD-([A-Z]\d{2})/.exec(o.note)[1], r = byId.get('MAT-APD-' + code);
  const kind = o.sub === 'Plytelės' ? 'plytelės' : o.sub === 'Laminatas' ? 'laminatas' : o.sub === 'Vinilinės grindys' ? 'vinilas' : o.sub === 'Dažai' ? 'dažai' : 'tapetai';
  kinds[kind + (o.cat === 'Sienos' && kind === 'plytelės' ? ' (sienų)' : '')] = (kinds[kind + (o.cat === 'Sienos' && kind === 'plytelės' ? ' (sienų)' : '')] || 0) + 1;
  chk(r && r.legacyId === o.id && r.shop && r.shop.apd === 'APD-' + code, `APD-${code} (${o.id}) → MAT-APD-${code} su legacyId ir shop`);
  if (!r) continue;
  const want = { plytelės: ['tiles', o.w, o.d, 'Tiles107'], laminatas: ['boards', o.d, o.w, 'WoodFloor051'], vinilas: ['boards', o.d, o.w, 'WoodFloor051'], dažai: [null, null, null, null], tapetai: [null, null, null, 'Wallpaper001A'] }[kind];
  const pOk = want[0] ? r.pattern && r.pattern.type === want[0] && r.pattern.w === want[1] && r.pattern.h === want[2] : r.pattern === null && r.pbr.realSize;
  chk(pOk, `MAT-APD-${code}: tikras dydis iš lentelės ${want[0] ? want[1] + '×' + want[2] + ' mm' : '(tekstūros mastelis)'}`, [r.pattern, r.pbr.realSize]);
  chk(r.pbr.set === want[3] && (!r.pbr.set || (r.source.license === 'CC0' && r.source.url === MD.sets[r.pbr.set].url)), `MAT-APD-${code}: PBR rinkinys ${want[3] || 'procedūrinis (dažai)'} (CC0)`, r.pbr.set);
  chk(r.slots.includes(o.cat === 'Grindys' ? 'floor' : 'wall.in'), `MAT-APD-${code}: lizdas`, r.slots);
  const pb = PB.get(r.build.price.code);
  chk(pb && Math.abs(pb.m - o.price * MK) < 1e-6 && r.shop.price === o.price && Math.abs(M.pricePerM2(r.id) - (pb.m + pb.d)) < 1e-9, `MAT-APD-${code}: €/m² iš lentelės ${o.price} (medžiaga) + darbas = PriceBook`, [pb && pb.m, pb && pb.d, o.price]);
  const pk = /pakuotė ([\d,]+) m²/.exec(o.note);
  if (pk) chk(r.shop.pack && r.shop.pack.m2 === parseFloat(pk[1].replace(',', '.')), `MAT-APD-${code}: pakuotė ${pk[1]} m²`, r.shop.pack);
  chk(r.shop.source === o.src && r.shop.date === o.date && !/TODO/.test(JSON.stringify(r.shop)), `MAT-APD-${code}: šaltinis ir data iš lentelės, be TODO žymų`, r.shop);
  if (pOk) apdOk++;
}
chk(APD.length === 23 && kinds['plytelės'] === 6 && kinds['plytelės (sienų)'] === 1 && kinds.laminatas === 3 && kinds.vinilas === 3 && kinds['dažai'] === 7 && kinds.tapetai === 3, 'APD: 6 plytelės, 3 laminatai, 3 viniliai, 1 sienų plytelė, 7 dažai, 3 tapetai', kinds);

/* ---------- dokumento lentelės (36 eil.) medžiagos: PBR žemėlapis ir tikras mastelis ---------- */
const PROC = new Set(['wood', 'deck', 'woodfine', 'herring', 'tile', 'marble', 'brick', 'plaster', 'concrete', 'carpet', 'sidingH', 'sidingV', 'rooftile', 'seam', 'grass', 'paving', 'gravel']);
let docPbr = 0;
for (const [id, slots] of TABLE) {
  if (slots === 'layer') continue;
  const r = byId.get(id), P = r.pattern;
  const proc = PROC.has(r.pbr.tex) || ((r.pbr.tex === 'stone' || r.pbr.tex === 'panel') && P && P.w && P.h);
  const scale = !!r.pbr.realSize || !!(P && P.w);
  chk((r.pbr.set || proc) && scale, `${id}: PBR žemėlapis (${r.pbr.set || 'procedūrinis ' + r.pbr.tex}) ir tikras mastelis`, [r.pbr, P]);
  if ((r.pbr.set || proc) && scale) docPbr++;
}

/* ---------- dažų spalvų paletė (data/materials/paint-colours.json) ir atspalviai „<id>~rrggbb“ ---------- */
const PC = readJson(path.join(MDIR, 'paint-colours.json'));
chk(JSON.stringify(PC.colours) === JSON.stringify(canon(MD.paints)), 'paint-colours.json = materials-data.js paletė');
chk(PC.colours.length >= 55 && PC.colours.length <= 65 && new Set(PC.colours.map((c) => c.hex)).size === PC.colours.length && PC.colours.every((c) => /^≈ (NCS|RAL) /.test(c.ref)) && PC.license === 'own', '~60 spalvų, HEX unikalūs, NCS / RAL pažymėti „≈“ (apytiksliai), licencija own', PC.colours.length);
const tid = M.tintId('paint-white~123456', '#A1B2C3'), tr = M.ofLegacy(tid), tb = M.ofLegacy('paint-white');
chk(tid === 'paint-white~a1b2c3' && tr && tr.color === '#a1b2c3' && tr.build.price.code === tb.build.price.code && M.pricePerM2(tr.id) === M.pricePerM2(tb.id) && M.tintBase(tid) === 'paint-white', 'atspalvis: ta pati medžiaga ir kaina, kita spalva', tr && { id: tr.id, color: tr.color });
chk(!M.all().some((r) => /~/.test(r.id)) && M.coverage().extra.length === 0, 'atspalviai į katalogą (all) nepatenka');

/* ---------- PBR / tikras mastelis (duomenys; renderyje – tests/ren-mastelis.js) ---------- */
chk(JSON.stringify(M.tileMM({ id: 'fl-tile-light', tex: 'tile' })) === '[600,600]', 'MAT-FLR-TILE-60 (fl-tile-light): plytelė 600×600 mm');
chk(M.boardMM({ id: 'fl-oak-1strip', tex: 'wood' }) === 180, 'MAT-FLR-OAK-1S (fl-oak-1strip): lenta 180 mm');
chk(JSON.stringify(M.pbr('MAT-FLR-OAK-1S').repeatMM) === '[4320,4320]', 'WoodFloor051: 24 lentos × 180 mm = 4320 mm pakartojimas');
chk(M.boardMM({ id: 'fl-oak-1strip', tex: 'herring' }) === 0, 'pakeistam objektui (kitas tex) įrašas netaikomas');
chk(M.scanOf({ id: 'nera', tex: 'wood' }) === undefined && M.scanOf({ id: 'paint-white', tex: 'plaster' }) === null, 'scanOf: nežinomas → undefined, dažai → tik procedūrinė');
// sugeneruotų plytelių dydis = senas a-core.js tileDims (vaizdas nepasikeičia)
let tilesSame = 0;
for (const r of generated) if (r.pattern && r.pattern.type === 'tiles') { const m = N.MAT[r.legacyId]; const t = gen.fromLegacy(m, N.PRICES).pattern; if (t.w === r.pattern.w && t.h === r.pattern.h) tilesSame++; }

const nGen = generated.length, nHand = hand.length;
const summary = `${recs.length} medžiagos (${nHand} rankinės: ${TABLE.length} pavyzdinės + ${nHand - TABLE.length} produktų apdailos; ${nGen} sugeneruotos iš N.MAT), schemos klaidų ${schemaErrs}; ` +
  `N.MAT ${mat.length}/${mat.length} su atitikmeniu (trūksta ${cov.missing.length}), kaina = N.MAT ${consist}; €/m² lentelė ${tableOk}/${TABLE.length} = PriceBook (lauko dangos – lapo „Aplinka“ kodai: ${e8info.join(', ')}), visi ${allPriced} kodai kainyne; ` +
  `licencijos ${Object.entries(lic).map(([k, v]) => k + ' ' + v).join(', ')}; R-MAT-COMPLEX-INSUL atmesta ${rejected}, leista ${accepted}; ${styles.length} stilių + ${packs.length} paketų paletės; parduotuvės apdaila APD ${apdOk}/${APD.length} (${Object.entries(kinds).map(([k, v]) => k + ' ' + v).join(', ')}); dokumento lentelė su PBR ir masteliu ${docPbr}/${TABLE.length - 3}; ${checks} patikrų`;
console.log(fails.length ? `MEDŽIAGOS (node) NEPAVYKO ${fails.length}/${checks}:\n  ` + fails.slice(0, 25).join('\n  ') + '\n' + summary : 'MEDŽIAGOS (node) OK – ' + summary);
process.exit(fails.length ? 1 : 0);
