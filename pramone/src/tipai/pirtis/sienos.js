// Sienos iš patalpų kontūrų: bendras kraštas – pertvara, vienišas – išorinė siena. Angos dedamos pagal jungtis ir langų taisykles.
import { RAD, apv, viduje } from '../../vidus/geom.js';

// Kraštinės atkarpos: [{ p0, p1, L, u, n, a, b }] – a kairėje (viduje), b dešinėje; n – normalė iš a į b (išorę)
export function atkarpos(pat) {
  const lin = new Map();
  for (const r of pat) r.poly.forEach((p, i) => {
    const q = r.poly[(i + 1) % r.poly.length]; let dx = q[0] - p[0], dy = q[1] - p[1]; const L = Math.hypot(dx, dy); if (L < 0.02) return; dx /= L; dy /= L;
    const sg = dx < -1e-6 || (Math.abs(dx) <= 1e-6 && dy < 0) ? -1 : 1, u = [dx * sg, dy * sg], c = -u[1] * p[0] + u[0] * p[1], k = Math.atan2(u[1], u[0]) / RAD;
    let g = null; for (const l of lin.get(Math.round(k * 2)) || []) if (Math.abs(l.c - c) < 0.02 && Math.abs(l.k - k) < 0.2) { g = l; break; }
    if (!g) { g = { u, c, k, d: [] }; const kk = Math.round(k * 2); (lin.get(kk) || lin.set(kk, []).get(kk)).push(g); }
    const t0 = p[0] * g.u[0] + p[1] * g.u[1], t1 = q[0] * g.u[0] + q[1] * g.u[1]; g.d.push({ r, a: Math.min(t0, t1), b: Math.max(t0, t1), s: sg });
  });
  const isv = [];
  for (const l of [...lin.values()].flat()) {
    const T = [...new Set(l.d.flatMap((d) => [d.a, d.b]).map((v) => Math.round(v * 1000) / 1000))].sort((a, b) => a - b).filter((v, i, A) => !i || v - A[i - 1] > 0.015); let pr = null;
    for (let i = 0; i + 1 < T.length; i++) {
      const m = (T[i] + T[i + 1]) / 2, k = l.d.filter((d) => d.a < m && d.b > m); if (!k.length) { pr = null; continue; }
      // kontūrai teigiami (prieš laikrodį plano ašyse x,y), todėl patalpa – krašto kairėje pusėje
      const kair = k.find((d) => d.s > 0)?.r || null, des = k.find((d) => d.s < 0)?.r || null;
      if (pr && pr.kair === kair && pr.des === des) pr.t1 = T[i + 1]; else isv.push((pr = { l, t0: T[i], t1: T[i + 1], kair, des }));
    }
  }
  const tsk = (l, t) => [apv(l.u[0] * t - l.u[1] * l.c), apv(l.u[1] * t + l.u[0] * l.c)];
  return isv.map(({ l, t0, t1, kair, des }) => {
    let [A, B, f] = [kair, des, 1]; if (!A || (A.lauke && B && !B.lauke)) [A, B, f] = [des, kair, -1];
    const p0 = tsk(l, f > 0 ? t0 : t1), p1 = tsk(l, f > 0 ? t1 : t0), u = [l.u[0] * f, l.u[1] * f];
    return { p0, p1, L: t1 - t0, u, n: [u[1], -u[0]], a: A, b: B, k: Math.atan2(u[1], u[0]) / RAD, angos: [] };
  }).filter((s) => !(s.a.lauke));
}

const DURYS = { undefined: [1.0, 2.1], iejimas: [2.0, 2.4], terasa: [1.8, 2.4], anga: [2.4, 2.6], avarinis: [1.2, 2.1], gaisr: [1.1, 2.1], stikl: [1.0, 2.1], sauna: [0.9, 2.05], tarnyb: [1.4, 2.1] };
const isorine = (s) => !s.b || s.b.lauke;
function laisvas(s, w, kur) {                                        // artimiausia kur vieta, kur telpa anga w
  // Išorinėje sienoje prie angos lieka bent 0,5 m tarpulangis – jis laiko perdangą; jei netelpa – 0,2 m
  for (const [kr, tp] of isorine(s) ? [[0.5, 0.5], [0.2, 0.3]] : [[0.2, 0.3]]) {
    const T = []; for (let t = w / 2 + kr; t <= s.L - w / 2 - kr + 1e-9; t += 0.1) T.push(t);
    T.sort((a, b) => Math.abs(a - kur) - Math.abs(b - kur)); const g = T.find((t) => (s.kraigas === undefined || Math.abs(s.kraigas - t) >= w / 2 + 0.12) /* kraigo statramstis angoje nestovi */ && s.angos.every((o) => Math.abs(o.t - t) >= (o.w + w) / 2 + tp)); if (g !== undefined) return g;
  }
}
// Kraigo statramstis (s.kraigas – jo vieta sienoje): durys ir langai jo aplenkia
const salin = (s, w, t) => { const g = s.kraigas; if (g === undefined || Math.abs(t - g) >= w / 2 + 0.3) return t; const v = [g - w / 2 - 0.3, g + w / 2 + 0.3].filter((q) => q > w / 2 + 0.15 && q < s.L - w / 2 - 0.15); return v.length ? v.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a)) : t; };
/** Pažymi sienas, kertančias dvišlaičio stogo kraigo liniją (vieno namo forma) */
export function kraigoVietos(at, st) {
  const X = st[2] - st[0] >= st[3] - st[1], j = X ? 1 : 0, c = (st[j] + st[j + 2]) / 2;
  for (const s of at) if (Math.abs(s.u[j]) > 0.9) { const t = (c - s.p0[j]) / s.u[j]; if (t > -0.01 && t < s.L + 0.01) s.kraigas = Math.max(0, Math.min(s.L, t)); }
}
export function durys(at, jungtys) {
  const truksta = [], naud = new Map();
  jungtys.forEach(([a, b, tipas], i) => {
    if (tipas === 'atvira') return; let [w, h] = DURYS[tipas]; let k;
    if (b === 'lauke') {
      k = at.filter((s) => s.a.id === a && isorine(s) && s.L >= w + 0.4 && !s.b?.uzdaras);
      const bal = (s) => (tipas === 'iejimas' ? s.n[1] * 100 : tipas === 'terasa' ? (a === 'kavine' ? s.n[1] * 40 : s.b?.id === 'terasa' ? 60 : -s.n[1] * 20) : tipas === 'tarnyb' ? -Math.abs(s.n[1]) * 5 : 0) + Math.min(s.L, 12) - (naud.get(s) || 0) * (tipas === 'terasa' ? 45 : 5);
      k.sort((p, q) => bal(q) - bal(p));
      if (tipas === 'avarinis') k.sort((p, q) => Math.round(Math.abs(q.n[0]) - Math.abs(p.n[0])) || q.L - p.L);
    } else k = at.filter((s) => (s.a.id === a && s.b?.id === b) || (s.a.id === b && s.b?.id === a)).sort((p, q) => q.L - p.L);
    if (tipas === 'sauna' && k[0]) { const r = [k[0].a, k[0].b].find((q) => q.id === a), c = r.poly.reduce((q, v) => [q[0] + v[0] / r.poly.length, q[1] + v[1] / r.poly.length], [0, 0]), tol = (s) => Math.max(...[s.p0, s.p1].map((q) => Math.hypot(q[0] - c[0], q[1] - c[1]))); if (k.length > 1) k.sort((p, q) => (Math.abs(p.L - q.L) > 0.3 ? q.L - p.L : tol(q) - tol(p))); for (const s of k) s.gal = Math.hypot(s.p0[0] - c[0], s.p0[1] - c[1]) > Math.hypot(s.p1[0] - c[0], s.p1[1] - c[1]) - 0.05 ? w / 2 + 0.25 : s.L - w / 2 - 0.25; }
    if (tipas === 'anga' && k[0]) w = Math.min(k[0].L - 0.5, k[0].L > 9 ? k[0].L * 0.7 : 7); let ok = false;
    for (const s of k) {
      if (s.L < w + 0.4) { if (s.L >= 1.3 && w > 0.9 && b !== 'lauke') w = 0.9; else continue; }
      const m = naud.get(s) || 0; let vid = tipas === 'sauna' ? s.gal : tipas === 'terasa' && b === 'lauke' && jungtys.filter((q, j) => q[0] === a && q[1] === 'lauke' && j !== i).length && s.L > 8 ? s.L * (m ? 0.8 : 0.2) : tipas === undefined || tipas === 'stikl' ? Math.min(s.L / 2, Math.max(0.9, s.L * 0.35)) : a.startsWith('laiptine') && b === 'lauke' ? (s.p0[1] < s.p1[1] ? 1 : s.L - 1) : s.L / 2, t = laisvas(s, w, salin(s, w, vid));
      if (t === undefined && tipas === 'tarnyb' && s.kraigas !== undefined) { w = 1.0; t = laisvas(s, w, salin(s, w, vid)); }   // šalia kraigo statramsčio telpa tik vienvėrės
      if (t === undefined) continue;
      s.angos.push({ t, w, h, z0: 0, rusis: tipas === 'anga' ? 'anga' : 'durys', tipas: tipas || 'iprastos', i: [a, b] }); naud.set(s, m + 1); ok = true; break;
    }
    if (!ok) truksta.push([a, b]);
  });
  return truksta;
}
// Langai: pagal patalpos paskirtį. st – stiklinimo lygis 0…1
export function langai(at, { stiklas, hT }) {
  const V = { sale: 'vitrina', galerija: 'vitrina', vestibiulis: 'vitrina', kavine: 'vitrina', baras: 'vitrina', poilsis: 'vitrina', treniruokliu: 'vitrina', biuras: 'langas', proceduros: 'langas', koridorius: 'langas', laiptine: 'langas', persirengimo: 'aukstas', dusai: 'aukstas', wc: 'aukstas', 'wc-slapias': 'aukstas', sauna: 'siauras', rusiska: 'siauras' };
  for (const s of at) {
    if (!isorine(s) || s.a.aukstas < 0) continue; const h = hT(s.a), v = V[s.a.r]; if (!v) continue;
    const S = [...s.angos, ...(s.kraigas === undefined ? [] : [{ t: s.kraigas, w: 0.1 }])].sort((a, b) => a.t - b.t); let t = 0.25; const tarpai = []; for (const o of S) { tarpai.push([t, o.t - o.w / 2 - 0.25]); t = o.t + o.w / 2 + 0.25; } tarpai.push([t, s.L - 0.25]);
    for (const [a, b] of tarpai) {
      const L = b - a; if (L < 0.6) continue; const d = (n, w, z0, hh, tp) => { for (let i = 0; i < n; i++) s.angos.push({ t: a + (L * (i + 0.5)) / n, w, z0, h: hh, rusis: 'langas', tipas: tp }); };
      if (v === 'vitrina') { const dl = Math.min(1, 0.45 + stiklas * 0.6), n = Math.max(1, Math.round(L / 4.8)), w = Math.max(0.6, (L / n) * dl - 0.1), z0 = s.a.r === 'sale' || stiklas > 0.35 ? 0.1 : 0.7; const wl = Math.min(w, Math.max(0.6, L / n - 0.5)); d(n, wl > 1.5 ? Math.floor(wl * 2 + 1e-6) / 2 : wl /* pločiai kas 0,5 m – mažiau lango tipų */, z0, h - z0 - 0.55, 'vitrina'); }
      else if (v === 'langas') { const n = Math.max(1, Math.floor(L / 2.4)); d(n, Math.min(1.2, L / n - 0.3), 0.85, 1.55, 'langas'); }
      else if (v === 'aukstas') { const n = Math.max(1, Math.round(L / 3.4)); d(n, Math.min(2.6, L / n - 0.5), 2.0, 0.65, 'matinis'); }
      else if (stiklas > 0.3 && L > 1.6) d(1, Math.min(1.8, L - 0.6), 1.0, 0.7, 'langas');
    }
  }
}
/** Sienos dalys be angų [[nuo, iki]…] – tai, kas iš tikrųjų laiko */
export function dalys(s) { const M = []; let m = 0; for (const g of [...s.angos].sort((a, b) => a.t - b.t)) { M.push([m, g.t - g.w / 2]); m = Math.max(m, g.t + g.w / 2); } M.push([m, s.L]); return M.filter(([a, b]) => b - a > 0.02); }
// Antro aukšto tarpulangiai turi stovėti ant pirmo aukšto tarpulangių: vitrina po jais perskiriama 0,5 m siena
export function sulyginkTarpulangius(at) {
  const apac = at.filter((s) => s.a.aukstas === 0 && isorine(s));
  for (const s of at) { if (s.a.aukstas !== 1 || !isorine(s)) continue;
    for (const [a, b] of dalys(s)) { if (b - a < 0.4) continue; const n = Math.max(1, Math.ceil((b - a) / 4)); for (let i = 0; i < n; i++) {
      const q = a + ((b - a) * (i + 0.5)) / n, x = s.p0[0] + s.u[0] * q, y = s.p0[1] + s.u[1] * q;
      const w = apac.find((v) => { const l = (x - v.p0[0]) * v.u[0] + (y - v.p0[1]) * v.u[1]; return l > -0.01 && l < v.L + 0.01 && Math.abs((x - v.p0[0]) * v.n[0] + (y - v.p0[1]) * v.n[1]) < 0.3; }); if (!w) continue;
      const l = (x - w.p0[0]) * w.u[0] + (y - w.p0[1]) * w.u[1]; if (dalys(w).some(([e, f]) => f - e >= 0.49 && l > e - 0.7 && l < f + 0.7)) continue;
      const g = w.angos.find((o) => o.rusis === 'langas' && Math.abs(o.t - l) <= o.w / 2 + 0.05); if (!g) continue;
      const g0 = g.t - g.w / 2, W = Math.round(g.w * 2) / 2, k = Math.max(0, Math.min(g.w - 0.5, Math.round((l - 0.25 - g0) * 2) / 2)), d = g.w - 0.5 - k, nauji = [[g0, k], [g0 + k + 0.5, d]].filter(([, v]) => v >= 0.49); if (!nauji.length || !W) continue;
      w.angos.splice(w.angos.indexOf(g), 1, ...nauji.map(([o, v]) => ({ ...g, t: o + v / 2, w: v }))); } }
  }
}
// Vidiniai stiklai: pirties priekis į salę ar galeriją, pertvaros tarp vestibiulio ir kavinės
export function vidiniaiStiklai(at) {
  for (const s of at) { const d = s.angos.find((o) => o.tipas === 'sauna' || (o.tipas === 'stikl' && [s.a.r, s.b?.r].some((q) => ['poilsis', 'baras', 'kavine'].includes(q)))); if (!d || !s.b || s.b.lauke || [s.a.r, s.b.r].some((q) => q === 'garine' || q === 'rusiska' || q === 'hamamas')) continue;
    const tp = s.a.turis !== s.b.turis ? 0.5 : 0.08;   // tarp skirtingo aukščio dalių siena laiko viršutinę sieną – prie durų lieka tarpulangis
    for (const [a, b] of [[0.3, d.t - d.w / 2 - tp], [d.t + d.w / 2 + tp, s.L - 0.3]]) { const L = Math.min(2.4, b - a); if (L > 0.5) s.angos.push({ t: b <= d.t ? b - L / 2 : a + L / 2, w: L, z0: 0.05, h: d.h - 0.05, rusis: 'langas', tipas: 'vidinis' }); } }
}
// Vidinė apdaila: pirtims – mediena ar akmuo, šlapioms – plytelės, išorinėms sienoms iš vidaus – dažai
export const APDAILA = { sauna: 'p-sienos-drebule', infra: 'p-sienos-kedras', rusiska: 'p-sienos-liepa', garine: 'p-garines-mozaika', hamamas: 'p-hamamo-marmuras', sale: 'p-sales-tinkas', galerija: 'p-sales-tinkas', dusai: 'p-plytele-sviesi', 'wc-slapias': 'p-plytele-sviesi', wc: 'p-plytele-sviesi', technine: 'gelzbetonis-C30' };
export const APD = 0.03;
export const centrasT = (s, t, o = 0) => [apv(s.p0[0] + s.u[0] * t + s.n[0] * o), apv(s.p0[1] + s.u[1] * t + s.n[1] * o)];

export function sienuElementai(at, K, { hS, z0, ts, tp }) {
  const el = []; let nr = 0; const is = at.filter((s) => s.L > 0.03);
  for (const s of is) {
    const isor = isorine(s), ha = hS(s.a), hb = s.b && !s.b.lauke ? hS(s.b) : ha, h = Math.max(ha, hb), stora = isor || Math.abs(ha - hb) > 0.3 || (s.a.aukstas === 0 && !!K.aukstu && K.aukstu(s.a) !== K.aukstu(s.b)), t = stora ? ts : tp, o = isor ? t / 2 : 0, z = z0(s.a); let a = 0, b = s.L;
    s.t = t; s.isor = isor; s.h = h; s.z = z;
    if (isor) for (const g of [0, 1]) {
      const P = g ? s.p1 : s.p0, d = g ? s.u : [-s.u[0], -s.u[1]];
      const q = is.find((q) => q !== s && isorine(q) && q.a.aukstas === s.a.aukstas && [q.p0, q.p1].some((e) => Math.hypot(e[0] - P[0], e[1] - P[1]) < 0.03) && Math.abs(q.n[0] * s.n[0] + q.n[1] * s.n[1]) < 0.9999); if (!q) continue;
      const c = q.n[0] * d[0] + q.n[1] * d[1]; let e = 0; if (Math.abs(c) > 0.9) e = Math.abs(s.u[0]) > 0.7 ? Math.sign(c) * t : 0; else if (c > 0) e = t * Math.tan(Math.asin(Math.min(1, c)) / 2);
      if (g) b += e; else a -= e;
    }
    const slapia = [s.a, s.b].some((r) => r && ['dusai', 'garine', 'hamamas', 'wc-slapias', 'sale', 'galerija'].includes(r.r)), id = `s${s.a.aukstas < 0 ? 'r' : s.a.aukstas}-${s.a.id}-${nr++}`; s.id = id;
    const riba = stora && !isor ? Math.min(ha, hb) : 0;                // virš žemesnio tūrio stogo – jau fasadas
    const gab = (x0, x1, zz, hh, virs = false) => { if (x1 - x0 < 0.02 || hh < 0.02) return; if (riba && !virs && zz + hh > riba + 0.01) { if (zz < riba - 0.01) gab(x0, x1, zz, riba - zz); return; } el.push({ id: `${id}-${el.length}`, rusis: stora && !(x1 - x0 < 0.36 && hh > 1.5) ? 'siena' : 'pertvara', aukstas: s.a.aukstas, sluoksnis: 'konstrukcija', pos: [...centrasT(s, (x0 + x1) / 2, o), apv(z + zz)], dydis: [apv(x1 - x0), t, apv(hh)], kampas: apv(s.k, 2), medz: isor ? (s.a.aukstas < 0 ? 'gelzbetonis-C30' : K.fasadas(s)) : stora ? (zz >= Math.min(ha, hb) - 0.01 ? K.fasadas({ a: ha > hb ? s.a : s.b }) : K.vsiena || K.siena) : K.pertvara, meta: { isorine: isor, laikanti: stora, ...(stora && K.tuscias ? { tuscias: K.tuscias } : {}), slapia, a: s.a.id, b: s.b?.id } }); };
    if (s.a.aukstas >= 0) for (const [r, sg] of [[s.a, -1], [s.b, 1]]) {
      if (!r || r.lauke) continue; const m = APDAILA[r.r] || (stora ? 'p-dazai' : null); if (!m) continue;   // laikanti siena sausoje patalpoje – dažyta, ne plikas betonas ar mūras
      const nuo = isor ? 0 : t / 2, hr = hS(r), ofs = sg * (nuo + APD / 2), dalis = (x0, x1, z1, hh, mz) => { if (x1 - x0 > 0.03 && hh > 0.02) el.push({ id: `${id}-ap${el.length}`, rusis: 'pertvara', aukstas: s.a.aukstas, sluoksnis: 'vidus', pos: [...centrasT(s, (x0 + x1) / 2, ofs), apv(z + z1)], dydis: [apv(x1 - x0), APD, apv(hh)], kampas: apv(s.k, 2), medz: mz, meta: { apdaila: true, a: r.id } }); }, juostos = r.r === 'hamamas' ? [[0, 1.5, m], [1.5, 1.72, 'p-garines-mozaika'], [1.72, 99, 'p-tadelaktas']] : ['sale', 'galerija'].includes(r.r) ? [[0, 2.4, K.salesPlytele], [2.4, 99, m]] : [[0, 99, r.r === 'sauna' ? K.pirtis : m]],
        pl = (x0, x1, z1, hh) => { for (const [a, b, mz] of juostos) { const lo = Math.max(a, z1), hi = Math.min(b, z1 + hh); dalis(x0, x1, lo, hi - lo, mz); } };
      let x = 0; for (const g of [...s.angos].sort((p, q) => p.t - q.t)) { const l = g.t - g.w / 2, q = g.t + g.w / 2; pl(x, l, 0, hr); pl(l, q, 0, Math.min(g.z0, hr)); pl(l, q, g.z0 + g.h, hr - g.z0 - g.h); x = q;
        // angokraščiai iš vidaus: nuo apdailos iki rėmo – patalpos medžiaga, ne fasado plyta
        if (isor && g.rusis !== 'anga' && g.w > 0.4) { const D = t / 2 - 0.06, S_ = 0.012, mz = juostos.at(-1)[2], ang = (x0, x1, zz, hh) => el.push({ id: `${id}-ak${el.length}`, rusis: 'pertvara', aukstas: s.a.aukstas, sluoksnis: 'vidus', pos: [...centrasT(s, (x0 + x1) / 2, (D - APD - 0.004) / 2), apv(z + zz)], dydis: [apv(x1 - x0), apv(D + APD + 0.004), apv(hh)], kampas: apv(s.k, 2), medz: mz, meta: { apdaila: true, angokrastis: true, a: r.id } });
          if (D > 0.04) { ang(l, l + S_, g.z0, g.h); ang(q - S_, q, g.z0, g.h); ang(l + S_, q - S_, g.z0 + g.h - S_, S_); if (g.z0 > 0.02) ang(l + S_, q - S_, g.z0, S_); } }
      } pl(x, s.L, 0, hr);
    }
    let x = a; for (const g of [...s.angos].sort((p, q) => p.t - q.t)) { const l = g.t - g.w / 2, r = g.t + g.w / 2; gab(x, l, 0, h); if (g.z0 > 0.02) gab(l, r, 0, g.z0); gab(l, r, g.z0 + g.h, h - g.z0 - g.h); x = r; }
    gab(x, b, 0, h); if (riba && h > riba + 0.01) gab(a, b, riba, h - riba, true);   // virš žemesnio stogo – viena ištisinė siena-sija
    for (const g of s.angos) { if (g.rusis === 'anga') continue; const D = g.rusis === 'durys';
      el.push({ id: `${id}-${D ? 'd' : 'l'}${el.length}`, rusis: g.rusis, aukstas: s.a.aukstas, sluoksnis: 'konstrukcija', pos: [...centrasT(s, g.t, o), apv(z + g.z0)], dydis: [apv(g.w), D ? 0.12 : 0.14, apv(g.h)], kampas: apv(s.k, 2), modelis: D ? 'v-durys' : 'v-langas', medz: D ? K.durys(g, s) : g.tipas === 'matinis' ? 'v-stiklas-matinis' : 'v-stiklas', meta: { tipas: g.tipas, a: s.a.id, b: s.b?.id || 'lauke', vaizdui: { tipas: g.tipas } } }); }
  }
  return el;
}
export { isorine, viduje };
