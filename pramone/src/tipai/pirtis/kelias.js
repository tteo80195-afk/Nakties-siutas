// Lankytojo kelias plane: įėjimas → persirengimo → dušai → baseinas → pirtis → poilsis. Trumpiausias kelias (A*) pro duris, aplink baldus ir baseinus.
import { apv, centras, ribos, suk, viduje } from '../../vidus/geom.js';

const C = 0.4, UZRASAS = 5, LAUKE = 30, KLIUTYS = new Set(['baldas', 'iranga', 'suolas', 'krosnis', 'kolona', 'baseinas']);
const PIRTYS = ['sauna', 'garine', 'rusiska', 'hamamas', 'infra'];

function tinklas(zonos, elementai) {
  const Z = zonos.filter((z) => z.z === 0 && z.paskirtis !== 'laiptine'), R = ribos(Z.flatMap((z) => z.kontura)), x0 = R.x0 - 2, y0 = R.y0 - 2, W = Math.ceil((R.x1 - x0 + 3) / C), D = Math.ceil((R.y1 - y0 + 3) / C), zn = new Int16Array(W * D).fill(-1), kn = new Uint8Array(W * D).fill(1);
  const cx = (i) => x0 + (i + 0.5) * C, cy = (j) => y0 + (j + 0.5) * C, sr = (a, b, c, d, f) => { for (let j = Math.max(0, Math.floor((b - y0) / C)); j <= Math.min(D - 1, Math.floor((d - y0) / C)); j++) for (let i = Math.max(0, Math.floor((a - x0) / C)); i <= Math.min(W - 1, Math.floor((c - x0) / C)); i++) f(i, j, j * W + i); };
  Z.forEach((z, k) => { const r = ribos(z.kontura); sr(r.x0, r.y0, r.x1, r.y1, (i, j, q) => { if (zn[q] < 0 && viduje([cx(i), cy(j)], z.kontura)) zn[q] = k; }); });
  for (const e of elementai) {
    if (!KLIUTYS.has(e.rusis) || !e.pos || !e.dydis || (e.pos[2] || 0) > 1.6 || (e.pos[2] || 0) < -2.9 || e.sluoksnis === 'aplinka' && e.rusis !== 'baseinas') continue;
    for (const [dx = 0, dy = 0, dz = 0, kk = 0] of e.kartoti || [[0, 0, 0, 0]]) { if (dz > 1.6) continue; const k = (e.kampas || 0) + kk, a = e.dydis[0] / 2, b = e.dydis[1] / 2, m = Math.hypot(a, b) + 0.4, x = e.pos[0] + dx, y = e.pos[1] + dy; sr(x - m, y - m, x + m, y + m, (i, j, q) => { const [u, v] = suk([cx(i) - x, cy(j) - y], -k), t = Math.max(Math.abs(u) - a, Math.abs(v) - b); if (t < 0.05) kn[q] = 60; else if (t < 0.35) kn[q] = Math.max(kn[q], 5); }); }
  }
  for (let q = 0; q < W * D; q++) if (zn[q] < 0 || Z[zn[q]].lauke) kn[q] = Math.max(kn[q], LAUKE);   // lankytojas neina per lauką, jei galima viduje
  // Patalpų užrašai plane: kelias juos aplenkia (dydis – kaip „vaizdas/planas.js“, kai planas telpa į ~1100 px langą)
  const RV = ribos(zonos.filter((z) => z.z === 0).flatMap((z) => z.kontura)), u = Math.max(0.16, (RV.y1 - RV.y0) / 45, (RV.x1 - RV.x0) / 28);
  Z.forEach((z, k) => { const c = centras(z.kontura); if (!viduje(c, z.kontura)) return; const r = ribos(z.kontura), l = String(z.pav || '').length, n = Math.max(3, l * 0.56), st = r.d > r.w * 1.5 && n * u > r.w * 0.9, w = st ? r.d : r.w, h = st ? r.w : r.d, e = Math.min(u * 1.15, (w * 0.92) / n, h * 0.36), a = Math.max(l * 0.27, 2) * e + 0.15, b = e * 1.15 + 0.15;
    const [A, B] = st ? [b, a] : [a, b], y = c[1] + (st ? 0 : e * 0.2); sr(c[0] - A, y - B, c[0] + A, y + B, (i, j, q) => { if (zn[q] === k) kn[q] = Math.max(kn[q], UZRASAS); }); });
  for (let q = W; q < W * D - W; q++) if (zn[q] >= 0 && kn[q] < 3 && [q - 1, q + 1, q - W, q + W].some((v) => zn[v] !== zn[q])) kn[q] = 3;   // ne palei pat sieną
  const pereiti = new Map(), sk = zonos.reduce((s, z) => s + z.durys.length, 0); if (!sk) return null;
  Z.forEach((z, k) => { for (const d of z.durys) { const t = Z.findIndex((q) => q.id === d.i), rk = Math.min(k, t) + '|' + Math.max(k, t); (pereiti.get(rk) || pereiti.set(rk, []).get(rk)).push(d); } });
  const laisva = (p, q) => { const a = zn[p], b = zn[q]; if (a === b) return true; const X = (cx(p % W) + cx(q % W)) / 2, Y = (cy(Math.floor(p / W)) + cy(Math.floor(q / W))) / 2; return (pereiti.get(Math.min(a, b) + '|' + Math.max(a, b)) || []).some((d) => Math.hypot(d.pos[0] - X, d.pos[1] - Y) < Math.max(0.36, d.plotis / 2 - 0.12)); };
  const nr = ([x, y]) => Math.max(0, Math.min(D - 1, Math.floor((y - y0) / C))) * W + Math.max(0, Math.min(W - 1, Math.floor((x - x0) / C)));
  return { W, D, kn, zn, Z, laisva, nr, vt: (q) => [cx(q % W), cy(Math.floor(q / W))] };
}
function rask(T, nuo, iki) {                                          // A* su dvejetaine krūva
  const { W, D, kn, laisva } = T, s = T.nr(nuo), t = T.nr(iki), g = new Float32Array(W * D).fill(1e9), pr = new Int32Array(W * D).fill(-1), H = [], tx = t % W, ty = Math.floor(t / W), h = (q) => Math.hypot((q % W) - tx, Math.floor(q / W) - ty);
  const dek = (f, q) => { let i = H.push([f, q]) - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } };
  const im = () => { const v = H[0], e = H.pop(); if (H.length) { H[0] = e; let i = 0; for (;;) { let m = 2 * i + 1; if (m >= H.length) break; if (m + 1 < H.length && H[m + 1][0] < H[m][0]) m++; if (H[m][0] >= H[i][0]) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return v; };
  g[s] = 0; dek(h(s), s);
  while (H.length) { const [f, q] = im(); if (q === t) break; if (f > g[q] + h(q) + 1e-3) continue; const x = q % W, y = Math.floor(q / W);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= D) continue; const v = Y * W + X; if (!laisva(q, v) || (a && b && (!laisva(q, y * W + X) || !laisva(q, Y * W + x)))) continue; const n = g[q] + Math.hypot(a, b) * (kn[v] + kn[q]) / 2; if (n < g[v] - 1e-4) { g[v] = n; pr[v] = q; dek(n + h(v), v); } } }
  if (g[t] > 1e8) return null; const K = []; for (let q = t; q >= 0; q = pr[q]) K.push(q); return K.reverse();
}
// Ištiesinama: tarpiniai taškai, kuriuos galima apeiti tiesiai ir ne brangiau, išmetami
function tiesink(T, K) {
  const tiesu = (a, b) => { const [p, q] = [T.vt(a), T.vt(b)], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.15); let pr = a; for (let i = 1; i <= n; i++) { const v = T.nr([p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n]); if (T.kn[v] > 3 || !T.laisva(pr, v)) return false; pr = v; } return true; };
  const isv = [K[0]]; let i = 0; while (i < K.length - 1) { let j = Math.min(K.length - 1, i + 90); while (j > i + 1 && !tiesu(K[i], K[j])) j--; isv.push(K[j]); i = j; } return isv.map((q) => T.vt(q).map((v) => apv(v, 2)));
}

/** → { keliai: [{ id, pav, zona: 'sausa'|'slapia', aukstas, taskai }], stoteles: [{ nr, pav, aukstas, pos }], elementai } */
export function lankytojoKelias(zonos, baseinai, elementai, grupes) {
  const tuscia = { keliai: [], stoteles: [], elementai: [] }, z = (id) => zonos.find((q) => q.id === id), vs = z('vestibiulis'), iej = vs?.durys.find((d) => d.tipas === 'iejimas'); if (!iej) return tuscia;
  const T = tinklas(zonos, elementai); if (!T) return tuscia;
  // Stotelė patalpoje: laisviausias langelis šalia centro, bet ne ant patalpos pavadinimo; t0 – iš kur ateinama
  const viet = (q, t0) => {
    const k = T.Z.indexOf(q), c = centras(q.kontura), r = ribos(q.kontura), aukst = r.d > r.w * 1.5, C2 = aukst ? [[c[0] - r.w * 0.32, c[1]], [c[0] + r.w * 0.32, c[1]]] : [[c[0], c[1] - Math.max(0.9, r.d * 0.3)], [c[0], c[1] + Math.max(0.9, r.d * 0.3)]], tk = t0 && Math.hypot(C2[1][0] - t0[0], C2[1][1] - t0[1]) < Math.hypot(C2[0][0] - t0[0], C2[0][1] - t0[1]) ? C2[1] : C2[0];
    let g = null, gv = 1e9; for (let i = 0; i < T.zn.length; i++) if (T.zn[i] === k && T.kn[i] < 60) { const p = T.vt(i), v = Math.hypot(p[0] - tk[0], p[1] - tk[1]) + T.kn[i] * 0.25; if (v < gv) { gv = v; g = p; } } return g || c;
  };
  const keliai = [], stoteles = [], AUK = 'a1', ded = (id, pav, zona, nuo, iki) => { const K = rask(T, nuo, iki); if (K && K.length > 1) keliai.push({ id, pav, zona, aukstas: AUK, taskai: tiesink(T, K) }); return !!K; }, st = (nr, pav, pos) => stoteles.push({ nr, pav, aukstas: AUK, pos: pos.map((v) => apv(v, 2)) });
  const v0 = [iej.pos[0], iej.pos[1] + 1.2], b = baseinai.filter((q) => !q.lauke && T.Z.some((x) => x.id === q.r)).sort((p, q) => q.w * q.d - p.w * p.d)[0], pirtis = zonos.find((q) => PIRTYS.includes(q.paskirtis) && q.z === 0 && q.durys.length), pois = z('poilsis') || z('baras'); st(1, 'Įėjimas', v0);
  let g0 = null; for (const [g, pav] of grupes) {
    const ps = z(`pers-${g}`), ds = z(`dus-${g}`); if (!ps || !ds) continue; const a = viet(ps, v0), d = viet(ds, a), kas = pav.toLowerCase(); ded(`kelias-${g}-1`, `Į persirengimo (${kas})`, 'sausa', v0, a); st(2, 'Persirengimo', a); ded(`kelias-${g}-2`, `Į dušus (${kas})`, 'slapia', a, d); st(3, 'Dušai', d);
    const sl = b ? null : z('sale') || z('galerija') || pirtis, t = b ? baseinoKrastas(T, b, d) : sl ? viet(sl, d) : null; if (t) { if (ded(`kelias-${g}-3`, b ? `Į baseiną (${kas})` : `Į pirtis (${kas})`, 'slapia', d, t) && !g0) g0 = t; }
  }
  if (g0) { if (b) st(4, 'Baseinas', g0); let n = g0; if (pirtis) { const q = viet(pirtis, n); if (ded('kelias-pirtis', 'Į pirtį', 'slapia', n, q)) { st(5, 'Pirtis', q); n = q; } } if (pois) { const q = viet(pois, n); if (ded('kelias-poilsis', 'Į poilsį', 'slapia', n, q)) st(6, 'Poilsis', q); } }
  // Rodyklės grindyse: matomos plane ir 3D – mažos įleistos metalinės žymos
  const el = [], uz = []; for (const zona of ['sausa', 'slapia']) { const V = [];
    for (const k of keliai) if (k.zona === zona) { let liko = 1.2; for (let i = 1; i < k.taskai.length; i++) { const [p, q] = [k.taskai[i - 1], k.taskai[i]], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.01) continue; let s = liko; for (; s < L - 0.25; s += 2) { const x = p[0] + ((q[0] - p[0]) * s) / L, y = p[1] + ((q[1] - p[1]) * s) / L, c = T.nr([x, y]); if (s < 0.25 || T.kn[c] > 5 || uz.some((u) => Math.hypot(u[0] - x, u[1] - y) < 1.1)) continue; uz.push([x, y]); V.push([x, y, (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI]); } liko = Math.max(0.3, s - L); } }
    if (!V.length) continue; const [x, y, k0] = V[0], F = [[-0.08, -0.12], [-0.035, -0.12], [0.075, 0], [-0.035, 0.12], [-0.08, 0.12], [0.03, 0]].map((q) => suk(q, k0)).map((q) => [apv(q[0] + x), apv(q[1] + y)]);
    el.push({ id: `kelio-zymos-${zona}`, rusis: 'zenklas', aukstas: AUK, sluoksnis: 'vidus', pos: [apv(x), apv(y), 0.031], dydis: [0.24, 0.24, 0.005], kampas: 0, kontura: F, storis: 0.005, medz: 'v-metalas', kartoti: V.map((q) => [apv(q[0] - x), apv(q[1] - y), 0, apv(q[2] - k0, 1)]), meta: { kelias: zona } }); }
  return { keliai, stoteles, elementai: el };
}
function baseinoKrastas(T, b, nuo) { let g = null, gv = 1e9; const k = T.Z.findIndex((q) => q.id === b.r); for (let i = 0; i < T.zn.length; i++) { if (T.zn[i] !== k || T.kn[i] >= 60) continue; const p = T.vt(i), dx = Math.max(0, Math.abs(p[0] - b.x) - b.w / 2), dy = Math.max(0, Math.abs(p[1] - b.y) - b.d / 2), t = Math.hypot(dx, dy); if (t > 0.95) continue; const v = Math.hypot(p[0] - nuo[0], p[1] - nuo[1]); if (v < gv) { gv = v; g = p; } } return g; }
