#!/usr/bin/env node
/* npm run test:<sritis> – srities testai (tests/sritys.json + tests/<sritis>-*.js), po vieną, su laiko riba.
   Naudojimas: node tools/test-sritis.js <interjeras|apdaila|isore|aplinka|kainos|variantai|kokybe|p> */
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const R = path.join(__dirname, '..'), T = path.join(R, 'tests');
const area = process.argv[2];
const map = JSON.parse(fs.readFileSync(path.join(T, 'sritys.json'), 'utf8'));
if (!map[area]) { console.error('Nežinoma sritis: ' + area + ' (galimos: ' + Object.keys(map).filter((k) => k[0] !== '_').join(', ') + ')'); process.exit(2); }
const ARGS = { 'golden': ['--check'], 'perziura-3d': ['kompaktiskas-110'] };
const own = fs.readdirSync(T).filter((f) => f.startsWith(area + '-') && f.endsWith('.js')).map((f) => f.slice(0, -3));
const list = ['core.node'].concat(map[area], own).filter((v, i, a) => a.indexOf(v) === i);
let bad = 0;
for (const t of list) {
  const f = path.join(T, t + '.js');
  if (!fs.existsSync(f)) { console.log(`--- ${t}: NĖRA FAILO`); bad++; continue; }
  const r = spawnSync(process.execPath, [f].concat(ARGS[t] || []), { cwd: R, encoding: 'utf8', timeout: 600000, env: Object.assign({}, process.env, { OUT: process.env.OUT || path.join(require('os').tmpdir(), 'namas-test-out') }) });
  const last = ((r.stdout || '') + (r.stderr || '')).trim().split('\n').pop() || '';
  const ok = r.status === 0;
  if (!ok) bad++;
  console.log(`--- ${t}: ${ok ? 'OK' : 'KRITO (rc ' + r.status + ')'} – ${last.slice(0, 160)}`);
}
console.log(`${area.toUpperCase()}: ${list.length - bad}/${list.length} testų žali`);
process.exit(bad ? 1 : 0);
