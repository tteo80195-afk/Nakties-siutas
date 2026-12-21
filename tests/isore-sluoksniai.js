// X / Išorė (G4): fasado / stogo sluoksnių z-fighting patikra visiems šablonams.
// 3D scenoje ieškoma koplanarių, persidengiančių, matomų trikampių su skirtingomis medžiagomis (tools/isore-zfight.js);
// pora, kurią išsprendžia polygonOffset, nelaikoma klaida. Tikrinami X (stogas) ir fasado sluoksniai (žymos roof/*, facade/*).
// Cokolis (found/plinth) ir sienos / perdangos (shell, slab) taip pat tikrinami – 0 poros.
// Naudojimas: node tests/isore-sluoksniai.js [--only=tpl1,tpl2]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'app');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };
const only = ((process.argv.find((a) => a.startsWith('--only=')) || '').slice(7) || '').split(',').filter(Boolean);
const MINE = /^(roof|facade|found|shell|slab)\b/; // fasadas, stogas, cokolis, sienos, perdangos; neįskaičiuojami netaggintos detalės (A apdaila) ir ground/env-neighbors (GRAFIKA LAUKAS)
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1100, height: 760 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`, { timeout: 90000 });
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.RoofGeo && N.Isore && N.Isore.roofs, null, { timeout: 90000 });
  await pg.evaluate(() => N.Isore.load());
  await pg.addScriptTag({ content: require('../tools/isore-zfight.js') });
  const ids = await pg.evaluate(() => N.TEMPLATES.map((t) => t.id));
  const list = only.length ? ids.filter((i) => only.includes(i)) : ids;
  const others = {}, firstEx = {};
  for (const t of list) {
    const r = await pg.evaluate(async (t) => {
      N.App.newFromTemplate(t); await new Promise((r) => setTimeout(r, 1200)); N.App.p.exterior = N.App.p.exterior || {}; N.App.p.exterior.cornice = { style: 'classic' }; N.App.p.exterior.snowGuards = true; N.App.p.exterior.solar = { variant: 'juodi-sidabro-remas' }; N.App.p.exterior.mailbox = true; for (const k of ['heatpump', 'ac', 'camera', 'siren']) N.Core.facade.equip.add(N.App.p, { kind: k, side: 'S' }); N.App.p._rev++; // + karnizas, sniego užtvaros, saulės elektrinė, įrenginiai N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 1200));
      return window.__isoreZF();
    }, t);
    const mine = r.groups.filter((g) => g.cm2 >= 50 && g.k.split(' ⟷ ').every((x) => x !== '/' && !/^ground\b/.test(x)) && g.k.split(' ⟷ ').some((x) => MINE.test(x))); // < 50 cm² – kampų sandūros, nematomos
    const foreign = r.groups.filter((g) => !mine.includes(g) && g.k !== '/ ⟷ /');
    foreign.forEach((g) => { others[g.k] = (others[g.k] || 0) + g.n; if (!firstEx[g.k]) firstEx[g.k] = t + ' ' + JSON.stringify(g.ex.A) + ' ' + JSON.stringify(g.ex.mats); });
    chk(!mine.length, `${t}: sluoksniai nemirga (${r.tris} trikampių)` + (mine.length ? ' – ' + mine.slice(0, 3).map((g) => `${g.k} n=${g.n} ${g.cm2}cm² ${JSON.stringify(g.ex.A)}`).join('; ') : ''));
  }
  const fk = Object.keys(others);
  if (fk.length) console.log('  ℹ kitų sričių sluoksniai (nelaikoma klaida):', fk.map((k) => `${k} ×${others[k]} (${firstEx[k]})`).join('\n    '));
  chk(!errs.length, 'be puslapio klaidų' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); srv.close();
  console.log(`\n${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})();
