// Kritikas 3 (versija f01c), P dalis: (2) tuščias rūsys trečiu asmeniu – „Viduje · Rūsys −2 · tuščias aukštas“, figūrėlė namo pėdsake,
// paaiškinimas; (3) aukšto kontūro kopijavimas – „Kuriama…“ uždanga; (4) visi aukštai (6) matomi be slinkimo, užrašai nelūžta;
// (5) pirmu asmeniu prie sienos – kryptis į kambario vidų; (6) įrankių juosta telpa – grupės suskleidžiamos ir išskleidžiamos;
// (9) naujas projektas – diena; tererių paaiškinimas viršuje; figūrėlės ūgio mygtukas trečiu / pirmu asmeniu; 2D langelis – 3D kadras šalia.
// Paleidimas: node tests/p-kritikas3.js  (paskutinė eilutė „KRITIKAS 3: OK n/n“)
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
  await pg.waitForTimeout(2000);
  const wait = (ms) => pg.waitForTimeout(ms);
  // (6) įrankių juosta telpa į langą (1600×1000 ir žemas 1280×720)
  const dockFit = () => pg.evaluate(() => { const d = document.querySelector('#dock'), c = d.closest('.lcol'); const btns = [...d.querySelectorAll('button[data-tool]')]; return { fit: d.getBoundingClientRect().bottom <= Math.min(innerHeight, c.getBoundingClientRect().bottom) + 1, n: btns.length, grp: d.querySelectorAll('.dgrp').length, closed: d.querySelectorAll('.dgrp:not(.open)').length }; });
  const d1 = await dockFit();
  chk(d1.fit && d1.grp >= 3, '(6) Įrankių juosta telpa, yra grupių antraštės', JSON.stringify(d1));
  await pg.setViewportSize({ width: 1280, height: 720 }); await wait(600);
  const d2 = await pg.evaluate(() => { const d = document.querySelector('#dock'), c = d.closest('.lcol'), cs = getComputedStyle(c); return { fits: d.getBoundingClientRect().bottom <= Math.min(innerHeight, c.getBoundingClientRect().bottom) + 1, scroll: c.scrollHeight > c.clientHeight + 1, sb: cs.scrollbarWidth, n: d.querySelectorAll('button[data-tool]').length }; });
  chk(d2.fits || (d2.scroll && d2.sb !== 'none'), '(6) Žemame ekrane (1280×720) visi įrankiai pasiekiami: telpa arba matoma slinkties juosta (ne nukirpta)', JSON.stringify(d2));
  const k = await pg.evaluate(() => document.querySelector('#dock .dgrp').dataset.dgrp);
  const n0 = d2.n;
  await pg.click(`#dock .dgrp[data-dgrp="${k}"]`); await wait(300);
  const o = await pg.evaluate((k) => { const h = document.querySelector(`#dock .dgrp[data-dgrp="${k}"]`); return { open: h.classList.contains('open'), n: document.querySelectorAll('#dock button[data-tool]').length }; }, k);
  chk(!o.open && o.n < n0, '(6) Paspaudus grupės antraštę – grupė suskleidžiama', JSON.stringify(o));
  await pg.click(`#dock .dgrp[data-dgrp="${k}"]`); await wait(300);
  chk(await pg.evaluate((k) => document.querySelector(`#dock .dgrp[data-dgrp="${k}"]`).classList.contains('open'), k), '(6) Paspaudus dar kartą – išskleidžiama');
  await pg.setViewportSize({ width: 1600, height: 1000 }); await wait(600);
  // (4) 6 aukštai matomi
  await pg.evaluate(() => { const p = N.App.p; for (const i of [1, 2, -1, -2]) if (!N.getLevel(p, i)) p.levels.push({ idx: i, height: i < 0 ? 250 : 270, slab: 30 }); N.sortLevels(p); N.App.renderFloors(); });
  await wait(200);
  const fl = await pg.evaluate(() => { const L = document.querySelector('#flist'), bs = [...L.querySelectorAll('.flr')]; const r = L.getBoundingClientRect(); return { n: bs.length, vis: bs.every((b) => { const q = b.getBoundingClientRect(); return q.top >= r.top - 1 && q.bottom <= r.bottom + 1 && q.bottom <= innerHeight; }), wrap: bs.some((b) => b.getBoundingClientRect().height > 44), scroll: L.scrollHeight > L.clientHeight + 2 }; });
  chk(fl.n >= 5 && fl.vis && !fl.wrap && !fl.scroll, '(4) Visi aukštai matomi be slinkimo, užrašai nelūžta', JSON.stringify(fl));
  // (3) kontūro kopijavimas – „Kuriama…“
  await pg.evaluate(() => { N.App.setLevel(1); });
  await wait(300);
  await pg.evaluate(() => { const b = document.querySelector('[data-act="copyoutline"]'); if (b) b.click(); });
  await wait(60);
  const busy = await pg.evaluate(() => { const o = document.querySelector('#busy'); return o && !o.hidden ? o.textContent : ''; });
  chk(/Kuriama/.test(busy), '(3) Kopijuojant kontūrą – „Kuriama…“', busy);
  await wait(2500);
  chk(await pg.evaluate(() => { const o = document.querySelector('#busy'); return (!o || o.hidden) && N.App.p.rooms.some((r) => r.level === 1); }), '(3) Uždanga nuimama, kontūras nukopijuotas');
  // (2) tuščias rūsys −2 trečiu asmeniu
  await pg.evaluate(() => { N.App.setLevel(-2); N.App.setCamType('third', null); });
  await wait(1200);
  const w2 = await pg.evaluate(() => ({ io: document.querySelector('#whereIO').textContent, crumb: document.querySelector('#whereCrumb').textContent, hint: document.querySelector('#v3hint').textContent, lvl: N.App.v3.walk.level, inFoot: (() => { const b = N.houseBBox(N.App.p), w = N.App.v3.walk; return w.x > b.x0 && w.x < b.x1 && w.y > b.y0 && w.y < b.y1; })() }));
  chk(w2.io === 'Viduje' && /Rūsys −2/.test(w2.crumb) && /tuščias/.test(w2.crumb), '(2) Tuščias rūsys: „Viduje · Rūsys −2 · tuščias aukštas“', JSON.stringify(w2));
  chk(w2.inFoot && /tuščias – nubraižykite patalpą/.test(w2.hint), '(2) Figūrėlė namo pėdsake, paaiškinimas tuščiam aukštui', JSON.stringify(w2));
  chk(await pg.evaluate(() => { const b = document.querySelector('#v3fig'); return b && !b.hidden && /Ūgis 1,\d\d m/.test(b.textContent); }), 'Trečiu asmeniu matomas mygtukas „Ūgis … m“');
  await pg.click('#v3fig'); await wait(300);
  chk(await pg.evaluate(() => !document.querySelector('#v3pop').hidden && document.activeElement && document.activeElement.id === 'v3h'), 'Paspaudus „Ūgis“ – atsidaro figūrėlės langelis, žymeklis ūgio lauke');
  await pg.keyboard.press('Escape');
  await pg.evaluate(() => N.App.stopWalk()); await wait(400);
  // (5) pirmu asmeniu prie sienos – į vidų
  const yaw = await pg.evaluate(() => {
    const A = N.App, r = A.p.rooms.filter((q) => q.level === 0 && !N.isOutdoor(q)).sort((a, b) => Math.abs(N.G.area(b.pts)) - Math.abs(N.G.area(a.pts)))[0];
    A.setLevel(0);
    const bb = N.G.bbox(r.pts), pt = [bb.x0 + 40, (bb.y0 + bb.y1) / 2]; // prie kairės sienos
    A.setCamType('first', pt);
    const w = A.v3.walk, c = N.G.centroid(r.pts);
    const dir = [Math.cos(w.yaw), Math.sin(w.yaw)], to = [c[0] - w.x, c[1] - w.y], L = Math.hypot(to[0], to[1]);
    return { dot: (dir[0] * to[0] + dir[1] * to[1]) / L };
  });
  chk(yaw.dot > 0.7, '(5) Pirmu asmeniu prie sienos – žiūrima į kambario vidų', JSON.stringify(yaw));
  await pg.evaluate(() => N.App.stopWalk()); await wait(300);
  // (9) naujas projektas – diena
  await pg.evaluate(() => { N.App.v3.setDaylight({ hour: 23 }); if (N.Photo && N.Photo.persist) N.Photo.persist(); });
  await wait(200);
  await pg.evaluate(() => { const b = document.querySelector('[data-m="new"]'); if (b) b.click(); else { N.App.setProject(N.newProject(), true); N.App.showStart(false); } });
  await wait(1200);
  const dl = await pg.evaluate(() => N.App.v3.getDaylight());
  chk(dl.night < 0.5 && dl.hour >= 9 && dl.hour <= 17, '(9) Naujas projektas – diena (ne paveldėta naktis)', JSON.stringify({ hour: dl.hour, night: dl.night }));
  chk(await pg.evaluate(() => /Biudžet/.test(document.querySelector("#wallet").textContent) && /Biudžeto režimas/.test(document.querySelector("#wallet").title)), 'Biudžeto režimo paaiškinimas prie biudžeto juostos');
  // L (savininko sprendimas): numatytoji šiaurė – šablonui įrašoma p.site.north (įėjimas iš šiaurės) ir northAuto
  await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await wait(800);
  chk(await pg.evaluate(() => { const s = N.App.p.site; return typeof s.north === 'number' && s.northAuto === true && s.north === N.Core.site.defaultNorth(N.App.p); }), 'Šablonui numatytoji šiaurė (p.site.north = defaultNorth, northAuto)');
  chk(errs.length === 0, '0 klaidų konsolėje', errs.slice(0, 3).join(' | '));
  console.log(failN ? `KRITIKAS 3: ${failN} KLAIDOS` : `KRITIKAS 3: OK ${okN}/${okN}`);
  await b.close(); srv.close(); process.exit(failN ? 1 : 0);
})().catch((e) => { console.log('KLAIDA ' + e.message); console.log('KRITIKAS 3: KLAIDA'); process.exit(2); });
