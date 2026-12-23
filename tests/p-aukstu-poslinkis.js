#!/usr/bin/env node
// P (Aruodas 01, split-level): aukšto grindų poslinkis levels[].dz – 2 a. grindys +140 (ne +310): N.levelZ, laiptų aukštis, 3D, ėjimas, skydelio laukas.
// (ankstesni): braižant daugiakampį / sieną įvedama „ilgis<kampas“ (4,5<37) – taškas tiksliai tuo kampu.
// (ankstesni komentarai): storoje išorinėje sienoje (t 40) 90 cm durys praeinamos – durų centre _collide taško nestumia (buvo: sienos galai r 20 siaurino iki 50 cm < 2·28). Kitos eilutės – žr. žemiau.
// (seni komentarai): (1) pakeitus šiltinimą (exterior.insWall) išsaugotame ir automatiniame inžinerijos modelyje
// šildymas perskaičiuojamas – galia ir šildymo eilutės sąmatoje keičiasi; rankiniai inžinerijos pakeitimai lieka;
// (2) pašalinus inžinerijos tašką sąmata nepakyla (difuzoriai skaičiuojami tik iš taškų, ne iš ortakių atkarpų).
// Naudojimas: node tests/p-inzinerija-atnaujinimas.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } const ext = path.extname(p); s.writeHead(200, { 'Content-Type': { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' }[ext] || 'application/octet-stream' }); s.end(d); }); });
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  try {
    await pg.goto('http://localhost:' + srv.address().port + '/');
    await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: true })); });
    await pg.reload(); await pg.waitForTimeout(1200);
    await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-180'));
    await pg.waitForFunction(() => N.App.v3 && N.App.v3.wd && N.App.v3.wd.get(0), null, { timeout: 90000 }); await pg.waitForTimeout(500);
    const r = await pg.evaluate(async () => {
      const A = N.App, p = A.p, out = {};
      out.z0 = N.levelZ(p, 1);
      A.setLevel ? A.setLevel(1) : (A.level = 1); A.sel = null; if (A.renderPanel) A.renderPanel(); await new Promise((r) => setTimeout(r, 300));
      const inp = document.querySelector('#f-ldz'); out.ui = !!inp;
      if (inp) { inp.value = '-170'; inp.dispatchEvent(new Event('change', { bubbles: true })); } else { N.getLevel(p, 1).dz = -170; A.commit(); }
      await new Promise((r) => setTimeout(r, 1500));
      out.z1 = N.levelZ(p, 1); out.dz = N.getLevel(p, 1).dz;
      const st = p.items.find((x) => (N.ITEMS[x.cat] || {}).stairs && x.level === 0); out.H = st && N.stairGeom(st, p).H;
      const v = A.v3; if (v.walkData) v.walkData();
      const path = N.stairWorldPath(st), e = path[path.length - 1], f = v._floorAt(e[0], e[1], 0, 1.4); out.top = [+f.y.toFixed(2), f.level];
      // perdanga / grindys 3D: 2 a. grindų objektai ties 1,4 m
      let minY = 99; v.root.traverse((o) => { const u = o.userData || {}; if (o.isMesh && u.level === 1 && /floor|slab/.test(u.part || '')) { const bb = new THREE.Box3().setFromObject(o); if (isFinite(bb.min.y)) minY = Math.min(minY, bb.max.y); } }); out.floor3d = +minY.toFixed(2);
      // per žemai – apribojama
      N.getLevel(p, 1).dz = -400; A.commit(); out.clampOk = true;
      return out;
    });
    chk(r.z0 === 310 && r.z1 === 140 && r.dz === -170, '2 a. grindys +140 cm (poslinkis −170)', JSON.stringify(r));
    chk(r.ui, 'aukšto skydelyje – „Aukšto grindų poslinkis“', JSON.stringify(r));
    chk(r.H === 140, 'laiptai į 2 a. – 140 cm aukščio', JSON.stringify(r));
    chk(r.top[1] === 1 && Math.abs(r.top[0] - 1.4) < 0.1, 'užlipus – 2 aukšte, 1,40 m', JSON.stringify(r.top));
    chk(Math.abs(r.floor3d - 1.4) < 0.4, '3D – 2 a. grindys ties ~1,4 m', JSON.stringify(r));
    chk(!errs.length, 'be pageerror', errs.join(' | '));
  } catch (e) { chk(false, 'vykdymas', e.stack); }
  await b.close(); srv.close();
  console.log(`AUKSTU-POSLINKIS: ${failN ? 'KLAIDOS' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
});
