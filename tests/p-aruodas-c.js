// Aruodo 3–5 namai (kritikas 31, savininko testuotojas), P:
//  C1  laiptai vieno aukšto name: užuomina „Laiptai į 2 aukštą – aukštas bus sukurtas“; padėjus (įrankiu) – 2 aukštas sukuriamas
//      (1 aukšto kontūras), laiptai lieka, viršuje anga (2 aukšto plotas sumažėja), nepasiekiamo aukšto įspėjimo nėra; vienas „Atšaukti“ – viskas atgal.
//      Laiptai pievoje – aukštas nekuriamas.
//  C2  laiptų kataloge pirmas – vidaus laiptai; „Sraigtiniai laiptai lauke į stogo terasą“ – tik su stogo terasa ir gale; visos kortelės su id.
//  C3  kambarių pavadinimai: pirma svetainė – „Svetainė“, antra – „Svetainė 2“; pakartotinai pasirinkus tą patį tipą – pavadinimas nekeičiamas.
// Paleidimas: node tests/p-aruodas-c.js  (paskutinė eilutė „ARUODAS-C: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 600) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForFunction(() => window.N && N.App && N.App.plan, null, { timeout: 120000 }); await pg.waitForTimeout(800);
  const wait = (ms) => pg.waitForTimeout(ms);
  // tuščias projektas, 1 aukštas: svetainė 8 × 6, holas 3 × 6, miegamasis 11 × 4 m
  const blank = () => pg.evaluate(() => {
    const A = N.App; A.setProject(N.newProject(), true); A.showStart(false); A.setLevel(0);
    const add = (x, y, w, h, t) => { A.roomType = t; A.addRoom(N.G.rectPts(x, y, w, h)); A.roomType = 'auto'; return A.p.rooms[A.p.rooms.length - 1]; };
    add(0, 0, 800, 600, 'living'); add(800, 0, 300, 600, 'hall'); add(0, 600, 1100, 400, 'bedroom');
    document.querySelector('#toast').classList.remove('on');
  });

  // ---------- C2: laiptų katalogas ----------
  await blank();
  const cards = () => pg.evaluate(() => [...document.querySelectorAll('#panel .ci, .ci')].map((x) => x.dataset.cat));
  await pg.evaluate(() => N.App.setTool('stairs')); await wait(250);
  let cs = await cards();
  const defOf = (id) => pg.evaluate((id) => { const d = N.ITEMS[id] || {}; return { in: !!d.stairs && !d.toRoof && !d.outdoor, roof: !!d.toRoof }; }, id);
  chk(cs.length >= 3 && (await defOf(cs[0])).in, 'C2: laiptų kataloge pirmas – vidaus laiptai', JSON.stringify(cs));
  chk(!cs.includes('stairs-spiral-roof') && !cs.includes('undefined'), 'C2: be stogo terasos lauko laiptų į stogo terasą nesiūloma, kortelės su id', JSON.stringify(cs));
  await pg.evaluate(() => { N.App.catQuery = 'laiptai'; N.App.renderPanel(); }); await wait(200);
  cs = await cards();
  chk(cs.length >= 3 && (await defOf(cs[0])).in && !cs.includes('undefined'), 'C2: paieška „laiptai“ – veikia, pirmas vidaus laiptai', JSON.stringify(cs));
  await pg.evaluate(() => { N.App.catQuery = ''; N.App.p.roof.type = 'terrace'; N.App.commit(); N.App.setTool('stairs'); }); await wait(250);
  cs = await cards();
  chk((await defOf(cs[0])).in && cs[cs.length - 1] === 'stairs-spiral-roof', 'C2: su stogo terasa lauko laiptai į terasą siūlomi – paskutiniai', JSON.stringify(cs));

  // ---------- C1: laiptai vieno aukšto name ----------
  await blank();
  await pg.evaluate(() => N.App.setTool('stairs')); await wait(150);
  let hint = await pg.evaluate(() => document.querySelector('#hint').textContent);
  chk(/Laiptai į 2 aukštą – aukštas bus sukurtas/.test(hint), 'C1: užuomina „Laiptai į 2 aukštą – aukštas bus sukurtas“', hint);
  await pg.evaluate(() => N.App.startPlace('stairs-u')); await wait(150);
  hint = await pg.evaluate(() => document.querySelector('#hint').textContent);
  chk(/aukštas bus sukurtas/.test(hint), 'C1: dedant U laiptus – ta pati užuomina', hint);
  await pg.evaluate(() => N.App.plan.placeItem([950, 300], {})); await wait(400);
  const c1 = await pg.evaluate(() => {
    const p = N.App.p, st = p.items.filter((i) => (N.ITEMS[i.cat] || {}).stairs);
    const up = p.rooms.filter((r) => r.level === 1);
    const gross = up.reduce((s, r) => s + N.G.absArea(r.pts), 0) / 1e4;
    const la = N.Core.areas.levelArea(p, 1), lb = la.rooms.reduce((s, r) => s + r.net, 0);
    const holeA = up.reduce((s, r) => s + (N.G.absArea(N.Core.areas.netPolygon(p, r)) / 1e4 - N.Core.areas.netArea(p, r)), 0);
    return { lv: p.levels.map((l) => l.idx), st: st.map((i) => ({ cat: i.cat, li: i.level, bad: N.stairClash(p, i).bad })), up: up.length, gross, lb, holeA,
      unreach: N.Apsaugos.stairIssues(p).map((x) => x.kind), toast: document.querySelector('#toast').textContent, btn: (document.querySelector('#toast button') || {}).textContent || '' };
  });
  chk(c1.lv.includes(1) && c1.st.length === 1 && c1.st[0].li === 0 && c1.st[0].cat === 'stairs-u', 'C1: U laiptai padėti 1 aukšte, 2 aukštas sukurtas', JSON.stringify(c1));
  chk(c1.up >= 1 && c1.gross > 60, 'C1: 2 aukštas – su 1 aukšto kontūru (ne tuščias)', JSON.stringify(c1));
  chk(c1.holeA > 3, 'C1: 2 aukšto perdangoje virš laiptų – anga (plotas be angos)', JSON.stringify(c1));
  chk(!c1.unreach.includes('nostair') && !c1.unreach.includes('nowhere'), 'C1: aukštas pasiekiamas, laiptai ne „į niekur“', JSON.stringify(c1));
  chk(/aukštas sukurtas/.test(c1.toast) && /Rodyti 2 aukštą/.test(c1.btn), 'C1: pranešimas „Laiptai į 2 aukštą – aukštas sukurtas“ su „Rodyti 2 aukštą“', JSON.stringify(c1));
  await pg.evaluate(() => document.querySelector('#toast button').click()); await wait(250);
  chk((await pg.evaluate(() => N.App.level)) === 1, 'C1: „Rodyti 2 aukštą“ – atidaromas 2 aukštas');
  await pg.evaluate(() => N.App.undo()); await wait(300);
  const c1u = await pg.evaluate(() => ({ lv: N.App.p.levels.map((l) => l.idx), st: N.App.p.items.filter((i) => (N.ITEMS[i.cat] || {}).stairs).length, up: N.App.p.rooms.filter((r) => r.level === 1).length }));
  chk(c1u.lv.join() === '0' && !c1u.st && !c1u.up, 'C1: vienas „Atšaukti“ – nei laiptų, nei 2 aukšto', JSON.stringify(c1u));
  // laiptai pievoje – aukštas nekuriamas
  await pg.evaluate(() => { N.App.setLevel(0); N.App.startPlace('stairs-straight'); N.App.plan.placeItem([3000, 3000], {}); }); await wait(300);
  const c1m = await pg.evaluate(() => ({ lv: N.App.p.levels.map((l) => l.idx), st: N.App.p.items.filter((i) => (N.ITEMS[i.cat] || {}).stairs).length }));
  chk(c1m.lv.join() === '0' && !c1m.st, 'C1: laiptai pievoje – nepadėti, aukštas nesukurtas', JSON.stringify(c1m));
  // jau dviejų aukštų name – naujas aukštas nekuriamas
  await pg.evaluate(() => { N.App.startPlace('stairs-straight'); N.App.plan.placeItem([950, 300], {}); N.App.setLevel(0); N.App.startPlace('stairs-straight'); N.App.plan.placeItem([300, 300], {}); }); await wait(300);
  const c1d = await pg.evaluate(() => ({ lv: N.App.p.levels.map((l) => l.idx), st: N.App.p.items.filter((i) => (N.ITEMS[i.cat] || {}).stairs).length }));
  chk(c1d.lv.join() === '0,1' && c1d.st === 2, 'C1: antri laiptai – trečias aukštas nekuriamas', JSON.stringify(c1d));

  // didelis namas (169 m² > 150 m² kambario ribos): 2 aukšto kontūras padalinamas, o ne sumažinamas
  const c1b = await pg.evaluate(async () => {
    const A = N.App; A.setProject(N.newProject(), true); A.showStart(false); A.setLevel(0);
    const add = (x, y, w, h, t) => { A.roomType = t; A.addRoom(N.G.rectPts(x, y, w, h)); A.roomType = 'auto'; };
    add(0, 0, 800, 700, 'living'); add(800, 0, 500, 700, 'hall'); add(0, 700, 1300, 600, 'bedroom');
    A.startPlace('stairs-straight'); A.plan.placeItem([1050, 350], {}); await new Promise((r) => setTimeout(r, 300));
    const p = A.p, sum = (li) => p.rooms.filter((r) => r.level === li).reduce((s, r) => s + N.G.absArea(r.pts) / 1e4, 0);
    return { lv: p.levels.map((l) => l.idx), lo: sum(0), up: sum(1), names: p.rooms.filter((r) => r.level === 1).map((r) => r.name), iss: N.Apsaugos.stairIssues(p).map((x) => x.kind) };
  });
  chk(c1b.lv.join() === '0,1' && Math.abs(c1b.lo - c1b.up) < 0.5 && c1b.names.length >= 2 && new Set(c1b.names).size === c1b.names.length && !c1b.iss.length, 'C1: 169 m² namas – 2 aukštas visu kontūru (padalintas į dalis ≤ 150 m², ne sumažintas)', JSON.stringify(c1b));

  // ---------- C3: kambarių pavadinimai ----------
  const c3 = await pg.evaluate(() => {
    const A = N.App; A.setProject(N.newProject(), true); A.showStart(false); A.setLevel(0);
    const add = (x, y, w, h, t) => { A.roomType = t; A.addRoom(N.G.rectPts(x, y, w, h)); A.roomType = 'auto'; return A.p.rooms[A.p.rooms.length - 1]; };
    const r1 = add(0, 0, 800, 600, 'living');
    const n1 = r1.name;
    A.select({ kind: 'room', id: r1.id }); A.renderPanel();
    const b = document.querySelector('[data-settype="living"]'); if (b) b.click();
    const n1b = A.p.rooms.find((r) => r.id === r1.id).name;
    const r2 = add(800, 0, 600, 600, 'living');
    const r3 = add(0, 600, 700, 450, 'auto');
    return { btn: !!b, n1, n1b, n2: r2.name, r3: r3.name, all: A.p.rooms.map((r) => r.name) };
  });
  chk(c3.n1 === 'Svetainė', 'C3: pirma svetainė – „Svetainė“ (be numerio)', JSON.stringify(c3));
  chk(c3.btn && c3.n1b === 'Svetainė', 'C3: dar kartą pasirinkus „Svetainė“ – pavadinimas nekinta (ne „Svetainė 2“)', JSON.stringify(c3));
  chk(c3.n2 === 'Svetainė 2', 'C3: antra svetainė – „Svetainė 2“', JSON.stringify(c3));
  chk(!c3.all.some((n) => / 2$/.test(n) && !c3.all.includes(n.replace(/ 2$/, ''))), 'C3: jokio „… 2“ be „…“', JSON.stringify(c3));

  chk(!errs.length, 'be klaidų konsolėje', errs.join(' | '));
  console.log(`ARUODAS-C: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
