// „Viduje“ atsidaro didžiausioje įrengtoje antžeminėje patalpoje, o kamera stovi ten, iš kur ji matosi
import test from 'node:test';
import assert from 'node:assert/strict';
import { pakrauk } from '../src/branduolys/pakrauk.js';
import { visiTipai } from '../src/tipai/registras.js';
import { sukurkModeli, aukstoRaktas, kopijosAukste } from '../src/branduolys/modelis.js';
import { plotas, dezute, viduje } from '../src/branduolys/geom.js';
import { didziausiaPatalpa, ziurosTaskas, pjuvioVieta } from '../src/branduolys/patalpos.js';
import { planas } from '../src/vaizdas/planas.js';
import { plotai } from '../src/branduolys/isvesk.js';
await pakrauk();
test('didžiausia patalpa ir žiūrėjimo vieta visuose šablonuose', (t) => {
  for (const tp of visiTipai()) for (const s of tp.sablonai) {
    const m = sukurkModeli(tp.id, s.param || {}), v = `${tp.id}/${s.id}`, z = didziausiaPatalpa(m); assert.ok(z, `${v}: patalpa nerasta`);
    const a = aukstoRaktas(m, z.aukstas), virs = m.zonos.some((q) => !q.lauke && aukstoRaktas(m, q.aukstas)?.nr >= 0 && plotas(q.kontura) > 30);
    if (virs) assert.ok(a.nr >= 0, `${v}: atsidaro po žeme (${z.pav || z.paskirtis})`);
    assert.doesNotMatch(String(z.paskirtis), /^(wc|laiptin|lift|sacht|korid|technin)/, `${v}: ${z.paskirtis}`);
    const laik = () => { const q = performance.now(); ziurosTaskas(m, a, z); return performance.now() - q; }, d = ziurosTaskas(m, a, z), ms = Math.min(laik(), laik(), laik()); // mažiausias iš trijų – kitų programų apkrova ne šios funkcijos reikalas
    assert.ok(d, `${v}: nerasta, kur atsistoti`); assert.ok(ms < 60, `${v}: ${ms.toFixed(0)} ms`);
    // stovima patalpoje, ne daikte, o priekyje – bent 3 m laisva
    assert.ok(viduje(d.is, d.sava ? a.kontura : z.kontura), `${v}: kamera ne patalpoje`); assert.ok(d.laisva >= 3, `${v}: priekyje tik ${d.laisva.toFixed(1)} m`);
    for (const e of m.elementai) if (e.rusis === 'kolona' && e.pos && e.dydis) for (const [, q] of kopijosAukste(m, e, a)) assert.ok(Math.hypot(e.pos[0] + q[0] - d.is[0], e.pos[1] + q[1] - d.is[1]) > Math.min(e.dydis[0], e.dydis[1]) / 2 + 0.2, `${v}: kamera kolonoje`);
    t.diagnostic(`${v}: ${z.pav || z.paskirtis} ${Math.round(plotas(z.kontura))} m²`);
  }
});
test('pjūvis pradedamas per pastatą, ne per tarpą tarp bokštų', () => {
  for (const tp of visiTipai()) for (const s of tp.sablonai) for (const asis of ['x', 'y']) {
    const m = sukurkModeli(tp.id, s.param || {}), d = m.aukstai.map((a) => [a, dezute(a.kontura)]), r = asis === 'x' ? ['x0', 'x1'] : ['y0', 'y1'];
    const n = Math.min(...d.map(([, q]) => q[r[0]])), x = Math.max(...d.map(([, q]) => q[r[1]])), v = n + (x - n) * pjuvioVieta(m, asis);
    const virs = d.filter(([a]) => a.nr >= 0 && !a.stogas), K = virs.length ? virs : d; // požeminis parkingas antžeminių aukštų neturi
    const kerta = K.filter(([, q]) => q[r[0]] < v && q[r[1]] > v), did = Math.max(...K.map(([a]) => plotas(a.kontura)));
    assert.ok(kerta.length >= K.length / 2 || kerta.some(([a]) => plotas(a.kontura) >= did - 1), `${tp.id}/${s.id} ${asis}: pjūvis ${v.toFixed(1)} m nieko nekerta`);
  }
});
test('užstatymas: kiemas atimamas, keli bokštai sudedami', () => {
  const P = (id) => plotai(sukurkModeli('ateitis', visiTipai().find((t) => t.id === 'ateitis').sablonai.find((s) => s.id === id).param || {}));
  const z = P('ziedas'); assert.ok(z.uzstatymas > 6000 && z.uzstatymas < 8500, `žiedo užstatymas ${z.uzstatymas.toFixed(0)} m²`);
  const m = sukurkModeli('ateitis', visiTipai().find((t) => t.id === 'ateitis').sablonai.find((s) => s.id === 'dangaus-tiltai').param || {}), did = Math.max(...m.aukstai.filter((a) => a.nr >= 0).map((a) => plotas(a.kontura)));
  assert.ok(plotai(m).uzstatymas > did * 2, 'trijų bokštų užstatymas turi būti didesnis už vieno');
});
test('plane – butų numeriai: nesidubliuoja, nesiliečia, priartinus matomi visi', () => {
  let su = 0;
  for (const tp of visiTipai()) for (const s of tp.sablonai) {
    const m = sukurkModeli(tp.id, s.param || {}), b0 = (m.butai || []).find((b) => b.vieta && b.numeris); if (!b0) continue; su++;
    const a = aukstoRaktas(m, b0.aukstas), visi = m.butai.filter((b) => b.vieta && b.numeris && aukstoRaktas(m, b.aukstas) === a).length, v = `${tp.id}/${s.id}`;
    const zym = (svg) => [...svg.matchAll(/<g class="bt"[^>]*translate\(([-\d.]+) ([-\d.]+)\)"><rect x="([-\d.]+)" y="([-\d.]+)" width="([-\d.]+)" height="([-\d.]+)".*?font-weight="600"[^>]*>([^<]+)</g)].map((q) => ({ x: +q[1], y: +q[2], w: +q[5], h: +q[6], nr: q[7] }));
    for (const ekranas of [[382, 340], [900, 620]]) { const z = zym(planas(m, a.id, { ekranas })); assert.ok(z.length > 0, `${v}: numerių nėra`); assert.equal(new Set(z.map((q) => q.nr)).size, z.length, v); z.forEach((p, i) => z.slice(i + 1).forEach((q) => assert.ok(Math.abs(p.x - q.x) >= (p.w + q.w) / 2 - 0.05 || Math.abs(p.y - q.y) >= (p.h + q.h) / 2 - 0.05, `${v}: liečiasi ${p.nr} ir ${q.nr}`))); }
    assert.equal(zym(planas(m, a.id, { ekranas: [382, 340], mastelis: 6 })).length, visi, `${v}: priartinus matomi ne visi`);
  }
  assert.ok(su >= 5, `šablonų su butų numeriais ${su}`);
});
test('plane patalpų vardai nelipa vienas ant kito, o didžiausios patalpos vardas lieka', () => {
  for (const tp of visiTipai()) for (const s of tp.sablonai) {
    const m = sukurkModeli(tp.id, s.param || {});
    for (const a of m.aukstai.slice(0, 3)) {
      const z = [...planas(m, a.id, { ekranas: [900, 620] }).matchAll(/<g class="pt"[^>]*translate\(([-\d.]+) ([-\d.]+)\)( rotate\(-90\))?"><text font-size="([\d.]+)"[^>]*>([^<]*)</g)].map((q) => { const e = +q[4], l = q[5].replace(/&#?\w+;/g, 'x').length * 0.48 * e, h = e * 0.9; return { x: +q[1], y: +q[2], w: q[3] ? h : l, h: q[3] ? l : h, v: q[5] }; });
      z.forEach((p, i) => z.slice(i + 1).forEach((q) => assert.ok(Math.abs(p.x - q.x) >= (p.w + q.w) / 2 - 0.05 || Math.abs(p.y - q.y) >= (p.h + q.h) / 2 - 0.05, `${tp.id}/${s.id} ${a.id}: „${p.v}“ ant „${q.v}“`)));
    }
  }
});
test('gyvenamajame kambaryje kadre – bent trys skirtingi baldai, ne tuščias kampas', () => {
  const tp = visiTipai().find((t) => t.id === 'daugiabutis'); let su = 0;
  for (const s of tp.sablonai) {
    const m = sukurkModeli('daugiabutis', s.param || {}), z = didziausiaPatalpa(m); if (!/virtuv/i.test(z.pav)) continue; const a = aukstoRaktas(m, z.aukstas), d = ziurosTaskas(m, a, z), t = Math.atan2(d.i[1] - d.is[1], d.i[0] - d.is[0]);
    const V = new Set(); for (const e of m.elementai) if (['baldas', 'krosnis', 'iranga', 'suolas'].includes(e.rusis) && e.modelis && e.pos) for (const [, q] of kopijosAukste(m, e, a)) { const p = [e.pos[0] + q[0], e.pos[1] + q[1]], k = Math.atan2(p[1] - d.is[1], p[0] - d.is[0]) - t; if (viduje(p, z.kontura) && Math.abs(Math.atan2(Math.sin(k), Math.cos(k))) < 0.6) V.add(e.modelis); }
    su++; assert.ok(V.size >= 3, `${s.id}: kadre tik ${[...V].join(', ') || 'nieko'}`); assert.ok(d.zemyn < -0.05 && d.zemyn >= -0.3, `${s.id}: žvilgsnis ${d.zemyn}`);
  }
  assert.ok(su >= 4, `patikrinta butų ${su}`);
});
test('pusaukščio plane – tik to lygio daiktai, o sraigtinė rampa telpa visa ir nelipa ant matmenų', () => {
  const S = visiTipai().find((t) => t.id === 'parkingas').sablonai, D = (id) => sukurkModeli('parkingas', S.find((s) => s.id === id).param);
  const m = D('pusaukstis'), a = m.aukstai.find((q) => q.nr === 1), k = dezute(a.kontura), t = planas(m, a.id, { ekranas: [900, 700], etiketes: false, matmenys: false, asys: false });
  const toli = [...t.matchAll(/data-el="([^"]+)" data-k="(\d+)"/g)].filter(([, id, i]) => { const e = m.elementai.find((q) => q.id === id); if (!e || e.rusis === 'rampa') return false; return (e.kelias || e.kontura || [e.pos])[0][1] + (e.kartoti?.[+i]?.[1] || 0) > k.y1 + 4; });
  assert.ok((t.match(/data-el="/g) || []).length > 60, 'plane nebeliko elementų žymų'); assert.deepEqual(toli.map((q) => q[1]), []);
  const M = D('miesto'), b = M.aukstai.find((q) => q.nr === 1), r = M.elementai.find((e) => e.rusis === 'rampa' && e.aukstas === b.id), R = dezute(r.kelias), vb = planas(M, b.id, { ekranas: [900, 700] }).match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
  assert.ok(vb[0] < R.x0 - r.dydis[0] / 2 && vb[0] + vb[2] > R.x1, `rampa nukirsta: ${vb[0]} / ${R.x0}`);
});
test('pusaukščių parkinge rašoma „Pusaukščiai“, visuose kituose šablonuose – „Aukštai“', async () => {
  const { aukstuPav } = await import('../src/statybininkas/apimtys.js'), { visiTipai } = await import('../src/tipai/registras.js'), { sukurkModeli } = await import('../src/branduolys/modelis.js'), P = [];
  for (const t of visiTipai()) for (const s of t.sablonai) if (aukstuPav(sukurkModeli(t.id, s.param || {})) !== 'Aukštai') P.push(s.id); assert.deepEqual(P, ['pusaukstis']);
});
