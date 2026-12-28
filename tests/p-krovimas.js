#!/usr/bin/env node
/* P: krovimo laikas – pradžios ekranas ≤ 3 s, kai 10 Mb/s, 150 ms delsa, gzip, tuščia talpykla (e1228 riba).
   Surenka programą kaip skelbimui (tools/surinkti.js) ir matuoja 3 kartus; vertinama mediana. Matuoti neapkrautoje mašinoje.
   (1) nupieštas pradžios ekranas ≤ 3 s (atskirai rodoma, kada gija laisva reaguoti); (2) surinkta programa atidaro šabloną, konsolėje 0 klaidų; (3) šriftai nekraunami blokuojančiai.
   APP_KROV=<aplankas> – matuoti kitą (pvz. nesurinktą app/) */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), os = require('os');
const L = require('./kokybe/lib.js'), R = L.checker('p-krovimas');
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
(async () => {
  let dir = process.env.APP_KROV;
  if (!dir) { dir = path.join(os.tmpdir(), 'namas-dist-' + process.pid); require('../tools/surinkti.js').surinkti(L.APP, dir); }
  const Z = new Map(), srv = http.createServer((q, s) => {
    let p = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
    if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); }
    const e = path.extname(p), h = { 'Content-Type': T[e] || 'application/octet-stream' };
    if (/\.(js|css|html|json)$/.test(p)) { if (!Z.has(p)) Z.set(p, zlib.gzipSync(fs.readFileSync(p))); h['Content-Encoding'] = 'gzip'; s.writeHead(200, h); return s.end(Z.get(p)); }
    s.writeHead(200, h); fs.createReadStream(p).pipe(s);
  }).listen(0);
  const url = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), laikai = [], reak = [], err = []; let info = null;
  for (let i = 0; i < 4; i++) { // pirmas – serverio gzip talpyklai, nevertinamas
    const cx = await b.newContext({ viewport: { width: 1440, height: 900 } }), pg = await cx.newPage(), c = await cx.newCDPSession(pg);
    pg.on('pageerror', (e) => err.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|ERR_|GL Driver|swiftshader/i.test(m.text())) err.push(m.text().slice(0, 200)); });
    await pg.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await c.send('Network.enable'); await c.send('Network.setCacheDisabled', { cacheDisabled: true });
    await c.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 10e6 / 8, uploadThroughput: 10e6 / 8 });
    /* Nupiešimo laikas – iš naršyklės (largest-contentful-paint įrašas elementui #start viduje), ne iš JS laikmačio: jis nepriklauso nuo to, kuo po to užimta gija.
       Reakcija – kada pagrindinė gija pirmą kartą laisva po nupiešimo (rAF + užduotis); šioje mašinoje WebGL piešia procesorius, todėl tai blogiausias atvejis. */
    await pg.addInitScript(() => {
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!window.__paint && e.element && e.element.closest('#start')) window.__paint = e.renderTime || e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true });
      const f = () => { const s = document.getElementById('start'), h = s && !s.hidden && s.querySelector('.us-home button'); if (h && h.getBoundingClientRect().width > 0 && window.N && N.App) requestAnimationFrame(() => setTimeout(() => { window.__start = performance.now(); }, 0)); else setTimeout(f, 15); }; f();
    });
    await pg.goto(url, { waitUntil: 'commit' }); await pg.waitForFunction(() => window.__start && window.__paint, null, { timeout: 60000, polling: 50 });
    const o = await pg.evaluate(() => ({ t: Math.round(__paint), re: Math.round(__start), n: performance.getEntriesByType('resource').length, dl: Math.round(Math.max(...performance.getEntriesByType('resource').filter((r) => r.initiatorType !== 'fetch' && /\.js/.test(r.name)).map((r) => r.responseEnd))), fcp: Math.round((performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime || 0), block: [...document.querySelectorAll('link[rel=stylesheet]')].filter((l) => !l.href.startsWith(location.origin) && l.media !== 'print' && l.media !== 'all').length }));
    if (i) { laikai.push(o.t); reak.push(o.re); } info = o;
    if (i === 3) {
      await c.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
      await pg.evaluate(() => N.App.newFromTemplate('seimos-100'));
      const ok = await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.ctx.p === N.App.p && !N.App.v3._busy, null, { timeout: 60000 }).then(() => true, () => false);
      R.chk(ok && !err.length, '(2) surinkta programa atidaro šabloną, konsolėje 0 klaidų', 'P', err.slice(0, 3).join(' | '));
    }
    await cx.close();
  }
  const m = laikai.slice().sort((x, y) => x - y)[1];
  console.log(`pradžios ekranas: ${laikai.join(' / ')} ms (mediana ${m}); reaguoja ${reak.join(' / ')} ms; užklausų ${info.n}, scenarijai atsiųsti ${info.dl} ms, pirmas vaizdas ${info.fcp} ms`);
  R.chk(m <= 3000, `(1) pradžios ekranas ≤ 3 s: ${m} ms`, 'P');
  R.chk(info.block === 0, '(3) išoriniai šriftai nekraunami blokuojančiai', 'P', info.block);
  await b.close(); srv.close(); if (!process.env.APP_KROV) fs.rmSync(dir, { recursive: true, force: true }); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
