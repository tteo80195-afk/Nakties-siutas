// tikrink(modelis): zonų srautas, dušai ir WC, evakuacija, slidumas, vėdinimas, geometrija. Normos – su šaltiniu; neperskaitytos pažymėtos „nepatikrinta“.
import { dengiasi, plotas, ribos, viduje, atstKrasto } from '../../vidus/geom.js';
import { N, pastaba } from './normos.js';

const PIRT = new Set(['sauna', 'garine', 'rusiska', 'hamamas', 'infra']), sl = (z) => z && z.zona === 'slapia';
export function grafas(m) {
  const g = new Map(m.zonos.map((z) => [z.id, []])); g.set('lauke', []);
  for (const z of m.zonos) for (const d of z.durys) if (g.has(d.i)) { g.get(z.id).push({ i: d.i, d }); if (d.i === 'lauke' || !m.zonos.find((q) => q.id === d.i)?.durys.some((q) => q.i === z.id)) g.get(d.i).push({ i: z.id, d }); }
  // Laiptinė jungia aukštus
  const L = m.zonos.filter((z) => z.paskirtis === 'laiptine'); for (const a of L) for (const b of L) if (a !== b && a.id.slice(0, 9) === b.id.slice(0, 9) && Math.abs(a.z - b.z) < 4 && a.z !== b.z) g.get(a.id).push({ i: b.id, d: { tipas: 'laiptai', plotis: 1.2, pos: a.durys[0].pos } });
  return g;
}
export function pasiek(g, nuo, leisk = () => true) { const v = new Map([[nuo, null]]), e = [nuo]; while (e.length) { const a = e.shift(); for (const { i } of g.get(a) || []) if (!v.has(i) && leisk(i, a)) { v.set(i, a); e.push(i); } } return v; }
export function kelias(g, a, b, leisk) { const v = pasiek(g, a, leisk); if (!v.has(b)) return null; const k = [b]; while (v.get(k[0])) k.unshift(v.get(k[0])); return k; }

// Ilgiausias kelias iš patalpos iki lauko ar laiptinės (tiesėmis per duris, m)
export function evakuacija(m) {
  const isv = [], L = new Set(m.zonos.filter((z) => z.lauke).map((z) => z.id)); L.add('lauke');
  const mz = new Map(m.zonos.map((z) => [z.id, z])), T = []; for (const z of m.zonos) if (!z.lauke) for (const d of z.durys) T.push({ z: z.id, d, k: `${d.pos[0].toFixed(1)},${d.pos[1].toFixed(1)},${z.z}` });
  const at = new Map(), eil = []; for (const t of T) if (L.has(t.d.i) || (z0(mz.get(t.d.i)) && t.z !== t.d.i && mz.get(t.z).z !== 0)) { at.set(t.k, 0); eil.push(t); }
  function z0(z) { return z && z.paskirtis === 'laiptine'; }
  while (eil.length) { let j = 0; for (let i = 1; i < eil.length; i++) if (at.get(eil[i].k) < at.get(eil[j].k)) j = i; const t = eil.splice(j, 1)[0], d0 = at.get(t.k); for (const zi of [t.z, t.d.i]) for (const q of T) if (q.z === zi) { const s = d0 + Math.hypot(q.d.pos[0] - t.d.pos[0], q.d.pos[1] - t.d.pos[1]); if (s < (at.get(q.k) ?? 1e9) - 1e-6) { at.set(q.k, s); eil.push(q); } } }
  for (const z of m.zonos) if (!z.lauke) { let mx = 0; for (const q of z.kontura) mx = Math.max(mx, Math.min(...T.filter((t) => t.z === z.id).map((t) => (at.get(t.k) ?? 1e9) + Math.hypot(q[0] - t.d.pos[0], q[1] - t.d.pos[1])))); isv.push({ id: z.id, pav: z.pav, m: mx }); }
  return isv.sort((a, b) => b.m - a.m);
}

export function tikrink(m) {
  const R = [], d = (lygis, kodas, tekstas, vieta, taisyti) => R.push({ lygis, kodas, tekstas, ...(vieta ? { vieta } : {}), ...(taisyti ? { taisyti } : {}) }), p = m.param, Z = new Map(m.zonos.map((z) => [z.id, z])), g = grafas(m), n = p.lankytojai, V = m.pirtis.vietos;
  for (const x of m.pataisyta || []) d('info', 'pataisyta', `${x.param}: ${x.buvo} → ${x.tapo} (${x.kodel})`);

  /* 1. srautas */
  for (const [a, b] of m.pirtis.truksta) d('klaida', 'durys', `Nepavyko įdėti durų: ${Z.get(a)?.pav || a} ↔ ${Z.get(b)?.pav || b}`, a);
  const P = pasiek(g, 'lauke'); for (const z of m.zonos) if (!P.has(z.id)) d('klaida', 'nepasiekiama', `${z.pav}: nėra kaip patekti`, z.id);
  const be = (...k) => (i) => i !== 'lauke' && !k.includes(i) && !Z.get(i)?.lauke;
  for (const gr of m.pirtis.grupes) for (const z of m.zonos.filter((q) => PIRT.has(q.paskirtis) || q.paskirtis === 'sale')) { const kl = kelias(g, 'vestibiulis', z.id, (i) => i !== 'lauke' && i !== 'terasa' && (!i.startsWith('dus-') || i === `dus-${gr.id}`)); if (!kl) d('klaida', 'srautas', `Iš vestibiulio per ${gr.pav} dušus nepatenkama: ${z.pav}`, z.id); else if (!kl.includes(`pers-${gr.id}`) || !kl.includes(`dus-${gr.id}`)) d('klaida', 'srautas', `${z.pav}: į šlapią zoną patenkama be persirengimo ir dušo`, z.id); }
  const apeina = pasiek(g, 'vestibiulis', (i) => be()(i) && !i.startsWith('dus-')); for (const i of apeina.keys()) if (sl(Z.get(i)) && !i.startsWith('dus-')) d('klaida', 'zonos', `${Z.get(i).pav}: lauko avalynė gali patekti į šlapią zoną aplenkiant dušus`, i);

  /* 2. dušai, WC, spintelės */
  const NV = { dus: ['dusai', 'dušų', 'zmoniuDusui'], wcs: ['wc', 'tualetų', 'zmoniuWc'], pers: ['spinteles', 'spintelių', null] };
  for (const z of m.zonos) { const q = NV[z.id.split('-')[0]]; if (!q || !z.iranga) continue; if (z.iranga[q[0]] < z.iranga.reikia) d('klaida', `${q[0]}-truksta`, `${z.pav}: ${q[1]} ${z.iranga[q[0]]}, reikia ${z.iranga.reikia}${q[2] ? ` (${pastaba(q[2])})` : ''}`, z.id); }
  if (!Z.get('wczn')?.iranga?.wcZn) d('klaida', 'wc-zn', 'Nėra įrengto neįgaliųjų tualeto prie vestibiulio', 'wczn');
  const znR = Z.get('wczn') && ribos(Z.get('wczn').kontura), [wa, wb] = N('wcZn'); if (znR && (Math.min(znR.w, znR.d) < wa || Math.max(znR.w, znR.d) < wb)) d('ispejimas', 'wc-zn-dydis', `Neįgaliųjų WC mažesnis nei ${wa} × ${wb} m (${pastaba('wcZn')})`, 'wczn');
  const vt = V.pirtyse + V.gultai + V.baseinuose + V.kubilai * 5; if (vt < n) d('ispejimas', 'talpa', `Pirtyse, baseinuose ir ant gultų vienu metu telpa apie ${vt} iš ${n} lankytojų – likusieji lauks`, 'sale', p.poilsis ? undefined : { poilsis: true });

  /* 3. evakuacija */
  const ev = evakuacija(m), E = m.zonos.filter((z) => !z.lauke).flatMap((z) => z.durys.filter((q) => q.i === 'lauke' || Z.get(q.i)?.lauke).map((q) => ({ z, q }))), pl = E.reduce((s, e) => s + e.q.plotis, 0), reik = (n / 100) * N('pagrindinisIsejimas');
  if (E.length < 2) d('klaida', 'isejimai', `Tik ${E.length} išėjimas į lauką`); if (pl < reik) d('klaida', 'isejimu-plotis', `Išėjimų plotis ${pl.toFixed(1)} m, reikia ${reik.toFixed(1)} m (${pastaba('pagrindinisIsejimas')})`);
  if (Math.round(ev[0].m * 10) / 10 > N('kelias')) d('ispejimas', 'kelias', `Ilgiausias evakuacijos kelias ${ev[0].m.toFixed(1).replace('.', ',')} m (${ev[0].pav}) – daugiau nei ${N('kelias')} m (${pastaba('kelias')})`, ev[0].id); else d('info', 'kelias', `Ilgiausias evakuacijos kelias ${ev[0].m.toFixed(0)} m (${ev[0].pav})`, ev[0].id);
  const S = Z.get('sale'); if (S && n >= N('duIsejimai') && new Set(S.durys.map((q) => q.pos.join())).size < 2) d('klaida', 'sales-isejimai', 'Salei su tiek lankytojų reikia bent dviejų išėjimų', 'sale');
  if (p.antras && m.zonos.filter((z) => z.paskirtis === 'laiptine' && z.z > 0).length < 2) d('klaida', 'laiptines', 'Antram aukštui reikia dviejų laiptinių');

  /* 4. slidumas, vėdinimas, temperatūra */
  for (const z of m.zonos) { if (z.lauke) continue; if (sl(z) && ['dusai', 'garine', 'sale', 'galerija', 'hamamas', 'wc-slapias'].includes(z.paskirtis) && !'BC'.includes(z.mikro.slid)) d('klaida', 'slidumas', `${z.pav}: grindims reikia B klasės basoms kojoms (${pastaba('slidumas')})`, z.id); if (!(z.mikro.oras > 0)) d('klaida', 'vedinimas', `${z.pav}: nenumatytas vėdinimas`, z.id); if (sl(z) && !z.mikro.hidro) d('klaida', 'hidroizoliacija', `${z.pav}: nenumatyta hidroizoliacija`, z.id); }
  if (S) { const [a, b] = N('salesOras'); if (S.mikro.t < a || S.mikro.t > b) d('ispejimas', 'sales-oras', `Salės oras ${S.mikro.t} °C – už ribų ${a}–${b} °C`, 'sale'); }
  for (const b of m.pirtis.baseinai) if (Math.max(...b.gyliai) > N('gylioZenklai')) { d('info', 'gylio-zenklai', `${b.pav}: gylis iki ${String(Math.max(...b.gyliai)).replace('.', ',')} m – būtini gylio ženklai (${pastaba('gylioZenklai')})`, `baseinas-${b.id}`); }
  const kn = m.pirtis.konstrukcija; if (kn.didziausias > 18) d('info', 'tarpatramis', `Salės tarpatramis ${kn.didziausias.toFixed(1)} m – sijas turi suskaičiuoti konstruktorius`, 'sale');

  /* 5. geometrija */
  const G = m.zonos.filter((z) => !(z.id === 'terasa')); for (let i = 0; i < G.length; i++) for (let j = i + 1; j < G.length; j++) if (G[i].z === G[j].z && persidengia(G[i].kontura, G[j].kontura)) d('klaida', 'persidengia', `${G[i].pav} persidengia su ${G[j].pav}`, G[i].id);
  for (const b of m.pirtis.baseinai) { const z = Z.get(b.r); const K = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [b.x + (s * b.w * (b.forma ? 0.7 : 1)) / 2, b.y + (t * b.d * (b.forma ? 0.7 : 1)) / 2]); if (!K.every((q) => viduje(q, z.kontura) && atstKrasto(q, z.kontura) > 0.9)) d('klaida', 'baseinas-netelpa', `${b.pav} netelpa: ${z.pav}`, z.id); }
  d('info', 'konstruktorius', 'Neperžiūrėta konstruktoriaus – tik pagalbinė priemonė.'); return R;
}
function persidengia(a, b) {
  const A = ribos(a), B = ribos(b); if (A.x1 <= B.x0 + 0.02 || B.x1 <= A.x0 + 0.02 || A.y1 <= B.y0 + 0.02 || B.y1 <= A.y0 + 0.02) return false;
  const st = Math.max(0.15, Math.min(A.w, A.d, B.w, B.d) / 8); for (let x = Math.max(A.x0, B.x0) + 0.03; x < Math.min(A.x1, B.x1); x += st) for (let y = Math.max(A.y0, B.y0) + 0.03; y < Math.min(A.y1, B.y1); y += st) if (viduje([x, y], a) && viduje([x, y], b) && atstKrasto([x, y], a) > 0.02 && atstKrasto([x, y], b) > 0.02) return true;
  return false;
}
export { dengiasi, plotas };
