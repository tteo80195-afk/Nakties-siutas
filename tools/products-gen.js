#!/usr/bin/env node
/* Modulis A (agentas MA): produktų šeimos (GRK-25/26) → app/js/core/products-data.js (N.PRODUCT_FAMILIES).
   Šaltinis: Claude Sheet „Baldų ir medžiagų katalogas“, lapas „Produktų šeimos“ – eksportas data/products/src/produktu-seimos-rev*.json
   (readCells A1:L…). Šeimų aprašai (parametrai, kainos, prielaidos) – data/products/<šeima>.json; kiekvienas skaičius objekte su "src"
   turi būti tos lapo eilutės tekste (Reikšmės, Kaina, Taisyklė, Matmenys, Pastabos), kitaip generavimas krenta – taip kaina neatitrūksta nuo lapo.
   Naudojimas: node tools/products-gen.js [--check] */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const dir = path.join(root, 'data/products');
const srcFile = fs.readdirSync(path.join(dir, 'src')).filter((f) => /^produktu-seimos-rev\d+\.json$/.test(f)).sort((a, b) => +b.match(/\d+/)[0] - +a.match(/\d+/)[0])[0];
const SRC = JSON.parse(fs.readFileSync(path.join(dir, 'src', srcFile), 'utf8'));
const rows = {};
Object.values(SRC.rows).forEach((r) => { if (/^PS-\d/.test(r[0])) rows[r[0]] = r; });
const numsOf = (r) => {
  const t = [r[4], r[5], r[6], r[7], r[11]].filter(Boolean).join(' ').replace(/−/g, '-');
  return new Set((t.match(/[-+]?\d+(?:,\d+)?/g) || []).map((x) => +x.replace(',', '.')).concat((t.match(/\d+(?:,\d+)?/g) || []).map((x) => +x.replace(',', '.'))));
};
const errs = [];
let checked = 0;
const walk = (o, where) => {
  if (!o || typeof o !== 'object') return;
  if (o.src && typeof o.src === 'string') {
    const r = rows[o.src];
    if (!r) { errs.push(where + ': nėra lapo eilutės ' + o.src); return; }
    const N = numsOf(r);
    const each = (v, w) => {
      if (typeof v === 'number') { checked++; if (!N.has(v)) errs.push(`${w}: ${v} nėra eilutėje ${o.src}`); }
      else if (Array.isArray(v)) v.forEach((x, i) => each(x, w + '[' + i + ']'));
      else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => { if (k !== 'src' && k !== 'basis') each(x, w + '.' + k); });
    };
    Object.entries(o).forEach(([k, v]) => { if (!['src', 'basis', 'cheap', 'dear', 'name', 'note', 'cfg'].includes(k)) each(v, where + '.' + k); });
    return;
  }
  Object.entries(o).forEach(([k, v]) => { if (k !== 'assume') walk(v, where + '.' + k); });
};
const fams = {};
fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().forEach((f) => {
  const F = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  walk(F, F.id);
  F.sheetRows = Object.keys(rows).filter((id) => JSON.stringify(F).includes('"' + id + '"'));
  F.sources = F.sheetRows.map((id) => ({ id, param: rows[id][3], rule: rows[id][6], source: rows[id][8], date: rows[id][9], status: rows[id][10] }));
  fams[F.id] = F;
});
if (errs.length) { console.error('PRODUKTŲ ŠEIMOS – neatitikimai lapui:\n' + errs.join('\n')); process.exit(1); }
const meta = { sheet: SRC.source, artifact: SRC.artifact, revision: SRC.revision, read: SRC.read, rows: Object.keys(rows).length, checked };
const js = `/* Sugeneruota (node tools/products-gen.js) iš ${'data/products/src/' + srcFile} ir data/products/*.json – rankomis neredaguoti. */
(function () {
  const N = (window.N = window.N || {});
  N.PRODUCT_FAMILIES = ${JSON.stringify(fams)};
  N.PRODUCT_FAMILIES_META = ${JSON.stringify(meta)};
})();
`;
const out = path.join(root, 'app/js/core/products-data.js');
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  console.log(cur === js ? `products-data.js atnaujintas (${Object.keys(fams).length} šeimos, ${checked} skaičių sutikrinta su lapu)` : 'products-data.js PASENĘS – paleiskite node tools/products-gen.js');
  process.exit(cur === js ? 0 : 1);
}
fs.writeFileSync(out, js);
console.log(`app/js/core/products-data.js: ${Object.keys(fams).length} šeimos (${Object.keys(fams).join(', ')}), lapo eilučių ${meta.rows}, sutikrinta skaičių ${checked}`);
