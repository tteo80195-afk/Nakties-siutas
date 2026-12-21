// Kritikas 4 (versija 3c2e), P dalis:
// (1) pradžios ekranas lieka, kol vartotojas pats pasirenka (paskutinis projektas atkuriamas po juo – „Tęsti projektą …“), meniu „Projektas“ → „Naujas namas“;
// (5) bendra siena – „Vidinė siena (tarp „X“ ir „Y“)“, išorinė – „Išorinė siena (kambarys „X“)“; oranžinė ikona po tempimo – su paaiškinimu;
// (6) rūsys: 3D be žemės ir stogo, kamera į rūsio kambarius; pirmu asmeniu startas kambario viduje, žiūrint į centrą (ir garaže);
// (7) slaptas kambarys – „Svetainė (slaptas įėjimas)“, „Slaptas kambarys“ ir paaiškinimas, kaip įeiti (name projekte nekeičiamas);
// (9) aukštų sąrašas – „Rūsys −2“, „3 aukštas“ ir plotas vienoje eilutėje 1280–1920 px pločiuose; 2D langelis nedengia namo 3D.
// Paleidimas: node tests/p-kritikas4.js  (paskutinė eilutė „KRITIKAS 4: OK n/n“)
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
  const wait = (ms) => pg.waitForTimeout(ms);
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await wait(1500);
  // (1) pradžia lieka: išsaugotas projektas, perkrovimas – pradžia matoma ir po 4 s
  await pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); N.App.p.name = 'Kritiko namas'; N.App.save(); });
  await wait(2500);
  // gidas įjungtas ir jau toli (st.i ≥ 2) – anksčiau jis po 0,8 s uždarydavo pradžią
  await pg.evaluate(() => localStorage.setItem('nk-mission', JSON.stringify({ on: true, i: 3, done: ['start', 'room', 'door'], skipped: [], snap: {} })));
  await pg.reload(); await wait(4000);
  const s1 = await pg.evaluate(() => { const s = document.querySelector('#start'), c = s.querySelector('.us-contb'); return { vis: !s.hidden, view: s.dataset.view, cont: c ? c.textContent : '', p: N.App.p ? N.App.p.name : null, tpl: !!s.querySelector('[data-act="templates"]'), blank: !!s.querySelector('[data-act="newblank"]'), wiz: !!s.querySelector('[data-usv="wizard"]') }; });
  chk(s1.vis && s1.view === 'home', '(1) Perkrovus pradžios ekranas lieka matomas (ir po 4 s, su gidu)', JSON.stringify(s1));
  chk(s1.tpl && s1.blank && s1.wiz && /Tęsti projektą „Kritiko namas“/.test(s1.cont) && s1.p === 'Kritiko namas', '(1) Pasirinkimai: šablonas, tuščias lapas, vedlys ir „Tęsti projektą …“ (paskutinis projektas paruoštas po pradžia)', JSON.stringify(s1));
  await pg.click('#start .us-contb'); await wait(600);
  chk(await pg.evaluate(() => document.querySelector('#start').hidden && N.App.p.name === 'Kritiko namas'), '(1) „Tęsti projektą …“ atidaro paskutinį projektą');
  await pg.evaluate(() => { N.App.toggleMission && 0; localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.click('#mbtn'); await wait(200);
  const mi = await pg.evaluate(() => { const b = document.querySelector('#menu [data-m="newhouse"]'); return b ? { t: b.textContent, vis: b.getBoundingClientRect().height > 0 } : null; });
  chk(mi && mi.vis && /Naujas namas/.test(mi.t), '(1) Meniu „Projektas“ yra „Naujas namas“', JSON.stringify(mi));
  await pg.click('#menu [data-m="newhouse"]'); await wait(800);
  const s2 = await pg.evaluate(() => { const s = document.querySelector('#start'); return { vis: !s.hidden, view: s.dataset.view, tpl: !!s.querySelector('[data-act="templates"]'), cont: !!s.querySelector('.us-contb'), saved: (N.Store.lastId && N.Store.lastId()) === N.App.p.id }; });
  chk(s2.vis && s2.view === 'home' && s2.tpl && s2.cont && s2.saved, '(1) „Naujas namas“ atidaro pradžios ekraną, dabartinis projektas lieka išsaugotas', JSON.stringify(s2));
  await wait(3000);
  chk(await pg.evaluate(() => !document.querySelector('#start').hidden), '(1) Pradžia neužsidaro savaime (po 3 s)');
  await pg.click('#start .us-contb'); await wait(600);
  // (5) bendra siena – „Vidinė siena (tarp „X“ ir „Y“)“; išorinė – „Išorinė siena (kambarys …)“
  const wallAt = (k) => pg.evaluate((k) => { const A = N.App, g = N.levelGeom(A.p, 0), w = g.walls.find((w) => N.wallKey(w) === k); const m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2]; const v = A.plan.view, r = A.plan.svg.getBoundingClientRect(); return { x: r.left + v.x + m[0] * v.s, y: r.top + v.y + m[1] * v.s }; }, k);
  await pg.evaluate(() => { N.App.setLevel(0); N.App.setStep && N.App.setStep('plan'); }); await wait(400);
  const keys = await pg.evaluate(() => { const g = N.levelGeom(N.App.p, 0), nm = (id) => N.App.p.rooms.find((r) => r.id === id).name; const i = g.walls.find((w) => w.derived && !w.ext && w.rooms.length === 2) || g.walls.find((w) => !w.ext && w.rooms.length === 2); /* K3: dalis vidinių sienų – laikančios (ne „derived“) */ const e = g.walls.find((w) => w.derived && w.ext); return { i: N.wallKey(i), in: i.rooms.map(nm), e: N.wallKey(e), en: e.rooms.map(nm) }; });
  let P5 = await wallAt(keys.i);
  await pg.mouse.click(P5.x, P5.y); await wait(500);
  const h5 = () => pg.evaluate(() => { const h = document.querySelector('#panel h2[data-wtitle]'); return h ? h.textContent : ''; });
  let t5 = await h5();
  chk(t5 === `Vidinė siena (tarp „${keys.in[0]}“ ir „${keys.in[1]}“)`, '(5) Bendra siena: „Vidinė siena (tarp „X“ ir „Y“)“', t5);
  await pg.evaluate((k) => { const g = N.levelGeom(N.App.p, 0), w = g.walls.find((w) => N.wallKey(w) === k); N.App.select({ kind: 'wall', key: k, wall: w }); }, keys.e); await wait(300);
  t5 = await h5();
  chk(/^Išorinė siena \(kambar(ys|iai) „/.test(t5) && t5.includes('„' + keys.en[0] + '“'), '(5) Išorinė siena: „Išorinė siena (kambarys / kambariai „X“ …)“', t5);
  // du kambariai su 8 cm tarpu – atrodo kaip bendra siena, paaiškinama, kodėl tai dvi išorinės
  const gk = await pg.evaluate(() => { const A = N.App, bb = N.houseBBox(A.p), st = A.p.site, x = Math.min(bb.x1 + 600, st ? st.x + st.w - 700 : 1e9), y = Math.max(bb.y0, st ? st.y + 100 : -1e9); /* K1 (2026-12-21): kambariai – sklype */ A.p.rooms.push({ id: 'k4a', name: 'Dirbtuvės', type: 'storage', level: 0, pts: [[x, y], [x + 300, y], [x + 300, y + 300], [x, y + 300]] }, { id: 'k4b', name: 'Sandėlis', type: 'storage', level: 0, pts: [[x + 308, y], [x + 608, y], [x + 608, y + 300], [x + 308, y + 300]] }); A.commit(); const g = N.levelGeom(A.p, 0), w = g.walls.find((w) => w.derived && w.rooms.length === 1 && w.rooms[0] === 'k4a' && Math.abs(w.a[0] - (x + 300)) < 1 && Math.abs(w.b[0] - (x + 300)) < 1); A.select({ kind: 'wall', key: N.wallKey(w), wall: w }); return N.wallKey(w); });
  await wait(300);
  const gp = await pg.evaluate(() => ({ h: document.querySelector('#panel h2[data-wtitle]').textContent, n: (document.querySelector('#panel .wgap') || {}).textContent || '' }));
  chk(gp.h === 'Išorinė siena (kambarys „Dirbtuvės“)' && /„Sandėlis“.*tarpas ~8 cm.*nesusiliečia/.test(gp.n), '(5) Tarpas tarp kambarių: paaiškinimas, kodėl tai ne bendra siena', JSON.stringify(gp));
  // „Suglausti kambarius“ – mažesnis kambarys pastumiamas, siena tampa vidine (vienas atšaukimas)
  const nU = await pg.evaluate(() => N.App.hist.u.length);
  const hasGlue = await pg.evaluate(() => !!document.querySelector('#panel [data-act="wallglue"]'));
  if (hasGlue) await pg.click('#panel [data-act="wallglue"]'); await pg.waitForTimeout(400);
  const gl = await pg.evaluate((nU) => { const p = N.App.p, g = N.levelGeom(p, N.App.level); const ids = p.rooms.filter((r) => /Dirbtuvės|Sandėlis/.test(r.name)).map((r) => r.id); return { shared: g.walls.some((w) => !w.ext && ids.every((id) => (w.rooms || []).includes(id))), steps: N.App.hist.u.length - nU }; }, nU);
  chk(hasGlue && gl.shared && gl.steps === 1, '(5) „Suglausti kambarius“ – siena tampa bendra vidine, vienas atšaukimo žingsnis', JSON.stringify(gl));
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(300);
  await pg.evaluate(() => { const A = N.App; A.p.rooms = A.p.rooms.filter((r) => r.id !== 'k4a' && r.id !== 'k4b'); A.commit(); A.select(null); }); await wait(300);
  // tempimas: siena per arti – oranžinis ⚠ su paaiškinimu
  P5 = await wallAt(keys.i);
  await pg.mouse.dblclick(P5.x, P5.y); await wait(500);
  await pg.mouse.move(P5.x, P5.y); await pg.mouse.down(); await pg.mouse.move(P5.x - 120, P5.y, { steps: 6 }); await pg.mouse.up(); await wait(600);
  const bd = await pg.evaluate(() => { const g = [...document.querySelectorAll('.nlive:not(.e) [data-nb]')][0]; return g ? { aria: g.getAttribute('aria-label'), title: (g.querySelector('title') || {}).textContent, id: g.closest('.nlive').dataset.id } : null; });
  chk(bd && /^Įspėjimas: .+Spustelėkite – paaiškinimas ir „Pataisyti“/.test(bd.aria) && bd.title === bd.aria && !/\[\[/.test(bd.aria), '(5) Oranžinis ⚠ po tempimo – žmogui skaitomas paaiškinimas (title, aria-label)', JSON.stringify(bd));
  if (bd) {
    await pg.evaluate(() => N.App.select(null)); await wait(200);
    const bp = await pg.evaluate((id) => { const g = document.querySelector(`.nlive[data-id="${id}"] [data-nb]`).getBoundingClientRect(); return { x: g.left + g.width / 2, y: g.top + g.height / 2 }; }, bd.id);
    await pg.mouse.click(bp.x, bp.y); await wait(700);
    const pn = await pg.evaluate(() => { const w = document.querySelector('#panel .nroom .nwarnwhy'); const r = w && w.getBoundingClientRect(), pr = document.querySelector('#panel').getBoundingClientRect(); return { sel: N.App.sel && N.App.sel.kind + ':' + N.App.sel.id, txt: w ? w.textContent : '', vis: !!r && r.height > 0 && r.top >= pr.top - 1 && r.bottom <= pr.bottom + 1, fix: !!document.querySelector('#panel .nroom .nfix') }; });
    chk(pn.sel === 'room:' + bd.id && /Oranžinis ženklas plane – įspėjimas/.test(pn.txt) && /Pataisyti/.test(pn.txt) && pn.vis, '(5) Paspaudus ⚠ – patalpa pažymėta, skydelyje matomas paaiškinimas ir kaip pataisyti', JSON.stringify(pn));
  }
  await pg.keyboard.press('Control+z'); await wait(400);
  await pg.evaluate(() => N.App.select(null));
  // (6) rūsys: 3D be stogo, žemė su iškasa, kamera į rūsio kambarius; grįžus – kaip buvo
  await pg.evaluate(() => N.App.newFromTemplate('su-rusiu')); await wait(2500);
  await pg.evaluate(() => { N.App.setStep('plan'); N.App.setLevel(0); }); await wait(500);
  const v6 = () => pg.evaluate(() => {
    const A = N.App, v = A.v3, o = v.orbit, ctx = v.ctx, c = v.cam, T = window.THREE || null;
    const vis0 = v.root.children.filter((q) => q.userData.level === 0 && q.userData.part === 'wall' && q.visible).length;
    const visB = v.root.children.filter((q) => q.userData.level === A.level && q.userData.part === 'wall' && q.visible).length;
    const rs = A.p.rooms.filter((r) => r.level === A.level && !N.isOutdoor(r)), bb = rs.length ? N.G.bbox(rs.flatMap((r) => r.pts)) : null;
    const tg = o.target, z = N.levelZ(A.p, A.level) / 100;
    // taikinys (rūsio vidurys) ekrane: 3D drobėje, ne po atvertu 2D langeliu
    const pv = tg.clone().project(c), cv = v.renderer.domElement.getBoundingClientRect();
    const fs = v._fsOn ? v._fsOn() : null; // 2D langelio kadro poslinkis (setViewOffset piešiant)
    const sx = cv.left + (pv.x + 1) / 2 * cv.width + (fs ? fs.dx : 0), sy = cv.top + (1 - pv.y) / 2 * cv.height + (fs ? fs.dy : 0);
    const ins = !document.querySelector('#main').classList.contains('inoff') && !N.Shell._swap ? document.querySelector('#cv').getBoundingClientRect() : null;
    const under = !!ins && sx > ins.left && sx < ins.right && sy > ins.top && sy < ins.bottom;
    return { lvl: A.level, cut: v.cutaway, btn: document.querySelector('#v3cut').classList.contains('on'), tcut: ctx.terrainCut ? ctx.terrainCut.visible : null, tplot: ctx.terrainPlot ? ctx.terrainPlot.visible : null,
      ty: +tg.y.toFixed(2), z, inBB: !!bb && tg.x * 100 > bb.x0 && tg.x * 100 < bb.x1 && tg.z * 100 > bb.y0 && tg.z * 100 < bb.y1, vis0, visB, onScreen: sx > cv.left && sx < cv.right && sy > cv.top && sy < cv.bottom, under };
  });
  const a6 = await v6();
  await pg.evaluate(() => N.App.setLevel(-1)); await wait(900);
  const b6 = await v6();
  chk(!a6.cut && b6.cut && b6.btn && b6.tcut === true && b6.tplot === false, '(6) Rūsyje 3D automatiškai „Be stogo“, žemė su iškasa (sklypo paviršius nepiešiamas virš rūsio)', JSON.stringify(b6));
  chk(b6.vis0 === 0 && b6.visB > 0, '(6) Aukštesni aukštai paslėpti, rūsio sienos matomos', JSON.stringify(b6));
  chk(b6.inBB && b6.ty < 0 && Math.abs(b6.ty - (b6.z + 1)) < 0.05 && b6.onScreen && !b6.under, '(6) Kamera nukreipta į rūsio kambarius (taikinys rūsio lygyje, ekrane, ne po 2D langeliu)', JSON.stringify(b6));
  await pg.evaluate(() => N.App.setLevel(0)); await wait(700);
  const c6 = await v6();
  chk(!c6.cut && !c6.btn && c6.tplot === true && c6.vis0 > 0, '(6) Grįžus į 1 aukštą – „Be stogo“ kaip buvo (išjungta), žemė vėl matoma', JSON.stringify(c6));
  // pirmu asmeniu rūsyje – kambario viduje, žiūrint į centrą
  const inRoom = () => pg.evaluate(() => { const A = N.App, w = A.v3.walk; const r = A.p.rooms.find((q) => q.level === w.level && !N.isOutdoor(q) && N.G.inPoly([w.x, w.y], q.pts)); if (!r) return { lvl: w.level, room: null }; const c = N.G.centroid(r.pts), d = [Math.cos(w.yaw), Math.sin(w.yaw)], to = [c[0] - w.x, c[1] - w.y], L = Math.hypot(to[0], to[1]) || 1; return { lvl: w.level, room: r.name, type: r.type, dot: +((d[0] * to[0] + d[1] * to[1]) / L).toFixed(2), io: document.querySelector('#whereIO').textContent }; });
  await pg.evaluate(() => { N.App.setLevel(-1); N.App.setCamType('first', null); }); await wait(900);
  const f6 = await inRoom();
  chk(f6.lvl === -1 && f6.room && f6.dot > 0.7 && f6.io === 'Viduje', '(6) Pirmu asmeniu rūsyje – startas kambario viduje, žiūrint į centrą', JSON.stringify(f6));
  await pg.evaluate(() => N.App.stopWalk()); await wait(400);
  // požeminis garažas (nuovaža): pažymėjus garažą – pirmu ir trečiu asmeniu startas garažo viduje
  await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await wait(2000);
  const gid = await pg.evaluate(() => {
    const A = N.App, p = A.p; A.setLevel(0);
    const g = N.levelGeom(p, 0), w = g.walls.filter((q) => q.ext).sort((a, b) => N.G.dist(b.a, b.b) - N.G.dist(a.a, a.b))[0];
    const m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], at = N.Nuovaza.placeAt(p, 0, m, -1);
    const R = N.Nuovaza.make(p, { type: 'straight', x: at.x, y: at.y, dir: at.dir, fromLevel: -1 });
    (p.ramps = p.ramps || []).push(R); N.Nuovaza.ensureGarage(p, R); A.commit();
    const gr = p.rooms.find((r) => r.level === -1 && r.type === 'garage');
    return gr ? gr.id : null;
  });
  await wait(800);
  if (gid) {
    for (const ty of ['first', 'third']) {
      await pg.evaluate((id) => { N.App.setLevel(-1); N.App.select({ kind: 'room', id }); }, gid); await wait(300);
      await pg.evaluate((ty) => N.App.setCamType(ty, null), ty); await wait(900);
      const g6 = await inRoom();
      chk(g6.lvl === -1 && g6.type === 'garage' && g6.dot > 0.7, `(6) Požeminis garažas: ${ty === 'first' ? 'pirmu' : 'trečiu'} asmeniu – startas garažo viduje, žiūrint į centrą`, JSON.stringify(g6));
      await pg.evaluate(() => N.App.stopWalk()); await wait(400);
    }
  } else chk(false, '(6) Požeminis garažas sukurtas (nuovaža)');
  // antžeminis garažas
  await pg.evaluate(() => N.App.newFromTemplate('su-garazu-120')); await wait(2000);
  await pg.evaluate(() => { const A = N.App, gr = A.p.rooms.find((r) => r.level === 0 && r.type === 'garage'); A.setLevel(0); A.select({ kind: 'room', id: gr.id }); A.setCamType('first', null); }); await wait(900);
  const h6 = await inRoom();
  chk(h6.type === 'garage' && h6.dot > 0.7, '(6) Garažas (1 aukštas): pirmu asmeniu – garažo viduje, žiūrint į centrą', JSON.stringify(h6));
  await pg.evaluate(() => N.App.stopWalk()); await wait(400);
  // (9) aukštų sąrašas: „Rūsys −2“, „3 aukštas“ ir plotas vienoje eilutėje 1280–1920 px pločiuose; fiksuotas aukštis
  await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await wait(1500);
  await pg.evaluate(() => { const p = N.App.p; for (const i of [1, 2, -1, -2]) if (!N.getLevel(p, i)) p.levels.push({ idx: i, height: i < 0 ? 250 : 270, slab: 30 }); N.sortLevels(p); N.App.setLevel(0); });
  const fl9 = (wide) => pg.evaluate((wide) => {
    const L = document.querySelector('#flist');
    if (wide) L.style.fontFamily = '"DejaVu Sans", Verdana, sans-serif'; else L.style.fontFamily = '';
    L.querySelectorAll('.flr span').forEach((s) => (s.textContent = '123,4 m²')); N.App.fitFloors();
    const bs = [...L.querySelectorAll('.flr')];
    return { h: Math.round(L.getBoundingClientRect().height), n: bs.length,
      bad: bs.filter((b) => { const n = b.querySelector('.fn'), sp = b.querySelector('span'), r = b.getBoundingClientRect(), a = n.getBoundingClientRect(), c = sp.getBoundingClientRect(); return b.scrollWidth > b.clientWidth + 1 || n.scrollWidth > n.clientWidth + 1 || r.height > 34 || Math.abs(a.top + a.height / 2 - (c.top + c.height / 2)) > 3 || c.right > r.right - 4; }).map((b) => b.textContent),
      names: bs.map((b) => b.querySelector('.fn').textContent), titles: bs.every((b) => /^(Rūsys|Rūsys −2|\d aukštas) · 123,4 m²$/.test(b.title) || /^(Rūsys|Rūsys −2|\d aukštas) · /.test(b.title)), scroll: L.scrollHeight > L.clientHeight + 2 };
  }, wide);
  const covF = () => pg.evaluate(() => { const v = N.App.v3, c = v.cam; c.updateMatrixWorld(); const cv = v.renderer.domElement.getBoundingClientRect(), fs = v._fsOn ? v._fsOn() : null; const b = v._bbox(); const pts = [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1], [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]]; const ins = !document.querySelector('#main').classList.contains('inoff') && !N.Shell._swap ? document.querySelector('#cv').getBoundingClientRect() : null;
        const T = v.orbit.target.constructor; const scr = pts.map(([x, y]) => { const q = new T(x / 100, 1, y / 100).project(c); return [cv.left + (q.x + 1) / 2 * cv.width + (fs ? fs.dx : 0), cv.top + (1 - q.y) / 2 * cv.height + (fs ? fs.dy : 0)]; });
        const under = scr.filter(([x, y]) => ins && x > ins.left + 2 && x < ins.right - 2 && y > ins.top + 2 && y < ins.bottom - 2).length;
        return { under, out: scr.filter(([x, y]) => x < cv.left || x > cv.right || y < cv.top || y > cv.bottom).length, ins: ins ? [ins.left, ins.top, ins.right, ins.bottom].map(Math.round) : null, fs, scr: scr.map((q) => q.map(Math.round)) }; });
  await pg.evaluate(() => N.App.v3.fitView()); await wait(300);
  for (const [W, H] of [[1920, 1080], [1280, 720], [1366, 768], [1440, 900], [1600, 1000]]) {
    await pg.setViewportSize({ width: W, height: H }); await wait(500);
    const a9 = await fl9(false);
    chk(a9.n === 5 && !a9.bad.length && !a9.scroll && a9.names.includes('Rūsys −2') && a9.names.includes('3 aukštas') && a9.titles, `(9) ${W}×${H}: aukštų pavadinimai ir plotai vienoje eilutėje, pilni („Rūsys −2“, „3 aukštas“)`, JSON.stringify(a9));
    const b9 = await fl9(true);
    chk(!b9.bad.length && !b9.scroll && b9.titles, `(9) ${W}×${H}: platesniu šriftu – vis tiek viena eilutė (jei reikia – trumpinys, pilnas pavadinimas title)`, JSON.stringify(b9));
    await fl9(false);
    // 2D langelis nedengia namo 3D: namo vidurys – 3D drobėje, ne po langeliu (ir po aukšto perjungimo)
    for (const lv of [0, 1]) {
      await pg.evaluate((lv) => N.App.setLevel(lv), lv); await wait(400); // be fitView: kamera perkadruojama pati, pasikeitus ekranui / 2D langeliui
      const cov = await covF();
      chk(cov.under === 0 && cov.out === 0, `(9) ${W}×${H}, ${lv + 1} aukštas: 2D langelis nedengia namo 3D (kampai ir vidurys matomi)`, JSON.stringify(cov));
    }
  }
  await pg.setViewportSize({ width: 1600, height: 1000 }); await wait(400);
  await pg.click('#inFold'); await wait(500); await pg.click('#inFold'); await wait(700);
  const cf = await covF();
  chk(cf.under === 0 && cf.out === 0 && cf.ins, '(9) Suskleidus ir vėl atvėrus 2D langelį – namas perkadruojamas, langelis jo nedengia', JSON.stringify(cf));
  // (7) slaptas kambarys: įėjimo kambarys – „Svetainė (slaptas įėjimas)“ plane ir skydelyje, slaptas – „Slaptas kambarys“ ir kaip įeiti
  await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await wait(1500);
  const s7 = await pg.evaluate(() => {
    const A = N.App, p = A.p; A.setLevel(0);
    const g = N.levelGeom(p, 0), w = g.walls.find((q) => q.derived && !q.ext && q.rooms.length === 2 && N.G.dist(q.a, q.b) >= 250 && q.rooms.every((id) => !N.isOutdoor(p.rooms.find((r) => r.id === id))));
    const [sid, eid] = w.rooms, sr = p.rooms.find((r) => r.id === sid), er = p.rooms.find((r) => r.id === eid);
    // durys tarp jų – kad įėjimas būtų iš kaimyninio kambario
    p.openings = p.openings.filter((o) => !(o.kind === 'door' && o.level === 0 && N.G.proj(w.a, w.b, [o.x, o.y]).d < 30 && N.G.proj(w.a, w.b, [o.x, o.y]).t > 0 && N.G.proj(w.a, w.b, [o.x, o.y]).t < 1));
    p.openings.push({ id: 'k4d', level: 0, kind: 'door', type: 'int-flat', x: Math.round((w.a[0] + w.b[0]) / 2), y: Math.round((w.a[1] + w.b[1]) / 2), w: 90, h: 210, sill: 0, hinge: 'l', flip: false });
    const names0 = p.rooms.map((r) => r.name).join('|');
    const res = N.Slaptas.apply(p, sid, 'bookcase'); A.commit();
    // kiti durų angos į slaptą kambarį (iš koridoriaus ir pan.) – lieka paprastos; įėjimo kambarys – per slaptas duris
    const L = N.Slaptas.links(p);
    return { sid, eid, sname: sr.name, ename: er.name, ok: res.ok, entry: [...L.entry.keys()], namesSame: p.rooms.map((r) => r.name).join('|') === names0 };
  });
  await wait(500);
  const e7 = s7.entry.includes(s7.eid) ? s7.eid : s7.entry[0];
  const en7 = await pg.evaluate((id) => N.App.p.rooms.find((r) => r.id === id).name, e7);
  chk(s7.ok && e7 && s7.namesSame, '(7) Slaptas kambarys sukurtas, kambarių name projekte nepakeisti (sąmata, ataskaitos)', JSON.stringify(s7));
  const pl7 = await pg.evaluate((id) => { const tx = document.querySelector(`#svg .slp-entry[data-id="${id}"]`); return tx ? tx.textContent : ''; }, e7);
  chk(pl7 === '(slaptas įėjimas)', `(7) Plane prie „${en7}“ – žyma „(slaptas įėjimas)“`, pl7);
  await pg.evaluate((id) => N.App.select({ kind: 'room', id }), e7); await wait(500);
  const pe7 = await pg.evaluate(() => ({ tag: (document.querySelector('#panel [data-rtag]') || {}).textContent || '', info: (document.querySelector('#panel .slp-entryinfo') || {}).textContent || '', name: document.querySelector('#f-name').value }));
  chk(pe7.tag === `${en7} (slaptas įėjimas)` && pe7.info.includes(`„${s7.sname}“`) && /knygų lentyna/.test(pe7.info) && pe7.name === en7, `(7) Skydelyje: „${en7} (slaptas įėjimas)“ ir į kurį slaptą kambarį (pavadinimo laukas – tikras name)`, JSON.stringify(pe7));
  await pg.evaluate((id) => N.App.select({ kind: 'room', id }), s7.sid); await wait(500);
  const ps7 = await pg.evaluate(() => ({ tag: (document.querySelector('#panel [data-rtag]') || {}).textContent || '', h2: [...document.querySelectorAll('#panel h2')].map((h) => h.textContent), how: (document.querySelector('#panel .slp-how') || {}).textContent || '' }));
  chk(ps7.tag === `${s7.sname} (slaptas kambarys)` && ps7.h2.includes('Slaptas kambarys') && /Įėjimas – už knygų lentynos kambaryje „/.test(ps7.how) && ps7.how.includes(`„${en7}“`), '(7) Slaptas kambarys: „Slaptas kambarys“ ir paaiškinimas, kaip įeiti (maskuotė, iš kurio kambario)', JSON.stringify(ps7));
  const ls7 = await pg.evaluate(() => { N.App.select(null); return [...document.querySelectorAll('#panel [data-selroom] b')].map((b) => b.textContent); });
  chk(ls7.includes(`${en7} (slaptas įėjimas)`) && ls7.includes(`${s7.sname} (slaptas kambarys)`), '(7) Aukšto patalpų sąraše – žymos „(slaptas įėjimas)“ ir „(slaptas kambarys)“', JSON.stringify(ls7));
  // liukas: įėjimas iš viršutinio aukšto
  const h7 = await pg.evaluate((sid) => { const A = N.App, p = A.p; if (!N.getLevel(p, 1)) { p.levels.push({ idx: 1, height: 270, slab: 30 }); N.sortLevels(p); A.copyOutline(0, 1); } N.Slaptas.apply(p, sid, 'hatch'); A.commit(); const r = p.rooms.find((q) => q.id === sid); return { how: N.Slaptas.how(p, r), up: (N.Slaptas.links(p).via.get(sid) || []).map((id) => p.rooms.find((q) => q.id === id).level) }; }, s7.sid);
  chk(/grindų liukas iš viršaus \(„/.test(h7.how) && h7.up.includes(1), '(7) Grindų liukas: „Įėjimas – grindų liukas iš viršaus („…“)“, žyma viršutinio aukšto kambaryje', JSON.stringify(h7));
  //@@REST@@
  chk(errs.length === 0, '0 klaidų konsolėje', errs.slice(0, 3).join(' | '));
  console.log(failN ? `KRITIKAS 4: ${failN} KLAIDOS` : `KRITIKAS 4: OK ${okN}/${okN}`);
  await b.close(); srv.close(); process.exit(failN ? 1 : 0);
})().catch((e) => { console.log('KLAIDA ' + e.message); console.log('KRITIKAS 4: KLAIDA'); process.exit(2); });
