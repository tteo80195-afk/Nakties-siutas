#!/usr/bin/env node
/* NAUJI NAMAI 37–44: oficialus KOKYBĖS matuoklis (tests/kokybe-aruodo-kopija.js, nekeičiamas – skaitomas paleidimo metu) + 3 kadrai kiekvienam namui.
   Skirtumai nuo oficialaus: ataskaita rašoma į docs/aruodas/matas-37-44/<id>.md|json (ne į docs/reports), po pastatymo įrašomi kadrai
   docs/aruodas/kadrai/<id>-m0.jpg (gatvė, PV), -m1.jpg (kiemas, ŠV), -m2.jpg (iš viršaus) ir normų perspėjimai.
   Paleidimas: node tests/nauji-namai-matas.js 37-kabantis-kubas[,38-…] */
const fs = require('fs'), path = require('path'), Module = require('module');
const ids = process.argv[2] || ''; if (!/^\d\d-/.test(ids)) { console.log('nurodykite pilną namo id, pvz. 37-kabantis-kubas'); process.exit(2); }
const F = path.join(__dirname, 'kokybe-aruodo-kopija.js'), DIR = path.join(__dirname, '..', 'docs', 'aruodas'), OUT = path.join(DIR, 'matas-37-44');
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(path.join(DIR, 'kadrai'), { recursive: true });
let s = fs.readFileSync(F, 'utf8').replace(/^#!.*\n/, '');
const rep = (a, b) => { if (!s.includes(a)) throw new Error('matuoklis pasikeitė, neberandu: ' + a.trim()); s = s.split(a).join(b); };
rep('      st = await build(A.pg, S);\n', '      st = await build(A.pg, S);\n      await global.__NN_SHOT(A.pg, S);\n');
rep("path.join(ROOT, 'docs', 'reports', 'aruodo-kopija.", 'path.join(global.__NN_OUT, global.__NN_ID + \'.');
global.__NN_OUT = OUT; global.__NN_ID = ids.split(',').map((x) => x.trim()).join('+');
global.__NN_SHOT = async (pg, S) => {
  try {
    const shots = await pg.evaluate(async () => { const v = N.App.v3, o = v.orbit, r = []; if (v.setMode) v.setMode('orbit'); if (v.fitView) v.fitView(); for (const [t, ph] of [[0.6, 1.25], [-2.4, 1.2], [0.5, 0.75]]) { o.theta = t; o.phi = ph; v._applyOrbit(); await new Promise((z) => setTimeout(z, 1500)); r.push(v.snapshot(1100, 750)); } return r; });
    shots.forEach((u, i) => { if (u) fs.writeFileSync(path.join(DIR, 'kadrai', `${S.id}-m${i}.jpg`), Buffer.from(u.split(',')[1], 'base64')); });
    const n = await pg.evaluate(() => ((N.Core.derive(N.App.p).norms || {}).list || []).filter((x) => x.severity !== 'info').map((x) => x.severity + ': ' + x.title));
    fs.writeFileSync(path.join(OUT, S.id + '-normos.txt'), n.join('\n') + '\n');
  } catch (e) { console.log('kadrai nepavyko', S.id, e.message.slice(0, 200)); }
};
const m = new Module(F, null); m.filename = F; m.paths = Module._nodeModulePaths(__dirname); m._compile(s, F);
