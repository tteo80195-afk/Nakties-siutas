/* Aplinka (L): sklypo paruošimo pasiūlymai be AI (taisyklės): A išlyginti su atraminėmis sienutėmis, B cokolinis aukštas, C aukšti pamatai (poliai) –
   kiekvienas su kiekiais ir kaina iš sąmatos kainų kodų; „Pritaikyti“ nustato pamatus ir šlaitų režimą; lygiame sklype pasiūlymų nėra.
   Paleidimas: node tests/aplinka-paruosimas.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => N.App.newFromTemplate('kompaktiskas-110')); await pg.waitForTimeout(800);
  await pg.click('#steps [data-step="ext"]'); await pg.waitForTimeout(500);
  const openRelief = async () => { await pg.evaluate(() => { N.App.setTool('select'); N.App.select(null); N.App.extTab = 'site'; N.App.renderPanel(); const e = [...document.querySelectorAll('[data-xt],[data-extab],.xtab,[data-tab]')].find((x) => x.textContent.trim() === 'Reljefas'); e && e.click(); }); await pg.waitForTimeout(500); };
  const opts = () => pg.evaluate(() => N.Terrain.prepOptions(N.App.p));

  let R = await opts();
  ok(R && R.options.length === 0 && R.dz < 15, `lygiame sklype pasiūlymų nėra (dz ${R && R.dz})`);
  await openRelief();
  ok(await pg.evaluate(() => !document.body.textContent.includes('Sklypo paruošimas – pasiūlymai')), 'lygiame sklype skydelyje bloko nėra');

  await pg.evaluate(() => { N.App.applySlope('slope', { dz: 250, dir: 180 }); N.App.commit(); }); await pg.waitForTimeout(800);
  R = await opts();
  ok(R.options.map((o) => o.id).join('') === 'ABC' && R.dz >= 60, `šlaitas 2,5 m: 3 pasiūlymai A, B, C (dz ${R.dz} cm)`);
  ok(R.options.every((o) => o.cost > 0 && o.lines.length && Math.abs(o.lines.reduce((a, x) => a + x.eur, 0) - o.cost) < 1), 'kiekvienas turi kainą = eilučių suma: ' + R.options.map((o) => o.id + ' ' + Math.round(o.cost) + ' €').join(', '));
  const A = R.options[0], B = R.options[1], C = R.options[2];
  ok(A.q.walls > 3 && A.q.cut > 1 && A.q.fill >= 0, `A: sienelių ${A.q.walls.toFixed(1)} m, iškasa ${A.q.cut.toFixed(1)} m³, užpylimas ${A.q.fill.toFixed(1)} m³`);
  ok(B.q.plinth > 0 && B.q.cut + B.q.fill < A.q.cut + A.q.fill, `B: mažiau žemės darbų nei A (${(B.q.cut + B.q.fill).toFixed(1)} < ${(A.q.cut + A.q.fill).toFixed(1)} m³), cokolis +${B.q.plinth.toFixed(1)} m²`);
  const pr = await pg.evaluate(() => { const x = N.PRICES['PAM-03']; return x.m + x.d; });
  ok(C.q.piles > 4 && Math.abs(C.cost - C.q.piles * pr) < 1 && C.q.airMax > 30, `C: ${C.q.piles} polių × ${pr} € = ${Math.round(C.cost)} €, oro tarpas iki ${Math.round(C.q.airMax)} cm`);
  ok(R.options.filter((o) => o.cheapest).length === 1, `pažymėtas vienas pigiausias (${R.cheapest})`);

  await openRelief();
  const txt = await pg.evaluate(() => document.body.textContent);
  ok(/Sklypo paruošimas – pasiūlymai/.test(txt) && /Išlyginti aikštelę su atraminėmis sienutėmis/.test(txt) && /Cokolinis aukštas/.test(txt) && /Aukšti pamatai/.test(txt), 'skydelyje trys pasiūlymai su pavadinimais');
  await pg.click('[data-prep="C"]'); await pg.waitForTimeout(700);
  let st = await pg.evaluate(() => ({ f: N.App.p.exterior.foundation, t: !!N.App.p.site.talus, prep: N.App.p.site.prep }));
  ok(st.f === 'PAM-03' && st.prep === 'C', `„Pritaikyti“ C: pamatai ${st.f}, prep ${st.prep}`);
  await openRelief();
  ok(await pg.evaluate(() => !!document.querySelector('[data-prep="C"]') && document.querySelector('[data-prep="C"]').textContent.trim() === 'Pasirinkta'), 'C pažymėtas „Pasirinkta“');
  await pg.click('[data-prep="A"]'); await pg.waitForTimeout(700);
  st = await pg.evaluate(() => ({ f: N.App.p.exterior.foundation, t: !!N.App.p.site.talus, prep: N.App.p.site.prep }));
  ok(st.f === 'PAM-01' && st.t === false && st.prep === 'A', `„Pritaikyti“ A: pamatai ${st.f}, šlaitai ${st.t}`);
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(500);
  ok((await pg.evaluate(() => N.App.p.exterior.foundation)) === 'PAM-03', 'vienas atšaukimas grąžina ankstesnį pasirinkimą');

  ok(errs.length === 0, 'be klaidų konsolėje' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  if (fails.length) { console.log('\nAPLINKA PARUOŠIMAS: KRITO ' + fails.length); process.exit(1); }
  console.log('\nAPLINKA PARUOŠIMAS: OK (A lyginimas + sienelės, B cokolinis aukštas, C poliai – kiekiai ir kainos, pritaikymas, atšaukimas)');
});
