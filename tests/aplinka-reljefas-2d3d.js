/* Aplinka (L): reljefas 2D ir 3D rodo tą patį (Kritikas 1: „Kalva“ 2D rodė −1,55/−1,75, o 3D atrodė lygus).
   Kiekvienam šablonui (lygus, gatvė, kiemas, kalva, šlaitai) ir daugiakampiam sklypui: kiekvienos 3D reljefo viršūnės aukštis = N.Terrain.ground (2D, plano,
   žemės darbų ir sąmatos šaltinis), žemės paviršiaus aukščių skirtumas 3D = „aukščių skirtumas“ skydelyje, taškų žymos plane = taškų aukščiai.
   „Kalva“: namo vietoje aukščiausia, į pakraščius leidžiasi ≥ 1,2 m, glotnus (tinklelio) paviršius eina per kiekvieną tašką.
   Paleidimas: node tests/aplinka-reljefas-2d3d.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);

  const measure = (key, poly) => pg.evaluate(async ([key, poly]) => {
    N.App.newFromTemplate('kompaktiskas-110'); await new Promise((r) => setTimeout(r, 700));
    if (poly) { const S = N.Terrain.siteOf(N.App.p); N.App.p.site.poly = [[S.x, S.y], [S.x + S.w, S.y + 400], [S.x + S.w, S.y + S.d], [S.x + 300, S.y + S.d]]; N.siteSync(N.App.p); }
    N.App.setStep('ext'); N.App.siteElev = true; if (N.App.plan) N.App.plan.render(); N.App.applySlope(key); N.App.commit(); await new Promise((r) => setTimeout(r, 1500));
    const p = N.App.p, T = N.Terrain, sc = N.App.v3.scene;
    let worst = 0, n = 0, mn = 1e9, mx = -1e9;
    sc.traverse((o) => {
      if (!(o.userData && o.userData.part === 'terrain' && o.geometry)) return;
      const a = o.geometry.getAttribute('position');
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i) * 100, y = a.getZ(i) * 100, z = a.getY(i) * 100;
        const g = key === 'flat' && !poly ? -45 : T.ground(p, x, y);
        worst = Math.max(worst, Math.abs(z - g)); n++; mn = Math.min(mn, z); mx = Math.max(mx, z);
      }
    });
    const H = T.houseRect(p), pts = p.site.points || [];
    const crest = T.natural(p, (H.x0 + H.x1) / 2, (H.y0 + H.y1) / 2), edge = T.natural(p, T.siteOf(p).x + 10, T.siteOf(p).y + 10);
    const each = pts.every((q) => Math.abs(T.natural(p, q.x, q.y) - q.z) < 1); // paviršius eina per kiekvieną tašką
    const labels = [...document.querySelectorAll('.t-ep')].length;
    const note = /Aukščiai nuo 1 aukšto grindų/.test(document.querySelector('#cv, #plan, body').textContent);
    return { key, n, worst: +worst.toFixed(2), range3d: +(mx - mn).toFixed(1), skirt: T.isFlat(p) ? 0 : (() => { const z = pts.map((q) => q.z); return Math.max(...z) - Math.min(...z); })(), crest: Math.round(crest), edge: Math.round(edge), each, npts: pts.length, labels, note, src: [...new Set(pts.map((q) => q.src || ''))].join(',') };
  }, [key, poly]);

  for (const [key, poly] of [['flat', false], ['street', false], ['yard', false], ['hill', false], ['slope10', false], ['slope20', false], ['hill', true], ['slope10', true]]) {
    const r = await measure(key, poly);
    ok(r.n > 0 && r.worst <= 1.0, `${key}${poly ? ' (daugiakampis sklypas)' : ''}: 3D viršūnės = 2D aukštis (didž. skirtumas ${r.worst} cm, ${r.n} viršūnių)`);
    if (key !== 'flat') ok(r.each, `${key}: paviršius eina per kiekvieną aukščio tašką (${r.npts} taškų${r.src ? ', src ' + r.src : ''})`);
    if (key !== 'flat') ok(r.note, `${key}: plane aukščių pastaba „nuo 1 aukšto grindų“`);
    if (key !== 'flat') ok(r.labels === r.npts, `${key}: plane ${r.labels} taškų žymų = ${r.npts} taškų`);
    if (key === 'hill') {
      ok(r.range3d >= 120, `kalva: 3D aukščių skirtumas ${r.range3d} cm ≥ 120 cm`);
      ok(r.crest > r.edge + 100, `kalva: namo vietoje aukščiausia (${r.crest} prieš pakraštį ${r.edge} cm)`);
      ok(r.src === 'grid', 'kalva: taškai žymimi src „grid“ (glotnus tinklelis)');
    }
  }
  ok(errs.length === 0, 'be klaidų konsolėje' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  if (fails.length) { console.log('\nAPLINKA RELJEFAS 2D=3D: KRITO ' + fails.length); process.exit(1); }
  console.log('\nAPLINKA RELJEFAS 2D=3D: OK (visi šablonai ir daugiakampis sklypas: 3D = 2D, kalva ≥ 1,2 m ir glotni)');
});
