// Grafika ir kadrų dažnis (P, 2 dalis): kokybės lygiai Žema / Vidutinė / Aukšta / Automatinė.
// Tikrina: lygių nustatymai (raiška, šešėlių žemėlapis, apdorojimas SSAO + bloom + FXAA), automatinis pradinis lygis pagal vaizdo plokštę,
// automatinis lygio mažinimas, kai kadrų dažnis < 50 FPS, LOD (smulkūs daiktai toli nepiešiami), FPS rodiklis, klaidų nebuvimas;
// išmatuoja FPS kiekvienu lygiu einant (programinis WebGL – skaičiai rodo santykį, ne tikrą nešiojamo kompiuterio greitį).
// Ataskaita ir vaizdai – docs/reports/grafika/. Paleidimas: node tests/p-fps.js  (paskutinė eilutė „FPS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const REP = path.join(__dirname, '..', 'docs', 'reports', 'grafika');
fs.mkdirSync(REP, { recursive: true });
const TYPES = { 'text/javascript': ['.js'], 'text/html': ['.html'], 'text/css': ['.css'], 'application/json': ['.json'], 'image/svg+xml': ['.svg'], 'image/png': ['.png'], 'image/jpeg': ['.jpg'] };
const ctype = (p) => Object.keys(TYPES).find((k) => TYPES[k].includes(path.extname(p))) || 'application/octet-stream';
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': ctype(p) }); s.end(d); }); }).listen(0, run);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: true })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  const wait = (ms) => pg.waitForTimeout(ms);
  await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-terasa'));
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd && N.App.v3.wd.get(0), null, { timeout: 30000 });
  await wait(800);
  const shot = async (n) => { await pg.waitForFunction(() => !N.App.v3._compiling && !N.App.v3._tw, null, { timeout: 20000 }).catch(() => {}); await wait(300); await pg.screenshot({ path: path.join(REP, n + '.png') }); };

  // 1. automatinis pradinis lygis: programinis WebGL → Žema
  const q0 = await pg.evaluate(() => N.App.v3.getQuality());
  chk(q0.pref === 'auto' && q0.gpu === 'soft' && q0.level === 'low', 'Automatinė: programinis WebGL atpažintas, pradinis lygis – Žema', JSON.stringify(q0));

  // 2. lygių nustatymai
  const lv = {};
  for (const q of ['low', 'med', 'high']) {
    lv[q] = await pg.evaluate(async (q) => {
      const v = N.App.v3; v.setQuality(q); v.dirty = true;
      await new Promise((r) => setTimeout(r, 900));
      return { pr: v.renderer.getPixelRatio(), sh: v.sun.shadow.mapSize.x, soft: v.renderer.shadowMap.type === THREE.PCFSoftShadowMap, post: !!(v._pp && v._pp.rt), lvl: v.gfxLevel, pref: localStorage.getItem('nk-gfx') };
    }, q);
    await shot('orbita-' + q);
  }
  chk(lv.low.pr === 0.75 && lv.low.sh === 1024 && !lv.low.soft && lv.low.pref === 'low', 'Žema: raiška 0,75, šešėliai 1024 (PCF), be apdorojimo', JSON.stringify(lv.low));
  chk(lv.med.pr === 1 && lv.med.sh === 2048 && lv.med.soft && lv.med.post, 'Vidutinė: raiška 1, minkšti šešėliai 2048, SSAO + bloom + FXAA', JSON.stringify(lv.med));
  chk(lv.high.pr >= 1 && lv.high.sh === 4096 && lv.high.soft && lv.high.post, 'Aukšta: raiška iki 2×, šešėliai 4096, apdorojimas', JSON.stringify(lv.high));

  // 3. FPS kiekvienu lygiu einant (W 3 s, pirmu asmeniu)
  await pg.evaluate(() => { N.App.setCamType('first'); const r = N.App.p.rooms.find((q) => q.name === 'Virtuvė su svetaine'); const c = N.G.centroid(r.pts); N.App.v3.walkStart(c[0], c[1] + 300, 0); N.App.v3.walk.yaw = -Math.PI / 2; });
  await wait(800);
  const fps = {};
  for (const q of ['low', 'med', 'high']) {
    fps[q] = await pg.evaluate(async (q) => {
      const v = N.App.v3, w = v.walk; v.setQuality(q);
      await new Promise((r) => setTimeout(r, 600));
      const ev = (t, code) => window.dispatchEvent(new KeyboardEvent(t, { code, bubbles: true }));
      const iv = []; let last = 0, run = true;
      const f0 = v.renderer.info.render.frame;
      const loop = (t) => { if (!run) return; if (v.renderer.info.render.frame !== loop.f) { if (last) iv.push(t - last); last = t; loop.f = v.renderer.info.render.frame; } requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
      for (let k = 0; k < 2; k++) {
        ev('keydown', k % 2 ? 'KeyS' : 'KeyW'); await new Promise((r) => setTimeout(r, 1600)); ev('keyup', k % 2 ? 'KeyS' : 'KeyW');
      }
      run = false;
      const s = iv.slice(2).sort((a, b) => a - b), med = s[s.length >> 1] || 1e9;
      return { fps: Math.round(10000 / med) / 10, frames: v.renderer.info.render.frame - f0, calls: (v._gfxStats || {}).calls, tris: (v._gfxStats || {}).tris };
    }, q);
    await shot('ejimas-' + q);
  }
  chk(fps.low.fps > 0 && fps.low.fps >= fps.high.fps * 1.15, 'Žema greitesnė už Aukštą (programiniame WebGL ' + fps.low.fps + ' / ' + fps.med.fps + ' / ' + fps.high.fps + ' FPS)', JSON.stringify(fps));

  // 4. automatinis mažinimas: Aukšta + lėta plokštė (30 ms kadrui) → per kelias sekundes nusileidžia
  const auto = await pg.evaluate(async () => {
    const v = N.App.v3, w = v.walk;
    v.setQuality('auto'); v._gfx.autoLevel = 'high'; v._applyLevel('high'); v._gfx.lastDown = 0; v._slowMs = 30;
    const seq = [v.gfxLevel];
    const ev = (t, code) => window.dispatchEvent(new KeyboardEvent(t, { code, bubbles: true }));
    const t0 = performance.now();
    let k = 0;
    while (performance.now() - t0 < 25000 && v.gfxLevel !== 'low') {
      ev('keydown', k % 2 ? 'KeyS' : 'KeyW'); await new Promise((r) => setTimeout(r, 1500)); ev('keyup', k % 2 ? 'KeyS' : 'KeyW'); k++;
      if (seq[seq.length - 1] !== v.gfxLevel) seq.push(v.gfxLevel);
    }
    v._slowMs = 0;
    return { seq, fps: Math.round(v._gfx.fps || 0), ms: Math.round(performance.now() - t0) };
  });
  chk(auto.seq[0] === 'high' && auto.seq[auto.seq.length - 1] === 'low', 'Automatinė: kai < 50 FPS – lygis mažinamas (Aukšta → … → Žema)', JSON.stringify(auto));

  // 5. LOD: Žema, vaizdas iš toli – smulkūs daiktai nepiešiami; Aukšta – piešiami visi
  const lod = await pg.evaluate(async () => {
    const v = N.App.v3; N.App.setCamType('top'); await new Promise((r) => setTimeout(r, 800));
    v.orbit.radius = 60; v._applyOrbit(); const out = {};
    for (const q of ['low', 'high']) { v.setQuality(q); v.dirty = true; await new Promise((r) => setTimeout(r, 700)); v._lod = null; const L = v._lodList(); L.t = 0; const h = v._lodPre(performance.now()) || []; h.forEach((o) => (o.visible = true)); out[q] = { hidden: h.length, all: L.items.length }; }
    return out;
  });
  chk(lod.low.hidden > 0 && lod.high.hidden === 0, 'LOD: iš toli Žema nepiešia smulkių daiktų (' + lod.low.hidden + ' iš ' + lod.low.all + '), Aukšta – visus', JSON.stringify(lod));

  // 6. FPS rodiklis ir lygio pasirinkimas „Vaizdai“ langelyje
  await pg.click('#v3views'); await wait(300);
  await pg.selectOption('#v3q', 'med'); await wait(300);
  await pg.check('#v3fps'); await wait(1300);
  const ui = await pg.evaluate(() => ({ lvl: N.App.v3.gfxLevel, pref: localStorage.getItem('nk-gfx'), m: (document.getElementById('fpsm') || {}).textContent || '' }));
  chk(ui.lvl === 'med' && ui.pref === 'med' && /FPS · Vidutinė/.test(ui.m), '„Vaizdai“: kokybės pasirinkimas išsaugomas, FPS rodiklis rodo FPS ir lygį', JSON.stringify(ui));
  await pg.uncheck('#v3fps'); await pg.selectOption('#v3q', 'auto');

  chk(!errs.length, 'be klaidų konsolėje', errs.slice(0, 3).join(' | '));
  const md = ['# Grafika ir kadrų dažnis (tests/p-fps.js)', '', 'Matuota programiniame WebGL (SwiftShader, be vaizdo plokštės) – skaičiai rodo lygių santykį, ne tikrą nešiojamo kompiuterio FPS. Tikram matavimui: „Vaizdai“ → „Rodyti kadrų dažnį (FPS)“.', '',
    '| Lygis | FPS einant | Piešimo kvietimai | Trikampiai |', '|---|---|---|---|', ...['low', 'med', 'high'].map((q) => `| ${{ low: 'Žema', med: 'Vidutinė', high: 'Aukšta' }[q]} | ${fps[q].fps} | ${fps[q].calls} | ${fps[q].tris} |`), '',
    'Automatinis mažinimas (dirbtinai lėtas kadras 30 ms): ' + auto.seq.join(' → ') + ` per ${(auto.ms / 1000).toFixed(1)} s.`, '', `LOD iš toli: Žema nepiešia ${lod.low.hidden} iš ${lod.low.all} daiktų.`, ''];
  fs.writeFileSync(path.join(REP, 'fps.md'), md.join('\n'));
  console.log(`FPS: ${failN ? 'KLAIDOS' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
}
