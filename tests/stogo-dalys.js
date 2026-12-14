// Stogo dalys (roofgeo.js): 1) pagrindinis stogas be skylių visuose šablonuose;
// 2) atskiras stogas ant bet kurios viršutinio aukšto patalpos – pagrindinis stogas jos neuždengia
//    (pusantro-160, „Miegamasis“ kampe ir „Vonia“ pietinės sienos viduryje – tankus kraštinės tikrinimas).
// Paleidimas: node tests/stogo-dalys.js   → „STOGO DALYS: OK“ arba klaidų sąrašas.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
}).listen(0);
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForTimeout(1200);
  const res = await pg.evaluate(() => {
    const A = N.App, G = N.G, RG = N.RoofGeo, bad = [];
    const covered = (faces, q) => faces.some((f) => G.inPoly(q, f.pts.map((v) => [v[0], v[1]])));
    // 1) be skylių
    let nTpl = 0;
    for (const t of N.TEMPLATES) {
      A.newFromTemplate(t.id);
      const p = A.p, m = RG.model(p);
      if (!m.main || m.main.legacy || !m.main.pitched) continue;
      nTpl++;
      let miss = 0, tot = 0;
      RG.mainPolys(p).forEach((poly) => {
        const bb = G.bbox(poly);
        for (let x = bb.x0 + 7.3; x < bb.x1; x += 25) for (let y = bb.y0 + 13.1; y < bb.y1; y += 25) { if (!G.inPoly([x, y], poly)) continue; tot++; if (!covered(m.main.faces, [x, y])) miss++; }
      });
      if (miss) bad.push(`${t.id}: ${miss}/${tot} taškų be stogo`);
    }
    // 2) atskiras stogas ant kiekvienos viršutinio aukšto patalpos
    const lines = [];
    for (const id of ['pusantro-160', 'seimos-100', 'l-150']) {
      A.newFromTemplate(id);
      const p = A.p, top = N.topLevel(p);
      p.rooms.filter((r) => r.level === top && !N.isOutdoor(r) && r.pts.length >= 3).forEach((r) => {
        p.roofs = [{ id: 'rfT', rooms: [r.id], type: 'flat', pitch: 30, overhang: 30, finish: 'membrane', parapet: 45, fall: 'auto' }];
        p._rev = (p._rev || 0) + 1;
        const m = RG.model(p);
        if (!m.main || !m.main.faces) return;
        const bb = G.bbox(r.pts);
        let n = 0, tot = 0, holes = 0, tot2 = 0;
        for (let x = bb.x0 + 30.3; x < bb.x1 - 30; x += 20) for (let y = bb.y0 + 36.9; y < bb.y1 - 30; y += 20) { if (!G.inPoly([x, y], r.pts)) continue; tot++; if (covered(m.main.faces, [x, y])) n++; }
        RG.mainPolys(p).forEach((poly) => { const b2 = G.bbox(poly); for (let x = b2.x0 + 7.3; x < b2.x1; x += 25) for (let y = b2.y0 + 13.1; y < b2.y1; y += 25) { if (!G.inPoly([x, y], poly)) continue; tot2++; if (!covered(m.main.faces, [x, y])) holes++; } });
        lines.push(`${id} ${r.name}: po pagrindiniu ${tot ? Math.round((100 * n) / tot) : 0} %, skylių ${holes}`);
        if (n > 0) bad.push(`${id} ${r.name}: pagrindinis stogas dengia ${n}/${tot} taškų`);
        if (holes) bad.push(`${id} ${r.name}: pagrindiniame stoge ${holes}/${tot2} taškų be stogo`);
      });
      p.roofs = [];
    }
    return { nTpl, bad, lines };
  });
  res.lines.forEach((l) => console.log('  ' + l));
  console.log(`šablonų su šlaitiniu stogu: ${res.nTpl}`);
  const allBad = res.bad.concat(errs);
  console.log(allBad.length ? 'STOGO DALYS: KLAIDOS\n' + allBad.join('\n') : 'STOGO DALYS: OK');
  await b.close(); srv.close();
  process.exit(allBad.length ? 1 : 0);
})();
