// Dangoraižio salių baldai ir įranga: registratūra, turniketai, laukiamasis, kavinė, restoranas, techninių aukštų įrenginiai, šviestuvai.
// Daiktas dedamas tik jei visas telpa patalpoje, neliečia kolonų, kitų daiktų ir neužstoja durų.
import { r3, remai, plotas, sankirta, krastinis } from './geom.js';

const stac = (c, d, kampas, pad = 0) => { const a = (kampas * Math.PI) / 180, hx = d[0] / 2 + pad, hy = d[1] / 2 + pad, co = Math.cos(a), si = Math.sin(a); return [[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy]].map(([x, y]) => [c[0] + x * co - y * si, c[1] + x * si + y * co]); };
const liecia = (p, q) => p.x0 < q.x1 && p.x1 > q.x0 && p.y0 < q.y1 && p.y1 > q.y0;      // gabaritai (remai)

export function dedykle({ iranga, durys, kolonos = [] }) {
  const uzimta = [], dz = durys.filter((d) => !d.atvira).map((d) => stac([(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2], [Math.abs(d.a[0] - d.b[0]) + 0.3, Math.abs(d.a[1] - d.b[1]) + 0.3], 0, 1.1)).map(remai), ko = kolonos.map((q) => stac(q, [(q[2] || 1) + 0.1, (q[2] || 1) + 0.1], 0)).map(remai), rb = new Map(), ribos = (q) => { let r = rb.get(q); if (!r) rb.set(q, (r = remai(q.k))); return r; };
  const telpa = (q, c, d, kampas, pad = 0.05) => { const s = stac(c, d, kampas, pad), r = remai(s), z = ribos(q); if (r.x0 < z.x0 - 0.01 || r.x1 > z.x1 + 0.01 || r.y0 < z.y0 - 0.01 || r.y1 > z.y1 + 0.01) return false; const l = (x) => liecia(x, r); return !ko.some(l) && !uzimta.some(l) && !dz.some(l) && sankirta(s, q.k) > plotas(s) - 0.02; };   // pigios patikros pirma
  const dek = (q, modelis, c, dydis, kampas = 0, { tarpas = 0, takas = 0, ...kt } = {}) => { if (!telpa(q, c, dydis, kampas, 0.05 + takas)) return false; uzimta.push(remai(stac(c, dydis, kampas, tarpas))); iranga.push({ modelis, c: c.map(r3), dydis, kampas, ...kt }); return true; };
  /** Tinklelis patalpoje nuo jos vidurio į kraštus. */
  const tinklelis = (q, sx, sy, f, iki = 200) => { const r = remai(q.k), nx = Math.floor(r.w / sx), ny = Math.floor(r.g / sy), T = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) T.push([r.x0 + (r.w - (nx - 1) * sx) / 2 + i * sx, r.y0 + (r.g - (ny - 1) * sy) / 2 + j * sy, i, j]); const vx = (nx - 1) / 2, vy = (ny - 1) / 2; T.sort((a, b) => Math.abs(a[2] - vx) * sx + Math.abs(a[3] - vy) * sy - Math.abs(b[2] - vx) * sx - Math.abs(b[3] - vy) * sy || a[2] - b[2] || a[3] - b[3]); let n = 0; for (const t of T) { if (n >= iki) break; if (f([t[0], t[1]], t[2], t[3])) n++; } return n; };
  /** Pirma laisva vieta iš sąrašo. */
  const pirma = (q, V, ...a) => V.some((c) => dek(q, c.modelis || a[0], c, ...a.slice(1)));
  return { dek, telpa, tinklelis, pirma };
}
const zona = (P, id) => P.find((q) => q.id === id);

/** Kabantys linijiniai šviestuvai virš salės. */
function sviestuvai(D, iranga, q, sx, sy, ilgis = 2.4, kampas = 0) { if (q) D.tinklelis(q, sx, sy, (c) => { const s = stac(c, [ilgis, 0.12], kampas); if (sankirta(s, q.k) < plotas(s) - 0.005) return false; iranga.push({ modelis: 'sviestuvas-linija', rusis: 'sviestuvas', medz: 'aliuminis', c: c.map(r3), dydis: [ilgis, 0.12, 0.4], kampas, nuoLubu: 0.4 }); return true; }); }

export function vestibiulioBaldai({ P, durys, iranga, br, kolonos }) {
  const D = dedykle({ iranga, durys, kolonos }), S = zona(P, 'salS'), V = zona(P, 'salV'), K = zona(P, 'salP'), cx = (br.x0 + br.x1) / 2, kv = (br.koridorius.y0 + br.koridorius.y1) / 2, sl = (n, z) => Array.from({ length: n }, (_, i) => (i % 2 ? 1 : -1) * Math.ceil(i / 2) * z);
  if (S) {
    const r = remai(S.k), g = r.y1 - br.y1; for (const dy of [2, 2.6]) if (g > 5 && D.pirma(S, sl(17, 1).map((d) => [cx + d, br.y1 + dy]), 'registratura', [5.4, 2.6, 2.4], 0, { tarpas: 1.4 })) break;
    if (g > 7) for (const y of [r.y1 - 3.4, r.y1 - 4.6, br.y1 + 3.2]) for (const zn of [-1, 1]) for (let x = 6.5; x < r.w / 2; x += 7.5) D.dek(S, 'sofu-grupe', [cx + zn * x, y], [3.4, 3.2, 0.8], 0, { tarpas: 1.2 });
    D.tinklelis(S, 4.5, 3.2, (c) => D.dek(S, 'vazonas', c, [0.8, 0.8, 2.3], 0, { tarpas: 0.6, takas: 0.8 }), 10); sviestuvai(D, iranga, S, 3.6, 2.8);
  }
  if (V) {                                                       // vartai skersai salės: už jų – liftų koridorius
    const y = kv + 3.4 < br.y1 - 0.8 ? kv + 3.4 : br.y1 - 0.9, xw = krastinis(V.k, y, 0.8), L = r3(br.x0 - 0.35 - xw - 0.35); 
    // vartai telpa tarp kolonų, likęs plotis – stiklo tvorelės, galinčios remtis į kolonas
    if (L > 3.2 && L < 26) viso: for (const n of [7, 6, 5, 4, 3]) for (const dy of [0, 0.8, 1.6, -0.6]) for (let x1 = br.x0 - 0.35; x1 - n * 0.95 - 0.16 > xw + 0.35; x1 -= 0.5) { const vL = n * 0.95 + 0.16; if (!D.dek(V, 'turniketai', [x1 - vL / 2, y + dy], [vL, 1.4, 1.1], 0, { tarpas: 1 })) continue; for (const [a, b] of [[xw + 0.35, x1 - vL], [x1, br.x0 - 0.25]]) if (b - a > 0.15) iranga.push({ modelis: 'stiklo-tvorele', c: [r3((a + b) / 2), r3(y + dy)], dydis: [r3(b - a), 0.06, 1.05], kampas: 0 }); break viso; }
    D.tinklelis(V, 5, 4.4, (c) => D.dek(V, 'sofu-grupe', c, [3.4, 3.2, 0.8], 90, { tarpas: 1, takas: 0.3 }), 4); sviestuvai(D, iranga, V, 3.6, 2.8);
  }
  if (K) kavine(D, iranga, K, br, cx);
  const pr = zona(P, 'prek'), ap = zona(P, 'aps'); if (pr) D.tinklelis(pr, 2.2, 1.9, (c) => D.dek(pr, 'padeklas', c, [1.2, 0.8, 1.4], 0, { takas: 0.2 }), 12); if (ap) D.tinklelis(ap, 4.6, 3.6, (c) => D.dek(ap, 'darbo-vietos-4', c, [3.2, 1.6, 1.1], 0, { takas: 0.5 }), 3);
}
function kavine(D, iranga, K, br, cx, sia = false) {
  const y = sia ? br.y1 + 1.6 : br.y0 - 1.6; D.pirma(K, [0, -2, 2, -4, 4, -6, 6].map((d) => [cx + d, y]), 'kavines-baras', [5, 2.4, 2.3], sia ? 0 : 180, { tarpas: 1.1 });
  D.tinklelis(K, 2.7, 2.7, (c) => D.dek(K, 'kavines-stalas', c, [1.7, 0.8, 0.75], 0, { tarpas: 0.3 }), 48); sviestuvai(D, iranga, K, 3.6, 2.8);
}
/** Apžvalgos aukštas: panoraminis restoranas ir sėdimos vietos palei stiklą; techninis – vėdinimo kameros ir siurblinės. */
export function atviroAukstoBaldai({ P, durys, iranga, br, kolonos, paskirtis }) {
  // techniniame aukšte nuo branduolio kampų iki fasado eina standumo santvaros – jų ruožai lieka laisvi
  const sant = []; if (paskirtis === 'techninis') for (let t = 0; t < 26; t++) for (const [x, y, dx, dy] of [[br.x0, br.y0, -1, 0], [br.x0, br.y1, -1, 0], [br.x1, br.y0, 1, 0], [br.x1, br.y1, 1, 0], [br.x0, br.y0, 0, -1], [br.x1, br.y0, 0, -1], [br.x0, br.y1, 0, 1], [br.x1, br.y1, 0, 1]]) sant.push([x + dx * t, y + dy * t]);
  const D = dedykle({ iranga, durys, kolonos: [...(kolonos || []), ...sant] }), cx = (br.x0 + br.x1) / 2;
  if (paskirtis === 'apzvalga') { const S = zona(P, 'salS'); if (S) kavine(D, iranga, S, br, cx, true); for (const id of ['salV', 'salR', 'salP']) { const q = zona(P, id); if (!q) continue; D.tinklelis(q, 5, 5, (c, i, j) => ((i + j) % 2 ? D.dek(q, 'vazonas', c, [0.8, 0.8, 2.3], 0, { takas: 0.6 }) : D.dek(q, 'sofu-grupe', c, [3.4, 3.2, 0.8], id === 'salP' ? 0 : 90, { takas: 0.4 })), 14); sviestuvai(D, iranga, q, 3.6, 2.8); } }
  if (paskirtis === 'techninis') for (const [id, k] of [['salV', 90], ['salR', 90], ['salP', 0], ['salS', 0]]) { const q = zona(P, id); if (!q) continue; const r = remai(q.k); D.tinklelis(q, k ? Math.max(3.4, r.w / Math.max(1, Math.floor(r.w / 4.2))) : 7.6, k ? 7.6 : 4.2, (c, i, j) => D.dek(q, (i + j) % 3 === 2 ? 'siurbline' : 'vedinimo-kamera', c, (i + j) % 3 === 2 ? [3, 1.8, 2] : [6, 2.2, 2.4], k, { takas: 0.45 }), 8); }
}
