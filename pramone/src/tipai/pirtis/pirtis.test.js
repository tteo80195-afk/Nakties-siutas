import test from 'node:test'; import assert from 'node:assert/strict';
import pirtis from './index.js'; import { klaidos } from './bandymai.js';

test('šablonai: bent 6, skirtingos formos, be klaidų ir be pataisymų', () => {
  assert.ok(pirtis.sablonai.length >= 6); assert.ok(new Set(pirtis.sablonai.map((s) => s.param.kompozicija)).size >= 6);
  for (const s of pirtis.sablonai) { const m = pirtis.sukurk(s.param); assert.deepEqual(klaidos(m), [], s.id); assert.deepEqual(m.pataisyta, [], s.id); }
});
test('tas pats įėjimas – tas pats rezultatas; įėjimas nekeičiamas', () => { const p = { ...pirtis.sablonai[4].param }, k = JSON.stringify(p); assert.equal(JSON.stringify(pirtis.sukurk(p)), JSON.stringify(pirtis.sukurk(p))); assert.equal(JSON.stringify(p), k); });
test('neįmanomi parametrai pataisomi su paaiškinimu', () => { const m = pirtis.sukurk({ kompozicija: 'juosta', lankytojai: 300, plaukimo: '25', salesH: 'x' }); assert.equal(m.param.lankytojai, 40); assert.ok(m.pataisyta.every((q) => q.kodel)); assert.deepEqual(klaidos(m), []); });
test('tikrink() pagauna sugadintą modelį', () => {
  const nauj = () => pirtis.sukurk(pirtis.sablonai[1].param), kod = (m) => pirtis.tikrink(m).filter((r) => r.lygis === 'klaida').map((r) => r.kodas); let m = nauj(), z = m.zonos.find((q) => q.id === 'dus-m'); z.iranga.dusai = 1; assert.ok(kod(m).includes('dusai-truksta'));
  m = nauj(); m.zonos.find((q) => q.id === 'koridorius').durys.push({ pos: [0, 0], plotis: 1, i: 'galerija' }); assert.ok(kod(m).includes('zonos'));
  m = nauj(); m.zonos.find((q) => q.id === 'garine1').mikro.slid = 'A'; assert.ok(kod(m).includes('slidumas')); m = nauj(); m.zonos.find((q) => q.id === 'sale').mikro.oras = 0; assert.ok(kod(m).includes('vedinimas'));
  m = nauj(); m.zonos.find((q) => q.id === 'sauna1').durys = []; m.zonos.find((q) => q.id === 'sale').durys = m.zonos.find((q) => q.id === 'sale').durys.filter((q) => q.i !== 'sauna1'); m.zonos.find((q) => q.id === 'sauna1').durys = []; assert.ok(kod(m).includes('nepasiekiama'));
});
