// E3.3 (P, KELIONE 4): „Slaptas kambarys“ – įrankis plano įrankių juostoje (abiejose versijose), 4 maskuotės:
// knygų lentyna, sienos plokštė, veidrodis, grindų liukas. Tikrinama: kambarys pažymimas r.secret, įėjimas – N.DOOR_TYPES secret-<kind>
// durys arba r.hatch; 2D ženklai; 3D maskuotės (lentyna su knygomis, veidrodis, plokštė, liuko dangtis ir kopėčios); skydelio
// skaičiai keičia liuko vietą; sąmatos eilutės (be kainos – „Trūksta kainos“); „Nebe slaptas“; atšaukimas.
// Paleidimas: node tests/p-slaptas-kambarys.js  (paskutinė eilutė „SLAPTAS KAMBARYS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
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
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => { N.App.setLevel(0); N.App.setTool('select'); N.App.plan.fit(); });
  await pg.waitForTimeout(400);
  const wait = (ms) => pg.waitForTimeout(ms);

  for (const v of ['simple', 'builder']) {
    await pg.evaluate((v) => { N.UIStart.setVersion(v, true); N.App.renderDock(); }, v); await wait(200);
    chk(await pg.evaluate(() => !!document.querySelector('#dock [data-tool="secret"]')), `Versija „${v}“: įrankis „Slaptas kambarys“ matomas`);
  }
  chk(await pg.evaluate(() => ['wall', 'bookcase', 'mirror', 'hatch'].every((k) => (N.DOOR_TYPES['secret-' + k] || {}).secret === k)), 'N.DOOR_TYPES secret-wall / bookcase / mirror / hatch (Apdaila)');

  // kambariai (be koridoriaus ir svetainės): po vieną kiekvienai maskuotei
  const rooms = await pg.evaluate(() => {
    const p = N.App.p;
    return p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r) && !['corridor', 'hall', 'living', 'kitchen'].includes(r.type) && N.levelGeom(p, 0).walls.some((w) => w.rooms.length === 2 && w.rooms.includes(r.id)))
      .sort((a, b) => N.G.absArea(b.pts) - N.G.absArea(a.pts)).slice(0, 4).map((r) => r.id);
  });
  chk(rooms.length === 4, 'Rasti 4 kambariai bandymui', rooms.length);
  const center = (id) => pg.evaluate((id) => {
    const A = N.App, r = A.p.rooms.find((q) => q.id === id), c = N.G.centroid(r.pts), v = A.plan.view, rc = A.plan.svg.getBoundingClientRect();
    const q = N.G.inPoly(c, r.pts) ? c : [(r.pts[0][0] + c[0]) / 2, (r.pts[0][1] + c[1]) / 2];
    return { x: rc.left + v.x + q[0] * v.s, y: rc.top + v.y + q[1] * v.s };
  }, id);

  const KINDS = ['bookcase', 'wall', 'mirror', 'hatch'];
  const doors = {};
  for (let i = 0; i < 4; i++) {
    const k = KINDS[i], rid = rooms[i];
    await pg.click('#dock [data-tool="secret"]'); await wait(250);
    await pg.click(`#pb [data-sk="${k}"]`); await wait(150);
    const c = await center(rid);
    await pg.mouse.click(c.x, c.y); await wait(1000);
    const r = await pg.evaluate(([rid, k]) => {
      const A = N.App, p = A.p, R = p.rooms.find((q) => q.id === rid), ds = N.Slaptas.doorsOf(p, R).map((x) => x.o);
      const sd = ds.filter((o) => (N.DOOR_TYPES[o.type] || {}).secret).sort((a, b) => (b.type === 'secret-' + k) - (a.type === 'secret-' + k)); // šio kambario maskuotė pirma (kitos – gretimų slaptų kambarių)
      const inner = ds.filter((o) => N.levelGeom(p, 0).openings.some((x) => x.o.id === o.id && x.wall.rooms.length === 2));
      return { secret: R.secret, kind: R.secretKind, hatch: !!R.hatch, sd: sd.map((o) => o.type), door: sd[0] && sd[0].id, inner: inner.length, sel: A.sel && A.sel.kind + ':' + A.sel.id, svgRoom: !!document.querySelector(`#svg .slp-room[data-id="${rid}"]`), svgDoor: sd[0] ? !!document.querySelector(`#svg .slp-door[data-id="${sd[0].id}"][data-secret="${k}"]`) : false, svgHatch: !!document.querySelector(`#svg .slp-hatch[data-id="${rid}"]`), part: !!document.querySelector('#pb [data-ip="p-slaptas"] [data-sk].on') };
    }, [rid, k]);
    chk(r.secret === true && r.kind === k && r.sel === 'room:' + rid, `„${k}“: kambarys pažymėtas slaptu (r.secret, secretKind) ir pasirinktas`, JSON.stringify(r));
    if (k === 'hatch') chk(r.hatch && r.inner === 0 && r.svgHatch, '„hatch“: r.hatch, vidaus durų nėra, 2D liukas', JSON.stringify(r));
    else { chk(r.sd.includes('secret-' + k) && r.svgDoor, `„${k}“: įėjimas – durys secret-${k}, 2D maskuotės ženklas`, JSON.stringify(r)); doors[k] = r.door; }
    chk(r.svgRoom && r.part, `„${k}“: 2D užbrūkšniuotas kambarys, skydelyje – maskuotės pasirinkimas`, JSON.stringify(r));
  }

  // 3D
  await wait(800);
  const d3 = await pg.evaluate(([doors, hr]) => {
    const v = N.App.v3; if (!v || !v.ctx) return null;
    v.rebuild();
    const g = (id) => v.ctx.pick.get(id), mats = (grp) => { const s = new Set(); grp && grp.traverse((m) => m.isMesh && s.add(m.material)); return [...s]; };
    const bk = mats(g(doors.bookcase)), mi = mats(g(doors.mirror)), wl = mats(g(doors.wall));
    const parts = v.root.children.filter((o) => o.userData.pick && o.userData.pick.id === hr).map((o) => o.userData.part);
    return { bk: bk.length, mirror: mi.some((m) => m.metalness === 1 && m.roughness < 0.1), wall: wl.length, wallMirror: wl.some((m) => m.metalness === 1), parts };
  }, [doors, rooms[3]]);
  chk(d3 && d3.bk >= 6, '3D: knygų lentyna su knygomis (≥ 6 medžiagos)', JSON.stringify(d3));
  chk(d3 && d3.mirror, '3D: veidrodinis paviršius', JSON.stringify(d3));
  chk(d3 && d3.wall >= 2 && !d3.wallMirror, '3D: sienos plokštė su sienų apdaila', JSON.stringify(d3));
  chk(d3 && ['hatch', 'ladder', 'ceil'].every((x) => d3.parts.includes(x)), '3D: liuko dangtis, lubų rėmas ir kopėčios', JSON.stringify(d3 && d3.parts));

  // skydelis: maskuotės keitimas ir liuko skaičiai
  await pg.evaluate((id) => N.App.select({ kind: 'room', id }), rooms[0]); await wait(300);
  await pg.click('#pb [data-ip="p-slaptas"][data-sk="mirror"]'); await wait(400);
  chk(await pg.evaluate((id) => N.App.p.openings.find((o) => o.id === id).type, doors.bookcase) === 'secret-mirror', 'Skydelyje pakeista maskuotė: lentyna → veidrodis');
  await pg.evaluate(() => N.App.undo()); await wait(300);
  chk(await pg.evaluate((id) => N.App.p.openings.find((o) => o.id === id).type, doors.bookcase) === 'secret-bookcase', 'Atšaukus – vėl knygų lentyna');
  await pg.evaluate((id) => N.App.select({ kind: 'room', id }), rooms[3]); await wait(300);
  const h0 = await pg.evaluate((id) => Object.assign({}, N.App.p.rooms.find((r) => r.id === id).hatch), rooms[3]);
  const nx = await pg.evaluate(([id, h]) => { const r = N.App.p.rooms.find((q) => q.id === id), b = N.G.bbox(r.pts); for (let x = b.x0 + 50; x < b.x1 - 50; x += 10) if (Math.abs(x - h.x) > 25 && N.G.inPoly([x, h.y], r.pts)) return x; return null; }, [rooms[3], h0]);
  await pg.fill('#slp-hx', String(nx / 100).replace('.', ',')); await pg.$eval('#slp-hx', (el) => el.dispatchEvent(new Event('change', { bubbles: true }))); await wait(500);
  const h1 = await pg.evaluate((id) => { const r = N.App.p.rooms.find((q) => q.id === id), el = document.querySelector(`#svg .slp-hatch[data-id="${id}"] rect`); return { x: r.hatch.x, rx: el && +el.getAttribute('x') + +el.getAttribute('width') / 2 }; }, rooms[3]);
  chk(h1.x === nx && Math.abs(h1.rx - nx) < 1, 'Liuko X skaičiumi – pasislinko ir 2D', JSON.stringify({ h0, nx, h1 }));
  await pg.fill('#slp-hx', '999'); await pg.$eval('#slp-hx', (el) => el.dispatchEvent(new Event('change', { bubbles: true }))); await wait(400);
  chk(await pg.evaluate((id) => N.App.p.rooms.find((q) => q.id === id).hatch.x, rooms[3]) === nx, 'Liukas už kambario – nepriimama');

  // sąmata
  const est = await pg.evaluate(([doors, hr]) => {
    const D = N.Core.derive(N.App.p), L = D.cost.lines;
    const byEl = (k, id) => L.filter((l) => l.b && (l.b.el || []).some((e) => e.k === k && e.id === id));
    return { bk: byEl('opening', doors.bookcase).map((l) => l.id + ':' + l.src + ':' + Math.round(l.t)), hatch: byEl('room', hr).filter((l) => l.id === 'SLP-01' || /liuk/i.test(l.name)).map((l) => l.id + ':' + l.src + ':' + Math.round(l.t)) };
  }, [doors, rooms[3]]);
  chk(est.bk.some((x) => /^DUR-06:(?!missing).*:\d+$/.test(x) && +x.split(':')[2] > 0), 'Sąmata: slaptos durys (lentyna) – DUR-06 × daugiklis', JSON.stringify(est.bk));
  chk(est.hatch.some((x) => x.startsWith('DUR-06:') && +x.split(':')[2] > 0) && est.hatch.some((x) => x.startsWith('SLP-01:')), 'Sąmata: liukas ir kopėčios (eilutės yra)', JSON.stringify(est.hatch));
  const miss = await pg.evaluate(() => [...document.querySelectorAll('#pb .slp-line')].map((e) => e.dataset.code + ':' + e.textContent));
  const slpMissing = est.hatch.some((x) => x.startsWith('SLP-01:missing'));
  chk(!slpMissing || miss.some((x) => x.startsWith('SLP-01:') && /Trūksta kainos/.test(x)), 'Skydelyje – kopėčios „Trūksta kainos“ (kol K neįrašė kainos)', JSON.stringify(miss));

  // schema
  const sc = await pg.evaluate(() => { const v = N.Core.validate(N.App.p); return { ok: v.ok, w: v.warnings.filter((x) => /secret|hatch/.test(x)) }; });
  chk(sc.ok && !sc.w.length, 'Schema: slapti kambariai be klaidų ir įspėjimų', JSON.stringify(sc));

  // „Nebe slaptas“ ir atšaukimas
  await pg.evaluate((id) => N.App.select({ kind: 'room', id }), rooms[1]); await wait(300);
  await pg.click('#pb [data-ip="p-slaptas"][data-k="off"]'); await wait(400);
  const off = await pg.evaluate(([id, did]) => ({ s: N.App.p.rooms.find((r) => r.id === id).secret, t: N.App.p.openings.find((o) => o.id === did).type, svg: !!document.querySelector(`#svg .slp-room[data-id="${id}"]`) }), [rooms[1], doors.wall]);
  chk(!off.s && off.t === 'int-flat' && !off.svg, '„Nebe slaptas“ – paprastos durys, 2D žymėjimo nėra', JSON.stringify(off));
  await pg.evaluate(() => N.App.undo()); await wait(300);
  chk(await pg.evaluate((id) => N.App.p.rooms.find((r) => r.id === id).secret === true, rooms[1]), 'Atšaukus – vėl slaptas');
  // ne kambarys – pranešimas, nieko nekeičia
  await pg.click('#dock [data-tool="secret"]'); await wait(200);
  const before = await pg.evaluate(() => N.App.p.rooms.filter((r) => r.secret).length);
  const far = await pg.evaluate(() => { const A = N.App, v = A.plan.view, rc = A.plan.svg.getBoundingClientRect(), b = N.G.bbox(A.p.rooms.filter((r) => r.level === 0).flatMap((r) => r.pts)); return { x: rc.left + v.x + (b.x0 - 150) * v.s, y: rc.top + v.y + (b.y0 + 100) * v.s }; });
  await pg.mouse.click(far.x, far.y); await wait(300);
  chk(await pg.evaluate(() => N.App.p.rooms.filter((r) => r.secret).length) === before, 'Spustelėjus ne kambaryje – niekas nepasikeičia');
  await pg.evaluate(() => N.App.setTool('select'));

  chk(!errs.length, 'Naršyklės klaidų nėra', errs.slice(0, 3).join(' | '));
  console.log(`SLAPTAS KAMBARYS: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
