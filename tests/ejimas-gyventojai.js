// ĖJIMAS 33: GYVAS NAMAS 2 – gyventojai ir augintinis (e4-ejimas-gyventojai.js). Pasirenkama (numatyta išjungta), žemoje kokybėje – išjungta.
// Tikrinama: numatytai nieko nėra; įjungus – gyventojai eina virtuvė → sofa → miegamasis P maršrutų ieškikliu (pasiekiamumo patikra
// visiems tikslams ir tikras ėjimas, ir per laiptus į 2 aukštą), nė karto ne sienoje; nepasiekiamas tikslas → klaida; augintinis
// klaidžioja kieme (ne name, ne baseine); žemoje kokybėje – išjungta; piešimo kvietimai – po 1. Kadrai: po-15-*.jpg.
// Paleidimas: node tests/ejimas-gyventojai.js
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
  pg.on('console', (m) => { if ((m.type() === 'error' || /ėjimo/.test(m.text())) && !/GPU stall|GL Driver|404|Failed to load resource|ėjimo gyventojai: Gyventojas negali/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  const open = async (tpl) => {
    await pg.evaluate((t) => N.App.newFromTemplate(t), tpl);
    await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd && !N.App.v3._busy, null, { timeout: 30000 });
    await pg.evaluate(() => N.App.setCamType('third'));
    await pg.waitForFunction(() => N.App.v3.mode === 'walk' && N.App.v3.walk.placed, null, { timeout: 20000 });
    await pg.waitForTimeout(1500);
  };
  await pg.addScriptTag({ content: `
    // fiksuotas žingsnis: sec sekundžių; grąžina, kiek kartų gyventojas buvo sienoje / ne grindyse ir maks. figūros persidengimą
    window.__run = function (sec, q) { const v = N.App.v3, w = v.walk, dt = 1 / 30; v._hold = true; N.Ejimas.quality = q || 'med'; w.keys.clear();
      let bad = 0, badAt = null, minD = 1e9, petIn = 0;
      for (let i = 0; i < Math.round(sec / dt); i++) { v._walkStep(dt);
        const L = v._ejLife; if (!L) continue;
        for (const n of L.npcs) { if (n.st !== 'go') continue; const c = v._collide(n.x, n.y, n.level); const st = v._onStairs(n.x, n.y, n.level);
          if (!st && Math.hypot(c[0] - n.x, c[1] - n.y) > 12) { bad++; badAt = badAt || [n.id, Math.round(n.x), Math.round(n.y), n.level]; }
          if (w.level === n.level) minD = Math.min(minD, Math.hypot(w.x - n.x, w.y - n.y)); }
        if (L.pet && (v._insideAt(L.pet.x, L.pet.y, 0))) petIn++;
      }
      v._hold = false; N.Ejimas.quality = 'med';
      return { bad, badAt, minD: Math.round(minD), petIn, s: N.Ejimas.lifeState(v) };
    };
    window.__calls = function () { const v = N.App.v3, L = v._ejLife; if (!L) return null; let n = 0; L.grp.traverse((o) => { if (o.isMesh) n++; }); return { meshes: n, npcs: L.npcs.length, pet: !!L.pet }; };
    window.__shot = function (x, y, lv, look, up, dist) { const v = N.App.v3; v._hold = true; const z = N.levelZ(v.p, lv) / 100, a = look;
      v.cam.position.set(x / 100 - Math.cos(a) * dist, z + up, y / 100 - Math.sin(a) * dist); v.cam.lookAt(x / 100, z + Math.min(0.8, up * 0.7), y / 100); v.cam.updateMatrixWorld();
      N.Ejimas.lifeAttach(v, true); const f = v._figPre(1 / 30); v.renderer.render(v.scene, v.cam); if (f) v.scene.remove(f); N.Ejimas.lifeAttach(v, false); };
  ` });
  const shot = async (n) => { await pg.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 80, clip: { x: 40, y: 120, width: 480, height: 420 } }); await pg.evaluate(() => { N.App.v3._hold = false; }); };

  // --- vieno aukšto namas su garažu ---
  await open('su-garazu-180');
  let r = await pg.evaluate(() => window.__run(1));
  chk(!r.s.on && !r.s.npcs.length && !r.s.pet, 'numatytai išjungta – gyventojų ir augintinio nėra', r.s);
  const btn = await pg.evaluate(() => { const b = document.querySelector('.ej-gyventojai'); return b ? b.textContent : null; });
  chk(/Gyventojai: išj/.test(btn || ''), 'mygtukas „Gyventojai: išj.“ ėjimo režime', btn);
  await pg.evaluate(() => { N.Ejimas.petKind = 'dog'; N.Ejimas.lifeOn(true); });
  const chk1 = await pg.evaluate(() => N.Ejimas.lifeCheck(N.App.v3));
  chk(chk1.targets.kitchen && chk1.targets.sofa && chk1.targets.bedA && chk1.targets.bedK, 'tikslai rasti: virtuvė, sofa, miegamasis, vaikų kambarys', chk1.targets);
  chk(chk1.routes.length >= 6 && chk1.routes.every((q) => q.ok), 'pasiekiamumas: visi maršrutai tarp tikslų (P ieškiklis)', chk1.routes.filter((q) => !q.ok));
  r = await pg.evaluate(() => window.__run(0.5));
  const calls = await pg.evaluate(() => window.__calls());
  chk(calls && calls.npcs === 2 && calls.pet && calls.meshes === 3, 'įjungus: 2 gyventojai ir augintinis, po 1 piešimo kvietimą', calls || r.s);
  r = await pg.evaluate(() => window.__run(110));
  const ad = r.s.npcs.find((n) => n.id === 'suauges'), kid = r.s.npcs.find((n) => n.id === 'vaikas');
  chk(ad && ['sofa', 'miegamasis'].every((t) => ad.visits.includes(t)) && kid && kid.visits.length >= 2, 'gyventojai nueina: virtuvė → sofa → miegamasis (ir vaikas)', r.s.npcs.map((n) => [n.id, n.visits]));
  chk(r.bad === 0, 'eidami nė karto ne sienoje / baldo viduje', { bad: r.bad, at: r.badAt });
  chk(!r.s.errors.length, 'klaidų (nepasiekiama) nėra', r.s.errors);
  chk(r.s.pet && r.s.pet.moved > 300 && r.petIn === 0 && !r.s.pet.pool, 'augintinis klaidžioja kieme (> 3 m, ne name, ne baseine)', { pet: r.s.pet, petIn: r.petIn });
  // kadrai: gyventojas ant sofos; augintinis kieme
  const until = async (fn, max) => { for (let i = 0; i < max; i++) { const s = await pg.evaluate(() => window.__run(0.5).s); if (fn(s)) return s; } return null; };
  let s1 = await until((s) => s.npcs.some((n) => n.act === 'sit' && n.st === 'hold'), 120);
  chk(!!s1, 'gyventojas sėdi ant sofos (sėdėjimo poza)', s1 && s1.npcs);
  if (s1) { const n = s1.npcs.find((q) => q.act === 'sit' && q.st === 'hold'), bd = await pg.evaluate((id) => N.App.v3._ejLife.npcs.find((q) => q.id === id).body, n.id);
    await pg.evaluate((a) => window.__shot(a[0], a[1], a[2], a[3], 1.4, 2.4), [n.x, n.y, n.level, bd + Math.PI]); await shot('po-15-gyventojai-sofa'); }
  s1 = await pg.evaluate(() => N.Ejimas.lifeState(N.App.v3));
  if (s1.pet) { const a = await pg.evaluate(() => N.App.v3._ejLife.pet.yaw); await pg.evaluate((q) => window.__shot(q[0], q[1], 0, q[2], 0.35, 1.5), [s1.pet.x, s1.pet.y, a + Math.PI * 0.6]); await shot('po-15-augintinis-' + s1.pet.kind); }
  // katė – kitas augintinis
  await pg.evaluate(() => { N.Ejimas.petKind = 'cat'; N.App.v3._ejLife = null; });
  r = await pg.evaluate(() => window.__run(20));
  chk(r.s.pet && r.s.pet.kind === 'cat' && r.s.pet.moved > 100 && r.petIn === 0, 'katė: klaidžioja kieme', r.s.pet);
  if (r.s.pet) { const a = await pg.evaluate(() => N.App.v3._ejLife.pet.yaw); await pg.evaluate((q) => window.__shot(q[0], q[1], 0, q[2], 0.3, 1.1), [r.s.pet.x, r.s.pet.y, a + Math.PI * 0.6]); await shot('po-15-augintinis-cat'); }
  await pg.evaluate(() => { N.Ejimas.petKind = null; });
  // nepasiekiamas tikslas: išėmus vidaus duris – klaida (pasiekiamumo testas)
  await pg.evaluate(() => { const p = N.App.p; p.openings = p.openings.filter((o) => !(o.kind === 'door' && !(N.Arch && N.Arch.isGarageDoor(o)) && !((N.DOOR_TYPES[o.type] || {}).ext))); N.App.commit(); });
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.wd && !N.App.v3._busy, null, { timeout: 30000 });
  await pg.waitForTimeout(800);
  const chk2 = await pg.evaluate(() => N.Ejimas.lifeCheck(N.App.v3));
  r = await pg.evaluate(() => { N.Ejimas.lifeErrors.length = 0; return window.__run(40); });
  const toastTxt = await pg.evaluate(() => { const t = document.querySelector('.ej-gyventojai-klaida'); return t && t.style.display !== 'none' ? t.textContent : null; });
  chk(chk2.routes.some((q) => !q.ok) && r.s.errors.length > 0 && /negali nueiti/.test(toastTxt || ''), 'be vidaus durų: nepasiekiama → klaida (lifeErrors + pranešimas)', { bad: chk2.routes.filter((q) => !q.ok).slice(0, 3), errors: r.s.errors.slice(0, 3), toastTxt });

  // --- dviejų aukštų namas: į miegamąjį – laiptais ---
  await open('dviaukstis-180');
  await pg.evaluate(() => { N.Ejimas.lifeErrors.length = 0; });
  const chk3 = await pg.evaluate(() => N.Ejimas.lifeCheck(N.App.v3));
  chk(chk3.targets.bedA && chk3.targets.bedA.level === 1 && chk3.routes.every((q) => q.ok), 'dviaukštis: miegamasis 2 aukšte, maršrutai per laiptus pasiekiami', chk3);
  let lv1 = null, maxFy = 0;
  for (let i = 0; i < 80 && !lv1; i++) { const q = await pg.evaluate(() => window.__run(1.5)); for (const n of q.s.npcs) { if (n.level === 1 && n.st === 'hold' && n.act === 'lie') lv1 = n; } if (q.bad) { chk(false, 'dviaukštis: ne sienoje', q.badAt); break; } }
  chk(!!lv1 && lv1.fy > 2.5, 'dviaukštis: gyventojas užlipa laiptais ir atsigula 2 aukšte', lv1);
  const st2 = await pg.evaluate(() => N.Ejimas.lifeState(N.App.v3));
  chk(!st2.errors.length, 'dviaukštis: klaidų nėra', st2.errors);
  if (lv1) { const bd = await pg.evaluate((id) => N.App.v3._ejLife.npcs.find((q) => q.id === id).body, lv1.id); await pg.evaluate((a) => window.__shot(a[0], a[1], a[2], a[3], 1.7, 2.3), [lv1.x, lv1.y, 1, bd + Math.PI * 0.6]); await shot('po-15-gyventojai-lova'); }
  // --- žema kokybė ---
  r = await pg.evaluate(() => window.__run(0.5, 'low'));
  chk(!r.s.npcs.length && !r.s.pet, 'žemoje kokybėje – išjungta', r.s);
  chk(!errs.length, 'konsolėje klaidų nėra', errs.join(' | '));
  console.log('EJIMAS-GYVENTOJAI: ' + (failN ? 'KLAIDA' : 'OK') + ' ' + okN + '/' + (okN + failN));
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
