/* Aplinka (L), kritikas 31 (a): namas įkastas į šlaitą – gruntas prie namo sienos, be aikštelės ir atraminės sienelės pakiloje pusėje; sąmatoje siena – kaip atraminė.
   Paleidimas: node tests/aplinka-ikastas.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1500, height: 950 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  const R = await pg.evaluate(async () => {
    const A = N.App, T = N.Terrain;
    A.newFromTemplate('seimos-100'); A.applySlope('slope', { dz: 900, dir: 180 }); A.commit(); await new Promise((r) => setTimeout(r, 400));
    const p = A.p, hr = T.houseRect(p), x = (hr.x0 + hr.x1) / 2;
    const snap = () => { const ew = T.earthworks(p), ws = T.wallSummary ? T.wallSummary(p) : null; return { cut: ew.cut, wallsL: T.retainingWalls(p).reduce((s, w) => s + w.L / 100, 0), gBack: T.ground(p, x, hr.y0 - 30), gFront: T.ground(p, x, hr.y1 + 30), nat: T.natural(p, x, hr.y0 - 30), pad: T.padRect(p), A: ws && ws.A }; };
    const off = snap();
    p.site.embed = true; p._rev++; A.commit(); await new Promise((r) => setTimeout(r, 500));
    const on = snap(), em = T.embedInfo(p);
    const est = N.Core.derive(p).cost.total;
    p.site.embed = false; p._rev++; A.commit();
    const est0 = N.Core.derive(p).cost.total;
    return { off, on, em, est, est0, hr };
  });
  ok(R.off.wallsL > 3 && R.off.gBack < R.off.nat - 50, `be įkasimo: aikštelė ir atraminė sienelė (${R.off.wallsL.toFixed(1)} m), žemė prie sienos nukasta (${Math.round(R.off.gBack)} vs natūrali ${Math.round(R.off.nat)})`);
  ok(R.em && R.em.L > 3 && R.em.sides.includes('N') && R.em.hMax > 80, `įkasta pakilioji pusė: siena ${R.em && R.em.L.toFixed(1)} m, didžiausias grunto aukštis ${R.em && Math.round(R.em.hMax)} cm`);
  ok(R.on.gBack > R.off.gBack + 100 && Math.abs(R.on.gBack - R.on.nat) < 60, `gruntas prie sienos išlieka natūralus (${Math.round(R.on.gBack)} vs natūrali ${Math.round(R.on.nat)}; be įkasimo ${Math.round(R.off.gBack)})`);
  ok(R.on.pad.y0 > R.off.pad.y0 + 100 && R.on.pad.y0 >= R.hr.y0 - 1, 'aikštelė pakiloje pusėje nepratęsta už namo sienos');
  ok(R.on.cut < R.off.cut - 5, `iškasa mažesnė (${R.on.cut.toFixed(1)} vs ${R.off.cut.toFixed(1)} m³)`);
  ok(R.on.wallsL < R.off.wallsL - 3, `atraminių sienelių mažiau (${R.on.wallsL.toFixed(1)} vs ${R.off.wallsL.toFixed(1)} m); įkasta namo siena pridėta suvestinėje (A ${R.on.A && R.on.A.toFixed(0)} m²)`);
  ok(isFinite(R.est) && isFinite(R.est0), `sąmata skaičiuojama (${Math.round(R.est)} vs ${Math.round(R.est0)} €)`);
  // (c) terasa už sklypo ribos – apkarpoma; dvi terasos viena ant kitos – įspėjimas
  const Z = await pg.evaluate(async () => {
    const A = N.App, G = N.G; A.newFromTemplate('seimos-100'); await new Promise((r) => setTimeout(r, 300));
    const S = N.Terrain.siteOf(A.p), n0 = A.p.rooms.length; A.zoneType = 'terrace';
    A.addRoom(G.rectPts(S.x + S.w - 300, S.y + S.d / 2 - 200, 700, 400), true); await new Promise((r) => setTimeout(r, 400));
    const t = A.p.rooms[A.p.rooms.length - 1], bb = G.bbox(t.pts), toast = (document.getElementById('toast') || {}).textContent || '';
    const added = A.p.rooms.length - n0;
    // dvi terasos viena ant kitos
    A.addRoom(G.rectPts(S.x + 200, S.y + 200, 400, 300), true); await new Promise((r) => setTimeout(r, 200));
    A.addRoom(G.rectPts(S.x + 300, S.y + 250, 400, 300), true); await new Promise((r) => setTimeout(r, 400));
    const toast2 = (document.getElementById('toast') || {}).textContent || '', rooms = A.p.rooms.length;
    return { added, right: bb.x1, plotRight: S.x + S.w, toast, toast2, overlaps: N.Terrain.terraceOverlaps ? N.Terrain.terraceOverlaps(A.p).length : -1, rooms: rooms - n0 };
  });
  ok(Z.added === 1 && Z.right <= Z.plotRight + 1 && !/negali dengti namo/.test(Z.toast), `terasa už sklypo ribos apkarpyta (dešinė riba ${Math.round(Z.right)} ≤ ${Math.round(Z.plotRight)}), be klaidingos žinutės: ${Z.toast.slice(0, 60)}`);
  ok(Z.overlaps >= 1 && /dengia viena kitą/.test(Z.toast2) && Z.rooms === 3, `dvi persidengiančios terasos leidžiamos, bet įspėjama (${Z.overlaps}): ${Z.toast2.slice(0, 70)}`);
  ok(errs.length === 0, 'be klaidų ' + errs.slice(0, 2).join(' | '));
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISI OK');
  await b.close(); srv.close(); process.exit(fails.length ? 1 : 0);
});
