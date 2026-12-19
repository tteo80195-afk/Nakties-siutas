/* Aplinka (L): tikslus režimas – tinklelis kas 1–20 m su taškų aukščiais (p.site.points, src 'grid').
   Žingsnis (kortelės ir skaičius), pradinės reikšmės iš dabartinio paviršiaus, lentelė su įvedamais aukščiais, tinklelio taško aukštis (vienas atšaukimas),
   taškų nei tempti, nei trinti, nauji nededami; per tankus tinklelis atmetamas; 3D = 2D; greitis su 1 m tinkleliu.
   Paleidimas: node tests/aplinka-tinklelis.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => N.App.newFromTemplate('kompaktiskas-110')); await pg.waitForTimeout(800);
  await pg.click('#steps [data-step="ext"]'); await pg.waitForTimeout(500);
  await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-xt],[data-extab],.xtab,[data-tab]')].find((x) => x.textContent.trim() === 'Reljefas'); e && e.click(); });
  await pg.waitForTimeout(500);
  const sample = () => pg.evaluate(() => { const p = N.App.p, T = N.Terrain, S = T.siteOf(p), o = []; for (const fx of [0.1, 0.35, 0.6, 0.9]) for (const fy of [0.1, 0.4, 0.75, 0.95]) o.push(Math.round(T.natural(p, S.x + S.w * fx, S.y + S.d * fy))); return o; });
  const info = () => pg.evaluate(() => { const p = N.App.p, G = N.Terrain.gridInfo(p); return { n: (p.site.points || []).length, grid: p.site.grid || null, g: G && { nx: G.nx, ny: G.ny }, allGrid: (p.site.points || []).every((q) => q.src === 'grid'), cells: document.querySelectorAll('.gd-tbl input').length, labels: document.querySelectorAll('.t-ep text').length, marks: document.querySelectorAll('.t-ep').length, toast: document.getElementById('toast').textContent, relief: p.site.relief || null }; });

  // 1. šlaitas → 5 m tinklelis: paviršius lieka toks pat
  await pg.click('.rl-card[data-sslope="slope"]'); await pg.waitForTimeout(400);
  const before = await sample();
  await pg.click('[data-gstep="5"]'); await pg.waitForTimeout(500);
  let s = await info(), after = await sample();
  ok(s.grid && s.grid.step === 500 && s.g && s.n === s.g.nx * s.g.ny && s.allGrid && !s.relief, `5 m tinklelis: ${s.g && s.g.nx} × ${s.g && s.g.ny} = ${s.n} taškų, relief išjungtas`);
  ok(before.every((v, i) => Math.abs(v - after[i]) <= 6), `pradinės reikšmės iš dabartinio paviršiaus (didž. skirtumas ${Math.max(...before.map((v, i) => Math.abs(v - after[i])))} cm)`);
  ok(s.cells === s.n, `lentelėje ${s.cells} aukščio langelių = taškų skaičius`);

  // 2. vieno taško aukštis lentelėje
  const pick = await pg.evaluate(() => { const q = N.App.p.site.points[Math.floor(N.App.p.site.points.length / 2)]; return { id: q.id, x: q.x, y: q.y, z: q.z, nb: Math.round(N.Terrain.natural(N.App.p, q.x + 500, q.y)) }; });
  await pg.evaluate((id) => { const r = document.getElementById('f-gz-' + id); r.value = '1.20'; r.dispatchEvent(new Event('change', { bubbles: true })); }, pick.id);
  await pg.waitForTimeout(400);
  const z1 = await pg.evaluate(([x, y]) => Math.round(N.Terrain.natural(N.App.p, x, y)), [pick.x, pick.y]);
  const nb = await pg.evaluate(([x, y]) => Math.round(N.Terrain.natural(N.App.p, x + 500, y)), [pick.x, pick.y]);
  ok(z1 === 120 && Math.abs(nb - pick.nb) <= 2, `taško aukštis 1,20 m: paviršius ${z1} cm, gretimas mazgas nepasikeitė (${nb} / ${pick.nb})`);
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(300);
  ok((await pg.evaluate(([x, y]) => Math.round(N.Terrain.natural(N.App.p, x, y)), [pick.x, pick.y])) === pick.z, 'vienas atšaukimas grąžina ankstesnį aukštį');

  // 3. taškų nei tempti, nei trinti, nauji nededami
  const n0 = (await info()).n;
  await pg.evaluate((id) => { N.App.select({ kind: 'epoint', id }); N.App.deleteSel(); }, pick.id);
  await pg.waitForTimeout(200);
  s = await info();
  ok(s.n === n0 && /negalima/.test(s.toast), 'tinklelio taško ištrinti negalima (pranešimas)');
  await pg.evaluate((q) => { N.App.setTool && N.App.setTool('epoint'); N.App.placeSite('epoint', [q.x + 130, q.y + 90]); }, pick);
  await pg.waitForTimeout(200);
  s = await info();
  ok(s.n === n0, 'naujas taškas tinklelio režime nededamas (parenkamas artimiausias mazgas)');

  // taško skydelis: +10 cm mygtukas (markCustom) veikia ir tinklelio taškui
  await pg.evaluate((id) => { N.App.select({ kind: 'epoint', id }); N.App.renderPanel(); }, pick.id); await pg.waitForTimeout(200);
  await pg.click('[data-epdz="10"]'); await pg.waitForTimeout(300);
  ok((await pg.evaluate((id) => N.App.p.site.points.find((q) => q.id === id).z, pick.id)) === pick.z + 10, 'taško skydelyje „+10 cm“ pakeitė aukštį');
  await pg.evaluate(() => { N.App.setTool('select'); N.App.select(null); N.App.extTab = 'relief'; N.App.renderPanel(); }); await pg.waitForTimeout(400);
  // 4. 3D = 2D tinkleliui
  await pg.waitForTimeout(1000);
  const d3 = await pg.evaluate(() => { const p = N.App.p, T = N.Terrain; let worst = 0, n = 0; N.App.v3.scene.traverse((o) => { if (!(o.userData && o.userData.part === 'terrain' && o.geometry)) return; const a = o.geometry.getAttribute('position'); for (let i = 0; i < a.count; i += 7) { worst = Math.max(worst, Math.abs(a.getY(i) * 100 - T.ground(p, a.getX(i) * 100, a.getZ(i) * 100))); n++; } }); return { worst: +worst.toFixed(2), n }; });
  ok(d3.n > 100 && d3.worst <= 1, `3D = 2D tinkleliui (didž. skirtumas ${d3.worst} cm, ${d3.n} viršūnių)`);

  // 5. 1 m tinklelis: lentelės nėra, žymos retinamos, greitis
  await pg.evaluate(() => { const r = document.getElementById('f-gstep'); r.value = '1'; r.dispatchEvent(new Event('change', { bubbles: true })); });
  await pg.waitForTimeout(800);
  s = await info();
  const ms = await pg.evaluate(() => { const p = N.App.p, S = N.Terrain.siteOf(p), t0 = performance.now(); let a = 0; for (let i = 0; i < 20000; i++) a += N.Terrain.natural(p, S.x + (i * 37) % S.w, S.y + (i * 91) % S.d); return Math.round(performance.now() - t0); });
  ok(s.grid && s.grid.step === 100 && s.n > 600 && s.cells === 0, `1 m tinklelis: ${s.n} taškų, lentelė netaikoma (${s.cells} langelių)`);
  ok(s.labels < s.marks / 2, `tankiam tinkleliui žymos retinamos (${s.labels} žymų prie ${s.marks} taškų)`);
  ok(ms < 800, `20000 aukščio skaičiavimų 1 m tinkleliu: ${ms} ms`);

  // 6. per tankus ir už ribų
  await pg.evaluate(() => { const r = document.getElementById('f-gstep'); r.value = '25'; r.dispatchEvent(new Event('change', { bubbles: true })); });
  await pg.waitForTimeout(300);
  s = await info();
  ok(s.grid.step === 100 && /nuo 1 iki 20 m/.test(s.toast), 'žingsnis 25 m atmestas (nuo 1 iki 20 m)');
  await pg.click('[data-gstep="20"]'); await pg.waitForTimeout(500);
  s = await info();
  ok(s.grid.step === 2000 && s.g.nx >= 2 && s.g.ny >= 2, `20 m tinklelis: ${s.g.nx} × ${s.g.ny}`);

  // 7. išvalyti
  await pg.click('[data-gclear="1"]'); await pg.waitForTimeout(400);
  s = await info();
  ok(s.n === 0 && !s.grid, 'išvalius tinklelį sklypas vėl lygus');

  ok(errs.length === 0, 'be klaidų konsolėje' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  if (fails.length) { console.log('\nAPLINKA TINKLELIS: KRITO ' + fails.length); process.exit(1); }
  console.log('\nAPLINKA TINKLELIS: OK (1–20 m tinklelis, aukščių lentelė, vienas atšaukimas, tankus tinklelis greitas, žymos retinamos, 3D = 2D)');
});
