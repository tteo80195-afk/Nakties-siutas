// Perdavimo sijos ir santvaros: kolona ar siena, po kuria nėra atramos, bet yra santvara ar sija, atiduoda apkrovą jos atramoms.
import { ikiAtkarpos, staciakampis } from './geom.js';
import { profilis } from './profiliai.js';
const ats = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function perdavimas(el, kol = []) {
  const seg = [];
  for (const e of el) { if ((e.rusis !== 'santvara' && e.rusis !== 'sija') || e.sluoksnis === 'aplinka') continue; if (!e.kelias && !(e.pos && e.dydis)) continue;
    for (const [dx = 0, dy = 0, dz = 0, kk = 0] of e.kartoti || [[0, 0, 0]]) {
      let t; if (e.kelias) t = e.kelias.map((p) => [p[0] + dx, p[1] + dy, (p[2] || 0) + dz]); else { const q = staciakampis(e.pos[0] + dx, e.pos[1] + dy, e.dydis[0], e.dydis[1], (e.kampas || 0) + kk), v = (a, b) => [(q[a][0] + q[b][0]) / 2, (q[a][1] + q[b][1]) / 2, e.pos[2] + dz + e.dydis[2]]; t = e.dydis[0] >= e.dydis[1] ? [v(0, 3), v(1, 2)] : [v(0, 1), v(3, 2)]; }
      for (let i = 1; i < t.length; i++) seg.push({ e, a: t[i - 1], b: t[i], h: e.kelias ? 0 : e.dydis[2] }); } }
  // santvaros strypai, sueinantys į vieną mazgą, – viena santvara; sija – atskira
  const tv = seg.map((_, i) => i), rask = (i) => { while (tv[i] !== i) i = tv[i] = tv[tv[i]]; return i; }, mazgai = new Map();
  seg.forEach((s, i) => { if (s.e.rusis !== 'santvara') return; for (const p of [s.a, s.b]) { const x = Math.round(p[0] / 0.4), y = Math.round(p[1] / 0.4), z = Math.round(p[2] / 1); for (let ix = x - 1; ix <= x + 1; ix++) for (let iy = y - 1; iy <= y + 1; iy++) for (let iz = z - 1; iz <= z + 1; iz++) { const j = mazgai.get(`${ix}|${iy}|${iz}`); if (j != null) tv[rask(i)] = rask(j); } mazgai.set(`${x}|${y}|${z}`, i); } });
  const kp = new Map(); seg.forEach((s, i) => { const k = rask(i), g = kp.get(k) || { seg: [], z0: 1e9, z1: -1e9, atr: new Map(), P: 0, santvara: s.e.rusis === 'santvara' }; g.seg.push(s); g.z0 = Math.min(g.z0, s.a[2] - s.h, s.b[2] - s.h); g.z1 = Math.max(g.z1, s.a[2], s.b[2]); kp.set(k, g); });
  const G = [...kp.values()];
  const iki = (p, w) => (w.rus === 'k' ? ats(p, [w.x, w.y]) : ikiAtkarpos(p, w.P1, w.P2));
  /** Kur keliauja jėga iš taško p, kurio apačia z: { g, r: [[atrama, dalis, petys]] } arba null. V – žemesnio aukšto atramos. */
  function kelias(p, z, V) {
    let b = null, bd = 0.8; for (const g of G) { if (z < g.z0 - 0.7 || z > g.z1 + 0.7) continue; for (const s of g.seg) { const d = ikiAtkarpos(p, s.a, s.b); if (d < bd - 1e-6) { bd = d; b = g; } } } if (!b) return null;
    if (b.santvara) { b.sch ??= schema(b, V, iki, kol) || 0; if (!b.sch) return null; const j = b.sch.mazgas(p, b.z0 + 0.6), r = b.sch.reakcijos(j); return r && { g: b, j, r }; }
    const s = b.seg[0], at = V.filter((w) => (w.rus === 'k' ? ikiAtkarpos([w.x, w.y], s.a, s.b) : Math.min(ikiAtkarpos(s.a, w.P1, w.P2), ikiAtkarpos(s.b, w.P1, w.P2))) < 0.8), L = ats(s.a, s.b), t = Math.max(0, Math.min(L, ((p[0] - s.a[0]) * (s.b[0] - s.a[0]) + (p[1] - s.a[1]) * (s.b[1] - s.a[1])) / L));
    // sija: atramos – artimiausios jos galams; jei prie vieno galo atramos nėra, sija nelaiko
    const galas = (g) => at.map((w) => [w, iki(g, w)]).sort((x, y) => x[1] - y[1])[0], A = galas(s.a), B = galas(s.b); if (!A || !B || A[0] === B[0] || A[1] > 0.8 || B[1] > 0.8) return null;
    return { g: b, r: [[A[0], 1 - t / L, t], [B[0], t / L, L - t]] };
  }
  /** Užrašo perduodamą skaičiuotinę jėgą (kN): iš jos vėliau tikrinama pati sija ar santvara. */
  function pridek(t, N) { t.g.P += N; t.g.n = (t.g.n || 0) + 1; if (t.g.santvara) { t.g.sch.apkrauk(t.j, N); return; } for (const [w, d, l] of t.r) { const q = t.g.atr.get(w) || { V: 0, M: 0 }; q.V += N * d; q.M += N * d * l; t.g.atr.set(w, q); } }
  return { kelias, pridek, grupes: () => G.filter((g) => g.P > 0) };
}
/** Erdvinė lankstinė santvara (standumų metodas). Horizontaliai mazgus laiko tik 1 % standumo spyruoklės – juostos dirba visa jėga, perdangos disko pagalba neįskaitoma. */
function schema(g, V, iki, kol) {
  const M = [], mz = (p) => { let i = M.findIndex((q) => ats(q, p) < 0.45 && Math.abs(q[2] - p[2]) < 0.6); if (i < 0) i = M.push([...p]) - 1; return i; };
  const S = g.seg.map((s) => ({ s, i: mz(s.a), j: mz(s.b) })).filter((x) => x.i !== x.j).map((x) => { const a = M[x.i], b = M[x.j], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), pr = x.s.e.profilis ? profilis(x.s.e.profilis) : null; return { ...x, L, pr, k: 210e6 * (pr ? pr.A / 1e6 : 0.01) / L, c: [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L], N: 0 }; });
  // statramsčius atstoja kolonos, stovinčios santvaros mazguose
  M.forEach((a, i) => M.forEach((b, j) => { if (j <= i || ats(a, b) > 0.5 || Math.abs(a[2] - b[2]) < 1) return; const zv = (a[2] + b[2]) / 2, c = kol.find((c) => c.a[2] < zv && c.b[2] > zv && ats(c.a, a) < 0.6); if (!c) return; const L = Math.abs(a[2] - b[2]); S.push({ s: null, i, j, L, pr: null, k: 30e6 * (c.mt === 'plienas' && c.pr ? c.pr.A / 1e6 * 7 : c.bx * c.by * 0.785) / L, c: [0, 0, Math.sign(b[2] - a[2])], N: 0 }); }));
  const n = M.length * 3; if (n < 9 || n > 900) return null; const at = new Map(), zv = g.z0 + 0.6; // atrama – artimiausias apatinis mazgas
  for (const w of V) { let b = -1, bd = 3.7; if (!g.seg.some((s) => (w.rus === 'k' ? ikiAtkarpos([w.x, w.y], s.a, s.b) < 1.2 : Math.min(iki(s.a, w), iki(s.b, w)) < 1.2))) continue; M.forEach((p, i) => { if (p[2] > zv) return; const d = iki(p, w); if (d < bd) { bd = d; b = i; } }); if (b >= 0 && (!at.has(b) || at.get(b)[1] > bd)) at.set(b, [w, bd]); } if (at.size < 2) return null;
  { const T = [...at.keys()].map((i) => M[i]); let a = T[0], b = T[1]; for (const p of T) for (const q of T) if (ats(p, q) > ats(a, b)) { a = p; b = q; } const L = ats(a, b) || 1, nuo = (p) => ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / L, ruoz = (t) => Math.max(...t.map(nuo)) - Math.min(...t.map(nuo)); if (ruoz(M) > 5 && ruoz(T) < 2) return null; } // visos atramos vienoje linijoje, o santvara eina per visą perimetrą – ji virstų
  const K = Array.from({ length: n }, () => new Float64Array(n)); let kv = 0; for (const s of S) { kv += s.k / S.length; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const q = s.k * s.c[a] * s.c[b], I = s.i * 3, J = s.j * 3; K[I + a][I + b] += q; K[J + a][J + b] += q; K[I + a][J + b] -= q; K[J + a][I + b] -= q; } }
  const kA = kv * 1e4; for (let i = 0; i < M.length; i++) { K[i * 3][i * 3] += kv * 0.01; K[i * 3 + 1][i * 3 + 1] += kv * 0.01; K[i * 3 + 2][i * 3 + 2] += at.has(i) ? kA : kv * 1e-7; }
  for (let j = 0; j < n; j++) { for (let k = 0; k < j; k++) { const q = K[j][k]; if (q) for (let i = j; i < n; i++) K[i][j] -= K[i][k] * q; } const d = Math.sqrt(Math.max(K[j][j], 1e-9)); for (let i = j; i < n; i++) K[i][j] /= d; }
  const kes = new Map(), spresk = (j) => { let u = kes.get(j); if (u) return u; u = new Float64Array(n); u[j * 3 + 2] = -1; for (let i = 0; i < n; i++) { for (let k = 0; k < i; k++) u[i] -= K[i][k] * u[k]; u[i] /= K[i][i]; } for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) u[i] -= K[k][i] * u[k]; u[i] /= K[i][i]; } kes.set(j, u); return u; };
  return { S, atramu: at.size,
    mazgas: (p, z) => { let b = 0, bd = 1e9; M.forEach((q, i) => { const d = ats(p, q) + (q[2] > z ? 0.5 : 0); if (d < bd) { bd = d; b = i; } }); return b; },
    reakcijos: (j) => { const u = spresk(j), r = [...at].map(([i, [w]]) => [w, -u[i * 3 + 2] * kA]), sum = r.reduce((a, x) => a + x[1], 0); return sum > 0.9 && r.every((x) => Math.abs(x[1]) < 2) /* daugiau – santvara remiasi tik vienoje pusėje ir virstų */ ? r.map(([w, d]) => [w, d / sum]).filter((x) => Math.abs(x[1]) > 0.002) : null; },
    apkrauk: (j, P) => { const u = spresk(j); for (const s of S) { let e = 0; for (let a = 0; a < 3; a++) e += (u[s.j * 3 + a] - u[s.i * 3 + a]) * s.c[a]; s.N += s.k * e * P; } } };
}
