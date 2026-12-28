// Dangoraižio aukštų planai: patalpos žiede tarp branduolio ir fasado.
import { pjauk, valyk, viduje, ikiKonturo, pjaukStac, plotas, remai, r3, riba, sankirta, staciakampis } from './geom.js';
import { vestibiulioBaldai, atviroAukstoBaldai, irenkPatalpa, dedykle } from './baldai.js';
import { prekybosBaldai } from '../daugiabutis/parduotuve.js';
import { grynas } from './sudetis.js';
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
    const pl = paskirtis === 'prekyba' ? par.papede : null, zk = paskirtis === 'prekyba' ? 2.6 : ZIEDO_KOR, z = { x0: br.x0 - zk, y0: br.y0 - zk, x1: pl && !pl.toli ? pl.xs : br.x1 + zk, y1: br.y1 + zk };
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
    if (pl) {                                                    // papėdės laiptinės rytų juostoje: abipus praėjimo į parduotuvę
      juostos.pop(); const { xs, w, L, y0, y1 } = pl, zx = z.x1, xv = xs + w, du = pl.puses.includes(1), Y0 = y0 - L, Y1 = du ? y1 + L : z.y1, vid = (a, b, g = 1) => { const c = (a + b) / 2, d = Math.min(g, (b - a) / 2 - 0.2); return [r3(c - d), r3(c + d)]; };
      const parduotuve = (q, x, a, b, is = 'zR') => { const id = `R${++nr}`, [u, v] = vid(a, b, 1.5); if (dek(id, 'prekyba', `Parduotuvė ${nr}`, q)) durys.push({ a: [x, u], b: [x, v], h: 2.6, is, i: id }); };
      dek('ps', 'koridorius', 'Praėjimas', staciakampis(zx, y0, xv, du ? y1 : z.y1)); jung('zR', 'ps'); parduotuve(kirpk(xv, Y0, BIG, Y1), xv, y0, y1, 'ps');
      for (const p of pl.puses) { const id = `laiptineP${p > 0 ? 2 : 1}`, ye = p > 0 ? y1 : y0, q0 = p > 0 ? ye : Y0, q1 = p > 0 ? Y1 : ye; dek(id, 'laiptine', `Papėdės laiptinė ${p > 0 ? 2 : 1}`, staciakampis(xs, q0, xv, q1), { papede: true }); durys.push({ a: [r3(xs + 0.2), ye], b: [r3(xs + 1.4), ye], h: 2.1, is: 'ps', i: id }); B.laiptai.push(papedesLaiptai(pl, p, ye, id)); if (pl.toli) parduotuve(staciakampis(zx, q0, xs, q1), zx, q0, q1); }
      for (const [q0, q1] of [[z.y0, Y0], ...(du ? [[Y1, z.y1]] : [])]) parduotuve(kirpk(zx, q0, BIG, q1), zx, q0, q1);
    }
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
          const pv = 2.25, uq = j.u[0] ? [rq.x0, rq.x1] : [rq.y0, rq.y1], lp = !kamp ? e1 - e0 - 1.3 : i === 0 ? e1 - 1.3 - uq[0] : uq[1] - e0 - 1.3, pu = lp < 3.2 ? lp : 2.3, du0 = kamp && i === 0 ? e1 - 1.3 : e0;   // vonia prie koridoriaus, šalia – įėjimas
          const vk = kamp && i === 0 ? [e1 - 1.3 - pu, e1 - 1.3] : [e0 + 1.3, e0 + 1.3 + pu], c0 = T(vk[0], 0), c1 = T(vk[1], pv);
          const vb = [[Math.min(c0[0], c1[0]), Math.min(c0[1], c1[1])], [Math.max(c0[0], c1[0]), Math.min(c0[1], c1[1])], [Math.max(c0[0], c1[0]), Math.max(c0[1], c1[1])], [Math.min(c0[0], c1[0]), Math.max(c0[1], c1[1])]];
          const telpa = pu >= 1.5 && Math.abs(sankirta(vb, q) - plotas(vb)) < 0.02 && [vk[0] - 0.1, vk[1] + 0.1].every((u) => ikiKonturo(kont, ...T(u, pv + 0.1)) > 0.5 && ikiKonturo(kont, ...T(u, 0.1)) > 0.5);
          const liuks = plotas(q) > 48;
          if (telpa) {
            // kambarys – likutis: skaidomas į prieškambario ir gyvenamąją dalis viena zona su iškirpta vonia
            const kamb = iskirpk(q, vb, j, vk, pv, T); dek(id, 'viesbucio-kambarys', liuks ? 'Liukso numeris' : 'Dvivietis numeris', kamb, { bazinis: q, iskirpk: (g) => iskirpk(g, vb, j, [vk[0] - 0.075, vk[1] + 0.075], pv + 0.075, T, 0.075) }); dek(id + '-v', 'vonia', 'Numerio vonia', vb, { slapia: true });
            const du = kamp && i === 0 ? vk[1] : vk[0]; durys.push({ a: T(du, pv - 1.05), b: T(du, pv - 0.25), h: 2.1, is: id, i: id + '-v' });
            iranga.push({ modelis: 'unitazas', c: T((vk[0] + vk[1]) / 2, 0.42), dydis: [0.65, 0.38, 0.82], kampas: irangosKampas({ u: j.u, v: j.v }, 'g') }, { modelis: 'praustuvas', c: T(vk[0] + 0.45, 1.3), dydis: [0.46, 0.6, 0.86], kampas: irangosKampas({ u: j.u, v: j.v }, 'k') });
            numerioBaldai({ z: { k: kamb }, j, a, b, pv, T, iranga, durys: durys.slice(-1), kolonos: par.kolonos, liuks });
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
        let gilus = null; for (const sodas of kamp ? [0, 3.4, 4, 4.6, 5.4] : [0]) if ((gilus = gilusButas({ q, id, j, a, b, e0, e1, kamp: kamp && i === 0, T, kolonos: par.kolonos, sodas }))) break;
        if (gilus) { P.push(...gilus.P); durys.push(...gilus.durys); iranga.push(...gilus.iranga); butai.push({ id, n: gilus.n, plotas: r3(gilus.P.reduce((s, z) => s + plotas(z.k), 0)), pav: BUTU_PAV[gilus.n], puse: j.id, kamp, krastai: krastaiButo(j, kamp, i), stovai: [] }); continue; }
        dek(id, 'butas', `Laisvo plano butas (${Math.round(plotas(q))} m²)`, q, { butas: id }); butai.push({ id, n: Math.max(1, Math.round(plotas(q) / 26)), plotas: r3(plotas(q)), pav: 'Laisvo plano butas', puse: j.id, kamp, krastai: krastaiButo(j, kamp, i), stovai: [] }); void kv2;
        const c = (e0 + e1) / 2; durys.push({ a: T(c - 0.48, 0), b: T(c + 0.48, 0), h: 2.1, is: j.ziedas, i: id, iejimo: true });
      }
    }
    if (paskirtis === 'prekyba') {                               // parduotuvės ir kavinės: kasa prie įėjimo iš koridoriaus, lentynos eilėmis
      const L = P.filter((q) => q.paskirtis === 'prekyba'), D = durys.filter((d) => L.some((q) => q.id === d.i)).map((d) => ({ ...d, lauko: true }));
      const isore = (d) => { const q = L.find((x) => x.id === d.i), x = Math.abs(d.a[0] - d.b[0]) < 1e-3, m = [(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2], zn = viduje(q.k, m[0] + (x ? 0.3 : 0), m[1] + (x ? 0 : 0.3)) ? -1 : 1; return x ? [zn, 0] : [0, zn]; };
      iranga.push(...prekybosBaldai({ patalpos: L.map((q) => ({ id: q.id, k: grynas(q.k, 0.1) })), durys: D, kolonos: par.kolonos || [], isore, lentynu: 48, staliuku: 28 }));
    }
    if (paskirtis === 'butai') for (const q of P) if (q.paskirtis === 'butas') irenkPatalpa(q, 'butas', { durys, kolonos: par.kolonos, iranga });
    return { patalpos: P, durys, iranga, liftai: B.liftai, laiptai: B.laiptai, butai };
  }

  if (paskirtis === 'vestibiulis') {
    // gatvė – pietuose (y > 0): vestibiulis priekyje, prekės ir kavinė – šone bei gale
    dek('salS', 'vestibiulis', 'Vestibiulis ir registratūra', kirpk(-BIG, br.y1, BIG, BIG)); dek('salV', 'vestibiulis', 'Laukiamoji ir turniketai', kirpk(-BIG, br.y0, br.x0, br.y1));
    if (dek('salP', 'kavine', 'Kavinė ir parduotuvė', kirpk(-BIG, -BIG, BIG, br.y0))) jung('salV', 'salP');
    const [e0, e1] = par.evJuosta || [k.y0, k.y1], cx = (br.x0 + br.x1) / 2;
    dek('ev', 'koridorius', 'Evakuacijos koridorius į lauką', kirpk(br.x1, e0, BIG, e1)); galas(br.x1, 'koridorius', 'ev'); galas(br.x0, 'koridorius', 'salV'); if (br.eiles === 1) durys.push({ is: 'koridorius', i: 'salS', a: [cx - 1.2, k.y1], b: [cx + 1.2, k.y1], h: 2.6 });
    const pl = par.papede, xr = pl ? pl.xs + pl.w : br.x1;
    if (pl) for (const p of pl.puses) {                          // papėdės laiptinės baigiasi evakuacijos koridoriuje, vedančiame tiesiai į lauką
      const id = `laiptineP${p > 0 ? 2 : 1}`, ye = p > 0 ? e1 : e0, yg = p > 0 ? br.y1 : br.y0, J = (x0, x1, a, b) => kirpk(x0, Math.min(a, b), x1, Math.max(a, b)), g = p > 0 ? 'aps' : 'prek', ug = (br.x1 + pl.xs) / 2;
      dek(id, 'laiptine', `Papėdės laiptinė ${p > 0 ? 2 : 1}`, J(pl.xs, xr, ye, ye + p * pl.L), { papede: true }); durys.push({ a: [r3(pl.xs + 0.2), ye], b: [r3(pl.xs + 1.4), ye], h: 2.1, is: 'ev', i: id }); B.laiptai.push(papedesLaiptai(pl, p, ye, id));
      if (dek(`${g}2`, 'pagalbine', p > 0 ? 'Pašto ir siuntų patalpa' : pl.toli ? 'Dviračių saugykla' : 'Valymo ir ūkio patalpa', J(br.x1, pl.xs, ye, yg))) durys.push({ a: [r3(ug - 0.5), ye], b: [r3(ug + 0.5), ye], h: 2.1, is: 'ev', i: `${g}2` });
      if (dek(`${g}3`, 'pagalbine', p > 0 ? 'Archyvas' : 'Atliekų patalpa', J(pl.xs, xr, ye + p * pl.L, yg))) { const c = (ye + p * pl.L + yg) / 2; durys.push({ a: [xr, r3(c - 0.5)], b: [xr, r3(c + 0.5)], h: 2.1, is: g, i: `${g}3` }); }
    }
    if (dek('prek', 'prekiu-priemimas', 'Prekių ir atliekų patalpa', kirpk(xr, br.y0, BIG, e0))) { const rr = remai(P.at(-1).k); durys.push({ a: [rr.x0 + 1, e0], b: [rr.x0 + 2.4, e0], h: 2.3, is: 'ev', i: 'prek' }); }
    if (br.y1 - e1 > 1.5 && dek('aps', 'administracija', 'Apsaugos, pašto ir gaisro valdymo patalpa', kirpk(pl?.puses.includes(1) ? xr : br.x1, e1, BIG, br.y1))) { const rr = remai(P.at(-1).k); durys.push({ a: [rr.x0 + 1, e1], b: [rr.x0 + 2, e1], h: 2.1, is: 'ev', i: 'aps' }); }
    jung('salS', 'salV'); iSale((s) => (s ? 'salS' : 'salP'));
    const ke = (e0 + e1) / 2, xe = krastas(kont, ke, 1), ys = krastasY(kont, cx, 1); durys.push({ a: [xe, r3(ke - 0.9)], b: [xe, r3(ke + 0.9)], h: 2.3, is: 'ev', i: 'LAUKAS', lauko: true }, { a: [cx - 2, ys], b: [cx + 2, ys], h: 3, is: 'salS', i: 'LAUKAS', lauko: true, pagrindinis: true });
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
        dek(id, 'pasitarimu', pv[i % 4], sia ? kirpk(a, riba0, b, yy) : kirpk(a, yy, b, riba0)); durys.push({ a: [b - 1.3, yy], b: [b - 0.35, yy], h: 2.3, is: pid, i: id }); }
      for (const q of lk) { const c = remai(q.k), x = (c.x0 + c.x1) / 2, i = Math.min(m - 1, Math.floor(((x - br.x0) / W) * m)), a = br.x0 + (W * i) / m, b = br.x0 + (W * (i + 1)) / m, xx = riba(x, Math.max(a, c.x0) + 0.6, Math.min(b, c.x1) - 0.6); durys.push({ a: [xx - 0.5, riba0], b: [xx + 0.5, riba0], h: 2.1, is: `${pid}-p${i + 1}`, i: q.id }); q.padaryta = true; }
    }
  }
  for (const q of lauko) if (!q.padaryta) { const r = remai(q.k), sia = r.y1 >= br.y1 - 1e-6, y = sia ? r.y1 : r.y0, c = (r.x0 + r.x1) / 2; durys.push({ a: [c - 0.5, y], b: [c + 0.5, y], h: 2.1, is: sia ? 'salS' : 'salP', i: q.id }); }
  galas(br.x0, 'koridorius', 'salV'); galas(br.x1, 'koridorius', 'salR');
  if (paskirtis === 'apzvalga' || paskirtis === 'techninis') atviroAukstoBaldai({ P, durys, iranga, br, kolonos: par.kolonos, paskirtis });
  if (paskirtis === 'biurai') {                                  // darbo salės ir kabinetai – pagal bendrus vidaus receptus
    for (const q of P) { if (q.paskirtis === 'pasitarimu') irenkPatalpa(q, /Vadovo|Tylos/.test(q.pav) ? 'kabinetas' : 'posedziai', { durys, kolonos: par.kolonos, iranga }); if (!q.id.startsWith('sal') || q.paskirtis !== 'biuras') continue;
      irenkPatalpa(q, 'biuras', { P, durys, kolonos: par.kolonos, iranga, takas: 1.0 });
      const r = remai(q.k), nx = Math.max(1, Math.round(r.w / 4.8)), ny = Math.max(1, Math.round(r.g / 3.4));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const c = [r3(r.x0 + ((i + 0.5) * r.w) / nx), r3(r.y0 + ((j + 0.5) * r.g) / ny)], K = staciakampis(c[0] - 1.25, c[1] - 0.1, c[0] + 1.25, c[1] + 0.1); if (K.every((p) => viduje(q.k, ...p))) iranga.push({ modelis: 'sviestuvas-linija', rusis: 'sviestuvas', medz: 'aliuminis', c, dydis: [2.4, 0.12, 0.4], kampas: 0, nuoLubu: 0.4 }); }
    }
  }
  return { patalpos: P, durys, iranga, liftai: B.liftai, laiptai: B.laiptai, butai };
}
/** Papėdės laiptinės maršai: pradžios aikštelė – prie durų (ye); centras pagal aukšto laiptų ilgį. */
const papedesLaiptai = (pl, p, ye, id) => ({ nr: p > 0 ? 22 : 21, c: [r3(pl.xs + pl.w / 2), ye], poslinkis: p, kampas: p > 0 ? 0 : 180, zona: id, plotis: pl.plotis, papede: true });
/**
 * Papėdės prekybos aukštų evakuacinės laiptinės – atskiros nuo bokšto branduolio, su išėjimu į lauką. Vieta: branduolio rytuose, prie evakuacijos koridoriaus,
 * be kolonų. Grąžina { xs, w, L, plotis, puses } arba null, kai papėdėje parduotuvių nėra ar vietos neužtenka.
 */
export function papedesVieta(kont, br, aukstai, kolonos, plotis, laiptine) {
  const A = aukstai.filter((a) => a.podiumas); if (!A.some((a) => a.paskirtis === 'prekyba')) return null;
  const D = A.slice(0, -1).map((a) => laiptine(a.h, { plotis }).dydis), w = r3(Math.max(...D.map((d) => d[0])) + 0.25), L = r3(Math.max(...D.map((d) => d[1])) + 0.25), [y0, y1] = evakuacijosJuosta(br, kolonos), zx = r3(br.x1 + 2.6);
  const puses = [-1, 1].filter((p) => (p > 0 ? br.y1 - y1 : y0 - br.y0) >= L); if (!puses.length) return null;
  for (let xs = zx; [y0 - L, y1 + L].every((y) => krastas(kont, y, 1) - xs - w >= 4); xs = r3(xs + 0.2)) {
    if (xs - zx > 2.5 && xs - zx < 4.5) continue;                 // arčiau – platesnis koridorius, toliau – tarpe telpa parduotuvė
    if (puses.every((p) => { const v = p > 0 ? y1 : y0 - L; return kolonos.every(([x, y, d]) => x + d / 2 < xs - 0.1 || x - d / 2 > xs + w + 0.1 || y + d / 2 < v - 0.1 || y - d / 2 > v + L + 0.1); })) return { xs, w, L, plotis, puses, y0, y1, toli: xs - zx > 4 };
  }
  return null;
}
/** Evakuacijos koridoriaus į lauką juosta [y0, y1]: jei jame stovi kolona, platinama, kad šalia liktų 1,2 m praėjimas. */
export function evakuacijosJuosta(br, kolonos) {
  let { y0, y1 } = br.koridorius; const zn = br.eiles === 1 ? -1 : 1;
  for (const [x, y, d] of kolonos) if (x > br.x1 && y + d / 2 > y0 && y - d / 2 < y1 && Math.max(y - d / 2 - y0, y1 - y - d / 2) < 1.2) { if (zn > 0) y1 = r3(Math.max(y1, y + d / 2 + 1.25)); else y0 = r3(Math.min(y0, y - d / 2 - 1.25)); }
  return [y0, y1];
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

/** Viešbučio numerio baldai: lova prie bendros sienos, staliukas ir sofa prie lango – ten, kur telpa tarp kolonų ir lenkto fasado. */
function numerioBaldai({ z, j, a, b, pv, T, iranga, durys, kolonos, liuks }) {
  const F = dedykle({ iranga, durys, kolonos }), U = z.k.map((p) => p[0] * j.u[0] + p[1] * j.u[1]), V = z.k.map((p) => (p[0] - j.o[0]) * j.v[0] + (p[1] - j.o[1]) * j.v[1]), u0 = Math.max(a, Math.min(...U)), u1 = Math.min(b, Math.max(...U)), v1 = Math.max(...V), kp = (s) => irangosKampas({ u: j.u, v: j.v }, s);
  const eil = (x0, x1) => { const o = []; for (let x = x0; x <= x1; x += 0.3) o.push(x); return o; };
  const bandyk = (md, d, nuo, kt) => eil(nuo, v1 - 0.5).some((v) => [['d', u1 - 0.12 - d[0] / 2], ['k', u0 + 0.12 + d[0] / 2]].some(([s, u]) => F.dek(z, md, T(u, v), d, kp(s), kt)));
  if (!bandyk('lova', [2.02, 1.6, 0.5], pv + 1.05, { tarpas: 0.45 })) bandyk('lova', [2.02, 0.9, 0.5], pv + 0.7, { tarpas: 0.4 });
  // liukso numeryje – poilsio grupė ant kilimo laisviausioje vietoje; visur – stalas, televizorius, fotelis su toršeru ir augalas
  if (liuks) poilsioGrupe(F, z, iranga, [kp('g'), kp('k')]) || bandyk('sofa', [0.92, 2.2, 0.8], pv + 1.4, {});
  bandyk('valgomojo-stalas', [0.8, 1.3, 0.75], pv + 1, {}); bandyk('televizorius', [0.4, 1.6, 1.3], pv + 1, {});
  for (const [m, d] of [['fotelis', [0.8, 0.8, 0.8]], ['torseras', [0.4, 0.4, 1.6]], ['gele', [0.5, 0.5, 1.5]]]) eil(pv + 1, v1 - 0.4).reverse().some((v) => [['k', u0 + 0.15 + d[0] / 2], ['d', u1 - 0.15 - d[0] / 2]].some(([sn, u]) => F.dek(z, m, T(u, v), d, kp(sn))));
}

/** Sofų grupė ant kilimo laisviausioje patalpos vietoje (nuo vidurio į kraštus). */
function poilsioGrupe(F, z, iranga, kampai) {
  for (const [d, kil] of [[[3.4, 3.2, 0.8], [3, 2.8, 0.02]], [[2.6, 2.6, 0.8], [2.3, 2.3, 0.02]]]) for (const k of kampai) { let c0 = null; F.tinklelis(z, 0.7, 0.7, (c) => (F.dek(z, 'sofu-grupe', c, d, k, { tarpas: 0.35 }) ? ((c0 = c), true) : false), 1); if (c0) { iranga.push({ modelis: 'kilimas', c: c0.map(r3), dydis: kil, kampas: k }); return true; } }
  // mažesnėje patalpoje – du foteliai prie staliuko
  let c0 = null; F.tinklelis(z, 0.4, 0.4, (c) => (kampai.some((k) => F.telpa(z, c, [2.4, 1.2, 0.8], k) && F.dek(z, 'staliukas', c, [0.55, 0.9, 0.38], k) && ((c0 = [c, k]), true))), 1); if (!c0) return false;
  const [c, k] = c0, f = (k * Math.PI) / 180; for (const s of [-1, 1]) F.dek(z, 'fotelis', [c[0] + Math.cos(f) * s * 0.85, c[1] + Math.sin(f) * s * 0.85], [0.8, 0.8, 0.8], s < 0 ? k : (k + 180) % 360);
  return true;
}

/**
 * Gilus butas (nuo koridoriaus iki fasado > 11,5 m arba lenktas fasadas): prie fasado – miegamieji, viduryje – vonios ir drabužinė,
 * šalia per visą gylį – svetainė su virtuve, lenktame kampe – žiemos sodas (`sodas` – jo plotis). Kambariai – buto kontūro dalys, todėl tinka ir lenktam fasadui. Netinka – null.
 */
function gilusButas({ q, id, j, a, b, e0, e1, kamp, T, kolonos, sodas = 0 }) {
  const rq = remai(q), U = j.u[0] ? [rq.x0, rq.x1] : [rq.y0, rq.y1], g = j.g, ua = Math.max(a, U[0]), ub = Math.min(b, U[1]), w0 = ub - ua, w = w0 - sodas; if (w < 7.6 || g < 9.2) return null;
  // svetainė toje pusėje, kur butas remiasi į koridorių; miegamieji – kitoje
  const gale = kamp || e0 > ua + 0.5, M = (d) => (gale ? ub - d : ua + d), dalis = (d0, v0, d1, v1) => { const p = T(M(d0), v0), r = T(M(d1), v1), k = pjaukStac(q, Math.min(p[0], r[0]), Math.min(p[1], r[1]), Math.max(p[0], r[0]), Math.max(p[1], r[1])); return k.length > 2 ? k : null; };
  const nB = w >= 14.6 ? 3 : w >= 10.2 ? 2 : 1, wB = Math.min(4, (w - Math.max(4.3, w * 0.36)) / nB), wS = w - wB * nB, gylis = (d) => { const k = dalis(d - 0.1, 0, d, BIG); return k ? plotas(k) / 0.1 : 0; }, vM = Math.min(g - 5, gylis(w) - 3.4), vH = vM - 1.4, vV = vH - 2.5; if (wB < 2.8 || vV < 0.2) return null;
  const P = [], durys = [], iranga = [], dek = (n, paskirtis, pav, k, min, kt = {}) => { if (!k || plotas(k) < min) return false; P.push({ id: `${id}-${n}`, paskirtis, pav, k, butas: id, ...kt }); return true; }, B1 = `${id}-`;
  const D = (d0, v0, d1, v1, is, i, kt = {}) => durys.push({ a: T(M(d0), v0), b: T(M(d1), v1), h: 2.1, is: is === j.ziedas ? is : B1 + is, i: B1 + i, ...kt });
  if (!dek('sv', 'svetaine-virtuve', 'Svetainė su virtuve', dalis(0, 0, wS, BIG), 22) || !dek('hol', 'holas', 'Miegamųjų koridorius', dalis(wS, vH, w, vM), 3)) return null;
  for (let i = 0; i < nB; i++) if (!dek(`m${i + 1}`, 'miegamasis', i ? (nB > 2 ? `Vaikų kambarys ${i}` : 'Vaikų kambarys') : 'Tėvų miegamasis', dalis(wS + i * wB, vM, wS + (i + 1) * wB, BIG), 9)) return null;
  if (sodas && !dek('sod', 'svetaine', 'Žiemos sodas', dalis(w, 0, w0, BIG), 9)) return null; if (sodas) D(w, vH + 0.25, w, vH + 1.15, 'hol', 'sod');
  const wT = w - wS, v2 = wT >= 5.6; if (!dek('v1', 'vonia', 'Vonios kambarys', dalis(wS, vV, wS + (v2 ? wT / 2 : wT), vH), 4, { slapia: true }) || (v2 && !dek('v2', 'vonia', 'Antra vonia', dalis(wS + wT / 2, vV, w, vH), 4, { slapia: true }))) return null;
  if (vV > 1.4) { if (!dek('dr', 'drabuzine', 'Drabužinė ir sandėlis', dalis(wS, 0, w, vV), 2.5)) return null; D(wS, vV / 2 - 0.45, wS, vV / 2 + 0.45, 'sv', 'dr'); } else return null;
  D(wS, vH + 0.25, wS, vH + 1.15, 'sv', 'hol'); for (let i = 0; i < nB; i++) D(wS + i * wB + 0.35, vM, wS + i * wB + 1.25, vM, 'hol', `m${i + 1}`); D(wS + 0.35, vH, wS + 1.15, vH, 'hol', 'v1'); if (v2) D(wS + wT / 2 + 0.35, vH, wS + wT / 2 + 1.15, vH, 'hol', 'v2');
  // buto durys – svetainės ruože, kuris remiasi į bendrą koridorių
  const s0 = Math.max(e0, Math.min(M(0), M(wS))) + 0.3, s1 = Math.min(e1, Math.max(M(0), M(wS))) - 0.3; if (s1 - s0 < 1) return null; const ce = gale ? Math.max(s0 + 0.5, Math.min(s1 - 0.5, M(wS) + 1.1)) : Math.min(s1 - 0.5, Math.max(s0 + 0.5, M(wS) - 1.1));
  durys.push({ a: T(ce - 0.48, 0), b: T(ce + 0.48, 0), h: 2.1, is: j.ziedas, i: B1 + 'sv', iejimo: true });
  const F = dedykle({ iranga, durys, kolonos }), z = (n) => P.find((x) => x.id === B1 + n), kp = (s) => irangosKampas({ u: j.u, v: j.v }, s), A = gale ? 'd' : 'k', C = gale ? 'k' : 'd', bandyk = (n, md, V, d, k, kt) => V.some(([x, y]) => F.dek(z(n), md, T(M(x), y), d, k, kt));
  const eil = (x0, x1, z0) => { const o = []; for (let x = x0; x <= x1; x += z0) o.push(x); return o; };
  bandyk('sv', 'virtuves-spinteles', eil(2, 7, 0.4).map((y) => [0.42, y]), [0.62, 3.2, 0.9], kp(A)); bandyk('sv', 'saldytuvas', eil(0.6, 9, 0.2).map((y) => [0.45, y]), [0.64, 0.6, 1.95], kp(A));
  bandyk('sv', 'valgomojo-stalas', eil(4, g - 5, 0.4).flatMap((y) => [[wS / 2, y], [wS / 2 + 0.6, y]]), [0.8, 1.3, 0.75], kp('g'), { tarpas: 0.4 }); bandyk('sv', 'sofu-grupe', eil(2.6, 7, 0.4).flatMap((y) => [[wS / 2, g - y], [wS / 2 - 0.5, g - y], [wS / 2 + 0.5, g - y]]), [3.4, 3.2, 0.8], kp('g')); bandyk('sv', 'vazonas', [[0.8, g - 1.2], [wS - 0.8, g - 1.2], [0.8, g - 2.6]], [0.8, 0.8, 2.3], 0);
  for (let i = 0; i < nB; i++) { const x0 = wS + i * wB, pl = i ? 0.9 : 1.6; bandyk(`m${i + 1}`, 'lova', eil(1.4, 3.4, 0.2).flatMap((y) => [[x0 + wB - 1.12, vM + y]]), [2.02, pl, 0.5], kp(C)); }
  for (const [n, x0, x1] of [['v1', wS, wS + (v2 ? wT / 2 : wT)], ...(v2 ? [['v2', wS + wT / 2, w]] : [])]) { bandyk(n, 'vonia', [[(x0 + x1) / 2, vV + 0.5]], [0.72, 1.65, 0.56], kp('g')); bandyk(n, 'unitazas', eil(1.2, 2.2, 0.1).map((y) => [x1 - 0.45, vV + y]), [0.65, 0.38, 0.82], kp(C)); bandyk(n, 'praustuvas', eil(1.0, 2.2, 0.1).map((y) => [x0 + 0.36, vV + y]), [0.46, 0.6, 0.86], kp(A)); }
  if (sodas) { poilsioGrupe(F, z('sod'), iranga, [kp('g'), kp('k')]); F.tinklelis(z('sod'), 1.3, 1.5, (c) => F.dek(z('sod'), 'vazonas', c, [0.8, 0.8, 2.3], 0, { takas: 0.15 }), 5); }
  return { P, durys, iranga, n: nB + 1 };
}
