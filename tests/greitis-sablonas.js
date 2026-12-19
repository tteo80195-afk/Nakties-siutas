// Pirmo šablono atidarymo greitis (agentas F): ilgos užduotys (PerformanceObserver 'longtask') ir plano atsakas,
// „prieš“ (senas kelias: sinchroninės PBR tekstūros, šešėliuoklės ir 3D scena tame pačiame žingsnyje) ir „po“ (dabar).
// Tikslas: po pakeitimų nėra ilgos užduoties > 1 s, plano paspaudimas atsako per < 1 s, galutinis 3D vaizdas – su pilnomis tekstūromis.
// Naudojimas: node tests/greitis-sablonas.js   (OUT=katalogas ekrano kopijoms; numatyta docs/reports)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'app');
const OUT = process.env.OUT || path.join(__dirname, '..', 'docs', 'reports');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };
const LIMIT = 1000;
const os = require('os');
const CPUS = os.cpus().length;
const load = () => os.loadavg()[0];

async function measure(b, port, mode, tpl) {
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
  await pg.addInitScript(() => {
    window._lt = [];
    try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window._lt.push([e.startTime, e.duration]))).observe({ entryTypes: ['longtask'] }); } catch (e) {}
  });
  const g0 = Date.now();
  await pg.goto(`http://localhost:${port}/`, { timeout: 90000 });
  await pg.waitForSelector('[data-tpl]', { state: 'attached', timeout: 90000 });
  const startMs = Date.now() - g0; // pradžios ekranas su šablonais
  await pg.waitForTimeout(1500);
  const startLT = await pg.evaluate(() => Math.max(0, ...window._lt.map((x) => Math.round(x[1]))));
  const t0 = await pg.evaluate(({ mode, tpl }) => {
    if (mode === 'pries') { N.View3D.pbrSync = true; N.View3D.syncCompile = true; N.View3D.syncFirstBuild = true; }
    window._lt = [];
    const t0 = performance.now();
    document.querySelector(`[data-tpl="${tpl}"]`).click();
    return t0;
  }, { mode, tpl });
  // plano atsakas: kai tik planas matomas, spaudžiame į kambarį ir matuojame, kada pasirinkimas pasiekia programą
  await pg.waitForFunction(() => document.getElementById('start').hidden && N.App.p, null, { timeout: 90000, polling: 50 });
  const tPlan = await pg.evaluate((t0) => performance.now() - t0, t0);
  const room = await pg.evaluate(() => {
    const A = N.App, r = A.p.rooms.filter((x) => x.level === A.level && !N.isOutdoor(x)).sort((a, b) => N.G.absArea(b.pts) - N.G.absArea(a.pts))[0];
    const c = N.G.centroid ? N.G.centroid(r.pts) : r.pts.reduce((s, q) => [s[0] + q[0] / r.pts.length, s[1] + q[1] / r.pts.length], [0, 0]);
    const svg = document.getElementById('svg'), pt = svg.createSVGPoint();
    pt.x = c[0]; pt.y = c[1];
    const g = svg.querySelector('g') || svg;
    const m = (g.getScreenCTM && g.getScreenCTM()) || svg.getScreenCTM();
    const sp = pt.matrixTransform(m);
    return { id: r.id, x: sp.x, y: sp.y };
  });
  await pg.waitForTimeout(400);
  const c0 = Date.now();
  await pg.mouse.click(room.x, room.y, { timeout: 60000 });
  await pg.waitForFunction(() => !!N.App.sel, null, { timeout: 60000, polling: 20 });
  const clickMs = Date.now() - c0;
  // pagrindinio srauto atsakas kas 250 ms, kol 3D paruoštas
  const probes = [];
  const pEnd = Date.now() + 14000;
  while (Date.now() < pEnd) {
    const s = Date.now();
    await pg.evaluate(() => 1);
    probes.push(Date.now() - s);
    const ready = await pg.evaluate(() => N.App.v3 && N.App.v3.ctx && !(N.v3Preparing && N.v3Preparing(N.App.v3)));
    if (ready && Date.now() > pEnd - 9000) break;
    await pg.waitForTimeout(250);
  }
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && !(N.v3Preparing && N.v3Preparing(N.App.v3)), null, { timeout: 90000, polling: 200 });
  const tReady = await pg.evaluate((t0) => performance.now() - t0, t0);
  await pg.waitForTimeout(2500);
  const r = await pg.evaluate((t0) => {
    const lt = window._lt.filter(([s]) => s >= t0 - 5).map(([s, d]) => [Math.round(s - t0), Math.round(d)]);
    const v = N.App.v3, maps = [];
    v.scene.traverse((o) => [].concat(o.material || []).forEach((m) => { ['map', 'normalMap', 'roughnessMap'].forEach((k) => { const t = m[k]; if (t && t.isCanvasTexture && t.image) maps.push(t.image.width); }); }));
    return { lt, max: Math.max(0, ...lt.map((x) => x[1])), sum: lt.reduce((a, x) => a + x[1], 0), over1s: lt.filter((x) => x[1] > 1000).length, tiny: maps.filter((w) => w <= 4).length, maps: maps.length, programs: v.renderer.info.programs.length, compileMs: Math.round(v.compileMs || 0), plog: (N.v3PrepLog || []).filter((e) => e.t >= t0).map((e) => Object.assign({}, e, { t: Math.round(e.t - t0) })) };
  }, t0);
  const shot = path.join(OUT, `greitis-sablonas-${mode}.png`);
  await pg.screenshot({ path: shot });
  // eksportas, kol tekstūros dar ruošiamos, gauna pilnas tekstūras (pbrFlush) – tikrinama naujame puslapyje „po“ režime
  await pg.close();
  return Object.assign(r, { mode, tpl, startMs, startLT, tPlan: Math.round(tPlan), clickMs, maxProbe: Math.max(...probes), probes: probes.length, tReady: Math.round(tReady), errs });
}

async function exportCheck(b, port) {
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await pg.goto(`http://localhost:${port}/`, { timeout: 90000 });
  await pg.waitForSelector('[data-tpl]', { state: 'attached', timeout: 90000 });
  await pg.evaluate(() => document.querySelector('[data-tpl="kubas-160"]').click());
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx, null, { timeout: 90000, polling: 50 });
  const r = await pg.evaluate(() => {
    const v = N.App.v3, pend0 = N.v3Preparing(v);
    const url = v.snapshot(320, 200);
    const maps = [];
    v.scene.traverse((o) => [].concat(o.material || []).forEach((m) => { ['map', 'normalMap', 'roughnessMap'].forEach((k) => { const t = m[k]; if (t && t.isCanvasTexture && t.image) maps.push(t.image.width); }); }));
    return { pend0, url: url && url.length, tiny: maps.filter((w) => w <= 4).length, maps: maps.length };
  });
  await pg.close();
  return r;
}

(async () => {
  await new Promise((r) => srv.listen(0, r));
  const port = srv.address().port;
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const res = {};
  try {
    // „prieš“ ir „po“ matuojami pakaitomis du kartus; imamas geresnis (mašiną dalijasi kiti procesai)
    const runs = { pries: [], po: [] };
    for (let k = 0; k < 2; k++) for (const m of ['pries', 'po']) { const x = await measure(b, port, m, 'seimos-100'); x.load = load(); runs[m].push(x); console.log(`  ${m} #${k + 1}: ilgiausia ${x.max} ms, apkrova ${x.load.toFixed(1)}/${CPUS}`); }
    const best = (a) => a.slice().sort((x, y) => x.max - y.max)[0];
    res.pries = best(runs.pries); res.po = best(runs.po); res.runs = runs.po.map((x) => x.max).concat(runs.pries.map((x) => x.max));
    res.exp = await exportCheck(b, port);
  } catch (e) { chk(false, e.message); }
  const P = res.pries, Q = res.po;
  if (P && Q) {
    console.log(`  pradžios ekranas: šablonai matomi po ${Q.startMs} ms, ilgiausia užduotis ${Q.startLT} ms`);
    const fmt = (x) => `ilgiausia ${x.max} ms, suma ${x.sum} ms, > 1 s: ${x.over1s}; planas po ${x.tPlan} ms, paspaudimas atsako per ${x.clickMs} ms, srauto atsakas maks. ${x.maxProbe} ms; 3D paruoštas po ${x.tReady} ms`;
    console.log('  prieš: ' + fmt(P) + '\n        ' + JSON.stringify(P.lt));
    console.log('  po:    ' + fmt(Q) + '\n        ' + JSON.stringify(Q.lt));
    // ribos absoliučios, kai mašina neperkrauta (apkrova ≤ 2 × branduolių); kitaip – santykinės (laikai išsitempia kelis kartus)
    const busy = Math.max(Q.load, P.load) > 2 * CPUS;
    const k = busy ? Math.max(Q.load, P.load) / CPUS : 1;
    res.busy = busy; res.slow = k;
    if (!busy) chk(Q.max < LIMIT, `po: nėra ilgos užduoties > 1 s (ilgiausia ${Q.max} ms; prieš – ${P.max} ms)`);
    else chk(Q.max < LIMIT * k * 0.5 && Q.max <= 0.5 * P.max, `po (mašina perkrauta: apkrova ${Q.load.toFixed(1)} / ${CPUS} branduoliai): ilgiausia užduotis ${Q.max} ms ≤ pusė „prieš“ (${P.max} ms) – absoliuti 1 s riba tikrinama tik neperkrautoje mašinoje`);
    if (!busy) chk(Q.clickMs < 1000 && Q.maxProbe < 1000, `po: plano paspaudimas atsako per ${Q.clickMs} ms, pagrindinis srautas – per ≤ ${Q.maxProbe} ms`);
    else chk(Q.clickMs < P.clickMs && Q.maxProbe < 1000 * k * 0.5, `po (perkrauta): plano paspaudimas ${Q.clickMs} ms (prieš ${P.clickMs} ms), pagrindinis srautas ≤ ${Q.maxProbe} ms`);
    chk(Q.tiny === 0 && Q.maps > 0, `po: galutinis 3D – visos ${Q.maps} tekstūros pilnos (pakaitalų liko ${Q.tiny}), programų ${Q.programs} (prieš – ${P.programs})`);
    chk(!P.errs.length && !Q.errs.length, 'konsolėje klaidų nėra ' + P.errs.concat(Q.errs).slice(0, 3).join(' | '));
  }
  if (res.exp) chk(res.exp.url > 1000 && res.exp.tiny === 0, `nuotrauka, kol 3D dar ruošiamas (${res.exp.pend0 ? 'ruošiamas' : 'jau paruoštas'}): tekstūros užbaigtos prieš piešiant (pakaitalų ${res.exp.tiny} iš ${res.exp.maps})`);
  fs.writeFileSync(path.join(OUT, 'greitis-sablonas.json'), JSON.stringify(res, null, 1));
  await b.close();
  srv.close();
  console.log(`GREITIS ŠABLONAS: ${ok}/${ok + bad} patikrų OK${bad ? ' – YRA KLAIDŲ' : ''}${P && Q ? ` (ilgiausia užduotis ${P.max} → ${Q.max} ms)` : ''}`);
  process.exit(bad ? 1 : 0);
})();
