#!/usr/bin/env node
/* APDAILA (A): grindjuostės (+ karnizai), palangės, laiptų apdaila, RAL / NCS spalvos → app/js/apdaila-papildymai.js (duomenys; ne N.MAT).
   Šaltiniai: grindjuostes.csv, palanges.csv, laiptai.csv, dazai-spalvos.csv (paieškos agentų rinkiniai: tik faktai – pavadinimas, gamintojas, matmenys, kaina, nuoroda, data).
   Prielaidos: kainos – kaip parduotuvėje (dažnai su PVM, žr. šaltinį), be montavimo; montavimas – A.trimLabour (apdaila-sienos.js). Naudojimas: node data/materials/apdaila/gen-papildymai.js */
const fs = require('fs'), path = require('path');
const dir = __dirname, out = path.join(dir, '../../../app/js/apdaila-papildymai.js');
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
const read = (f) => parseCsv(fs.readFileSync(path.join(dir, f), 'utf8'), ';');
const slug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const maker = (g) => { const m = /\(([^)]+)\)/.exec(g || ''); const s = String(g || '').trim(); return /^n\/d/i.test(s) ? (m ? m[1] : '') : s; };
const seen = new Set();
const uid = (p, s) => { let id = p + slug(s).slice(0, 52), k = 2; while (seen.has(id)) id = p + slug(s).slice(0, 48) + '-' + k++; seen.add(id); return id; };
const isoDate = (d) => String(d || '').slice(0, 10);

const trims = [];
for (const r of read('grindjuostes.csv')) {
  const eur = num(r['kaina €']);
  if (!(eur > 0.2 && eur < 80) || !/€\/m/.test(r['vienetas'])) continue;
  const dm = /h\s*(\d+)[^\d]+s\s*(\d+)[^\d]+L\s*(\d+)/i.exec(r['matmenys (mm)']) || null;
  const t3 = /(\d{2,3})\s*[x×]\s*(\d{2,3})\s*[x×]\s*(\d{3,4})/.exec(r.pavadinimas);
  const h = dm ? +dm[1] : t3 ? Math.max(+t3[1], +t3[2]) : null, s = dm ? +dm[2] : t3 ? Math.min(+t3[1], +t3[2]) : null, len = dm ? +dm[3] / 1000 : t3 ? +t3[3] / 1000 : null;
  trims.push({ id: uid('tr-', r.pavadinimas + ' ' + (r.serija || '')), kind: 'skirting', n: r.pavadinimas.replace(/\s+/g, ' ').slice(0, 90), g: maker(r.gamintojas), mat: r['medžiaga'], col: r['spalva/variantai'].slice(0, 60), w: h, h: s, len, eurM: Math.round(eur * 100) / 100, u: r.nuoroda, d: isoDate(r.data) });
}
const sills = [];
for (const r of read('palanges.csv')) {
  const eur = num(r['kaina €']), un = r['vienetas'], L = /L\s*(\d+)/i.exec(r['matmenys (mm)']), dep = /gylis\s*(\d+)|plotis\s*(\d+)/i.exec(r['matmenys (mm)']);
  let eurM = null;
  if (/€\/m\b/.test(un)) eurM = eur;
  else if (L && /€\/vnt/.test(un)) eurM = eur / (+L[1] / 1000);
  else if (L && /kompl\.\s*\((\d+)/.test(un)) eurM = eur / +/kompl\.\s*\((\d+)/.exec(un)[1] / (+L[1] / 1000);
  if (!(eurM > 0.5 && eurM < 400)) continue;
  sills.push({ id: uid('sl-', r.pavadinimas + ' ' + (r['matmenys (mm)'] || '')), kind: /isores/.test(r.kategorija) ? 'out' : 'in', n: r.pavadinimas.replace(/\s+/g, ' ').slice(0, 90), g: maker(r.gamintojas), mat: r['medžiaga'], col: r['spalva/variantai'].slice(0, 40), d: dep ? +(dep[1] || dep[2]) : null, len: L ? +L[1] / 1000 : null, eurM: Math.round(eurM * 100) / 100, u: r.nuoroda, dt: isoDate(r.data) });
}
const stairs = [];
for (const r of read('laiptai.csv')) {
  const eur = num(r['kaina €']), un = r['vienetas'];
  if (!(eur > 0.5 && eur < 2000)) continue;
  const kit = /kompl\.\s*\((\d+)/.exec(un);
  const per = /€\/m\b/.test(un) ? 'm' : 'vnt';
  stairs.push({ id: uid('st-', r.pavadinimas), kind: r.kategorija.replace('laiptu-', ''), n: r.pavadinimas.replace(/\s+/g, ' ').slice(0, 90), g: maker(r.gamintojas), mat: r['medžiaga'], col: r['spalva/variantai'].slice(0, 40), dims: r['matmenys (mm)'].slice(0, 60), eur: Math.round((kit ? eur / +kit[1] : eur) * 100) / 100, per, u: r.nuoroda, dt: isoDate(r.data) });
}
const cols = read('dazai-spalvos.csv'), colRows = [];
const raw = fs.readFileSync(path.join(dir, 'dazai-spalvos.csv'), 'utf8').split(/\r?\n/).filter(Boolean);
for (const l of raw) { const f = l.split(';'); if (/^(RAL|NCS)/.test(f[0]) && /^#[0-9a-f]{6}$/i.test(f[3])) colRows.push({ code: f[0], sys: f[1].replace(' Classic', ''), n: f[2], hex: f[3].toLowerCase() }); }

const J = (a) => JSON.stringify(a).replace(/\},\{/g, '},\n    {');
const txt = `/* APDAILA (A): grindjuostės, palangės, laiptų apdaila, RAL / NCS spalvos – SUGENERUOTA: node data/materials/apdaila/gen-papildymai.js (rankomis neredaguoti).
   Šaltiniai – parduotuvių ir gamintojų puslapiai (url + data kiekvienam įrašui); kainos kaip skelbiamos (dažnai su PVM, be montavimo); RAL / NCS hex – apytikslės ekrano vertės (nėra privalomos). */
(function () {
  const N = (window.N = window.N || {});
  const A = (N.APDAILA = N.APDAILA || {});
  A.trims = (A.trims || []).concat(${J(trims)});
  A.sills = ${J(sills)};
  A.stairFinish = ${J(stairs)};
  A.paintColours = ${J(colRows)};
  /** Laiptų apdailos kaina: pakopoms / dangoms – vnt. (pakopų skaičius), turėklams – m. */
  A.stairCost = (id, qty) => { const s = A.stairFinish.find((x) => x.id === id); return s ? Math.round(s.eur * qty * 100) / 100 : null; };
})();
`;
fs.writeFileSync(out, txt);
console.log('papildymai: grindjuostės ' + trims.length + ', palangės ' + sills.length + ' (vidaus ' + sills.filter((x) => x.kind === 'in').length + '), laiptai ' + stairs.length + ', spalvos ' + colRows.length);
