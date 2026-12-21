/* VARIANTAI: pasirinkimo skydelis (app/variantai-katalogas.html, js/variantai-ui.js) naršyklėje, listen(0):
   kategorijos, kainos lygio / stiliaus / kainos / paieškos filtrai (skaičiai = N.Variantai), detalė su vaizdu, „Pasirinkti“, „Išvalyti filtrus“,
   nėra naršyklės klaidų. Paleidimas: node tests/variantai-ui.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), root = path.join(R, 'app');
const MIME = { '.js': 'text/javascript', '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.css': 'text/css' };
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const p = path.join(u.startsWith('/data/') ? R : root, u);
  if (!p.startsWith(R)) { s.writeHead(403); return s.end(); }
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
}).listen(0);
let bad = 0;
const ok = (c, m, info) => { if (!c) { bad++; console.log('KLAIDA: ' + m + (info == null ? '' : ' ' + JSON.stringify(info).slice(0, 400))); } };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  pg.on('response', (r) => { if (r.status() === 404) errs.push('404 ' + r.url()); });
  // baze '../data/katalogas/' nuo /variantai-katalogas.html → /../data… naršyklė normalizuoja į /data/katalogas/
  await pg.goto('http://localhost:' + srv.address().port + '/variantai-katalogas.html?kategorija=durys');
  await pg.waitForSelector('.vk-kort', { timeout: 20000 });
  const n = () => pg.evaluate(() => +document.querySelector('.vk-viso').textContent);
  const kort = () => pg.locator('.vk-kort').count();
  const exp = (f) => pg.evaluate((f) => N.Variantai.filter('durys', Object.assign({ unikalus: true }, f)).length, f);
  const total = await exp({});
  ok(await n() === total && total > 100, 'durys: rasta = ' + total, await n());
  ok(await kort() === Math.min(48, total), 'kortelių skaičius = min(48, rasta)', await kort());
  ok(await pg.locator('.vk-tabs button').count() >= 14, 'kategorijų mygtukų ≥ 14');
  /* kainos lygis */
  await pg.click('button[data-lygis="1"]');
  ok(await n() === await exp({ lygis: 1 }), 'lygis 1: rasta atitinka filtrą');
  ok(await pg.getAttribute('button[data-lygis="1"]', 'aria-pressed') === 'true', 'lygio mygtukas paspaustas');
  /* kaina nuo–iki */
  await pg.fill('input[aria-label="Kaina iki, €"]', '300'); await pg.press('input[aria-label="Kaina iki, €"]', 'Tab');
  ok(await n() === await exp({ lygis: 1, max: 300 }), 'lygis 1 + kaina iki 300 €');
  const maxKaina = await pg.evaluate(() => Math.max(...[...document.querySelectorAll('.vk-kaina')].map((e) => parseFloat(e.textContent.replace(',', '.'))).filter((x) => !isNaN(x))));
  ok(maxKaina <= 300, 'kortelėse nėra kainų virš 300 €', maxKaina);
  /* stilius */
  const stBtn = pg.locator('button[data-stilius]:not([disabled])').first();
  const stKey = await stBtn.getAttribute('data-stilius');
  await stBtn.click();
  ok(await n() === await exp({ lygis: 1, max: 300, stiliai: [stKey] }), 'stilius ' + stKey);
  /* išvalyti */
  await pg.click('button.vk-valyti');
  ok(await n() === total, 'išvalius filtrus – vėl ' + total, await n());
  /* paieška */
  await pg.fill('input[aria-label="Paieška"]', 'garažo'); await pg.press('input[aria-label="Paieška"]', 'Tab');
  const qn = await exp({ q: 'garažo' });
  ok(qn > 0 && await n() === qn, 'paieška „garažo“: ' + qn);
  /* detalė ir pasirinkimas */
  await pg.locator('.vk-kort').first().click();
  await pg.waitForSelector('.vk-det:not([hidden]) .vk-vaizdas canvas', { timeout: 10000 });
  ok(/Kaina/.test(await pg.locator('.vk-det').innerText()), 'detalėje rodoma kaina');
  await pg.click('text=Pasirinkti šį variantą');
  ok(/^Pasirinkta: /.test(await pg.locator('#pasirinkta').innerText()), 'onPick iškviestas');
  await pg.click('.vk-det >> text=Uždaryti');
  ok(await pg.locator('.vk-det').isHidden(), 'detalė užsidaro');
  /* kita kategorija: langai (3D detalė) */
  await pg.click('.vk-tabs button[data-kat="langai"]');
  await pg.waitForSelector('.vk-kort');
  ok(await n() === await pg.evaluate(() => N.Variantai.filter('langai', { unikalus: true }).length), 'langai: rasta');
  await pg.locator('.vk-kort').first().click();
  await pg.waitForSelector('.vk-det:not([hidden]) .vk-vaizdas canvas');
  /* „rodyti daugiau“ */
  await pg.click('.vk-tabs button[data-kat="sviestuvai"]');
  await pg.waitForSelector('.vk-kort');
  await pg.click('.vk-daugiau');
  ok(await kort() === 96, 'rodyti daugiau: 96 kortelės', await kort());
  ok(errs.length === 0, 'naršyklės klaidos', errs.slice(0, 3));
  await pg.screenshot({ path: process.env.OUT ? path.join(process.env.OUT, 'variantai-ui.png') : '/tmp/variantai-ui.png' }).catch(() => {});
  await b.close(); srv.close();
  console.log(bad ? 'VARIANTAI UI: ' + bad + ' klaidų' : 'VARIANTAI UI: OK');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('KLAIDA: ' + e.stack); process.exit(1); });
