#!/usr/bin/env node
/* ARUODO KOPIJUOTOJAS: ar nukopijuotų namų langai ir lauko durys matomi 3D vaizde.
   Paleidžia KRITIKOS testą tests/kritika-langai-matomi.js ant docs/aruodas/projektai/*.json (projektus įrašo tools/aruodas-kopija.js)
   ir surašo docs/aruodas/matomumas.json: { "<id>": { angu, nematomu, sarasas[] } }. Ataskaita (tools/aruodas-ataskaita.js) tai prideda kaip „opening-hidden“.
   node tools/aruodas-matomumas.js */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'docs', 'aruodas'), PD = path.join(DIR, 'projektai');
const files = fs.existsSync(PD) ? fs.readdirSync(PD).filter((f) => f.endsWith('.json')).sort() : [];
if (!files.length) { console.log('projektų nėra (docs/aruodas/projektai)'); process.exit(0); }
const out = {};
for (let i = 0; i < files.length; i += 3) { // po 3 projektus vienai naršyklei
  const part = files.slice(i, i + 3);
  let txt = '';
  try { txt = cp.execFileSync('node', ['tests/kritika-langai-matomi.js', part.map((f) => path.join('docs/aruodas/projektai', f)).join(',')], { cwd: ROOT, timeout: 300000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { txt = String(e.stdout || '') + String(e.stderr || ''); }
  for (const f of part) {
    const id = f.replace(/\.json$/, ''), line = txt.split('\n').find((l) => l.includes(id + ': visi langai ir lauko durys matomi'));
    if (!line) { // testas spausdina tik krentančius namus: eilutės nėra = visos angos matomos (jei testas apskritai baigėsi – yra suvestinė „Iš viso angų“)
      if (!/Iš viso angų \d+/.test(txt)) { out[id] = { klaida: 'testas nesibaigė' }; continue; }
      const pj = JSON.parse(fs.readFileSync(path.join(PD, f), 'utf8')), n = (pj.openings || []).filter((o) => o.kind === 'window' || /^(ext|garage)/.test(o.type || '')).length;
      out[id] = { angu: n, nematomu: 0, sarasas: [], pastaba: 'angų skaičius – iš projekto (langai ir lauko durys)' }; continue; }
    const n = +(line.match(/matomi \((\d+)\)/) || [0, 0])[1], bad = line.match(/(rūsys|\d+ a\.) (langas|durys) \d+×\d+ \([^)]*\) (3D NĖRA|uždengta lauke \d+ %, viduje \d+ %, virš stogo \d+ %)/g) || [];
    out[id] = { angu: n, nematomu: bad.length, sarasas: bad.map((b) => b.replace(/\((-?[\d.]+); (-?[\d.]+)\)/, (m, x, y) => `(${Math.round(x)}; ${Math.round(y)})`)).slice(0, 30) };
  }
  console.log(part.map((f) => { const o = out[f.replace(/\.json$/, '')]; return f.slice(0, 2) + ':' + (o.klaida ? '?' : o.nematomu + '/' + o.angu); }).join(' '));
}
fs.writeFileSync(path.join(DIR, 'matomumas.json'), JSON.stringify({ sugeneruota: new Date().toISOString().slice(0, 16) + 'Z', testas: 'tests/kritika-langai-matomi.js (KRITIKA)', namai: out }, null, 1) + '\n');
const T = Object.values(out).reduce((t, o) => [t[0] + (o.angu || 0), t[1] + (o.nematomu || 0)], [0, 0]);
console.log(`iš viso lauko angų ${T[0]}, 3D nematomų / uždengtų ${T[1]}`);
