#!/usr/bin/env node
/* APDAILA (A): data/materials/apdaila/sienos.csv ir lubos.csv (paieškos agento rinkiniai; patikrinta = taip) → app/js/apdaila-sienos.js
   (N.MAT: sienų plytelės, tapetai, dekoratyvinis tinkas / 3D ir medinės plokštės / akmens imitacija, lubų plokštės ir GK) + data/materials/apdaila/dazai.json (dažų gaminių nuoroda).
   €/m² išvedamas TIK kai vienetas aiškus: „€/m²“; ritinys (plotis × ilgis); pakuotė / dėžė (m² nurodytas arba vnt. × matmuo); vnt. su matmeniu; lakštas.
   Jei pastaboje yra „įprasta X“ – naudojama įprasta (ne akcijos) kaina. Kaina programoje – kainynas: (m + d) × daugiklis; daugiklis = (CSV €/m² + d) / (m + d), kaip grindims.
   Spalva (hex) – apytikslė pagal pavadinimo žodžius; prielaida – tikslinama. Naudojimas: node data/materials/apdaila/gen-sienos-lubos.js && node tools/materials-gen.js */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../../..');
const N = require(path.join(root, 'tools/materials-gen.js')).loadApp();
const P = N.PRICES;
function parseCsv(t) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"' && t[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); f = ''; if (row.length > 1 || row[0]) rows.push(row); row = []; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const h = rows.shift();
  return rows.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i] || ''])));
}
const read = (f) => parseCsv(fs.readFileSync(path.join(__dirname, f), 'utf8')).filter((r) => r.patikrinta === 'taip' && r.kaina_eur);
const num = (s) => parseFloat(String(s).replace(',', '.'));
const slug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** Kaina: „įprasta“ iš pastabos, kitaip nurodyta. */
function priceOf(r) { const m = /įprasta\s*(?:kaina\s*)?(\d+(?:[.,]\d+)?)/i.exec(r.pastaba); return m ? num(m[1]) : num(r.kaina_eur); }
/** matmenys → [a, b] cm (a × b; mm arba m atpažįstama) arba null */
function dims(s) {
  const m = /(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|m)\b/i.exec(s);
  if (!m) return null;
  const k = { mm: 0.1, cm: 1, m: 100 }[m[3].toLowerCase()];
  return [num(m[1]) * k, num(m[2]) * k];
}
const m2Text = (s) => { const m = /(\d+(?:[.,]\d+)?)\s*m²/.exec(s); return m ? num(m[1]) : null; };
/** €/m² iš eilutės arba null. */
function perM2(r) {
  const p = priceOf(r), u = r.vienetas, d = dims(r.matmenys), txt = r.matmenys + ' ' + r.pastaba;
  if (!(p > 0)) return null;
  if (/€\/m²/.test(u)) return p;
  if (/ritin/.test(u)) { const q = /(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*m\b/.exec(r.matmenys); return q ? p / (num(q[1]) * num(q[2])) : null; }
  if (/pak|dėž|ritė/.test(u) && !/ritė/.test(u)) {
    const a = m2Text(r.matmenys) || m2Text(r.pastaba);
    if (a) return p / a;
    const n = /(\d+)\s*vnt/.exec(r.matmenys);
    return d && n ? p / ((d[0] * d[1]) / 1e4 * +n[1]) : null;
  }
  if (/vnt|lakšt/.test(u)) { const a = m2Text(r.matmenys); if (a && !/pak/.test(r.matmenys)) return p / a; return d ? p / ((d[0] * d[1]) / 1e4) : null; }
  return null;
}
const WORDS = [[/juod|black|nero|antracit|grafit|graphit/i, '#3d3d3f'], [/balt|white|bianco|snow|ivory|baltas|blanca/i, '#e8e4da'], [/pilk|grey|gray|grigio|beton|cement|silver|sidabr/i, '#a9a7a2'],
  [/rud|brown|ąžuol|azuol|oak|riešut|walnut|tikmed|medžio|mediena|koriz|wood|cognac/i, '#a47a52'], [/smėl|smel|beige|bež|sand|kremin|cream|latte|taupe|marmur|travert/i, '#d2c3a8'],
  [/mėlyn|blue|navy/i, '#5f7a99'], [/žal|green|sage|olive/i, '#7a8c70'], [/raud|red|terakot|bordo|plyt|brick/i, '#a9553f'], [/gelt|yellow|gold|auks/i, '#d1b25a']];
const hexOf = (s, def) => { for (const [re, h] of WORDS) if (re.test(s)) return h; return def; };

const out = [], used = new Set();
const KINDS = [ // [tipo prefiksas, skirtingi parametrai]
  { re: /^sienu plytele/, group: 'tile', lt: 'Sienų plytelės', en: 'Wall tiles', tex: 'tile', code: 'SAP-04', def: '#d6d1c7' },
  { re: /^tapetai/, group: 'wall', lt: 'Tapetai', en: 'Wallpaper', tex: 'plaster', code: 'SAP-03', def: '#d9d4c8' },
  { re: /^(dekoratyvinis tinkas|3D siena|medine plokste|akmens imitacija)/, group: 'wall', lt: null, en: null, tex: 'plaster', code: 'SAP-05', def: '#cfc8ba' },
  { re: /^(kasetines|gipso kartonas$|dazytos)/, group: 'ceil', lt: null, en: null, tex: 'plaster', code: 'LUB-01', def: '#efede8', ceil: true },
];
const LT_OF = { 'dekoratyvinis tinkas': ['Dekoratyvinis tinkas', 'Decorative plaster'], '3D siena': ['3D sienų plokštės', '3D wall panels'], 'medine plokste': ['Medinės sienų plokštės', 'Wood wall panels'],
  'akmens imitacija': ['Akmens imitacija', 'Stone-look cladding'], 'kasetines': ['Lubų plokštės', 'Ceiling panels'], 'gipso kartonas': ['Gipso kartono lubos', 'Plasterboard ceiling'] };
const rows = read('sienos.csv').map((r) => Object.assign({ _w: 1 }, r)).concat(read('lubos.csv').map((r) => Object.assign({ _w: 0 }, r)));
const skipped = {};
for (const r of rows) {
  const K = KINDS.find((k) => k.re.test(r.tipas));
  if (!K) continue;
  const eur = perM2(r);
  if (!(eur > 0.5 && eur < 400) || !r.gamintojas) { skipped[r.tipas] = (skipped[r.tipas] || 0) + 1; continue; }
  const pr = P[K.code], mult = Math.round(((eur + pr.d) / (pr.m + pr.d)) * 1000) / 1000;
  const key = Object.keys(LT_OF).find((k) => r.tipas.startsWith(k));
  const lt = K.lt || (key && LT_OF[key][0]) || r.tipas, en = K.en || (key && LT_OF[key][1]) || r.tipas;
  const fam = 'sp-' + slug(lt + ' ' + r.gamintojas);
  let id = 'sp-' + slug(r.gamintojas + ' ' + r.pavadinimas).slice(0, 56);
  for (let k = 2; used.has(id); k++) id = id.slice(0, 52) + '-' + k;
  used.add(id);
  const dm = K.tex === 'tile' ? dims(r.matmenys) : null;
  const title = r.pavadinimas.replace(/\s+/g, ' ').slice(0, 90);
  out.push({ id, k: r.gamintojas, g: K.group, f: fam, fn: lt + ' ' + r.gamintojas, fe: en + ' ' + r.gamintojas, n: title, x: K.tex, p: K.code, m: mult, h: hexOf(r.pavadinimas + ' ' + r.spalva_variantai, K.def),
    t: dm ? dm.map((v) => Math.round(v * 10) / 10) : undefined, e: Math.round(eur * 100) / 100, u: r.nuoroda, d: r.data, s: (() => { try { return new URL(r.nuoroda).hostname.replace(/^www\./, ''); } catch (e) { return 'parduotuvė'; } })() });
}

/* ---------- lubos su nišomis, šešėline siūle ir LED (patikrintos darbo / gaminių kainos iš lubos.csv) ----------
   Prielaida – tikslinama: 1 m nišos / siūlės / LED juostos 1 m² lubų (kambarys ~4 × 4 m: perimetras ≈ plotas). Kaina = LUB-01 / LUB-02 + priedai €/m² → daugiklis. */
const lub = read('lubos.csv');
const rowOf = (re) => lub.find((r) => re.test(r.pavadinimas));
const nisa = rowOf(/GK nišos užuolaidoms ir apšvietimui/), sesel = rowOf(/šešėlinės siūlės/), ledStrip = rowOf(/V-tac 10W\/m/), ledProf = rowOf(/LUMINES Lum-A2-Sur/), stretchLed = rowOf(/įtempiamos lubos su LED juostomis/);
const eurOf = (r) => (r ? num(r.kaina_eur) : 0);
const ledPerM = (ledStrip ? eurOf(ledStrip) / 5 : 0) + (ledProf ? eurOf(ledProf) / 2 : 0); // juosta ritė 5 m; profilis vnt. 2 m (prielaida)
const CEIL_EXTRA = [];
const addCeil = (k, nm, en, code, extra, src, hex) => {
  if (!(extra > 0) || !src) return;
  const pr = P[code], mult = Math.round(((pr.m + pr.d + extra) / (pr.m + pr.d)) * 1000) / 1000;
  CEIL_EXTRA.push({ id: 'lb-' + k, n: nm, ne: en, p: code, m: mult, h: hex, e: Math.round(extra * 100) / 100, u: src.nuoroda, d: src.data, s: (() => { try { return new URL(src.nuoroda).hostname.replace(/^www\./, ''); } catch (e) { return 'parduotuvė'; } })() });
};
addCeil('gk-nisa', 'GK lubos su perimetro niša (užuolaidoms / apšvietimui)', 'Plasterboard ceiling with perimeter niche', 'LUB-01', eurOf(nisa), nisa, '#efede8');
addCeil('gk-sesel', 'GK lubos su šešėline siūle', 'Plasterboard ceiling with shadow gap', 'LUB-01', eurOf(sesel), sesel, '#efede8');
addCeil('gk-nisa-led', 'GK lubos su niša ir LED juosta', 'Plasterboard ceiling with niche and LED strip', 'LUB-01', eurOf(nisa) + ledPerM, ledStrip, '#f1ede4');
addCeil('intemp-led', 'Įtempiamos lubos su LED / niša', 'Stretch ceiling with LED / niche', 'LUB-02', eurOf(stretchLed) - P['LUB-02'].d, stretchLed, '#f4f2ee');

/* ---------- karnizai / grindjuostės (lubų–sienų apdailos juostelės, ilgis 2 m): €/m iš patikrintų eilučių; grindjuosčių montavimas 7 €/m (MB Aremada) ---------- */
const TRIMS = lub.filter((r) => /karniz/i.test(r.tipas) && num(r.kaina_eur) > 0).map((r) => {
  const d = /(\d+)\s*x\s*(\d+)\s*x\s*(\d+)\s*mm/i.exec(r.matmenys), n = /(\d+)\s*vnt\.\)/.exec(r.vienetas), len = d ? +d[3] / 1000 : 2, pcs = n ? +n[1] : 1;
  const skirting = /grindjuost/i.test(r.pavadinimas);
  return { id: 'tr-' + slug(r.pavadinimas).slice(0, 48), kind: skirting ? 'skirting' : 'cornice', n: r.pavadinimas.replace(/\s+/g, ' ').slice(0, 90), g: r.gamintojas, w: d ? +d[1] : null, h: d ? +d[2] : null, len,
    eurM: Math.round((priceOf(r) / (pcs * len)) * 100) / 100, u: r.nuoroda, d: r.data };
});
const skirtLabour = rowOf(/grindjuosčių montavimas/);

const js = `/* APDAILA (A): sienų ir lubų gaminiai (plytelės, tapetai, tinkas, 3D / medinės plokštės, akmens imitacija, lubų plokštės) – SUGENERUOTA:
   node data/materials/apdaila/gen-sienos-lubos.js (${out.length} patikrintų eilučių iš sienos.csv ir lubos.csv; rankomis neredaguoti). Papildo N.MAT po catalog-plus.js.
   €/m² = CSV kaina (įprasta, ne akcijos; Moki Veži, Varlė, LT) + kainyno darbo dalis d; spalva apytikslė (prielaida – tikslinama). */
(function () {
  const N = (window.N = window.N || {});
  const M = N.MAT;
  if (!M) return;
  const A = (N.APDAILA = N.APDAILA || {});
  const en = (N.I18N = N.I18N || {}).en = (N.I18N.en || {});
  const PRODUKTAI = ${JSON.stringify(out).replace(/\},\{/g, '},\n    {').replace(/^\[/, '[\n    ').replace(/\]$/, '\n  ]')};
  const CEIL_EXTRA = ${JSON.stringify(CEIL_EXTRA)};
  for (const q of CEIL_EXTRA) {
    M[q.id] = { id: q.id, group: 'ceil', name: q.n, short: q.n, tex: 'plaster', color: q.h, price: q.p, mult: q.m, fam: 'lb-nisos', famName: 'Lubos su nišomis ir LED', colName: q.n,
      src: { shop: q.s, country: 'LT', eur: q.e, url: q.u, date: q.d, kind: 'priedas €/m² (1 m nišos / LED 1 m² lubų; prielaida – tikslinama)' } };
    en[q.n] = q.ne;
  }
  /** Karnizai ir grindjuostės (2 m juostelės): kind cornice | skirting, w × h mm, eurM = € už metrą (gaminys). trimLabour – montavimas € / m (grindjuostėms). */
  A.trims = ${JSON.stringify(TRIMS)};
  A.trimLabour = ${JSON.stringify(skirtLabour ? { skirting: { eurM: num(skirtLabour.kaina_eur), u: skirtLabour.nuoroda, d: skirtLabour.data } } : {})};
  /** Juostelių kaina €: perimetras (m) × (gaminys €/m × 1,1 atliekos + montavimas); atliekų 10 % – prielaida – tikslinama. */
  A.trimCost = (id, lengthM) => { const t = A.trims.find((x) => x.id === id); if (!t) return null; const lab = (A.trimLabour[t.kind] || {}).eurM || 0; return Math.round(lengthM * (t.eurM * 1.1 + lab) * 100) / 100; };
  A.wallSeries = [];
  const seen = new Map();
  for (const q of PRODUKTAI) {
    if (!seen.has(q.f)) { seen.set(q.f, { id: q.f, name: q.fn, group: q.g, items: 0 }); A.wallSeries.push(seen.get(q.f)); }
    seen.get(q.f).items++;
    const o = { id: q.id, group: q.g, name: q.fn + ' – ' + q.n, short: q.n.slice(0, 40), tex: q.x, color: q.h, price: q.p, mult: q.m, fam: q.f, famName: q.fn, colName: q.n,
      src: { shop: q.s, country: 'LT', eur: q.e, url: q.u, date: q.d, kind: 'gaminys, €/m² (be įrengimo)' } };
    if (q.t) { o.tile = q.t[0]; o.tileWH = q.t.slice(); }
    M[q.id] = o;
    en[o.name] = q.fe + ' – ' + q.n;
  }
})();
`;
fs.writeFileSync(path.join(root, 'app/js/apdaila-sienos.js'), js);
// dažų gaminių nuoroda (neįtraukiama į kainą – dažų kaina kainyne SAP-02 apima medžiagą ir darbą)
const paints = read('sienos.csv').filter((r) => /^daznas/.test(r.tipas)).map((r) => ({ pavadinimas: r.pavadinimas, gamintojas: r.gamintojas, serija: r.serija, blizgesys: r.tipas.replace('daznas ', ''), pakuote: r.matmenys, kaina_eur: priceOf(r),
  spalvos: r.spalva_variantai, nuoroda: r.nuoroda, data: r.data }));
fs.writeFileSync(path.join(__dirname, 'dazai.json'), JSON.stringify({ _apie: 'Dažų gaminiai (patikrinta = taip, sienos.csv); NCS kodai – iš gamintojo spalvų puslapių, atitiktis konkrečiam produktui tikrintina. Į kainą neįtraukta.', dazai: paints }, null, 1) + '\n');
const byG = {}; out.forEach((o) => { byG[o.g + ':' + o.x + ':' + o.p] = (byG[o.g + ':' + o.x + ':' + o.p] || 0) + 1; });
console.log('SIENOS/LUBOS:', out.length, 'įrašų', JSON.stringify(byG), '| dažų', paints.length, '| praleista', JSON.stringify(skipped));
