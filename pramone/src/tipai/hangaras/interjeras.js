// Salės vidus pagal paskirtį. Kliūtys (C.kliutys) naudojamos evakuacijos kelio paieškai.
import { staciakampis, kartok, apv } from './statyklis.js';
import { MASINOS, LEKTUVAI, maisa } from '../../bendra/masinos.js';

export const PRAEJIMAS = { platus: 3.6, siauri: 2.9, vna: 1.8 };   // m – prielaida, tikslinama pagal krautuvą
export function interjeras(C) {
  const { S, p, g, X, Y, dG, dX, F, ys } = C, hc = C.hc / 2, ar = C.arka;
  const V = C.V = { x0: -X + hc, x1: X - hc, y0: -Y - dG, y1: Y + dG }; C.kliutys = [];
  const zona = (id, pav, paskirtis, k) => C.zonos.unshift({ id, aukstas: 'a1', paskirtis, pav, kontura: k.map((q) => q.map((v) => apv(v))), z: apv(g - 0.08) });   // grindų žymėjimas – virš patalpos spalvos
  const kx = ar ? X : X + dX, klz = (x0, y0, x1, y1, z = 0) => C.kliutys.push({ x0: apv(x0), y0: apv(y0), x1: apv(x1), y1: apv(y1), z });
  if (!ar) for (const x of F.xs.slice(1, -1)) for (const y of ys) klz(x - 0.25, y - 0.2, x + 0.25, y + 0.2);
  const kart = (rusis, m, tk, d, o = {}) => { if (!tk.length) return; const k0 = tk[0][3] || 0; return S.deze(rusis, o.sl || 'iranga', tk[0].slice(0, 3), d, { modelis: m, kampas: k0, kartoti: tk.map((t) => [t[0] - tk[0][0], t[1] - tk[0][1], (t[2] || 0) - (tk[0][2] || 0), (t[3] || 0) - k0]), prie: 'zeme', aukstas: 'a1', ...o }); };
  C.kart = kart;
  if (p.paskirtis === 'sandelis') {
    const zd = C.dokai.length ? Math.min(12, apv(C.B * 0.33)) : 0, xz = -kx + zd;   // dokai – x− pusėje
    if (zd) { zona('priemimas', 'Priėmimas ir išsiuntimas', 'krovimas', staciakampis(-kx, V.y0, xz, V.y1)); }
    zona('sandeliavimas', p.stelazai === 'nera' ? 'Sandėliavimo zona' : 'Stelažų zona', 'sandelis', staciakampis(xz, V.y0, kx, V.y1));
    stelazai(C, zd ? xz : V.x0 + 1.6, V.x1 - 2.2, klz);
    if (zd) { // paletės komplektavimo zonoje ir krautuvai
      const t = []; C.dokai.forEach((d, i) => { for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) if (maisa(i * 7 + a * 3 + b, 5) < 0.55) t.push([V.x0 + 4.2 + a * 1.5, d.y - 0.55 + b * 1.1, g + 0.01]); });
      kart('iranga', 'palete-krovinys', t, [1.2, 0.8, 1.5], { medz: 'kartonas' }); for (const q of t) klz(q[0] - 0.6, q[1] - 0.4, q[0] + 0.6, q[1] + 0.4);
      const ln = C.dokai.flatMap((d) => [-1.35, 1.35].map((q) => [V.x0 + 4.4, d.y + q, g + 0.006])); kart('zenklas', undefined, ln, [6, 0.1, 0.004], { medz: 'dazai-geltoni', sl: 'vidus' });
      kart('automobilis', 'krautuvas', C.dokai.filter((_, i) => i % 5 === 2).map((d, i) => { const tk = C.stelazai?.takas ?? 1e3, y0 = d.y + 1.2, y = Math.abs(y0 - tk) < 3 ? (y0 < tk && tk - 3.4 > V.y0 + 2 ? tk - 3.4 : tk + 3.4 < V.y1 - 2 ? tk + 3.4 : tk - 3.4) : y0; return [V.x0 + Math.min(9.6, zd - 1.6), y, g, i % 2 ? 180 : 90]; }), MASINOS.krautuvas.d, { medz: 'dazai-geltoni' });
    } else kart('automobilis', 'krautuvas', [[0, V.y1 - 4, g, 90]], MASINOS.krautuvas.d, { medz: 'dazai-geltoni' });
  } else if (p.paskirtis === 'gamykla') gamykla(C, klz, zona, kx);
  else if (p.paskirtis === 'angaras') angaras(C, klz, zona, kx);
  else if (p.paskirtis === 'servisas') servisas(C, klz, zona, kx);
  else if (p.paskirtis === 'sportas') sportas(C, klz, zona, kx);
  else ukis(C, klz, zona, kx);
  /* šviestuvai po konstrukcija */
  const zz = (x) => ar ? C.F.arka.zc + Math.sqrt(Math.max(0, (C.F.arka.R - C.F.arka.h / 2 - 0.5) ** 2 - x * x)) : C.laisvas + (p.karkasas === 'santvarinis' ? 0 : 0);
  const tk = [], nx = Math.max(2, Math.round(p.tarpatramis / 8)); for (let nv = 0; nv < p.navos; nv++) for (let i = 0; i < nx; i++) { const x = F.xs[nv] + p.tarpatramis * (i + 0.5) / nx; for (let j = 0; j < ys.length; j++) { const y = ys[j] + (ys.length > 1 ? 0 : 0); if (zz(x) < 3.2) continue; tk.push([x, y, g + zz(x) - 0.36]); } }
  kart('sviestuvas', 'pramoninis-sviestuvas', tk, [1.2, 0.32, 0.36], { medz: 'sviestuvas-led', kabo: true, prie: 'kolona-1', kampas: 0, sl: 'iranga' });
  // vakare – šviesos dėmės ant grindų po šviestuvais (ne ant sienų ir ne pro duris)
  const R0 = Math.min(4.2, p.tarpatramis / nx * 0.62), dem = tk.filter((t) => Math.abs(t[0]) < X - 0.6 && Math.abs(t[1]) < Y - 0.3).map((t) => [t[0], t[1], g + (p.paskirtis === 'sportas' ? 0.032 : 0.012)]);
  kart('zenklas', 'grindu-sviesa', dem, [0.6, 0.6, 0.004], { medz: 'grindu-sviesa', sl: 'vidus', meta: { vaizdui: { r: apv(R0, 1) } } });
  zmones(C); C.zonos[0] && ziurejimas(C);
}
/** Geriausias taškas „Viduje“ vaizdui: kur stovėti ir į ką žiūrėti (kitaip kamera prie durų atsiremia į stelažą ar vilkiką). */
function ziurejimas(C) {
  const { p, V, F } = C, z = C.zonos.find((q) => ['sandelis', 'servisas', 'angaras'].includes(q.paskirtis)); if (!z) return; const deti = (is, i) => { z.kamera = { is: is.map((v) => apv(v)), i: i.map((v) => apv(v)) }; };
  if (z.paskirtis === 'sandelis' && C.stelazai) { // praėjimo tarp stelažų ašis, žiūrint išilgai
    const y = C.stelazai.takas; if (y === undefined) return; const x = C.stelazai.x0 - (C.dokai.length ? 1.6 : 0.9); deti([Math.max(V.x0 + 0.8, x), y - 0.35], [V.x1, y + 0.25]);
  } else if (z.paskirtis === 'servisas') { const son = C.vartai.find((v) => v.r === 'R' || v.r === 'V'); if (son) { const k = son.r === 'R' ? 1 : -1; deti([-k * (V.x1 - 2.6), V.y1 - 2.2], [k * V.x1 * 0.45, V.y0 * 0.35]); } else deti([V.x0 + 1.6, V.y1 - 1.6], [F.xs[0] + p.tarpatramis / 2, 0]); }
  else if (C.lektuvai?.length) { const l = C.lektuvai[0], y = Math.min(V.y1 - 1.2, l.y + l.l / 2 + 2.2); deti([Math.max(V.x0 + 1.2, l.x - l.pl * 0.42), y], [l.x + l.pl * 0.12, l.y - l.l * 0.12]); }
}
function stelazai(C, xa, xb, klz) {
  const { S, p, g, V, F, ys, laisvas, X } = C; if (p.stelazai === 'nera') return;
  const gyl = 1.1, sekc = 2.8, tarpas = p.navos > 1 ? 0.45 : 0.25, praej = PRAEJIMAS[p.stelazai], dvig = 2 * gyl + tarpas, st = C.st;
  const lyg = Math.max(1, Math.floor((laisvas - 0.6 - 0.15) / 1.8)), H = apv(0.15 + lyg * 1.8 - 0.2);
  const zing = p.navos > 1 && st - dvig >= praej && st - dvig < praej + 1.6 ? st : dvig + praej, eil = [];
  if (zing === st) for (const y of ys.slice(1, -1)) eil.push(y); else { const vis = V.y1 - V.y0 - 2 * 3.4, k = Math.max(1, Math.floor((vis + praej) / zing)); for (let i = 0; i < k; i++) eil.push((i - (k - 1) / 2) * zing); }
  const nb = Math.floor((xb - xa) / sekc), pr = (p.vartai !== 'nera' ? 5 : 3.4), vart = C.vartai.filter((v) => v.r === 'P' || v.r === 'S');
  void pr; void vart;
  // skersinis praėjimas kas ≤ 14 sekcijų – trumpesni evakuacijos keliai
  const praleisti = new Set(); if (nb > 16) { const k = Math.floor(nb / 14); for (let i = 1; i <= k; i++) praleisti.add(Math.round(nb * i / (k + 1))); }
  const tk = [[], [], []]; let pal = 0;
  for (const y of eil) for (const z of [-1, 1]) {
    const yc = y + z * (tarpas / 2 + gyl / 2); let nuo = null;
    for (let i = 0; i <= nb; i++) {
      const x0 = xa + i * sekc, ok = i < nb && !praleisti.has(i) && Math.abs(yc) + gyl / 2 < V.y1 - 1.4 && !F.xs.some((q) => Math.abs(q) < X - 0.1 && q + 0.27 > x0 && q - 0.27 < x0 + sekc && ys.some((w) => Math.abs(w - yc) < gyl / 2 + 0.17)) && !C.isejimai.some((d) => d.t[0] > X - 1 && Math.abs(d.t[1] - yc) < 1.4 && i === nb - 1);
      if (ok) { if (nuo === null) nuo = x0; tk[Math.floor(maisa(i * 31 + Math.round(y * 10), z + 2) * 3)].push([x0 + sekc / 2, yc, g + 0.003]); pal += lyg * 3; } else if (nuo !== null) { klz(nuo, yc - gyl / 2, x0, yc + gyl / 2); nuo = null; }
    }
  }
  tk.forEach((t, i) => { if (t.length) S.deze('iranga', 'iranga', t[0], [sekc, gyl, H], { modelis: 'paletinis-stelazas', kartoti: kartok(t), aukstas: 'a1', medz: 'dazai-melyni', prie: 'zeme', meta: { pav: 'Paletinis stelažas, 3 paletės sekcijoje', vaizdui: { lygiai: lyg, variantas: i } } }); });
  { const tr = []; const e2 = [...eil].sort((a, b) => a - b); for (let i = 0; i + 1 < e2.length; i++) tr.push((e2[i] + e2[i + 1]) / 2); const vd = tr.sort((a, b) => Math.abs(a) - Math.abs(b)); C.takasY = vd[0] ?? (eil.length ? eil[0] + dvig / 2 + praej / 2 : undefined); }
  C.paletes = pal; C.stelazai = { takas: C.takasY, x0: xa, lygiai: lyg, aukstis: H, praejimas: apv(zing - dvig, 2), eiles: eil.length * 2 };
}
function linijos(C, x0, y0, x1, y1) { const w = 0.1, z = C.g + 0.006; for (const [a, b, c, d] of [[(x0 + x1) / 2, y0, x1 - x0, w], [(x0 + x1) / 2, y1, x1 - x0, w], [x0, (y0 + y1) / 2, w, y1 - y0], [x1, (y0 + y1) / 2, w, y1 - y0]]) C.S.deze('zenklas', 'vidus', [a, b, z], [c, d, 0.004], { medz: 'dazai-geltoni', prie: 'zeme', aukstas: 'a1' }); }
/* Gamykla: lyginėse navose – staklių eilės su transporto keliu, nelyginėse – robotų linija už tvorelės. Žali takai – žmonėms, geltonos linijos – transportui. */
function gamykla(C, klz, zona, kx) {
  const { p, g, V, F, kart } = C, L = p.tarpatramis, zl = g + 0.004, plati = L >= 20, TK = 1.4, KEL = 4;
  zona('gamyba', 'Gamybos salė', 'gamyba', staciakampis(-kx, V.y0, kx, V.y1));
  const st = [], konv = [], rob = [], dez = [], stal = [], tv = [], pult = [], strich = [], tk = [], bal = [], gelt = [], zeb = [], aps = [], det = [], kon = [];
  const ilg = (m, x, y0, y1, z = zl) => { if (y1 - y0 > 0.5) m.push([x, (y0 + y1) / 2, z, y1 - y0]); }, ya = V.y0 + 6, yb = V.y1 - 9, y0 = V.y0 + 2.2, y1 = V.y1 - 2.2;
  const takas = (x, a, b) => { ilg(tk, x, a, b); for (const q of [-1, 1]) ilg(bal, x + q * (TK / 2 + 0.05), a, b); };
  for (let nv = 0; nv < p.navos; nv++) {
    const xc = F.xs[nv] + L / 2, pus = L / 2 - 2.2;
    if (nv % 2 === 0) {
      const eil = L > 20 ? [-1, 1] : [1]; for (const z of eil) for (let y = ya; y < yb; y += 6.2) { const x = xc + z * (pus - 2.4); st.push([x, y, g, z > 0 ? -90 : 90]); klz(x - 1.3, y - 2.1, x + 1.3, y + 2.1); if (L > 16) { dez.push([xc + z * (pus - 5.0), y + 1.6, g]); strich.push([xc + z * (pus - 5.0), y + 1.6, zl]); } if (plati) pult.push([xc + z * (pus - 4.4), y - 1.5, g, z > 0 ? -90 : 90]); }
      if (plati) { for (const q of [-1, 1]) { ilg(gelt, xc + q * KEL / 2, y0, y1); takas(xc + q * (KEL / 2 + 0.25 + TK / 2), y0, y1); } for (let y = ya + 9; y < yb - 4; y += 24) zeb.push([xc, y, zl]); }
    } else {
      const n = Math.max(1, Math.floor((yb - ya) / 3)), fx = plati ? 4 : 3.2; for (let i = 0; i < n; i++) if (n <= 14 || i % 14 !== 13) { konv.push([xc, ya + 1.5 + i * 3, g, 90]); if (i % 2 === 0) det.push([xc, ya + 1.5 + i * 3, g + 0.86, 90]); }
      for (let i = 0; i < n; i += 14) { const a = ya + i * 3, b = ya + Math.min(n, n <= 14 ? n : i + 13) * 3; if (b - a < 2.9) continue; klz(xc - 0.6, a, xc + 0.6, b); // tvorelė aplink robotų ruožą, vartelių vietoje – valdymo pultas
        if (L >= 16) for (const q of [-1, 1]) { const m = Math.round((b - a) / 3); for (let k = 0; k < m; k++) { if (m > 3 && k % 4 === 2) { pult.push([xc + q * (fx + 0.5), a + 1.5 + k * 3, g, q > 0 ? 90 : -90]); continue; } tv.push([xc + q * fx, a + 1.5 + k * 3, g, 90]); klz(xc + q * fx - 0.05, a + k * 3, xc + q * fx + 0.05, a + k * 3 + 3); } ilg(gelt, xc + q * (fx + 0.12), a, b); } }
      for (let y = ya + 3; y < yb - 2; y += 6) { const k = Math.floor((y - ya) / 3); if (n > 14 && k % 14 === 13) continue; for (const z of [-1, 1]) { rob.push([xc + z * 2.2, y, g, z > 0 ? 180 : 0]); klz(xc + z * 2.2 - 0.6, y - 0.6, xc + z * 2.2 + 0.6, y + 0.6); } }
      if (plati) for (const q of [-1, 1]) takas(xc + q * (fx + 2.2), y0, y1);
      if (L > 24) for (const q of [-1, 1]) for (let y = ya + 2; y < yb - 3; y += 12) if (!(nv < p.navos - 1 && q > 0 && false)) { const x = xc + q * (pus - 2.2); kon.push([x, y, g, 90]); klz(x - 0.5, y - 2.5, x + 0.5, y + 2.5); } }
    for (let y = ya; y < yb; y += 9) if (L > 22) stal.push([xc - pus + 0.9, y + 3, g, 90]);
  }
  for (const x of F.xs.slice(1, -1)) for (const y of C.ys.slice(1, -1)) aps.push([x, y, g]);
  // linijos: vienodo ilgio – vienas elementas
  const linij = (m, w, medz) => { const pg = new Map(); for (const t of m) { const k = apv(t[3], 1); if (!pg.has(k)) pg.set(k, []); pg.get(k).push(t.slice(0, 3)); } for (const [k, t] of pg) kart('zenklas', undefined, t, [w, k, 0.004], { medz, sl: 'vidus' }); };
  linij(tk, TK, 'dazai-zali-kelio'); linij(bal, 0.1, 'dazai-kelio'); linij(gelt, 0.12, 'dazai-geltoni');
  if (plati) { const x0 = V.x0 + 1.5, x1 = V.x1 - 1.5; for (const y of [y0 - 0.8, y1 + 0.8]) kart('zenklas', undefined, [[(x0 + x1) / 2, y, zl + 0.001]], [x1 - x0, TK, 0.004], { medz: 'dazai-zali-kelio', sl: 'vidus' }); }
  kart('zenklas', 'perejos-zebra', zeb, [KEL - 0.2, 2.4, 0.006], { medz: 'dazai-kelio', sl: 'vidus', meta: { pav: 'Pėsčiųjų perėja per transporto kelią' } }); kart('zenklas', 'zonos-strichas', strich, [1.8, 1.4, 0.005], { medz: 'dazai-geltoni', sl: 'vidus' });
  kart('iranga', 'cnc-stakles', st, [4.2, 2.6, 2.4], { medz: 'irenginys-baltas', meta: { pav: 'CNC apdirbimo centras' } }); kart('iranga', 'konvejeris', konv, [3, 0.9, 0.85], { medz: 'plienas-cinkuotas', meta: { pav: 'Ritininis konvejeris' } });
  kart('iranga', 'gaminys-remas', det, [1.6, 0.8, 0.55], { medz: 'dazai-melyni', prie: 'zeme', meta: { pav: 'Gaminys ant linijos' } });
  kart('iranga', 'pramoninis-robotas', rob, [1.1, 1.1, 2.6], { medz: 'dazai-oranziniai', meta: { pav: 'Pramoninis robotas' } }); kart('iranga', 'apsaugine-tvorele', tv, [3, 0.06, 2.1], { medz: 'dazai-geltoni', meta: { pav: 'Apsauginė tvorelė' } });
  kart('iranga', 'valdymo-pultas', pult, [0.9, 0.45, 1.5], { medz: 'irenginys-tamsus', meta: { pav: 'Valdymo pultas' } }); kart('iranga', 'kolonos-apsauga', aps, [0.95, 0.95, 1.1], { medz: 'dazai-geltoni', meta: { pav: 'Kolonos apsauga nuo krautuvų' } });
  kart('iranga', 'detaliu-stelazas', kon, [5, 0.9, 2.2], { medz: 'dazai-melyni', meta: { pav: 'Detalių stelažas su dėžėmis' } });
  kart('iranga', 'palete-krovinys', dez, [1.2, 0.8, 1.1], { medz: 'kartonas' }); kart('iranga', 'darbastalis', stal.filter((s) => ![...st, ...kon].some((q) => Math.hypot(q[0] - s[0], q[1] - s[1]) < 3.9)), [2.4, 0.8, 1.6], { medz: 'baldas-pilkas' });
  const kr = []; for (let nv = 0; nv < p.navos; nv += 2) if (plati) kr.push([F.xs[nv] + L / 2 - 0.9, ya + (yb - ya) * 0.62, g, 90]); kart('automobilis', 'krautuvas', kr, MASINOS.krautuvas.d, { medz: 'dazai-geltoni' });
}
/** Orlaivio siluetas iš viršaus: a – į priekį, b – į šoną. */
function orlaivioKontura(m, l, pl) {
  const f = l / 2, r = m === 'lektuvas-c172' ? 0.6 : l * 0.053, s = pl / 2, u = pl * 0.17, tiesus = /c172|atr/.test(m), P = tiesus ? [[f, 0], [f - r, r * 0.8], [f - 2.2 * r, r], [f - l * 0.32, r], [f - l * 0.34, s], [f - l * 0.41, s], [f - l * 0.44, r], [-f + l * 0.14, r * 0.6], [-f + l * 0.12, u], [-f + l * 0.03, u], [-f, r * 0.25]]
    : [[f, 0], [f - r, r * 0.7], [f - 2.6 * r, r], [f - l * 0.33, r], [f - l * 0.55, s], [f - l * 0.6, s], [f - l * 0.55, s * 0.38], [f - l * 0.54, r], [-f + l * 0.2, r * 0.85], [-f + l * 0.06, u], [-f + l * 0.01, u], [-f + l * 0.04, r * 0.3], [-f, r * 0.2]];
  return [...P, ...P.slice(1).reverse().map(([a, b]) => [a, -b])];
}
function angaras(C, klz, zona, kx) {
  const { p, g, V, X, kart, laisvas, arka, F } = C; zona('angaras', 'Orlaivių zona', 'angaras', staciakampis(-kx, V.y0, kx, V.y1));
  const durys = p.vartai === 'nera' ? { w: p.tarpatramis - 2, h: p.aukstis } : { w: p.vartuPlotis, h: p.vartuAukstis }, gyl = V.y1 - V.y0 - 5, hx = (d) => arka ? F.arka.zc + Math.sqrt(Math.max(0, (F.arka.R - F.arka.h / 2 - 0.3) ** 2 - (d / 2) ** 2)) : laisvas;
  const m = LEKTUVAI.find((k) => { const [l, pl, h] = MASINOS[k].d; return pl + 1.5 <= durys.w && h + 0.4 <= Math.min(durys.h, laisvas) && l + 1 <= gyl && (!arka || hx(pl) > h * 0.45 + 0.5); });
  C.lektuvai = []; if (!m) return;
  const [l, pl, h] = MASINOS[m].d, plotis = (p.vartai === 'nera' ? p.tarpatramis : Math.max(durys.w, 0)) * 1, n = p.navos > 1 ? p.navos : Math.max(1, Math.floor((plotis - 1) / (pl + 2.2))), eil = Math.max(1, Math.floor(gyl / (l + 3))), tk = [], kop = [], vil = [];
  for (let i = 0; i < n; i++) for (let e = 0; e < Math.min(eil, 3); e++) { const x = p.navos > 1 ? F.xs[i] + p.tarpatramis / 2 : (n === 1 ? 0 : (i - (n - 1) / 2) * (plotis / n)), y = V.y1 - 3 - l / 2 - e * (l + 3); tk.push([x, y, g, 90]); C.lektuvai.push({ m, x: apv(x), y: apv(y), l, pl, h }); klz(x - 1.9, y - l * 0.45, x + 1.9, y + l * 0.45, 1); if (l > 20) { kop.push([x - 2.9 - (l > 30 ? 0.4 : 0), y + l * 0.33, g, 0]); vil.push([x + 6, y + l * 0.42, g, 90]); } }
  kart('orlaivis', m, tk, MASINOS[m].d, { medz: 'lektuvas-baltas', meta: { pav: MASINOS[m].pav } }); // plane – ne stačiakampis, o orlaivio kontūras ant grindų
  for (const q of C.lektuvai) C.S.deti('zenklas', 'vidus', { kontura: orlaivioKontura(m, l, pl).map(([a, b]) => [apv(q.x - b, 2), apv(q.y + a, 2)]), storis: 0.165, pos: [0, 0, apv(g - 0.15, 3)], aukstas: 'a1', medz: 'orlaivio-vieta', prie: 'zeme', meta: { dalis: 'orlaivio stovėjimo vieta', pav: `Vieta: ${MASINOS[m].pav}` } }); kart('iranga', 'priziuros-kopecios', kop, [2.6, 1.4, 4.2], { medz: 'dazai-geltoni', meta: { pav: 'Techninės priežiūros pakyla' } }); kart('automobilis', 'krautuvas', vil, MASINOS.krautuvas.d, { medz: 'dazai-geltoni' });
  const spt = []; for (let y = V.y0 + 3; y < V.y1 - 6; y += 3.2) if (!C.isejimai.some((d) => d.t[0] > X - 1 && Math.abs(d.t[1] - y) < 2.4)) spt.push([V.x1 - 0.8, y, g, -90]); if (!arka) kart('iranga', 'irankiu-spinta', spt, [2.4, 0.7, 2.0], { medz: 'dazai-raudoni' });
  // darbo zona prie kiekvieno lėktuvo: kūgeliai ties sparnų galais ir nosimi, įrankių vežimėliai, elektros agregatas, gesintuvas
  const kug = [], vez = [], agr = [], ges = [], zon = [], tl = (x, y, a = 0.6) => x > V.x0 + a && x < V.x1 - a && y > V.y0 + a && y < V.y1 - a && (!arka || Math.abs(x) < X - 3); C.darbai = [];
  for (const [x, y] of tk) {
    const r = l > 30 ? 3.4 : l > 20 ? 2.7 : l > 12 ? 2.2 : 1.6;
    for (const q of [-1, 1]) { for (const [a, b] of [[pl / 2 + 0.4, -l * 0.06], [pl / 2 + 0.4, -l * 0.12], [r * 0.7, l / 2 + 0.7]]) if (tl(x + q * a, y + b)) kug.push([x + q * a, y + b, g]); const vx = x + q * (pl * 0.24), vy = y + l * 0.13; if (tl(vx, vy, 1.4)) { vez.push([vx, vy, g, q > 0 ? 20 : 160]); C.darbai.push([vx - q * 0.9, vy - 0.5, q > 0 ? 160 : 20]); zon.push([vx, vy - 1.2, g + 0.005]); } }
    if (l > 12 && tl(x + r + 0.9, y + l * 0.36, 1.2)) { agr.push([x + r + 0.9, y + l * 0.36, g, 90]); C.darbai.push([x + r + 1.9, y + l * 0.3, 200]); } if (tl(x - r - 0.6, y + l * 0.44)) ges.push([x - r - 0.6, y + l * 0.44, g, 30]);
  }
  kart('iranga', 'saugos-kugelis', kug, [0.36, 0.36, 0.7], { medz: 'dazai-oranziniai', meta: { pav: 'Saugos kūgelis' } }); kart('iranga', 'irankiu-vezimelis', vez, [1.1, 0.55, 1.0], { medz: 'dazai-raudoni', meta: { pav: 'Įrankių vežimėlis' } });
  kart('iranga', 'antzeminis-agregatas', agr, [2.2, 1.2, 1.3], { medz: 'dazai-geltoni', meta: { pav: 'Antžeminis elektros agregatas lėktuvui' } }); kart('iranga', 'gesintuvo-vezimelis', ges, [0.5, 0.6, 1.2], { medz: 'dazai-raudoni', meta: { pav: 'Ratinis gesintuvas' } });
  if (l > 20) kart('zenklas', 'zonos-strichas', zon, [3.2, 2.6, 0.005], { medz: 'dazai-geltoni', sl: 'vidus' });
  for (const t of tk) C.S.deze('zenklas', 'vidus', [t[0], V.y1 - l / 2 - 2, g + 0.006], [0.15, l + 3, 0.004], { medz: 'dazai-geltoni', prie: 'zeme', aukstas: 'a1' });
}
function servisas(C, klz, zona, kx) {
  const { p, g, V, kart, F } = C; zona('servisas', 'Remonto salė', 'servisas', staciakampis(-kx, V.y0, kx, V.y1));
  const son = C.vartai.filter((v) => v.r === 'R' || v.r === 'V'), vil = [], kel = [], d = MASINOS.sunkvezimis.d, sp = [], vz = [];
  if (son.length) son.forEach((v, i) => { const z = v.r === 'R' ? 1 : -1, y = v.r === 'R' ? -v.u : v.u, x = z * (V.x1 - 2.2 - d[0] / 2); linijos(C, x - d[0] / 2 - 0.8, y - 2.2, x + d[0] / 2 + 0.8, y + 2.2); if (d[0] + 4 < p.tarpatramis && maisa(i, 9) < 0.72) { vil.push([x, y, g, z > 0 ? 180 : 0]); klz(x - d[0] / 2, y - 1.25, x + d[0] / 2, y + 1.25); for (const a of [-0.3, 0.3]) for (const b of [-1, 1]) kel.push([x + a * d[0], y + b * 1.75, g, b > 0 ? -90 : 90]); } sp.push([-z * (V.x1 - 0.8), y, g, z > 0 ? 90 : -90]); if (vil.length && vil[vil.length - 1][1] === y && C.vartai.length) { const xv = x - z * (d[0] / 2 + 1.2); vz.push([xv, y - 1.1, g, 80]); (C.darbai ||= []).push([xv - z * 0.2, y + 0.4, z > 0 ? 0 : 180]); } });
  else for (let nv = 0; nv < p.navos; nv++) { const x = F.xs[nv] + p.tarpatramis / 2; for (let y = V.y0 + 8; y < V.y1 - 12; y += 13) for (const q of p.tarpatramis > 20 ? [-4, 4] : [0]) { vil.push([x + q, y, g, 90]); klz(x + q - 1.25, y - d[0] / 2, x + q + 1.25, y + d[0] / 2); } }
  kart('automobilis', 'sunkvezimis', vil, d, { medz: 'auto-balta' }); kart('iranga', 'stulpinis-keltuvas', kel, [0.9, 0.9, 2.4], { medz: 'dazai-raudoni', meta: { pav: 'Mobilus stulpinis keltuvas' } });
  kart('iranga', 'irankiu-vezimelis', vz, [1.1, 0.55, 1.0], { medz: 'dazai-raudoni', meta: { pav: 'Įrankių vežimėlis' } });
  kart('iranga', 'irankiu-spinta', sp.filter((s) => !C.isejimai.some((e) => Math.hypot(e.t[0] - s[0], e.t[1] - s[1]) < 2.8)), [2.4, 0.7, 2.0], { medz: 'dazai-raudoni' });
}
function sportas(C, klz, zona, kx) {
  const { S, p, g, V, kart, arka, F } = C, gyl = V.y1 - V.y0, H = (x) => arka ? F.arka.zc + Math.sqrt(Math.max(0, (F.arka.R - 0.9) ** 2 - x * x)) : 99;
  const trib = p.tarpatramis >= 32 ? 5 : 0, xe = p.navos > 1 ? p.tarpatramis / 2 - 1 : V.x1, naud = arka ? Math.min(xe, Math.max(4, xe - 3)) : xe - 0.6, pl = Math.min(20, 2 * (naud - trib) - 1.5), il = Math.min(40, gyl - 7), xcs = p.navos > 1 ? Array.from({ length: p.navos }, (_, i) => F.xs[i] + p.tarpatramis / 2) : [0], xc0 = xcs[0]; C.aiksteles = [];
  zona('sportas', 'Sporto salė', 'sportas', staciakampis(-kx, V.y0, kx, V.y1));
  xcs.forEach((xc, nv) => {                              // aikštė kiekviename tarpatramyje; gretimose puolama į priešingas puses
  const vk = nv % 2 ? -1 : 1;
  S.deti('danga', 'vidus', { kontura: staciakampis(xc - pl / 2 - 1.5, -il / 2 - 2, xc + pl / 2 + 1.5, il / 2 + 2), storis: 0.02, pos: [0, 0, g + 0.001], medz: 'sporto-danga', prie: 'zeme', meta: { dalis: 'sportinė danga' } });
  S.deze('zenklas', 'vidus', [xc, 0, g + 0.024], [pl, il, 0.004], { modelis: 'aiksteles-linijos', medz: 'dazai-kelio', prie: 'zeme', meta: { pav: 'Rankinio ir salės futbolo aikštė' } });
  kart('iranga', 'vartai-sportui', [[xc, -il / 2 - 0.5, g + 0.02, 0], [xc, il / 2 + 0.5, g + 0.02, 180]], [3, 1, 2], { medz: 'dazai-raudoni' });
  if (trib) for (const z of [-1, 1]) { const x = xc + z * (pl / 2 + 1.8 + 2.2); if (Math.abs(x - xc) + 2.4 > naud + 0.8 || H(Math.abs(x) + 2.2) < 4) continue; const l = Math.floor((il - 4) / 2 / 6) * 6; if (l < 6) continue; const t = []; for (const q of [-1, 1]) t.push([x, q * (l / 2 + 1), g + 0.001, 0]); kart('baldas', 'tribuna', t.map((q) => [...q.slice(0, 3), z > 0 ? 0 : 180]), [4, l, 2.4], { medz: 'baldas-pilkas', meta: { pav: 'Tribūna' }, sl: 'vidus' }); for (const q of t) klz(q[0] - 2, q[1] - l / 2, q[0] + 2, q[1] + l / 2);
    const zr = [[], [], []]; t.forEach((q, a) => { for (let e = 0; e < 5; e++) for (let i = 0; i < Math.floor((l - 0.8) / 0.6); i++) { const m = maisa(i * 11 + e * 131 + a * 977 + (z > 0 ? 7 : 0), 41); if (m < 0.34 + 0.12 * Math.sin(i * 0.45 + a * 2 + e)) zr[Math.floor(m * 97) % 3].push([q[0] + z * (-2 + (e + 0.5) * 0.8 + 0.12), q[1] - l / 2 + 0.7 + i * 0.6, g + 0.001 + (e + 1) * 2.4 * 0.144 + 0.42, z > 0 ? 180 : 0]); } });
    zr.forEach((q, i) => kart('zmogus', 'ziurovas', q, [0.7, 0.45, 0.9], { medz: 'zmogus', sl: 'vidus', prie: 'zeme', kabo: true, meta: { vaizdui: { nr: i } } })); }
  // rungtynės: puolimas prie tolimųjų vartų, teisėjas ir švieslentė
  const y0 = -il / 2, eile = (k, nr, tk, ext = {}) => kart('zmogus', 'zaidejas', tk.map(([u, d, a]) => [xc + vk * u * pl, vk * (y0 + d), g + 0.021, vk > 0 ? a : a + 180]), [0.6, 0.45, 1.84], { medz: 'zmogus', sl: 'vidus', meta: { vaizdui: { k, nr, ...ext } } }), d = Math.min(1, il / 40);
  eile(0, 0, [[-0.36, 9.5 * d, -70], [0.12, 11 * d, -95], [0.41, 6.5 * d, -150]], { bega: true }); eile(0, 1, [[-0.13, 10.5 * d, -85]], { kamuolys: true }); eile(0, 1, [[0.31, 9.8 * d, -120], [0.02, 7.6 * d, 90]]);
  eile(1, 0, [[-0.29, 7.4 * d, 80], [0.08, 8.2 * d, 95], [0.27, 7.3 * d, 100]]); eile(1, 1, [[-0.11, 8.3 * d, 90], [0.38, 5.2 * d, 40]], { bega: true }); eile(2, 0, [[0, 1.1, 90], [0, il - 1.2, -90]]); eile(3, 0, [[-0.47, 12.5 * d, -40], [0.46, 3 * d, 170]]);
  if (H(3.4) > 8.8 && p.aukstis > 8.8) kart('iranga', 'svieslente', [[xc, V.y0 + 0.5, g + 5.9]], [6.4, 0.3, 2.4], { medz: 'irenginys-tamsus', kabo: true, sl: 'vidus', prie: 'zeme', meta: { pav: 'Švieslentė' } });
  C.aiksteles.push({ x0: xc - pl / 2 - 1.5, x1: xc + pl / 2 + 1.5, y0: -il / 2 - 1.5, y1: il / 2 + 1.5 });
  });
  // žiūrėjimo vieta – aikštės kampas, nuo kurio artimiausias žaidėjas toliausiai (mažoje salėje teisėjas neužstoja kadro)
  const zs = C.zonos.find((q) => q.paskirtis === 'sportas'), zm = S.elementai.filter((e) => e.modelis === 'zaidejas').flatMap((e) => (e.kartoti || [[0, 0]]).map((k) => [e.pos[0] + k[0], e.pos[1] + k[1]]));
  if (zs) { const kv = [[1, -1], [-1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ a, b, is: [xc0 + a * (pl / 2 + 0.6), b > 0 ? Math.min(V.y1 - 1, il / 2 + 1.2) : Math.max(V.y0 + 1, -il / 2 - 1.2)] })).map((k) => ({ ...k, t: Math.min(...zm.map((q) => Math.hypot(q[0] - k.is[0], q[1] - k.is[1])), 5) })).sort((u, v) => v.t - u.t)[0];
    zs.kamera = { is: kv.is.map((v) => apv(v)), i: [apv(xc0 - kv.a * pl * 0.12), apv(-kv.b * il * 0.08)] }; }
}
function ukis(C, klz, zona, kx) {
  const { p, g, V, kart, F } = C; zona('technika', 'Technikos ir derliaus zona', 'ukis', staciakampis(-kx, V.y0, kx, V.y1));
  const t = [], r = []; for (let nv = 0; nv < p.navos; nv++) { const x = F.xs[nv] + p.tarpatramis / 2, pus = p.tarpatramis >= 26 ? [1, -1] : [1]; for (const zz of pus) { const q = zz * (p.tarpatramis / 2 - 3); for (let y = V.y0 + 6, i = zz < 0 ? 1 : 0; y < V.y1 - 6; y += 7, i++) { if (i % 2 === 0) { t.push([x + q, y, g, 90]); klz(x + q - 1.3, y - 2.6, x + q + 1.3, y + 2.6); } else for (let a = 0; a < 3; a++) { const yy = y - 1.6 + a * 1.6; r.push([x + q, yy, g], ...(p.aukstis > 4.4 && a < 2 ? [[x + q, yy + 0.8, g + 1.36]] : [])); klz(x + q - 0.75, yy - 0.75, x + q + 0.75, yy + 0.75); } } } }
  kart('automobilis', 'traktorius', t, MASINOS.traktorius.d, { medz: 'dazai-zali' }); kart('iranga', 'siaudu-ritinys', r, [1.5, 1.5, 1.5], { medz: 'siaudai' });
}
function zmones(C) {
  const { g, V, kart, kliutys, F, p } = C, t = []; const laisva = (x, y) => !(C.aiksteles || []).some((A) => x > A.x0 && x < A.x1 && y > A.y0 && y < A.y1) && kliutys.every((k) => k.z || x < k.x0 - 0.5 || x > k.x1 + 0.5 || y < k.y0 - 0.5 || y > k.y1 + 0.5);
  const n = Math.min(14, Math.max(3, Math.round((V.x1 - V.x0) * (V.y1 - V.y0) / 350))); for (let i = 0; i < n * 6 && t.length < n; i++) { const x = V.x0 + 3 + maisa(i, 21) * (V.x1 - V.x0 - 6), y = V.y0 + 3 + maisa(i, 22) * (V.y1 - V.y0 - 6); if (laisva(x, y) && F.xs.every((q) => Math.abs(q - x) > 0.8)) t.push([x, y, g, Math.round(maisa(i, 23) * 360)]); } void p;
  if (p.paskirtis === 'sportas') { for (let k = 0; k < 4; k++) kart('zmogus', 'zmogus', t.filter((_, i) => i % 4 === k), [0.5, 0.35, 1.68 + k * 0.04], { medz: 'zmogus', meta: { vaizdui: { nr: k * 3 + 1 } } }); return; }
  // darbuotojai su šalmais ir liemenėmis: dalis eina, dalis dirba prie įrangos
  const dirba = (C.darbai || []).slice(0, 10).map(([x, y, k]) => [x, y, g, k]).filter((q) => laisva(q[0], q[1])); for (let k = 0; k < 3; k++) kart('zmogus', 'darbuotojas', t.filter((_, i) => i % 3 === k), [0.5, 0.35, 1.72 + k * 0.05], { medz: 'zmogus', meta: { vaizdui: { nr: k, eina: true } } });
  for (let k = 0; k < 2; k++) kart('zmogus', 'darbuotojas', dirba.filter((_, i) => i % 2 === k), [0.5, 0.35, 1.74 + k * 0.06], { medz: 'zmogus', meta: { vaizdui: { nr: k + 1 } } });
}
