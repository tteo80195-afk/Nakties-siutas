#!/usr/bin/env node
/* npm run test:kokybe – visi KOKYBĖS testai greitai (KOKYBE_GREITAI=1, tikslas ≤ 3 min):
   1 etapas – 3 lygiagrečiai: šablonai, vaikščiojimas, ribos, fuzz, kliūtys, kritika 31, telefonas, auksiniai vaizdai; 2 etapas – našumas vienas (be konkurencijos dėl CPU).
   Visa versija: KOKYBE_VISI=1 node tests/kokybe/run.js (ilga, ~40 min). Kiekvienas testas – ir atskirai: node tests/kokybe-<vardas>.js
   Išvestis: po vieną eilutę testui + suvestinė pagal sritis; detalės – $OUT/kokybe-*.json; ataskaita – docs/reports/kokybe.md. */
const { spawn } = require('child_process'), path = require('path'), fs = require('fs'), os = require('os');
const T = path.join(__dirname, '..');
const OUT = process.env.OUT || path.join(os.tmpdir(), 'namas-test-out');
fs.mkdirSync(OUT, { recursive: true });
const env = Object.assign({}, process.env, { OUT }, process.env.KOKYBE_VISI === '1' ? {} : { KOKYBE_GREITAI: '1' });
const P1 = ['kokybe-sablonai', 'kokybe-vaikscioti', 'kokybe-ribos', 'kokybe-fuzz', 'kokybe-kliutys', 'kokybe-kritika31', 'kokybe-telefonas', 'kokybe-kolonos', 'kokybe-pasiekiamumas', 'kokybe-golden'], P2 = ['kokybe-nasumas'];
const run = (t) => new Promise((res) => {
  const t0 = Date.now(); let out = '';
  const c = spawn(process.execPath, [path.join(T, t + '.js')], { env, cwd: path.join(T, '..') });
  c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d));
  const kill = setTimeout(() => c.kill('SIGKILL'), 15 * 60000);
  c.on('close', (code) => { clearTimeout(kill); const lines = out.trim().split('\n'); const last = lines.pop() || ''; const fails = lines.filter((l) => l.startsWith('KRENTA')); res({ t, code, last, fails, s: Math.round((Date.now() - t0) / 1000) }); });
});
const pool = async (list, n) => { const q = list.slice(), out = []; await Promise.all(Array.from({ length: n }, async () => { while (q.length) out.push(await run(q.shift())); })); return out; };
(async () => {
  const t0 = Date.now();
  const res = (await pool(P1, Math.max(1, Math.min(3, os.cpus().length - 1)))).concat(await pool(P2, 1));
  const by = {};
  for (const r of res) {
    console.log(`--- ${r.t} (${r.s} s): ${r.code === 0 ? 'OK' : 'KRENTA'} – ${r.last.slice(0, 200)}`);
    r.fails.forEach((f) => { console.log('    ' + f.slice(0, 260)); const m = f.match(/^KRENTA \[([^\]]+)\]/); if (m) by[m[1]] = (by[m[1]] || 0) + 1; });
  }
  const bad = res.filter((r) => r.code !== 0).length;
  console.log(`KOKYBE: ${res.length - bad}/${res.length} testų žali, ${Math.round((Date.now() - t0) / 1000)} s` + (Object.keys(by).length ? ' – kritimai pagal sritis: ' + Object.entries(by).map(([k, v]) => k + ' ' + v).join(', ') : ''));
  process.exit(bad ? 1 : 0);
})();
