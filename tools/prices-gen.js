// Kainų katalogo lentelė „Namo konfigūratorius – kainų katalogas“ (lapas „Katalogas“, readCells A1:M286 JSON) → app/js/prices-sheet.js.
// Paleidimas: node tools/prices-gen.js <eksportas.json> [--only=BAL,VIR] [--rev=42] [--tab=Aplinka | --tab="Augalų augimas"]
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
// --tab=Aplinka: lapas „Aplinka“ (readCells A1:L…; stulpeliai ID, Kategorija, Pavadinimas, Parametrai, Vnt., Medžiagos €, Darbas €, Iš viso €,
//   Būsena, Šaltinis, Data, Pastabos) → app/js/prices-site.js (window.SHEET_SITE_PRICES + META). Naudoja core/site.js (V2-E8), sujungia site-prices.js.
if (opt('tab') === 'Aplinka') {
  const rowsA = [];
  Object.keys(V.rows).sort((a, b) => a - b).forEach((k) => {
    const r = V.rows[k];
    if (!r || typeof r[0] !== 'string' || !/^[A-Z]{2,4}-\d/.test(r[0])) return;
    const d = r[10] && typeof r[10] === 'object' ? r[10].date || r[10].value || '' : txt(r[10]) || '';
    rowsA.push({ id: r[0], cat: txt(r[1]), name: txt(r[2]), par: txt(r[3]), u: txt(r[4]), m: num(r[5]), d: num(r[6]), status: txt(r[8]), src: txt(r[9]), date: d, note: txt(r[11]) });
  });
  const OUTA = path.join(__dirname, '..', 'app', 'js', 'prices-site.js');
  const fxA = (v) => (v == null ? null : Number.isInteger(v) ? v.toFixed(1) : String(v));
  const lineA = (r) => `{"id": ${JSON.stringify(r.id)}, "cat": ${JSON.stringify(r.cat)}, "name": ${JSON.stringify(r.name)}, "par": ${JSON.stringify(r.par)}, "u": ${JSON.stringify(r.u)}, "m": ${fxA(r.m)}, "d": ${fxA(r.d)}, "status": ${JSON.stringify(r.status)}, "src": ${JSON.stringify(r.src)}, "date": ${JSON.stringify(r.date)}, "note": ${JSON.stringify(r.note)}}`;
  fs.writeFileSync(OUTA, `/* Sugeneruota iš kainų katalogo lentelės, lapas „Aplinka“ (rev ${rev}, ${rowsA.length} eilutės). Neredaguoti ranka: node tools/prices-gen.js <eksportas.json> --tab=Aplinka. */\nwindow.SHEET_SITE_PRICES = [\n` + rowsA.map(lineA).join(',\n') + `\n];\nwindow.SHEET_SITE_PRICES_META = { rev: ${+rev || 0}, date: '${new Date().toISOString().slice(0, 10)}', tab: 'Aplinka' };\n`);
  console.log('Aplinka: eilučių', rowsA.length, '→', OUTA);
  process.exit(0);
}
// --tab=„Augalų augimas“ (GRK-27): rūšys, dydžiai sodinant / po 5, 10, 20 m. (A – aukštis, P – plotis, m), suaugusio dydis, sodinimo atstumas,
//   sodinuko kaina ir dydis → app/js/plants-growth.js (window.SHEET_PLANTS + META). Naudoja core/site.js (augimas) ir site-prices.js (kainos, katalogas).
if (opt('tab') === 'Augalų augimas' || opt('tab') === 'Augalu-augimas') {
  const rowsP = [];
  const n2 = (x) => { const v = num(x); return v == null || isNaN(v) ? null : v; };
  Object.keys(V.rows).sort((a, b) => a - b).forEach((k) => {
    const r = V.rows[k];
    if (!r || typeof r[0] !== 'string' || !/^AUG-[A-Z]\d/.test(r[0])) return;
    const d = r[21] && typeof r[21] === 'object' ? r[21].date || r[21].value || '' : txt(r[21]) || '';
    rowsP.push({ id: r[0], name: txt(r[1]), latin: txt(r[2]), group: txt(r[3]), h0: n2(r[4]), w0: n2(r[5]), h5: n2(r[6]), w5: n2(r[7]), h10: n2(r[8]), w10: n2(r[9]), h20: n2(r[10]), w20: n2(r[11]),
      mature: txt(r[12]), rate: txt(r[13]), light: txt(r[14]), zone: txt(r[15]) == null ? null : String(txt(r[15])), spacing: txt(r[16]), price: n2(r[17]), size: txt(r[18]), priceSrc: txt(r[19]), growthSrc: txt(r[20]), date: d, status: txt(r[22]), note: txt(r[23]) });
  });
  const OUTP = path.join(__dirname, '..', 'app', 'js', 'plants-growth.js');
  fs.writeFileSync(OUTP, `/* Sugeneruota iš kainų katalogo lentelės, lapas „Augalų augimas“ (GRK-27; rev ${rev}, ${rowsP.length} rūšių). Neredaguoti ranka: node tools/prices-gen.js <eksportas.json> --tab="Augalų augimas".
   Dydžiai metrais (A – aukštis, P – lajos plotis): h0/w0 sodinant, h5/w5, h10/w10, h20/w20 – po 5, 10, 20 metų; mature – suaugusio „A × P“ tekstas. */\nwindow.SHEET_PLANTS = [\n` + rowsP.map((r) => JSON.stringify(r)).join(',\n') + `\n];\nwindow.SHEET_PLANTS_META = { rev: ${+rev || 0}, date: '${new Date().toISOString().slice(0, 10)}', tab: 'Augalų augimas' };\n`);
  console.log('Augalų augimas: rūšių', rowsP.length, '→', OUTP);
  process.exit(0);
}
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
