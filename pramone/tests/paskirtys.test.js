// Visų šablonų paskirtys žmogui rodomos taisyklinga lietuvių kalba: naujas raktas turi patekti į PASKIRTYS arba būti čia, tarp žodžių be savitų raidžių
import test from 'node:test';
import assert from 'node:assert/strict';
import { pakrauk } from '../src/branduolys/pakrauk.js';
import { visiTipai } from '../src/tipai/registras.js';
import { sukurkModeli } from '../src/branduolys/modelis.js';
import { PASKIRTYS } from '../src/sasaja/rusys.js';
const TIKRI = new Set(['poilsio galerija', ...'tamburas koridorius parkingas vestibiulis administracija biuras restoranas vonia butas prieskambaris garderobas terasa balkonas galerija krovimas valgykla liftas sportas servisas poilsis hamamas baras paroda laukiamasis atriumas biurai laboratorija sodas miegamasis sale angaras gamyba prekyba butai kambarys rampa vieta aikstele'.split(' ')]);
await pakrauk();
test('paskirčių pavadinimai su lietuviškomis raidėmis', () => {
  const be = new Set();
  for (const t of visiTipai()) for (const s of t.sablonai) for (const z of sukurkModeli(t.id, s.param || {}).zonos) { const r = String(z.paskirtis).toLowerCase(); if (!PASKIRTYS[r] && !TIKRI.has(r)) be.add(`${t.id}: ${r}`); }
  assert.deepEqual([...be], []);
});
