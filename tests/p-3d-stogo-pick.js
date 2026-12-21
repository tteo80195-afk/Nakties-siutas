// X prašymas (isore.md 61): stogo ir fasado zonos pažymėjimas 3D paspaudimu. P pusė – e-view.js _pickAt: tinklelis su
// userData.pick { kind: 'roof', id } arba { kind: 'facadeZone', key, role, level } pažymimas su visais laukais (X žymi c-roof.js).
// Tikrinama: stogo tinkleliui priskyrus pick, paspaudimas į jo vidurį grąžina { kind: 'roof', id: 'main' }; be pick – kaip anksčiau (ne stogas).
// Paleidimas: node tests/p-3d-stogo-pick.js  (paskutinė eilutė „STOGO PICK: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } const ext = path.extname(p); s.writeHead(200, { 'Content-Type': ext === '.js' ? 'text/javascript' : ext === '.html' ? 'text/html' : ext === '.css' ? 'text/css' : 'application/octet-stream' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); });
  await pg.waitForTimeout(2500);
  const r = await pg.evaluate(() => {
    const v = N.App.v3, T = window.THREE;
    if (v.setMode) try { v.setMode('orbit'); } catch (e) {}
    const el = v.renderer.domElement, rc = el.getBoundingClientRect(), ray = new T.Raycaster();
    let roof = null, ev = null;
    // ekrano tinklelis: pirmas matomas pataikymas – stogo (stage 'roof') tinklelis
    for (let gy = 0.15; gy < 0.9 && !ev; gy += 0.05) for (let gx = 0.15; gx < 0.9 && !ev; gx += 0.05) {
      const e = { clientX: rc.left + gx * rc.width, clientY: rc.top + gy * rc.height };
      ray.setFromCamera(v._ndc(e.clientX, e.clientY, rc), v.cam);
      const h = ray.intersectObjects(v.root.children.filter((o) => o.visible), true).find((x) => { let o = x.object; while (o && o !== v.root) { if (!o.visible) return false; o = o.parent; } const m = x.object.material; return !(m && m.transparent && m.opacity < 0.35); });
      if (h && h.object.userData && h.object.userData.stage === 'roof' && (!h.object.userData.pick || h.object.userData.pick.kind === 'roof')) { roof = h.object; ev = e; } // X (2026-12-21) jau žymi stogą – originalus pick išsaugomas ir grąžinamas
    }
    if (!roof) return { err: 'stogas nematomas ekrane' };
    const pick0 = roof.userData.pick;
    const before = v._pickAt(ev); // su X žyme (jei yra)
    roof.userData.pick = { kind: 'roof', id: 'main' };
    const after = v._pickAt(ev);
    roof.userData.pick = { kind: 'facadeZone', key: 'k1', role: 'gable', level: 0 };
    const fz = v._pickAt(ev);
    if (pick0) roof.userData.pick = pick0; else delete roof.userData.pick;
    return { before: before && before.kind, after, fz };
  });
  chk(!r.err, 'Rastas matomas stogo tinklelis', r.err);
  chk(r.after && r.after.kind === 'roof' && r.after.id === 'main', 'Su pick { kind: roof } – pažymimas stogas „main“', JSON.stringify(r));
  chk(r.fz && r.fz.kind === 'facadeZone' && r.fz.key === 'k1' && r.fz.role === 'gable' && r.fz.level === 0, 'Su pick { kind: facadeZone } – perduodami key, role, level', JSON.stringify(r.fz));
  chk(r.before === 'roof', 'X (c-roof.js) jau žymi stogą userData.pick – paspaudus pažymimas stogas', r.before); // iki X darbo: be pick stogas nebuvo pažymimas
  chk(errs.length === 0, '0 klaidų konsolėje', errs.slice(0, 3).join(' | '));
  console.log(failN ? `STOGO PICK: ${failN} KLAIDOS` : `STOGO PICK: OK ${okN}/${okN}`);
  await b.close(); srv.close(); process.exit(failN ? 1 : 0);
})().catch((e) => { console.log('KLAIDA ' + e.message); console.log('STOGO PICK: KLAIDA'); process.exit(2); });
