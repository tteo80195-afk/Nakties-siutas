// ĖJIMAS 33: GYVAS NAMAS 2 – automobilis ir garažo vartai (e4-ejimas-auto.js). Šablonas su-garazu-180 (automobilis garaže, dvigubi vartai).
// Tikrinama: prie vairuotojo durelių – „E – sėsti į automobilį“; E – įsėdama (sėdima viduje), garažo vartai atsidaro (~3 s, užuolaida
// aukštyn ir po lubomis į garažą); W – išlipama ten, kur stovėta; prie vartų – „E – uždaryti garažo vartus“, užsidaro (viršūnės grąžintos);
// automobilis ant įvažos – įsėdama, vartai neliečiami. Kadrai: po-16-*.jpg. Paleidimas: node tests/ejimas-auto.js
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
  await pg.waitForTimeout(2500);
  await pg.addScriptTag({ content: `
    window.__sim = function (keys, sec, e) { const v = N.App.v3, w = v.walk, dt = 1 / 30; v._hold = true; N.Ejimas.quality = 'med'; w.keys.clear(); keys.forEach((k) => w.keys.add(k));
      for (let i = 0; i < Math.round(sec / dt); i++) { if (e && i === 3) v.doorToggle(); v._walkStep(dt); v._applyWalkCam(); v._figPre(dt); }
      w.keys.clear(); v._hold = false;
      const s = v.figState(), H = v.userHeight / 100, bn = v._fig.userData.parts.bones;
      return { act: s.act, hint: s.hint, x: Math.round(w.x), y: Math.round(w.y), pel: +(bn[0].position.y * H).toFixed(2), gates: N.Ejimas.gateState(v) };
    };
    window.__car = function () { const it = N.App.p.items.find((q) => q.cat === 'car'), dd = N.itemDims(it), a = (it.rot || 0) * Math.PI / 180;
      const L = (lx, lz) => [it.x + lx * Math.cos(a) - lz * Math.sin(a), it.y + lx * Math.sin(a) + lz * Math.cos(a)]; return { it: { x: it.x, y: it.y, rot: it.rot || 0, w: dd.w, d: dd.d }, door: L(dd.w / 2 + 60, -15), seat: L(dd.w * 0.2, -15) }; };
    window.__verts = function (id) { const g = N.App.v3._ejGates && N.App.v3._ejGates.get(id); if (!g) return null; let mx = 0; for (const q of g.meshes) { const a = q.m.geometry.attributes.position.array; for (let i = 0; i < a.length; i++) mx = Math.max(mx, Math.abs(a[i] - q.pos[i])); } return +mx.toFixed(4); };
    window.__shot = function (x, y, z, tx, ty, tz) { const v = N.App.v3; v._hold = true; v.cam.position.set(x, y, z); v.cam.lookAt(tx, ty, tz); v.cam.updateMatrixWorld(); const f = v._figPre(1 / 30); v.renderer.render(v.scene, v.cam); if (f) v.scene.remove(f); };
  ` });
  const shot = async (n) => { await pg.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 80, clip: { x: 40, y: 120, width: 480, height: 420 } }); await pg.evaluate(() => { N.App.v3._hold = false; }); };
  const car = await pg.evaluate(() => window.__car());
  const gates = await pg.evaluate(() => N.Ejimas._gatesOf(N.App.v3, 0).map((g) => ({ id: g.o.id, c: g.c.map(Math.round), w: g.o.w })));
  chk(gates.length >= 1, 'garažo vartai rasti', gates);
  const gt = gates[0];
  // --- prie vairuotojo durelių ---
  let r = await pg.evaluate((c) => { const v = N.App.v3, w = v.walk; v.walkStart(c.door[0], c.door[1], 0); w.yaw = w.body = Math.atan2(c.seat[1] - c.door[1], c.seat[0] - c.door[0]); v._ejAct = null; return window.__sim([], 0.4); }, car);
  chk(/^E – sėsti į automobilį/.test(r.hint), 'prie vairuotojo durelių: „E – sėsti į automobilį“', r.hint);
  const stood = [r.x, r.y];
  r = await pg.evaluate(() => window.__sim([], 1.2, true));
  chk(r.act && r.act.kind === 'sit' && r.act.phase === 'hold' && Math.hypot(r.x - car.seat[0], r.y - car.seat[1]) < 15 && r.pel > 0.35 && r.pel < 0.65, 'E – įsėdama (sėdima vairuotojo vietoje)', { r, seat: car.seat });
  chk(r.gates.length === 1 && r.gates[0].want === 1 && r.gates[0].k > 0 && r.gates[0].k < 1, 'įsėdus garaže – vartai pradeda atsidaryti', r.gates);
  r = await pg.evaluate(() => window.__sim([], 3.5));
  const lift = await pg.evaluate((id) => window.__verts(id), gt.id);
  chk(r.gates[0].k === 1 && lift > 1.5, 'vartai atidaryti (~3 s; užuolaida pakelta ir po lubomis)', { gates: r.gates, lift });
  chk(/išlipti iš automobilio/.test(r.hint), 'sėdint – „E – išlipti iš automobilio“', r.hint);
  // kadras: iš lauko pro atidarytus vartus
  const sIn = r.gates[0].sIn;
  await pg.evaluate((q) => { const c = q.gt.c, it = q.car.it; const ox = c[0] / 100 + (c[0] - it.x) / 100 * 1.4, oz = c[1] / 100 + (c[1] - it.y) / 100 * 1.4; window.__shot(ox, 1.7, oz, it.x / 100, 1.0, it.y / 100); }, { gt, car });
  await shot('po-16-vartai-atidaryti');
  r = await pg.evaluate(() => window.__sim(['KeyW'], 1.2));
  chk(!r.act && Math.hypot(r.x - stood[0], r.y - stood[1]) < 25, 'W – išlipama ten, kur stovėta', { act: r.act, at: [r.x, r.y], stood });
  // --- vartai E: uždaryti iš vidaus ---
  r = await pg.evaluate((q) => { const v = N.App.v3, w = v.walk, c = q.gt.c, it = q.car.it; const x = c[0] - 150, y = c[1] + Math.sign(it.y - c[1]) * 110; v.walkStart(x, y, 0); w.yaw = w.body = Math.atan2(c[1] - y, c[0] - x); return window.__sim([], 0.4); }, { gt, car });
  chk(/^E – uždaryti garažo vartus/.test(r.hint), 'prie vartų (viduje): „E – uždaryti garažo vartus“', r.hint);
  r = await pg.evaluate(() => window.__sim([], 4.2, true));
  const back = await pg.evaluate((id) => window.__verts(id), gt.id);
  chk(r.gates[0].k === 0 && back < 1e-4, 'vartai uždaryti, viršūnės grąžintos', { gates: r.gates, back });
  r = await pg.evaluate(() => window.__sim([], 2.0, true));
  chk(r.gates[0].k > 0.5, 'E dar kartą – atidaroma', r.gates);
  await pg.evaluate((q) => { const c = q.gt.c, it = q.car.it; window.__shot(it.x / 100 + 1.6, 1.6, it.y / 100 + 0.6, c[0] / 100, 1.2, c[1] / 100); }, { gt, car });
  await shot('po-16-vartai-is-vidaus');
  // --- automobilis ant įvažos: įsėdama, vartai neliečiami ---
  const drv = await pg.evaluate(() => { const p = N.App.p, r = p.rooms.find((q) => q.type === 'driveway'); if (!r) return null; const bb = N.G.bbox(r.pts); const it = { id: 'ej-auto2', cat: 'car', x: Math.round((bb.x0 + bb.x1) / 2), y: Math.round((bb.y0 + bb.y1) / 2), level: 0, rot: 0 }; p.items.push(it); N.App.commit(); return it; });
  if (drv) {
    await pg.waitForFunction(() => N.App.v3 && N.App.v3.wd && !N.App.v3._busy, null, { timeout: 30000 }); await pg.waitForTimeout(800);
    r = await pg.evaluate((it) => { const v = N.App.v3, w = v.walk; v._ejGates = null; v.walkStart(it.x + 92.5 + 60, it.y - 15, 0); w.yaw = w.body = Math.PI; v._ejAct = null; return window.__sim([], 0.4); }, drv);
    chk(/^E – sėsti į automobilį/.test(r.hint), 'automobilis ant įvažos: „E – sėsti į automobilį“', r.hint);
    r = await pg.evaluate(() => window.__sim([], 2.0, true));
    chk(r.act && r.act.phase === 'hold' && !(r.gates || []).some((g) => g.want === 1), 'ant įvažos: įsėdama, vartai neliečiami', r);
  } else chk(false, 'įvaža rasta');
  chk(!errs.length, 'konsolėje klaidų nėra', errs.join(' | '));
  console.log('EJIMAS-AUTO: ' + (failN ? 'KLAIDA' : 'OK') + ' ' + okN + '/' + (okN + failN));
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
