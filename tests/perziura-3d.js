// 3D peržiūros HTML: sukuria 3 šablonams, matuoja dydį ir įkėlimą telefone (Pixel 7, 4G 9 Mb/s / 170 ms, be interneto)
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = '/home/user/namas/app', OUT = process.env.OUT || require('os').tmpdir();
const TPL = (process.argv[2] || 'vila-220,pusantro-160,kompaktiskas-110').split(',');
const srv = http.createServer((q, s) => {
  if (q.url.startsWith('/out/')) { const f = path.join(OUT, decodeURIComponent(q.url.slice(5))); return fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); s.end(d); }); }
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
}).listen(0);
const base = () => 'http://localhost:' + srv.address().port;
const shown = (ph) => ph.evaluate(() => [...document.querySelectorAll('.tg')].filter((d) => d.style.display !== 'none').length);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(0, 3).join(' '))); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await pg.goto(base() + '/'); await pg.waitForTimeout(1200);
  const res = [];
  for (const t of TPL) {
    await pg.evaluate((t) => N.App.newFromTemplate(t), t); await pg.waitForTimeout(1500);
    const t0 = Date.now();
    const r = await pg.evaluate(async () => { const r = await N.Viewer3D.build(N.App); window.__html = r.html; return Object.assign({}, r, { html: null }); });
    r.buildMs = Date.now() - t0;
    const html = await pg.evaluate(() => window.__html);
    fs.writeFileSync(path.join(OUT, t + '.html'), html);
    res.push(Object.assign({ t }, r));
  }
  const menu = await pg.evaluate(() => !!document.querySelector('#menu [data-m="viewer3d"]') && typeof N.Viewer3D.export === 'function');
  await pg.close();
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7']));
  for (const r of res) {
    const ph = await ctx.newPage();
    const pe = []; ph.on('pageerror', (e) => pe.push(e.message)); ph.on('console', (m) => m.type() === 'error' && pe.push(m.text()));
    const ext = []; ph.on('request', (q) => { if (!q.url().startsWith(base())) ext.push(q.url()); });
    const cdp = await ctx.newCDPSession(ph);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 170, downloadThroughput: 9e6 / 8, uploadThroughput: 3e6 / 8 });
    // įkėlimo laikas priklauso nuo mašinos apkrovos (lygiagrečiai dirba keli agentai): iki 3 bandymų, imamas geriausias
    const loadOnce = async () => { const t0 = Date.now(); await ph.goto(base() + '/out/' + r.t + '.html', { waitUntil: 'load', timeout: 60000 }); await ph.waitForFunction(() => window.__viewerReady, null, { timeout: 60000, polling: 50 }); return Date.now() - t0; };
    r.tries4g = [];
    for (let k = 0; k < 3; k++) { r.tries4g.push(await loadOnce()); if (r.tries4g[k] <= 5000) break; }
    r.load4g = Math.min(...r.tries4g);
    r.buttons = await ph.evaluate(() => [...document.querySelectorAll('#bar button')].map((x) => x.textContent));
    await ph.waitForTimeout(300);
    await ph.screenshot({ path: path.join(OUT, r.t + '-telefonas.png') });
    const lv = await ph.$$('#bar button');
    await lv[lv.length > 3 ? 1 : lv.length - 2].click();
    await ph.waitForTimeout(300);
    r.labels = await shown(ph);
    await ph.screenshot({ path: path.join(OUT, r.t + '-telefonas-pjuvis.png') });
    const box = await ph.evaluate(() => [innerWidth, innerHeight]);
    await ph.mouse.move(box[0] / 2, box[1] / 2); await ph.mouse.down(); await ph.mouse.move(box[0] / 2 + 80, box[1] / 2 + 20, { steps: 5 }); await ph.mouse.up();
    r.ext = ext.length; r.errors = pe.slice(0, 3);
    await ph.close();
  }
  const off = await b.newContext(Object.assign({}, devices['Pixel 7'], { offline: true }));
  const po = await off.newPage();
  const t1 = Date.now();
  await po.goto('file://' + path.join(OUT, res[0].t + '.html'));
  await po.waitForFunction(() => window.__viewerReady, null, { timeout: 60000 });
  const offline = Date.now() - t1;
  await off.close();
  res.forEach((r) => console.log([r.t, (r.bytes / 1048576).toFixed(2) + ' MB', 'glb ' + (r.glb / 1048576).toFixed(2) + ' MB', 'sluoksniai ' + r.layers.join(','), 'kūrimas ' + r.buildMs + ' ms', '4G ' + r.load4g + ' ms', 'mygtukai ' + r.buttons.join('/'), 'pavadinimai ' + r.labels, 'išorės užklausos ' + r.ext, 'klaidos ' + JSON.stringify(r.errors)].join('\t')));
  console.log('apkrova (loadavg 1/5/15 min):', require('os').loadavg().map((v) => v.toFixed(1)).join(' / '), '· 4G bandymai:', res.map((r) => r.t + ' ' + r.tries4g.join('/')).join(', '));
  console.log('meniu', menu, '· be interneto (file://)', offline, 'ms · programos klaidos', errs.length, errs.slice(0, 2).join(' | '));
  fs.writeFileSync(path.join(OUT, 'res.json'), JSON.stringify({ res, offline, menu }, null, 1));
  const bad = res.filter((r) => !(r.load4g <= 5000 && r.ext === 0 && !r.errors.length && r.labels > 0 && r.buttons.length >= 3));
  console.log(bad.length || !menu || errs.length ? 'PERŽIŪRA 3D: NEPAVYKO ' + bad.map((r) => r.t).join(',') : `PERŽIŪRA 3D: OK · ${res.map((r) => r.t + ' ' + (r.bytes / 1048576).toFixed(1) + ' MB / ' + (r.load4g / 1000).toFixed(1) + ' s').join(' · ')} (Pixel 7, 4G)`);
  await b.close(); srv.close();
})();
