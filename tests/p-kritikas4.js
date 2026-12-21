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
  //@@REST@@
  chk(errs.length === 0, '0 klaidų konsolėje', errs.slice(0, 3).join(' | '));
  console.log(failN ? `KRITIKAS 4: ${failN} KLAIDOS` : `KRITIKAS 4: OK ${okN}/${okN}`);
  await b.close(); srv.close(); process.exit(failN ? 1 : 0);
})().catch((e) => { console.log('KLAIDA ' + e.message); console.log('KRITIKAS 4: KLAIDA'); process.exit(2); });
