/* Aplinka (L): tikroviškas reljefas 3D (parts3d/i-site.js): žolės spalvų lopai, šlaitų gruntas, žolės kuokštai (ne po namu / dangomis),
   atraminių sienučių antdėklai, įėjimo laiptai (pakopa ≤ 17 cm, turėklai > 50 cm). Išjungimas p.site.detail3d = false.
   Paleidimas: node tests/aplinka-realus-reljefas.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => N.App.newFromTemplate('kompaktiskas-110')); await pg.waitForTimeout(800);
  await pg.click('#steps [data-step="ext"]'); await pg.waitForTimeout(800);
  const rb = async () => { await pg.evaluate(() => { N.App.v3.rebuild(); }); await pg.waitForTimeout(600); };
  const state = () => pg.evaluate(() => {
    const v = N.App.v3, p = N.App.p, T = N.Terrain;
    const tf = v.root.children.find((o) => o.userData.part === 'tufts');
    const r = T.houseRect(p), bad = [];
    let inHouse = 0, inZone = 0;
    if (tf) {
      const m = new THREE.Matrix4(), pos = new THREE.Vector3();
      for (let i = 0; i < tf.count; i++) {
        tf.getMatrixAt(i, m); pos.setFromMatrixPosition(m);
        const x = pos.x * 100, y = pos.z * 100;
        if (x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1) inHouse++;
        if (p.rooms.some((q) => N.isOutdoor(q) && q.type !== 'lawn' && N.G.inPoly([x, y], q.pts))) inZone++;
      }
    }
    const tp = v.ctx && v.ctx.terrainPlot;
    const stairs = v.root.children.find((o) => o.userData.stairs);
    return { gd: v.groundDetail, tufts: v.tuftCount, cop: v.copingCount, st: v.stairsInfo, inHouse, inZone,
      hasColor: !!(tp && tp.geometry.getAttribute('color')), vcMat: !!(tp && tp.material.vertexColors), stairsKids: stairs ? stairs.children.length : 0,
      stairsPos: stairs ? stairs.children.filter((c) => c.geometry && c.geometry.type === 'BoxGeometry').length : 0 };
  });
  await rb(); await pg.waitForTimeout(1500);

  // 1) lygus sklypas
  let S = await state();
  ok(S.gd && S.gd.colors > 100 && S.hasColor && S.vcMat, `žemės viršūnių spalvos įjungtos (${S.gd && S.gd.colors} viršūnių)`);
  ok(S.tufts > 50 && S.tufts <= 5000, `žolės kuokštų yra (${S.tufts}), ≤ 5000`);
  ok(S.inHouse === 0, `kuokštų po namu nėra (${S.inHouse})`);
  ok(S.inZone === 0, `kuokštų ant terasos / dangų nėra (${S.inZone})`);
  ok(S.st && S.st.steps === 3 && Math.abs(S.st.rise - 45) < 1 && S.st.riser <= 17.5, `įėjimo laiptai: ${S.st && S.st.steps} pakopos × ${S.st && S.st.riser} cm (kilimas 45)`);
  ok(S.stairsKids >= 3 && S.stairsKids <= 4, `lygiame sklype be turėklų (vaikų ${S.stairsKids})`);
  ok(S.cop === 0, 'lygiame sklype atraminių sienučių antdėklų nėra');
  // laiptai kryptis: į lauką (nuo namo)
  const out = await pg.evaluate(() => { const S = N.Terrain.entranceStairs(N.App.p), p = N.App.p; const probe = [S.x + S.n[0] * 60, S.y + S.n[1] * 60]; return N.levelPolys(p, 0).some((q) => N.G.inPoly(probe, q)); });
  ok(out === false, 'laiptai nukreipti į lauką, ne į namą');

  // 2) status šlaitas su sienutėmis
  await pg.evaluate(() => { N.App.applySlope('slope20'); N.App.commit(); }); await pg.waitForTimeout(800); await rb(); await pg.waitForTimeout(1200);
  S = await state();
  ok(S.cop > 0 && S.cop % 2 === 0, `sienutės turi antdėklus ir pamato juostas (${S.cop})`);
  ok(S.st && S.st.steps >= 7 && S.st.riser <= 17.5 && S.st.riser >= 10, `statesniame sklype laiptai: ${S.st && S.st.steps} pakopų × ${S.st && S.st.riser} cm`);
  ok(S.st && S.stairsKids > S.st.steps + 4, `kritimas > 50 cm → yra turėklai (vaikų ${S.stairsKids})`);
  const fz = await pg.evaluate(() => { const S = N.Terrain.entranceStairs(N.App.p), f = [S.x + S.n[0] * (S.t + S.landing + 30), S.y + S.n[1] * (S.t + S.landing + 30)]; return { z: N.Terrain.ground(N.App.p, f[0], f[1]), rise: S.rise }; });
  ok(Math.abs(-fz.z - fz.rise) < 1, `laiptų aukštis = žemė prie įėjimo (${fz.rise} cm)`);
  ok(S.inHouse === 0, 'ant šlaito kuokštų po namu nėra');
  ok(await pg.evaluate(() => N.App.v3.terrainSteep > 0), 'statūs šlaitų taškai nuspalvinti gruntu');

  // 2b) laiptų nustatymai daikto skydelyje (3D laiptai pažymimi kaip „@stairs“): plotis, turėklai
  await pg.evaluate(() => { N.App.select({ kind: 'siteobj', id: '@stairs' }); }); await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => !!document.querySelector('#sp-rail') && !!document.querySelector('#sp-sw') && /Įėjimo laiptai/.test(document.body.textContent)), 'laiptų skydelyje – plotis ir turėklai');
  const setv = (sel, v) => pg.evaluate(([q, val]) => { const el = document.querySelector(q); el.value = val; el.dispatchEvent(new Event('change', { bubbles: true })); }, [sel, v]);
  await setv('#sp-rail', 'off'); await pg.waitForTimeout(500); await rb();
  const k0 = await state();
  ok(k0.stairsKids <= k0.st.steps + 4, `„Nėra“ turėklų – turėklų nėra (vaikų ${k0.stairsKids})`);
  await setv('#sp-sw', '200'); await pg.waitForTimeout(500);
  ok((await pg.evaluate(() => N.Terrain.entranceStairs(N.App.p).w)) === 200, 'laiptų plotis 200 cm');
  await pg.evaluate(() => { N.App.p.site.stairs = {}; N.App.commit(); }); await pg.waitForTimeout(400); await rb();
  S = await state();
  ok(S.stairsKids > S.st.steps + 4, 'atstačius „auto“ turėklai grįžta');

  // 3) išjungimas ir nėra durų
  await pg.evaluate(() => { N.App.p.site.detail3d = false; N.App.commit(); }); await pg.waitForTimeout(500); await rb();
  S = await state();
  ok(!S.gd && S.tufts === 0 && !S.st, 'detail3d=false: papildomų detalių nėra');
  await pg.evaluate(() => { delete N.App.p.site.detail3d; const p = N.App.p; p.openings = p.openings.filter((o) => !(o.kind === 'door' && N.DOOR_TYPES[o.cat || o.type] && N.DOOR_TYPES[o.cat || o.type].ext)); N.App.commit(); }); await pg.waitForTimeout(500); await rb();
  S = await state();
  ok(!S.st && S.tufts > 0, 'be lauko durų laiptų nėra, kuokštai liko');

  ok(errs.length === 0, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? `\n${fails.length} KLAIDŲ` : '\nVISKAS OK');
  process.exit(fails.length ? 1 : 0);
});
