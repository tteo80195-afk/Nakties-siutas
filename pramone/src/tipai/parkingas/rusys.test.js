import test from 'node:test';
import assert from 'node:assert/strict';
import { rusioParkingas } from './rusys.js';
import { maisa } from '../../bendra/masinos.js';
import { plotas, viduje } from '../hangaras/statyklis.js';

const st = (a, b) => [[-a / 2, -b / 2], [a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2]], elipse = (a, b) => Array.from({ length: 48 }, (_, i) => [a / 2 * Math.cos(i * Math.PI / 24), b / 2 * Math.sin(i * Math.PI / 24)]);
const suk = (k, g) => { const c = Math.cos(g * Math.PI / 180), s = Math.sin(g * Math.PI / 180); return k.map(([x, y, ...l]) => [x * c - y * s, x * s + y * c, ...l]); };
/** Iškilų daugiakampių persidengimas (atskyrimo ašys), su tolerancija. */
const kertasi = (A, B, t = 0.02) => { for (const K of [A, B]) for (let i = 0; i < K.length; i++) { const a = K[i], b = K[(i + 1) % K.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue; const n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], p = (X) => X.map((q) => q[0] * n[0] + q[1] * n[1]), u = p(A), v = p(B); if (Math.max(...u) <= Math.min(...v) + t || Math.max(...v) <= Math.min(...u) + t) return false; } return true; };
const vieta4 = (v) => { const [kx, ky] = v.k, w = v.w / 2, l = v.L / 2; return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [v.x + kx * l * a - ky * w * b, v.y + ky * l * a + kx * w * b]); };
export const atsitiktinis = (i) => { const r = (j) => maisa(i * 31 + 7, j + 50), A = 30 + r(1) * 60, B = 22 + r(2) * 45, g = r(3) < 0.4 ? Math.round(r(4) * 90) : 0, forma = r(5), k0 = forma < 0.6 ? st(A, B) : forma < 0.8 ? elipse(A, B) : [[-A / 2, -B / 2], [A / 2, -B / 2], [A / 2, 0], [0, 0], [0, B / 2], [-A / 2, B / 2]], z = 6 + r(6) * 4, ba = 5 + r(7) * 8, bb = 5 + r(8) * 6, kolonos = [];
  for (let x = -A / 2 + 1; x < A / 2 - 0.5; x += z) for (let y = -B / 2 + 1; y < B / 2 - 0.5; y += z) if ((Math.abs(x) > ba / 2 + 0.6 || Math.abs(y) > bb / 2 + 0.6) && viduje(x, y, k0)) kolonos.push([x, y, 0.7, 0.7]);
  return [suk(k0, g), { lygiai: 1 + Math.floor(r(9) * 4), aukstis: 2.9 + r(10), kolonos: suk(kolonos, g), branduoliai: [suk(st(ba, bb), g)], rampa: ['auto', 'auto', 'vidine', 'isore'][Math.floor(r(11) * 4)], sklypas: r(12) < 0.4 ? suk(st(A + 40, B + 40), g) : null }]; };
export function tikrinkRusi(k, p, vardas) {
  const r = rusioParkingas(k, p), sako = (t) => `${vardas}: ${t}`; JSON.stringify(r, (q, v) => { if (typeof v === 'number') assert.ok(Number.isFinite(v), sako('NaN ' + q)); return v; });
  if (!r.vietu) { assert.ok(r.radiniai.some((q) => q.lygis === 'ispejimas' && q.tekstas.length > 20), sako('tyli nesėkmė')); return r; }
  const vv = r.vietos.map(vieta4), kol = (p.kolonos || []).map(([x, y, b]) => [[x - b / 2 + 0.1, y - b / 2 + 0.1], [x + b / 2 - 0.1, y - b / 2 + 0.1], [x + b / 2 - 0.1, y + b / 2 - 0.1], [x - b / 2 + 0.1, y + b / 2 - 0.1]]);
  vv.forEach((v, i) => { assert.ok(v.every((q) => viduje(q[0], q[1], r.kontura)), sako(`vieta ${i} už kontūro`)); for (const b of [...kol, ...(p.branduoliai || []), r.anga]) assert.ok(!kertasi(v, b), sako(`vieta ${i} ant kliūties`)); for (let j = i + 1; j < vv.length; j++) assert.ok(!kertasi(v, vv[j]), sako(`vietos ${i} ir ${j} persidengia`)); });
  for (const b of [...kol, ...(p.branduoliai || [])]) assert.ok(!kertasi(r.anga, b), sako('rampa ant kliūties'));
  assert.ok(r.anga.every((q) => viduje(q[0], q[1], r.kontura)), sako('rampa už kontūro')); assert.equal(r.aukstai.length, p.lygiai || 1);
  assert.equal(new Set(r.elementai.map((e) => e.id)).size, r.elementai.length, sako('id')); assert.ok(r.zonos.every((z) => plotas(z.kontura) < plotas(r.kontura)), sako('zona'));
  assert.equal(r.elementai.filter((e) => e.rusis === 'vieta').reduce((s, e) => s + (e.kartoti?.length ?? 1), 0), r.vietu, sako('vietų skaičius')); return r;
}
test('rūsio parkingas: būdingi kontūrai duoda vietų', () => {
  for (const [k, p, m] of [[st(60, 44), { branduoliai: [st(14, 14)] }, 50], [elipse(60, 46), { lygiai: 2, branduoliai: [st(12, 12)] }, 50], [suk(st(70, 40), 30), { branduoliai: [suk(st(12, 9), 30)] }, 50], [st(90, 17), {}, 30], [st(60, 44), { branduoliai: [st(14, 14)], rampa: 'isore', lygiai: 3 }, 150]]) { const r = tikrinkRusi(k, p, `${k.length}`); assert.ok(r.vietu >= m, `${r.vietu} < ${m}`); }
});
test('rūsio parkingas: 200 atsitiktinių kontūrų, kolonų ir branduolių', () => { let su = 0, t = 0; for (let i = 0; i < 200; i++) { const [k, p] = atsitiktinis(i), a = performance.now(), r = rusioParkingas(k, p); t = Math.max(t, performance.now() - a); if (r.vietu) su++; tikrinkRusi(k, p, '#' + i); } console.log('su vietomis', su, 'iš 200, ilgiausiai', t.toFixed(0), 'ms'); assert.ok(su > 100); });
test('rūsio parkingas: blogi įėjimai – paaiškinimas, ne klaida', () => { for (const [k, p] of [[null, {}], [[], {}], [[[0, 0], [NaN, 1], [2, 2]], {}], [st(8, 8), {}], [st(60, 40), { lygiai: 0 }]]) { const r = rusioParkingas(k, p); assert.equal(r.vietu, 0); assert.equal(r.elementai.length, 0); } });
