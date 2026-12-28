// Dangoraižio aukštų planai: patalpos žiede tarp branduolio ir fasado.
import { pjauk, valyk, viduje, ikiKonturo, pjaukStac, plotas, remai, r3, riba, sankirta } from './geom.js';
import { vestibiulioBaldai, atviroAukstoBaldai, dedykle } from './baldai.js';
import { branduolioPatalpos } from './branduolys.js';
import { isdestykButa, kambariuPagalPloti, konturasRemu, taskas, irangosKampas, BUTU_PAV } from '../../bendra/butai.js';

const BIG = 1e4;
export const ZIEDO_KOR = 1.7;

/** Vieno aukšto planas. Grąžina { patalpos:[{id,paskirtis,pav,k,…}], durys, iranga, liftai, laiptai, butai } (ašiniai kontūrai). */
export function aukstoPlanas(kont, br, paskirtis, bus, par = {}) {
  const B = branduolioPatalpos(br, { ...bus, paskirtis }), P = B.patalpos, durys = B.durys, iranga = [], butai = [];
  const R = remai(kont), k = br.koridorius, kv = (k.y0 + k.y1) / 2;
  const kirpk = (x0, y0, x1, y1) => { const q = pjaukStac(kont, x0, y0, x1, y1); return q.length > 2 && plotas(q) > 2.5 ? q : null; };
  const dek = (id, pas, pav, q, kt = {}) => { if (q) P.push({ id, paskirtis: pas, pav, k: q, ...kt }); return !!q; };
  const jung = (is, i) => durys.push({ is, i, atvira: true, a: [0, 0], b: [0, 0], h: 0 });
  const galas = (x, is, i, pl = 1.8) => durys.push({ a: [x, kv - pl / 2], b: [x, kv + pl / 2], h: 2.3, is, i });
  const lauko = P.filter((q) => q.isLauko);                      // pagalbinės patalpos su durimis į salę
  const iSale = (sale) => { for (const q of lauko) { const r = remai(q.k), sia = r.y1 >= br.y1 - 1e-6, y = sia ? r.y1 : r.y0, c = (r.x0 + r.x1) / 2; durys.push({ a: [c - 0.5, y], b: [c + 0.5, y], h: 2.1, is: sale(sia), i: q.id }); } };

  if (paskirtis === 'viesbutis' || paskirtis === 'butai' || paskirtis === 'prekyba') {
    const zk = paskirtis === 'prekyba' ? 2.6 : ZIEDO_KOR, z = { x0: br.x0 - zk, y0: br.y0 - zk, x1: br.x1 + zk, y1: br.y1 + zk };
    dek('zP', 'koridorius', 'Koridorius', kirpk(z.x0, z.y0, z.x1, br.y0)); dek('zS', 'koridorius', 'Koridorius', kirpk(z.x0, br.y1, z.x1, z.y1));
    dek('zV', 'koridorius', 'Koridorius', kirpk(z.x0, br.y0, br.x0, br.y1)); dek('zR', 'koridorius', 'Koridorius', kirpk(br.x1, br.y0, z.x1, br.y1));
    jung('zP', 'zV'); jung('zP', 'zR'); jung('zS', 'zV'); jung('zS', 'zR'); galas(br.x0, 'koridorius', 'zV'); galas(br.x1, 'koridorius', 'zR'); iSale((s) => (s ? 'zS' : 'zP'));
    const tikslas = paskirtis === 'viesbutis' ? 4.1 : paskirtis === 'prekyba' ? 11 : par.butoPlotis || 9.6;
    const juostos = [
      { id: 'P', o: [0, z.y0], u: [1, 0], v: [0, -1], a: R.x0, b: R.x1, za: z.x0, zb: z.x1, g: z.y0 - R.y0, ziedas: 'zP', kir: (a, b) => kirpk(a, -BIG, b, z.y0) },
      { id: 'S', o: [0, z.y1], u: [1, 0], v: [0, 1], a: R.x0, b: R.x1, za: z.x0, zb: z.x1, g: R.y1 - z.y1, ziedas: 'zS', kir: (a, b) => kirpk(a, z.y1, b, BIG) },
      { id: 'V', o: [z.x0, 0], u: [0, 1], v: [-1, 0], a: z.y0, b: z.y1, za: z.y0, zb: z.y1, g: z.x0 - R.x0, ziedas: 'zV', kir: (a, b) => kirpk(-BIG, a, z.x0, b) },
      { id: 'R', o: [z.x1, 0], u: [0, 1], v: [1, 0], a: z.y0, b: z.y1, za: z.y0, zb: z.y1, g: R.x1 - z.x1, ziedas: 'zR', kir: (a, b) => kirpk(z.x1, a, BIG, b) },
    ];
    let nr = 0;
    for (const j of juostos) {
      // vidinės ribos: pirmoji ir paskutinė turi remtis į koridorių bent 1,4 m, kad į kampinį vienetą būtų durys
      const ap = j.za > j.a + 0.5, kr = paskirtis === 'butai' ? riba((j.zb - j.za) / 2 - (j.zb - j.za > 15.5 ? 2.8 : 0), 1.5, 6.4) : 1.5, r0 = ap ? j.za + kr : j.a, r1 = ap ? j.zb - kr : j.b, m = Math.max(ap && r1 - r0 < 5 ? 0 : 1, Math.round((r1 - r0) / tikslas));
      const rib = ap ? [j.a, ...Array.from({ length: m + 1 }, (_, i) => r0 + (m ? ((r1 - r0) * i) / m : 0)), j.b] : Array.from({ length: m + 1 }, (_, i) => r0 + ((r1 - r0) * i) / m);
      if (ap && !m) rib.splice(1, rib.length - 2, (r0 + r1) / 2);
      for (let i = 0; i < rib.length - 1; i++) {
        let a = rib[i], b = rib[i + 1]; const q = j.kir(a, b); if (!q) continue;
        const kamp = ap && (i === 0 || i === rib.length - 2), id = `${j.id}${++nr}`, rq = remai(q), e0 = Math.max(a, j.za), e1 = Math.min(b, j.zb);
        const T = (u, v) => [r3(j.o[0] + j.u[0] * u + j.v[0] * v), r3(j.o[1] + j.u[1] * u + j.v[1] * v)];
        const nuoKor = kamp && i > 0 ? b : a; void nuoKor;
        if (paskirtis === 'prekyba') { dek(id, 'prekyba', `Parduotuvė ${nr}`, q); const c = (e0 + e1) / 2, w = Math.min(3, e1 - e0 - 0.4); durys.push({ a: T(c - w / 2, 0), b: T(c + w / 2, 0), h: 2.6, is: j.ziedas, i: id }); continue; }
        const uz = riba(j.u[0] ? rq.w : rq.g, 1, 99);
        if (paskirtis === 'viesbutis') {
          const pv = 2.25, lp = e1 - e0 - 1.3, pu = lp < 3.2 ? lp : 2.3, du0 = kamp && i === 0 ? e1 - 1.3 : e0;   // vonia prie koridoriaus, šalia – įėjimas
          const vk = kamp && i === 0 ? [e1 - 1.3 - pu, e1 - 1.3] : [e0 + 1.3, e0 + 1.3 + pu], c0 = T(vk[0], 0), c1 = T(vk[1], pv);
          const vb = [[Math.min(c0[0], c1[0]), Math.min(c0[1], c1[1])], [Math.max(c0[0], c1[0]), Math.min(c0[1], c1[1])], [Math.max(c0[0], c1[0]), Math.max(c0[1], c1[1])], [Math.min(c0[0], c1[0]), Math.max(c0[1], c1[1])]];
          const telpa = pu >= 1.5 && Math.abs(sankirta(vb, q) - plotas(vb)) < 0.02 && [vk[0] - 0.1, vk[1] + 0.1].every((u) => ikiKonturo(kont, ...T(u, pv + 0.1)) > 0.5 && ikiKonturo(kont, ...T(u, 0.1)) > 0.5);
          const liuks = plotas(q) > 48;
          if (telpa) {
            // kambarys – likutis: skaidomas į prieškambario ir gyvenamąją dalis viena zona su iškirpta vonia
            const kamb = iskirpk(q, vb, j, vk, pv, T); dek(id, 'viesbucio-kambarys', liuks ? 'Liukso numeris' : 'Dvivietis numeris', kamb, { bazinis: q, iskirpk: (g) => iskirpk(g, vb, j, [vk[0] - 0.075, vk[1] + 0.075], pv + 0.075, T, 0.075) }); dek(id + '-v', 'vonia', 'Numerio vonia', vb, { slapia: true });
            const du = kamp && i === 0 ? vk[1] : vk[0]; durys.push({ a: T(du, pv - 1.05), b: T(du, pv - 0.25), h: 2.1, is: id, i: id + '-v' });
            iranga.push({ modelis: 'unitazas', c: T((vk[0] + vk[1]) / 2, 0.42), dydis: [0.65, 0.38, 0.82], kampas: irangosKampas({ u: j.u, v: j.v }, 'g') }, { modelis: 'praustuvas', c: T(vk[0] + 0.45, 1.3), dydis: [0.46, 0.6, 0.86], kampas: irangosKampas({ u: j.u, v: j.v }, 'k') });
            const lv = Math.min(rq.w, rq.g) > 3 ? pv + 1.7 : null, lu = (Math.max(a, (j.u[0] ? rq.x0 : rq.y0)) + Math.min(b, (j.u[0] ? rq.x1 : rq.y1))) / 2;
            if (lv && !kamp && j.g > 5.4) iranga.push({ modelis: 'lova', c: T(b - 1.15, lv), dydis: [2.02, 1.6, 0.5], kampas: irangosKampas({ u: j.u, v: j.v }, 'd') }); void lu;
          } else dek(id, 'viesbucio-kambarys', 'Dvivietis numeris', q);
          durys.push({ a: T(du0 + 0.18, 0), b: T(du0 + 1.13, 0), h: 2.1, is: j.ziedas, i: id, iejimo: true }); continue;
        }
        // butas: tikras kambarių planas, kai kontūras beveik stačiakampis; kitaip – laisvo plano butas
        const pilnas = plotas(q) > 0.95 * (b - a) * j.g, w = b - a, n = kambariuPagalPloti(w), kv2 = remai(q);
        if (pilnas && j.g >= 6.7 && j.g <= 11.5) {
          // „veidrodis“: vietinis u=0 – svetainės pusė; kampiniam svetainė fasado kampe
          const veid = kamp && i > 0, rem = veid ? { o: T(b, 0), u: j.u.map((x) => -x), v: j.v } : { o: T(a, 0), u: j.u, v: j.v };
          const u = isdestykButa({ w, g: j.g, kambariai: n, sonas: kamp, balkonas: false, rusis: 'vienpusis' });
          const ie = u.durys.find((d) => d.iejimo), ga = taskas(rem, ie.a), gb = taskas(rem, ie.b), pr = j.u[0] ? 0 : 1, m0 = Math.min(ga[pr], gb[pr]), m1 = Math.max(ga[pr], gb[pr]);
          if (m0 >= e0 - 0.01 && m1 <= e1 + 0.01) {
            for (const z2 of u.kambariai) P.push({ id: `${id}-${z2.id}`, paskirtis: z2.paskirtis, pav: z2.pav, k: apkirpk(konturasRemu(rem, z2.k), q), butas: id, ...(z2.slapia ? { slapia: true } : {}) });
            for (const d of u.durys) durys.push({ a: taskas(rem, d.a), b: taskas(rem, d.b), h: d.h, is: d.is === 'BENDRAS' ? j.ziedas : `${id}-${d.is}`, i: `${id}-${d.i}`, iejimo: d.iejimo });
            for (const e of u.iranga) if ([[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([x, y]) => viduje(q, ...taskas(rem, [e.u + (x * e.du) / 2, e.v + (y * e.dv) / 2]), 0.01))) iranga.push({ modelis: e.modelis, c: taskas(rem, [e.u, e.v]), dydis: [e.du, e.dv, e.h], kampas: irangosKampas(rem, e.puse) });
            butai.push({ id, n, plotas: r3(plotas(q)), pav: BUTU_PAV[n], puse: j.id, kamp, krastai: krastaiButo(j, kamp, i), stovai: u.stovai.map((s) => taskas(rem, s)) }); continue;
          }
        }
        dek(id, 'butas', `Laisvo plano butas (${Math.round(plotas(q))} m²)`, q, { butas: id }); butai.push({ id, n: Math.max(1, Math.round(plotas(q) / 26)), plotas: r3(plotas(q)), pav: 'Laisvo plano butas', puse: j.id, kamp, krastai: krastaiButo(j, kamp, i), stovai: [] }); void kv2;
        const c = (e0 + e1) / 2; durys.push({ a: T(c - 0.48, 0), b: T(c + 0.48, 0), h: 2.1, is: j.ziedas, i: id, iejimo: true });
      }
    }
    return { patalpos: P, durys, iranga, liftai: B.liftai, laiptai: B.laiptai, butai };
  }

  if (paskirtis === 'vestibiulis') {
    // gatvė – pietuose (y > 0): vestibiulis priekyje, prekės ir kavinė – šone bei gale
    dek('salS', 'vestibiulis', 'Vestibiulis ir registratūra', kirpk(-BIG, br.y1, BIG, BIG)); dek('salV', 'vestibiulis', 'Laukiamoji ir turniketai', kirpk(-BIG, br.y0, br.x0, br.y1));
    if (dek('salP', 'kavine', 'Kavinė ir parduotuvė', kirpk(-BIG, -BIG, BIG, br.y0))) jung('salV', 'salP');
    const e0 = k.y0, e1 = k.y1, cx = (br.x0 + br.x1) / 2;
    dek('ev', 'koridorius', 'Evakuacijos koridorius į lauką', kirpk(br.x1, e0, BIG, e1)); galas(br.x1, 'koridorius', 'ev'); galas(br.x0, 'koridorius', 'salV'); if (br.eiles === 1) durys.push({ is: 'koridorius', i: 'salS', a: [cx - 1.2, k.y1], b: [cx + 1.2, k.y1], h: 2.6 });
    if (dek('prek', 'prekiu-priemimas', 'Prekių ir atliekų patalpa', kirpk(br.x1, br.y0, BIG, e0))) { const rr = remai(P.at(-1).k); durys.push({ a: [rr.x0 + 1, e0], b: [rr.x0 + 2.4, e0], h: 2.3, is: 'ev', i: 'prek' }); }
    if (br.y1 - e1 > 1.5 && dek('aps', 'administracija', 'Apsaugos, pašto ir gaisro valdymo patalpa', kirpk(br.x1, e1, BIG, br.y1))) { const rr = remai(P.at(-1).k); durys.push({ a: [rr.x0 + 1, e1], b: [rr.x0 + 2, e1], h: 2.1, is: 'ev', i: 'aps' }); }
    jung('salS', 'salV'); iSale((s) => (s ? 'salS' : 'salP'));
    const xe = krastas(kont, kv, 1), ys = krastasY(kont, cx, 1); durys.push({ a: [xe, kv - 0.9], b: [xe, kv + 0.9], h: 2.3, is: 'ev', i: 'LAUKAS', lauko: true }, { a: [cx - 2, ys], b: [cx + 2, ys], h: 3, is: 'salS', i: 'LAUKAS', lauko: true, pagrindinis: true });
    vestibiulioBaldai({ P, durys, iranga, br, kolonos: par.kolonos });
    return { patalpos: P, durys, iranga, liftai: B.liftai, laiptai: B.laiptai, butai };
  }

  // atviri aukštai: biurai, techninis, apžvalga, parkingas
  const V = { biurai: ['biuras', 'Atviro plano biuras'], techninis: ['technine', 'Vėdinimo ir šilumos įranga'], apzvalga: ['apzvalga', 'Apžvalgos aikštelė'], parkingas: ['parkingas', 'Automobilių saugykla'] }[paskirtis] || ['biuras', 'Atviro plano biuras'];
  const gS = R.y1 - br.y1, gP = br.y0 - R.y0, mg = 4.1;
  dek('salV', V[0], V[1] + ' (vakarai)', kirpk(-BIG, -BIG, br.x0, BIG)); dek('salR', V[0], V[1] + ' (rytai)', kirpk(br.x1, -BIG, BIG, BIG));
  for (const [pid, sia, g] of [['salS', true, gS], ['salP', false, gP]]) {
    const riba0 = sia ? br.y1 : br.y0, pas = paskirtis === 'biurai' && g >= 8.6, yy = sia ? riba0 + mg : riba0 - mg;
    const pavd = paskirtis === 'apzvalga' && sia ? ['restoranas', 'Panoraminis restoranas'] : [V[0], V[1] + (sia ? ' (pietūs)' : ' (šiaurė)')];
    const yra = sia ? dek(pid, pavd[0], pavd[1], kirpk(br.x0, pas ? yy : riba0, br.x1, BIG)) : dek(pid, pavd[0], pavd[1], kirpk(br.x0, -BIG, br.x1, pas ? yy : riba0));
    if (yra) { jung('salV', pid); jung('salR', pid); }
    if (pas && yra) {                                            // pasitarimų ir vadovų kabinetai prie branduolio
      const W = br.x1 - br.x0, lk = lauko.filter((q) => (remai(q.k).y1 >= br.y1 - 1e-6) === sia), m = Math.max(2, Math.round(W / 5)), pv = ['Pasitarimų kambarys', 'Vadovo kabinetas', 'Tylos kambarys', 'Projektų kambarys'];
      for (let i = 0; i < m; i++) { const a = br.x0 + (W * i) / m, b = br.x0 + (W * (i + 1)) / m, id = `${pid}-p${i + 1}`;
        dek(id, 'pasitarimu', pv[i % 4], sia ? kirpk(a, riba0, b, yy) : kirpk(a, yy, b, riba0)); durys.push({ a: [b - 1.3, yy], b: [b - 0.35, yy], h: 2.3, is: pid, i: id });
        iranga.push({ modelis: 'pasitarimu-stalas', c: [(a + b) / 2 - 0.3, (riba0 + yy) / 2], dydis: [Math.min(3.2, W / m - 1.9), 1.3, 0.75], kampas: 0 }); }
      for (const q of lk) { const c = remai(q.k), x = (c.x0 + c.x1) / 2, i = Math.min(m - 1, Math.floor(((x - br.x0) / W) * m)), a = br.x0 + (W * i) / m, b = br.x0 + (W * (i + 1)) / m, xx = riba(x, Math.max(a, c.x0) + 0.6, Math.min(b, c.x1) - 0.6); durys.push({ a: [xx - 0.5, riba0], b: [xx + 0.5, riba0], h: 2.1, is: `${pid}-p${i + 1}`, i: q.id }); q.padaryta = true; }
    }
  }
  for (const q of lauko) if (!q.padaryta) { const r = remai(q.k), sia = r.y1 >= br.y1 - 1e-6, y = sia ? r.y1 : r.y0, c = (r.x0 + r.x1) / 2; durys.push({ a: [c - 0.5, y], b: [c + 0.5, y], h: 2.1, is: sia ? 'salS' : 'salP', i: q.id }); }
  galas(br.x0, 'koridorius', 'salV'); galas(br.x1, 'koridorius', 'salR');
  if (paskirtis === 'apzvalga' || paskirtis === 'techninis') atviroAukstoBaldai({ P, durys, iranga, br, kolonos: par.kolonos, paskirtis });
  if (paskirtis === 'biurai') {                                  // darbo vietų salos po 4 (3,2 × 1,6 m), takai ≥ 1,6 m
    const D = dedykle({ iranga: [], durys, kolonos: par.kolonos }); for (const q of P.filter((x) => x.id.startsWith('sal') && x.paskirtis === 'biuras')) {
      const r = remai(q.k), nx = Math.floor((r.w - 2) / 4.8), ny = Math.floor((r.g - 2) / 3.4);
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const c = [r3(r.x0 + 1.8 + 1.6 + i * 4.8 + (r.w - 2 - nx * 4.8) / 2), r3(r.y0 + 1 + 1.7 + j * 3.4 + (r.g - 2 - ny * 3.4) / 2)], K = [[c[0] - 2, c[1] - 1.5], [c[0] + 2, c[1] - 1.5], [c[0] + 2, c[1] + 1.5], [c[0] - 2, c[1] + 1.5]];
        if (Math.abs(sankirta(K, q.k) - 12) > 0.02 || (Math.abs(c[1] - kv) < 2.6 && (q.id === 'salV' || q.id === 'salR') && Math.abs(c[0] - (q.id === 'salV' ? br.x0 : br.x1)) < 3.4)) continue;
        if (D.telpa(q, c, [3.2, 2.6], 0, 0)) iranga.push({ modelis: 'darbo-vietos-4', c, dydis: [3.2, 1.6, 1.1], kampas: 0 });
        iranga.push({ modelis: 'sviestuvas-linija', rusis: 'sviestuvas', medz: 'aliuminis', c, dydis: [2.4, 0.12, 0.4], kampas: 0, nuoLubu: 0.4 });
      }
    }
  }
  return { patalpos: P, durys, iranga, liftai: B.liftai, laiptai: B.laiptai, butai };
}
/** Buto fasadų normalės į lauką. */
const krastaiButo = (j, kamp, i) => [j.v, ...(kamp ? [i === 0 ? j.u.map((x) => -x) : j.u] : [])];
/** Kambario kontūras apkerpamas iškilu buto kontūru (lenktas fasadas); vidiniai kambariai lieka nepaliesti. */
function apkirpk(k, q) {
  if (k.every((p) => viduje(q, p[0], p[1], 1e-3))) return k;
  let o = k; for (let i = 0; i < q.length && o.length > 2; i++) { const a = q[i], b = q[(i + 1) % q.length]; o = pjauk(o, b[1] - a[1], -(b[0] - a[0]), (b[1] - a[1]) * a[0] - (b[0] - a[0]) * a[1]); }
  return o.length > 2 ? o : k;
}
/** Kambarys su iškirptu vonios stačiakampiu prie koridoriaus kraštinės (kontūras apeina vonią). */
function iskirpk(q, vb, j, vk, pv, T, v0 = 0) {
  const o = [], V = (p) => (p[0] - j.o[0]) * j.v[0] + (p[1] - j.o[1]) * j.v[1], U = (p) => p[0] * j.u[0] + p[1] * j.u[1];
  for (let i = 0; i < q.length; i++) {
    const a = q[i], b = q[(i + 1) % q.length]; o.push(a);
    if (Math.abs(V(a) - v0) > 2e-3 || Math.abs(V(b) - v0) > 2e-3) continue;
    const ua = U(a), ub = U(b), m0 = Math.min(ua, ub), m1 = Math.max(ua, ub), pri = (v) => (v < m0 + 0.03 ? m0 : v > m1 - 0.03 ? m1 : v), c0 = pri(vk[0]), c1 = pri(vk[1]), e = [T(c0, v0), T(c0, pv), T(c1, pv), T(c1, v0)];
    o.push(...(ua < ub ? e : e.reverse()));
  }
  return valyk(valyk(o, 2e-3));
}
/** Fasado x (ar y) koordinatė duotame y (x): kryptis ±1. */
export function krastas(k, y, zn) { let m = zn > 0 ? -Infinity : Infinity; for (let i = 0; i < k.length; i++) { const a = k[i], b = k[(i + 1) % k.length]; if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) { const x = a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); m = zn > 0 ? Math.max(m, x) : Math.min(m, x); } } return r3(m); }
export const krastasY = (k, x, zn) => krastas(k.map((p) => [p[1], p[0]]), x, zn);
