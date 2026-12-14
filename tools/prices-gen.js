// Kainų katalogo lentelė „Namo konfigūratorius – kainų katalogas“ (lapas „Katalogas“, readCells A1:M286 JSON) → app/js/prices-sheet.js.
// Paleidimas: node tools/prices-gen.js <eksportas.json> [--only=BAL,VIR] [--rev=42]
//   --only – atnaujinti tik nurodytų ID prefiksų eilutes (kitos lieka iš esamo failo); be jo – visas failas.
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2);
const src = args.find((a) => !a.startsWith('--'));
const opt = (k) => { const a = args.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : null; };
const J = JSON.parse(fs.readFileSync(src, 'utf8'));
const V = J.value || J;
const rev = opt('rev') || V.revision;
const only = opt('only') ? opt('only').split(',') : null;
const num = (x) => (x == null || x === '' ? null : typeof x === 'object' ? (x.number != null ? x.number : x.value && typeof x.value === 'object' ? x.value.number : x.value) : +x);
const txt = (x) => (x == null ? null : typeof x === 'object' ? (x.markdown || x.value || null) : String(x));
const sheet = [];
Object.keys(V.rows).sort((a, b) => a - b).forEach((k) => {
  const r = V.rows[k];
  if (!r || typeof r[0] !== 'string' || !/^[A-Z]{2,4}-\d/.test(r[0])) return;
  sheet.push({ id: r[0], cat: txt(r[1]), name: txt(r[2]), par: txt(r[3]), u: txt(r[4]), m: num(r[5]), d: num(r[6]), h: num(r[8]), status: txt(r[9]) });
});
const OUT = path.join(__dirname, '..', 'app', 'js', 'prices-sheet.js');
let rows = sheet, head;
if (only) {
  global.window = global;
  require(OUT);
  const by = new Map(sheet.map((r) => [r.id, r]));
  const pick = (id) => only.some((p) => id.startsWith(p + '-'));
  rows = window.SHEET_PRICES.map((r) => (pick(r.id) && by.has(r.id) ? by.get(r.id) : r));
  sheet.filter((r) => pick(r.id) && !rows.some((q) => q.id === r.id)).forEach((r) => rows.push(r));
  const old = (fs.readFileSync(OUT, 'utf8').match(/rev (\d+)/) || [])[1];
  head = `/* Sugeneruota iš kainų katalogo lentelės (rev ${old}, ${rows.length} eilutės; ${only.join(', ')} – rev ${rev}). Neredaguoti ranka: node tools/prices-gen.js. */`;
} else head = `/* Sugeneruota iš kainų katalogo lentelės (rev ${rev}, ${rows.length} eilutės). Neredaguoti ranka: node tools/prices-gen.js. */`;
const fx = (v) => (v == null ? null : Number.isInteger(v) ? v.toFixed(1) : String(v));
const line = (r) => `{"id": ${JSON.stringify(r.id)}, "cat": ${JSON.stringify(r.cat)}, "name": ${JSON.stringify(r.name)}, "par": ${JSON.stringify(r.par)}, "u": ${JSON.stringify(r.u)}, "m": ${fx(r.m)}, "d": ${fx(r.d)}, "h": ${fx(r.h)}, "status": ${JSON.stringify(r.status)}}`;
const meta = `window.SHEET_PRICES_META = { rev: ${+rev || 0}, date: '${new Date().toISOString().slice(0, 10)}' }; // lentelės revizija ir importo data (kortelėse – kainos šaltinio data)\n`;
fs.writeFileSync(OUT, head + '\nwindow.SHEET_PRICES = [\n' + rows.map(line).join(',\n') + '\n];\n' + meta);
console.log('eilučių', rows.length, only ? '(atnaujinta ' + only.join(',') + ')' : '');
