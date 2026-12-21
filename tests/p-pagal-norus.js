// „Namas pagal norus“ (P, kritika 31 A11–A12): nesuderinami norai (40–50 m², 5 miegamieji, 20 000 €) – prieš kuriant paaiškinama,
// ko trūksta, ir siūlomi mygtukai (plotas, mažiau miegamųjų, biudžetas); paspaudus „Plotas …“ sukuriami variantai, kortelėse rodomas
// tas plotas, kurį įrašė žmogus (ne apribotas). Paleidimas: node tests/p-pagal-norus.js  (paskutinė eilutė „NORAI: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const TYPES = { 'text/javascript': ['.js'], 'text/html': ['.html'], 'text/css': ['.css'], 'application/json': ['.json'], 'image/svg+xml': ['.svg'], 'image/png': ['.png'], 'image/jpeg': ['.jpg'] };
const ctype = (p) => Object.keys(TYPES).find((k) => TYPES[k].includes(path.extname(p))) || 'application/octet-stream';
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': ctype(p) }); s.end(d); }); }).listen(0, run);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: true })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  await pg.evaluate(() => N.App.newFromTemplate('seimos-100'));
  await pg.waitForTimeout(800);
  await pg.evaluate(() => N.Gen.open());
  await pg.waitForSelector('#dlgf [data-gengo]');
  await pg.fill('#dlgf input[name="a0"]', '40'); await pg.fill('#dlgf input[name="a1"]', '50');
  await pg.selectOption('#dlgf select[name="bed"]', '5');
  await pg.fill('#dlgf input[name="budget"]', '20000');
  await pg.click('#dlgf [data-gengo]'); await pg.waitForTimeout(400);
  const r1 = await pg.evaluate(() => { const bx = document.querySelector('#dlgf [data-genfix]'); return { shown: !!bx && !bx.hidden, txt: bx ? bx.textContent : '', btns: bx ? [...bx.querySelectorAll('[data-gfx]')].map((b) => b.dataset.gfx) : [], cards: document.querySelectorAll('#dlgf .gnv').length }; });
  chk(r1.shown && /5 miegamiesiems reikia bent/.test(r1.txt) && /biudžetu galima pastatyti tik/.test(r1.txt) && r1.cards === 0, 'A11: nesuderinami norai – paaiškinimas prieš kuriant, variantų nekuriama', JSON.stringify(r1));
  chk(r1.btns.some((x) => /^area:/.test(x)) && r1.btns.some((x) => /^bed:/.test(x)) && r1.btns.some((x) => /^budget:/.test(x)) && r1.btns.includes('go:1'), 'A11: pasiūlymai – plotas, mažiau miegamųjų, biudžetas, „Kurti vis tiek“', r1.btns.join(','));
  // nesvarbus biudžetas + 40–50 m² su 2 miegamaisiais – suderinama, kortelėse „norėta 40–50“ (ne 45–50)
  await pg.click('#dlgf [data-gfx="budget:0"]'); await pg.waitForTimeout(300);
  await pg.selectOption('#dlgf select[name="bed"]', '1');
  await pg.click('#dlgf [data-gengo]');
  await pg.waitForFunction(() => document.querySelectorAll('#dlgf .gnv').length >= 1, null, { timeout: 60000 }).catch(() => {});
  const r2 = await pg.evaluate(() => ({ cards: document.querySelectorAll('#dlgf .gnv').length, txt: [...document.querySelectorAll('#dlgf .gnv .gnw2')].map((e) => e.textContent).join(' | '), fix: (document.querySelector('#dlgf [data-genfix]') || { hidden: true }).hidden }));
  chk(r2.cards >= 1 && r2.fix && !/norėta 45/.test(r2.txt), 'A12: kortelėse – žmogaus įrašytas plotas („norėta 40–50“, ne 45–50)', JSON.stringify(r2));
  chk(!errs.length, 'be klaidų konsolėje', errs.slice(0, 3).join(' | '));
  console.log(`NORAI: ${failN ? 'KLAIDOS' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
}
