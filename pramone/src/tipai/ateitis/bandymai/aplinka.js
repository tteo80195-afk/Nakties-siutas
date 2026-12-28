import * as V from './mini.js'; import apl from '../../../aplinka/vaizdas.js'; V.prijunk(apl);
const q = new URLSearchParams(location.search), l = q.get('l') || 'diena', k = [[0, 0], [36, 0], [36, 24], [0, 24]];
const m = { elementai: [], aukstai: [], fasadai: [{ sistema: 'vitrina', nuo: 1, iki: 1, krastas: 'visi' }, { sistema: q.get('s') || 'stiklo-siena', nuo: 2, iki: 40, krastas: 'visi' }] }; let z = 0;
for (let i = 1; i <= +(q.get('n') || 14); i++) { const h = i === 1 ? 5 : 3.8; m.aukstai.push({ nr: i, z, h, kontura: k }); z += h; } m.elementai.push({ pos: [18, 12, -0.3], dydis: [35.98, 23.98, 0.3], medz: 'gelzbetonis-C30', kartoti: [...m.aukstai.map((a) => [0, 0, a.z]), [0, 0, z]] });
V.modelis(m); V.scena.add(V.B.apl[q.get('a') || 'miestas'].sukurk({ kontura: [[-14, -14], [50, -14], [50, 42], [-14, 42]] }, { kontura: k, laikas: l }, V.M)); V.laikas(l, 90);
const c = (q.get('k') || '95_45_120_18_24_12_42').split('_').map(Number); V.ziurek(c.slice(0, 3), c.slice(3, 6), c[6]); window.paruosta = V.piesk();
