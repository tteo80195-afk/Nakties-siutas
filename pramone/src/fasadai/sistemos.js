// Fasadų sistemos – gryna logika: (krastas, fas) → dalys[]. Be DOM ir three.
// Dalis: { dydis:[x,y,z], pos:[x centras, y apačia, z centras], medz, geomId?, kampas? }; z>0 – į lauką, z=0 – perdangos kraštas.
// Taisyklė prieš mirgėjimą: skirtingų medžiagų paviršiai į tą pačią pusę visada atskirti ≥ 2 cm.
import { medziaguSarasas } from '../medziagos/duomenys.js';

const d = (x, y, z, dx, dy, dz, medz, kita) => ({ dydis: [dx, dy, dz], pos: [x, y, z], medz, ...kita });
/** Sluoksnis nuo z0 iki z1. */
const s = (x, y, dx, dy, z0, z1, medz, kita) => d(x, y, (z0 + z1) / 2, dx, dy, z1 - z0, medz, kita);
const dalink = (ilgis, m) => { const n = Math.max(1, Math.round(ilgis / Math.max(0.3, m))); return { n, w: ilgis / n }; };
const atsit = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const riba = (x, a, b) => Math.min(b, Math.max(a, x));

/** Kampo statramstis krašto pradžioje – uždaro tarpą tarp dviejų fasado plokštumų. */
const kampas = (dalys, h, t, medz) => { dalys.push(s(-(t - 0.05) / 2, 0, t + 0.05, h, -0.03, t + 0.022, medz)); };

function stikloSiena({ ilgis, h }, fas) {
  const p = fas.param || {}, st = fas.medz || 'stiklas-melsvas', re = p.remas || 'aliuminis-tamsus', da = p.dangtis || 'stiklas-emalis-tamsus';
  const { n, w } = dalink(ilgis, fas.modulis?.[0] || 1.5), sp = riba(p.juosta ?? 0.85, 0.35, h * 0.4), hv = h - sp, out = [];
  const gylis = p.briauna ?? 0.12;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * w;
    out.push(s(x, 0.05, w - 0.05, hv - 0.08, 0.05, 0.08, st), s(x, hv + 0.03, w - 0.05, sp - 0.03, 0.05, 0.08, da));
    if (i) out.push(s(i * w, 0, 0.06, h, 0.012, 0.06 + gylis, re));
  }
  out.push(s(ilgis / 2, 0, ilgis, 0.05, 0.03, 0.11, re), s(ilgis / 2, hv - 0.03, ilgis, 0.06, 0.03, 0.11, re));
  kampas(out, h, 0.06 + gylis, re);
  return out;
}

function vientisasStiklas({ ilgis, h }, fas) {
  const p = fas.param || {}, st = fas.medz || 'stiklas-pilkas', { n, w } = dalink(ilgis, fas.modulis?.[0] || 1.8), sp = Math.min(0.7, h * 0.25), out = [];
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * w;
    out.push(s(x, 0.01, w - 0.02, h - sp - 0.02, 0.07, 0.10, st), s(x, h - sp + 0.01, w - 0.02, sp - 0.02, 0.07, 0.10, p.dangtis || 'stiklas-emalis-tamsus'));
    out.push(s(i * w + (i ? 0 : 0.03), 0, 0.07, h, 0.0, 0.045, 'guma'));
  }
  out.push(s(ilgis / 2, 0, ilgis, 0.05, 0.005, 0.04, 'guma'), s(ilgis / 2, h - sp - 0.05, ilgis, 0.08, 0.005, 0.04, 'guma'));
  kampas(out, h, 0.105, p.remas || 'aliuminis-juodas');
  return out;
}

/** Ištisinė siena su angomis: juosta apačioje, viršuje ir tarpulangiai; langai įgilinti. */
function sienaSuLangais(ilgis, h, o, out) {
  const { medz, stiklas, remas, storis = 0.24, modulis, dalis = 0.45, palange = 0.85, virsus = 0.45, siule = 0, sauletekis, palangiuMedz } = o;
  const { n, w } = dalink(ilgis, modulis), pal = Math.min(palange, h * 0.35), hl = Math.max(0.5, h - pal - Math.min(virsus, h * 0.25));
  const lw = riba(w * dalis, 0.4, Math.max(0.4, w - 0.5)), yra = w >= 1.0 && dalis > 0.03;
  if (siule) out.push(s(ilgis / 2, 0, ilgis, h, 0.0, 0.03, 'guma'));
  for (let i = 0; i < n; i++) {
    const x0 = i * w, x = x0 + w / 2, g = siule / 2;
    if (!yra) { out.push(s(x, g, w - siule, h - siule, 0.03, storis, medz)); continue; }
    const tp = (w - lw) / 2;
    out.push(s(x, g, w - siule, pal - g, 0.03, storis, medz), s(x, pal + hl, w - siule, h - pal - hl - g, 0.03, storis, medz));
    out.push(s(x0 + g / 2 + tp / 2, pal, tp - g, hl, 0.03, storis, medz), s(x0 + w - g / 2 - tp / 2, pal, tp - g, hl, 0.03, storis, medz));
    // langas: rėmas ir stiklas
    const zr = 0.05, r = 0.06;
    out.push(s(x, pal + r, lw - 2 * r, hl - 2 * r, zr + 0.01, zr + 0.04, stiklas));
    out.push(s(x, pal, lw, r, zr - 0.01, zr + 0.075, remas), s(x, pal + hl - r, lw, r, zr - 0.01, zr + 0.075, remas));
    out.push(s(x - lw / 2 + r / 2, pal + r, r, hl - 2 * r, zr - 0.01, zr + 0.075, remas), s(x + lw / 2 - r / 2, pal + r, r, hl - 2 * r, zr - 0.01, zr + 0.075, remas));
    if (lw > 1.5) out.push(s(x + lw * 0.17, pal + r, 0.05, hl - 2 * r, zr - 0.005, zr + 0.066, remas));
    out.push(s(x, pal - 0.045, lw + 0.06, 0.04, storis - 0.12, storis + 0.045, palangiuMedz || remas));
    if (sauletekis) for (let k = 0; k < 3; k++) out.push(s(x - lw / 2 + (k + 0.5) * lw / 3 * 0.5, pal - 0.0, 0.07, hl, storis - 0.06, storis + 0.03, medz));
  }
}

const siena = (numat) => ({ ilgis, h }, fas) => {
  const p = { ...numat, ...(fas.param || {}) }, out = [], medz = fas.medz || numat.medz;
  sienaSuLangais(ilgis, h, { medz, stiklas: p.stiklas || 'stiklas-neutralus', remas: p.remas || 'aliuminis-tamsus', storis: p.storis, modulis: fas.modulis?.[0] || p.modulis,
    dalis: p.langai, palange: p.palange, virsus: p.virsus, siule: p.siule, sauletekis: p.sauletekis }, out);
  kampas(out, h, p.storis - 0.022, medz);
  return out;
};

function juostiniai({ ilgis, h }, fas) {
  const p = fas.param || {}, medz = fas.medz || 'kompozitas-baltas', st = p.stiklas || 'stiklas-pilkas', re = p.remas || 'aliuminis-juodas';
  const a = Math.min(p.palange ?? 0.9, h * 0.35), b = Math.min(0.5, h * 0.18), hl = h - a - b, { n, w } = dalink(ilgis, fas.modulis?.[0] || 1.5), out = [];
  out.push(s(ilgis / 2, 0, ilgis, a, 0.02, 0.22, medz), s(ilgis / 2, h - b, ilgis, b, 0.02, 0.22, medz));
  for (let i = 0; i < n; i++) { out.push(s((i + 0.5) * w, a + 0.05, w - 0.05, hl - 0.1, 0.05, 0.08, st)); if (i) out.push(s(i * w, a, 0.05, hl, 0.02, 0.125, re)); }
  out.push(s(ilgis / 2, a, ilgis, 0.05, 0.03, 0.105, re), s(ilgis / 2, h - b - 0.05, ilgis, 0.05, 0.03, 0.105, re));
  out.push(s(ilgis / 2, a - 0.05, ilgis, 0.045, 0.16, 0.265, re));
  out.push(s(-0.02, a, 0.14, hl, -0.03, 0.13, re), s(-0.085, 0, 0.27, a, -0.03, 0.242, medz), s(-0.085, h - b, 0.27, b, -0.03, 0.242, medz));
  return out;
}

function sviesosLinijos({ ilgis, h }, fas) {
  const p = fas.param || {}, medz = fas.medz || 'kompozitas-baltas', st = p.stiklas || 'stiklas-melsvas', sv = p.sviesa || 'sviesa-balta';
  const a = Math.min(0.32, h * 0.12), b = Math.min(0.6, h * 0.2), hl = h - a - b, { n, w } = dalink(ilgis, fas.modulis?.[0] || 1.8), out = [];
  out.push(s(ilgis / 2, 0, ilgis, a, 0.0, 0.42, medz), s(ilgis / 2, h - b, ilgis, b, 0.0, 0.42, medz));
  for (let i = 0; i < n; i++) { out.push(s((i + 0.5) * w, a + 0.02, w - 0.03, hl - 0.04, 0.05, 0.08, st)); if (i) out.push(s(i * w, a, 0.045, hl, 0.0, 0.05, 'aliuminis-juodas')); }
  out.push(s(ilgis / 2, h - b - 0.035, ilgis, 0.035, 0.30, 0.37, sv));   // šviesos linija po briauna – šviečia žemyn ir į lauką
  out.push(s(-0.19, 0, 0.45, a, -0.03, 0.442, medz), s(-0.19, h - b, 0.45, b, -0.03, 0.442, medz), s(-0.01, a, 0.1, hl, -0.03, 0.10, 'aliuminis-juodas'));
  return out;
}

function dvigubaOda({ ilgis, h }, fas) {
  const p = fas.param || {}, st = fas.medz || 'stiklas-neutralus', t = p.tarpas ?? 0.7, re = p.remas || 'aliuminis', { n, w } = dalink(ilgis, fas.modulis?.[0] || 1.5), out = [];
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * w;
    out.push(s(x, 0.05, w - 0.05, h - 0.72, 0.04, 0.07, st), s(x, h - 0.6, w - 0.05, 0.6, 0.04, 0.07, 'stiklas-emalis-pilkas'));
    out.push(s(x, 0.12, w - 0.03, h - 0.24, t, t + 0.025, 'stiklas-skaidrus'));                       // išorinė oda, tarpai vėdinimui
    out.push(s(i * w + (i ? 0 : 0.03), 0, 0.05, h, 0.012, 0.11, re));
    out.push(s(i * w + (i ? 0 : 0.03), h - 0.14, 0.05, 0.1, 0.12, t - 0.02, re), s(i * w + (i ? 0 : 0.03), 0.12, 0.035, h - 0.24, t - 0.1, t - 0.012, re));
  }
  out.push(s(ilgis / 2, h - 0.62, ilgis, 0.05, 0.03, 0.09, re), s(ilgis / 2, 0, ilgis, 0.045, 0.03, 0.09, re));
  out.push(s(ilgis / 2, h - 0.04, ilgis, 0.03, 0.13, t - 0.12, 'plienas-cinkuotas'));                 // aptarnavimo takelis
  kampas(out, h, 0.12, re);
  return out;
}

function kasetes({ ilgis, h }, fas) {
  const p = fas.param || {}, medz = fas.medz || 'kompozitas-sidabras', st = p.stiklas || 'stiklas-pilkas', { n, w } = dalink(ilgis, fas.modulis?.[0] || 1.5), out = [s(ilgis / 2, 0, ilgis, h, 0, 0.03, 'guma')];
  const yl = h - 0.95, dal = p.langai ?? 0.5;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * w, langas = atsit(i + 1, Math.round(ilgis * 10)) < dal || dal > 0.95;
    out.push(s(x, yl + 0.01, w - 0.02, 0.93, 0.05, 0.16, medz));
    if (langas) out.push(s(x, 0.05, w - 0.12, yl - 0.1, 0.06, 0.09, st), s(x - w / 2 + 0.03, 0.01, 0.05, yl - 0.02, 0.04, 0.135, 'aliuminis-juodas'), s(x + w / 2 - 0.03, 0.01, 0.05, yl - 0.02, 0.04, 0.135, 'aliuminis-juodas'), s(x, 0.01, w - 0.12, 0.04, 0.045, 0.12, 'aliuminis-juodas'), s(x, yl - 0.05, w - 0.12, 0.05, 0.045, 0.12, 'aliuminis-juodas'));
    else out.push(s(x, 0.01, w - 0.02, yl - 0.02, 0.05, 0.16, medz));
  }
  kampas(out, h, 0.138, medz);
  return out;
}

function daugiasluoksnes({ ilgis, h }, fas) {
  const p = fas.param || {}, medz = fas.medz || 'daugiasluoksne-balta', rusis = p.langai || 'juosta', out = [], { n, w } = dalink(ilgis, fas.modulis?.[0] || 6);
  const cok = h > 2.4 ? 0.4 : 0; if (cok) out.push(s(ilgis / 2, 0, ilgis, cok, 0, 0.23, 'betonas-tamsus'));
  const hl = rusis === 'nera' || h < 3 ? 0 : Math.min(1.2, h * 0.3), yl = h > 5.5 ? h - hl - 1.1 : Math.min(1.05, h - hl - 0.3);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * w;
    if (hl) {
      const lw = rusis === 'juosta' ? w - 0.1 : Math.min(2.4, w * 0.5), tp = (w - 0.02 - lw) / 2;
      out.push(s(x, cok, w - 0.02, yl - cok, 0.02, 0.14, medz), s(x, yl + hl, w - 0.02, h - yl - hl, 0.02, 0.14, medz));
      if (tp > 0.06) out.push(s(x - w / 2 + 0.01 + tp / 2, yl, tp, hl, 0.02, 0.14, medz), s(x + w / 2 - 0.01 - tp / 2, yl, tp, hl, 0.02, 0.14, medz));
      out.push(s(x, yl + 0.05, lw - 0.1, hl - 0.1, 0.05, 0.08, p.stiklas || 'stiklas-neutralus'), s(x, yl, lw, 0.05, 0.03, 0.17, 'aliuminis-tamsus'), s(x, yl + hl - 0.05, lw, 0.05, 0.03, 0.17, 'aliuminis-tamsus'));
      const k = Math.max(1, Math.round(lw / 1.5)); for (let j = 0; j <= k; j++) out.push(s(x - lw / 2 + 0.025 + j * (lw - 0.05) / k, yl + 0.05, 0.05, hl - 0.1, 0.03, 0.12, 'aliuminis-tamsus'));
    } else out.push(s(x, cok, w - 0.02, h - cok, 0.02, 0.14, medz));
    if (i) out.push(s(i * w, cok, 0.09, h - cok, 0.0, 0.175, p.siule || 'aliuminis'));
  }
  if (p.akcentas) out.push(s(ilgis / 2, h - 0.75, ilgis, 0.3, 0.142, 0.165, p.akcentas));
  kampas(out, h, 0.17, p.siule || 'aliuminis');
  return out;
}

function medis({ ilgis, h }, fas) {
  const p = fas.param || {}, medz = fas.medz || 'medis-maumedis', out = [];
  sienaSuLangais(ilgis, h, { medz, stiklas: p.stiklas || 'stiklas-neutralus', remas: 'aliuminis-juodas', storis: 0.16, modulis: fas.modulis?.[0] || 3.0, dalis: p.langai ?? 0.45, palange: p.palange ?? 0.35, virsus: 0.5 }, out);
  const z = p.zingsnis ?? 0.3, n = Math.max(1, Math.round(ilgis / z)); // vertikalios lystelės, prieš langus – kaip šešėliavimas
  for (let i = 0; i < n; i++) out.push(s((i + 0.5) * ilgis / n, 0.03, 0.045, h - 0.06, 0.185, 0.29, medz));
  out.push(s(ilgis / 2, h - 0.03, ilgis, 0.03, 0.03, 0.31, 'aliuminis-juodas'));
  kampas(out, h, 0.31, medz);
  return out;
}

function zaliaSiena({ ilgis, h }, fas) {
  const p = fas.param || {}, dal = p.langai ?? 0.3, { n, w } = dalink(ilgis, fas.modulis?.[0] || 3), out = [], pal = Math.min(0.7, h * 0.25), hl = Math.max(0.6, h - pal - 0.55);
  const rus = ['lapija', 'lapija-tamsi', 'lapija-sviesi', 'lapija-pilkoka'], z = 0.62;
  for (let i = 0; i < n; i++) {
    const x0 = i * w, x = x0 + w / 2, lang = w > 1.6 && atsit(i + 0.5, Math.round(ilgis * 7)) < dal * 1.5, lw = w * 0.62;
    if (lang) {
      out.push(s(x, 0, w, pal, 0, 0.1, 'juoda'), s(x, pal + hl, w, h - pal - hl, 0, 0.1, 'juoda'), s(x0 + (w - lw) / 4, pal, (w - lw) / 2, hl, 0, 0.1, 'juoda'), s(x0 + w - (w - lw) / 4, pal, (w - lw) / 2, hl, 0, 0.1, 'juoda'));
      out.push(s(x, pal + 0.06, lw - 0.12, hl - 0.12, 0.05, 0.08, p.stiklas || 'stiklas-neutralus'));
      for (const [dx, dy, a, b] of [[0, 0, lw, 0.07], [0, hl - 0.07, lw, 0.07], [-lw / 2 + 0.035, 0.07, 0.07, hl - 0.14], [lw / 2 - 0.035, 0.07, 0.07, hl - 0.14]]) out.push(s(x + dx, pal + dy, a, b, 0.02, 0.34, 'aliuminis-juodas'));
    } else out.push(s(x, 0, w, h, 0, 0.1, 'juoda'));
    const nx = Math.max(1, Math.round(w / z)), ny = Math.max(1, Math.round(h / z));
    for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
      const cx = x0 + (a + 0.5) * w / nx, cy = (b + 0.5) * h / ny; if (lang && Math.abs(cx - x) < lw / 2 + 0.1 && cy > pal - 0.12 && cy < pal + hl + 0.12) continue;
      const r = atsit(a + i * 17 + 1, b + ilgis), r2 = atsit(b * 3 + 5, a + i * 7), bg = z * (1.05 + 0.85 * r);
      const dem = Math.sin((x0 + cx) * 0.9 + b * 1.1) + Math.sin(cx * 0.37 - b * 0.7 + ilgis); // dėmės pagal augalų rūšį
      out.push(d(cx + (r - 0.5) * 0.36, cy - bg / 2 + (r2 - 0.5) * 0.3, 0.14 + 0.05 * r2, bg, bg, 0.34 + 0.26 * r2, rus[dem > 0.9 ? 2 : dem > 0 ? 0 : dem > -1 ? 1 : 3], { geomId: 'kupstas' + Math.floor(r2 * 3.99) }));
    }
  }
  out.push(s(-0.1, 0, 0.24, h, -0.03, 0.12, 'aliuminis-tamsus'));
  return out;
}

function lameles({ ilgis, h }, fas) {
  const p = fas.param || {}, medz = fas.medz || 'aliuminis', out = [], ver = p.kryptis !== 'gulscios', turek = p.turekla !== false, z = p.zingsnis ?? 0.4;
  if (turek) { // atitvaras: 1,1 m
    out.push(s(ilgis / 2, 1.05, ilgis, 0.05, -0.06, 0.0, 'plienas-cinkuotas')); for (const y of [0.15, 0.45, 0.75]) out.push(s(ilgis / 2, y, ilgis, 0.03, -0.045, -0.015, 'plienas-cinkuotas'));
  }
  if (ver) { const n = Math.max(1, Math.round(ilgis / z)); for (let i = 0; i < n; i++) { const r = p.banga ? 0.5 + 0.5 * Math.sin(i * 0.35) : 0.35; out.push(s((i + 0.5) * ilgis / n, 0, 0.05, h, 0.09, 0.2 + 0.22 * r, medz)); } } else { const n = Math.max(1, Math.round(h / z)); for (let i = 0; i < n; i++) out.push(s(ilgis / 2, (i + 0.35) * h / n, ilgis, 0.05, 0.09, 0.3, medz)); }
  const { n, w } = dalink(ilgis, 3); for (let i = 0; i < n; i++) out.push(s(i * w + (i ? 0 : 0.05), 0, 0.08, h, 0.0, 0.08, 'plienas-cinkuotas'));
  return out;
}

function tinklas({ ilgis, h }, fas) {
  const { n, w } = dalink(ilgis, fas.modulis?.[0] || 2.4), out = [s(ilgis / 2, 1.05, ilgis, 0.05, -0.06, 0, 'plienas-cinkuotas'), s(ilgis / 2, 0.5, ilgis, 0.03, -0.045, -0.015, 'plienas-cinkuotas')];
  for (let i = 0; i < n; i++) { const pok = atsit(i, Math.round(h * 10)) * 0.12; out.push(s((i + 0.5) * w, 0.04, w - 0.05, h - 0.08, 0.16 + pok, 0.165 + pok, fas.medz || 'tinklas-metalinis'), s(i * w + (i ? 0 : 0.05), 0, 0.07, h, 0.0, 0.13, 'plienas-cinkuotas')); }
  return out;
}

const turekla = ({ ilgis }, fas) => {
  const { n, w } = dalink(ilgis, 1.5), out = [s(ilgis / 2, 1.06, ilgis, 0.045, -0.12, -0.06, 'nerudijantis')];
  for (let i = 0; i < n; i++) out.push(s((i + 0.5) * w, 0.08, w - 0.03, 0.96, -0.1, -0.08, fas.medz || 'stiklas-skaidrus'));
  return out;
};

function vitrina({ ilgis, h }, fas) {
  const p = fas.param || {}, st = fas.medz || 'stiklas-skaidrus', re = p.remas || 'aliuminis-tamsus', { n, w } = dalink(ilgis, fas.modulis?.[0] || 2.4), pj = Math.min(0.55, h * 0.15), out = [];
  for (let i = 0; i < n; i++) {
    out.push(s((i + 0.5) * w, 0.08, w - 0.02, h - pj - 0.1, 0.05, 0.08, st));
    if (i) out.push(s(i * w, 0.08, 0.03, h - pj - 0.1, -0.35, 0.04, 'stiklas-matinis'));  // stiklo briaunos vietoj rėmo
  }
  out.push(s(ilgis / 2, 0, ilgis, 0.08, 0.0, 0.12, re), s(ilgis / 2, h - pj, ilgis, pj, 0.0, 0.16, p.karnizas || 'kompozitas-baltas'));
  kampas(out, h, 0.17, re);
  return out;
}

const aklina = ({ ilgis, h }, fas) => { const out = [s(ilgis / 2, 0, ilgis, h, 0.0, 0.2, fas.medz || 'gelzbetonis-C30')]; kampas(out, h, 0.178, fas.medz || 'gelzbetonis-C30'); return out; };

const skaicius = (id, pav, min, max, zingsnis, numatyta, vienetas = '') => ({ id, pav, rusis: 'skaicius', min, max, zingsnis, numatyta, vienetas });
const rinktis = (id, pav, pasirinkimai, numatyta) => ({ id, pav, rusis: 'pasirinkimas', pasirinkimai, numatyta });
const STIKL = medziaguSarasas('stiklas').filter((x) => !/emalis|matinis|skaidrus/.test(x.v)), LANG = rinktis('stiklas', 'Stiklas', STIKL, 'stiklas-neutralus');
const RE = rinktis('remas', 'Rėmas', medziaguSarasas('metalas').filter((x) => x.v.startsWith('aliuminis')), 'aliuminis-tamsus');
const DALIS = (n) => skaicius('langai', 'Langų dalis', 0, 0.8, 0.05, n);
const U_PR = 'prielaida – tikslinama pagal gamintojo deklaraciją';

/** Registro įrašai. U – W/(m²K), orientacinis visos sistemos. medz – galimos pagrindinės medžiagos. */
export const SISTEMOS = {
  'stiklo-siena': { pav: 'Stiklo siena su rėmu', kaina: 'fas-stiklo-siena', U: 1.1, modulis: [1.5, 0], medz: STIKL, numMedz: 'stiklas-melsvas', param: [RE, skaicius('briauna', 'Briaunos gylis', 0.06, 0.6, 0.02, 0.12, 'm'), skaicius('juosta', 'Tarpaukščio juosta', 0.4, 1.4, 0.05, 0.85, 'm')], sukurk: stikloSiena },
  'vientisas-stiklas': { pav: 'Vientisas stiklas be rėmo', kaina: 'fas-vientisas-stiklas', U: 1.1, modulis: [1.8, 0], medz: STIKL, numMedz: 'stiklas-pilkas', param: [], sukurk: vientisasStiklas },
  'dviguba-oda': { pav: 'Dviguba stiklo oda', kaina: 'fas-dviguba-oda', U: 0.9, modulis: [1.5, 0], medz: STIKL, numMedz: 'stiklas-neutralus', param: [skaicius('tarpas', 'Tarpas tarp odų', 0.4, 1.2, 0.1, 0.7, 'm')], sukurk: dvigubaOda },
  'sviesos-linijos': { pav: 'Baltos juostos su šviesos linijomis', kaina: 'fas-sviesos-linijos', U: 0.8, modulis: [1.8, 0], medz: medziaguSarasas('plokštės').filter((x) => x.v.startsWith('kompozitas')), numMedz: 'kompozitas-baltas', param: [LANG, rinktis('sviesa', 'Šviesa', medziaguSarasas('šviesa').filter((x) => x.v !== 'ekranas'), 'sviesa-balta')], sukurk: sviesosLinijos },
  'vitrina': { pav: 'Vitrina pirmam aukštui', kaina: 'fas-vitrina', U: 1.2, modulis: [2.4, 0], medz: medziaguSarasas('stiklas').filter((x) => !/emalis|matinis/.test(x.v)), numMedz: 'stiklas-skaidrus', param: [RE], sukurk: vitrina },
  'juostiniai-langai': { pav: 'Juostiniai langai', kaina: 'fas-juostiniai', U: 0.6, modulis: [1.5, 0], medz: medziaguSarasas(['plokštės', 'keramika', 'betonas', 'tinkas']), numMedz: 'kompozitas-baltas', param: [LANG, RE, skaicius('palange', 'Palangės aukštis', 0.3, 1.2, 0.05, 0.9, 'm')], sukurk: juostiniai },
  'betono-plokstes': { pav: 'Betono plokštės', kaina: 'fas-betono-plokstes', U: 0.45, modulis: [3.6, 0], medz: medziaguSarasas('betonas'), numMedz: 'betonas-sviesus', param: [DALIS(0.45), LANG, RE], sukurk: siena({ medz: 'betonas-sviesus', storis: 0.3, modulis: 3.6, langai: 0.45, palange: 0.8, virsus: 0.5, siule: 0.025 }) },
  'keramikos-plokstes': { pav: 'Keramikos plokštės', kaina: 'fas-keramika', U: 0.4, modulis: [2.7, 0], medz: medziaguSarasas('keramika'), numMedz: 'keramika-terakota', param: [DALIS(0.5), LANG, RE], sukurk: siena({ medz: 'keramika-terakota', storis: 0.24, modulis: 2.7, langai: 0.5, palange: 0.35, virsus: 0.45, siule: 0, sauletekis: true }) },
  'plytos': { pav: 'Plytų mūras', kaina: 'fas-plytos', U: 0.35, modulis: [3, 0], medz: medziaguSarasas('plytos'), numMedz: 'plytos-raudonos', param: [DALIS(0.45), LANG, RE], sukurk: siena({ medz: 'plytos-raudonos', storis: 0.26, modulis: 3, langai: 0.45, palange: 0.8, virsus: 0.5, siule: 0 }) },
  'tinkas': { pav: 'Tinkuotas fasadas', kaina: 'fas-tinkas', U: 0.3, modulis: [3, 0], medz: medziaguSarasas('tinkas'), numMedz: 'tinkas-baltas', param: [DALIS(0.45), LANG, RE], sukurk: siena({ medz: 'tinkas-baltas', storis: 0.22, modulis: 3, langai: 0.45, palange: 0.8, virsus: 0.5, siule: 0 }) },
  'akmuo': { pav: 'Akmens apdaila', kaina: 'fas-akmuo', U: 0.4, modulis: [2.7, 0], medz: medziaguSarasas('akmuo'), numMedz: 'akmuo-sviesus', param: [DALIS(0.45), LANG, RE], sukurk: siena({ medz: 'akmuo-sviesus', storis: 0.34, modulis: 2.7, langai: 0.45, palange: 0.4, virsus: 0.6, siule: 0 }) },
  'kompozito-kasetes': { pav: 'Metalo kasetės', kaina: 'fas-kompozitas', U: 0.45, modulis: [1.5, 0], medz: medziaguSarasas('plokštės').filter((x) => x.v.startsWith('kompozitas')), numMedz: 'kompozitas-sidabras', param: [skaicius('langai', 'Langų dalis', 0, 1, 0.05, 0.5), LANG], sukurk: kasetes },
  'daugiasluoksnes-plokstes': { pav: 'Daugiasluoksnės plokštės', kaina: 'fas-daugiasluoksnes', U: 0.25, modulis: [6, 0], medz: medziaguSarasas('plokštės').filter((x) => /^(daugiasl|skarda)/.test(x.v)), numMedz: 'daugiasluoksne-balta', param: [rinktis('langai', 'Langai', [{ v: 'juosta', pav: 'Juosta' }, { v: 'pavieniai', pav: 'Pavieniai' }, { v: 'nera', pav: 'Be langų' }], 'juosta'), LANG], sukurk: daugiasluoksnes },
  'medis': { pav: 'Medžio lystelės', kaina: 'fas-medis', U: 0.3, modulis: [3, 0], medz: medziaguSarasas('medis').filter((x) => x.v.startsWith('medis')), numMedz: 'medis-maumedis', param: [DALIS(0.45), LANG], sukurk: medis },
  'zalia-siena': { pav: 'Žalia siena', kaina: 'fas-zalia', U: 0.3, modulis: [3, 0], medz: medziaguSarasas('žaluma').filter((x) => x.v.startsWith('lapija')), numMedz: 'lapija', param: [DALIS(0.3), LANG], sukurk: zaliaSiena },
  'lameles': { pav: 'Vėdinamos lamelės', kaina: 'fas-lameles', U: null, modulis: [0.4, 0], medz: medziaguSarasas(['metalas', 'medis']), numMedz: 'aliuminis', param: [rinktis('kryptis', 'Kryptis', [{ v: 'stacios', pav: 'Stačios' }, { v: 'gulscios', pav: 'Gulsčios' }], 'stacios'), skaicius('zingsnis', 'Žingsnis', 0.2, 1, 0.05, 0.4, 'm')], sukurk: lameles },
  'metalo-tinklas': { pav: 'Metalo tinklas', kaina: 'fas-tinklas', U: null, modulis: [2.4, 0], medz: [{ v: 'tinklas-metalinis', pav: 'Tempto metalo tinklas' }], numMedz: 'tinklas-metalinis', param: [], sukurk: tinklas },
  'turekla': { pav: 'Atviras kraštas su turėkle', kaina: 'fas-turekla', U: null, modulis: [1.5, 0], medz: [{ v: 'stiklas-skaidrus', pav: 'Skaidrus stiklas' }], numMedz: 'stiklas-skaidrus', param: [], sukurk: turekla },
  'aklina': { pav: 'Aklina siena', kaina: 'fas-aklina', U: 0.3, modulis: [6, 0], medz: medziaguSarasas(['betonas', 'plytos', 'tinkas', 'plokštės']), numMedz: 'gelzbetonis-C30', param: [], sukurk: aklina },
};
for (const x of Object.values(SISTEMOS)) x.uSaltinis = x.U == null ? 'nešildoma atitvara' : U_PR;

/** Saugus kvietimas: labai trumpas kraštas – viena juosta, nežinoma sistema – null. */
export function fasadoDalys(sistema, krastas, fas = {}) {
  const x = SISTEMOS[sistema]; if (!x || !(krastas.ilgis > 0.02) || !(krastas.h > 0.05)) return [];
  if (krastas.ilgis < 0.3 && x.U != null) return [s(krastas.ilgis / 2, 0, krastas.ilgis, krastas.h, 0, 0.12, x.numMedz.startsWith('stiklas') ? 'aliuminis-tamsus' : (fas.medz || x.numMedz))];
  return x.sukurk(krastas, { ...fas, medz: fas.medz || x.numMedz, modulis: fas.modulis?.[0] ? fas.modulis : x.modulis }).filter((q) => q.dydis.every((v) => v > 1e-4));
}
