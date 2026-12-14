/* KatGfx miniatiūros Web Worker'iuose (app/js/katgfx/worker.js + K.thumbAsync core.js'e):
   1) worker'io vaizdas = sinchroninis vaizdas (10 prekių iš skirtingų kategorijų, pikselių maišos kodas);
   2) atšauktos (dar neišsiųstos) užklausos nepiešiamos – worker'io piešimų skaitliukas;
   3) 100 000 prekių, ritinimas per 20 pozicijų: pagrindinės gijos ilgos užduotys (PerformanceObserver 'longtask' > 50 ms) –
      worker'iai (tikslas ≤ 2, max < 120 ms) ir palyginimui sinchroninė eilė (K.workers.enabled = false);
   4) talpykla neviršija K.cache.max; klaidų nėra.
   Paleidimas: node tests/katgfx-worker.js   (serveris listen(0), šaknis – repozitorija) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.csv': 'text/csv; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root)) { s.writeHead(403); return s.end(); } fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
let ok = 0, bad = 0;
const chk = (c, m, info) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m, info == null ? '' : JSON.stringify(info).slice(0, 900)); } };

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|404|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/app/katalogas-grafika.html');
  await pg.waitForFunction(() => window.N && N.KatGfx && N.KatGfx.grid && N.KatGfx.grid.ready, null, { timeout: 30000 });

  // telkinys paleidžiamas tingiai – palaukiame, kol worker'iai praneš „ready“
  const P0 = await pg.evaluate(async () => {
    const K = N.KatGfx; await K.thumbAsync(K.grid.items[0], 64).catch(() => {});
    for (let t = 0; t < 100 && !(K.workers.pool.length && K.workers.pool.every((s) => s.ready)); t++) await new Promise((f) => setTimeout(f, 50));
    return { supported: K.workers.supported(), n: K.workers.pool.length, ready: K.workers.pool.filter((s) => s.ready).length, cats: K.workers.cats ? [...K.workers.cats] : [], main: K.registered(), hc: navigator.hardwareConcurrency };
  });
  chk(P0.supported && P0.n >= 1 && P0.n <= 4 && P0.ready === P0.n, `worker'ių telkinys: ${P0.n} (hardwareConcurrency ${P0.hc}), visi paruošti`, P0);
  chk(P0.main.every((c) => P0.cats.includes(c)), `worker'yje užregistruoti visi generatoriai (${P0.cats.length}: ${P0.cats.join(', ')})`, P0);

  // 1) worker = sinchroninis
  const E = await pg.evaluate(async () => {
    const K = N.KatGfx, e0 = N.errors.length, seen = new Set(), pick = [];
    for (const it of K.grid.items) if (!seen.has(it.cat) && pick.length < 10) { seen.add(it.cat); pick.push(it); }
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d', { willReadFrequently: true });
    const hash = (img) => { x.clearRect(0, 0, 128, 128); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, 128, 128).data; let h = 2166136261 >>> 0; for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); } return h >>> 0; };
    const out = [];
    K.cache.clear();
    const s0 = Object.assign({}, K.workers.stats);
    for (const it of pick) {
      const sync = hash(K.drawThumb(it, 128));
      const bmp = await K.thumbAsync(it, 128);
      out.push({ id: it.id, cat: it.cat, sync, wk: hash(bmp), isBmp: bmp instanceof ImageBitmap });
    }
    const s1 = K.workers.stats;
    return { out, posted: s1.posted - s0.posted, fallback: s1.fallback - s0.fallback, errs: N.errors.slice(e0) };
  });
  const same = E.out.filter((r) => r.sync === r.wk);
  chk(E.out.length === 10 && same.length === 10 && E.out.every((r) => r.isBmp), `worker'io vaizdas = sinchroninis: ${same.length}/10 (${E.out.map((r) => r.cat).join(', ')})`, E.out.filter((r) => r.sync !== r.wk));
  chk(E.posted === 10 && E.fallback === 0 && !E.errs.length, `visi 10 nupiešti worker'yje (išsiųsta ${E.posted}, pagrindinėje gijoje ${E.fallback})`, E);

  // 100 000 prekių
  await pg.evaluate(() => N.KatGfx.grid.generate(100000));
  await pg.waitForTimeout(300);

  // 2) atšaukimas: 300 užklausų, 250 iš karto atšaukiama → worker'iai nupiešia tik 50
  const C = await pg.evaluate(async () => {
    const K = N.KatGfx, A = K.grid.items; K.cache.clear();
    const s0 = Object.assign({}, K.workers.stats), ps = [];
    for (let i = 0; i < 300; i++) ps.push(K.thumbAsync(A[60000 + i * 7], 128));
    let rejected = 0; ps.slice(50).forEach((p) => p.catch(() => rejected++));
    ps.slice(50).forEach((p) => p.cancel());
    await Promise.all(ps.slice(0, 50));
    await new Promise((f) => setTimeout(f, 100));
    const s1 = Object.assign({}, K.workers.stats);
    // vykdomos užklausos atšaukimas: 120 užklausų, po 40 ms visos atšaukiamos
    const qs = []; for (let i = 0; i < 120; i++) qs.push(K.thumbAsync(A[70000 + i * 11], 128));
    await new Promise((f) => setTimeout(f, 40));
    qs.forEach((p) => p.cancel());
    for (let t = 0; t < 100 && K.thumbAsync.pending(); t++) await new Promise((f) => setTimeout(f, 20));
    const s2 = Object.assign({}, K.workers.stats);
    return { posted: s1.posted - s0.posted, drawn: s1.drawn - s0.drawn, cq: s1.cancelledQueued - s0.cancelledQueued, rejected,
      b: { posted: s2.posted - s1.posted, drawn: s2.drawn - s1.drawn, cq: s2.cancelledQueued - s1.cancelledQueued, cf: s2.cancelledInFlight - s1.cancelledInFlight, skip: s2.skippedInWorker - s1.skippedInWorker }, pending: K.thumbAsync.pending() };
  });
  chk(C.posted === 50 && C.drawn === 50 && C.cq === 250 && C.rejected === 250, `atšauktos neišsiųstos užklausos nepiešiamos: 300 − 250 atšauktų → worker'iai nupiešė ${C.drawn}`, C);
  chk(C.b.drawn < 120 && C.b.drawn <= C.b.posted && C.pending === 0, `atšaukus po 40 ms: nupiešta ${C.b.drawn} iš 120 (atšaukta eilėje ${C.b.cq}, vykdomų ${C.b.cf}, worker'is praleido ${C.b.skip}); eilė tuščia`, C.b);

  // 3) ilgos užduotys ritinant per 20 pozicijų (pirma – ar 'longtask' stebėjimas veikia: dirbtinė 80 ms užduotis)
  const LT0 = await pg.evaluate(() => new Promise((f) => { const lt = []; const ob = new PerformanceObserver((l) => l.getEntries().forEach((e) => lt.push(e.duration))); ob.observe({ type: 'longtask' });
    setTimeout(() => { const t = performance.now(); while (performance.now() - t < 80); setTimeout(() => { ob.disconnect(); f(lt); }, 200); }, 50); }));
  chk(LT0.length >= 1 && LT0[0] >= 75, `'longtask' stebėjimas veikia (dirbtinė 80 ms užduotis → ${LT0.map((v) => v.toFixed(0)).join(', ')} ms)`, LT0);
  const scrollRun = (useWorkers, shift) => pg.evaluate(async ([useWorkers, shift]) => {
    const K = N.KatGfx, s = document.getElementById('kg-scroll');
    K.workers.enabled = useWorkers; K.cache.clear();
    s.scrollTop = 0; await new Promise((f) => setTimeout(f, 300));
    const lt = []; const ob = new PerformanceObserver((l) => l.getEntries().forEach((e) => lt.push(e.duration))); ob.observe({ type: 'longtask' });
    // kadrų tarpai (rAF): ilgas užduotis < 50 ms longtask nerodo, bet jos vis tiek stabdo kadrus
    const gaps = []; let lastF = performance.now(), on = true; const fr = (t) => { gaps.push(t - lastF); lastF = t; if (on) requestAnimationFrame(fr); }; requestAnimationFrame(fr);
    const r = s.getBoundingClientRect(), max = s.scrollHeight - s.clientHeight, waits = [];
    const vis = () => [...document.querySelectorAll('.kg-cell')].filter((e) => e.style.display !== 'none' && e.dataset.id && (() => { const q = e.getBoundingClientRect(); return q.bottom > r.top && q.top < r.bottom; })());
    const s0 = Object.assign({}, K.workers.stats), t0 = performance.now();
    for (let k = 0; k < 20; k++) {
      s.scrollTop = Math.round(max * ((k * 7 + shift) % 20 + 0.5) / 20);
      const ts = performance.now();
      for (;;) { await new Promise((f) => setTimeout(f, 16)); const v = vis(); if (v.length && v.every((e) => e.dataset.lod === 'full')) break; if (performance.now() - ts > 6000) break; }
      waits.push(performance.now() - ts);
    }
    await new Promise((f) => setTimeout(f, 200));
    ob.disconnect(); on = false;
    const s1 = K.workers.stats;
    K.workers.enabled = true;
    return { gapMax: Math.max(...gaps), gap33: gaps.filter((g) => g > 33).length, frames: gaps.length, n: lt.length, max: lt.length ? Math.max(...lt) : 0, sum: lt.reduce((a, v) => a + v, 0), total: performance.now() - t0, waitAvg: waits.reduce((a, v) => a + v, 0) / waits.length, waitMax: Math.max(...waits),
      posted: s1.posted - s0.posted, fallback: s1.fallback - s0.fallback, cache: K.cache.size, cmax: K.cache.max };
  }, [useWorkers, shift]);
  const Wk = await scrollRun(true, 0);
  const Sy = await scrollRun(false, 3);
  console.log(`  worker'iai: ilgų užduočių ${Wk.n}, max ${Wk.max.toFixed(0)} ms, suma ${Wk.sum.toFixed(0)} ms; vaizdai pilni vid. ${Wk.waitAvg.toFixed(0)} ms (max ${Wk.waitMax.toFixed(0)}); kadrų > 33 ms ${Wk.gap33}/${Wk.frames}, ilgiausias kadras ${Wk.gapMax.toFixed(0)} ms; išsiųsta ${Wk.posted}, pagr. gijoje ${Wk.fallback}`);
  console.log(`  sinchroninė eilė: ilgų užduočių ${Sy.n}, max ${Sy.max.toFixed(0)} ms, suma ${Sy.sum.toFixed(0)} ms; vaizdai pilni vid. ${Sy.waitAvg.toFixed(0)} ms (max ${Sy.waitMax.toFixed(0)}); kadrų > 33 ms ${Sy.gap33}/${Sy.frames}, ilgiausias kadras ${Sy.gapMax.toFixed(0)} ms; pagr. gijoje ${Sy.fallback}`);
  chk(Wk.posted > 100 && Wk.fallback === 0, `ritinant miniatiūros piešiamos worker'iuose (${Wk.posted})`, Wk);
  chk(Wk.n <= 2 && Wk.max < 120, `100 000 prekių, 20 pozicijų: ilgų užduočių ${Wk.n} ≤ 2, max ${Wk.max.toFixed(0)} < 120 ms (sinchroninė eilė: ${Sy.n}, max ${Sy.max.toFixed(0)} ms)`, { Wk, Sy });
  chk(Wk.waitMax < 6000 && Sy.fallback > 0, `visos 20 pozicijų užsipildė (worker'iai max ${Wk.waitMax.toFixed(0)} ms); atsarginis kelias (K.queue) veikia`, { Wk, Sy });
  chk(Wk.cache <= Wk.cmax && Sy.cache <= Sy.cmax, `talpykla ${Math.max(Wk.cache, Sy.cache)} ≤ K.cache.max ${Wk.cmax}`);

  const NE = await pg.evaluate(() => N.errors.length);
  chk(!errs.length && !NE, 'konsolėje ir N.errors klaidų nėra', errs);
  await b.close(); srv.close();
  console.log(`KATGFX WORKER: ${ok} ✓, ${bad} ✗ (worker'iai: ${Wk.n} ilgų užd., max ${Wk.max.toFixed(0)} ms; sinchroninė eilė: ${Sy.n}, max ${Sy.max.toFixed(0)} ms)`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(1); });
