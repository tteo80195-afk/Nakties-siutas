/* E5: bendra šablonų įrankių dalis (tools/sablonai-import.js, tools/sablonai-gen.js).
   calibrate(descs): naršyklėje (playwright) kiekvienam aprašui parenka mastelį k, kad naudingasis plotas atitiktų tikslą,
   patikrina normas (N.Norms.check – 0 klaidų), kambarių dydžio ribas (≤ 150 m², garažas ≤ 250 m², ≥ 2 m²) ir įrašo
   filtrui reikalingus duomenis d.meta = { fl, bas, bed, area, garage } (iš sugeneruoto projekto). Netinkami – meta.bad.
   writeData(file, varName, descs, header): įrašo app/js/p-sablonai-*.js. */
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');

function server() {
  const root = path.join(ROOT, 'app');
  return http.createServer((q, s) => {
    let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
    if (p.endsWith('/')) p += 'index.html';
    fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
  }).listen(0);
}

async function openApp() {
  const { chromium } = require('playwright');
  const srv = server();
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); });
  await pg.reload();
  await pg.waitForFunction(() => window.N && N.App && N.TplPlus && N.Gen, null, { timeout: 90000 });
  return { b, pg, srv, errs, port: srv.address().port };
}

/** Naršyklėje: vieno aprašo kalibravimas. */
function calibrateOne(d) {
  const T = d.area;
  const errsOf = (p) => N.Norms.check(p).filter((x) => x.severity === 'klaida');
  const roomBad = (p) => p.rooms.filter((r) => !N.isOutdoor(r)).map((r) => { const a = N.G.area(r.pts) / 1e4; return (r.type === 'garage' ? a > 250 : a > 150) || a < 2 ? r.name + ' ' + a.toFixed(1) + ' m²' : null; }).filter(Boolean);
  let k = 1, p = null, A = 0, kp = 1, sp;
  // mastelis k (kaip generatoriuje); jei net mažiausias per didelis – patalpos siaurinamos (d.s, N.TplPlus shrink)
  for (const s of [1, 0.88, 0.78, 0.7]) {
    if (s < 1) { d.s = s; k = 0.62; } else delete d.s;
    for (let i = 0; i < 7; i++) {
      d.k = +k.toFixed(4);
      p = N.TplPlus.build(d); kp = d.k; sp = d.s;
      A = N.Norms.areas(p).naud;
      if (Math.abs(A - T) / T < 0.025) break;
      const k2 = N.clamp(k * Math.pow(T / A, i < 2 ? 0.75 : 0.9), 0.62, 1.7);
      if (Math.abs(k2 - k) < 0.003) break;
      k = k2;
    }
    if (A <= T * 1.08) break;
  }
  k = kp; d.k = kp; if (sp) d.s = sp; else delete d.s; // mastelis, kuriuo sukurtas p
  // vis dar per didelis – kompaktiškas mažo namo išdėstymas (N.TplPlus compact: be drabužinės, skalbyklos, techninės; siauras koridorius)
  if (A > T * 1.08 && !['T', 'U', 'atrium'].includes(d.form)) {
    let g = 1, best = null;
    for (let i = 0; i < 7; i++) {
      d.compact = +g.toFixed(4); d.k = 0.62; delete d.s;
      const p2 = N.TplPlus.build(d), A2 = N.Norms.areas(p2).naud;
      if (!best || Math.abs(A2 - T) < Math.abs(best.A - T)) best = { p: p2, A: A2, g: d.compact };
      if (Math.abs(A2 - T) / T < 0.025) break;
      const g2 = N.clamp(g * Math.pow(T / A2, 0.85), 0.85, 1.6);
      if (Math.abs(g2 - g) < 0.003) break;
      g = g2;
    }
    if (best.A < A) { p = best.p; A = best.A; d.compact = best.g; k = 0.62; d.k = 0.62; } else { delete d.compact; d.k = kp; if (sp) d.s = sp; }
  }
  // vis dar per didelis vienos miegamosios mansardinis namas (vasarnamis ~40 m²) – labai mažas išdėstymas (d.tiny: sraigtiniai laiptai)
  if (A > T * 1.08 && d.fl === '1.5' && d.bed === 1 && !d.bas && !['T', 'U', 'atrium'].includes(d.form)) {
    const keep = { compact: d.compact, k: d.k, s: d.s, knee: d.knee };
    let g = 1, best = null;
    d.tiny = 1; delete d.s; d.k = 0.62; d.knee = 160; // aukštesnė pusaukštė sienelė – mažoje mansardoje 2,3 m aukščio pakanka miegamajam
    for (let i = 0; i < 7; i++) {
      d.compact = +g.toFixed(4);
      const p2 = N.TplPlus.build(d), A2 = N.Norms.areas(p2).naud;
      if (!best || Math.abs(A2 - T) < Math.abs(best.A - T)) best = { p: p2, A: A2, g: d.compact };
      if (Math.abs(A2 - T) / T < 0.025) break;
      const g2 = N.clamp(g * Math.pow(T / A2, 0.85), 0.85, 1.6);
      if (Math.abs(g2 - g) < 0.003) break;
      g = g2;
    }
    if (best.A < A) { p = best.p; A = best.A; d.compact = best.g; k = 0.62; }
    else { delete d.tiny; Object.keys(keep).forEach((x) => { if (keep[x] == null) delete d[x]; else d[x] = keep[x]; }); }
  }
  let errs = errsOf(p), rb = roomBad(p);
  const k0 = k;
  for (let i = 0; i < 4 && errs.some((x) => x.code === 'attic') && d.fl === '1.5'; i++) {
    d.knee = Math.min(160, (d.knee || 100) + 20);
    const p2 = N.TplPlus.build(d), e2 = errsOf(p2);
    if (e2.length <= errs.length) { p = p2; errs = e2; rb = roomBad(p2); } else { d.knee -= 20; break; }
  }
  for (let i = 0; i < 6 && (errs.length || rb.length); i++) {
    const kk = N.clamp(k0 * [1.03, 0.97, 1.06, 0.94, 1.1, 0.9][i], 0.62, 1.7);
    d.k = +kk.toFixed(4);
    const p2 = N.TplPlus.build(d), e2 = errsOf(p2), r2 = roomBad(p2);
    if (e2.length + r2.length < errs.length + rb.length) { p = p2; errs = e2; rb = r2; k = kk; }
    else d.k = +k.toFixed(4);
  }
  d.k = +k.toFixed(4);
  const m = N.TplPlus.metaOfProject(p);
  const bad = [];
  if (errs.length) bad.push('normos: ' + errs.map((x) => x.code).join(','));
  if (rb.length) bad.push('kambarys: ' + rb.join(', '));
  if (m.bed !== d.bed) bad.push('miegamieji ' + m.bed + ' ≠ ' + d.bed);
  if (m.fl !== d.fl) bad.push('aukštai ' + m.fl + ' ≠ ' + d.fl);
  if (m.bas !== (d.bas || 0)) bad.push('rūsiai ' + m.bas + ' ≠ ' + d.bas);
  if (d.tol && Math.abs(m.area - T) / T > d.tol) bad.push('plotas ' + m.area + ' vs ' + T);
  if (bad.length) m.bad = bad.join('; ');
  d.meta = m;
  return d;
}

async function calibrate(descs, log = console.log) {
  const { b, pg, srv, errs } = await openApp();
  const out = [];
  const t0 = Date.now();
  for (let i = 0; i < descs.length; i++) {
    const d = descs[i];
    let r;
    try { r = await pg.evaluate(`(${calibrateOne.toString()})(${JSON.stringify(d)})`); } catch (e) { r = Object.assign({}, d, { meta: { bad: 'išimtis: ' + e.message.slice(0, 200) } }); }
    out.push(r);
    if (r.meta.bad) log('  ✗ ' + d.id + ': ' + r.meta.bad);
    if ((i + 1) % 20 === 0) log(`  … ${i + 1}/${descs.length} (${Math.round((Date.now() - t0) / 1000)} s)`);
  }
  if (errs.length) log('PAGEERROR: ' + errs.slice(0, 5).join(' | '));
  await b.close(); srv.close();
  return out;
}

function writeData(file, varName, descs, header) {
  const lines = descs.map((d) => '  ' + JSON.stringify(d) + ',');
  const txt = `/* ${header}\n   Sugeneruota ${path.basename(process.argv[1])} – ranka nekeisti. */\nwindow.N = window.N || {};\nN.${varName} = [\n${lines.join('\n')}\n];\n`;
  fs.writeFileSync(path.join(ROOT, file), txt);
}

module.exports = { ROOT, server, openApp, calibrate, calibrateOne, writeData };
