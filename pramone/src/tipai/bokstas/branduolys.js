// Dangoraižio branduolys: laiptinės, liftų grupės, gaisriniai liftai, tualetai, šachtos.
// Viduryje – bendras koridorius išilgai x; moduliai iš abiejų pusių (arba iš vienos, kai pastatas siauras).
import { laiptine } from '../../bendra/liftai-laiptai.js';
import { r3 } from './geom.js';

const VS = 0.25;                                                 // vidinė branduolio siena
/**
 * @returns {{x0,y0,x1,y1, koridorius, moduliai:[{rusis, x0,x1,y0,y1, siaure, patalpos:[…], grupe?}], eiles}}
 *  Matmenys – vidinių sienų ašys; išorinė siena storio t pridedama aplink.
 */
export function isdestykBranduoli({ grupes, laiptines, laiptuPlotis, h, zmonesAukste, eiles = 2, gaisriniu = 1, centras = [0, 0], gilinti = 0 }) {
  const lp = laiptine(h, { plotis: laiptuPlotis }), kor = 2.4, tamb = 1.9;
  const m = [];
  const liftuEile = grupes.reduce((s, g) => s + g.liftu, 0) <= 4 && grupes.length === 1;
  let eilG = lp.dydis[1] + VS + tamb;                            // laiptinė + tambūras
  for (const g of grupes) if (!liftuEile) eilG = Math.max(eilG, Math.ceil(g.liftu / 2) * (g.kabina.sachta[0] + 0.15) + 0.1);
  eilG = r3(eilG + VS + gilinti);                                // gilinti – papildomas eilės gylis standumui (labai aukštiems bokštams)
  for (let i = 0; i < laiptines; i++) m.push({ rusis: 'laiptine', w: lp.dydis[0] + VS, nr: i + 1 });
  if (liftuEile) { const g = grupes[0]; m.push({ rusis: 'liftai-eile', w: g.liftu * (g.kabina.sachta[0] + 0.15) + VS, grupe: g }); }
  else for (const g of grupes) m.push({ rusis: 'liftai', w: 2 * g.kabina.sachta[1] + (g.liftu > 5 ? 3.2 : 2.8) + 2 * 0.2 + VS, grupe: g });
  m.push({ rusis: 'gaisrinis', w: Math.max(2.9, gaisriniu * 2.2 + 0.4) + VS, liftu: gaisriniu });
  const wc = Math.max(2, Math.ceil(zmonesAukste / 2 / 22));      // sanitarinių prietaisų skaičius lyčiai – prielaida
  m.push({ rusis: 'wc', w: r3(Math.min(8.4, Math.max(5.2, 2.6 + wc * 0.95))) + VS, prietaisu: wc });
  m.push({ rusis: 'sachtos', w: r3(2.4 + Math.min(2.6, zmonesAukste / 90)) + VS });

  // Pirmoji laiptinė – vienos eilės pradžioje, antroji – kitos gale: išėjimai kuo toliau vienas nuo kito.
  const L = m.filter((q) => q.rusis === 'laiptine'), kiti = m.filter((q) => q.rusis !== 'laiptine').sort((a, b) => b.w - a.w);
  const A = [L[0]], B = []; const ilg = (r) => r.reduce((s, q) => s + q.w, 0);
  if (eiles === 1) { A.push(...kiti, ...L.slice(1)); }
  else {
    const gale = L.slice(1); let a = L[0].w + (gale[1]?.w || 0), b = gale[0]?.w || 0;
    for (const q of kiti) { if (a <= b) { A.push(q); a += q.w; } else { B.push(q); b += q.w; } }
    if (gale[1]) A.push(gale[1]); if (gale[0]) B.push(gale[0]);
    if (gale[2]) (a <= b ? A : B).unshift(gale[2]);
  }
  const W = r3(Math.max(ilg(A), ilg(B)));
  for (const r of eiles === 1 ? [A] : [A, B]) {                   // trumpesnę eilę užpildo sandėlis arba platesnės šachtos
    const tr = W - ilg(r); if (tr < 0.02) continue;
    const s = r.find((q) => q.rusis === 'sachtos') || r.find((q) => q.rusis === 'wc');
    if (tr < 1.9 && s) s.w += tr; else if (tr < 1.9) (r.find((q) => q.rusis === 'gaisrinis') || r[0]).w += tr;
    else r.splice(1, 0, { rusis: 'sandelis', w: tr });
  }
  const G = r3(eiles === 1 ? eilG + kor : 2 * eilG + kor);
  const x0 = r3(centras[0] - W / 2), y0 = r3(centras[1] - G / 2);
  const korid = eiles === 1 ? { x0, x1: x0 + W, y0: y0 + eilG, y1: y0 + G } : { x0, x1: x0 + W, y0: y0 + eilG, y1: y0 + eilG + kor };
  const mod = [];
  const dek = (r, siaure) => { let x = x0; for (const q of r) { const ya = siaure ? korid.y1 : korid.y0 - eilG; mod.push({ ...q, x0: r3(x), x1: r3(x + q.w), y0: r3(ya), y1: r3(ya + eilG), siaure }); x += q.w; } };
  if (eiles === 1) dek(A, false); else { dek(A, true); dek(B, false); }
  return { x0, y0, x1: r3(x0 + W), y1: r3(y0 + G), w: W, g: G, koridorius: korid, moduliai: mod, eilG, laiptine: lp, eiles, tamburas: tamb };
}

/**
 * Modulių patalpos konkrečiam aukštui. būsena: { stoja:Set(grupių id), sachta:Set(id – šachta dar yra), paskirtis }.
 * Kontūrai – ašiniai; q(u,v) – vietinės koordinatės: u nuo modulio pradžios, v nuo koridoriaus.
 */
export function branduolioPatalpos(br, bus) {
  const o = [], liftai = [], laiptai = [], durys = [];
  for (const m of br.moduliai) {
    const w = m.x1 - m.x0, d = br.eilG;
    const S = (u0, v0, u1, v1) => { const y = (v) => (m.siaure ? m.y0 + v : m.y1 - v), a = y(v0), b = y(v1); return [[m.x0 + u0, Math.min(a, b)], [m.x0 + u1, Math.min(a, b)], [m.x0 + u1, Math.max(a, b)], [m.x0 + u0, Math.max(a, b)]]; };
    const T = (u, v) => [m.x0 + u, m.siaure ? m.y0 + v : m.y1 - v];
    const dur = (u, v, pl, h, is, i, kr = 'v') => durys.push({ a: kr === 'v' ? T(u - pl / 2, v) : T(u, v - pl / 2), b: kr === 'v' ? T(u + pl / 2, v) : T(u, v + pl / 2), h, is, i });
    const id = (s) => `${m.rusis}${m.nr || m.grupe?.id || ''}${s}`;
    if (m.rusis === 'laiptine') {
      o.push({ id: id('-t'), paskirtis: 'tamburas', pav: `Priešdūminis tambūras ${m.nr}`, k: S(0, 0, w, br.tamburas) });
      o.push({ id: id(''), paskirtis: 'laiptine', pav: `Laiptinė ${m.nr}`, k: S(0, br.tamburas, w, d) });
      dur(w / 2, 0, 1.2, 2.1, 'koridorius', id('-t')); dur(w / 2, br.tamburas, 1.2, 2.1, id('-t'), id(''));
      laiptai.push({ nr: m.nr, c: T(w / 2, (br.tamburas + d) / 2), kampas: m.siaure ? 0 : 180, zona: id('') });
    } else if (m.rusis === 'liftai' || m.rusis === 'liftai-eile') {
      const g = m.grupe, stoja = bus.stoja.has(g.id), yra = bus.sachta.has(g.id), [sw, sd] = g.kabina.sachta;
      if (!yra) { o.push({ id: id(''), paskirtis: 'pagalbine', pav: 'Pagalbinė patalpa (žemosios zonos liftai čia baigiasi)', k: S(0, 0, w, d) }); dur(w / 2, 0, 1, 2.1, 'koridorius', id('')); continue; }
      if (m.rusis === 'liftai-eile') {
        o.push({ id: id('-s'), paskirtis: 'liftu-sachta', pav: `Liftai ${g.id}`, k: S(0, 0, w, sd + 0.2), be: true });
        o.push({ id: id('-p'), paskirtis: 'pagalbine', pav: 'Sandėlis ir valytojos patalpa', k: S(0, sd + 0.2, w, d), isLauko: true });
        for (let i = 0; i < g.liftu; i++) liftai.push({ g, c: T(0.15 + (i + 0.5) * (w - 0.3) / g.liftu, 0.1 + sd / 2), kampas: m.siaure ? 0 : 180, stoja });
        continue;
      }
      const pus = Math.ceil(g.liftu / 2), c0 = sd + 0.2, c1 = w - sd - 0.2, zin = pus * (sw + 0.15) + 0.1;
      o.push({ id: id('-s1'), paskirtis: 'liftu-sachta', pav: `Liftai ${g.id}`, k: S(0, 0, c0, zin), be: true }, { id: id('-s2'), paskirtis: 'liftu-sachta', pav: `Liftai ${g.id}`, k: S(c1, 0, w, zin), be: true });
      o.push({ id: id('-h'), paskirtis: stoja ? 'liftu-holas' : 'pagalbine', pav: stoja ? `Liftų holas ${g.id} (${g.nuo}–${g.iki} a.)` : 'Archyvas ir serverinė (liftai pravažiuoja)', k: S(c0, 0, c1, d) });
      if (d - zin > 0.9) for (const [u0, u1, s] of [[0, c0, 'a'], [c1, w, 'b']]) o.push({ id: id('-i' + s), paskirtis: 'sachta', pav: 'Inžinerinė šachta', k: S(u0, zin, u1, d), be: true });
      if (stoja) dur((c0 + c1) / 2, 0, c1 - c0 - 0.5, 2.7, 'koridorius', id('-h')); else dur((c0 + c1) / 2, 0, 1, 2.1, 'koridorius', id('-h'));
      for (let i = 0; i < g.liftu; i++) { const kair = i < pus, j = kair ? i : i - pus; liftai.push({ g, c: T(kair ? c0 - 0.1 - sd / 2 : c1 + 0.1 + sd / 2, 0.1 + (j + 0.5) * (sw + 0.15)), kampas: kair ? (m.siaure ? 90 : 90) : 270, stoja }); }
    } else if (m.rusis === 'gaisrinis') {
      const sd = 2.7; o.push({ id: id('-h'), paskirtis: 'liftu-holas', pav: 'Gaisrinių liftų holas', k: S(0, 0, w, d - sd - 0.2) }, { id: id('-s'), paskirtis: 'liftu-sachta', pav: 'Gaisrinis ir krovininis liftas', k: S(0, d - sd - 0.2, w, d), be: true });
      dur(w / 2, 0, 1.2, 2.1, 'koridorius', id('-h'));
      for (let i = 0; i < m.liftu; i++) liftai.push({ gaisrinis: true, c: T(((i + 0.5) * w) / m.liftu, d - 0.1 - sd / 2), kampas: m.siaure ? 0 : 180, stoja: true, dydis: [Math.min(2.2, w / m.liftu - 0.2), 2.6] });
    } else if (m.rusis === 'wc' && ['biurai', 'vestibiulis', 'apzvalga', 'prekyba'].includes(bus.paskirtis)) {
      const a = w * 0.37, b = w * 0.74, pr = 1.5;
      o.push({ id: id('-m'), paskirtis: 'wc', pav: 'Tualetai: moterys', k: S(0, pr, a, d), slapia: true, prietaisu: m.prietaisu }, { id: id('-v'), paskirtis: 'wc', pav: 'Tualetai: vyrai', k: S(a, pr, b, d), slapia: true, prietaisu: m.prietaisu },
        { id: id('-n'), paskirtis: 'wc-zn', pav: 'Tualetas žmonėms su negalia', k: S(b, pr, w, pr + 2.35), slapia: true }, { id: id('-k'), paskirtis: 'pagalbine', pav: 'Valytojos patalpa', k: S(b, pr + 2.35, w, d) });
      o.push({ id: id('-p'), paskirtis: 'koridorius', pav: 'Tualetų prieškambaris', k: S(0, 0, w, pr) });
      dur(w / 2, 0, 1.1, 2.1, 'koridorius', id('-p')); dur(a / 2, pr, 0.9, 2.1, id('-p'), id('-m')); dur((a + b) / 2, pr, 0.9, 2.1, id('-p'), id('-v')); dur((b + w) / 2, pr, 0.95, 2.1, id('-p'), id('-n'));
      durys.push({ a: T((b + w) / 2 - 0.4, pr + 2.35), b: T((b + w) / 2 + 0.4, pr + 2.35), h: 2.1, is: id('-n'), i: id('-k') });
    } else if (m.rusis === 'sachtos') {
      const a = d * 0.42; o.push({ id: id('-e'), paskirtis: 'technine', pav: 'Elektros ir ryšių skydinė', k: S(0, 0, w, a) }, { id: id('-v'), paskirtis: 'sachta', pav: 'Vėdinimo, vandens ir dūmų šalinimo šachtos', k: S(0, a, w, d), be: true });
      dur(w / 2, 0, 1, 2.1, 'koridorius', id('-e'));
    } else { const t = bus.paskirtis === 'viesbutis' ? 'Kambarinių ir skalbinių patalpa' : bus.paskirtis === 'butai' ? 'Gyventojų sandėliukai' : m.rusis === 'wc' ? 'Techninė patalpa' : 'Sandėlis'; o.push({ id: id(''), paskirtis: 'pagalbine', pav: t, k: S(0, 0, w, d) }); dur(w / 2, 0, 1, 2.1, 'koridorius', id('')); }
  }
  const k = br.koridorius; o.push({ id: 'koridorius', paskirtis: 'koridorius', pav: 'Branduolio koridorius', k: [[k.x0, k.y0], [k.x1, k.y0], [k.x1, k.y1], [k.x0, k.y1]] });
  return { patalpos: o, liftai, laiptai, durys };
}
