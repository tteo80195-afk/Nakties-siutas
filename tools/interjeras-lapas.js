#!/usr/bin/env node
/* Interjero katalogo kontaktinis lapas: N.itemThumb miniatiūros vienoje nuotraukoje (vizualinei patikrai).
   Naudojimas: node tools/interjeras-lapas.js <iš.png> [filtras: id pradžia, pvz. ik-l-] [stulpelių sk.] [miniatiūros px] [spalvos indeksas]  */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const out = process.argv[2] || 'lapas.png', pref = process.argv[3] || 'ik-', cols = +process.argv[4] || 6, px = +process.argv[5] || 220, ci = +process.argv[6] || 0;
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: cols * px + 20, height: 900 }, deviceScaleFactor: 1 });
  pg.on('pageerror', (e) => console.log('PAGEERR', e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) console.log('ERR', m.text().slice(0, 200)); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  if (process.env.FS) await pg.evaluate((v) => { N.View3D.thumbFs = v; }, process.env.FS);
  const n = await pg.evaluate(async ({ pref, cols, px, ci, max, sub }) => {
    let ids = Object.keys(N.ITEMS).filter((k) => pref.split(',').some((p) => k.startsWith(p)) && (!sub || (N.ITEMS[k].ik || {}).type === sub));
    if (max && ids.length > max) { const st = ids.length / max; ids = Array.from({ length: max }, (_, i) => ids[Math.floor(i * st)]); }
    document.body.innerHTML = '<div id="sheet" style="display:grid;grid-template-columns:repeat(' + cols + ',' + px + 'px);gap:0;background:#e8e6e1;font:10px sans-serif"></div>';
    const sh = document.getElementById('sheet');
    for (const id of ids) {
      const def = N.ITEMS[id], col = def.colors && def.colors[Math.min(ci, def.colors.length - 1)];
      const url = N.itemThumb(id, col && col[0], px);
      const d = document.createElement('div'); d.style.cssText = 'width:' + px + 'px;height:' + (px + 14) + 'px;position:relative;background:#dcdad4;border:1px solid #fff';
      d.innerHTML = (url ? '<img src="' + url + '" width="' + px + '" height="' + px + '">' : '<div style="padding:30px">NERA</div>') + '<div style="position:absolute;bottom:0;left:2px;white-space:nowrap">' + (def.name || id).slice(0, 26) + ' ' + def.w + '×' + def.d + '×' + def.h + '</div>';
      sh.appendChild(d);
    }
    await new Promise((r) => setTimeout(r, 400));
    return ids.length;
  }, { pref, cols, px, ci, max: +process.env.SAMPLE || 0, sub: process.env.TYPE || '' });
  console.log('miniatiūrų:', n);
  await (await pg.$('#sheet')).screenshot({ path: out });
  await b.close(); srv.close();
});
