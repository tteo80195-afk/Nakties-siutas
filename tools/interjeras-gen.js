#!/usr/bin/env node
/* Interjero katalogo duomenų generatorius: data/catalog/ik/*.csv (tikros prekės: pavadinimas, matmenys, spalva, kaina, nuoroda, data) → app/js/ik-data-<grupė>.js.
   Naudoja tą patį CSV importą kaip programa (N.IK.fromCSV), todėl tipo atpažinimas ir praleisti įrašai sutampa. Neredaguoti išvesties ranka.
   Naudojimas: node tools/interjeras-gen.js [--report]   (išvesties failai: ik-data-sviestuvai.js, ik-data-baldai.js, ik-data-dekoras.js) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
const src = path.join(R, 'data', 'catalog', 'ik');
const w = { N: { ITEMS: {}, PRICES: {} } }; w.window = w; vm.createContext(w);
['interjeras-tipai.js', 'interjeras-katalogas.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(R, 'app', 'js', f), 'utf8'), w, { filename: f }));
const IK = w.N.IK;
const files = fs.existsSync(src) ? fs.readdirSync(src).filter((f) => f.endsWith('.csv')).sort() : [];
const seen = new Set(), all = [], skipped = {}, perFile = {};
files.forEach((f) => {
  const r = IK.fromCSV(fs.readFileSync(path.join(src, f), 'utf8'));
  perFile[f] = { rows: r.rows.length, skipped: r.skipped.length };
  r.skipped.forEach((x) => { const k = x.why.replace(/\(.*\)/, '').trim(); (skipped[k] = skipped[k] || []).push(f + ': ' + x.name.slice(0, 60)); });
  r.rows.forEach((row) => { const k = row.url || row.id; if (seen.has(k + '|' + row.color + '|' + row.w + 'x' + row.d + 'x' + row.h)) return; seen.add(k + '|' + row.color + '|' + row.w + 'x' + row.d + 'x' + row.h); row.file = f; all.push(row); });
});
const COLS = ['id', 'cat', 'sub', 'name', 'brand', 'series', 'w', 'd', 'h', 'round', 'color', 'hex', 'mat', 'price', 'unit', 'src', 'date', 'status', 'url', 'type', 'sku', 'lm', 'K', 'W', 'ip'];
const SHARD = (r) => (r.cat === 'Šviestuvai' ? 'sviestuvai' : r.cat === 'Dekoras' ? 'dekoras' : 'baldai');
const by = {};
all.forEach((r) => { (by[SHARD(r)] = by[SHARD(r)] || []).push(r); });
['sviestuvai', 'baldai', 'dekoras'].forEach((k) => {
  const rows = (by[k] || []).map((r) => COLS.map((c) => (r[c] === undefined || r[c] === 0 || r[c] === '' || r[c] === false ? null : r[c])));
  rows.forEach((a) => { while (a.length && a[a.length - 1] === null) a.pop(); });
  const out = '/* Sugeneruota: node tools/interjeras-gen.js iš data/catalog/ik/*.csv (' + rows.length + ' eil.). Tikros prekės: pavadinimas, matmenys, spalva, kaina, nuoroda, data. Rankomis neredaguoti. */\n(window.IK_DATA = window.IK_DATA || []).push({ cols: ' + JSON.stringify(COLS) + ',\n rows: [\n' + rows.map((a) => JSON.stringify(a)).join(',\n') + '\n] });\n';
  fs.writeFileSync(path.join(R, 'app', 'js', 'ik-data-' + k + '.js'), out);
  console.log('ik-data-' + k + '.js: ' + rows.length + ' eil., ' + Math.round(out.length / 1024) + ' kB');
});
console.log('iš viso eilučių:', all.length, JSON.stringify(perFile));
if (process.argv.includes('--report')) Object.keys(skipped).forEach((k) => console.log('PRALEISTA (' + k + '): ' + skipped[k].length + '\n   ' + skipped[k].slice(0, 12).join('\n   ')));
else Object.keys(skipped).forEach((k) => console.log('praleista (' + k + '): ' + skipped[k].length));
