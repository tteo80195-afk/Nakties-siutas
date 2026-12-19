// X / Išorė: gaminių duomenų patikra be naršyklės (node tests/isore-duomenys.js).
//  1. data/isore/*.json = app/js/isore-data.js (node tools/isore-gen.js --check).
//  2. Kiekviena eilutė: unikalus id, pavadinimas, gamintojas, kategorija; kiekviena kaina turi https šaltinį ir datą; verified – bool.
//  3. installed = medžiaga + įrengimas (kai abu yra); kainos protingose ribose; spalvų hex galiojantis; nėra „TODO“.
//  4. Stogo dangos (jei yra): min. nuolydis su šaltiniu; ribos 1–60°. Lauko dangos (jei yra): įrengta kaina su sudedamosiomis dalimis.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..'), dir = path.join(root, 'data/isore');
let ok = 0; const fails = [];
const chk = (c, m, x) => { if (c) ok++; else fails.push(m + (x !== undefined ? ' – ' + String(typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 200) : '')); };
const rd = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));

const gen = cp.spawnSync('node', [path.join(root, 'tools/isore-gen.js'), '--check'], { encoding: 'utf8' });
chk(gen.status === 0, 'isore-data.js atnaujintas', gen.stdout);

const LIMITS = { fasadai: [1, 400], 'stogai-dangos': [1, 400], 'lauko-dangos': [0.3, 800], tvoros: [0.3, 12000], turekliai: [0.3, 12000], 'garazo-vartai': [0.3, 12000], 'stogo-priedai': [0.1, 12000] };
for (const f of ['fasadai', 'stogai-dangos', 'lauko-dangos', 'tvoros', 'turekliai', 'garazo-vartai', 'stogo-priedai'].filter((n) => fs.existsSync(path.join(root, 'data/isore', n + '.json')))) {
  if (!fs.existsSync(path.join(dir, f + '.json'))) continue;
  const d = rd(f + '.json'), rows = d.rows || [], ids = new Set();
  chk(rows.length >= 5, f + ': eilučių ≥ 5', rows.length);
  const [lo, hi] = LIMITS[f];
  rows.forEach((r) => {
    const w = f + ' ' + r.id + ': ';
    chk(r.id && !ids.has(r.id), w + 'id unikalus'); ids.add(r.id);
    chk(r.name && r.maker && r.kind, w + 'pavadinimas, gamintojas, kategorija');
    const P = r.price || {};
    ['material', 'install', 'installed'].forEach((k) => { if (P[k] != null) chk(P[k] >= lo && P[k] <= hi, w + 'kaina ' + k + ' ribose', P[k]); });
    if (P.material != null) {
      chk(/^https?:\/\//.test(P.source || ''), w + 'medžiagos kaina turi https šaltinį', P.source);
      chk(/^\d{4}-\d{2}-\d{2}$/.test(P.date || ''), w + 'medžiagos kaina turi datą', P.date);
    }
    if (P.install != null) {
      chk(/^https?:\/\//.test(P.installSource || P.source || ''), w + 'įrengimo kaina turi https šaltinį', P.installSource);
      chk(/^\d{4}-\d{2}-\d{2}$/.test(P.installDate || P.date || ''), w + 'įrengimo kaina turi datą');
    }
    chk(typeof P.verified === 'boolean', w + 'verified – bool');
    if (f === 'fasadai' || f === 'stogai-dangos') if (P.material != null && P.install != null) chk(Math.abs(P.installed - (P.material + P.install)) < 0.011, w + 'installed = medžiaga + įrengimas', [P.material, P.install, P.installed]);
    (r.colors || []).forEach((c) => chk(c.hex == null || /^#[0-9a-fA-F]{6}$/.test(c.hex), w + 'hex', c.hex));
    chk(!/TODO/i.test(JSON.stringify(r)), w + 'be „TODO“');
  });
  if (f === 'stogai-dangos') rows.forEach((r) => {
    const w = f + ' ' + r.id + ': ';
    chk(!r.minPitch || typeof r.minPitch.deg === 'number' && r.minPitch.deg >= 0 && r.minPitch.deg <= 60, w + 'min. nuolydis 0–60°', r.minPitch);
    chk(!r.minPitch || /^https:\/\//.test(r.minPitch.source || ''), w + 'min. nuolydis turi šaltinį', r.minPitch && r.minPitch.source);
  });
  if (f === 'lauko-dangos') rows.forEach((r) => {
    if (r.price && r.price.installed != null && r.price.base != null && r.price.install != null && r.price.material != null) chk(Math.abs(r.price.installed - (r.price.material + r.price.install + r.price.base)) < 0.06, f + ' ' + r.id + ': installed = medžiaga + klojimas + pagrindas', r.price);
  });
  console.log('  ' + f + ': ' + rows.length + ' eilučių, ' + rows.filter((r) => r.price && r.price.verified).length + ' patikrintų, ' + rows.filter((r) => r.price && r.price.installed != null).length + ' su įrengta kaina');
}
if (fails.length) { console.log('ISORE-DUOMENYS: ' + fails.length + ' KLAIDŲ (' + ok + ' ✓)'); fails.slice(0, 25).forEach((m) => console.log('  ✗', m)); process.exit(1); }
console.log('ISORE-DUOMENYS: OK (' + ok + ' ✓)');
