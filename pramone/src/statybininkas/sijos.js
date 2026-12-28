// Sijos vieta modelyje: tikras tarpatramis išilgai ašies ir perdangos juosta, kurią ji neša (iki gretimų sijų ir sienų), bet kokiu kampu.
import { ikiAtkarpos, staciakampis, viduje } from './geom.js';
const PRIE = 0.35; // m, kiek atramos kraštas gali būti nuo sijos ašies

/** Plane tiesios sijos (ir dvišlaitės) ar santvaros strypo ašys visiems pakartojimams: [{ a, b, z (viršus), h, L }]. Lenktiems keliams – null. */
export function asys(e) {
  if (!e.kelias && !(e.pos && e.dydis)) return null;
  if (e.kelias) { const p = e.kelias[0], q = e.kelias.at(-1), il = Math.hypot(q[0] - p[0], q[1] - p[1]); if (il < 0.5 || Math.abs((q[2] || 0) - (p[2] || 0)) > 0.3 * il || e.kelias.some((c) => ikiAtkarpos(c, p, q) > 0.3 || Math.abs((c[2] || 0) - (p[2] || 0)) > 0.15 * il + 0.3 * il * (e.kelias.length === 2))) return null; } // arka ar lenkta plane – ne sija
  return (e.kartoti || [[0, 0, 0]]).map(([dx = 0, dy = 0, dz = 0, kk = 0]) => {
    let a, b, z, h; if (e.kelias) { [a, b] = [e.kelias[0], e.kelias.at(-1)].map((p) => [p[0] + dx, p[1] + dy]); z = Math.max(...e.kelias.map((p) => p[2] || 0)) + dz; h = e.dydis?.[1] || 0.3; }
    else { const [X, Y, H] = e.dydis, q = staciakampis(e.pos[0] + dx, e.pos[1] + dy, X, Y, (e.kampas || 0) + kk), v = (i, j) => [(q[i][0] + q[j][0]) / 2, (q[i][1] + q[j][1]) / 2]; [a, b] = X >= Y ? [v(0, 3), v(1, 2)] : [v(0, 1), v(3, 2)]; z = e.pos[2] + dz + H; h = H; }
    return { e, a, b, z, h, L: Math.hypot(b[0] - a[0], b[1] - a[1]) };
  });
}

/**
 * @param sijos  visos sijos ir santvaros
 * @returns (ašis, atramos V po ja, aukšto kontūrai) → { L – didžiausias tarpas tarp atramų, s – lygiavertis juostos plotis (su į siją įremtomis skersinėmis sijomis), kras }
 */
export function sijuVieta(sijos) {
  const pagalZ = new Map(); for (const e of sijos) for (const s of asys(e) || []) { const k = Math.round(s.z * 2); (pagalZ.get(k) || pagalZ.set(k, []).get(k)).push(s); }
  const gretimos = (z) => { const k = Math.round(z * 2); return [k - 1, k, k + 1].flatMap((x) => pagalZ.get(x) || []); }, kes = new Map();
  const vieta = (s, V, ks, pilna = true) => {
    const G = gretimos(s.z), key = [s.a, s.b].flat().map((x) => Math.round(x * 20)).join() + `|${Math.round(s.h * 50)}|${V.length}|${G.length}|${ks.length}|${ks[0]?.[0]?.map((x) => Math.round(x * 5)).join() || ''}|${pilna}`; if (kes.has(key)) return kes.get(key);
    const { a, b, L } = s, t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], T = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], vid = T(0.5);
    const lyg = (g) => Math.abs((g.b[0] - g.a[0]) * t[0] + (g.b[1] - g.a[1]) * t[1]) > 0.94 * g.L, tolis = (g, r) => Math.hypot((g.a[0] + g.b[0]) / 2 - vid[0], (g.a[1] + g.b[1]) / 2 - vid[1]) < (L + g.L) / 2 + r;
    // tarpatramis: kas 0,25 m tikrinama, ar po sija yra kolona, siena arba aukštesnė skersinė sija; galai laikomi atremtais
    const arti = V.filter((v) => Math.hypot(v.x - vid[0], v.y - vid[1]) < L / 2 + (v.rus === 's' ? v.s.L / 2 : 0) + 1.5), aukst = (g, h) => g.e.rusis === 'santvara' || g.h > h * 1.2, sker = G.filter((g) => g.e !== s.e && !lyg(g) && tolis(g, 1));
    const remia = (p) => arti.some((v) => (v.rus === 'k' ? Math.hypot(v.x - p[0], v.y - p[1]) < Math.max(v.c.bx, v.c.by) / 2 + PRIE : ikiAtkarpos(p, v.P1, v.P2) < v.s.t / 2 + 0.1)), dides = sker.filter((g) => aukst(g, s.h));
    const n = Math.max(4, Math.ceil(L / 0.25)); let pr = 0, did = 0, u0 = 0; for (let i = 1; i <= n; i++) { const p = T(i / n); if (i === n || remia(p) || dides.some((g) => ikiAtkarpos(p, g.a, g.b) < 0.15)) { if (i - pr > did) { did = i - pr; u0 = pr / n; } pr = i; } }
    const Lef = did / n * L, uv = u0 + did / n / 2;
    // juosta: kol perdangos taškui ši sija yra artimiausia atrama (toliau jį laiko kita sija, siena ar kolona) arba kol baigiasi perdanga
    const kiti = [...G.filter((g) => (g.e.rusis === 'sija' || g.e.rusis === 'santvara') && !(Math.abs(g.a[0] - a[0]) + Math.abs(g.a[1] - a[1]) + Math.abs(g.b[0] - b[0]) + Math.abs(g.b[1] - b[1]) < 0.05)).filter((g) => tolis(g, 25)).map((g) => [g.a, g.b]), ...V.map((v) => (v.rus === 'k' ? [[v.x, v.y], [v.x, v.y]] : [v.P1, v.P2]))];
    const J = {}; let kras = false; for (const z of [1, -1]) { let r = 0; for (const d of [-0.2, 0, 0.2]) { const p = T(uv + d * Lef / L); let D = 0; for (let x = 0.3; x < 15; x += 0.3) { const q = [p[0] - t[1] * z * x, p[1] + t[0] * z * x]; if ((ks.length && !ks.some((k) => viduje(q, k))) || kiti.some(([A, B]) => ikiAtkarpos(q, A, B) < x - 0.05)) break; D = x; } r += D / 3; } if (r < 0.9) kras = true; J[z] = r; }
    if (kras) for (const z of [1, -1]) J[z] = Math.min(J[z], Lef / 2); const S = { 1: 0, [-1]: 0 }, jg = { 1: [], [-1]: [] };
    // skersinės sijos, įremtos į šią (ne ties kolona): jų reakcija – sutelkta jėga, didžiausias jų momentas viename pjūvyje M perskaičiuojamas į lygiavertę juostą 8·M/L²; toje pusėje ji pakeičia tiesioginę juostą, nes jau apima visą plotą
    if (pilna) for (const g of sker) { if (g.e.rusis !== 'sija') continue; for (const [gal, kitas] of [[g.a, g.b], [g.b, g.a]]) { const x = (gal[0] - a[0]) * t[0] + (gal[1] - a[1]) * t[1] - u0 * L; if (x < 0.4 || x > Lef - 0.4 || ikiAtkarpos(gal, a, b) > 0.45 || ikiAtkarpos(kitas, a, b) < 0.6 || V.some((v) => (v.rus === 'k' ? Math.hypot(v.x - gal[0], v.y - gal[1]) < 0.6 : ikiAtkarpos(gal, v.P1, v.P2) < v.s.t / 2 + 0.15))) continue; const o = vieta(g, V, ks, false); jg[(kitas[1] - a[1]) * t[0] - (kitas[0] - a[0]) * t[1] > 0 ? 1 : -1].push([x, o.s * Math.min(o.L, g.L) / 2]); } }
    for (const z of [1, -1]) for (const [c] of jg[z]) S[z] = Math.max(S[z], jg[z].reduce((m, [x, P]) => m + P * Math.min(x * (Lef - c), c * (Lef - x)) / Lef, 0) * 8 / Lef ** 2);
    const o = { L: Lef, s: Math.max(0.3, Math.max(J[1], S[1]) + Math.max(J[-1], S[-1])), kras }; kes.set(key, o); return o;
  };
  return vieta;
}
