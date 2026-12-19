#!/usr/bin/env node
/* APDAILA (A): data/materials/apdaila/langai.csv (patikrinta = taip, su kaina) → app/js/apdaila-langai.js:
   1) PVC profilių variantai (N.WIN_FRAMES 'pvc-<profilis>'): daugiklis = profilio kaina ÷ vidutinė kaina to paties išdėstymo (visilangai.eu: 14 profilių × 7 išdėstymai), kaina LAN-01 × daugiklis;
   2) medžio–aliuminio rūšys (pušis, eglė, maumedis, ąžuolas): daugiklis = rūšies €/m² mediana ÷ eglės mediana, kaina LAN-03 × daugiklis (Fenster Schmidinger, AT);
   3) N.Apdaila.windowRef – patikrintų kainos taškų sąrašas (rėmas, dydis, €, kainos tipas, šaltinis) orientyrui ir patikrai.
   Uw šiems variantams nenurodytas – naudojama bazinio rėmo (pvc 0,9 / woodal 0,8) reikšmė (prielaida – tikslinama). Naudojimas: node data/materials/apdaila/gen-langai.js */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../../..');
function parseCsv(t, D = ',') {
  t = t.replace(/^\uFEFF/, '');
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"' && t[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
    else if (c === '"') q = true; else if (c === D) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); f = ''; if (row.length > 1 || row[0]) rows.push(row); row = []; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const h = rows.shift();
  return rows.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i] || ''])));
}
const agentRows = parseCsv(fs.readFileSync(path.join(__dirname, 'langai.csv'), 'utf8')).filter((r) => r.patikrinta === 'taip' && parseFloat(r.kaina_eur) > 0);
/* informatorių CSV (LT: Pigu, termolangai.lt; „;“, kaina „85,00“, matmenys „500×530“ mm) – tik kainos taškai */
const infRows = parseCsv(fs.readFileSync(path.join(__dirname, 'informatoriai-langai.csv'), 'utf8'), ';').filter((r) => r['patikrinta (taip/ne)'] === 'taip' && /^PVC langas/.test(r.kategorija) && parseFloat(String(r['kaina €']).replace(',', '.')) > 0)
  .map((r) => ({ remo_medziaga: 'PVC', profilis_serija: r.serija || r.gamintojas || 'PVC', matmenys_mm: r['matmenys (mm)'].replace('×', 'x'), varcios: '', stiklo_paketas: '', kaina_eur: String(parseFloat(String(r['kaina €']).replace(',', '.'))),
    kainos_tipas: 'gaminys (LT)', nuoroda: r.nuoroda, data: r.data, pavadinimas: r.pavadinimas, spalvos_laminatai: r['spalva/variantai'], pastaba: '' }));
const rows = agentRows.concat(infRows);
const slug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const med = (a) => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const size = (r) => { const m = /(\d{3,4})\s*[x×]\s*(\d{3,4})/.exec(r.matmenys_mm); return m ? [+m[1], +m[2]] : null; };
const frames = [];
// 1) PVC profiliai iš visilangai.eu
const V = rows.filter((r) => /visilangai/.test(r.nuoroda));
const byLayout = {};
V.forEach((r) => { const k = r.matmenys_mm + '|' + r.varcios + '|' + r.pavadinimas.slice(0, 40); (byLayout[k] = byLayout[k] || []).push(r); });
const ratio = {};
for (const L of Object.values(byLayout)) {
  const mean = L.reduce((s, r) => s + parseFloat(r.kaina_eur), 0) / L.length;
  if (L.length < 8) continue;
  L.forEach((r) => { (ratio[r.profilis_serija] = ratio[r.profilis_serija] || []).push(parseFloat(r.kaina_eur) / mean); });
}
for (const [prof, v] of Object.entries(ratio)) {
  if (v.length < 3) continue;
  const mult = Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 1000) / 1000;
  const sample = V.find((r) => r.profilis_serija === prof);
  frames.push({ k: 'pvc-' + slug(prof), n: 'PVC – ' + prof.replace(/:/g, '/'), en: 'PVC – ' + prof.replace(/:/g, '/'), p: 'LAN-01', m: mult, u: 0.9, g: prof, e: Math.round(parseFloat(sample.kaina_eur)), shop: 'visilangai.eu', url: sample.nuoroda, d: sample.data, basis: 'santykinė kaina vs 14 profilių vidurkis (su montavimu)' });
}
// 2) medis–aliuminis pagal rūšį
const SP = { 'pušis': ['pušis', 'Pine'], 'eglė': ['eglė', 'Spruce'], 'maumedis': ['maumedis', 'Larch'], 'ąžuolas': ['ąžuolas', 'Oak'] };
const W = {};
rows.filter((r) => r.remo_medziaga === 'mediena-aliuminis').forEach((r) => {
  const s = size(r); if (!s) return;
  const t = (r.pavadinimas + ' ' + r.profilis_serija + ' ' + r.spalvos_laminatai + ' ' + r.pastaba).toLowerCase();
  const sp = Object.keys(SP).find((k) => t.includes(k) || t.includes(k.slice(0, -2)));
  if (!sp) return;
  (W[sp] = W[sp] || []).push({ ppm2: parseFloat(r.kaina_eur) / ((s[0] * s[1]) / 1e6), r });
});
const base = W['eglė'] ? med(W['eglė'].map((x) => x.ppm2)) : null;
if (base) for (const [sp, v] of Object.entries(W)) {
  if (v.length < 3) continue;
  const mult = Math.round((med(v.map((x) => x.ppm2)) / base) * 1000) / 1000;
  frames.push({ k: 'woodal-' + slug(sp), n: 'Medis–aliuminis – ' + SP[sp][0], en: 'Timber–aluminium – ' + SP[sp][1].toLowerCase(), p: 'LAN-03', m: mult, u: 0.8, g: 'Fenster Schmidinger (AT)', e: Math.round(med(v.map((x) => x.ppm2))), shop: 'fenster-schmidinger', url: v[0].r.nuoroda, d: v[0].r.data, basis: 'rūšies €/m² mediana ÷ eglės mediana (€/m² ' + Math.round(base) + ')' });
}
const ref = rows.filter(size).map((r) => { const s = size(r); return { f: r.remo_medziaga, g: r.profilis_serija.slice(0, 40), w: s[0], h: s[1], v: r.varcios.slice(0, 22), gl: r.stiklo_paketas.slice(0, 9), e: parseFloat(r.kaina_eur), t: r.kainos_tipas.slice(0, 16), u: r.nuoroda }; });
const js = `/* APDAILA (A): langų rėmų variantai ir patikrintų kainų taškai – SUGENERUOTA: node data/materials/apdaila/gen-langai.js (${frames.length} variantai, ${ref.length} kainų taškai iš langai.csv; rankomis neredaguoti).
   Papildo N.WIN_FRAMES (kaina: LAN-01 / LAN-03 × daugiklis, core/openings.js taiko fr.mult) ir N.Core.U_WIN (Uw – bazinio rėmo; prielaida – tikslinama). */
(function () {
  const N = (window.N = window.N || {});
  const F = N.WIN_FRAMES;
  if (!F) return;
  const A = (N.APDAILA = N.APDAILA || {});
  const en = (N.I18N = N.I18N || {}).en = (N.I18N.en || {});
  const FRAMES = ${JSON.stringify(frames).replace(/\},\{/g, '},\n    {').replace(/^\[/, '[\n    ').replace(/\]$/, '\n  ]')};
  A.windowFrames = [];
  for (const q of FRAMES) {
    F[q.k] = { name: q.n, price: q.p, mult: q.m, maker: q.g, src: { shop: q.shop, eur: q.e, url: q.url, date: q.d, basis: q.basis } };
    if (N.Core && N.Core.U_WIN) N.Core.U_WIN[q.k] = q.u;
    en[q.n] = q.en;
    A.windowFrames.push(q.k);
  }
  /* ---------- rėmų spalvos ir laminatai (RAL – skelbiamos hex reikšmės; laminatų hex apytikslis, prielaida – tikslinama) ---------- */
  const COLORS = [['#383e42', 'Antracitas RAL 7016'], ['#0e0e10', 'Juoda RAL 9005'], ['#cbd0cc', 'Šviesiai pilka RAL 7035'], ['#2f4538', 'Tamsiai žalia RAL 6005'], ['#1a2b3c', 'Tamsiai mėlyna RAL 5011'],
    ['#f1f0ea', 'Balta RAL 9016'], ['#49392d', 'Ruda RAL 8014'], ['#8c5a3c', 'Laminatas Winchester'], ['#5a3a29', 'Laminatas tamsus ąžuolas'], ['#7a3b2e', 'Laminatas mahagonis'],
    ['#c9a977', 'Laminatas natūralus ąžuolas'], ['#9b9c98', 'Laminatas betono pilka']];
  if (N.FRAME_COLORS) for (const c of COLORS) if (!N.FRAME_COLORS.some((x) => x[0].toLowerCase() === c[0])) N.FRAME_COLORS.push(c);
  /** Stiklo paketai (Ug, W/m²K) iš patikrintų pardavėjų / gamintojų duomenų (langai.csv: „2 stiklai (Ug 1,1)“, „3 stiklai (Ug 0,5 / 0,6)“). Kaina – per rėmo variantą / stilių (kainyne atskiros eilutės nėra). */
  A.glazing = [{ id: '2', name: '2 stiklai', Ug: 1.1, note: 'Ug 1,1 (pardavėjų duomenys)' }, { id: '3', name: '3 stiklai', Ug: 0.6, UgBest: 0.5, note: 'Ug 0,5–0,6 (pardavėjų duomenys)' }];
  /** Gamintojų nurodytas Uw (sistemos; ne projekto skaičiavimas): PVC 0,77–0,81 (3 stiklai) … 0,9–1,3; vertės – langai.csv stulpelis Uw. */
  A.windowUwReported = { 'PVC': '0,77–1,3', 'mediena-aliuminis': '0,9–1,3', 'aliuminis': 'nuo 0,67' };
  /** Patikrinti kainų taškai: f – rėmo medžiaga, g – profilis, w × h mm, v – varčios, gl – stiklai, e – € (t – kainos tipas: gaminys / su montavimu), u – nuoroda. */
  A.windowRef = ${JSON.stringify(ref).replace(/\},\{/g, '},\n    {').replace(/^\[/, '[\n    ').replace(/\]$/, '\n  ]')};
})();
`;
fs.writeFileSync(path.join(root, 'app/js/apdaila-langai.js'), js);
console.log('LANGAI: variantų', frames.length, frames.map((f) => f.k + '×' + f.m).join(' ').slice(0, 300), '| kainų taškų', ref.length);
