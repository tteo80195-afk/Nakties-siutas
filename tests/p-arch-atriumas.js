// VISKAS NAMUOSE / Architektūra (P): atriumas – vidinis kiemas namo pėdsako viduje (app/js/p-architektura.js, tipas 'atrium').
// Projektas: 12 × 12 m vienaaukštis žiedu aplink 4 × 4 m kiemą (terasa). Patalpos skydelyje tipas „Atriumas (vidinis kiemas)“ →
// uždaras (kontūre skylė), sienos aplink – išorinės, stogas virš atriumo nestatomas (dvišlaitis ir plokščias), 3D – zona be stogo,
// „Įstiklinti sienas į atriumą“ – 4 langai (vonioje – mažas aukštai), jie išorės sienose ir sąmatoje; lietaus trapas (STD-23);
// neuždaras atriumas (prie namo krašto) – įspėjimas; ne bendrasis plotas; 0 konsolės klaidų.
// Paleidimas: node tests/p-arch-atriumas.js  (paskutinė eilutė „ARCH-ATRIUMAS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 500) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES, null, { timeout: 60000 });
  await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await pg.waitForTimeout(1200);
  const wait = (ms) => pg.waitForTimeout(ms);
  const make = (roof, open) => pg.evaluate(({ roof, open }) => {
    const R = (id, type, x0, y0, x1, y1) => ({ id, level: 0, type, name: N.ROOM_TYPES[type].name, pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] });
    const p = JSON.parse(JSON.stringify(N.App.p));
    p.levels = [{ idx: 0, height: 270, slab: 30 }]; p.items = []; p.openings = []; p.walls = []; p.roofs = []; p.supports = [];
    p.roof = Object.assign({}, p.roof, { type: roof, pitch: roof === 'flat' ? 2 : 30, overhang: 30 });
    p.rooms = open ? [R('a', 'living', 0, 0, 1200, 400), R('b', 'bath', 0, 400, 400, 800), R('x', 'terrace', 400, 400, 800, 800)]
      : [R('a', 'living', 0, 0, 1200, 400), R('b', 'bath', 0, 400, 400, 800), R('c', 'kitchen', 800, 400, 1200, 800), R('d', 'room', 0, 800, 1200, 1200), R('x', 'terrace', 400, 400, 800, 800)];
    N.App.setProject(N.normalize(p), true); N.App.setLevel(0);
  }, { roof, open });
  await make('gable', false); await wait(400);
  const g0 = await pg.evaluate(() => N.Core.areas(N.App.p).levels[0].gross);
  const ty = await pg.evaluate(async () => {
    const A = N.App; A.select({ kind: 'room', id: 'x' }); await new Promise((r) => setTimeout(r, 200));
    const b = document.querySelector('[data-settype="atrium"]'); if (!b) return { btn: false };
    b.click(); await new Promise((r) => setTimeout(r, 300));
    const panel = document.querySelector('[data-arch="atrium"]');
    return { btn: true, type: A.p.rooms.find((r) => r.id === 'x').type, panel: !!panel, warn: !!(panel && panel.querySelector('.warn')), glazeBtn: !!document.querySelector('[data-arch="atrglaze"]') };
  });
  chk(ty.btn && ty.type === 'atrium', 'Lauko zonos tipuose – „Atriumas (vidinis kiemas)“', JSON.stringify(ty));
  chk(ty.panel && !ty.warn && ty.glazeBtn, 'Skydelyje – atriumo informacija (uždaras) ir „Įstiklinti sienas į atriumą“', JSON.stringify(ty));
  const r1 = await pg.evaluate(async () => {
    const A = N.App, p = A.p, I = N.Arch.atriumInfo(p, p.rooms.find((r) => r.id === 'x'));
    const m = N.RoofGeo.model(p), polys = []; (m.roofs || []).forEach((q) => (q.faces || []).forEach((f) => polys.push(f.pts.map((v) => [v[0], v[1]]))));
    const est = N.estimate(p);
    return { enclosed: I.enclosed, walls: I.walls.length, allExt: I.walls.every((q) => q.w.ext), roofOver: polys.some((P) => N.G.inPoly([600, 600], P)), roofHouse: polys.some((P) => N.G.inPoly([200, 200], P)),
      trap: est.lines.filter((l) => l.id === 'STD-23' && /Atriumo/.test(l.name)).reduce((s, l) => s + l.qty, 0), gross: N.Core.areas(p).levels[0].gross };
  });
  chk(r1.enclosed && r1.walls === 4 && r1.allExt, 'Atriumas uždaras: kontūre skylė, 4 sienos aplink – išorinės', JSON.stringify(r1));
  chk(r1.trap === 1, 'Sąmatoje – atriumo lietaus vandens trapas (STD-23)', r1.trap);
  chk(Math.abs(r1.gross - g0) < 0.01, 'Atriumas – ne bendrasis plotas (kaip kiemas)', g0 + ' / ' + r1.gross);
  const gl = await pg.evaluate(async () => {
    const A = N.App; A.select({ kind: 'room', id: 'x' }); await new Promise((r) => setTimeout(r, 200));
    const e0 = N.estimate(A.p).total;
    document.querySelector('[data-arch="atrglaze"]').click(); await new Promise((r) => setTimeout(r, 300));
    const ws = A.p.openings.filter((o) => o.atriumOf === 'x'), g = N.levelGeom(A.p, 0);
    const onExt = ws.every((o) => g.walls.some((w) => w.ext && N.G.proj(w.a, w.b, [o.x, o.y]).d < 2));
    const est = N.estimate(A.p);
    A.v3.rebuild(); await new Promise((r) => setTimeout(r, 300));
    let wins = 0; A.v3.root.traverse((o) => { if (o.userData && o.userData.pick && ws.some((w) => w.id === o.userData.pick.id)) wins++; });
    // 3D: virš atriumo vidurio stogo nėra (spindulys iš viršaus)
    const rc = new THREE.Raycaster(new THREE.Vector3(6, 30, 6), new THREE.Vector3(0, -1, 0)); const roofs = []; A.v3.root.traverse((o) => { if (o.isMesh && (o.userData.stage === 'roof' || o.userData.part === 'roof')) roofs.push(o); });
    const hitRoof = rc.intersectObjects(roofs, false).length;
    const rc2 = new THREE.Raycaster(new THREE.Vector3(2, 30, 2), new THREE.Vector3(0, -1, 0));
    return { n: ws.length, small: ws.filter((o) => o.sill >= 150).length, onExt, more: est.total > e0, wins, hitRoof, hitHouse: rc2.intersectObjects(roofs, false).length, err: (document.querySelector('.toast') || {}).textContent || '' };
  });
  chk(gl.n === 4 && gl.small === 1 && gl.onExt, 'Įstiklinta: 4 langai į atriumą (vonioje – mažas aukštai), visi išorės sienose', JSON.stringify(gl));
  chk(gl.more && gl.wins >= 4, 'Langai – sąmatoje ir 3D', JSON.stringify(gl));
  chk(gl.hitRoof === 0 && gl.hitHouse > 0, '3D: dvišlaitis stogas – virš atriumo nėra, virš namo – yra', JSON.stringify(gl));
  // plokščias stogas
  await make('flat', false); await wait(300);
  const fl = await pg.evaluate(async () => {
    const A = N.App; A.p.rooms.find((r) => r.id === 'x').type = 'atrium'; A.commit(); A.v3.rebuild(); await new Promise((r) => setTimeout(r, 300));
    const roofs = []; A.v3.root.traverse((o) => { if (o.isMesh && (o.userData.stage === 'roof' || o.userData.part === 'roof')) roofs.push(o); });
    const hit = (x, z) => new THREE.Raycaster(new THREE.Vector3(x, 30, z), new THREE.Vector3(0, -1, 0)).intersectObjects(roofs, false).length;
    return { atr: hit(6, 6), house: hit(2, 2) };
  });
  chk(fl.atr === 0 && fl.house > 0, '3D: plokščias stogas – virš atriumo nėra, virš namo – yra', JSON.stringify(fl));
  // neuždaras
  await make('gable', true); await wait(300);
  const op = await pg.evaluate(async () => {
    const A = N.App; A.p.rooms.find((r) => r.id === 'x').type = 'atrium'; A.commit(); A.select({ kind: 'room', id: 'x' }); await new Promise((r) => setTimeout(r, 250));
    const panel = document.querySelector('[data-arch="atrium"]');
    return { enclosed: N.Arch.atriumInfo(A.p, A.p.rooms.find((r) => r.id === 'x')).enclosed, warn: !!(panel && panel.querySelector('.warn')) };
  });
  chk(!op.enclosed && op.warn, 'Neuždaras atriumas – įspėjimas skydelyje', JSON.stringify(op));

  await wait(300);
  chk(!errs.length, 'Konsolėje klaidų nėra', errs.slice(0, 5).join(' | '));
  await b.close(); srv.close();
  console.log(failN ? `ARCH-ATRIUMAS: KLAIDA ${failN} iš ${okN + failN}` : `ARCH-ATRIUMAS: OK ${okN}/${okN}`);
  process.exit(failN ? 1 : 0);
})();
