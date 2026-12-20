// APDAILA (A): 3D – grindjuostės / karnizai, palangės, slaptų durų dekoras ir lubų šablonai (parts3d/apdaila-3d.js) atsiranda scenoje tinkamose vietose.
// Paleidimas: node tests/apdaila-3d.js  (paskutinė eilutė „APDAILA 3D: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } const x = path.extname(p); s.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }[x] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 900, height: 600 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); });
  await pg.reload(); await pg.waitForTimeout(1200);
  await pg.evaluate(() => N.App.newFromTemplate('seimos-100'));
  await pg.waitForTimeout(1200);
  const info = await pg.evaluate(() => {
    const p = N.App.p, r = p.rooms.find((x) => x.type === 'living') || p.rooms[0], D = N.APDAILA;
    r.skirting = D.trims.find((x) => x.kind === 'skirting').id; r.cornice = D.trims.find((x) => x.kind === 'cornice').id;
    r.ceil = 'lt-kasetinis';
    const w = p.openings.find((o) => o.kind === 'window'); w.sillMat = { in: D.sills.find((s) => s.kind === 'in').id, out: D.sills.find((s) => s.kind === 'out').id };
    const d = p.openings.find((o) => o.kind === 'door' && !N.DOOR_TYPES[o.type].ext); d.type = 'secret-bookcase';
    const bath = p.rooms.find((x) => x.type === 'bath'), tl = Object.values(N.MAT).find((m) => m.group === 'tile');
    N.Apdaila.zones.apply(p, bath.id, 'surround', { mat: tl.id, border: { col: '#c9a227' } });
    const dv = document.createElement('div'); dv.style.cssText = 'position:fixed;left:0;top:0;width:900px;height:600px;z-index:99999'; document.body.appendChild(dv);
    const V = (window.V = new N.View3D(dv, { onPick() {}, onWalk() {}, onExitWalk() {} }));
    V.setProject(p); V.rebuild(); V.setFocusLevel(0);
    return { room: r.id, win: w.id, door: d.id, bb: N.G.bbox(r.pts) };
  });
  let parts = {};
  for (let i = 0; i < 40; i++) {
    await pg.waitForTimeout(1000);
    parts = await pg.evaluate(() => { const c = {}; V.root.traverse((m) => { const k = m.userData && m.userData.part; if (['trim', 'sill', 'secretleaf', 'tilezone'].includes(k) && m.children.length) c[k] = (c[k] || 0) + 1; if (k === 'ceil' && m.isGroup && m.children.length) c.tpl = (c.tpl || 0) + 1; }); return c; });
    if (parts.trim && parts.sill && parts.secretleaf && parts.tpl && parts.tilezone) break;
  }
  chk(parts.trim >= 1, 'grindjuostės / karnizai sugeneruoti', JSON.stringify(parts));
  chk(parts.sill >= 1, 'palangė (vidaus + išorės) sugeneruota', '');
  chk(parts.secretleaf >= 1, 'sukama slapta knygų lentyna (sukimosi ašis)', '');
  chk(parts.tpl >= 1, 'lubų šablonas (kasetinės) sugeneruotas', '');
  const geo = await pg.evaluate((i) => { const o = {}; V.root.traverse((m) => { const k = m.userData && m.userData.part; if (['trim', 'sill'].includes(k) && m.children.length) { const bx = new THREE.Box3().setFromObject(m); o[k] = [bx.min.y, bx.max.y]; } }); return o; }, info);
  chk(geo.trim && geo.trim[0] > 0 && geo.trim[1] < 3.2, 'grindjuostė ir karnizas – kambario aukščio ribose', JSON.stringify(geo.trim));
  chk(parts.tilezone >= 1, 'sienų plytelių zonos su listeliu sugeneruotos', '');
  // šablonų lentelė
  const tp = await pg.evaluate(() => ({ n: N.APDAILA.ceilTemplates.length, priced: N.APDAILA.ceilTemplates.every((t) => N.MAT[t.id] && N.MAT[t.id].mult > 0 && N.MAT[t.id].src.eur > 0), kinds: new Set(N.APDAILA.ceilTemplates.map((t) => t.tpl.kind)).size }));
  chk(tp.n === 16 && tp.priced && tp.kinds === 16, '16 lubų šablonų su kainomis', JSON.stringify(tp));
  chk(errs.length === 0, 'be klaidų konsolėje', errs.slice(0, 3).join(' | '));
  console.log('APDAILA 3D: ' + (failN ? 'KLAIDA ' : 'OK ') + okN + '/' + (okN + failN));
  await b.close(); srv.close(); process.exit(failN ? 1 : 0);
})();
