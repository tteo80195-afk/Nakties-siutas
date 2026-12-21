// FABLE-A: krovimo greitis (Kritikas sonnet 33: pradžios ekranas ~13 s pilkas, „Pradėti nuo šablono“ > 40 s pilka).
// Matuojama lėtame kompiuteryje (CPU lėtinimas ×4, CDP Emulation.setCPUThrottlingRate) ir SU PASENUSIOMIS šablonų kainomis
// (blogiausias atvejis: kortelių kainos perskaičiuojamos fone):
//   (1) pradžios ekranas matomas ≤ 3 s;
//   (2) po pradžios ekrano pagrindinė gija laisva: per 4 s ilgų užduočių (> 50 ms) suma ≤ 400 ms (anksčiau – ištisai užimta šablonų kainomis);
//   (3) paspaudus „Pradėti nuo šablono“ kortelės matomos ≤ 3 s;
//   (4) fone skaičiuojamos tik matomos kortelės (ne visi 311 šablonų) ir matomos kainas gauna;
//   (5) iš anksto apskaičiuotos kainos (p-sablonai-kainos.js) galioja – be lėtinimo kortelės iškart su kainomis.
// Naudojimas: node tests/fable-a-krovimas.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const APP = process.env.APP_ROOT || path.join(__dirname, '..', 'app');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m, x || ''); } };
const LIMIT = 3000, RATE = +process.env.CPU_RATE || 4;

async function run(b, port, stale) {
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  const cdp = await pg.context().newCDPSession(pg);
  if (stale) await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  await pg.addInitScript((stale) => {
    window._lt = [];
    try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window._lt.push([e.startTime, e.duration]))).observe({ entryTypes: ['longtask'] }); } catch (e) {}
    // pradžios ekranas „matomas“: #start atidengtas ir jame yra „Pradėti nuo šablono“ → artimiausias nupieštas kadras
    // (MutationObserver + requestAnimationFrame; laikmačio apklausa vėluotų dėl vėlesnių ilgų užduočių ir matuotų ne tai)
    const seen = () => {
      const s = document.getElementById('start');
      if (window._tDom || !s || s.hidden || !s.querySelector('[data-act="templates"]')) return;
      window._tDom = performance.now();
      if (stale && window.N && N.TPL_PRICES) N.TPL_PRICES.key = 'pasenes'; // blogiausias atvejis: visos kortelės be kainų
      requestAnimationFrame(() => { window._tStart = performance.now(); });
    };
    new MutationObserver(seen).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  }, stale);
  await pg.goto(`http://localhost:${port}/`, { timeout: 120000, waitUntil: 'commit' });
  await pg.waitForFunction(() => window._tStart, null, { timeout: 120000, polling: 50 });
  const tStart = await pg.evaluate(() => Math.round(window._tStart));
  await pg.waitForFunction(() => document.querySelectorAll('#start [data-tpl]').length > 100, null, { timeout: 60000, polling: 50 }); // kortelės sukuriamos po pirmo kadro
  if (stale) await pg.evaluate(() => N.App.renderStart()); // kortelės – jau su pasenusiu raktu (be kainų)
  await pg.evaluate(() => { window._lt = []; window._t1 = performance.now(); });
  await pg.waitForTimeout(4000);
  const idle = await pg.evaluate(() => ({ lt: Math.round(window._lt.filter((x) => x[0] > window._t1 + 300).reduce((s, x) => s + x[1], 0)), max: Math.round(Math.max(0, ...window._lt.filter((x) => x[0] > window._t1 + 300).map((x) => x[1]))), tpp: document.querySelectorAll('#start [data-tpl] [data-tpp]').length, cards: document.querySelectorAll('#start [data-tpl]').length }));
  const c0 = Date.now();
  await pg.evaluate(() => { window._t2 = performance.now(); document.querySelector('#start [data-act="templates"]').click(); });
  await pg.waitForFunction(() => { const c = document.querySelector('#start [data-tpl]'); if (!c || c.offsetParent === null) return false; const r = c.getBoundingClientRect(); return r.width > 20 && r.height > 20; }, null, { timeout: 120000, polling: 30 });
  const tGal = await pg.evaluate(() => Math.round(performance.now() - window._t2));
  const wall = Date.now() - c0;
  await pg.waitForTimeout(stale ? 6000 : 800);
  const g = await pg.evaluate(() => {
    const H = innerHeight, cards = [...document.querySelectorAll('#start [data-tpl]')];
    const vis = cards.filter((c) => { const r = c.getBoundingClientRect(); return r.bottom > 0 && r.top < H; });
    return { cards: cards.length, vis: vis.length, visPriced: vis.filter((c) => !c.querySelector('[data-tpp]') && /\d/.test((c.querySelector('.tp') || {}).textContent || '')).length, pending: cards.filter((c) => c.querySelector('[data-tpp]')).length };
  });
  await pg.close();
  return { tStart, idle, tGal, wall, g, errs };
}

(async () => {
  await new Promise((r) => srv.listen(0, r));
  const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  console.log(`Lėtas kompiuteris (CPU ×${RATE}), šablonų kainos pasenusios:`);
  const a = await run(b, port, true);
  chk(a.tStart <= LIMIT, `(1) pradžios ekranas matomas per ${a.tStart} ms (≤ ${LIMIT})`);
  chk(a.idle.tpp === a.idle.cards && a.idle.cards > 100, `kortelės be kainų (blogiausias atvejis): ${a.idle.tpp} / ${a.idle.cards}`);
  chk(a.idle.lt <= 400, `(2) po pradžios ekrano gija laisva: ilgų užduočių per 4 s ${a.idle.lt} ms (≤ 400), ilgiausia ${a.idle.max} ms`);
  chk(a.tGal <= LIMIT && a.wall <= LIMIT, `(3) „Pradėti nuo šablono“ – kortelės matomos per ${a.tGal} ms (≤ ${LIMIT})`);
  chk(a.g.visPriced >= 1 && a.g.pending >= a.g.cards - a.g.vis - 12, `(4) fone skaičiuojamos tik matomos kortelės: su kaina ${a.g.visPriced} / ${a.g.vis} matomų, nepaliestų ${a.g.pending} / ${a.g.cards}`, JSON.stringify(a.g));
  chk(!a.errs.length, 'be pageerror', a.errs.slice(0, 2).join(' | '));
  console.log('Įprastas kompiuteris, kainos iš p-sablonai-kainos.js:');
  const n = await run(b, port, false);
  chk(n.tStart <= LIMIT && n.tGal <= LIMIT, `pradžia ${n.tStart} ms, galerija ${n.tGal} ms (≤ ${LIMIT})`);
  chk(n.g.pending === 0 && n.g.visPriced === n.g.vis, `(5) iš anksto apskaičiuotos kainos galioja: kortelių be kainos ${n.g.pending} / ${n.g.cards} (pasenus – node tools/sablonai-kainos.js)`, JSON.stringify(n.g));
  console.log(`FABLE-A KROVIMAS: ${bad ? 'KLAIDA' : 'OK'} ${ok}/${ok + bad} · pradžia ${a.tStart} ms, galerija ${a.tGal} ms (CPU ×${RATE})`);
  await b.close(); srv.close();
  process.exit(bad ? 1 : 0);
})();
