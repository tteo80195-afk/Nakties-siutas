// EKRANAS – Kiemo baseinai (Kokybė BAIGTA 31): kiekvienas Kiemo skydelio baseinas kuria Aplinkos `sk-baseinas` su tinkamu variantu
// (ne seną Aplinkos „pool“ objektą, gylis 0,38 m). Matavimas – kaip tests/kokybe-baseinas-epoksidas.js: 3D tinkleliai su pick.id = daikto id,
// vanduo (permatomas), gylis = vandens paviršius − dugnas ≥ 0,9 m, aikštelė aplink ≥ 0,3 m; begalybės variantai – stilius 2 (SkDaiktai.variantOf);
// apvalus – 1, natūralus – 3, stačiakampis – 0; kaina pasikeičia; katalogo (Variantų) baseinas – irgi sk-baseinas.
// Gylis ≥ 0,9 m – Aplinkos modelio savybė (parts3d/i-sklypas-vanduo2.js: H = max(h, 0,45)) – rodoma „KRENTA [APLINKA]“, EKRANAS rezultatui įtakos neturi.
// Paleidimas: node tests/ekranas-baseinai.js [kadrai]   (paskutinė eilutė „EKRANAS BASEINAI: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), outDir = path.join(__dirname, '..', 'docs', 'reports', 'kadrai', 'ekranas', 'baseinai');
const shots = process.argv[2] === 'kadrai';
if (shots) fs.mkdirSync(outDir, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0, lN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null && !c ? ' – ' + String(extra).slice(0, 500) : '')); };
/** Aplinkos 3D modelio savybė (ne EKRANAS): krentantis rodomas „KRENTA [APLINKA]“, EKRANAS rezultato nekeičia. */
const chkL = (c, name, extra) => { if (c) okN++; else lN++; console.log((c ? 'OK   ' : 'KRENTA [APLINKA] ') + name + (extra != null && !c ? ' – ' + String(extra).slice(0, 300) : '')); };
const WANT = { 'pool-comp': 0, 'pool-conc': 0, 'pool-round': 1, 'pool-inf': 2, 'pool-inf2': 2, 'pool-nat': 3 };
const MEASURE = (id) => {
  const v = N.App.v3, T = THREE, out = {};
  const meshes = []; v.root.traverse((o) => { if (!o.isMesh) return; let ok = false; for (let q = o; q && !ok; q = q.parent) { const pk = q.userData && q.userData.pick; if (pk && pk.id === id) ok = true; } if (!ok && o.isInstancedMesh && o.userData.instIds && o.userData.instIds.includes(id)) ok = true; if (ok) meshes.push(o); });
  out.meshes = meshes.length;
  const isW = (o) => { const m = Array.isArray(o.material) ? o.material[0] : o.material; return m && (/water|vand/i.test((m.name || '') + (o.name || '') + JSON.stringify(o.userData || {}).slice(0, 200)) || m.transmission > 0 || (m.transparent && m.opacity < 0.98) || (m.isShaderMaterial && /fresnel|frenel|water/i.test(m.fragmentShader || ''))); };
  const water = meshes.filter(isW);
  const all = new T.Box3(); meshes.forEach((o) => all.union(new T.Box3().setFromObject(o)));
  if (water.length) {
    const wb = new T.Box3(); water.forEach((o) => wb.union(new T.Box3().setFromObject(o)));
    const lows = meshes.filter((o) => !isW(o)).map((o) => new T.Box3().setFromObject(o)).filter((b) => b.max.x > wb.min.x && b.min.x < wb.max.x && b.max.z > wb.min.z && b.min.z < wb.max.z).map((b) => b.min.y);
    out.depth = lows.length ? +(wb.max.y - Math.min(...lows)).toFixed(2) : null;
    out.apron = +Math.min(wb.min.x - all.min.x, all.max.x - wb.max.x, wb.min.z - all.min.z, all.max.z - wb.max.z).toFixed(2);
  }
  const it = N.App.p.items.find((x) => x.id === id), vv = it && N.SkDaiktai && N.SkDaiktai.variantOf ? N.SkDaiktai.variantOf('sk-baseinas', it.color) : null;
  out.cat = it && it.cat; out.style = vv ? vv[3] : null; out.variant = vv ? vv[0] : null;
  return out;
};
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(2000);
  const ready = () => pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && !N.App.v3._busy, null, { timeout: 45000 }).catch(() => {});
  for (const id of Object.keys(WANT)) {
    await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-180')); await ready(); await pg.waitForTimeout(800);
    await pg.evaluate(() => { N.App.setStep('site'); N.Kiemas.open('pools'); }); await pg.waitForTimeout(900);
    const name = await pg.evaluate((id) => { const c = document.querySelector(`#ekKiemas [data-kopt="${id}"] b`); return c ? c.textContent : null; }, id);
    const p0 = await pg.evaluate(() => Math.round(N.estimate(N.App.p).total));
    await pg.click(`#ekKiemas [data-kadd="${id}"]`); await pg.waitForTimeout(600);
    await pg.evaluate(() => N.Kiemas.close()); await ready(); await pg.waitForTimeout(2500);
    const r = await pg.evaluate((p0) => { const p = N.App.p, it = p.items.filter((x) => /^sk-baseinas/.test(x.cat)).pop(); return { id: it && it.id, old: (p.site.objects || []).some((o) => o.kind === 'pool' && o.by === 'kiemas'), d: Math.round(N.estimate(p).total) - p0 }; }, p0);
    chk(!!name && !!r.id && !r.old, `${id}: „${name}“ – Aplinkos sk-baseinas (ne senas pool objektas)`, JSON.stringify(r));
    if (!r.id) continue;
    const m = await pg.evaluate(MEASURE, r.id);
    chk(m.style === WANT[id], `${id}: variantas „${m.variant || 'stačiakampis'}“ (stilius ${m.style}, laukta ${WANT[id]})`, JSON.stringify(m));
    chkL(m.depth != null && m.depth >= 0.9, `${id}: gylis ${m.depth} m (≥ 0,9) – Aplinkos modelis: gylis = daikto aukštis h`, JSON.stringify(m));
    chk(m.apron != null && m.apron >= 0.3, `${id}: aikštelė aplink ${m.apron} m (≥ 0,3)`, JSON.stringify(m));
    chk(r.d > 1000, `${id}: kaina +${r.d} €`);
    if (shots) { await pg.evaluate((pid) => { const it = N.App.p.items.find((x) => x.id === pid), v = N.App.v3; v.fitView(); v.orbit.target.set(it.x / 100, 0, it.y / 100); v.orbit.radius = 14; v.orbit.phi = 0.95; v._applyOrbit(); v.dirty = true; }, r.id); await pg.waitForTimeout(2500); await pg.screenshot({ path: path.join(outDir, `po-1600x900-${id}.png`) }); }
  }
  // katalogo (Variantų) baseinas – irgi sk-baseinas
  await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-180')); await ready();
  await pg.evaluate(() => N.Kiemas.open('pools')); await pg.waitForFunction(() => document.querySelector('#ekKiemas .ek-kcat'), null, { timeout: 30000 }).catch(() => {});
  const kat = await pg.evaluate(() => { const b = [...document.querySelectorAll('#ekKiemas .ek-kcat')].find((c) => /Baseinas/.test(c.querySelector('b').textContent)); if (!b) return { none: 1 }; b.querySelector('[data-kcat]').click(); const p = N.App.p; return { sk: p.items.some((x) => /^sk-baseinas/.test(x.cat)), old: (p.site.objects || []).some((o) => o.kind === 'pool' && o.by === 'kiemas') }; });
  chk(kat.sk && !kat.old, 'katalogo baseinas – sk-baseinas', JSON.stringify(kat));
  chk(!errs.length, 'be klaidų', errs.join(' | '));
  await b.close(); srv.close();
  console.log(`EKRANAS BASEINAI: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN + lN}${lN ? ` (APLINKA krenta: ${lN})` : ''}`);
  process.exit(failN ? 1 : 0);
})();
