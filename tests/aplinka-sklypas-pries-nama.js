/* Aplinka (L): sklypas prieš namą arba po jo; oro tarpas po namu matomas.
   Prieš namą: tuščias projektas (be kambarių) – reljefo šablonai, tinklelis, aukščio taškai, 3D be klaidų; paskui nubraižytas namas stovi ant tos žemės.
   Po namo: namas su šlaitu – oro tarpas po namu (N.Terrain.airGap) skydelyje, plane ir 3D (gintaro stulpeliai), poliai gilesni tarpą atviresni,
   jungiklis išjungia 3D žymėjimą; lygiame sklype tarpo nėra.
   Paleidimas: node tests/aplinka-sklypas-pries-nama.js */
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
  const openRelief = async () => { await pg.evaluate(() => { N.App.setTool('select'); N.App.select(null); N.App.extTab = 'site'; N.App.renderPanel(); const e = [...document.querySelectorAll('[data-xt],[data-extab],.xtab,[data-tab]')].find((x) => x.textContent.trim() === 'Reljefas'); e && e.click(); }); await pg.waitForTimeout(500); };

  // ---- 1. PRIEŠ NAMĄ: tuščias sklypas ----
  await pg.evaluate(() => { N.App.newFromTemplate('kompaktiskas-110'); const p = N.App.p; p.rooms = []; p.walls = []; p.openings = []; p.items = []; p.site.objects = []; N.App.commit(); });
  await pg.waitForTimeout(800);
  await pg.click('#steps [data-step="ext"]'); await pg.waitForTimeout(500);
  await openRelief();
  ok(await pg.evaluate(() => document.querySelectorAll('.rl-card').length) === 5, 'be namo: reljefo kortelės rodomos');
  await pg.click('.rl-card[data-sslope="hill"]'); await pg.waitForTimeout(600);
  let r = await pg.evaluate(() => ({ n: N.App.p.site.points.length, rooms: N.App.p.rooms.length, gap: N.Terrain.airGap(N.App.p), h: N.Terrain.houseRect(N.App.p), z: Math.round(N.Terrain.ground(N.App.p, N.Terrain.siteOf(N.App.p).x + 20, N.Terrain.siteOf(N.App.p).y + 20)) }));
  ok(r.rooms === 0 && r.n === 25 && r.h == null && r.gap === null && r.z < -150, `be namo: kalva (${r.n} taškų, kampas ${r.z} cm), oro tarpo nėra`);
  await pg.click('[data-gstep="5"]'); await pg.waitForTimeout(600);
  r = await pg.evaluate(() => ({ g: N.Terrain.gridInfo(N.App.p), t3: (() => { let n = 0; N.App.v3.scene.traverse((o) => { if (o.userData && o.userData.part === 'terrain') n++; }); return n; })() }));
  ok(r.g && r.g.nx > 2 && r.t3 >= 1, `be namo: 5 m tinklelis ${r.g && r.g.nx}×${r.g && r.g.ny}, 3D reljefas yra`);
  await pg.evaluate(() => { N.App.setTool('epoint'); }); await pg.waitForTimeout(200);
  const nBefore = await pg.evaluate(() => N.App.p.site.points.length);
  await pg.evaluate(() => { const S = N.Terrain.siteOf(N.App.p); N.App.placeSite('epoint', [S.x + 777, S.y + 555]); }); await pg.waitForTimeout(200);
  ok((await pg.evaluate(() => N.App.p.site.points.length)) === nBefore, 'be namo: tinklelio režime naujas taškas nededamas (pasirenkamas mazgas)');
  // paskui nubraižomas namas ant sukurto reljefo
  await pg.evaluate(() => { N.App.setTool('select'); N.App.select(null); N.App.site = null; const S = N.Terrain.siteOf(N.App.p); N.App.level = 0; N.App.addRoom(N.G.rectPts(S.x + S.w / 2 - 400, S.y + S.d / 2 - 300, 800, 600), false); });
  await pg.waitForTimeout(800);
  r = await pg.evaluate(() => ({ rooms: N.App.p.rooms.length, h: !!N.Terrain.houseRect(N.App.p), pts: N.App.p.site.points.length, nat: Math.round(N.Terrain.natural(N.App.p, 0, 0)) }));
  ok(r.rooms === 1 && r.h && r.pts > 0, `namas nubraižytas ant jau suformuoto sklypo (taškų ${r.pts} liko)`);

  // ---- 2. PO NAMO: oro tarpas ----
  await pg.evaluate(() => N.App.newFromTemplate('kompaktiskas-110')); await pg.waitForTimeout(800);
  await pg.click('#steps [data-step="ext"]'); await pg.waitForTimeout(500);
  await openRelief();
  let g0 = await pg.evaluate(() => N.Terrain.airGap(N.App.p));
  ok(g0 && g0.max === 0 && g0.cells.length === 0, 'lygiame sklype oro tarpo nėra');
  ok(await pg.evaluate(() => !document.body.textContent.includes('Oro tarpas po namu')), 'lygiame sklype skydelyje bloko nėra');
  await pg.click('.rl-card[data-sslope="slope"]'); await pg.waitForTimeout(400);
  await pg.evaluate(() => { const r = document.getElementById('f-rdz'); r.value = '400'; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); }); await pg.waitForTimeout(1500);
  const g1 = await pg.evaluate(() => { const g = N.Terrain.airGap(N.App.p); return { max: g.max, vol: g.vol, area: g.area, piles: g.piles, n: g.cells.length, side: g.sides }; });
  ok(g1.max >= 15 || g1.n === 0, `šlaitas 4 m: oro tarpas ${g1.max} cm (${g1.n} langelių)`);
  // stačiau: 20 % senas šablonas
  await pg.evaluate(() => { N.App.applySlope('slope20'); N.App.commit(); }); await pg.waitForTimeout(1500);
  const g2 = await pg.evaluate(() => { const g = N.Terrain.airGap(N.App.p); return { max: g.max, vol: g.vol, area: g.area, n: g.cells.length }; });
  ok(g2.max >= 50 && g2.vol > 1, `šlaitas 20 %: oro tarpas iki ${g2.max} cm, ${g2.vol} m³`);
  await openRelief();
  ok(await pg.evaluate(() => document.body.textContent.includes('Oro tarpas po namu')), 'skydelyje rodomas blokas „Oro tarpas po namu“');
  const g3d = () => pg.evaluate(() => { let n = 0, inst = 0; N.App.v3.scene.traverse((o) => { if (o.userData && o.userData.airGap) { n++; inst = o.count; } }); return { n, inst }; });
  let m3 = await g3d();
  ok(m3.n === 1 && m3.inst === g2.n, `3D: gintaro stulpeliai (${m3.inst} langelių = ${g2.n})`);
  const lab = await pg.evaluate(() => /Oro tarpas po namu iki/.test(document.querySelector('#cv, #plan, body').textContent));
  ok(lab, 'plane užrašas „Oro tarpas po namu iki …“');
  // poliai: tarpas atviresnis (perdangos apačia −30 vietoj −45)
  await pg.evaluate(() => { N.App.p.exterior.foundation = 'PAM-03'; N.App.commit(); }); await pg.waitForTimeout(1200);
  const g4 = await pg.evaluate(() => { const g = N.Terrain.airGap(N.App.p); return { max: g.max, piles: g.piles, bottom: g.bottom }; });
  ok(g4.piles && g4.bottom === -30 && g4.max === g2.max + 15, `poliai: apačia −30, tarpas ${g4.max} cm (+15 cm prieš ${g2.max})`);
  // jungiklis
  await openRelief();
  await pg.evaluate(() => { const c = document.getElementById('f-sgap'); c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); }); await pg.waitForTimeout(1200);
  m3 = await g3d();
  ok(m3.n === 0, 'išjungus jungiklį 3D žymėjimo nėra');

  ok(errs.length === 0, 'be klaidų konsolėje' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  if (fails.length) { console.log('\nAPLINKA SKLYPAS PRIEŠ/PO NAMO: KRITO ' + fails.length); process.exit(1); }
  console.log('\nAPLINKA SKLYPAS PRIEŠ/PO NAMO: OK (reljefas be namo, namas ant suformuoto sklypo, oro tarpas skydelyje, plane ir 3D)');
});
