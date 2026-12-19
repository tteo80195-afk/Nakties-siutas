#!/usr/bin/env node
/* APDAILA (A): data/materials/apdaila/grindys.csv (paieškos agento rinkinys: pavadinimas, gamintojas, serija, matmenys, dekoras, kaina €, nuoroda, data,
   patikrinta) → produktų masyvas app/js/apdaila-grindys.js tarp žymų PRODUKTAI. Naudojami TIK eilutės su patikrinta = taip ir kaina.
   Kaina programoje – kainynas: (m + d) × daugiklis. Daugiklis parenkamas taip, kad gaminio kaina = CSV kaina (medžiaga, €/m²) + kainyno darbo dalis d
   (įrengimas) pagal kodą – t. y. „su įrengimu“ (prielaida – tikslinama; CSV kainos – Slovėnijos parduotuvės, EUR, gali skirtis nuo Lietuvos).
   Spalva (hex) – apytikslė, nustatoma pagal dekoro pavadinimo žodžius (procedūrinei tekstūrai); prielaida – tikslinama.
   Naudojimas: node data/materials/apdaila/gen-grindys.js          (po jo: node tools/materials-gen.js) */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../../..');
const gen = require(path.join(root, 'tools/materials-gen.js'));
const N = gen.loadApp();
const P = N.PRICES;

function parseCsv(t, D = ',') {
  t = t.replace(/^\uFEFF/, '');
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"' && t[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
    else if (c === '"') q = true;
    else if (c === D) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); f = ''; if (row.length > 1 || row[0]) rows.push(row); row = []; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const h = rows.shift();
  return rows.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i] || ''])));
}
const num = (s) => parseFloat(String(s).replace(',', '.'));
const agentRows = parseCsv(fs.readFileSync(path.join(__dirname, 'grindys.csv'), 'utf8')).filter((r) => r.patikrinta === 'taip' && r.kaina_eur_m2);
/* informatorių CSV (LT parduotuvės; „;“, kaina „9,99“, matmenys „1375×188×12“ mm) → ta pati vidinė forma */
const INF_TYPE = { 'Parketlentė': 'parketlentė', 'Laminatas': 'laminatas', 'Vinilas': 'vinilas', 'Vinilas (SPC)': 'vinilas SPC', 'Hibridinė danga': 'hibridinė', 'Plytelės grindų': 'plytelės',
  'Medinė grindų lenta': 'masyvas', 'Kamštinė danga': 'kamštis' };
const infRows = parseCsv(fs.readFileSync(path.join(__dirname, 'informatoriai-grindys.csv'), 'utf8'), ';').filter((r) => r['patikrinta (taip/ne)'] === 'taip' && INF_TYPE[r.kategorija] && /^€\/m²/.test(r.vienetas) && num(r['kaina €']) > 0)
  .map((r) => {
    const dm = /(\d+)\s*[×x]\s*(\d+)/.exec(r['matmenys (mm)']);
    const dec = r.pavadinimas.replace(/^(Laminatas|Vinilas|Parketlentė|Kamštinė danga|Hibridinė danga|Grindų plytelės|Medinė grindų lenta)\s*(SPC)?\s*/i, '').trim() || r.pavadinimas;
    return { gamintojas: r.gamintojas, serija: r.serija, tipas: INF_TYPE[r.kategorija], matmenys: r.kategorija === 'Plytelės grindų' && dm ? dm[1] + 'x' + dm[2] : '', rastas: /eglut|herring/i.test(r.pavadinimas) ? 'eglute' : 'tiesiai',
      spalva_variantai: (r['spalva/variantai'] && r['spalva/variantai'] + ' ' || '') + dec, kaina_eur_m2: String(num(r['kaina €'])), nuoroda: r.nuoroda, data: r.data };
  });
const rows = agentRows.concat(infRows);

const TYPE = {
  'laminatas': { lt: 'Laminatas', en: 'Laminate', tex: 'wood', code: 'GRI-03' },
  'vinilas SPC': { lt: 'Vinilas SPC', en: 'SPC vinyl', tex: 'wood', code: 'GRI-04' },
  'vinilas LVT': { lt: 'Vinilas LVT', en: 'LVT vinyl', tex: 'wood', code: 'GRI-04' },
  'parketlentė': { lt: 'Parketlentė', en: 'Engineered plank', tex: 'wood', code: 'GRI-05' },
  'vinilas': { lt: 'Vinilas', en: 'Vinyl', tex: 'wood', code: 'GRI-04' },
  'hibridinė': { lt: 'Hibridinė danga', en: 'Hybrid flooring', tex: 'wood', code: 'GRI-04' },
  'trisluoksnis': { lt: 'Trisluoksnė parketlentė', en: 'Three-layer engineered plank', tex: 'wood', code: 'GRI-05' },
  'dvisluoksnis': { lt: 'Dvisluoksnė parketlentė', en: 'Two-layer engineered plank', tex: 'wood', code: 'GRI-05' },
  'masyvas': { lt: 'Masyvo lenta', en: 'Solid wood plank', tex: 'wood', code: 'GRI-05' },
  'plytelės': { lt: 'Grindų plytelės', en: 'Floor tiles', tex: 'tile', code: 'GRI-07' },
  'kilimas': { lt: 'Kiliminė danga', en: 'Carpet', tex: 'carpet', code: 'GRI-18' },
  'kamštis': { lt: 'Kamštinė danga', en: 'Cork flooring', tex: 'carpet', code: 'GRI-04' },
};
/* apytikslė spalva pagal dekoro žodžius */
const WORDS = [
  [/črn|crni|crn|black|juod|nero/i, '#33302d'], [/antracit|anthracit|graphit|grafit|titanium|carbon/i, '#55575a'], [/temn|dark|tamsi|nogal|oreh|walnut|moka|cognac|wenge|espresso|coffee/i, '#6b4a33'],
  [/bel|white|bianco|balt|ivory|snow|polar|alpin/i, '#e6dfd2'], [/svetl|light|šviesi|miele|blond|sand|natur|honey|krem|cream|beige|bež|bez|latte/i, '#d4b58d'],
  [/sivi|siva|siv|grey|gray|grigio|taupe|srebrn|silver|stone|kamen|beton|cement|cenere|fumo/i, '#a5a29c'], [/rjav|brown|kostanj|chestnut|castagno|rust|tobacco|terra|bruin|dub|hrast|oak/i, '#a97d55'],
];
const hexOf = (s, tex, wood) => {
  for (const [re, h] of WORDS) if (re.test(s)) return h;
  return tex === 'carpet' ? '#8f8c88' : wood ? '#c3a27a' : '#c9c5be';
};
const slug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const used = new Set(), out = [];
for (const r of rows) {
  const T = TYPE[r.tipas];
  if (!T) { console.error('nežinomas tipas: ' + r.tipas); continue; }
  const pr = P[T.code];
  if (!pr) throw new Error('nėra kainyno kodo ' + T.code);
  const eur = num(r.kaina_eur_m2);
  const mult = Math.round(((eur + pr.d) / (pr.m + pr.d)) * 1000) / 1000;
  const herring = /eglut/.test(r.rastas) && !/\//.test(r.rastas);
  const dm = /^(\d+)[x×](\d+)$/.exec(r.matmenys || '');
  const tile = T.tex === 'tile' && dm ? [Math.round(+dm[1]) / 10, Math.round(+dm[2]) / 10] : null;
  const ser = r.serija && r.serija !== r.gamintojas ? r.serija : '';
  const fam = 'fp-' + slug([r.gamintojas, ser, r.tipas, tile ? tile.join('x') : ''].filter(Boolean).join(' '));
  let id = fam + '-' + slug(r.spalva_variantai).slice(0, 40);
  for (let k = 2; used.has(id); k++) id = fam + '-' + slug(r.spalva_variantai).slice(0, 36) + '-' + k;
  used.add(id);
  const tex = herring ? 'herring' : T.tex;
  out.push({ id, k: r.gamintojas, f: fam, n: [T.lt, r.gamintojas, ser].filter(Boolean).join(' '), ne: [T.en, r.gamintojas, ser].filter(Boolean).join(' '), x: tex, p: T.code, m: mult,
    h: hexOf(r.spalva_variantai, tex, T.tex === 'wood'), c: r.spalva_variantai, e: eur, u: r.nuoroda, d: r.data, t: tile || undefined });
}
const block = '  /* <PRODUKTAI> sugeneruota: node data/materials/apdaila/gen-grindys.js (' + out.length + ' patikrintos eilutės iš grindys.csv) – rankomis neredaguoti */\n  const PRODUKTAI = ' +
  JSON.stringify(out).replace(/\},\{/g, '},\n    {').replace(/^\[/, '[\n    ').replace(/\]$/, '\n  ]') + ';\n  /* </PRODUKTAI> */';
const file = path.join(root, 'app/js/apdaila-grindys.js');
let js = fs.readFileSync(file, 'utf8');
const a = js.indexOf('  /* <PRODUKTAI>'), b = js.indexOf('/* </PRODUKTAI> */');
if (a < 0 || b < 0) throw new Error('apdaila-grindys.js nėra žymų PRODUKTAI');
js = js.slice(0, a) + block + js.slice(b + '/* </PRODUKTAI> */'.length);
fs.writeFileSync(file, js);
const fams = new Map(); out.forEach((o) => fams.set(o.f, (fams.get(o.f) || 0) + 1));
console.log(`PRODUKTAI: ${out.length} įrašų, ${fams.size} serijų (${[...fams.values()].filter((n) => n >= 5).length} su ≥ 5 dekorų)`);
