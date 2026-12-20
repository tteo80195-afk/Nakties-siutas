/* K: informatorių kainų (darbai.csv) palyginimas su kainynu. Naudojimas: node data/informatoriai/palyginimas.js [--write]  → docs/komanda/kainos-informatoriai.md
   Eilutė „ok“, jei mūsų reikšmė patenka į informatorių [min, max] ± 15 %; kitaip „skirtumas“ – būtina `isimtis` kodai.json (testas tests/kainos-informatoriai.js). */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const csv = (txt) => { // paprastas CSV su kabutėmis
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < txt.length; i++) { const c = txt[i];
    if (q) { if (c === '"' && txt[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; } else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; } else if (c !== '\r') cur += c; }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const h = rows.shift(); return rows.filter((r) => r.length > 3).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]])));
};
function compare(N) {
  const FILES = {}; // file → eilutės; be `file` – darbai.csv (stulpelis darbas), kitu atveju x.file (pvz. papildomos-islaidos, stulpelis paslauga)
  const rowsOf = (file) => FILES[file] || (FILES[file] = csv(fs.readFileSync(path.join(__dirname, file + '.csv'), 'utf8')));
  const X = JSON.parse(fs.readFileSync(path.join(__dirname, 'kodai.json'), 'utf8'));
  return X.rows.map((x) => {
    const key = x.file ? x.key || 'paslauga' : 'darbas', D = rowsOf(x.file || 'darbai');
    const r = D.find((d) => d[key] === x[key]); const P = N.PRICES[x.code];
    if (!r || !P) return { x, miss: true };
    const k = x.k || 1, num = (v) => (v === '' || v == null ? null : +v);
    const mn = x.min != null ? x.min : num(r.min) != null ? num(r.min) * k : null, mx = x.max != null ? x.max : num(r.max) != null ? num(r.max) * k : null;
    const mid = num(r.kaina_su_pvm) != null ? num(r.kaina_su_pvm) * k : null;
    const ours = x.field === 'd' ? P.d : x.field === 'm' ? P.m : P.m + P.d;
    const lo = mn != null ? mn * 0.85 : null, hi = mx != null ? mx * 1.15 : null;
    const ok = (lo == null || ours >= lo) && (hi == null || ours <= hi);
    return { x, code: x.code, name: P.name, unit: P.u, src: P.src, ours, mn, mx, mid, ok, status: ok ? 'ok' : 'skirtumas' };
  });
}
module.exports = { compare, csv };
if (require.main === module) {
  const { load } = require(path.join(ROOT, 'tests', 'kainos-load.js')); const { N } = load();
  const R = compare(N);
  const f2 = (v) => (v == null ? '–' : (Math.round(v * 10) / 10).toString().replace('.', ','));
  const out = ['# Informatorių kainos ↔ kainynas', '', 'Generuota: `node data/informatoriai/palyginimas.js --write` (K, 2026-12-19). Šaltinis – `data/informatoriai/darbai.csv` (šaka `duomenys/informatoriai`), sąsaja – `data/informatoriai/kodai.json`. „ok“ = mūsų reikšmė informatorių intervale ±15 %.', '',
    '| Kodas | Pavadinimas | Mūsų (€) | Informatoriai min–max (vid.) | Būsena | Pastaba |', '|---|---|---|---|---|---|']
    .concat(R.filter((r) => !r.miss).map((r) => `| ${r.code} | ${r.name} (${r.unit}, ${r.x.field === 'd' ? 'darbas' : r.x.field === 'm' ? 'medžiaga' : 'viso'}) | ${f2(r.ours)} | ${f2(r.mn)}–${f2(r.mx)} (${f2(r.mid)}) | ${r.status} | ${r.x.isimtis || ''} |`));
  if (process.argv.includes('--write')) fs.writeFileSync(path.join(ROOT, 'docs', 'komanda', 'kainos-informatoriai.md'), out.join('\n') + '\n');
  console.log(out.slice(5).join('\n'));
}
