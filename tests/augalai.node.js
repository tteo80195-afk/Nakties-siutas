// GRK-27 (agentas S4): lentelės lapas „Augalų augimas“ BE NARŠYKLĖS – importas, augimo kreivės, kainos, įspėjimų taisyklės.
// node tests/augalai.node.js  (≤ 1 s)
const vm = require('vm'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '../app/js');
const out = []; const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : String(info) });
const sb = { console, Math, Date, JSON, Map, Set, Array, Object, Number, String, isFinite, parseFloat, RegExp };
sb.window = sb;
vm.createContext(sb);
// minimalus N: kainos ir katalogas, kuriuos site-prices.js papildo (lapo „Aplinka“ AUG-01 / AUG-04 – vidurkiai trūkstamoms sodinukų kainoms)
vm.runInContext("window.N = { PRICES: { 'AUG-01': { m: 60, d: 20 }, 'AUG-04': { m: 12, d: 3 } }, ITEMS: {}, MAT: {}, FENCES: {} };", sb);
['plants-growth.js', 'prices-site.js', 'site-prices.js', 'core/site.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), sb, { filename: f }));
const N = sb.N, S = N.Core.site, PL = sb.SHEET_PLANTS, META = sb.SHEET_PLANTS_META;

// 1. Importas
chk(PL.length === 31 && META.rev >= 67 && META.tab === 'Augalų augimas', `lapas „Augalų augimas“: ${PL.length} rūšių, rev ${META.rev}`);
chk(PL.every((r) => /^AUG-[TSKV]\d\d$/.test(r.id) && r.h0 > 0 && r.w0 > 0 && r.h20 > 0 && r.w20 > 0), 'kiekviena rūšis: AUG-* kodas, dydžiai sodinant ir po 20 m.');

// 2. Kreivės: lentelės taškai, monotoniškumas, artėjimas prie suaugusio dydžio
let exact = 0, mono = 0, mature = 0;
const bad = [];
PL.forEach((r) => {
  const pts = [[0, 'h0', 'w0'], [5, 'h5', 'w5'], [10, 'h10', 'w10'], [20, 'h20', 'w20']];
  const okPts = pts.every(([t, hk, wk]) => r[hk] == null || (Math.abs(S.sheetCurve(r, 'h', t) - r[hk] * 100) < 1e-6 && Math.abs(S.sheetCurve(r, 'w', t) - r[wk] * 100) < 1e-6));
  if (okPts) exact++; else bad.push(r.id + ' taškai');
  let m = true, ph = -1, pw = -1;
  for (let t = 0; t <= 60; t += 0.5) { const h = S.sheetCurve(r, 'h', t), w = S.sheetCurve(r, 'w', t); if (h < ph - 1e-9 || w < pw - 1e-9) m = false; ph = h; pw = w; }
  if (m) mono++; else bad.push(r.id + ' nemonotoniška');
  const mt = S.parseMature(r.mature), M = mt ? Math.max(r.h20, mt.h) * 100 : r.h20 * 100;
  const h200 = S.sheetCurve(r, 'h', 200);
  if (h200 <= M + 1e-6 && h200 >= 0.95 * M - 1e-6) mature++; else bad.push(`${r.id} brandus ${Math.round(h200)} / ${Math.round(M)}`);
});
chk(exact === 31, `kreivė eina per lentelės taškus 0 / 5 / 10 / 20 m. (aukštis ir laja): ${exact}/31`, bad.filter((x) => /taškai/.test(x)).join(', '));
chk(mono === 31, `kreivės monotoniškos 0–60 m.: ${mono}/31`, bad.filter((x) => /nemono/.test(x)).join(', '));
chk(mature === 31, `po 20 m. artėja prie suaugusio dydžio (≥ 95 %, ne daugiau): ${mature}/31`, bad.filter((x) => /brandus/.test(x)).join(', '));
const t02 = PL.find((r) => r.id === 'AUG-T02');
chk(Math.abs(S.sheetCurve(t02, 'h', 7.5) - 550) < 1e-6 && Math.abs(S.sheetCurve(t02, 'w', 15) - 550) < 1e-6, `tarp taškų – tiesinė interpoliacija (liepa 7,5 m.: ${S.sheetCurve(t02, 'h', 7.5)} cm aukščio, 15 m.: ${S.sheetCurve(t02, 'w', 15)} cm lajos)`);

// 3. Teksto laukai
const pm = (t) => JSON.stringify(S.parseMature(t));
chk(pm('20–25 × 12') === '{"h":25,"w":12}' && pm('5–6 × 1,5') === '{"h":6,"w":1.5}' && pm('15–20 × 10 (gyvatvorė laikoma 1,5–3 m)') === '{"h":20,"w":10}' && pm('pagal atramą') === 'null', `suaugusio dydžio tekstas: „20–25 × 12“ → ${pm('20–25 × 12')}, „5–6 × 1,5“ → ${pm('5–6 × 1,5')}, „pagal atramą“ → ${pm('pagal atramą')}`);
const hd = (sp) => S.hedgeDensity({ spacing: sp });
chk(hd('gyvatvorei 3–4 vnt./m') === 4 && hd('gyvatvorei 50–70 cm') === 2 && hd('bordiūrui 6–8 vnt./m') === 8 && hd('≥ 8 m') === null, `gyvatvorės tankis: „3–4 vnt./m“ → ${hd('gyvatvorei 3–4 vnt./m')}, „50–70 cm“ → ${hd('gyvatvorei 50–70 cm')}, „6–8 vnt./m“ → ${hd('bordiūrui 6–8 vnt./m')}`);

// 4. Kainos ir katalogas
const codes = PL.map((r) => N.PRICES[r.id]).filter(Boolean);
const est = PL.filter((r) => r.price == null).map((r) => r.id), estOk = est.every((id) => N.PRICES[id].src === 'est');
const sheetOk = PL.filter((r) => r.price != null).every((r) => N.PRICES[r.id].src === 'sheet' && N.PRICES[r.id].m === r.price && N.PRICES[r.id].rev === META.rev);
chk(codes.length === 31 && sheetOk && estOk, `kainos: ${31 - est.length} iš lapo (sodinukas + sodinimas), ${est.length} 'est' be lapo kainos (${est.join(', ')})`);
chk(N.PRICES['AUG-T02'].m === 40 && N.PRICES['AUG-T02'].d === 20 && N.PRICES['AUG-K01'].m === 12.59 && N.PRICES['AUG-K01'].d === 3, `liepa AUG-T02 = 40 + 20 € (sodinimas – lapo „Aplinka“ AUG-01 pastaba), hortenzija AUG-K01 = 12,59 + 3 €`);
const items = PL.map((r) => N.ITEMS[r.id]).filter(Boolean);
chk(items.length === 31 && items.every((it) => it.outdoor && it.price === it.id && it.species === it.id && it.noSizes && it.h > 0), `katalogas: ${items.length} augalų (grupė „Aplinka“, kodas = kainos kodas, 20 m. dydis, be dirbtinių dydžių)`);
chk(N.ITEMS['AUG-T03'].model === 'birch' && N.ITEMS['AUG-S01'].model === 'pine' && N.ITEMS['AUG-S02'].model === 'conifer' && N.ITEMS['AUG-S07'].model === 'thuja' && N.ITEMS['AUG-K01'].model === 'bush', '3D modelis pagal grupę: beržas, pušis, eglė, tuja, krūmas');

// 5. GRK-26 filtrai: rezultatai perskaičiuojami tiesiai iš lapo stulpelių
const ids = (L) => L.map((r) => r.id).sort().join(',');
const ever = PL.filter((r) => /Spygliuotis|Visžalis/.test(r.group));
chk(ids(S.plantFilter({ leaf: 'evergreen' })) === ids(ever) && S.plantFilter({ leaf: 'deciduous' }).length === 31 - ever.length, `visžaliai ${ever.length}, lapuočiai ${31 - ever.length} (pagal grupę)`);
const acid = S.plantFilter({ soil: 'acid' });
chk(ids(acid) === 'AUG-V01', `dirvožemis „rūgštus“ – tik iš pastabų: ${ids(acid)} (šilauogė, pH 4–5)`);
const shade = S.plantFilter({ light: 'shade' }), shadeWant = PL.filter((r) => /pavėsis/.test(String(r.light).replace(/pusiau pavėsis/g, '')));
chk(ids(shade) === ids(shadeWant) && shade.length >= 3, `pavėsis: ${shade.length} rūšys (${ids(shade)})`);
const z3 = S.plantFilter({ zoneMax: 3 }), z3want = PL.filter((r) => parseFloat(String(r.zone).replace(',', '.')) <= 3);
chk(ids(z3) === ids(z3want), `atšiaurumo zona iki 3: ${z3.length} rūšys`);
const tall = S.plantFilter({ hMin: 8 }), tallOk = tall.every((r) => Math.max(S.parseMature(r.mature) ? S.parseMature(r.mature).h : 0, r.h20) >= 8);
chk(tall.length >= 5 && tallOk && S.plantFilter({ hMax: 1 }).every((r) => Math.max(S.parseMature(r.mature) ? S.parseMature(r.mature).h : 0, r.h20) <= 1), `aukštis suaugus: virš 8 m – ${tall.length}, iki 1 m – ${S.plantFilter({ hMax: 1 }).length}`);
const cheap = S.plantFilter({ priceMax: 10 });
chk(cheap.length > 0 && cheap.every((r) => N.PRICES[r.id].m + N.PRICES[r.id].d <= 10), `kaina iki 10 € (sodinukas + sodinimas): ${cheap.length} rūšys`);
const flow = S.plantFilter({ flowering: true });
chk(flow.length >= 5 && flow.every((r) => /Žydintis/.test(r.group) || /rož|alyv|jazmin|hortenz/i.test(r.name)), `žydintys: ${flow.length} (žydėjimo mėnesių lape nėra)`);

const fails = out.filter((x) => !x.ok);
out.forEach((x) => console.log((x.ok ? 'OK   ' : 'FAIL ') + x.name + (x.ok || !x.info ? '' : ' – ' + x.info)));
console.log(fails.length ? `AUGALŲ AUGIMAS (node): ${fails.length} KLAIDOS` : `AUGALŲ AUGIMAS (node): OK ${out.length}/${out.length}`);
process.exit(fails.length ? 1 : 0);
