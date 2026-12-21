#!/usr/bin/env node
/* APDAILA (A): data/materials/apdaila/durys.csv (patikrinta = taip, su kaina) → app/js/apdaila-durys.js: papildo N.DOOR_TYPES gaminiais
   (Porta Doors kainoraštis, vidaXL, Hörmann garažo vartai ir kt.). Atmetami priedai (bėgiai, rankenos, kasetės, staktos, sistemos).
   Kaina programoje – kainynas: (m + d) × daugiklis; daugiklis = (CSV kaina + d) / (m + d): gaminio (varčios) kaina + kainyno įrengimo dalis d
   (prielaida – tikslinama; Porta kaina – varčios, su PVM). Naudojimas: node data/materials/apdaila/gen-durys.js */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../../..');
const N = require(path.join(root, 'tools/materials-gen.js')).loadApp();
const P = N.PRICES;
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
const agentRows = parseCsv(fs.readFileSync(path.join(__dirname, 'durys.csv'), 'utf8')).filter((r) => r.patikrinta === 'taip' && parseFloat(r.kaina_eur) > 0);
/* informatorių CSV (LT: Ermitažas per kaina24.lt; „;“, kaina „55,99“, matmenys „744×2030×40“ mm) */
const INF_KIND = { 'Vidaus durų varčia': 'vidaus varstomos', 'Lauko durys': 'lauko durys', 'Durys išorinės buto': 'lauko durys' };
const infRows = parseCsv(fs.readFileSync(path.join(__dirname, 'informatoriai-durys.csv'), 'utf8'), ';').filter((r) => r['patikrinta (taip/ne)'] === 'taip' && INF_KIND[r.kategorija] && parseFloat(String(r['kaina €']).replace(',', '.')) > 0)
  .map((r) => ({ pavadinimas: r.pavadinimas, gamintojas: r.gamintojas || r.serija || 'be gamintojo', tipas: INF_KIND[r.kategorija], matmenys_mm: r['matmenys (mm)'], kaina_eur: String(parseFloat(String(r['kaina €']).replace(',', '.'))), nuoroda: r.nuoroda, data: r.data }));
const rows = agentRows.concat(infRows);
const slug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const KIND = {
  'vidaus varstomos': { lt: 'Vidaus durys', en: 'Interior door', code: 'DUR-05', ext: false, style: 'flat', w: 80, h: 210 },
  'lauko durys': { lt: 'Lauko durys', en: 'Exterior door', code: 'DUR-02', ext: true, style: 'classic', w: 100, h: 210 },
  'vidaus stumdomos': { lt: 'Stumdomos durys', en: 'Sliding door', code: 'DUR-07', ext: false, style: 'sliding', w: 90, h: 210 },
  'vidaus paslėptos staktos': { lt: 'Vidaus durys, paslėptos staktos', en: 'Interior door, hidden frame', code: 'DUR-06', ext: false, style: 'hidden', w: 80, h: 220 },
  'garažo vartai': { lt: 'Garažo vartai', en: 'Garage door', code: 'DUR-08', ext: true, style: 'garage', w: 250, h: 212 },
};
const SKIP = /bėgis|bėgiai|kasetė|rankena|užraktas|apvad|stakt|sistema|komplektas|furnitūra|lenta\b/i;
const out = [], used = new Set();
for (const r of rows) {
  const K = KIND[r.tipas];
  if (!K || !r.gamintojas || SKIP.test(r.pavadinimas)) continue;
  const eur = parseFloat(r.kaina_eur), pr = P[K.code];
  if (eur < 40) continue;
  const mm = /(\d{3,4})\s*[x×]\s*(\d{3,4})/.exec(r.matmenys + ' ' + r.pavadinimas);
  const w = mm ? Math.round(+mm[1] / 10) : K.w, h = mm ? Math.round(+mm[2] / 10) : K.h;
  let key = 'dp-' + slug(r.pavadinimas).slice(0, 52);
  for (let k = 2; used.has(key); k++) key = key.slice(0, 48) + '-' + k;
  used.add(key);
  const nm = r.pavadinimas.replace(/\s+/g, ' ').slice(0, 80);
  out.push({ k: key, n: nm, lt: K.lt, en: K.en, p: K.code, m: Math.round(((eur + pr.d) / (pr.m + pr.d)) * 1000) / 1000, ext: K.ext, s: K.style, w, h, e: eur, u: r.nuoroda, d: r.data, g: r.gamintojas,
    c: /\.lt\/|portadoors\.com\/lt\//.test(r.nuoroda) ? 'LT' : /\.si\//.test(r.nuoroda) ? 'SI' : '–', s2: (() => { try { return new URL(r.nuoroda).hostname.replace(/^www\./, ''); } catch (e) { return 'gamintojo kainoraštis'; } })() });
}
const js = `/* APDAILA (A): durų gaminiai (Porta Doors kainoraštis, vidaXL, Hörmann ir kt.) – SUGENERUOTA: node data/materials/apdaila/gen-durys.js
   (${out.length} patikrintų eilučių iš durys.csv; rankomis neredaguoti). Papildo N.DOOR_TYPES. Kaina = gaminio (varčios) kaina su PVM + kainyno įrengimo dalis d. */
(function () {
  const N = (window.N = window.N || {});
  const D = N.DOOR_TYPES;
  if (!D) return;
  const A = (N.APDAILA = N.APDAILA || {});
  const en = (N.I18N = N.I18N || {}).en = (N.I18N.en || {});
  const PRODUKTAI = ${JSON.stringify(out).replace(/\},\{/g, '},\n    {').replace(/^\[/, '[\n    ').replace(/\]$/, '\n  ]')};
  A.doorProducts = [];
  /* ---------- slaptų durų variantai (slaptam kambariui). Kaina = DUR-06 (m 450 + d 100 = 550 €) × daugiklis; patikrinimas 2026-12-20 (data/materials/apdaila/slaptos-durys-2.csv):
     • sienos plokštė (nematomos durys su paslėpta stakta, gruntuotos): LT 350–595 € / kompl. (durunamai.lt, loza-baltija.lt, duruideja.lt, eurodurys.lt; PVM dažniausiai nenurodytas) → ×1,0 (550 € su montavimu);
     • knygų lentyna: Rockler InvisiDoor 1348–1458 USD, Murphy Door 1695 USD (ne EUR, be pristatymo) → ≈ 1 300 € → ×2,4 (prielaida – tikslinama);
     • veidrodis: nematomos durys, paruoštos veidrodžiui, 652 € + veidrodis ≈ 120 € → ×1,4 (prielaida – tikslinama);
     • grindų liukas: vidaus liuko su kopėčiomis kainų nerasta (rasti tik lauko aliuminio 975–1254 €) → ×1,3 (prielaida – tikslinama).
     secret – vaizdavimo žymė P / I 3D (wall = sienos plokštė, bookcase = sukama knygų lentyna (o.open °), mirror = veidrodis, hatch = grindų liukas); style – 'hidden'. ---------- */
  const SECRET = [
    ['secret-wall', 'Slaptos durys – sienos plokštė (apdaila kaip siena)', 'Secret door – wall panel', 1.0, 'wall'],
    ['secret-bookcase', 'Slaptos durys – knygų lentyna', 'Secret door – bookcase', 2.4, 'bookcase'],
    ['secret-mirror', 'Slaptos durys – veidrodis', 'Secret door – mirror', 1.4, 'mirror'],
    ['secret-hatch', 'Slaptas grindų liukas', 'Secret floor hatch', 1.3, 'hatch'],
  ];
  for (const [k, nm, e, mult, kind] of SECRET) {
    D[k] = { name: nm, ext: false, price: 'DUR-06', mult, w: kind === 'hatch' ? 80 : 90, h: kind === 'hatch' ? 80 : 210, style: 'hidden', secret: kind, assumed: true };
    en[nm] = e;
  }
  for (const q of PRODUKTAI) {
    const name = q.lt + ' – ' + q.n;
    D[q.k] = { name, ext: q.ext, price: q.p, mult: q.m, w: q.w, h: q.h, style: q.s, maker: q.g,
      src: { shop: q.s2, country: q.c, eur: q.e, url: q.u, date: q.d, kind: 'varčios kaina su PVM (be staktos; prielaida – tikslinama)' } };
    en[name] = q.en + ' – ' + q.n;
    A.doorProducts.push(q.k);
  }
})();
`;
fs.writeFileSync(path.join(root, 'app/js/apdaila-durys.js'), js);
console.log('DURYS:', out.length, 'įrašų', JSON.stringify(out.reduce((a, o) => ((a[o.lt] = (a[o.lt] || 0) + 1), a), {})));
