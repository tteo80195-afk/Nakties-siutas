/* K: informatorių CSV (data/informatoriai) ↔ kainynas: kiekviena kodai.json eilutė – ok (intervale ±15 %) arba turi `isimtis`; nasumas.csv – laukimo laikai ir normos suderinti. */
const fs = require('fs'), path = require('path');
const { load } = require('./kainos-load.js');
const { compare } = require('../data/informatoriai/palyginimas.js');
const { N, failed } = load();
let ok = 0, bad = 0; const chk = (c, m) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m); } };
chk(!failed.length, 'failai įsikelia ' + failed.join(' | '));
const R = compare(N);
chk(R.length >= 18 && R.every((r) => !r.miss), 'visi kodai.json kodai ir CSV eilutės rasti (' + R.length + ')');
const unexpl = R.filter((r) => !r.miss && !r.ok && !r.x.isimtis);
chk(!unexpl.length, 'skirtumai be paaiškinimo: ' + unexpl.map((r) => r.code + ' ' + r.ours + ' vs ' + r.mn + '–' + r.mx).join(', '));
chk(R.filter((r) => r.ok).length >= R.length * 0.6, 'bent 60 % palygintų kainų informatorių intervale (' + R.filter((r) => r.ok).length + '/' + R.length + ')');
// nasumas.csv: betono laukimas prieš apkrovą 7 d – etapas K02; grindų betonas 28 d / 7–28 d – lyginamasis sluoksnis
const sd = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'schedule', 'lt-vienbutis.json'), 'utf8'));
const k02 = sd.stages.find((s) => s.id === 'K02');
chk(k02.waitAfterDays && k02.waitAfterDays.mode === 7 && k02.waitAfterDays.kind === 'concrete', 'pamatų betono laukimas 7 d. (nasumas.csv: ~70 % stiprio po 7 d.)');
const sc = sd.seasonRules.screed;
chk(sc.weeksPerCmUpTo4.value === 1 && sc.maxMoistureCM.value === 2, 'grindų betono džiūvimas 1 sav./cm ≈ 28 d. 4 cm (nasumas.csv: 7–28 d.)');
console.log(bad ? 'INFORMATORIAI: KLAIDA ' + bad : 'INFORMATORIAI: OK ' + ok + '/' + (ok + bad));
process.exit(bad ? 1 : 0);
