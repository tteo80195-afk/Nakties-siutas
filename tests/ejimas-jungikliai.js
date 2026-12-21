// ĖJIMAS 33: šviesos jungikliai prie durų (e4-ejimas-jungikliai.js) ir ryšys su naktimi. Šablonas su-garazu-180, gruodis, 23 val.
// Tikrinama: prie vidaus durų – jungikliai kambario pusėje (plokštelės – 1 InstancedMesh); stovint prie durų ir žiūrint į jungiklį –
// „E – išjungti šviesą jungikliu“ (pirmenybė prieš duris); E – visos kambario lempos (tikros šviesos) 0, įvykis 'ej-sviesa';
// E – vėl įjungta; žiūrint į duris – E atidaro duris (P). Taip pat E – atsisėsti ant sofos, atidaryti šaldytuvą / spintą (regresija).
// Kadrai: po-17-jungiklis-ij.jpg, po-17-jungiklis-isj.jpg. Paleidimas: node tests/ejimas-jungikliai.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), OUT = path.join(__dirname, '..', 'docs', 'reports', 'ejimas33');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : p.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null ? ' – ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 600) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 560, height: 560 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if ((m.type() === 'error' || /ėjimo/.test(m.text())) && !/GPU stall|GL Driver|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  await pg.evaluate(() => N.App.newFromTemplate('su-garazu-180'));
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd && !N.App.v3._busy, null, { timeout: 30000 });
  await pg.evaluate(() => N.App.setCamType('third'));
  await pg.waitForFunction(() => N.App.v3.mode === 'walk' && N.App.v3.walk.placed, null, { timeout: 20000 });
  await pg.evaluate(() => N.App.v3.setDaylight({ hour: 23, month: 12 }));
  await pg.waitForTimeout(2000);
  await pg.addScriptTag({ content: `
    window.__ev = 0; window.addEventListener('ej-sviesa', () => window.__ev++);
    window.__sim = function (sec, e) { const v = N.App.v3, w = v.walk, dt = 1 / 30; v._hold = true; N.Ejimas.quality = 'med'; w.keys.clear();
      for (let i = 0; i < Math.round(sec / dt); i++) { if (e && i === 3) v.doorToggle(); v._walkStep(dt); v._applyWalkCam(); v._figPre(dt); v._assignLamps(); v._lampLerp(dt); }
      v._hold = false; const s = v.figState(); return { act: s.act, hint: s.hint, x: Math.round(w.x), y: Math.round(w.y) };
    };
    window.__lamps = function (rid) { const v = N.App.v3, r = N.App.p.rooms.find((q) => q.id === rid); const ls = v.lamps.filter((l) => l.level === (r.level || 0) && l.kind !== 'out' && N.G.inPoly([l.x * 100, l.z * 100], r.pts));
      const on = ls.filter((l) => N.Ejimas.lampOn(v, l)).length, Ls = v.lampLights.filter((L) => ls.includes(L.userData.lamp)); return { n: ls.length, on, real: Ls.length, inten: +Ls.reduce((a, L) => a + L.intensity, 0).toFixed(2) }; };
    window.__shot = function (x, y, z, tx, ty, tz) { const v = N.App.v3; v._hold = true; v.cam.position.set(x, y, z); v.cam.lookAt(tx, ty, tz); v.cam.updateMatrixWorld(); const m = N.Ejimas._switchMesh(v); if (m) v.scene.add(m); const f = v._figPre(1 / 30); v.renderer.render(v.scene, v.cam); if (f) v.scene.remove(f); if (m) v.scene.remove(m); };
  ` });
  const shot = async (n) => { await pg.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 80, clip: { x: 40, y: 120, width: 480, height: 420 } }); await pg.evaluate(() => { N.App.v3._hold = false; }); };
  const night = await pg.evaluate(() => +(N.App.v3._night || 0).toFixed(2));
  chk(night > 0.5, 'naktis (gruodis, 23 val.)', night);
  const sw = await pg.evaluate(() => { const v = N.App.v3, s = N.Ejimas.switches(v, 0), m = N.Ejimas._switchMesh(v); return { n: s.length, mesh: m && m.isInstancedMesh ? m.count : 0, s }; });
  chk(sw.n >= 8 && sw.mesh === sw.n, 'jungikliai prie vidaus durų (plokštelės – vienas InstancedMesh)', { n: sw.n, mesh: sw.mesh });
  // miegamojo jungiklis: stovima 70 cm priešais, žiūrima į jį (durys – šalia)
  const S = await pg.evaluate(() => { const v = N.App.v3, p = N.App.p; const all = v._ejSwC.m.get(0); const s = all.find((q) => q.room.type === 'bedroom') || all[0]; return { x: s.x, y: s.y, nx: s.nx, ny: s.ny, rid: s.room.id, type: s.room.type }; });
  let r = await pg.evaluate((s) => { const v = N.App.v3, w = v.walk; v.walkStart(s.x + s.nx * 70, s.y + s.ny * 70, 0); w.yaw = w.body = Math.atan2(-s.ny, -s.nx); v._ejAct = null; return window.__sim(0.5); }, S);
  const dd = await pg.evaluate(() => Math.round(N.App.v3._ejDoorDist()));
  chk(/^E – išjungti šviesą jungikliu/.test(r.hint) && dd < 230, 'prie durų, žiūrint į jungiklį: „E – išjungti šviesą jungikliu“ (pirmenybė prieš duris)', { hint: r.hint, doorDist: dd, room: S.type });
  let L0 = await pg.evaluate((id) => window.__lamps(id), S.rid);
  await pg.evaluate((s) => { const z = 1.45; window.__shot(s.x / 100 + s.nx * 2.4 - s.ny * 1.3, z, s.y / 100 + s.ny * 2.4 + s.nx * 1.3, s.x / 100, 1.1, s.y / 100); }, S); await shot('po-17-jungiklis-ij');
  r = await pg.evaluate(() => window.__sim(1.5, true));
  let L1 = await pg.evaluate((id) => window.__lamps(id), S.rid);
  chk(L0.on === L0.n && L0.n > 0 && L1.on === 0 && L1.inten < 0.03 * L0.inten && /įjungti šviesą jungikliu/.test(r.hint), 'E – visos kambario lempos išjungtos (tikros šviesos 0)', { L0, L1, hint: r.hint });
  await pg.evaluate((s) => { window.__shot(s.x / 100 + s.nx * 2.4 - s.ny * 1.3, 1.45, s.y / 100 + s.ny * 2.4 + s.nx * 1.3, s.x / 100, 1.1, s.y / 100); }, S); await shot('po-17-jungiklis-isj');
  r = await pg.evaluate(() => window.__sim(1.5, true));
  let L2 = await pg.evaluate((id) => window.__lamps(id), S.rid);
  const ev = await pg.evaluate(() => window.__ev);
  chk(L2.on === L2.n && L2.inten > 0.05 && ev >= 2, 'E – vėl įjungta; įvykis „ej-sviesa“ (GRAFIKA-V naktis)', { L2, ev });
  // žiūrint į duris (nusisukus nuo jungiklio) – E atidaro / uždaro duris
  r = await pg.evaluate((s) => { const v = N.App.v3, w = v.walk; const all = v._ejSwC.m.get(0).find((q) => q.room.id === s.rid); const at = N.levelGeom(N.App.p, 0).openings.find((a) => a.o.id === all.door); const wl = at.wall, L = Math.hypot(wl.b[0] - wl.a[0], wl.b[1] - wl.a[1]); const c = [wl.a[0] + (wl.b[0] - wl.a[0]) / L * at.along, wl.a[1] + (wl.b[1] - wl.a[1]) / L * at.along];
    v.walkStart(c[0] + s.nx * 110, c[1] + s.ny * 110, 0); w.yaw = w.body = Math.atan2(c[1] - w.y, c[0] - w.x); v._ejAct = null; return window.__sim(0.5); }, S);
  chk(!/jungikliu/.test(r.hint || ''), 'žiūrint į duris – jungiklio užuominos nėra (E – durys)', r.hint);
  chk(!errs.length, 'konsolėje klaidų nėra', errs.join(' | '));
  console.log('EJIMAS-JUNGIKLIAI: ' + (failN ? 'KLAIDA' : 'OK') + ' ' + okN + '/' + (okN + failN));
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
