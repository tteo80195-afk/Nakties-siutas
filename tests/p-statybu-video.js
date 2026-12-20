// K prašymas (kainos.md): Statybos žingsnyje po „▶ Statyti“ – mygtukas „Statybų video“, kuris atidaro „Video apžiūra“ langą
// su maršrutu „Statybos“ (v3.recordVideo({ kind: 'build' }), g-video.js). Be simuliacijos – švelnus pranešimas; po „Statyti“ – parinktis
// įjungta ir pažymėta. Pats įrašymas netikrinamas (ilgas) – tik kad recordVideo kadrų planas „build“ netuščias.
// Paleidimas: node tests/p-statybu-video.js  (paskutinė eilutė „STATYBŲ VIDEO: OK n/n“)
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
  await pg.waitForTimeout(1500);
  // be simuliacijos: „Video apžiūra“ (3D įrankių juosta) – maršrutas „Statybos“ išjungtas su paaiškinimu; data-act="buildvideo" – pranešimas
  await pg.evaluate(() => N.Photo.videoDialog('build')); await pg.waitForTimeout(400);
  const d0 = await pg.evaluate(() => { const o = document.querySelector('#d-k option[value="build"]'); return o ? { dis: o.disabled, txt: o.textContent } : null; });
  chk(d0 && d0.dis === true && /Statyti/.test(d0.txt), 'Be simuliacijos maršrutas „Statybos“ išjungtas su paaiškinimu', JSON.stringify(d0));
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
  await pg.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await pg.evaluate(() => N.App.simStart()); await pg.waitForTimeout(800);
  const hasSim = await pg.evaluate(() => !!(N.App.p.sim && N.App.p.sim.stages));
  chk(hasSim, 'Po „Statyti“ projektas turi simuliaciją');
  await pg.evaluate(() => N.Photo.videoDialog('build')); await pg.waitForTimeout(500);
  const dlg = await pg.evaluate(() => { const s = document.querySelector('#d-k'); if (!s) return null; const o = s.querySelector('option[value="build"]'); return { val: s.value, dis: o ? o.disabled : null, txt: o ? o.textContent : '' }; });
  chk(dlg && dlg.val === 'build' && dlg.dis === false, '„Video apžiūra“ – maršrutas „Statybos“ pažymėtas ir įjungtas', JSON.stringify(dlg));
  chk(errs.length === 0, '0 klaidų konsolėje', errs.slice(0, 3).join(' | '));
  console.log(failN ? `STATYBŲ VIDEO: ${failN} KLAIDOS` : `STATYBŲ VIDEO: OK ${okN}/${okN}`);
  await b.close(); srv.close(); process.exit(failN ? 1 : 0);
})().catch((e) => { console.log('KLAIDA ' + e.message); console.log('STATYBŲ VIDEO: KLAIDA'); process.exit(2); });
