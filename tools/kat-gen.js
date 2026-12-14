// Kainų lentelės „Katalogas“ eksportas (readCells A1:Q420 JSON) → app/js/kat-data.js. Tik duomenų laukai.
const fs = require('fs');
const J = require(process.argv[2] || './sheet.json'), S = J.value.rows, REV = J.value.revision || 0;
const keys = Object.keys(S).filter((k) => k !== '1').sort((a, b) => a - b);
const num = (v) => (v == null || v === '' ? null : +v);
const rows = keys.map((k) => {
  const r = S[k];
  return [r[0], r[1], r[2], r[3], num(r[4]), num(r[5]), num(r[6]), r[7] || '', (r[8] || '').toLowerCase(), r[9] || '', +r[10], r[11], r[12] || '', r[13] || '', r[14] && r[14].date ? r[14].date : '', r[15], r[16] || ''];
});
const ids = new Set(rows.map((r) => r[0]));
if (ids.size !== rows.length) throw new Error('KAT ID kartojasi');
const out = `/* Baldų ir medžiagų katalogas su LT kainomis (KAT-…), sugeneruota iš lentelės „Baldų ir medžiagų katalogas“ (rev ${REV}, ${rows.length} eil.).
   Neredaguoti ranka: node tools/kat-gen.js <lentelės eksportas.json>. Laukai: ${'id, kategorija, pogrupis, pavadinimas, plotis/gylis/aukštis mm, spalva, hex, medžiaga, kaina € su PVM, vnt., intervalas, šaltinis, data, būsena, pastabos'}. */
window.KAT_DATA = {
  rev: ${REV},
  cols: ['id', 'cat', 'sub', 'name', 'w', 'd', 'h', 'color', 'hex', 'mat', 'price', 'unit', 'range', 'src', 'date', 'status', 'note'],
  rows: [
${rows.map((r) => '    ' + JSON.stringify(r)).join(',\n')},
  ],
};
`;
fs.writeFileSync('/home/user/namas/app/js/kat-data.js', out);
console.log('eilučių', rows.length, 'baitų', out.length);
