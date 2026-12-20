// L prašymas (aplinka.md 89): kainos juostelėje (#pstrip) po bet kokio keitimo – laikinas „+X €“ / „−X €“ (ui-shell.js #pdelta).
// Tikrinama: padidinus aukšto aukštį – „+…“ (data-delta > 0), atšaukus – „−…“, po ~3,5 s užuomina išnyksta; perjungus projektą – pokytis nerodomas.
// Paleidimas: node tests/p-kainos-pokytis.js  (paskutinė eilutė „KAINOS POKYTIS: OK n/n“)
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
  const st = () => pg.evaluate(() => { const d = document.querySelector('#pdelta'), el = document.querySelector('#pstrip'); return { txt: d ? d.textContent : '', on: !!(d && d.classList.contains('on')), delta: +(el.dataset.delta || 0), total: +(el.dataset.total || 0) }; });
  const s0 = await st();
  chk(!s0.on && s0.total > 0, 'Atidarius šabloną pokytis nerodomas, suma yra', JSON.stringify(s0));
  await pg.evaluate(() => { const A = N.App, L = A.p.levels.find((l) => l.idx === 0); L.height = (L.height || 280) + 40; A.p._rev++; A.commit(); }); // aukštesnės sienos – brangiau
  await pg.waitForTimeout(1200);
  const s1 = await st();
  chk(s1.on && /^\+/.test(s1.txt) && s1.delta > 0, 'Padidinus aukšto aukštį – „+X €“', JSON.stringify(s1));
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(1200);
  const s2 = await st();
  chk(s2.on && /^−/.test(s2.txt) && s2.delta < 0 && Math.abs(s2.delta + s1.delta) <= 1, 'Atšaukus – „−X €“ (tas pats dydis)', JSON.stringify(s2));
  await pg.waitForTimeout(4000);
  chk(!(await st()).on, 'Po ~3,5 s užuomina išnyksta');
  await pg.evaluate(() => { N.App.newFromTemplate('cabin-40'); }); await pg.waitForTimeout(2000);
  chk(!(await st()).on, 'Perjungus projektą pokytis nerodomas');
  chk(errs.length === 0, '0 klaidų konsolėje', errs.slice(0, 3).join(' | '));
  console.log(failN ? `KAINOS POKYTIS: ${failN} KLAIDOS` : `KAINOS POKYTIS: OK ${okN}/${okN}`);
  await b.close(); srv.close(); process.exit(failN ? 1 : 0);
})().catch((e) => { console.log('KLAIDA ' + e.message); console.log('KAINOS POKYTIS: KLAIDA'); process.exit(2); });
