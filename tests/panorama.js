/* 360° panoramos ir virtuali ekskursija (parts3d/d3-pano.js, app/js/pano-ui.js).
 * Tikrinama: siūlės ties kubo kraštais (šviesumo šuolis per siūlę vs. kaimyniniai taškai ir sienelių vidurys),
 * laikas vienai panoramai (4096 ir 8192, jei leidžia vaizdo plokštė), XMP GPano žymos (savas baitų skaitytuvas + exiftool, jei yra),
 * „Kokybiškas“ režimas (C1 kelių spindulių sekimas), ekskursija 3 šablonuose: perėjimas spaudžiant durų rodyklę,
 * mažojo plano žymeklis, eksportuotas HTML (dydis, atsidarymas be interneto, perėjimas jame).
 * Paleidimas: OUT=/kelias node tests/panorama.js   (PHASES=seam,big,pt,tour – pasirinktinai)
 */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..', 'app');
const OUT = process.env.OUT || path.join(__dirname, 'out-panorama');
fs.mkdirSync(OUT, { recursive: true });
let PORT = +(process.env.PORT || 0); // 0 – laisvas prievadas (lygiagretūs testai nesusiduria)
const PHASES = (process.env.PHASES || 'seam,big,pt,tour').split(',');
const TPLS = (process.env.TPLS || 'seimos-100,dviaukstis-180,vila-220').split(',');
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
}).listen(PORT, () => { PORT = srv.address().port; });
const fails = [];
const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FAIL ') + msg); if (!cond) fails.push(msg); };
const save = (name, url) => { const f = path.join(OUT, name); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); return f; };

/** Siūlių matavimas puslapyje: šviesumo (0–255) šuolis per siūlę, palyginti su gretimais taškais ir su sienelės viduriu. */
const SEAMS = async (url) => {
  const img = await new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = url; });
  const W = img.width, H = img.height;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, W, H).data;
  const L = (x, y) => { x = ((x % W) + W) % W; const i = (y * W + x) * 4; return 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; };
  const y0 = Math.round(H * (0.5 - 35 / 180)), y1 = Math.round(H * (0.5 + 35 / 180));
  // vertikalios siūlės (šoninės sienelės): u = 1/8, 3/8, 5/8, 7/8; kontrolė – sienelių viduriai u = 0, 1/4, 1/2, 3/4
  const vcol = (u) => {
    const xs = Math.round(u * W);
    let cr = 0, nb = 0, n = 0, worst = 0, blk = 0, bn = 0;
    for (let y = y0; y < y1; y++) {
      const a = Math.abs(L(xs - 1, y) - L(xs, y)), b = (Math.abs(L(xs - 2, y) - L(xs - 1, y)) + Math.abs(L(xs, y) - L(xs + 1, y))) / 2;
      cr += a; nb += b; n++; blk += a - b; bn++;
      if (bn === 32) { worst = Math.max(worst, blk / bn); blk = 0; bn = 0; }
    }
    return { cross: cr / n, neigh: nb / n, worst32: worst };
  };
  // horizontalios (lenktos) siūlės tarp šoninių ir viršutinės / apatinės sienelės: plotis φ, aukštis atan(max(|sin|,|cos|))
  const hseam = (top, ctrl) => {
    let cr = 0, nb = 0, n = 0;
    for (let x = 0; x < W; x++) {
      const lon = (x / W - 0.5) * 2 * Math.PI;
      const m = ((lon % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2);
      if (Math.abs(m - Math.PI / 4) < 0.06) continue; // kampai – kelių siūlių sankirta
      let lat = Math.atan(Math.max(Math.abs(Math.sin(lon)), Math.abs(Math.cos(lon))));
      if (ctrl) lat -= 12 * Math.PI / 180; // kontrolė – 12° žemiau / aukščiau siūlės
      const yb = Math.round(H * (0.5 - (top ? lat : -lat) / Math.PI));
      const a = Math.abs(L(x, yb - 1) - L(x, yb)), b = (Math.abs(L(x, yb - 2) - L(x, yb - 1)) + Math.abs(L(x, yb) - L(x, yb + 1))) / 2;
      cr += a; nb += b; n++;
    }
    return { cross: cr / n, neigh: nb / n };
  };
  const avg = (arr, k) => arr.reduce((s, x) => s + x[k], 0) / arr.length;
  const vs = [0.125, 0.375, 0.625, 0.875].map(vcol), vc = [0.0625, 0.3125, 0.5625, 0.8125].map(vcol);
  const ht = hseam(true), hb = hseam(false), htc = hseam(true, true), hbc = hseam(false, true);
  // apvyniojimas u = 0 / 1 (kairys ir dešinys kraštai turi sutapti)
  let wrap = 0, wnb = 0, wn = 0;
  for (let y = y0; y < y1; y++) { wrap += Math.abs(L(W - 1, y) - L(0, y)); wnb += (Math.abs(L(W - 2, y) - L(W - 1, y)) + Math.abs(L(0, y) - L(1, y))) / 2; wn++; }
  return {
    W, H,
    side: { cross: avg(vs, 'cross'), neigh: avg(vs, 'neigh'), worst32: Math.max(...vs.map((x) => x.worst32)) },
    sideCtrl: { cross: avg(vc, 'cross'), neigh: avg(vc, 'neigh'), worst32: Math.max(...vc.map((x) => x.worst32)) },
    top: ht, topCtrl: htc, bottom: hb, bottomCtrl: hbc, wrap: wrap / wn, wrapNeigh: wnb / wn,
  };
};

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = [];
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  await pg.goto(`http://localhost:${PORT}/`);
  await pg.waitForTimeout(2500);
  const open = (tpl) => pg.evaluate(async (tpl) => { N.App.newFromTemplate(tpl); await new Promise((r) => setTimeout(r, 2500)); return N.App.p.rooms.length; }, tpl);
  const report = { seams: {}, times: {}, tours: {} };
  const fmtS = (s) => `per siūlę ${s.cross.toFixed(2)}, šalia ${s.neigh.toFixed(2)} (šuolis ${(s.cross - s.neigh).toFixed(2)})`;
  const seamCheck = (name, s, lim) => {
    console.log(`  ${name}: šoninės ${fmtS(s.side)} | kontrolė ${fmtS(s.sideCtrl)} | blogiausias 32 eil. blokas ${s.side.worst32.toFixed(2)} (kontrolė ${s.sideCtrl.worst32.toFixed(2)})`);
    console.log(`  ${name}: viršus ${fmtS(s.top)} | kontrolė ${fmtS(s.topCtrl)}; apačia ${fmtS(s.bottom)} | kontrolė ${fmtS(s.bottomCtrl)}; apvyniojimas u=0/1 ${s.wrap.toFixed(2)} (šalia ${s.wrapNeigh.toFixed(2)})`);
    ok(s.side.cross - s.side.neigh < lim, `${name}: šoninių siūlių šuolis ${(s.side.cross - s.side.neigh).toFixed(2)} < ${lim} (0–255 šviesumo skalė)`);
    ok(s.top.cross - s.top.neigh < lim && s.bottom.cross - s.bottom.neigh < lim, `${name}: viršaus/apačios siūlių šuolis ${(s.top.cross - s.top.neigh).toFixed(2)} / ${(s.bottom.cross - s.bottom.neigh).toFixed(2)} < ${lim}`);
    ok(s.wrap - s.wrapNeigh < lim, `${name}: kairys ir dešinys kraštai sutampa (šuolis ${(s.wrap - s.wrapNeigh).toFixed(2)})`);
  };

  /* ---------- 1. Siūlės ir laikas: 4096×2048, greitas režimas ---------- */
  if (PHASES.includes('seam')) {
    await open('seimos-100');
    const r = await pg.evaluate(async () => {
      const v = N.App.v3, plan = N.Pano.tourPlan(N.App.p);
      const pn = plan.panos.find((x) => /svetain/i.test(x.name)) || plan.panos[0];
      const res = await v.renderPano360({ x: pn.x, y: pn.y, level: pn.level, w: 4096, frames: 16, look: pn.look });
      return { name: pn.name, ms: res.ms, w: res.w, h: res.h, face: res.face, url: res.url, size: res.bytes.length, max: v.panoMaxWidth(), g: N.Pano.readGPano(res.bytes), mode: v.mode, busy: v._busy };
    });
    const f = save('panorama-4096.jpg', r.url);
    console.log(`Panorama „${r.name}“ ${r.w}×${r.h}, sienelė ${r.face} px (su apsaugine juosta), ${(r.ms / 1000).toFixed(1)} s, ${(r.size / 1048576).toFixed(2)} MB; vaizdo plokštės riba ${r.max}`);
    report.times.fast4096 = r.ms;
    ok(r.w === 4096 && r.h === 2048, 'panorama 4096×2048 (2:1)');
    ok(r.mode === 'orbit' && !r.busy, '3D vaizdas grąžintas į ankstesnę būseną (orbit, ne užimtas)');
    const s = await pg.evaluate(SEAMS, r.url);
    report.seams.fast = s;
    seamCheck('Greitas 4096', s, 1.5);
    // GPano – savas skaitytuvas
    const G = r.g.gpano || {};
    ok(r.g.jpeg && r.g.xmpSegments === 1, 'JPG su vienu XMP (APP1) segmentu');
    ok(G.ProjectionType === 'equirectangular' && G.UsePanoramaViewer === 'True', 'GPano:ProjectionType = equirectangular, UsePanoramaViewer = True');
    ok(+G.FullPanoWidthPixels === 4096 && +G.FullPanoHeightPixels === 2048 && +G.CroppedAreaImageWidthPixels === 4096 && +G.CroppedAreaImageHeightPixels === 2048 && +G.CroppedAreaLeftPixels === 0 && +G.CroppedAreaTopPixels === 0, 'GPano matmenys sutampa su JPEG (SOF) matmenimis ' + r.g.w + '×' + r.g.h);
    // exiftool, jei įdiegtas
    let et = null;
    try { et = cp.execFileSync('exiftool', ['-j', '-XMP-GPano:all', f], { encoding: 'utf8' }); } catch (e) { et = null; }
    if (et) {
      const j = JSON.parse(et)[0];
      console.log('  exiftool:', JSON.stringify(j));
      ok(j.ProjectionType === 'equirectangular' && +j.FullPanoWidthPixels === 4096, 'exiftool atpažįsta GPano');
    } else console.log('  exiftool nerastas – GPano patikrintas savu baitų skaitytuvu (APP1 „http://ns.adobe.com/xap/1.0/“)');
    report.exiftool = !!et;
  }

  /* ---------- 2. 8192×4096, jei leidžia vaizdo plokštė ---------- */
  if (PHASES.includes('big')) {
    if (!PHASES.includes('seam')) await open('seimos-100');
    const r = await pg.evaluate(async () => {
      const v = N.App.v3, max = v.panoMaxWidth();
      if (max < 8192) return { max };
      const pn = N.Pano.tourPlan(N.App.p).panos[0];
      const res = await v.renderPano360({ x: pn.x, y: pn.y, level: pn.level, w: 8192, frames: 4 });
      return { max, ms: res.ms, w: res.w, h: res.h, size: res.bytes.length, g: N.Pano.readGPano(res.bytes).gpano, url: res.url };
    });
    if (r.max < 8192) console.log('8192×4096 – vaizdo plokštė neleidžia (riba ' + r.max + ')');
    else {
      save('panorama-8192.jpg', r.url);
      console.log(`8192×4096 (4 kadrai sienelei): ${(r.ms / 1000).toFixed(1)} s, ${(r.size / 1048576).toFixed(2)} MB`);
      report.times.fast8192 = r.ms;
      ok(r.w === 8192 && +r.g.FullPanoWidthPixels === 8192, '8192×4096 panorama su GPano');
    }
  }

  /* ---------- 3. „Kokybiškas“ (C1 kelių spindulių sekimas kiekvienai sienelei) ---------- */
  if (PHASES.includes('pt')) {
    await open('seimos-100');
    const r = await pg.evaluate(async () => {
      const v = N.App.v3;
      if (!v.canPathTrace()) return { na: true };
      await N.View3D.loadPathTracer();
      const pn = N.Pano.tourPlan(N.App.p).panos[0];
      const res = await v.renderPano360({ x: pn.x, y: pn.y, level: pn.level, w: 1024, quality: 'pt', maxSeconds: 900, maxSamples: 12, look: pn.look });
      return { ms: res.ms, w: res.w, url: res.url, samples: res.samples, q: res.quality, mode: v.mode };
    });
    if (r.na) console.log('Kokybiškas režimas negalimas (nėra WebGL2 / EXT_color_buffer_float)');
    else {
      save('panorama-kokybiskas-1024.jpg', r.url);
      console.log(`Kokybiškas 1024×512: ${(r.ms / 1000).toFixed(1)} s, mėginių iš viso (6 sienelės) ${r.samples}`);
      report.times.pt1024 = r.ms;
      ok(r.q === 'pt' && r.samples >= 6 * 12, 'kokybiškas režimas: kiekviena sienelė sekta spinduliais');
      const s = await pg.evaluate(SEAMS, r.url);
      report.seams.pt = s;
      seamCheck('Kokybiškas 1024', s, 4);
    }
  }

  /* ---------- 4. Ekskursija 3 šablonuose: rodyklės, perėjimas, planas, HTML ---------- */
  if (PHASES.includes('tour')) {
    // vartotojo kelias: 3D juostos mygtukas „360°“ → dialogas
    await open('seimos-100');
    const hasBtn = await pg.evaluate(() => { const b = document.querySelector('#v3pano'); if (b) b.click(); return !!b; });
    await pg.waitForTimeout(400);
    await pg.screenshot({ path: path.join(OUT, 'dialogas.png') });
    const dlg = await pg.evaluate(() => { const f = document.querySelector('#dlgf'); const t = f ? f.textContent : ''; document.querySelector('#dlg').close(); return { h: (f.querySelector('h2') || {}).textContent, tour: /Virtuali ekskursija/.test(t), one: /Viena panorama/.test(t), pt: !!f.querySelector('#pano-q option[value=pt]') }; });
    ok(hasBtn && dlg.h === '360° panorama' && dlg.tour && dlg.one, '3D juostoje mygtukas „360°“, dialoge – „Virtuali ekskursija“ ir „Viena panorama“' + (dlg.pt ? ' (+ „Kokybiškas“)' : ''));
    for (const tpl of TPLS) {
      await open(tpl);
      const t = await pg.evaluate(async () => {
        const v = N.App.v3;
        const tour = await v.renderTour({ w: 1024, frames: 2 });
        N.PanoUI.last = { pid: N.App.p.id, rev: N.App.p._rev, tour };
        N.PanoUI.open(tour);
        await new Promise((r) => setTimeout(r, 800));
        return { n: tour.panos.length, ms: tour.ms, per: tour.panos.map((x) => x.ms), names: tour.panos.map((x) => x.name + ' (' + x.hot.length + ')'), hot: tour.panos.reduce((s, x) => s + x.hot.length, 0), levels: tour.plan.length };
      });
      console.log(`${tpl}: ${t.n} panoramos (${t.levels} aukšt.), ${t.hot} durų rodyklės, ${(t.ms / 1000).toFixed(1)} s (1024×512, 2 kadrai) – ${t.names.join(', ')}`);
      ok(t.n >= 3 && t.hot >= 2, `${tpl}: ekskursijoje ≥ 3 kambariai ir durų rodyklės`);
      // pasukame vaizdą į pirmą rodyklę ir spaudžiame ją pele
      const step = (k) => pg.evaluate((k) => {
        const root = document.querySelector('.pano-ov .pv');
        const els = [...root.querySelectorAll('.pv-h')];
        const el = els[k % els.length];
        return { cur: N.PanoUI.viewer.cur(), to: el.dataset.to, i: +el.dataset.i, n: els.length };
      }, k);
      const tr = [];
      for (let k = 0; k < 3; k++) {
        const s0 = await step(k);
        // pasukti į rodyklę (yaw = atan2(dx, −dy))
        await pg.evaluate((s0) => {
          const api = N.PanoUI.viewer;
          const tour = N.PanoUI.last.tour, pn = tour.panos.find((x) => x.id === s0.cur), h = pn.hot[s0.i];
          api.view({ yaw: Math.atan2(h.x - pn.x, -(h.y - pn.y)), pitch: -0.15, fov: 75 });
        }, s0);
        await pg.waitForTimeout(200);
        const box = await pg.evaluate((i) => { const el = document.querySelector(`.pano-ov .pv-h[data-i="${i}"]`); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, vis: el.style.display !== 'none' }; }, s0.i);
        if (k === 0) await pg.screenshot({ path: path.join(OUT, `ekskursija-${tpl}.png`) });
        await pg.mouse.click(box.x, box.y);
        await pg.waitForTimeout(1300);
        const s1 = await pg.evaluate(() => {
          const ov = document.querySelector('.pano-ov .pv');
          const tour = N.PanoUI.last.tour, cur = ov.dataset.cur, pn = tour.panos.find((x) => x.id === cur);
          const me = ov.querySelector('.pv-me');
          return { cur, name: pn.name, title: ov.querySelector('.pv-t').textContent, me: me ? [+me.getAttribute('cx'), +me.getAttribute('cy')] : null, at: [pn.x, pn.y], chip: (ov.querySelector('.pv-rb.on') || {}).textContent || '', st: N.PanoUI.viewer.state() };
        });
        const good = box.vis && s1.cur === s0.to && s1.title === s1.name && s1.me && s1.me[0] === s1.at[0] && s1.me[1] === s1.at[1] && !s1.st.busy;
        tr.push(good);
        ok(good, `${tpl}: rodyklė ${k + 1} („${s0.to}“) → kambarys „${s1.name}“, pavadinimas ir plano žymeklis (${s1.me}) atnaujinti`);
      }
      report.tours[tpl] = { n: t.n, hot: t.hot, ms: t.ms, transitions: tr.filter(Boolean).length + '/3' };
      await pg.screenshot({ path: path.join(OUT, `ekskursija-${tpl}-po.png`) });
      // HTML eksportas
      const ex = await pg.evaluate(async () => { const html = await N.PanoUI.exportHtml(N.PanoUI.last.tour); return { html, size: new TextEncoder().encode(html).length }; });
      const hf = path.join(OUT, `ekskursija-${tpl}.html`);
      fs.writeFileSync(hf, ex.html);
      report.tours[tpl].htmlSmall = ex.size;
      await pg.evaluate(() => N.PanoUI.close());
    }
    // pilnos raiškos ekskursija (4096, 8 kadrai) – HTML dydis ir atidarymas be interneto, mobiliame ekrane
    await open('seimos-100');
    const big = await pg.evaluate(async () => {
      const tour = await N.App.v3.renderTour({ w: 4096, frames: 8 });
      N.PanoUI.last = { pid: N.App.p.id, rev: N.App.p._rev, tour };
      const html = await N.PanoUI.exportHtml(tour);
      return { html, size: new TextEncoder().encode(html).length, n: tour.panos.length, ms: tour.ms, per: tour.panos.map((x) => x.ms), bytes: tour.panos.map((x) => x.bytes) };
    });
    const hf = path.join(OUT, 'ekskursija-seimos-100-4096.html');
    fs.writeFileSync(hf, big.html);
    report.tours.full = { n: big.n, ms: big.ms, size: big.size, per: big.per, jpg: big.bytes };
    console.log(`Pilna ekskursija seimos-100: ${big.n} panoramos 4096×2048 (8 kadrai sienelei) per ${(big.ms / 1000).toFixed(0)} s (vid. ${(big.ms / big.n / 1000).toFixed(1)} s panoramai); HTML ${(big.size / 1048576).toFixed(1)} MB (JPG vid. ${(big.bytes.reduce((a, x) => a + x, 0) / big.n / 1048576).toFixed(2)} MB)`);
    ok(big.size < 40 * 1048576, 'HTML failas < 40 MB');
    // be interneto: atidarome failą tiesiogiai (file://), visi tinklo užklausimai blokuojami
    for (const vp of [{ name: 'kompiuteris', width: 1280, height: 800 }, { name: 'telefonas', width: 390, height: 844, mobile: true }]) {
      const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.mobile, hasTouch: !!vp.mobile, deviceScaleFactor: vp.mobile ? 2 : 1, offline: true });
      const net = [];
      await ctx.route(/^(?!file:|data:)/, (r) => { net.push(r.request().url()); r.abort(); });
      const p2 = await ctx.newPage();
      const e2 = [];
      p2.on('pageerror', (e) => e2.push(e.message));
      p2.on('console', (m) => { if (m.type() === 'error') e2.push(m.text()); });
      await p2.goto('file://' + hf);
      await p2.waitForFunction(() => document.querySelector('#pv') && document.querySelector('#pv').dataset.cur, null, { timeout: 60000 });
      await p2.waitForTimeout(600);
      const s0 = await p2.evaluate(() => { const pv = document.querySelector('#pv'); const st = pv.pv.state(); const T = TOUR, pn = T.panos.find((x) => x.id === pv.dataset.cur); return { cur: pv.dataset.cur, webgl: st.webgl, hot: pn.hot.filter((h) => T.panos.some((x) => x.id === h.to)).map((h, i) => i), panos: T.panos.length }; });
      // pasukti į pirmą rodyklę ir paspausti (telefone – lietimu)
      const h = await p2.evaluate(() => {
        const pv = document.querySelector('#pv'), T = TOUR, pn = T.panos.find((x) => x.id === pv.dataset.cur);
        const i = pn.hot.findIndex((h) => T.panos.some((x) => x.id === h.to));
        const hh = pn.hot[i];
        pv.pv.view({ yaw: Math.atan2(hh.x - pn.x, -(hh.y - pn.y)), pitch: -0.1 });
        return { i, to: hh.to };
      });
      await p2.waitForTimeout(250);
      await p2.screenshot({ path: path.join(OUT, `html-${vp.name}.png`) });
      const bx = await p2.evaluate((i) => { const r = document.querySelector(`#pv .pv-h[data-i="${i}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, h.i);
      if (vp.mobile) await p2.touchscreen.tap(bx.x, bx.y); else await p2.mouse.click(bx.x, bx.y);
      await p2.waitForTimeout(1400);
      const s1 = await p2.evaluate(() => document.querySelector('#pv').dataset.cur);
      // tempimas pasuka vaizdą
      const y0 = await p2.evaluate(() => document.querySelector('#pv').pv.state().yaw);
      await p2.mouse.move(vp.width / 2, vp.height / 2); await p2.mouse.down(); await p2.mouse.move(vp.width / 2 - 120, vp.height / 2, { steps: 6 }); await p2.mouse.up();
      const y1 = await p2.evaluate(() => document.querySelector('#pv').pv.state().yaw);
      await p2.screenshot({ path: path.join(OUT, `html-${vp.name}-po.png`) });
      ok(s0.webgl && s1 === h.to && Math.abs(y1 - y0) > 0.05 && !net.length && !e2.length, `HTML (${vp.name}, be interneto): ${s0.panos} panoramos, rodyklė → „${s1}“, tempimas suka vaizdą (Δ ${(y1 - y0).toFixed(2)} rad), tinklo užklausų ${net.length}, klaidų ${e2.length}`);
      if (e2.length) console.log(e2.join('\n'));
      await ctx.close();
    }
  }
  // programos peržiūros ekrano nuotrauka su mygtukais
  fs.writeFileSync(path.join(OUT, 'panorama-report.json'), JSON.stringify(report, null, 1));
  const real = errs.filter((e) => !/GPU stall|swiftshader|Automatic fallback|GL_CLOSE_PATH|WebGL: too many/i.test(e));
  ok(!real.length, 'konsolėje klaidų nėra' + (real.length ? ': ' + real.slice(0, 3).join(' | ') : ''));
  console.log(fails.length ? `PANORAMA: ${fails.length} KLAIDOS` : 'PANORAMA: OK');
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
