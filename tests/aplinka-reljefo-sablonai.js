/* Aplinka (L): reljefo šablonai paveikslėliais (lygus, šlaitas, kalva, dauba, terasos) + aukščių skirtumo slankiklis + kryptis.
   Tikri paspaudimai skydelyje „Reljefas“: kortelės su SVG, slankiklis ir skaičius (m), krypties rodyklės; aukštis plane = nustatytas skirtumas;
   namas visada ant −0,45; terasos – lygūs ruožai; vienas atšaukimas grąžina ankstesnį skirtumą.
   Paleidimas: node tests/aplinka-reljefo-sablonai.js */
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
  await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-xt],[data-extab],.xtab,[data-tab]')].find((x) => x.textContent.trim() === 'Reljefas'); e && e.click(); });
  await pg.waitForTimeout(500);

  const st = () => pg.evaluate(() => {
    const p = N.App.p, T = N.Terrain, S = T.siteOf(p), H = T.houseRect(p), R = p.site.relief || null;
    const z = (x, y) => Math.round(T.natural(p, x, y));
    const mid = [(H.x0 + H.x1) / 2, (H.y0 + H.y1) / 2];
    return { R, n: (p.site.points || []).length, house: z(mid[0], mid[1]), L: z(S.x + 5, mid[1]), Rt: z(S.x + S.w - 5, mid[1]), Tp: z(mid[0], S.y + 5), Bt: z(mid[0], S.y + S.d - 5), C: z(S.x + 5, S.y + 5), S,
      flatRuns: (() => { const out = []; let last = null; for (let y = S.y; y <= S.y + S.d; y += 25) { const v = z(S.x + 40, y); if (last == null || Math.abs(v - last) > 1) out.push(v); last = v; } return out; })(),
      zs: (p.site.points || []).map((q) => q.z) };
  });
  const cards = await pg.evaluate(() => [...document.querySelectorAll('.rl-card')].filter((e) => e.offsetParent).map((e) => ({ k: e.dataset.sslope, svg: !!e.querySelector('svg path'), t: e.textContent.trim() })));
  ok(cards.length === 5 && cards.every((c) => c.svg), 'penkios kortelės su SVG paveikslėliais: ' + cards.map((c) => c.t).join(', '));
  ok(['flat', 'slope', 'hill', 'bowl', 'terraces'].every((k) => cards.some((c) => c.k === k)), 'kortelės: lygus, šlaitas, kalva, dauba, terasos');

  // šlaitas: tikras paspaudimas, numatytasis 1,5 m į apačią
  await pg.click('.rl-card[data-sslope="slope"]'); await pg.waitForTimeout(400);
  let s = await st();
  ok(s.R && s.R.key === 'slope' && s.R.dz === 150 && s.R.dir === 180 && s.n > 0, `šlaitas: relief ${JSON.stringify(s.R)}, ${s.n} taškų`);
  ok(Math.abs(s.house + 45) <= 5, `namas ant −0,45 (${s.house} cm)`);
  ok(s.Tp - s.Bt > 120 && s.Tp - s.Bt < 175, `viršus aukščiau apačios ~1,5 m (${s.Tp - s.Bt} cm)`);
  // slankiklis: 2,5 m (tikras 'input' + 'change')
  await pg.evaluate(() => { const r = document.getElementById('f-rdz'); r.value = '250'; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); });
  await pg.waitForTimeout(400);
  s = await st();
  ok(s.R.dz === 250 && s.Tp - s.Bt > 200 && s.Tp - s.Bt < 290, `slankiklis 2,5 m: skirtumas plane ${s.Tp - s.Bt} cm`);
  const numShown = await pg.evaluate(() => document.getElementById('f-rdzn') && document.getElementById('f-rdzn').value);
  ok(numShown === '2.5', 'skaičiaus laukas rodo 2,5 m');
  // skaičius metrais
  await pg.evaluate(() => { const r = document.getElementById('f-rdzn'); r.value = '1.0'; r.dispatchEvent(new Event('change', { bubbles: true })); });
  await pg.waitForTimeout(400);
  s = await st();
  ok(s.R.dz === 100, `įvestas 1,0 m → dz ${s.R.dz}`);
  // vienas atšaukimas grąžina 2,5 m
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(400);
  s = await st();
  ok(s.R && s.R.dz === 250, `atšaukimas grąžino ${s.R && s.R.dz} cm`);
  // kryptis: į dešinę (90°)
  await pg.evaluate(() => { const e = [...document.querySelectorAll('.t-chip,.chip')]; }); // (tuščia – skydelis perpieštas po atšaukimo)
  await pg.click('.rl-dirs [data-rdir="90"]'); await pg.waitForTimeout(400);
  s = await st();
  ok(s.R.dir === 90 && s.L - s.Rt > 200, `kryptis → : kairė aukščiau dešinės ${s.L - s.Rt} cm, namas ${s.house}`);

  // kalva ir dauba
  await pg.click('.rl-card[data-sslope="hill"]'); await pg.waitForTimeout(400);
  s = await st();
  ok(s.R.key === 'hill' && s.house >= s.C + 100 && Math.abs(s.house + 45) <= 5, `kalva: namas ${s.house}, kampas ${s.C}`);
  ok(!(await pg.$('.rl-dirs')), 'kalvai krypties nėra');
  await pg.click('.rl-card[data-sslope="bowl"]'); await pg.waitForTimeout(400);
  s = await st();
  ok(s.R.key === 'bowl' && s.C >= s.house + 60 && Math.abs(s.house + 45) <= 5, `dauba: namas ${s.house}, kampas ${s.C} (aukščiau)`);

  // terasos: lygūs ruožai, laiptelių nuolydžiai, namas −0,45
  await pg.click('.rl-card[data-sslope="terraces"]'); await pg.waitForTimeout(400);
  s = await st();
  const levels = [...new Set(s.flatRuns.map((v) => Math.round(v / 5) * 5))];
  ok(s.R.key === 'terraces' && levels.length >= 3, `terasos: ${levels.length} lygių ruožų (${levels.join(', ')})`);
  ok(Math.abs(s.house + 45) <= 5, `terasos: namas ant −0,45 (${s.house})`);
  const disabled = await pg.evaluate(() => [...document.querySelectorAll('.rl-dirs button:disabled')].map((e) => e.dataset.rdir).sort().join(','));
  ok(disabled === '135,225,315,45', 'terasoms įstrižos kryptys išjungtos (' + disabled + ')');
  await pg.click('.rl-dirs [data-rdir="270"]'); await pg.waitForTimeout(400);
  s = await st();
  ok(s.R.dir === 270 && s.Rt - s.L > 100, `terasos į kairę: dešinė aukščiau (${s.Rt - s.L} cm)`);

  // lygus
  await pg.click('.rl-card[data-sslope="flat"]'); await pg.waitForTimeout(400);
  s = await st();
  ok(s.n === 0 && !s.R, 'lygus: taškų nėra');

  // ranka pridėtas taškas – šablonas nebegalioja
  await pg.click('.rl-card[data-sslope="slope"]'); await pg.waitForTimeout(300);
  await pg.evaluate(() => { const pt = N.App.p.site.points[0]; N.App.select({ kind: 'epoint', id: pt.id }); N.App.p.site.points[0].z += 10; N.App.p.site.slope = 'custom'; delete N.App.p.site.relief; N.App.commit(); });
  await pg.waitForTimeout(300);
  ok(!(await st()).R, 'rankinis taškas: relief išjungtas');

  ok(errs.length === 0, 'be klaidų konsolėje' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  if (fails.length) { console.log('\nAPLINKA RELJEFO ŠABLONAI: KRITO ' + fails.length); process.exit(1); }
  console.log('\nAPLINKA RELJEFO ŠABLONAI: OK (5 kortelių su SVG, slankiklis ir skaičius, kryptis, terasos, kalva, dauba, atšaukimas)');
});
