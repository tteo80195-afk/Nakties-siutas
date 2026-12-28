// Pirties planas: iš parametrų – patalpos, jungtys (durys) ir tūriai. Projektuojama su gatve ties y=0, gale apverčiama: priekis – +y.
// Lankytojo kelias: vestibiulis → sausas koridorius → persirengimo → dušai → šlapia galerija → salė → pirtys, poilsis, terasa.
import { eile, gylis, isdestyk, lapas, minD, minW, stulpelis } from './pjaustymas.js';
import { N } from './normos.js';
import { teigiama, viduje } from '../../vidus/geom.js';

export const PIRTYS = { sauna: ['sausos', 'Sausa sauna'], garine: ['garines', 'Garinė'], rusiska: ['rusiskos', 'Rusiška pirtis'], hamamas: ['hamamai', 'Hamamas'], infra: ['infra', 'Infraraudonųjų kabina'] };
export const H = 3.6, H_RUSIO = 3.4;
const DAL = { sauna: 1.3, garine: 1.1, rusiska: 1.2, hamamas: 1.5, infra: 0.5 }, MINP = { sauna: 7, garine: 7, rusiska: 10, hamamas: 16, infra: 4.5 };

export function programa(p, kf = {}) {
  const n = p.lankytojai, k = (id, a) => a * (kf[id] || 1), pr = { p, k };
  pr.grupes = p.persirengimas === 'bendras' ? [['b', 'Persirengimo', n]] : [['m', 'Moterų', Math.ceil(n * (p.seimos ? 0.42 : 0.5))], ['v', 'Vyrų', Math.ceil(n * (p.seimos ? 0.42 : 0.5))], ...(p.seimos ? [['s', 'Šeimos', Math.max(4, Math.ceil(n * 0.16))]] : [])];
  pr.pirtys = [];
  for (const [r, [par, pav]] of Object.entries(PIRTYS)) for (let i = 0; i < (p[par] || 0); i++) pr.pirtys.push({ r, id: `${r}${i + 1}`, pav: p[par] > 1 ? `${pav} ${i + 1}` : pav });
  const S = pr.pirtys.reduce((s, q) => s + DAL[q.r], 0) || 1;
  for (const q of pr.pirtys) q.plotas = Math.min(q.r === 'infra' ? 12 : 48, Math.max(MINP[q.r], ((n * 0.4) / S) * DAL[q.r] * 1.7));
  return pr;
}
const pirtLapas = (q) => { const m = q.r === 'hamamas' ? 4 : q.r === 'infra' ? 2 : 2.6, a = Math.max(m, Math.sqrt(q.plotas / 1.8)); return lapas(q.id, q.plotas, a, a, { sv: 0.6 }); };
const suSv = (m, sv) => Object.assign(m, { sv });
// Pirčių proporcijos: kiek ilgiausia pirtis viršija 1 : 1,9 (ilgi koridoriai pirtims netinka)
const ilgumas = (m, pirtys) => pirtys.reduce((s, q) => { const r = m.get(q.id), w = r[2] - r[0], d = r[3] - r[1]; return Math.max(s, Math.max(w, d) / Math.min(w, d) - 1.9); }, 0);

// Baseinai salėje: eilės iš priekio į galą. Grąžina mažiausią salę ir baseinus su padėtimi nuo salės centro.
export function baseinai(p) {
  const e1 = [], e2 = [], n = p.lankytojai;
  if (p.plaukimo !== 'nera') { const L = p.plaukimo === '25' ? 25 : 12.5; e1.push({ id: 'plaukimo', pav: `Plaukimo baseinas ${String(L).replace('.', ',')} m`, w: L, d: p.takeliai * N('takelis') + 0.5, gyliai: L === 25 ? [1.35, 1.8] : [1.2, 1.5], t: 27, takeliai: p.takeliai }); }
  const m = Math.min(1, n / 160);
  if (p.siltas) (e1.length ? e2 : e1).push({ id: 'siltas', pav: 'Šiltas baseinas', w: apv5(4 + 5 * m), d: apv5(3 + 2 * m), gyliai: [0.9, 1.2], t: 37, masazas: true });
  if (p.vaiku) e2.push({ id: 'vaiku', pav: 'Vaikų baseinas', w: 4, d: 3, gyliai: [0.2, 0.4], t: 32 });
  if (p.saltas) (e1.length && !e2.length && p.plaukimo === 'nera' && p.kompozicija !== 'kupolai' ? e1 : e2.length ? e2 : e1.length ? e2 : e1).unshift({ id: 'saltas', pav: 'Šaltas baseinas', w: apv5(1.8 + 1.2 * m), d: apv5(1.8 + 0.8 * m), gyliai: [1.2, 1.2], t: 12 });
  const T = 2.2, pl = (e) => e.reduce((s, b) => s + b.w, 0) + T * Math.max(0, e.length - 1), gl = (e) => (e.length ? Math.max(...e.map((b) => b.d)) : 0);
  const E = [e1, e2].filter((e) => e.length), sumD = E.reduce((s, e) => s + gl(e), 0) + T * Math.max(0, E.length - 1);
  let y = -sumD / 2; const visi = [];
  for (const e of E) { let x = -pl(e) / 2; const g = gl(e); for (const b of e) { visi.push({ ...b, x: x + b.w / 2, y: y + g / 2 }); x += b.w + T; } y += g + T; }
  return { visi, w: Math.max(n > 30 ? 5 : 3, ...E.map(pl)) + 2 * T + 0.6, d: Math.max(3.4, sumD) + 2 * T + (n > 30 ? 1.6 : 0.4), vanduo: visi.reduce((s, b) => s + b.w * b.d, 0) };
}
const apv5 = (v) => Math.round(v * 2) / 2;

// Priekinis blokas: vestibiulis, WC, personalas, kavinė; koridorius; persirengimo su dušais
function priekis(pr) {
  const { p, k } = pr, n = p.lankytojai, core = p.antras || p.rusys, didelis = n > 60;
  const A = eile(core && lapas('laiptine1', 0, 0, 6.2, { fw: 4.4 }), stulpelis(lapas('wczn', 5.4, 2, 2.7, { sv: 0 }), lapas('wc', k('wc', Math.max(4.5, 3 + n / 16)), 2, 2.4, { sv: 0.2 })),
    lapas('vestibiulis', k('vestibiulis', Math.max(16, n * 0.5)), 4.2, 5, { sv: 3 }), stulpelis(lapas('biuras', Math.max(8, 6 + n * 0.05), 2.8, 2.7, { sv: 0.4 }), lapas('sandelis', Math.max(5, n * 0.05), 2.4, 2, { sv: 0.2 })),
    p.kavine && lapas('kavine', Math.max(24, n * 0.35), 5, 4.5, { sv: 1.5 }), p.antras && lapas('laiptine2', 0, 0, 6.2, { fw: 4.4 }));
  const B = eile(pr.grupes.map(([g, , v]) => {
    const d = dusuSk(v), w = wcSk(v);
    return stulpelis(lapas(`pers-${g}`, k(`pers-${g}`, v * 0.95 + 9), 3.4, 3.4), eile(lapas(`dus-${g}`, k(`dus-${g}`, d * 2.1 + 3.5), 2.5, 2.5, { sv: 1 }), lapas(`wcs-${g}`, k(`wcs-${g}`, w > 1 ? w * 4.4 + 2 : 3), 1.6, 1.9, { sv: 0.1 })));
  }));
  return { A, B, koridorius: didelis ? 2.4 : 1.8 };
}
export const dusuSk = (v) => Math.max(1, Math.ceil(v / N('zmoniuDusui')));
export const wcSk = (v) => Math.max(1, Math.ceil(v / N('zmoniuWc')));

const PAV = { wczn: ['wc', 'WC neįgaliesiems'], wc: ['wc', 'WC lankytojams'], vestibiulis: ['vestibiulis', 'Vestibiulis ir registratūra'], biuras: ['biuras', 'Personalas'], sandelis: ['sandelis', 'Sandėlis ir skalbiniai'], sandelis9: ['sandelis', 'Inventorius'], kavine: ['kavine', 'Kavinė'], koridorius: ['koridorius', 'Sausas koridorius'], galerija: ['galerija', 'Šlapia galerija'], galerijaV: ['galerija', 'Galerija prie pirčių'], galerijaR: ['galerija', 'Galerija prie poilsio'], sale: ['sale', 'Baseinų salė'], poilsis: ['poilsis', 'Poilsio kambarys'], baras: ['baras', 'Baras'], technine: ['technine', 'Techninė patalpa'], kiemas: ['terasa', 'Vidinis kiemas'], takas: ['terasa', 'Lauko galerija'], jungtis: ['galerija', 'Jungtis į rotondą'] };
function aprasas(id, pr) {
  if (PAV[id]) return PAV[id];
  if (id.startsWith('laiptine')) return ['laiptine', `Laiptinė ${id.slice(8)}`];
  const q = pr.pirtys.find((s) => s.id === id); if (q) return [q.r, q.pav];
  const [a, g] = id.split('-'), gr = pr.grupes.find((s) => s[0] === g), kieno = g === 'b' ? '' : gr[1];
  if (a === 'pers') return ['persirengimo', g === 'b' ? 'Persirengimo kambarys' : `${kieno} persirengimo`];
  if (a === 'dus') return ['dusai', g === 'b' ? 'Dušai' : `${kieno} dušai`];
  return ['wc-slapias', g === 'b' ? 'WC prie dušų' : `${kieno} WC`];
}

export function planuok(p, kf) {
  const pr = programa(p, kf), bs = baseinai(p), R = new Map(), turiai = [], J = [], n = p.lankytojai;
  pr.bas = bs; const komp = p.kompozicija;
  const poilsioP = Math.max(12, n * (komp === 'sale' ? 0.45 : 0.6)), techP = 8 + bs.vanduo * 0.12 + n * 0.08;
  const imk = (map) => { for (const [id, r] of map) R.set(id, { id, aukstas: 0, st: r, poly: [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]] }); };
  const turis = (id, st, h, kt = {}) => turiai.push({ id, st, h, ...kt });
  const hS = Math.max(H, p.salesH), sal = (mw = bs.w, md = bs.d) => lapas('sale', n * 0.9 + bs.vanduo + 20, mw, md, { sv: 4 });
  const poil = p.poilsis && lapas('poilsis', poilsioP, 3.6, 3.6, { sv: 1.2 }), bar = p.baras && lapas('baras', Math.max(16, n * 0.14), 3.8, 4.4, { sv: 0.6 }), tech = !p.rusys && lapas('technine', techP, 3, 3, { sv: 0.3 });
  const pirtL = pr.pirtys.map(pirtLapas);
  let W, Dp;

  if (komp === 'juosta') {
    const g = pr.grupes, kai = stulpelis(lapas('wczn', 5.4, 2, 2.7, { sv: 0 }), lapas('technine', techP, 2, 2.4), lapas('biuras', 8, 2.4, 2.6));
    // Kiekviena grupė – ištisinė eilutė „persirengimo → dušai ir WC“, todėl kaimynystė garantuota; visos pirtys ir poilsis liečia salę
    const medis = eile(kai, lapas('vestibiulis', Math.max(14, n * 0.5), 2.8, 5, { sv: 1 }), stulpelis(g.map(([q, , v]) => eile(lapas(`pers-${q}`, pr.k(`pers-${q}`, v * 0.95 + 8), 3, 3),
      stulpelis(lapas(`dus-${q}`, pr.k(`dus-${q}`, dusuSk(v) * 2.1 + 3), 2.5, 2.2), lapas(`wcs-${q}`, pr.k(`wcs-${q}`, 3.2), 1.6, 1.4, { sv: 0.1 }))))), sal(), stulpelis(pirtL, poil));
    const md = Math.max(minD(medis), 7.2); let D = md; for (let i = 0; i < 40; i++) { const w = plW(medis, D); if (w <= D * 3.4) break; D += 0.3; }
    W = plW(medis, D); Dp = D; const m = isdestyk(medis, 0, 0, W, D); imk(m);
    turis('namas', [0, 0, W, D], 3.0, { pagrindinis: true });
    J.push(['vestibiulis', 'lauke', 'iejimas'], ['vestibiulis', 'wczn'], ['vestibiulis', 'biuras'], ['technine', 'lauke', 'tarnyb'], ['sale', 'lauke', 'terasa']);
    for (const [q] of g) J.push(['vestibiulis', `pers-${q}`], [`pers-${q}`, `dus-${q}`], [`dus-${q}`, `wcs-${q}`], [`dus-${q}`, 'sale', 'stikl']);
    for (const q of pr.pirtys) J.push([q.id, 'sale', 'sauna']); if (poil) J.push(['poilsis', 'sale', 'stikl'], ['poilsis', 'lauke', 'terasa']);
    pr.salesSt = m.get('sale');
  } else {
    const F = priekis(pr), gal = lapas('galerija', 0, 6, 0, { fd: Math.max(2.4, Math.min(3.2, 2 + n * 0.006)) });
    const Fw = Math.max(minW(F.A), minW(F.B)); let galas = null;
    if (komp === 'sale' || komp === 'kupolai' || komp === 'elka') {
      const N1 = pirtL.length, h0 = komp === 'kupolai' ? Math.ceil(N1 / 2) : N1 > 4 ? Math.ceil(N1 * 0.6) : N1, k = Math.max(bs.d, bs.w), V = [], tk = komp === 'elka' ? 1.7 : komp === 'kupolai' ? 0.95 : 1.15;
      const med = (h) => {
        const kaire = pirtL.slice(0, h); let desine = [...pirtL.slice(h), poil, komp !== 'kupolai' && bar, tech].filter(Boolean); if (komp === 'elka' && !desine.length) desine = [lapas('sandelis9', 8, 3, 3)];
        return eile(kaire.length && suSv(stulpelis(kaire), 0.2), komp === 'kupolai' ? lapas('sale', n * 0.9 + bs.vanduo + 24, Math.max(k, 7.5), Math.max(k, 7.5), { sv: 3 }) : sal(), desine.length && suSv(stulpelis(desine), 0.3), komp === 'elka' && lapas('kiemas', n * 0.3 + 70, 8.5, 7, { sv: 2.5 }));
      };
      let ger = null;
      for (const h of new Set([h0, N1, komp === 'kupolai' ? h0 : Math.ceil(N1 / 2)])) {
        const G = med(h), w0 = Math.max(Fw, minW(G));
        for (let w = w0; w < w0 * 2.2; w += Math.max(0.8, w0 * 0.07)) { const dg = gylis(G, w); if (dg > 1000) continue; const D = gylis(F.A, w) + F.koridorius + gylis(F.B, w) + gal.fd + dg; V.push({ G, w, D, S: w * D, il: ilgumas(isdestyk(G, 0, 0, w, dg), pr.pirtys) }); }
      }
      const Sm = Math.min(...V.map((v) => v.S)); for (const v of V) { const b = 0.5 * Math.abs(Math.log(v.w / v.D / tk)) + 2.5 * (v.S / Sm - 1) + 0.6 * v.il; if (!ger || b < ger.b) ger = { b, w: v.w, G: v.G }; }
      galas = ger.G;
      W = Math.ceil(ger.w * 5) / 5;
    } else if (komp === 'kiemas') {
      const kiemas = lapas('kiemas', n * 0.9 + 60, 11, 11, { sv: 3 }), gv = (id) => lapas(id, 0, 0, 6, { fw: 2.8 });
      galas = { kiemas: eile(suSv(stulpelis(pirtL), 0.1), gv('galerijaV'), kiemas, gv('galerijaR'), suSv(stulpelis([poil, bar, tech, !poil && !bar && !tech && lapas('sandelis9', 8, 3, 3)]), 0.2)), sale: sal() };
      W = Math.max(Fw, minW(galas.kiemas), bs.w); W = Math.max(W, Math.min(60, Math.sqrt(n * 7 + 300))); W = Math.ceil(W * 5) / 5;
    } else W = Math.max(Fw, Math.min(40, Math.sqrt(n * 6 + 120)));
    const dA = Math.ceil(gylis(F.A, W) * 10) / 10, dB = Math.ceil(gylis(F.B, W) * 10) / 10, y1 = dA + F.koridorius, y2 = y1 + dB, y3 = y2 + gal.fd;
    imk(isdestyk(F.A, 0, 0, W, dA)); imk(new Map([['koridorius', [0, dA, W, y1]]])); imk(isdestyk(F.B, 0, y1, W, y2)); imk(new Map([['galerija', [0, y2, W, y3]]]));
    pr.priekisSt = [0, 0, W, y2]; pr.dA = dA; pr.kor = F.koridorius;
    turis('priekis', [0, 0, W, y2], H, { pagrindinis: true, aukstu: p.antras ? 2 : 1 });
    J.push(['vestibiulis', 'lauke', 'iejimas'], ['vestibiulis', 'koridorius', 'anga'], ['vestibiulis', 'wczn'], ['vestibiulis', 'wc'], ['vestibiulis', 'biuras'], ['sandelis', 'koridorius'], ['koridorius', 'lauke', 'avarinis']);
    if (p.kavine) J.push(['kavine', 'koridorius', 'stikl'], ['kavine', 'lauke', 'terasa']);
    for (const c of ['laiptine1', 'laiptine2']) if (R.has(c)) J.push([c, 'koridorius', 'gaisr'], [c, 'lauke', 'avarinis']);
    for (const [q] of pr.grupes) J.push(['koridorius', `pers-${q}`], [`pers-${q}`, `dus-${q}`], [`dus-${q}`, `wcs-${q}`], [`dus-${q}`, 'galerija', 'stikl']);
    Dp = y3;
    if (komp === 'sale' || komp === 'kupolai' || komp === 'elka') {
      const W2 = W, dG = Math.ceil(gylis(galas, W2) * 10) / 10, m = isdestyk(galas, 0, y3, W2, y3 + dG); imk(m); Dp = y3 + dG; const s = m.get('sale');
      turis('galerija', [0, y2, W, y3], H);
      if (s[0] > 0) turis('kaire', [0, y3, s[0], Dp], H, { kupolai: komp === 'kupolai' }); turis('sale', s, hS, { sale: true, kupolas: komp === 'kupolai' }); const kx = m.get('kiemas'); if (kx) { R.get('kiemas').lauke = true; J.push(['galerija', 'kiemas', 'terasa']); if (m.has('poilsis')) J.push(['poilsis', 'kiemas', 'terasa']); }
      if (s[2] < W) turis('desine', [s[2], y3, kx ? kx[0] : W, Dp], H, { kupolai: komp === 'kupolai' });
      J.push(['galerija', 'sale', 'anga'], ['sale', 'lauke', 'terasa'], ['sale', 'lauke', 'terasa']); for (const q of pr.pirtys) J.push([q.id, 'sale', 'sauna']);
      if (m.has('poilsis')) J.push(['poilsis', 'sale', 'stikl'], ...(kx ? [] : [['poilsis', 'lauke', 'terasa']])); if (m.has('baras')) J.push(['baras', 'sale', 'anga']); if (m.has('technine')) J.push(['technine', 'lauke', 'tarnyb']); if (m.has('sandelis9')) J.push(['sandelis9', 'sale']);
      J.push(['galerija', 'lauke', 'avarinis']);
    } else if (komp === 'kiemas') {
      const dK = Math.ceil(gylis(galas.kiemas, W) * 10) / 10, dS = Math.ceil(Math.max(gylis(galas.sale, W), bs.d) * 10) / 10, m = isdestyk(galas.kiemas, 0, y3, W, y3 + dK); imk(m); Dp = y3 + dK + dS; imk(new Map([['sale', [0, y3 + dK, W, Dp]]]));
      const k = m.get('kiemas'), a = R.get('kiemas'); a.lauke = a.uzdaras = true;
      turis('galerija', [0, y2, W, y3], H); turis('kaire', [0, y3, k[0], y3 + dK], H); turis('desine', [k[2], y3, W, y3 + dK], H); turis('sale', [0, y3 + dK, W, Dp], hS, { sale: true });
      J.push(['galerija', 'galerijaV', 'anga'], ['galerija', 'galerijaR', 'anga'], ['galerijaV', 'sale', 'anga'], ['galerijaR', 'sale', 'anga'], ['galerija', 'kiemas', 'terasa'], ['sale', 'kiemas', 'terasa'], ['sale', 'lauke', 'terasa'], ['sale', 'lauke', 'terasa'], ['galerija', 'lauke', 'avarinis']);
      for (const q of pr.pirtys) J.push([q.id, 'galerijaV', 'sauna']); if (m.has('poilsis')) J.push(['poilsis', 'galerijaR', 'stikl'], ['poilsis', 'lauke', 'terasa']); if (m.has('baras')) J.push(['baras', 'galerijaR', 'anga']); if (m.has('technine')) J.push(['technine', 'lauke', 'tarnyb']); if (m.has('sandelis9')) J.push(['sandelis9', 'galerijaR']);
    } else if (komp === 'paviljonai') {
      turis('galerija', [0, y2, W, y3], H); const cx = Math.round(W / 2), T = 1.6, g = 2.6; let yk = y3 + 2.5, yd = y3 + 2.5; J.push(['galerija', 'takas', 'terasa'], ['galerija', 'lauke', 'avarinis']);
      const nam = (id, plo, md) => { const d = Math.ceil(Math.max(md, Math.sqrt(plo * 0.85)) * 10) / 10, w = Math.ceil((plo / d) * 10) / 10, kr = yk <= yd, y = kr ? yk : yd, x0 = kr ? cx - T - w : cx + T, st = [x0, y, x0 + w, y + d]; imk(new Map([[id, st]])); turis(`pav-${id}`, st, 2.9, { paviljonas: true }); if (kr) yk += d + g; else yd += d + g; };
      for (const q of pr.pirtys) { nam(q.id, Math.max(q.plotas, q.r === 'hamamas' ? 18 : 9), q.r === 'hamamas' ? 4.2 : 2.8); J.push([q.id, 'takas', 'sauna']); }
      if (poil) { nam('poilsis', poilsioP, 4.4); J.push(['poilsis', 'takas', 'stikl']); } if (bar) { nam('baras', Math.max(20, n * 0.14), 4.4); J.push(['baras', 'takas', 'stikl']); } if (tech) { nam('technine', techP, 3); J.push(['technine', 'lauke', 'tarnyb']); }
      Dp = Math.max(yk, yd) - g + 1; imk(new Map([['takas', [cx - T, y3, cx + T, Dp]]])); R.get('takas').lauke = true; pr.lauko = bs.visi;
    } else if (komp === 'rotonda') {
      turis('galerija', [0, y2, W, y3], H); const M = 24, sek = Math.PI * 2 / M, zd = 4.6, tarp = 4;
      const kam = [...pr.pirtys.map((q) => [q.id, q.plotas]), poil && ['poilsis', poilsioP], bar && ['baras', Math.max(18, n * 0.14)], tech && ['technine', techP]].filter(Boolean);
      const rb = Math.max(3, Math.sqrt((bs.vanduo || 12) / Math.PI)), rMin = rb + 3.2; let Rh = Math.max(rMin, 8.7), sk;
      for (; Rh < 26; Rh += 0.5) { const a = 0.5 * M * Math.sin(sek) * ((Rh + zd) ** 2 - Rh ** 2) / M; sk = kam.map(([id, q]) => Math.max(/^hamam/.test(id) || id === 'baras' ? Math.ceil(4.6 / (2 * Rh * Math.sin(sek / 2))) : 1, 2 * Rh * Math.sin(sek / 2) < 2.4 ? 2 : 1, Math.round(q / a))); if (sk.reduce((s, q) => s + q, 0) <= M - tarp - 5) break; }
      const cx = W / 2, cy = y3 + 3 + zd * 0.35 + Rh, tsk = (r, i) => { const f = -Math.PI / 2 + (i - tarp / 2 + tarp) * sek; return [cx + r * Math.cos(f), cy + r * Math.sin(f)]; };   // i=0 – pirma viršūnė po jungties tarpo
      const deti = (id, poly, kt) => R.set(id, { id, aukstas: 0, poly, ...kt }); deti('sale', Array.from({ length: M }, (_, i) => tsk(Rh, i)), { apvali: { c: [cx, cy], r: Rh, M } });
      let i = 0; const kr = Math.ceil(kam.length / 2), ats = []; const stat = (j) => { const [id] = kam[j], s = sk[j], po = []; for (let q = 0; q <= s; q++) po.push(tsk(Rh, i + q)); for (let q = s; q >= 0; q--) po.push(tsk(Rh + zd, i + q)); deti(id, po, { pleistas: true }); ats.push([i, i + s]); i += s; };
      for (let j = 0; j < kr; j++) stat(j); i = M - tarp - sk.slice(kr).reduce((s, q) => s + q, 0); for (let j = kr; j < kam.length; j++) stat(j);
      const g = []; for (let q = 0; q <= tarp; q++) g.push(tsk(Rh, M - tarp + q)); deti('jungtis', [...g, [g[tarp][0], y3], [g[0][0], y3]]);
      turis('sale', null, hS, { sale: true, apvali: true, rooms: ['sale'] }); turis('ziedas', null, H, { ziedas: true, Rh, zd, ats, c: [cx, cy], rooms: kam.map((q) => q[0]) }); turis('jungtis', null, H, { rooms: ['jungtis'] });
      J.push(['galerija', 'jungtis', 'anga'], ['jungtis', 'sale', 'anga'], ['sale', 'lauke', 'terasa'], ['sale', 'lauke', 'terasa'], ['galerija', 'lauke', 'avarinis']);
      for (const q of pr.pirtys) J.push([q.id, 'sale', 'sauna']); if (poil) J.push(['poilsis', 'sale', 'stikl'], ['poilsis', 'lauke', 'terasa']); if (bar) J.push(['baras', 'sale', 'anga']); if (tech) J.push(['technine', 'lauke', 'tarnyb']);
      Dp = cy + Rh + zd; pr.rotonda = { c: [cx, cy], Rh, zd, rb };
      if (p.terasa) { const i0 = ats[kr - 1][1], i1 = kam.length > kr ? ats[kr][0] : M - tarp, far = Dp + 5 + (p.laukoBaseinas ? 3 : 0), arc = []; for (let q = i0; q <= i1; q++) arc.push(tsk(Rh, q)); const a = tsk(Rh + zd, i0), b = tsk(Rh + zd, i1), xa = Math.max(a[0], cx + 5), xb = Math.min(b[0], cx - 5); const yT = cy + Rh + zd + 0.1, kB = b[0] > xb + 0.01 ? [[b[0], yT], [xb, yT]] : [[xb, Math.max(b[1], cy + Rh)]], kA = a[0] < xa - 0.01 ? [[xa, yT], [a[0], yT]] : [[xa, Math.max(a[1], cy + Rh)]]; pr.terPoly = [...arc, b, ...kB, [xb, far], [xa, far], ...kA, a]; pr.terSt = [xb, cy + Rh, xa, far]; }
    }
  }
  // Tūrio patalpos
  for (const t of turiai) for (const r of R.values()) if (r.aukstas === 0 && !r.lauke && (t.rooms ? t.rooms.includes(r.id) : r.st && !r.turis && r.st[0] >= t.st[0] - 0.01 && r.st[2] <= t.st[2] + 0.01 && r.st[1] >= t.st[1] - 0.01 && r.st[3] <= t.st[3] + 0.01)) r.turis = t.id;

  // Antras aukštas ir rūsys – virš ir po priekiniu bloku, laiptinės toje pačioje vietoje
  if (p.antras && pr.priekisSt) {
    const [, , w, d] = pr.priekisSt, L = w - 8.8, np = Math.max(1, Math.min(8, Math.floor(w / 5.2)));
    const a = eile(lapas('laiptine1', 0, 0, 6, { fw: 4.4 }), lapas('poilsis2', 20, 4, 4, { sv: 3 }), lapas('wc2', 6, 2.2, 3, { sv: 0.3 }), L > 14 && lapas('biuras2', 14, 3.2, 3, { sv: 1 }), lapas('laiptine2', 0, 0, 6, { fw: 4.4 }));
    const b = eile(lapas('treniruokliu', d * 2, 5, 4, { sv: 2 }), Array.from({ length: np - 1 }, (_, i) => lapas(`proceduros${i + 1}`, 12, 3.2, 3, { sv: 1 })));
    const m = isdestyk(a, 0, 0, w, pr.dA); m.set('koridorius2', [0, pr.dA, w, pr.dA + pr.kor]); isdestyk(b, 0, pr.dA + pr.kor, w, d, m);
    const PV = { poilsis2: ['poilsis', 'Poilsio svetainė'], wc2: ['wc', 'WC'], biuras2: ['biuras', 'Administracija'], koridorius2: ['koridorius', 'II a. koridorius'], treniruokliu: ['treniruokliu', 'Treniruoklių salė'] };
    for (const [id0, st] of m) { const lp = id0.startsWith('laiptine'), id = lp ? `${id0}-2` : id0, [r, pav] = lp ? ['laiptine', `Laiptinė ${id0.slice(8)}`] : PV[id0] || ['proceduros', `Procedūrų kabinetas ${id0.slice(10)}`]; R.set(id, { id, aukstas: 1, st, poly: st4(st), r, pav, turis: 'priekis' }); if (id !== 'koridorius2') J.push([id, 'koridorius2', lp ? 'gaisr' : undefined]); }
  }
  if (p.rusys && pr.priekisSt) {
    // Rūsys – tik technikai reikalingo ploto, prie laiptinės: iki tolimiausio kampo tiesiai ≤ 11,6 m (su apėjimais × 1,25 ≤ 15 m, visuomeninio pastato riba žemiau 0)
    const w = pr.priekisSt[2], L = R.get('laiptine1').st, d = pr.dA + pr.kor, vid = L[3] / 2, wR = L[2] / 2 + Math.sqrt(11.6 ** 2 - Math.max(vid, d - vid) ** 2), wN = L[2] + Math.max(5, (techP * 1.15) / d);
    // Kraštas – ties pirmo aukšto patalpos siena, kad už rūsio neliktų trumpų pamato galiukų
    const sv = (x) => (x < noras ? 3 * (noras - x) : x - noras), rib = Math.min(w, wR), noras = Math.min(rib, Math.max(wN, 9)), sienos = [...R.values()].filter((q) => q.aukstas === 0 && q.st && q.st[1] < 0.01).map((q) => q.st[2]).filter((x) => x <= rib + 1e-6 && x > L[2] + 4);
    const rw = sienos.some((x) => x > noras * 0.85) ? sienos.reduce((a, b) => (sv(b) < sv(a) ? b : a)) : Math.floor(noras * 10) / 10, m = new Map([['laiptine1', L], ['sandelis0', [0, L[3], L[2], d]], ['technine', [L[2], 0, rw, d]]]);
    for (const [id0, st] of m) { const lp = id0 === 'laiptine1', id = lp ? 'laiptine1-0' : id0; R.set(id, { id, aukstas: -1, st, poly: st4(st), r: lp ? 'laiptine' : id0 === 'technine' ? 'technine' : 'sandelis', pav: lp ? 'Laiptinė 1' : id0 === 'technine' ? 'Techninė: filtrai, siurbliai, vėdinimas' : 'Atsargos', turis: 'rusys' }); }
    J.push(['laiptine1-0', 'technine', 'gaisr'], ['sandelis0', 'technine']);
  }
  for (const r of R.values()) if (!r.r) [r.r, r.pav] = aprasas(r.id, pr);

  // Baseinai: iš salės centro (arba kieme ir lauke)
  const pools = [], sr = R.get('sale');
  if (pr.rotonda) { const c = pr.rotonda.c, vis = bs.visi, pg = vis.find((b) => b.id === 'siltas') || vis[0]; if (pg) pools.push({ ...pg, w: pr.rotonda.rb * 2, d: pr.rotonda.rb * 2, x: c[0], y: c[1], forma: 'apvalus', r: 'sale' }); }
  else if (sr) { const s = sr.st, c = [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2]; for (const b of bs.visi) pools.push({ ...b, x: c[0] + b.x, y: c[1] + b.y, r: 'sale' });
    // Vienintelis baseinas auga kartu su sale: aplink lieka bent 2,6 m takui ir gultams
    if (pools.length === 1 && pools[0].id !== 'plaukimo') { const b = pools[0], di = b.id === 'saltas' ? 1.4 : 1.7, dy = (v, L) => Math.max(v, Math.min(apv5(v * di), Math.floor((L - 5.2) * 2) / 2)); b.w = dy(b.w, s[2] - s[0]); b.d = dy(b.d, s[3] - s[1]); } }
  // Terasa už pastato
  let ter = null;
  if (p.terasa) {
    const s = sr?.st, gt = 5.5 + Math.min(5, n * 0.02) + (p.laukoBaseinas ? 5 : 0);
    ter = pr.rotonda ? pr.terSt : komp === 'paviljonai' ? [W / 2 - 7, Dp, W / 2 + 7, Dp + gt] : komp === 'juosta' ? [s[0] - 3, Dp, W, Dp + gt] : [Math.min(s[0], 2), Dp, R.has('kiemas') && komp === 'elka' ? s[2] + 2 : W, Dp + gt];
  }
  const kiemas = R.get('kiemas'), lb = p.laukoBaseinas ? { id: 'lauko', pav: 'Lauko šiltas baseinas', w: 8, d: 4.5, gyliai: [1.1, 1.3], t: 36, lauke: true, masazas: true } : null;
  if (lb && kiemas) { const s = kiemas.st, w = s[2] - s[0], d = s[3] - s[1]; pools.push({ ...lb, w: apv5(Math.min(14, w - 5)), d: apv5(Math.min(9, d - 5)), x: (s[0] + s[2]) / 2, y: (s[1] + s[3]) / 2, r: 'kiemas' }); }
  else if (lb && ter) {
    // Rotondos terasa – nestačiakampė: imamas didžiausias baseinas, kurio kampai su 1 m taku telpa į jos kontūrą
    const x = (ter[0] + ter[2]) / 2; let g = { w: Math.min(8, ter[2] - ter[0] - 4), d: lb.d, y: ter[1] + 4.6 };
    if (pr.terPoly) { const K = teigiama(pr.terPoly), telpa = (q) => [-1, 0, 1].every((i) => [-1, 1].every((j) => viduje([x + i * (q.w / 2 + 1), q.y + j * (q.d / 2 + 1)], K))); ieska: for (const w of [8, 7, 6, 5, 4]) for (const d of [4.5, 3.5, 3]) for (let y = ter[1] + 3; y < ter[3] - 2; y += 0.4) if (w <= g.w + 1e-6 && telpa({ w, d, y })) { g = { w, d, y }; break ieska; } }
    pools.push({ ...lb, ...g, x, r: 'terasa' });
  }
  if (komp === 'paviljonai' && p.saltas && ter) pools.push({ id: 'saltas', pav: 'Šaltas baseinas', w: 2.5, d: 2, gyliai: [1.2, 1.2], t: 12, lauke: true, x: ter[0] + 2.4, y: ter[1] + 2, r: 'terasa' });
  if (ter) R.set('terasa', { id: 'terasa', aukstas: 0, r: 'terasa', pav: 'Terasa', lauke: true, st: ter, poly: pr.terPoly || st4(ter) });
  if (ter && komp === 'paviljonai') J.push(['takas', 'terasa', 'atvira']);

  // Apvertimas ir centravimas: priekis (gatvė) – teigiama y pusė
  let x0 = 1e9, x1 = -1e9; for (const r of R.values()) for (const [x] of r.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  const X = (x) => r3(x - W / 2), Y = (y) => r3(Dp / 2 - y), ap = (st) => st && [X(st[0]), Y(st[3]), X(st[2]), Y(st[1])];
  for (const r of R.values()) { r.poly = teigiama(r.poly.map(([x, y]) => [X(x), Y(y)])); r.st = ap(r.st); if (r.apvali) r.apvali.c = [X(r.apvali.c[0]), Y(r.apvali.c[1])]; }
  for (const t of turiai) { t.st = ap(t.st); if (t.c) t.c = [X(t.c[0]), Y(t.c[1])]; }
  for (const b of pools) { b.x = X(b.x); b.y = Y(b.y); }
  if (pr.rotonda) pr.rotonda.c = [X(pr.rotonda.c[0]), Y(pr.rotonda.c[1])];
  return { patalpos: [...R.values()], turiai, jungtys: J, baseinai: pools, pr, W, D: Dp, ter: ap(ter) };
}
const r3 = (v) => { const r = Math.round(v * 1000) / 1000; return r === 0 ? 0 : r; };
const st4 = (r) => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
function plW(m, D) { let a = minW(m), b = a; while (gylis(m, b) > D + 1e-6) b *= 1.5; for (let i = 0; i < 20; i++) { const c = (a + b) / 2; if (gylis(m, c) > D + 1e-6) a = c; else b = c; } return Math.ceil(b * 10) / 10; }
