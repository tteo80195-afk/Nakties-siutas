// EKRANAS – Kiemo baseinai (Kokybė BAIGTA 31): kiekvienas Kiemo skydelio baseinas kuria Aplinkos `sk-baseinas` su tinkamu variantu
// (ne seną Aplinkos „pool“ objektą, gylis 0,38 m). Matavimas – daikto 3D geometrija (atskiri arba sujungti tinkleliai, bet kuri kokybė):
// vandens gylis = kraštas − dugnas − vandens linija ≥ 0,9 m, aikštelė aplink ≥ 0,3 m; begalybės variantai – stilius 2 (SkDaiktai.variantOf);
// apvalus – 1, natūralus – 3, stačiakampis – 0; kaina pasikeičia; katalogo (Variantų) baseinas – irgi sk-baseinas.
// Gylis – APLINKA (įleistas į gruntą, item.depth, SK.POOL) – pataisyta 2026-12-21, dabar įprastas patikrinimas.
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
  // Geometrija, ne medžiagos: APLINKA baseinas gali būti atskiri tinkleliai arba vienas sujungtas (kvietimų biudžetas, Žema kokybė – be vandens).
  // Daikto viršūnės pasaulio koordinatėmis: duobė = žemiau pagrindo > 0,3 m; aikštelė + apvadas = ±0,1 m nuo pagrindo.
  // Gylis (vandens) = pagrindas − dugnas − vandens linija (SK.POOL.waterline); aikštelė = mažiausia paraštė tarp išorinio krašto ir duobės.
  const v = N.App.v3, T = THREE, out = {}, p = N.App.p, it = p.items.find((x) => x.id === id);
  const meshes = []; v.root.traverse((o) => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; let ok = false; for (let q = o; q && !ok; q = q.parent) { const pk = q.userData && q.userData.pick; if (pk && pk.id === id && !o.isInstancedMesh) ok = true; } let inst = -1; if (o.isInstancedMesh && o.userData.instIds) { inst = o.userData.instIds.indexOf(id); ok = inst >= 0; } if (ok) meshes.push([o, inst]); });
  out.meshes = meshes.length;
  if (!it || !meshes.length) return out;
  const base = N.Terrain && N.Terrain.ground ? N.Terrain.ground(p, it.x, it.y) / 100 : 0, wl = ((N.SkDaiktai && N.SkDaiktai.POOL && N.SkDaiktai.POOL.waterline) || 12) / 100;
  const pit = new T.Box3(), deck = new T.Box3(), V = new T.Vector3(), M = new T.Matrix4(), IM = new T.Matrix4(); let minY = Infinity;
  meshes.forEach(([o, inst]) => { o.updateMatrixWorld(true); M.copy(o.matrixWorld); if (inst >= 0) { o.getMatrixAt(inst, IM); M.multiply(IM); } const P = o.geometry.attributes.position;
    for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i).applyMatrix4(M); const dy = V.y - base; if (dy < -0.3) { pit.expandByPoint(V); if (V.y < minY) minY = V.y; } else if (Math.abs(dy) < 0.1) deck.expandByPoint(V); } });
  if (isFinite(minY)) {
    out.pitDepth = +(base - minY).toFixed(2);
    out.depth = +(base - minY - wl).toFixed(2);
    if (!deck.isEmpty()) out.apron = +Math.min(pit.min.x - deck.min.x, deck.max.x - pit.max.x, pit.min.z - deck.min.z, deck.max.z - pit.max.z).toFixed(2);
  }
  out.itDepth = it.depth || null;
  const vv = N.SkDaiktai && N.SkDaiktai.variantOf ? N.SkDaiktai.variantOf('sk-baseinas', it.color) : null;
  out.cat = it.cat; out.style = vv ? vv[3] : null; out.variant = vv ? vv[0] : null;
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
    let m = await pg.evaluate(MEASURE, r.id);
    for (let k = 0; k < 12 && m.depth == null; k++) { await pg.waitForTimeout(800); m = await pg.evaluate(MEASURE, r.id); } // APLINKA baseino 3D (instanced, kvietimų biudžetas) gali būti perstatomas po _busy
    chk(m.style === WANT[id], `${id}: variantas „${m.variant || 'stačiakampis'}“ (stilius ${m.style}, laukta ${WANT[id]})`, JSON.stringify(m));
    chk(m.depth != null && m.depth >= 0.9, `${id}: gylis ${m.depth} m (≥ 0,9) – vandens gylis = kraštas − dugnas − vandens linija`, JSON.stringify(m));
    chk(m.apron != null && m.apron >= 0.3, `${id}: aikštelė aplink ${m.apron} m (≥ 0,3)`, JSON.stringify(m));
    chk(r.d > 1000, `${id}: kaina +${r.d} €`);
    if (shots) { await pg.evaluate((pid) => { const it = N.App.p.items.find((x) => x.id === pid), v = N.App.v3; v.fitView(); v.orbit.target.set(it.x / 100, 0, it.y / 100); v.orbit.radius = 14; v.orbit.phi = 0.95; v._applyOrbit(); v.dirty = true; }, r.id); await pg.waitForTimeout(2500); await pg.screenshot({ path: path.join(outDir, `po-1600x900-${id}.png`) }); }
  }
  // katalogo (Variantų) baseinas – irgi sk-baseinas
  await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-180')); await ready();
  await pg.evaluate(() => N.Kiemas.open('pools')); await pg.waitForFunction(() => document.querySelector('#ekKiemas .ek-kcat'), null, { timeout: 30000 }).catch(() => {});
  const kat = await pg.evaluate(() => { const b = [...document.querySelectorAll('#ekKiemas .ek-kcat')].find((c) => /Baseinas/.test(c.querySelector('b').textContent)); if (!b) return { none: 1 }; b.querySelector('[data-kcat]').click(); const p = N.App.p; return { sk: p.items.some((x) => /^sk-baseinas/.test(x.cat)), old: (p.site.objects || []).some((o) => o.kind === 'pool' && o.by === 'kiemas') }; });
  chk(kat.sk && !kat.old, 'katalogo baseinas – sk-baseinas', JSON.stringify(kat));
  // baseino gylis ir aikštelės danga – daikto skydelyje (APLINKA SkDaiktai.setPool; kaina – K)
  await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await ready(); await pg.waitForTimeout(800);
  await pg.evaluate(() => { N.App.setStep('site'); N.Kiemas.open('pools'); }); await pg.waitForTimeout(900);
  await pg.click('#ekKiemas [data-kadd="pool-comp"]'); await pg.waitForTimeout(600);
  await pg.evaluate(() => N.Kiemas.close()); await ready(); await pg.waitForTimeout(1500);
  const pid = await pg.evaluate(() => { const it = N.App.p.items.filter((x) => /^sk-baseinas/.test(x.cat)).pop(); N.App.select({ kind: 'item', id: it.id }); return it.id; }); await pg.waitForTimeout(1200);
  const PP = await pg.evaluate(() => { const e = document.querySelector('#pb .ek-pool'); return e && e.offsetParent ? { dep: [...e.querySelectorAll('[data-pdep]')].map((b) => +b.dataset.pdep), on: +(e.querySelector('[data-pdep].on') || {}).dataset.pdep, apr: [...e.querySelectorAll('[data-papr]')].map((b) => b.dataset.papr), txt: e.textContent } : null; });
  chk(PP && PP.dep.join(',') === '90,120,135,150,180' && PP.on === 135 && PP.apr.length === 3 && /vandens gylis ≈ 1,23 m/.test(PP.txt), 'pažymėtas baseinas: skydelyje gylis 90–180 cm (įprastas 135) ir 3 aikštelės dangos', JSON.stringify(PP));
  const q0 = await pg.evaluate(() => N.estimate(N.App.p).total);
  await pg.click('#pb .ek-pool [data-pdep="180"]'); await ready(); await pg.waitForTimeout(1500);
  let m2 = await pg.evaluate(MEASURE, pid); for (let k = 0; k < 10 && !(m2.depth > 1.5); k++) { await pg.waitForTimeout(800); m2 = await pg.evaluate(MEASURE, pid); }
  const P2 = await pg.evaluate((q0) => { const it = N.App.p.items.find((x) => /^sk-baseinas/.test(x.cat) && x.depth); return { depth: it && it.depth, d: Math.round(N.estimate(N.App.p).total - q0), on: +(document.querySelector('#pb .ek-pool [data-pdep].on') || {}).dataset.pdep }; }, q0);
  chk(P2.depth === 180 && P2.on === 180 && P2.d > 0, `gylis 180 cm – item.depth, kaina +${P2.d} € (kasimas, gylio priedas)`, JSON.stringify(P2));
  chk(m2.depth >= 1.6, `3D – vandens gylis ${m2.depth} m (kraštas − dugnas ${m2.pitDepth} m)`, JSON.stringify(m2));
  if (shots) { await pg.evaluate((id) => { const it = N.App.p.items.find((x) => x.id === id), v = N.App.v3; v.orbit.target.set(it.x / 100, -0.5, it.y / 100); v.orbit.radius = 10; v.orbit.phi = 0.9; v._applyOrbit(); v.dirty = true; }, pid); await pg.waitForTimeout(2500); await pg.screenshot({ path: path.join(outDir, 'po-1600x900-gylis-180.png') }); }
  await pg.click('#pb .ek-pool [data-papr="deck"]'); await pg.waitForTimeout(800);
  chk(await pg.evaluate((id) => N.App.p.items.find((x) => x.id === id).apron === 'deck' && !!document.querySelector('#pb .ek-pool [data-papr="deck"].on'), pid), 'aikštelės danga „Terasinė lenta“ – item.apron');
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(600);
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(600);
  chk(await pg.evaluate((id) => { const it = N.App.p.items.find((x) => x.id === id); return it && !it.apron && !it.depth; }, pid), 'atšaukti – gylis ir danga grįžta');
  chk(!errs.length, 'be klaidų', errs.join(' | '));
  await b.close(); srv.close();
  console.log(`EKRANAS BASEINAI: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN + lN}${lN ? ` (APLINKA krenta: ${lN})` : ''}`);
  process.exit(failN ? 1 : 0);
})();
