/* K, 2026-12-21: sąmatos eilučių pavadinimai angliškai (N.tLine, core/pricebook.js + i18n-en-kainos.js): visų 29 šablonų sąmatoje nė vieno lietuviško pavadinimo
   (apdailos „Dažai – smėlio“, „Laminatas – ąžuolo imitacija“ ir kt.); lietuvių kalba – pavadinimai nepakitę. Be naršyklės. */
const { load } = require('./kainos-load.js');
const EN = ['js/i18n-en.js'].concat(['interjeras', 'apdaila', 'isore', 'aplinka', 'kainos', 'statyb'].map((a) => 'js/i18n-en-' + a + '.js'));
const { N, failed } = load(EN);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 500)); } };
const LT = /[ąčęėįšųūžĄČĘĖĮŠŲŪŽ]/, W = /\b(ir|su|iki|virš|po|ant|kas|be|dalis|vnt)\b/;
const run = (lang) => { N.LANG = lang; const names = {}; N.TEMPLATES.forEach((t) => { const p = N.normalize(t.build()); N.estimate(p).lines.forEach((l) => { names[l.name] = (names[l.name] || 0) + 1; }); }); return names; };
const en = run('en'), lt = run('lt');
const left = Object.keys(en).filter((n) => LT.test(n) || W.test(n));
chk(left.length === 0, `EN: ${Object.keys(en).length} skirtingų pavadinimų, lietuviškų likę ${left.length}`, left.slice(0, 12));
N.LANG = 'en';
const T = { 'Dažai – smėlio – Koridorius': 'Paint – sand – Corridor', 'Laminatas – ąžuolo imitacija': 'Laminate – oak effect', 'Gipso kartono lubos, baltos – Vonia': 'Plasterboard ceiling, white – Bathroom', 'Stoglangis 78×118': null };
Object.keys(T).forEach((k) => { if (T[k]) chk(N.tLine(k) === T[k], `„${k}“ → „${N.tLine(k)}“`); });
N.LANG = 'lt'; chk(N.tLine('Dažai – smėlio') === 'Dažai – smėlio', 'LT: pavadinimas nepakitęs');
chk(Object.keys(lt).some((n) => /Dažai|dažymas/.test(n)) && Object.keys(lt).every((n) => !/Paint/.test(n)), 'LT sąmata – lietuviški pavadinimai');
chk(failed.length === 0, 'failai įsikelia', failed);
console.log(`KAINOS EN: ${bad ? 'KRENTA' : 'OK'} ${ok}/${ok + bad}`);
process.exit(bad ? 1 : 0);
