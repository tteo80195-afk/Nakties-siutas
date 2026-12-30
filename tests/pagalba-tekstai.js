/* PRODUKTAS: docs/produktas/tekstai.csv – kiekvienos eilutės „dabar“ arba „siūloma“ tekstas turi būti nurodytame faile.
   Parodo, kiek siūlymų dar neįdėta. Krenta tik jei nebėra nei seno, nei naujo (lentelė paseno). */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const csv = fs.readFileSync(path.join(root, 'docs/produktas/tekstai.csv'), 'utf8');
const parse = (s) => { const rows = []; let r = [], v = '', q = false; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '"') { if (s[i + 1] === '"') { v += '"'; i++; } else q = false; } else v += c; } else if (c === '"') q = true; else if (c === ',') { r.push(v); v = ''; } else if (c === '\n') { r.push(v.replace(/\r$/, '')); rows.push(r); r = []; v = ''; } else v += c; } return rows; };
const rows = parse(csv).slice(1);
let todo = 0, done = 0, lost = 0;
for (const [file, , , old, nw] of rows) {
  const src = fs.readFileSync(path.join(root, file), 'utf8');
  if (src.includes(nw)) done++; else if (src.includes(old)) todo++; else { lost++; console.log('  pasenusi eilutė:', file, old); }
}
console.log(`tekstai: ${rows.length} eilučių, įdėta ${done}, laukia ${todo}, pasenę ${lost}`);
console.log(lost ? 'FAIL' : 'PASS');
process.exit(lost ? 1 : 0);
