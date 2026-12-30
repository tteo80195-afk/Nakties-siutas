#!/usr/bin/env node
/* P (e1230, 2 užd.): atidarymas ARTEFAKTO sąlygomis – savininkas matė pilką ekraną 6–20 s, o vietinis p-krovimas rodė 3 s.
   Imituojama claude.ai: programa – kitos kilmės <iframe sandbox> viduje, failai siunčiami BE suspaudimo ir su gzip (abu variantai – kaip siunčia tikras serveris, iš čia nematyti),
   bendra 10 Mb/s linija, 150 ms delsa kiekvienai užklausai, window.claude saugykla atsako po 1,5 s, tuščia talpykla.
   Ribos: „Kraunama…“ ≤ 0,5 s po HTML atsiuntimo pradžios; pradžios ekranas matomas ≤ 3 s, veikia ≤ 3 s (gzip); sulėtintas procesorius (4×) ≤ 8 s; šablonas nupieštas ≤ 5 s, o iki tol matomas užrašas.
   Laikai – naršyklės kadrų (PerformanceObserver paint / element), ne JS laikmačių (kol statoma scena, langas užimtas ir laikmatis rodytų per vėlai).
   APP_KROV=<aplankas> – matuoti jau surinktą; TIK=gzip,cpu,… – tik nurodyti atvejai; KADRAI=<aplankas> – ekrano nuotraukos kas 250 ms */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), os = require('os');
const L = require('./kokybe/lib.js'), R = L.checker('p-krovimas-artefaktas');
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Bendra linija: visi atsakymai dalijasi tą patį pralaidumą (po gabalėlį paeiliui), kiekvienas pradedamas po delsos. */
function linija(bps) {
  const Q = []; let on = false, t = 0;
  const step = async () => {
    if (on) return; on = true; t = Math.max(t, performance.now());
    while (Q.length) { const x = Q.shift(), n = Math.min(16384, x.b.length - x.i); x.s.write(x.b.subarray(x.i, x.i + n)); x.i += n; if (x.i < x.b.length) Q.push(x); else x.s.end(); t += n * 8000 / bps; const d = t - performance.now(); if (d > 4) await wait(d); }
    on = false;
  };
  return (s, b) => { if (!b.length) return s.end(); Q.push({ s, b, i: 0 }); step(); };
}
function serveris(dir, gz, tinklas) {
  const Z = new Map(), siusti = linija(10e6);
  return http.createServer(async (q, s) => {
    let p = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
    if (tinklas.on) await wait(150);
    if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); }
    const e = path.extname(p), h = { 'Content-Type': T[e] || 'application/octet-stream', 'Cache-Control': 'no-store' }; let b = Z.get(p);
    if (!b) { b = fs.readFileSync(p); if (gz && /\.(js|css|html|json)$/.test(p)) b = zlib.gzipSync(b); Z.set(p, b); }
    if (gz && /\.(js|css|html|json)$/.test(p)) h['Content-Encoding'] = 'gzip';
    s.writeHead(200, h); if (!tinklas.on) return s.end(b); siusti(s, b);
  }).listen(0);
}
const REMAS = (u) => `<!DOCTYPE html><html><body style="margin:0;background:#f0eee6"><iframe id="a" src="${u}" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" style="border:0;width:100vw;height:100vh;display:block"></iframe></body></html>`;
async function matuoti(b, dir, o) {
  const tinklas = { on: true }, srv = serveris(dir, o.gz, tinklas), url = `http://localhost:${srv.address().port}/`, rem = http.createServer((q, s) => { s.writeHead(200, { 'Content-Type': 'text/html' }); s.end(REMAS(url)); }).listen(0);
  const cx = await b.newContext({ viewport: { width: o.w || 1440, height: o.h || 900 } }), pg = await cx.newPage(), c = await cx.newCDPSession(pg), err = [];
  pg.on('pageerror', (e) => err.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|ERR_|GL Driver|swiftshader/i.test(m.text())) err.push(m.text().slice(0, 200)); });
  await pg.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await pg.addInitScript(() => {
    if (window === top) return;
    const D = {}, W = (v) => new Promise((r) => setTimeout(() => r(v), 1500)), doc = (k) => ({ exists: k in D, id: k, data: () => D[k], metadata: {} });
    const col = { get: () => W(0).then(() => ({ docs: Object.keys(D).map(doc), metadata: {} })), doc: (k) => ({ get: () => W(0).then(() => doc(k)), set: (v) => W(0).then(() => { D[k] = v; }), delete: () => W(0).then(() => { delete D[k]; }) }) };
    window.claude = { use: (k) => W(k === 'db' ? { collection: () => col } : k === 'user' ? { id: () => W('u1') } : null) };
    window.__lt = []; try { new PerformanceObserver((l) => l.getEntries().forEach((e) => __lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ entryTypes: ['longtask'] }); } catch (e) { /* nėra */ }
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { const x = e.element; if (!x) return; const t = e.renderTime || e.startTime; if (!window.__paint && x.closest('#start')) window.__paint = t; })).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { const t = e.renderTime || e.startTime; if (e.identifier === 'pk' && !window.__krauna) window.__krauna = t; if (e.identifier === 'v3load' && !window.__uzr) window.__uzr = t; })).observe({ type: 'element', buffered: true });
    const f = () => { const s = document.getElementById('start'), h = s && !s.hidden && [...s.querySelectorAll('.us-home button, .us-bar button')].find((x) => x.offsetParent), k = document.getElementById('pk'); if (h && h.getBoundingClientRect().width > 0 && window.N && N.App && !k) { if (!window.__dom) window.__dom = performance.now(); requestAnimationFrame(() => setTimeout(() => { window.__start = performance.now(); }, 0)); } else setTimeout(f, 15); }; f();
  });
  if (o.cpu) await c.send('Emulation.setCPUThrottlingRate', { rate: o.cpu });
  await pg.goto(`http://localhost:${rem.address().port}/`, { waitUntil: 'commit' });
  let kadr = !!process.env.KADRAI; const kd = kadr && path.join(process.env.KADRAI, o.k), t0 = Date.now(); if (kadr) fs.mkdirSync(kd, { recursive: true });
  const fotk = (async () => { while (kadr) { const t = Date.now() - t0; try { fs.writeFileSync(path.join(kd, String(t).padStart(6, '0') + '.jpg'), await pg.screenshot({ type: 'jpeg', quality: 50, timeout: 60000 })); } catch (e) { break; } await wait(250); } })();
  let fr; for (let i = 0; i < 400 && !(fr = pg.frames().find((f) => f.url().startsWith(url))); i++) await wait(25);
  if (o.anksti) { await fr.locator('#start [data-act="templates"]').first().click({ timeout: 20000 }); err.push(...(await fr.evaluate(() => (document.getElementById('pk') ? [] : ['ankstyvas paspaudimas: programa jau buvo atsiųsta'])))); }
  await fr.waitForFunction(() => window.__start && window.__paint, null, { timeout: 90000, polling: 50 });
  const r = await fr.evaluate(() => { const n = performance.getEntriesByType('navigation')[0], j = performance.getEntriesByType('resource').filter((x) => /\.js/.test(x.name) && x.startTime < __dom); return { html: Math.round(n.responseStart), fcp: Math.round((performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime || 0), krauna: Math.round(window.__krauna || 0), start: Math.round(__paint), dom: Math.round(__dom), reag: Math.round(__start), js: Math.round(Math.max(0, ...j.map((x) => x.responseEnd))), kb: Math.round(j.reduce((s, x) => s + x.encodedBodySize, 0) / 1e3), lt: __lt.filter((x) => x[0] < __start) }; });
  if (o.anksti) { r.anksti = await fr.waitForFunction(() => document.getElementById('start').dataset.view === 'templates' && document.querySelectorAll('#start [data-tpl]').length > 100, null, { timeout: 15000 }).then(() => true, () => false); }
  // šablonas – tikru paspaudimu iškart, kai pradžios ekranas matomas
  if (o.sabl) {
    await fr.locator('#start [data-act="templates"]').first().click({ timeout: 60000 });
    await fr.evaluate(() => { document.addEventListener('click', () => { window.__klik = performance.now(); }, true); });
    await fr.locator('#start [data-tpl="seimos-100"] button, #start [data-tpl="seimos-100"]').first().click({ timeout: 60000, position: { x: 30, y: 30 } }).catch((e) => err.push('šablono paspaudimas: ' + e.message.slice(0, 120)));
    // namas matomas – nupieštas juodraštinis arba tikras kadras (a-pbr.js) IR nuimtas užrašas; laikas nuo paspaudimo
    const s = await fr.evaluate(() => new Promise((res) => {
      const t0 = window.__klik, o = { uzr: 0 }, el = document.getElementById('v3load');
      const f = () => { const dt = performance.now() - t0, a = N.App, v = a.v3, off = el.classList.contains('off');
        if (!o.t && off && a.p && v && v.ctx && v.ctx.p === a.p && (v._draftAt > t0 || (!v._compiling && !v.dirty))) o.t = Math.round(dt);
        if (o.t && !v._compiling && !v.dirty) { o.uzr = window.__uzr ? Math.round(window.__uzr - t0) : 0; o.g = Math.round(dt); return res(o); }
        if (dt > 60000) return res(Object.assign({ t: 60000, g: 60000 }, o)); setTimeout(f, 20); }; f();
    }));
    r.galut = s.g;
    r.sabl = s.t; r.uzr = s.uzr;
    if (process.env.KADRAI) await pg.screenshot({ path: path.join(process.env.KADRAI, o.k + '-sablonas.png') });
  }
  kadr = false; await fotk; await cx.close(); srv.close(); rem.close(); r.err = err; return r;
}
module.exports = { matuoti, serveris };
if (require.main === module) (async () => {
  let dir = process.env.APP_KROV; const savas = !dir;
  if (savas) { dir = path.join(os.tmpdir(), 'namas-dist-' + process.pid); require('../tools/surinkti.js').surinkti(L.APP, dir); }
  if (!process.env.TIK) { const k = require('child_process').spawnSync(process.execPath, [path.join(__dirname, '../tools/pradzia.js'), '--check'], { encoding: 'utf8' }); R.chk(k.status === 0, 'statinė pradžia index.html sutampa su programos', 'P', (k.stdout + k.stderr).slice(0, 200)); }
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const A = [{ k: 'gzip', gz: true, sabl: true, veikia: 3000 }, { k: 'be-gzip', gz: false, anksti: true, veikia: 9000 }, { k: 'cpu4', gz: true, cpu: 4, veikia: 8000 }, { k: 'telefonas', gz: true, w: 390, h: 844, veikia: 3000 }].filter((a) => !process.env.TIK || process.env.TIK.split(',').includes(a.k));
  await matuoti(b, dir, { gz: true, k: 'apsilimas' }); // naršyklės ir serverio apšilimas – nevertinama
  for (const a of A) {
    const M = []; for (let i = 0; i < (a.cpu ? 1 : 3); i++) M.push(await matuoti(b, dir, a));
    const med = (f) => M.map(f).sort((x, y) => x - y)[M.length >> 1], m = (k) => med((x) => x[k] || 0), er = M.flatMap((x) => x.err);
    console.log(`${a.k}: HTML ${m('html')} · pirmas vaizdas ${m('fcp')} · „Kraunama…“ ${m('krauna')} · scenarijai atsiųsti ${m('js')} (${m('kb')} kB) · pradžia matoma ${m('start')} · VEIKIA ${m('dom')} · reaguoja ${m('reag')} ms${a.sabl ? ` · šablonas matomas ${m('sabl')} ms, užrašas po ${m('uzr')} ms, galutinis vaizdas ${m('galut')} ms` : ''}`);
    console.log('   ilgos užduotys: ' + M[0].lt.map((x) => x.join('+')).join(' '));
    const k = med((x) => (x.krauna || 1e6) - x.html);
    R.chk(k <= 500, `${a.k}: „Kraunama…“ matoma ≤ 0,5 s po HTML (${k > 1e5 ? 'nėra' : k + ' ms'})`, 'P');
    R.chk(m('start') <= 3000, `${a.k}: pradžios ekranas matomas ≤ 3 s (${m('start')} ms)`, 'P');
    R.chk(m('reag') <= a.veikia, `${a.k}: pradžios ekranas veikia ≤ ${a.veikia / 1000} s (${m('reag')} ms)`, 'P');
    if (a.anksti) R.chk(M.every((x) => x.anksti), `${a.k}: paspaudus dar siunčiant, pasirinkimas įvykdomas programai pasileidus`, 'P');
    if (a.sabl) { R.chk(m('sabl') <= 5000, `${a.k}: šablonas matomas ≤ 5 s nuo paspaudimo (${m('sabl')} ms)`, 'P'); R.chk(m('uzr') > 0 && m('uzr') <= 500, `${a.k}: kol namo nėra, matomas užrašas (po ${m('uzr')} ms)`, 'P'); }
    R.chk(!er.length, `${a.k}: konsolėje 0 klaidų`, 'P', er.slice(0, 3).join(' | '));
  }
  await b.close(); if (savas) fs.rmSync(dir, { recursive: true, force: true }); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
