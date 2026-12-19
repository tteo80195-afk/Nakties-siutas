#!/usr/bin/env node
/* Aplinka (L): papildomas augalų katalogas. Šaltinis – data/aplinka/augalai-papildomi.json (faktai su šaltinių nuorodomis),
   rezultatas – app/js/plants-extra.js: prideda eilutes prie window.SHEET_PLANTS (po plants-growth.js, prieš site-prices.js).
   Naudojimas: node tools/augalai-gen.js   (neredaguoti plants-extra.js ranka).
   Eilučių id: AUG-N001… (AUG-T/S/K/V – K lentelės lapas „Augalų augimas“, jų neliečiame). */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const src = JSON.parse(fs.readFileSync(path.join(root, 'data', 'aplinka', 'augalai-papildomi.json'), 'utf8'));
const num = (v) => (typeof v === 'number' && isFinite(v) ? v : null);
const rows = [], bad = [];
const seen = new Set(((fs.readFileSync(path.join(root, "app", "js", "plants-growth.js"), "utf8").match(/"latin":"([^"]*)"/g)) || []).map((m) => m.slice(9, -1).toLowerCase()));
/* Trūkstami h5/h10/h20 ir w5/w10/w20 (šaltiniai metinio prieaugio dažniausiai nenurodo) skaičiuojami pagal suaugusio dydį ir žodinį augimo greitį:
   v(t) = M − (M − v0)·e^(−t/τ); τ (m.): labai greitas 4, greitas 5,5, vidutinis 8 (nenurodyta – 8), lėtokas 11, lėtas 14, labai lėtas 18. Prielaida – tikslinama; eilutė žymima „Reikia patikrinti“. */
const TAU = (t) => { t = String(t || '').toLowerCase(); return /labai greit/.test(t) ? 4 : /greit|stipr/.test(t) ? 5.5 : /labai lėt/.test(t) ? 18 : /lėtok|gana lėt/.test(t) ? 11 : /lėt/.test(t) ? 14 : 8; };
const matureHW = (t) => { const m = /([\d,.]+)\s*(?:[–-]\s*([\d,.]+))?\s*[×x]\s*([\d,.]+)\s*(?:[–-]\s*([\d,.]+))?/.exec(String(t || '')); if (!m) return null; const f = (a, b) => Math.max(parseFloat(String(a).replace(',', '.')), b ? parseFloat(String(b).replace(',', '.')) : 0); return { H: f(m[1], m[2]), W: f(m[3], m[4]) }; };
function fillModel(r) {
  const keys = ['h5', 'h10', 'h20', 'w5', 'w10', 'w20'];
  if (!keys.some((k) => num(r[k]) == null)) return r;
  const M = matureHW(r.mature);
  if (!M || !(M.H > 0) || !(M.W > 0) || num(r.h0) == null) return r;
  const tau = TAU(r.rate), w0 = num(r.w0) != null ? r.w0 : Math.min(M.W, Math.max(0.1, Math.round(r.h0 * 0.4 * 100) / 100));
  const cur = (v0, Mx, t) => Math.round((Mx - (Mx - v0) * Math.exp(-t / tau)) * 100) / 100;
  const out = Object.assign({}, r, { w0 });
  let n = 0;
  [['h', r.h0, M.H], ['w', w0, M.W]].forEach(([k, v0, Mx]) => [5, 10, 20].forEach((t) => { if (num(out[k + t]) == null) { out[k + t] = Math.max(v0, Math.min(Mx, cur(v0, Mx, t))); n++; } }));
  ['h', 'w'].forEach((k) => ['5', '10', '20'].reduce((prev, t) => { out[k + t] = Math.max(out[k + t], prev); return out[k + t]; }, out[k + '0']));
  out.growthSrc = String(r.growthSrc) + ` · ${n} reikšmės (h/w po 5, 10, 20 m.) SKAIČIUOTOS: v(t) = M − (M − v0)·e^(−t/τ), M – suaugęs dydis „${r.mature}“, τ = ${tau} m. pagal augimo greitį (${r.rate || 'nenurodytas – vidutinis'}); prielaida – tikslinama`;
  out.status = 'Reikia patikrinti';
  return out;
}
src.map(fillModel).forEach((r, i) => {
  const miss = ['name', 'latin', 'group', 'mature', 'light', 'growthSrc'].filter((k) => !r[k]);
  const h = ['h0', 'w0', 'h5', 'w5', 'h10', 'w10', 'h20', 'w20'].filter((k) => num(r[k]) == null);
  if (miss.length || h.length) { bad.push(`${r.name || '#' + i}: trūksta ${miss.concat(h).join(', ')}`); return; }
  const mono = [['h0', 'h5', 'h10', 'h20'], ['w0', 'w5', 'w10', 'w20']].every((ks) => ks.every((k, j) => j === 0 || r[k] >= r[ks[j - 1]] - 1e-9));
  if (!mono) { bad.push(`${r.name}: dydžiai mažėja`); return; }
  const key = r.latin.toLowerCase();
  if (seen.has(key)) { bad.push(`${r.name}: dubliuojasi (${r.latin})`); return; }
  seen.add(key);
  rows.push(r);
});
/** Sodinimo atstumas, kai šaltinis jo nenurodo: ne mažiau kaip suaugusios lajos plotis (išvestinis, žymimas tekste). */
const spacingOf = (r) => { const M = matureHW(r.mature); return M ? (/gyvatvor/i.test(r.group) ? 'gyvatvorei ' + Math.round(M.W * 50) + '–' + Math.round(M.W * 70) + ' cm (pusė lajos pločio, išvestinis)' : '≥ ' + String(M.W).replace('.', ',') + ' m (suaugusios lajos plotis)') : ''; };
rows.sort((a, b) => a.group.localeCompare(b.group, 'lt') || a.name.localeCompare(b.name, 'lt'));
const out = rows.map((r, i) => {
  const o = { id: 'AUG-N' + String(i + 1).padStart(3, '0'), name: r.name, latin: r.latin, group: r.group, h0: r.h0, w0: r.w0, h5: r.h5, w5: r.w5, h10: r.h10, w10: r.w10, h20: r.h20, w20: r.w20,
    mature: r.mature, rate: r.rate || '', light: r.light, zone: r.zone == null ? '' : String(r.zone), spacing: r.spacing || spacingOf(r), price: num(r.price), size: r.size || '', priceSrc: r.priceSrc || '', growthSrc: r.growthSrc,
    date: r.date || '2026-12-19', status: r.price == null ? 'Nėra kainos' : r.status || 'Reikia patikrinti', note: [r.note || '', r.soil === 'rūgšti' ? 'Reikia rūgščios dirvos.' : ''].filter(Boolean).join(' ') };
  if (r.soil) o.soil = r.soil;
  return JSON.stringify(o);
});
const txt = `/* Sugeneruota: node tools/augalai-gen.js iš data/aplinka/augalai-papildomi.json (${out.length} rūšių). Neredaguoti ranka.
   Papildo window.SHEET_PLANTS (K lapas „Augalų augimas“ – plants-growth.js); kraunamas po plants-growth.js ir prieš site-prices.js.
   Laukai kaip plants-growth.js (dydžiai m); kaina – sodinuko kaina su šaltiniu (priceSrc); augimas – growthSrc. Tik faktai iš šaltinių; skaičiuoti laukai pažymėti growthSrc. */
(function () {
  const add = [
${out.join(',\n')}
  ];
  const have = new Set((window.SHEET_PLANTS = window.SHEET_PLANTS || []).map((r) => r.id));
  add.forEach((r) => { if (!have.has(r.id)) window.SHEET_PLANTS.push(r); });
})();
`;
fs.writeFileSync(path.join(root, 'app', 'js', 'plants-extra.js'), txt);
console.log(`plants-extra.js: ${out.length} rūšių; su kaina ${rows.filter((r) => num(r.price) != null).length}; atmesta ${bad.length}`);
bad.forEach((b) => console.log('  atmesta: ' + b));
