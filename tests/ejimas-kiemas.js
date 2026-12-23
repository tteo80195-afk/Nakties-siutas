// ĖJIMAS 33: kiemo sąveikos – sūpynės ir hamakas (APLINKA: catalog 'swing', 'hammock'; e4-ejimas-saveikos.js). Daiktai pridedami kieme.
// Tikrinama: prie sūpynių – „E – supuotis ant sūpynių“, E – sėdama ir supamasi (amplitudė ≥ 0,25 rad po ~3 s, sėdynė su virvėmis svyruoja
// kartu, figūra juda ≥ 40 cm), originalas paslėptas, W – nulipama, originalas grąžintas; hamakas – „E – atsigulti į hamaką“, gulima,
// švelniai siūbuoja, W – išlipama. Kadrai: po-14-supynes.jpg, po-14-hamakas.jpg. Paleidimas: node tests/ejimas-kiemas.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), OUT = path.join(__dirname, '..', 'docs', 'reports', 'ejimas33');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null ? ' – ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 500) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 560, height: 560 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if ((m.type() === 'error' || /ėjimo/.test(m.text())) && !/GPU stall|GL Driver|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-180'));
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd, null, { timeout: 30000 });
  const pos = await pg.evaluate(() => {
    const p = N.App.p, G = N.G, rs = p.rooms.filter((r) => (r.level || 0) === 0 && !N.isOutdoor(r)); const bb = rs.reduce((a, q) => { const k = G.bbox(q.pts); return { x0: Math.min(a.x0, k.x0), x1: Math.max(a.x1, k.x1), y1: Math.max(a.y1, k.y1) }; }, { x0: 1e9, x1: -1e9, y1: -1e9 });
    const cx = (bb.x0 + bb.x1) / 2, y = bb.y1 + 420;
    p.items.push({ id: 'ej-supynes', cat: 'swing', x: cx - 250, y, level: 0, rot: 0 }, { id: 'ej-hamakas', cat: 'hammock', x: cx + 250, y, level: 0, rot: 0 });
    N.App.commit();
    return { sw: [cx - 250, y], ham: [cx + 250, y] };
  });
  await pg.waitForTimeout(1500);
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.wd && !N.App.v3._busy, null, { timeout: 30000 });
  await pg.evaluate(() => N.App.setCamType('third'));
  await pg.waitForFunction(() => N.App.v3.mode === 'walk' && N.App.v3.walk.placed, null, { timeout: 20000 });
  await pg.waitForTimeout(3000);
  await pg.addScriptTag({ content: `
    window.__sim = function (keys, sec, e, track) { const v = N.App.v3, w = v.walk, dt = 1 / 30; v._hold = true; N.Ejimas.quality = 'med'; w.keys.clear(); keys.forEach((k) => w.keys.add(k));
      let mx = 0, mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9;
      for (let i = 0; i < Math.round(sec / dt); i++) { if (e && i === 6) v.doorToggle(); v._walkStep(dt); v._applyWalkCam(); const f = v._figPre(dt); if (f) { const p = f.position; mnx = Math.min(mnx, p.x); mxx = Math.max(mxx, p.x); mnz = Math.min(mnz, p.z); mxz = Math.max(mxz, p.z); v.scene.remove(f); }
        const st = N.Ejimas.swingState(v); if (st) mx = Math.max(mx, Math.abs(st.th)); }
      w.keys.clear(); v._hold = false; N.Ejimas.quality = null;
      const s = v.figState(), H = v.userHeight / 100, bn = v._fig.userData.parts.bones;
      return { act: s.act, hint: s.hint, amp: +mx.toFixed(2), travel: Math.round(Math.hypot(mxx - mnx, mxz - mnz) * 100), sw: N.Ejimas.swingState(v), pel: +(bn[0].position.y * H).toFixed(2), head: +(bn[3].position.y * H).toFixed(2) };
    };
    window.__hidden = function (id) { const v = N.App.v3; let h = null; v.root.traverse((o) => { if (o.isInstancedMesh && o.userData.instIds) { const i = o.userData.instIds.indexOf(id); if (i >= 0) { const m = new THREE.Matrix4(); o.getMatrixAt(i, m); h = new THREE.Vector3().setFromMatrixScale(m).length() < 1e-6; } } }); if (h == null) { const g = v.ctx.pick.get(id); h = g ? !g.visible : null; } return h; };
    window.__shot = function (side, back, up) { const v = N.App.v3, w = v.walk, bd = w.body, fx = Math.cos(bd), fz = Math.sin(bd), X = w.x / 100, Z = w.y / 100; v._hold = true;
      v.cam.position.set(X - fz * side + fx * back, w.fy + up, Z + fx * side + fz * back); v.cam.lookAt(X, w.fy + 0.8, Z); v.cam.updateMatrixWorld(); const f = v._figPre(1 / 30); v.renderer.render(v.scene, v.cam); if (f) v.scene.remove(f); };
  ` });
  const shot = async (n, c) => { await pg.evaluate((c) => window.__shot(c[0], c[1], c[2]), c); await pg.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 80, clip: { x: 40, y: 120, width: 480, height: 420 } }); await pg.evaluate(() => { N.App.v3._hold = false; }); };
  // --- sūpynės ---
  let r = await pg.evaluate((q) => { const v = N.App.v3, w = v.walk; v.walkStart(q[0] - 75, q[1] + 120, 0); w.yaw = w.body = -Math.PI / 2; v._ejAct = null; return window.__sim([], 0.4); }, pos.sw);
  chk(/^E – supuotis ant sūpynių/.test(r.hint), 'sūpynės: užuomina „E – supuotis ant sūpynių“', r.hint);
  r = await pg.evaluate(() => window.__sim([], 3.5, true));
  const hid = await pg.evaluate(() => window.__hidden('ej-supynes'));
  chk(r.act && r.act.kind === 'sit' && r.act.phase === 'hold' && r.amp >= 0.25 && r.travel >= 40, 'sūpynės: E – sėdama ir supamasi (amplitudė, figūra juda)', r);
  chk(r.sw && Math.abs(r.sw.piv - r.sw.th) < 0.01 && hid === true, 'sūpynės: sėdynė su virvėmis svyruoja kartu, originalas paslėptas', { sw: r.sw, hid });
  await shot('po-14-supynes', [2.6, 0.4, 1.4]);
  r = await pg.evaluate(() => window.__sim(['KeyW'], 1.5));
  const back = await pg.evaluate(() => window.__hidden('ej-supynes'));
  chk(!r.act && !r.sw && back === false, 'sūpynės: W – nulipama, originalas grąžintas', { act: r.act, back });
  // --- hamakas ---
  r = await pg.evaluate((q) => { const v = N.App.v3, w = v.walk; v.walkStart(q[0] + 110, q[1], 0); w.yaw = w.body = Math.PI; v._ejAct = null; return window.__sim([], 0.4); }, pos.ham);
  chk(/^E – atsigulti į hamaką/.test(r.hint), 'hamakas: užuomina „E – atsigulti į hamaką“', r.hint);
  r = await pg.evaluate(() => window.__sim([], 3.0, true));
  chk(r.act && r.act.phase === 'hold' && r.pel > 0.8 && r.pel < 1.15 && r.head > r.pel, 'hamakas: E – gulima ant audinio (dubuo ~0,95 m, galva aukščiau)', r);
  const sway = await pg.evaluate(() => Math.abs(N.App.v3._ejAct && N.App.v3._ejAct.th || 0) > 0.005 || Math.abs(N.App.v3._fig.userData.parts.body.rotation.x) > 0.005);
  chk(sway, 'hamakas: švelniai siūbuoja', sway);
  await shot('po-14-hamakas', [2.4, 0.2, 1.6]);
  r = await pg.evaluate(() => window.__sim(['KeyW'], 1.5));
  chk(!r.act, 'hamakas: W – išlipama', r.act);
  chk(!errs.length, 'konsolėje klaidų nėra', errs.join(' | '));
  console.log('EJIMAS-KIEMAS: ' + (failN ? 'KLAIDA' : 'OK') + ' ' + okN + '/' + (okN + failN));
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
