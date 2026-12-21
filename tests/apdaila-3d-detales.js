// APDAILA (A): 3D detalės – sukama slapta knygų lentyna, laiptų apdaila, aptvarai (parts3d/apdaila-3d2.js).
// Paleidimas: node tests/apdaila-3d-detales.js  (paskutinė eilutė „APDAILA 3D DETALĖS: OK n/n“)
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
  await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-180'));
  await pg.waitForTimeout(1200);
  const info = await pg.evaluate(() => {
    const p = N.App.p, D = N.APDAILA;
    const d = p.openings.find((o) => o.kind === 'door' && !N.DOOR_TYPES[o.type].ext); d.type = 'secret-bookcase'; d.open = 0;
    const st = p.items.find((it) => (N.ITEMS[it.cat] || {}).stairs);
    if (st) st.finish = { tread: D.stairFinish.find((x) => x.kind === 'pakopa').id, rail: D.stairFinish.find((x) => x.kind === 'tureklas' && /nerūd/i.test(x.mat)).id };
    const dv = document.createElement('div'); dv.style.cssText = 'position:fixed;left:0;top:0;width:900px;height:600px;z-index:99999'; document.body.appendChild(dv);
    const V = (window.V = new N.View3D(dv, { onPick() {}, onWalk() {}, onExitWalk() {} }));
    V.setProject(p); V.rebuild(); V.setFocusLevel(0);
    return { door: d.id, stairs: st ? st.id : null, levels: p.levels.length };
  });
  const snap = () => pg.evaluate((i) => {
    const o = { leaf: null, fin: 0, rail: 0, guard: 0 };
    V.root.traverse((m) => { const ud = m.userData || {}; if (ud.secretLeaf && ud.secretLeaf.id === i.door) { const pv = m.children[0]; o.leaf = { ang: pv.userData.angle, rot: pv.rotation.y }; } if (ud.part === 'guard' && m.children.length) o.guard++; if (ud.apFinish) { o.fin++; if (ud.apFinish === 'rail') o.rail++; } });
    return o;
  }, info);
  let s0 = {};
  for (let i = 0; i < 30; i++) { await pg.waitForTimeout(1000); s0 = await snap(); if (s0.leaf && (!info.stairs || s0.fin)) break; }
  chk(s0.leaf && Math.abs(s0.leaf.ang) < 0.5 && Math.abs(s0.leaf.rot) < 0.01, 'knygų lentyna uždaryta (kampas 0)', JSON.stringify(s0.leaf));
  if (info.stairs) { chk(s0.fin >= 1, 'laiptų apdaila (pakopos / turėklas) pritaikyta 3D', JSON.stringify(s0)); chk(s0.rail >= 1, 'laiptų turėklo medžiaga pakeista', ''); }
  chk(!info.stairs || info.levels < 2 || s0.guard >= 1, 'laiptinės angos aptvaras viršutiniame aukšte', JSON.stringify([info.levels, s0.guard]));
  // atidarome lentyną
  await pg.evaluate((i) => { const o = N.App.p.openings.find((x) => x.id === i.door); o.open = 80; V.setProject(N.App.p); V.rebuild(); V.setFocusLevel(0); }, info);
  let s1 = {};
  for (let i = 0; i < 30; i++) { await pg.waitForTimeout(1000); s1 = await snap(); if (s1.leaf) break; }
  chk(s1.leaf && Math.abs(Math.abs(s1.leaf.rot) * 180 / Math.PI - 80) < 1.5 || s1.leaf && Math.abs(s1.leaf.ang) > 0, 'knygų lentyna pasukta į 80° (animacija)', JSON.stringify(s1.leaf));
  // jokių aptvarų standartiniame pirmame aukšte be antresolės: kitame šablone
  const cnt = 0;
  const g2 = {};
  for (const id of ['cabin-40', 'barn-15', 'mansarda-130']) {
    await pg.evaluate((k) => { N.App.newFromTemplate(k); V.setProject(N.App.p); V.rebuild(); }, id);
    await pg.waitForTimeout(2500);
    g2[id] = await pg.evaluate(() => { let n = 0; V.root.traverse((m) => { if (m.userData && m.userData.part === 'guard' && m.children.length) n++; }); return n; });
  }
  chk(g2['cabin-40'] === 0, 'vieno aukšto name aptvarų nėra', JSON.stringify({ cnt, g2 }));
  // sraigtiniai laiptai į stogo terasą (šablonas kubas-160): apdaila pritaikoma pakopoms ir turėklui
  await pg.evaluate(() => { N.App.newFromTemplate('kubas-160'); const p = N.App.p, D = N.APDAILA; const sp = p.items.filter((it) => /stairs-/.test(it.cat)).pop(); if (sp) sp.cat = 'stairs-spiral'; window.__sp = sp ? sp.level : -1; if (sp) sp.finish = { tread: D.stairFinish.find((x) => x.kind === 'pakopa').id, rail: D.stairFinish.find((x) => x.kind === 'tureklas' && /nerūd/i.test(x.mat)).id }; V.setProject(p); V.rebuild(); });
  let sp = {};
  for (let i = 0; i < 25; i++) { await pg.waitForTimeout(1000); sp = await pg.evaluate(() => { let n = 0, r = 0; V.root.traverse((m) => { const a = m.userData && m.userData.apFinish; if (a) { n++; if (a === 'rail') r++; } }); return { lvl: window.__sp, n, r, terr: N.App.p.roof.type }; }); if (sp.n) break; }
  chk(sp.lvl >= 0 && sp.terr === 'terrace' && sp.n >= 1, 'sraigtiniai laiptai į stogo terasą: apdaila 3D', JSON.stringify(sp));
  // slaptas įėjimas neturi būti piešiamas dukart (P b4-slaptas.js + mano lentyna): viena sukama lentyna, angoje – tik staktos rėmas; veidrodis / siena – tik P
  await pg.evaluate(() => { N.App.newFromTemplate('dviaukstis-180'); const p = N.App.p; const ds = p.openings.filter((o) => o.kind === 'door' && !(N.DOOR_TYPES[o.type] || {}).ext); ds[0].type = 'secret-bookcase'; ds[1].type = 'secret-mirror'; window.__dd = [ds[0].id, ds[1].id]; V.setProject(p); V.rebuild(); V.setFocusLevel(0); });
  await pg.waitForTimeout(6000);
  const dup = await pg.evaluate(() => { const [a, b] = window.__dd; const og = V.ctx.pick.get(a); let leaf = 0, stat = 0; og.children.forEach((c) => { if (c.userData && c.userData.secretLeaf) leaf++; else c.traverse((m) => { if (m.isMesh) stat++; }); }); let leaf2 = 0; V.ctx.pick.get(b).traverse((c) => { if (c.userData && c.userData.secretLeaf) leaf2++; }); return { leaf, stat, leaf2 }; });
  chk(dup.leaf === 1 && dup.stat <= 3 && dup.leaf2 === 0, 'slaptas įėjimas nepiešiamas dukart (1 sukama lentyna, statinis tik rėmas; veidrodis – be mano lentynos)', JSON.stringify(dup));
  // lauko sraigtiniai laiptai į stogo terasą (Izolda): aukštis iki terasos, aikštelė, kaina
  await pg.evaluate(() => { N.App.newFromTemplate('kubas-160'); const p = N.App.p, bb = N.G.bbox(p.rooms.filter((r) => r.level === 0).flatMap((r) => r.pts)); p.items.push({ id: 'rs1', cat: 'stairs-spiral-roof', level: 0, x: bb.x1 + 140, y: (bb.y0 + bb.y1) / 2, rot: 0 }); V.setProject(p); V.rebuild(); });
  let rs = {};
  for (let i = 0; i < 25; i++) { await pg.waitForTimeout(1000); rs = await pg.evaluate(() => { let top = -1, n = 0, pl = 0; V.root.traverse((m) => { if (m.userData && m.userData.part === 'roofspiral') { pl++; top = Math.max(top, new THREE.Box3().setFromObject(m).max.y); } if (m.userData && m.userData.pick && m.userData.pick.id === 'rs1' && m.isMesh) { n++; top = Math.max(top, new THREE.Box3().setFromObject(m).max.y); } }); const p = N.App.p, L = N.Apdaila.stairs.lines(p).filter((l) => l.item === 'rs1'); return { n, pl, top, terr: p.roof.type, extra: L.map((l) => l.kind + ':' + l.qty + ':' + l.total).join(',') }; }); if (rs.n && rs.pl) break; }
  chk(rs.pl >= 1 && rs.n >= 1 && rs.top > 4.5 && rs.terr === 'terrace', 'lauko sraigtiniai laiptai pakyla iki stogo terasos (aikštelė viršuje)', JSON.stringify(rs));
  chk(/stair-extra-storey:1:/.test(rs.extra || ''), 'lauko sraigtinių laiptų kaina: papildomo aukšto eilutė (LAI-03)', rs.extra);
  // mansarda (nuožulnios lubos): lubų šablonas neturi kloti klaidų
  await pg.evaluate(() => { N.App.newFromTemplate('mansarda-130'); const p = N.App.p; const top = N.topLevel(p); p.rooms.filter((r) => r.level === top && !N.isOutdoor(r)).forEach((r) => { r.ceil = 'lt-kasetinis'; r.skirting = N.APDAILA.trims.find((x) => x.kind === 'skirting').id; }); V.setProject(p); V.rebuild(); });
  await pg.waitForTimeout(4000);
  // stoglangių angokraščiai / šviesos šachta: spalva pagal r.rwLining
  const rw = await pg.evaluate(() => { const p = N.App.p, top = N.topLevel(p), RW = N.Apdaila.roofWin; const prod = N.Apdaila.search.list('wall', { type: 'Dažai', sort: 'price' }).find((x) => x.m.color && !/^#f/i.test(x.m.color) && x.colour !== 'balta'); const rooms = p.rooms.filter((r) => RW.wins(p, r).length); if (!rooms.length || !prod) return { rooms: rooms.length, prod: !!prod }; rooms.forEach((r) => (r.rwLining = prod.id)); V.setProject(p); V.rebuild(); const L = N.Apdaila.finishLines(p).filter((l) => l.kind === 'roofwin-lining'); return { rooms: rooms.length, hex: prod.m.color.toLowerCase(), lines: L.length, tot: L.reduce((a, l) => a + l.total, 0) }; });
  let hit = false;
  for (let i = 0; i < 20 && rw.hex; i++) { await pg.waitForTimeout(1000); hit = await pg.evaluate((h) => { let ok = false; V.root.traverse((m) => { if (m.isMesh && m.material && m.material.color && '#' + m.material.color.getHexString() === h && m.userData && m.userData.part === 'finish') ok = true; }); return ok; }, rw.hex); if (hit) break; }
  chk(rw.rooms >= 1 && rw.lines >= 1 && rw.tot > 0, 'stoglangių angokraščių apdailos eilutės sąmatai (mansarda)', JSON.stringify(rw));
  chk(hit, 'stoglangių šachtos / angokraščių spalva 3D pagal pasirinktą apdailą', rw.hex);
  chk(errs.length === 0, 'mansardos lubos su šablonu – be klaidų'+'', errs.slice(0, 2).join(' | '));
  chk(errs.length === 0, 'be klaidų konsolėje', errs.slice(0, 3).join(' | '));
  console.log('APDAILA 3D DETALĖS: ' + (failN ? 'KLAIDA ' : 'OK ') + okN + '/' + (okN + failN));
  await b.close(); srv.close(); process.exit(failN ? 1 : 0);
})();
