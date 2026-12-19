/* Aplinka (L): augalų augimas pagal metus ir sezonai 3D – medžiai, gyvatvorės (aukštis / plotis pagal rūšį), žolė ir kuokštai.
   Paleidimas: node tests/aplinka-augimas.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => N.App.newFromTemplate('kompaktiskas-110')); await pg.waitForTimeout(700);

  const R = await pg.evaluate(async () => {
    const A = N.App, p = A.p, S = N.Core.site, out = {};
    const H = S.add(p, { kind: 'hedge', geom: { t: 'line', pts: [[200, 1700], [900, 1700]] }, cfg: { species: 'AUG-S07' } });      // tuja 'Smaragd' – visžalė
    const H2 = S.add(p, { kind: 'hedge', geom: { t: 'line', pts: [[200, 1900], [900, 1900]] }, cfg: { species: 'AUG-K07' } });     // ligustras – lapuotis
    const P1 = S.add(p, { kind: 'plant', geom: { t: 'point', pts: [[1200, 1700]] }, cfg: { species: 'AUG-T03', cat: 'AUG-T03' } }); // beržas
    A.commit(); A.v3.rebuild(); await new Promise((r) => setTimeout(r, 200));
    const hed = () => { const r = []; A.v3.root.traverse((g) => { if (g.userData && g.userData.hedgeRef) { const bb = new THREE.Box3().setFromObject(g); r.push({ id: g.userData.hedgeRef.id, h: bb.max.y - bb.min.y, w: Math.min(bb.max.z - bb.min.z, bb.max.x - bb.min.x), col: g.userData.hedgeMat.color.getHex() }); } }); return r; };
    const set = async (t) => { p.site.time = Object.assign({}, p.site.time || {}, t); p._rev++; N.Site3D.setTime(A.v3); await new Promise((r) => setTimeout(r, 80)); };
    out.years = {};
    for (const y of [1, 5, 10, 20]) { await set({ year: y }); out.years[y] = hed().find((x) => x.id === H.id); }
    out.dimsH = [1, 5, 10, 20].map((y) => S.plantDims(p, { cfg: { species: 'AUG-S07' }, geom: { pts: [[0, 0], [1, 1]] }, kind: 'hedge' }, y).h);
    await set({ year: 10 });
    const tr = () => { let m = null; A.v3.root.children.forEach((o) => { if (o.userData && o.userData.sitePlants && !m) m = o; }); return m; };
    const col = () => { const m = A.v3.ctx.terrainPlot || A.v3.ctx.terrain; A.v3.renderer.render(A.v3.scene, A.v3.cam); return m.material.color.getHex(); };
    const tuft = () => { const t = A.v3.root.children.find((o) => o.userData && o.userData.part === 'tufts'); return t ? { vis: t.visible, col: t.material.color.getHex() } : null; };
    out.sum = { terr: col(), tuft: tuft(), hed: hed().map((x) => x.col) };
    await set({ season: 'autumn' }); out.aut = { terr: col(), tuft: tuft(), hed: hed().map((x) => x.col) };
    await set({ season: 'winter' }); out.win = { terr: col(), tuft: tuft(), hed: hed().map((x) => x.col) };
    await set({ season: 'summer' }); out.back = { terr: col(), tuft: tuft(), hed: hed().map((x) => x.col) };
    out.ids = [H.id, H2.id];
    // pakartotinis rebuild išlaiko metus (augalai ir gyvatvorės)
    await set({ year: 20 }); A.v3.rebuild(); await new Promise((r) => setTimeout(r, 150));
    out.reb = hed().find((x) => x.id === H.id);
    out.noSeasonNoYear = null;
    return out;
  });
  const hs = [1, 5, 10, 20].map((y) => R.years[y].h);
  ok(hs.every((v, i) => i === 0 || v >= hs[i - 1] - 0.02) && hs[3] > hs[0] * 1.5, `gyvatvorės (tuja 'Smaragd') aukštis 3D auga: ${hs.map((v) => v.toFixed(2)).join(' → ')} m`);
  ok(Math.abs(R.years[20].h - R.dimsH[3] / 100) < 0.12, `3D aukštis atitinka lapo kreivę (${R.years[20].h.toFixed(2)} ≈ ${(R.dimsH[3] / 100).toFixed(2)} m)`);
  ok(R.years[20].w >= R.years[1].w, 'gyvatvorės plotis nemažėja');
  ok(R.aut.terr !== R.sum.terr && R.win.terr !== R.sum.terr && R.aut.terr !== R.win.terr, `žolės / grunto spalva keičiasi pagal sezoną (${R.sum.terr.toString(16)} → ${R.aut.terr.toString(16)} → ${R.win.terr.toString(16)})`);
  ok(R.back.terr === R.sum.terr, 'grįžus į vasarą spalva atsistato');
  ok(R.sum.tuft && R.sum.tuft.vis && R.aut.tuft.col !== R.sum.tuft.col && R.win.tuft.vis === false && R.back.tuft.vis, 'žolės kuokštai: rudenį kita spalva, žiemą paslėpti, vasarą grįžta');
  ok(R.aut.hed[1] !== R.sum.hed[1] && R.win.hed[1] !== R.sum.hed[1], 'lapuočių gyvatvorė (ligustras) keičia spalvą rudenį ir žiemą');
  ok(R.aut.hed[0] === R.sum.hed[0] && R.win.hed[0] === R.sum.hed[0], 'visžalė gyvatvorė (tuja) spalvos nekeičia');
  ok(R.back.hed[1] === R.sum.hed[1], 'grįžus į vasarą gyvatvorės spalva atsistato');
  ok(R.reb.h > R.years[10].h, `perstačius 3D metai išlieka (20 m.: ${R.reb.h.toFixed(2)} m)`);
  ok(!errs.length, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISKAS OK');
  process.exit(fails.length ? 1 : 0);
});
