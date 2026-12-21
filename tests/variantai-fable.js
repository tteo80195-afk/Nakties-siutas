/* VARIANTAI: bendras pagrindas kitoms sritims (FABLE): app/data/katalogas/fable-*.json einantys per tą pačią schemą ir tas pačias taisykles;
   savi bandomieji įrašai (tikras gaminys su taikymas) praeina, blogi – ne; V.load jungia fable-indeksas.json. Paleidimas: node tests/variantai-fable.js */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const V = require('../tools/variantai-validate.js');
let bad = 0;
const ok = (c, m, i) => { if (!c) { bad++; console.log('KLAIDA: ' + m + (i ? ' ' + JSON.stringify(i).slice(0, 300) : '')); } };
const rec = (o) => Object.assign({ id: 'PF-TST-0a1b2c3d', kategorija: 'testas', tipas: 'Bandymas', gamintojas: 'Gamintojas', serija: 'Modelis 1', pavadinimas: 'Bandomasis gaminys 100×200', matmenys: { raw: '100×200', mm: [100, 200] }, variantai: { spalvos: ['balta'] }, kainosLygis: 2, kaina: { eur: 10, vienetas: 'vnt.', tipas: 'rinka' }, saltinis: { tipas: 'fable', nuoroda: 'https://pvz.lt/p', data: '2026-12-21', patikrinta: true }, ispejimai: [], vizualas: { gen: 'furniture', spalva: '#ffffff' }, tikras: true, taikymas: { objektas: 'daiktas', laukai: { cat: 'sofa3' } } }, o || {});
const doc = (irasai) => ({ versija: 1, kategorija: 'testas', irasai });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vk-'));
const w = (n, d) => { const f = path.join(tmp, n); fs.writeFileSync(f, JSON.stringify(d)); return f; };
ok(V.patikra([w('geras.json', doc([rec()]))], '2026-12-25').klaidos.length === 0, 'geras įrašas praeina', V.patikra([w('geras2.json', doc([rec()]))], '2026-12-25').klaidos);
ok(V.patikra([w('b1.json', doc([rec({ gamintojas: null })]))], '2026-12-25').klaidos.length > 0, '„tikras“ be gamintojo atmetamas');
ok(V.patikra([w('b2.json', doc([rec()]))], '2027-06-01').klaidos.length > 0, '„tikras“ su sena kaina atmetamas');
ok(V.patikra([w('b3.json', doc([rec({ taikymas: undefined })]))], '2026-12-25').klaidos.length > 0, '„tikras“ be taikymas atmetamas');
ok(V.patikra([w('b4.json', doc([rec(), rec()]))], '2026-12-25').klaidos.some((k) => /id/.test(k)), 'pasikartojantis id atmetamas');
ok(V.patikra([w('b5.json', doc([rec({ id: 'blogas' })]))], '2026-12-25').klaidos.length > 0, 'blogas id atmetamas');
/* realūs FABLE failai (jei jau yra) */
const dir = path.join(__dirname, '../app/data/katalogas');
const mano = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^fable-.*\.json$/.test(f) && !['fable-indeksas.json', 'fable-saltinis.json'].includes(f)).map((f) => path.join(dir, f)) : [];
const r = V.patikra(mano, new Date().toISOString().slice(0, 10));
ok(r.klaidos.length === 0, 'FABLE failai (' + mano.length + ') atitinka schemą ir taisykles', r.klaidos.slice(0, 5));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(bad ? 'VARIANTAI fable: ' + bad + ' klaidų' : 'VARIANTAI fable: OK (FABLE failų: ' + mano.length + ', įrašų ' + r.irasai + ')');
process.exit(bad ? 1 : 0);
