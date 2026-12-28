import test from 'node:test';
import assert from 'node:assert/strict';
import { planas } from './planas.js';
import hangaras from '../tipai/hangaras/index.js';
import parkingas from '../tipai/parkingas/index.js';

const isViso = (T, id) => { const m = T.sukurk(T.sablonai.find((s) => s.id === id).param), r = planas(m, 'a1'); return (typeof r === 'string' ? r : r.svg).includes('iš viso'); };
test('plano „iš viso“: kiemo rampos prie vartų neįskaičiuojamos, sraigtas ir kita pusaukščio pusė – taip', () => {
  assert.deepEqual(hangaras.sablonai.filter((s) => isViso(hangaras, s.id)).map((s) => s.id), []);
  assert.ok(isViso(parkingas, 'miesto') && isViso(parkingas, 'pusaukstis'));
});
test('kita pastato pusė plane – tik pusaukščių parkinge; rūsys po kiemu jai nepriskiriamas', async () => {
  const { pakrauk } = await import('../branduolys/pakrauk.js'); await pakrauk(); const { visiTipai } = await import('../tipai/registras.js'), { sukurkModeli } = await import('../branduolys/modelis.js'), su = new Set();
  for (const t of visiTipai()) for (const s of t.sablonai) { const m = sukurkModeli(t.id, s.param || {}); for (const a of m.aukstai) if (planas(m, a.id).includes('data-puse')) su.add(s.id); }
  assert.deepEqual([...su], ['pusaukstis']);
});
test('pločio matmuo – už terasų ir balkonų, ne ant jų vardų', async () => {
  const { visiTipai } = await import('../tipai/registras.js'), { sukurkModeli } = await import('../branduolys/modelis.js'), { dezute } = await import('../branduolys/geom.js'); let n = 0;
  for (const t of visiTipai()) for (const s of t.sablonai) { const m = sukurkModeli(t.id, s.param || {}); for (const a of m.aukstai.filter((q) => q.nr === 1 || q.nr === 2)) {
    const Z = m.zonos.filter((z) => z.lauke && z.aukstas === a.id).map((z) => dezute(z.kontura).y1), d = dezute(a.kontura); if (!Z.length) continue;
    const y = +(/data-matmuo="plotis" d="M[-\d.]+ ([-\d.]+)H/.exec(planas(m, a.id)) || [])[1]; assert.ok(y > Math.max(d.y1, ...Z), `${s.id} ${a.id}: matmuo ${y}, terasos iki ${Math.max(...Z)}`); n++; } }
  assert.ok(n >= 8, `patikrinta ${n}`);
});
