// ĖJIMAS 33: orai po kojomis (e4-ejimas-orai.js; orų būsena – GRAFIKA LAUKAS N.GL.weather, jei nėra – N.Ejimas.weatherTest).
// Tikrinama kieme (dviaukstis-180): sniegas – žingsnių garsas „sniegas“ (girgžda), pėdsakai (≥ 3), po ~25 s išnyksta; viduje – ne sniegas;
// lietus – pliūkštelėjimai ir raibuliai einant lauke, lietaus fonas lauke 0,35, viduje 0,12 (prislopintas, 900 Hz); giedra – nieko.
// Kadras: docs/reports/ejimas33/po-13-sniegas-pedsakai.jpg. Paleidimas: node tests/ejimas-orai.js („EJIMAS-ORAI: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), OUT = path.join(__dirname, '..', 'docs', 'reports', 'ejimas33');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null ? ' – ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 500) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const pg = await b.newPage({ viewport: { width: 560, height: 560 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if ((m.type() === 'error' || /ėjimo/.test(m.text())) && !/GPU stall|GL Driver|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-180'));
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd, null, { timeout: 30000 });
  await pg.evaluate(() => N.App.setCamType('third'));
  await pg.waitForFunction(() => N.App.v3.mode === 'walk' && N.App.v3.walk.placed, null, { timeout: 20000 });
  await pg.keyboard.press('ShiftLeft'); // naudotojo gestas – garso kontekstui
  await pg.waitForTimeout(3000);
  const P0 = await pg.evaluate(() => {
    const p = N.App.p, G = N.G, rs = p.rooms.filter((r) => (r.level || 0) === 0 && !N.isOutdoor(r)); const bb = rs.reduce((a, q) => { const k = G.bbox(q.pts); return { x0: Math.min(a.x0, k.x0), x1: Math.max(a.x1, k.x1), y1: Math.max(a.y1, k.y1) }; }, { x0: 1e9, x1: -1e9, y1: -1e9 });
    const big = rs.sort((a, b) => G.absArea(b.pts) - G.absArea(a.pts))[0];
    return { out: [(bb.x0 + bb.x1) / 2 - 250, bb.y1 + 350], inn: N.App.v3._collide(...G.centroid(big.pts), 0), gl: !!(N.GL && N.GL.weather) };
  });
  console.log('INFO GRAFIKA-L orai (N.GL.weather):', P0.gl ? 'yra' : 'nėra – naudojamas N.Ejimas.weatherTest');
  const setW = (w) => pg.evaluate((w) => { if (N.GL && N.GL.weather && N.GL.weather.set) N.GL.weather.set(w); else N.Ejimas.weatherTest = w; }, w);
  const walk = (at, sec) => pg.evaluate(([at, sec]) => {
    const v = N.App.v3, w = v.walk, dt = 1 / 30, E2 = N.EjimasGarsai; v.walkStart(at[0], at[1], 0); w.yaw = w.body = 0; v._hold = true; N.Ejimas.quality = 'med';
    E2.played.length = 0; w.keys.clear(); w.keys.add('KeyW');
    for (let i = 0; i < Math.round(sec / dt); i++) { v._walkStep(dt); const f = v._figPre(dt); if (f) v.scene.remove(f); }
    w.keys.clear(); for (let i = 0; i < 10; i++) v._walkStep(dt); v._hold = false;
    const A = E2.ambState && E2.ambState.lietus;
    return { snd: E2.played.map((q) => q[0]), fp: N.Ejimas.footprints(v), amb: A ? { g: A.gain, lp: A.lp } : null, rp: v._ejWx ? Array.from(v._ejWx.rp.t).filter((t) => t > -1e8).length : 0 };
  }, [at, sec]);
  // --- sniegas ---
  await setW({ sky: 'giedra', snow: true });
  let r = await walk(P0.out, 2.2);
  chk(r.snd.filter((q) => q === 'step:sniegas').length >= 3, 'sniegas lauke – žingsniai girgžda (garsas „sniegas“)', r.snd.slice(0, 8));
  chk(r.fp >= 3, 'sniegas – pėdsakai lieka', r.fp);
  await pg.evaluate(() => { const v = N.App.v3, w = v.walk, bd = w.body, X = w.x / 100, Z = w.y / 100; v._hold = true;
    v.cam.position.set(X - Math.cos(bd) * 2.6 + 0.8, w.fy + 2.2, Z - Math.sin(bd) * 2.6 + 0.8); v.cam.lookAt(X - Math.cos(bd) * 0.8, w.fy, Z - Math.sin(bd) * 0.8); v.cam.updateMatrixWorld();
    const f = v._figPre(1 / 30); v.renderer.render(v.scene, v.cam); if (f) v.scene.remove(f); });
  await pg.screenshot({ path: path.join(OUT, 'po-13-sniegas-pedsakai.jpg'), type: 'jpeg', quality: 80, clip: { x: 40, y: 120, width: 480, height: 420 } });
  const gone = await pg.evaluate(() => { const v = N.App.v3; v._hold = false; N.Ejimas.wxShift = 30; v._walkStep(1 / 30); const n = N.Ejimas.footprints(v); N.Ejimas.wxShift = 0; return n; });
  chk(gone === 0, 'pėdsakai po ~25 s išnyksta', gone);
  r = await walk(P0.inn, 1.5);
  chk(!r.snd.some((q) => q === 'step:sniegas'), 'viduje – žingsniai ne per sniegą', r.snd.slice(0, 6));
  // --- lietus ---
  await setW({ sky: 'lietus', snow: false });
  r = await walk(P0.out, 2.2);
  chk(r.snd.filter((q) => q === 'splash').length >= 3 && r.rp >= 1, 'lietus lauke – žingsniai per balas (pliūkštelėjimai, raibuliai)', { splash: r.snd.filter((q) => q === 'splash').length, rp: r.rp });
  chk(r.amb && Math.abs(r.amb.g - 0.35) < 0.01 && r.amb.lp > 5000, 'lietaus fonas lauke – garsus', r.amb);
  r = await walk(P0.inn, 1.0);
  chk(r.amb && Math.abs(r.amb.g - 0.12) < 0.01 && r.amb.lp <= 1000 && !r.snd.includes('splash'), 'viduje – lietus tylesnis, prislopintas; be pliūkštelėjimų', { amb: r.amb, snd: r.snd.slice(0, 5) });
  // --- giedra ---
  await setW({ sky: 'giedra', snow: false });
  r = await walk(P0.out, 1.5);
  chk(!r.snd.some((q) => q === 'splash' || q === 'step:sniegas') && (!r.amb || r.amb.g === 0), 'giedra – nei sniego, nei balų, lietaus fono nėra', { snd: r.snd.slice(0, 5), amb: r.amb });
  chk(!errs.length, 'konsolėje klaidų nėra', errs.join(' | '));
  console.log('EJIMAS-ORAI: ' + (failN ? 'KLAIDA' : 'OK') + ' ' + okN + '/' + (okN + failN));
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
