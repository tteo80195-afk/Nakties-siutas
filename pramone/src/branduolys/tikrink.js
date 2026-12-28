// Bendra modelio patikra visiems tipams. Grąžina radinius; „klaida“ – modelio rodyti kaip gero negalima.
import { plotas, dezute, kertaSave, sankirtosPlotas, trikampiai, vidujeArKraste, atstumasIkiKrasto, centras, sukimas } from './geom.js';
import { profilis } from './profiliai.js';
import { aukstoRaktas } from './modelis.js';

const R = (lygis, kodas, tekstas, vieta) => ({ lygis, kodas, tekstas, vieta });
export const SLUOKSNIAI = ['konstrukcija', 'vidus', 'iranga', 'aplinka', 'inzinerija'];

export function rasykNaN(o, kelias = '', out = [], lygis = 0) {
  if (out.length > 9 || lygis > 9) return out;
  if (typeof o === 'number') { if (!Number.isFinite(o)) out.push(kelias); }
  else if (Array.isArray(o)) for (let i = 0; i < o.length; i++) rasykNaN(o[i], `${kelias}[${i}]`, out, lygis + 1);
  else if (o && typeof o === 'object') for (const k in o) rasykNaN(o[k], kelias ? `${kelias}.${k}` : k, out, lygis + 1);
  return out;
}

export function tikrinkModeli(m, { kabancios = true } = {}) {
  const r = [];
  for (const k of rasykNaN(m)) r.push(R('klaida', 'nan', `Ne skaičius lauke ${k}`, k));
  if (r.length) return r;
  if (!m.aukstai.length) r.push(R('klaida', 'be-aukstu', 'Modelyje nėra nė vieno aukšto'));
  r.push(...tikrinkId(m), ...tikrinkKonturus(m), ...tikrinkZonas(m), ...tikrinkElementus(m));
  if (kabancios) r.push(...tikrinkKabancias(m));
  return r;
}

function tikrinkId(m) {
  const r = [];
  for (const g of ['aukstai', 'branduoliai', 'zonos', 'elementai', 'fasadai']) {
    const b = new Set();
    for (const o of m[g]) {
      if (o.id == null) { r.push(R('klaida', 'be-id', `${g}: įrašas be id`)); break; }
      if (b.has(o.id)) { r.push(R('klaida', 'kartojasi-id', `${g}: id „${o.id}“ kartojasi`, o.id)); break; }
      b.add(o.id);
    }
  }
  return r;
}
function tikrinkKonturus(m) {
  const r = [];
  const vienas = (k, kas, id) => {
    if (!k || k.length < 3 || plotas(k) < 0.01) r.push(R('klaida', 'konturas-tuscias', `${kas} „${id}“: kontūras be ploto`, id));
    else if (kertaSave(k)) r.push(R('klaida', 'konturas-kertasi', `${kas} „${id}“: kontūras kerta pats save`, id));
  };
  for (const a of m.aukstai) {
    vienas(a.kontura, 'Aukštas', a.id);
    if (!(a.h > 0)) r.push(R('klaida', 'aukstis', `Aukštas „${a.id}“: aukštis ${a.h}`, a.id));
    for (const s of a.skyles || []) vienas(s, 'Anga aukšte', a.id);
  }
  for (const z of m.zonos) vienas(z.kontura, 'Patalpa', z.id);
  return r;
}
function tikrinkZonas(m) {
  const r = [], pag = new Map();
  for (const z of m.zonos) {
    const a = aukstoRaktas(m, z.aukstas);
    if (!a) { r.push(R('klaida', 'zona-be-auksto', `Patalpa „${z.pav || z.id}“ neturi aukšto (${z.aukstas})`, z.id)); continue; }
    if (!pag.has(a)) pag.set(a, []);
    pag.get(a).push(z);
  }
  for (const [a, zz] of pag) {
    const trik = [], d = zz.map((z) => dezute(z.kontura)), P = zz.map((z) => plotas(z.kontura));
    let is = 0;
    for (let i = 0; i < zz.length; i++) {
      if (is < 3 && !zz[i].lauke && zz[i].kontura.some((p) => !vidujeArKraste(p, a.kontura, 0.06))) {
        is++; r.push(R('klaida', 'zona-uz-auksto', `Patalpa „${zz[i].pav || zz[i].id}“ išlenda už aukšto kontūro`, zz[i].id));
      }
      for (let j = i + 1; j < zz.length; j++) {
        if (d[i].x1 <= d[j].x0 + 0.01 || d[j].x1 <= d[i].x0 + 0.01 || d[i].y1 <= d[j].y0 + 0.01 || d[j].y1 <= d[i].y0 + 0.01) continue;
        const s = sankirtosPlotas(zz[i].kontura, zz[j].kontura, (trik[j] ||= trikampiai(zz[j].kontura)));
        if (s > Math.max(0.05, 0.005 * Math.min(P[i], P[j]))) {
          r.push(R('klaida', 'zonos-persidengia', `Aukšte ${a.nr} „${zz[i].pav || zz[i].id}“ ir „${zz[j].pav || zz[j].id}“ persidengia ${s.toFixed(2)} m²`, zz[i].id));
          if (r.length > 20) return r;
        }
      }
    }
  }
  return r;
}
function tikrinkElementus(m) {
  const r = [];
  for (const e of m.elementai) {
    if (r.length > 12) break;
    if (!SLUOKSNIAI.includes(e.sluoksnis)) r.push(R('klaida', 'sluoksnis', `Elementas „${e.id}“: nežinomas sluoksnis „${e.sluoksnis}“`, e.id));
    if (e.kelias) {
      if (e.kelias.length < 2 || e.kelias.some((p) => p.length !== 3)) r.push(R('klaida', 'kelias', `Elementas „${e.id}“: kelias turi turėti bent 2 taškus [x,y,z]`, e.id));
      if (e.profilis && !profilis(e.profilis)) r.push(R('klaida', 'profilis', `Elementas „${e.id}“: nežinomas profilis „${e.profilis}“`, e.id));
      if (!e.profilis && !e.dydis) r.push(R('klaida', 'kelias', `Elementas „${e.id}“: keliui reikia profilio arba dydžio`, e.id));
    } else if (e.plokstuma) {
      if (e.plokstuma.length < 3 || e.plokstuma.some((p) => p.length !== 3)) r.push(R('klaida', 'plokstuma', `Elementas „${e.id}“: plokštumai reikia bent 3 taškų [x,y,z]`, e.id));
    } else if (e.kontura) {
      if (!(e.storis > 0) || !e.pos) r.push(R('klaida', 'plokste', `Elementas „${e.id}“: plokštei reikia storis > 0 ir pos`, e.id));
      else if (plotas(e.kontura) < 1e-4) r.push(R('klaida', 'plokste', `Elementas „${e.id}“: plokštės plotas 0`, e.id));
    } else if (!e.pos || !e.dydis || e.dydis.some((v) => !(v > 0))) r.push(R('klaida', 'dydis', `Elementas „${e.id}“ (${e.rusis}): reikia pos ir teigiamo dydis`, e.id));
  }
  return r;
}

// Kiekvieno elemento gabalų ašinės dėžutės [x0,y0,z0,x1,y1,z1]
export function dezutes(e) {
  const out = [], baze = [];
  if (e.kelias) {
    const p = profilis(e.profilis), pr = p ? Math.max(p.h, p.b) / 2 : (e.dydis?.[0] ?? 0.2) / 2, zz = p ? pr : (e.dydis?.[1] ?? 0.2);
    for (let i = 0; i + 1 < e.kelias.length; i++) {
      const a = e.kelias[i], b = e.kelias[i + 1];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = p ? Math.max(1, Math.min(12, Math.ceil(L / 3))) : Math.max(1, Math.ceil(L / 3));
      for (let j = 0; j < n; j++) {
        const t = (u) => [0, 1, 2].map((q) => a[q] + ((b[q] - a[q]) * u) / n), c = t(j), d = t(j + 1);
        // stačiam strypui skerspjūvis plečia tik plane, gulsčiam – ir aukštyn
        const st = Math.abs(d[2] - c[2]) / (L / n || 1);
        const zp = p ? zz * Math.sqrt(Math.max(0, 1 - st * st)) : 0;
        baze.push([Math.min(c[0], d[0]) - pr, Math.min(c[1], d[1]) - pr, Math.min(c[2], d[2]) - (p ? zp : zz), Math.max(c[0], d[0]) + pr, Math.max(c[1], d[1]) + pr, Math.max(c[2], d[2]) + zp]);
      }
    }
  } else if (e.plokstuma) {
    // pasvirusi plokštė – smulkinama į juostas, kad dėžutė neužpildytų viso tūrio
    const k = e.plokstuma, st = e.storis || 0.1, n = 8;
    for (let i = 1; i + 1 < k.length; i++) for (let u = 0; u < n; u++) {
      const t = (f, g) => [0, 1, 2].map((q) => k[0][q] + (k[i][q] - k[0][q]) * f * (1 - g) + (k[i + 1][q] - k[0][q]) * f * g);
      const pp = [t(u / n, 0), t((u + 1) / n, 0), t(u / n, 1), t((u + 1) / n, 1)];
      baze.push([Math.min(...pp.map((q) => q[0])), Math.min(...pp.map((q) => q[1])), Math.min(...pp.map((q) => q[2])) - st, Math.max(...pp.map((q) => q[0])), Math.max(...pp.map((q) => q[1])), Math.max(...pp.map((q) => q[2]))]);
    }
  } else if (e.kontura) {
    const k = e.kampas ? e.kontura.map((q) => sukimas(q, e.pos, e.kampas)) : e.kontura, d = dezute(k);
    baze.push([d.x0, d.y0, e.pos[2], d.x1, d.y1, e.pos[2] + e.storis]);
  }
  for (const [dx = 0, dy = 0, dz = 0, dk = 0] of e.kartoti || [[0, 0, 0, 0]]) {
    if (baze.length) for (const b of baze) out.push([b[0] + dx, b[1] + dy, b[2] + dz, b[3] + dx, b[4] + dy, b[5] + dz]);
    else {
      const k = (((e.kampas || 0) + dk) * Math.PI) / 180, c = Math.abs(Math.cos(k)), s = Math.abs(Math.sin(k));
      const w = (e.dydis[0] * c + e.dydis[1] * s) / 2, h = (e.dydis[0] * s + e.dydis[1] * c) / 2;
      out.push([e.pos[0] + dx - w, e.pos[1] + dy - h, e.pos[2] + dz, e.pos[0] + dx + w, e.pos[1] + dy + h, e.pos[2] + dz + e.dydis[2]]);
    }
  }
  return out;
}

// Apkrovos kelias: nuo žemės per lietimąsi (≤ tol) pasiekiami visi gabalai
export function kabanciosDalys(m, tol = 0.05) {
  const D = [], E = [];
  for (const e of m.elementai) {
    if (e.sluoksnis === 'aplinka') continue;
    for (const d of dezutes(e)) { if (e.kabo) d[5] += 12; D.push(d); E.push(e); } // kabantys (šviestuvai, ortakiai) – turi turėti po kuo kaboti
  }
  const n = D.length, zemes = (d) => d[2] <= tol, C = 6, tinklas = new Map();
  const apima = (d, fn) => {
    for (let i = Math.floor((d[0] - tol) / C); i <= Math.floor((d[3] + tol) / C); i++)
      for (let j = Math.floor((d[1] - tol) / C); j <= Math.floor((d[4] + tol) / C); j++)
        for (let k = Math.floor((d[2] - tol) / C); k <= Math.floor((d[5] + tol) / C); k++) fn(i * 73856093 ^ j * 19349663 ^ k * 83492791);
  };
  for (let i = 0; i < n; i++) apima(D[i], (r) => { const q = tinklas.get(r); if (q) q.push(i); else tinklas.set(r, [i]); });
  const gerai = new Uint8Array(n), eile = [], perId = new Map();
  for (let i = 0; i < n; i++) {
    if (zemes(D[i]) || E[i].prie === 'zeme') { gerai[i] = 1; eile.push(i); }
    if (E[i].prie && E[i].prie !== 'zeme') { if (!perId.has(E[i].prie)) perId.set(E[i].prie, []); perId.get(E[i].prie).push(i); }
  }
  while (eile.length) {
    const i = eile.pop(), a = D[i];
    apima(a, (r) => {
      const q = tinklas.get(r); let w = 0;
      for (let c = 0; c < q.length; c++) {
        const j = q[c];
        if (gerai[j]) continue; // pasiekti išmetami iš langelio – kad 50 tūkst. dalių neužtruktų
        const b = D[j];
        if (a[0] <= b[3] + tol && b[0] <= a[3] + tol && a[1] <= b[4] + tol && b[1] <= a[4] + tol && a[2] <= b[5] + tol && b[2] <= a[5] + tol) { gerai[j] = 1; eile.push(j); } else q[w++] = j;
      }
      q.length = w;
    });
    for (const j of perId.get(E[i].id) || []) if (!gerai[j]) { gerai[j] = 1; eile.push(j); }
  }
  const out = new Map();
  for (let i = 0; i < n; i++) if (!gerai[i]) {
    const o = out.get(E[i].id) || { el: E[i], kiek: 0, vieta: D[i] }; o.kiek++; out.set(E[i].id, o);
  }
  return [...out.values()];
}
function tikrinkKabancias(m) {
  const k = kabanciosDalys(m);
  return k.slice(0, 12).map(({ el, kiek, vieta }) => R('klaida', 'kabo-ore', `„${el.id}“ (${el.rusis}${kiek > 1 ? `, ${kiek} vnt.` : ''}) kabo ore: niekas neremia ties x ${vieta[0].toFixed(1)}, y ${vieta[1].toFixed(1)}, z ${vieta[2].toFixed(2)}`, el.id));
}

// Patalpos be durų: tik tuose aukštuose, kur tipas duris iš viso pateikia
export function patalposBeDuru(m) {
  const r = [], durys = new Map();
  for (const e of m.elementai) if (e.rusis === 'durys' || e.rusis === 'vartai') {
    const a = aukstoRaktas(m, e.aukstas); if (!a) continue;
    if (!durys.has(a)) durys.set(a, []);
    for (const d of dezutes(e)) durys.get(a).push([(d[0] + d[3]) / 2, (d[1] + d[4]) / 2]);
  }
  for (const z of m.zonos) {
    const a = aukstoRaktas(m, z.aukstas), dd = durys.get(a);
    if (!dd || z.atvira || z.lauke) continue;
    if (!dd.some((p) => atstumasIkiKrasto(p, z.kontura) < 0.4)) r.push(R('ispejimas', 'patalpa-be-duru', `Į patalpą „${z.pav || z.id}“ (${a.nr} a.) nėra durų`, z.id));
  }
  return r;
}
export { centras };
