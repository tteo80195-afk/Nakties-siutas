// Pjūvio perspektyva (persp-section.js): 3D vaizdas, nupjautas A–A plokštuma.
// Tikrinama: (1) plokštuma = 2D pjūvio A–A linija; (2) 2D pjūvio sienų daugiakampiai guli 3D sienose ties plokštuma;
// (3) atvaizde pjūvio vietoje matoma legendos spalva (siena tamsi, šiluma geltona); (4) žmonių figūros kambariuose.
// Išvestis: docs/reports/pjuvio-perspektyva.md ir docs/reports/pjuvio-perspektyva-<šablonas>.jpg
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const REP = path.join(__dirname, '..', 'docs', 'reports');
let PORT = +(process.env.PORT || 0); // 0 – laisvas prievadas (lygiagretūs testai nesusiduria)
const TPLS = (process.argv[2] || 'seimos-100,kubas-160,l-150').split(',');
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
}).listen(PORT, () => { PORT = srv.address().port; });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  await pg.goto(`http://localhost:${PORT}/`);
  await pg.waitForTimeout(2500);
  const rows = [];
  for (const id of TPLS) {
    const r = await pg.evaluate(async (id) => {
      N.App.newFromTemplate(id); await new Promise((r) => setTimeout(r, 2500));
      const p = N.App.p, v3 = N.App.v3, T = THREE, D = N.Drawings;
      const sec = D.sectionsFor(p)[0];
      const W = 1600, H = 1000;
      const t0 = performance.now();
      const res = await N.PerspSection.render(v3, p, { w: W, h: H, frames: 6 });
      const ms = performance.now() - t0;
      if (!res) return { id, fail: 'nėra vaizdo' };
      const F = res.frame;
      const plane = new T.Plane(new T.Vector3(...F.n3), F.c3);
      // (1) 2D pjūvio linijos taškai – plokštumoje (cm); paliekama pusė – ta, į kurią žiūri 2D pjūvis
      const linePts = sec.a && sec.b ? [sec.a, sec.b] : sec.axis === 'x' ? [[0, sec.pos], [1000, sec.pos]] : [[sec.pos, 0], [sec.pos, 1000]];
      const dLine = Math.max(...linePts.map((q) => Math.abs(plane.distanceToPoint(new T.Vector3(q[0] / 100, 1, q[1] / 100)) * 100)));
      const fr = D.secFrame(sec), mid = [(linePts[0][0] + linePts[1][0]) / 2, (linePts[0][1] + linePts[1][1]) / 2];
      const ahead = new T.Vector3((mid[0] + fr.look[0] * 100) / 100, 1, (mid[1] + fr.look[1] * 100) / 100);
      const keepsLook = plane.distanceToPoint(ahead) > 0;
      // (2) 2D sienų pjūviai (blokeliai) – 3D sienose ties plokštuma
      const polys = N.PerspSection.cutPolys(p, sec).filter((q) => q.fill && q.pat === 'block');
      const walls = [];
      v3.root.updateMatrixWorld(true);
      v3.root.traverse((o) => {
        if (!o.isMesh || !o.visible) return;
        let u = null; for (let q = o; q; q = q.parent) if (q.userData && q.userData.part) { u = q.userData; break; }
        if (u && (u.part === 'wall' || u.part === 'facade')) walls.push(new T.Box3().setFromObject(o).expandByScalar(0.006));
      });
      let inWall = 0;
      const wallChecks = polys.map((q) => {
        const hs = q.pts.map((t) => t[0]), zs = q.pts.map((t) => t[1]);
        const h = (Math.min(...hs) + Math.max(...hs)) / 2, z = (Math.min(...zs) + Math.max(...zs)) / 2;
        const pt = [h * F.hx[0] + F.d0 * F.v[0], h * F.hx[1] + F.d0 * F.v[1]];
        const P = new T.Vector3(pt[0] / 100, z / 100, pt[1] / 100);
        const ok = walls.some((bx) => bx.containsPoint(P));
        if (ok) inWall++;
        return { h: Math.round(h), z: Math.round(z), ok };
      });
      // (3) spalva atvaizde: projektuojame pjūvio daugiakampių vidurius ta pačia kamera
      const img = new Image();
      await new Promise((ok) => { img.onload = ok; img.src = res.url; });
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const cam = new T.PerspectiveCamera(v3.cam.fov, W / H, 0.1, 2000);
      const ci = res.camera, sp = Math.sin(ci.phi);
      const tg = new T.Vector3(...ci.target);
      cam.position.set(tg.x + ci.radius * sp * Math.sin(ci.theta), tg.y + ci.radius * Math.cos(ci.phi), tg.z + ci.radius * sp * Math.cos(ci.theta));
      cam.lookAt(tg); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      const sample = (q) => {
        // didžiausias daugiakampio stačiakampis – imame jo vidurį, 5×5 px vidurkis (brūkšniuotė)
        const hs = q.pts.map((t) => t[0]), zs = q.pts.map((t) => t[1]);
        const h = (Math.min(...hs) + Math.max(...hs)) / 2, z = (Math.min(...zs) + Math.max(...zs)) / 2;
        const d = F.d0 - 1;
        const P = new T.Vector3((h * F.hx[0] + d * F.v[0]) / 100, z / 100, (h * F.hx[1] + d * F.v[1]) / 100).project(cam);
        const px = Math.round((P.x + 1) / 2 * W), py = Math.round((1 - P.y) / 2 * H);
        if (px < 3 || py < 3 || px > W - 4 || py > H - 4) return null;
        const dd = x.getImageData(px - 2, py - 2, 5, 5).data;
        let r = 0, g = 0, bl = 0; for (let i = 0; i < dd.length; i += 4) { r += dd[i]; g += dd[i + 1]; bl += dd[i + 2]; }
        return [r / 25, g / 25, bl / 25].map(Math.round);
      };
      const all = N.PerspSection.cutPolys(p, sec).filter((q) => q.fill && !q.earth);
      const big = (pat) => all.filter((q) => q.pat === pat).sort((a, b) => {
        const s = (q) => { const hs = q.pts.map((t) => t[0]), zs = q.pts.map((t) => t[1]); return (Math.max(...hs) - Math.min(...hs)) * (Math.max(...zs) - Math.min(...zs)); }; // didžiausias plotas
        return s(b) - s(a);
      })[0];
      const wq = big('block'), iq = big('ins');
      const wc = wq && sample(wq), ic = iq && sample(iq);
      const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
      const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      const wallOk = !!wc && dist(wc, hex(wq.f)) < 60 && wc[0] < 150;
      const insOk = !!ic && ic[0] > ic[2] + 30 && ic[1] > ic[2] + 20;
      const jpg = c.toDataURL('image/jpeg', 0.84);
      return { id, ms, dLine, keepsLook, nWalls: polys.length, inWall, wallChecks, wc, wf: wq && wq.f, ic, ifc: iq && iq.f, wallOk, insOk, people: res.spots, jpg, sec: sec.a ? 'a–b' : sec.axis + '=' + sec.pos };
    }, id);
    if (r.jpg) { fs.writeFileSync(path.join(REP, 'pjuvio-perspektyva-' + id + '.jpg'), Buffer.from(r.jpg.split(',')[1], 'base64')); delete r.jpg; }
    r.ok = !r.fail && r.dLine <= 0.5 && r.keepsLook && r.nWalls > 0 && r.inWall === r.nWalls && r.wallOk && r.insOk && r.people.length > 0;
    rows.push(r);
    console.log(id, r.ok ? 'OK' : 'NEPAVYKO', JSON.stringify({ dLine: r.dLine, keepsLook: r.keepsLook, walls: r.inWall + '/' + r.nWalls, wc: r.wc, ic: r.ic, people: (r.people || []).length, s: (r.ms / 1000).toFixed(1) }));
  }
  await b.close(); srv.close();
  const bad = rows.filter((r) => !r.ok).length + errs.length;
  const L = ['# Pjūvio perspektyva (4 sritis)', '', `Sugeneruota: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · \`node tests/pjuvio-perspektyva.js\``, '',
    '3D vaizdas nupjaunamas A–A pjūvio plokštuma (`app/js/persp-section.js`). Plokštuma imama iš to paties `N.Drawings.secFrame` kaip 2D pjūvis, todėl naudotojui pastūmus A–A liniją plane pasislenka ir perspektyva.',
    'Pjūvio paviršius – tie patys 2D pjūvio daugiakampiai (sienos, perdangos, pamatai, šiluma, žemė) su brėžinių legendos spalvomis ir brūkšniuote, uždėti ant plokštumos 1 cm atstumu. Kambariuose, 0,8–1,8 m už plokštumos, statomos žmonių figūros (1,78 / 1,68 / 1,20 m).',
    'Nupjaunama ir šešėlių atvaizde (clipShadows), todėl nupjauta namo dalis šešėlio nemeta. Lapas įdėtas į kliento PDF (po vizualizacijų) ir į brėžinių PDF (po pjūvių).', '',
    '## Patikra', '',
    '| Šablonas | Pjūvis | Linija plokštumoje, cm | Matoma pusė = 2D žiūrėjimo kryptis | 2D sienų pjūviai 3D sienose | Siena atvaizde (RGB / legenda) | Šiluma atvaizde (RGB) | Žmonės | Laikas* | Rezultatas |',
    '|---|---|---|---|---|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.id} | ${r.sec || ''} | ${r.dLine != null ? r.dLine.toFixed(2) : '–'} | ${r.keepsLook ? 'taip' : 'ne'} | ${r.inWall}/${r.nWalls} | ${r.wc ? r.wc.join(', ') + ' / ' + r.wf : '–'} | ${r.ic ? r.ic.join(', ') : '–'} | ${(r.people || []).length} (${(r.people || []).map((q) => q.room).join(', ')}) | ${r.ms ? (r.ms / 1000).toFixed(1) + ' s' : '–'} | ${r.ok ? 'OK' : 'NEPAVYKO'} |`), '',
    '\\* programinis WebGL (swiftshader), 6 kadrai, 1600×1000; su vaizdo plokšte – kelis kartus greičiau.', '',
    'Kriterijai: pjūvio linijos taškai nutolę nuo 3D plokštumos ≤ 0,5 cm; paliekama ta pusė, į kurią žiūri 2D pjūvis; kiekvieno 2D sienos pjūvio vidurys yra 3D sienos tūryje ties plokštuma;',
    'atvaizde, projektavus ta pačia kamera, sienos pjūvio vietoje – legendos tamsi spalva (atstumas RGB < 60), šilumos vietoje – geltona; bent viena žmogaus figūra.', '',
    '## Vaizdai', '', ...rows.map((r) => `![${r.id}](pjuvio-perspektyva-${r.id}.jpg)`), '',
    errs.length ? '## Klaidos\n\n' + errs.map((e) => '- ' + e).join('\n') : '', '',
    `**Rezultatas: ${rows.length - rows.filter((r) => !r.ok).length}/${rows.length} šablonų OK, klaidų ${errs.length}.**`];
  fs.writeFileSync(path.join(REP, 'pjuvio-perspektyva.md'), L.join('\n'));
  console.log(`PJŪVIO PERSPEKTYVA: ${rows.length - rows.filter((r) => !r.ok).length}/${rows.length} OK${errs.length ? ' · KLAIDOS: ' + errs.join(' | ') : ''}`);
  process.exitCode = bad ? 1 : 0;
})();
