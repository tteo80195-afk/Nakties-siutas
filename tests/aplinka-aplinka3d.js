/* Aplinka (L), G2: sklypo aplinka 3D (parts3d/i-env.js) – gatvė su šaligatviu, vartai, įvažiavimo jungtis, takas iki durų, kaimynai, horizontas;
   K4: atidarant šabloną konsolėje nėra klaidų (site2d.js saugiklis p == null). Paleidimas: node tests/aplinka-aplinka3d.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 160)); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); });
  await pg.reload(); await pg.waitForTimeout(1500);

  // K4: visi šablonai atsidaro be konsolės klaidų (plano, aplinkos ir 3D žingsniai)
  const n0 = errs.length;
  const ids = await pg.evaluate(() => N.TEMPLATES.map((t) => t.id));
  const ENV = [];
  for (const id of ids) {
    const r = await pg.evaluate(async (id) => {
      N.App.newFromTemplate(id);
      for (const st of ['ext', 'plan']) { N.App.setStep && N.App.setStep(st); await new Promise((r) => setTimeout(r, 40)); }
      const e = N.App.v3 && N.App.v3.env;
      return e ? { side: e.side, meshes: e.meshes, nb: e.neighbours, forest: e.forest, hills: e.hills, lamps: e.lamps, gateOk: e.gateOk, ms: e.ms } : null;
    }, id);
    ENV.push([id, r]);
  }
  ok(errs.length === n0, `K4: ${ids.length} šablonų atidarymas be konsolės klaidų (${errs.slice(n0).slice(0, 2).join(' | ')})`);
  ok(ENV.every(([, r]) => r && r.meshes >= 10 && r.nb >= 5 && r.hills && r.forest > 0), 'G2: kiekvienam šablonui piešiama gatvė, kaimynai (≥5), kalvos ir miško juosta');
  ok(ENV.every(([, r]) => r && r.gateOk && r.lamps > 0), 'G2: vartai gatvės kraštinėje, šviestuvai');
  ok(ENV.every(([, r]) => r && r.ms < 500), 'G2: aplinkos sudarymas < 0,5 s (didžiausias ' + Math.round(Math.max(...ENV.map(([, r]) => r.ms))) + ' ms)');

  // K4 tiesiogiai: P2.render su p == null nemeta „Plano aplinkos objektai“
  const k4 = await pg.evaluate(() => { const msgs = []; const oe = console.error; console.error = (...a) => msgs.push(a.join(' ')); try { const P2 = N.Plan2D.prototype; try { P2.render.call({ p: null, svg: { querySelector: () => null, setAttribute() {}, innerHTML: '' }, view: { s: 1, x: 0, y: 0 }, app: {}, li: null }); } catch (e) { /* originalo render gali mesti – svarbu mūsų saugiklis */ } } finally { console.error = oe; } return msgs.filter((m) => m.includes('Plano aplinkos objektai')); });
  ok(k4.length === 0, 'K4: site2d render su p == null be „Plano aplinkos objektai“ klaidos');

  // numatytoji gatvė ir sudedamosios dalys
  const A = await pg.evaluate(() => {
    N.App.newFromTemplate('seimos-100'); const v = N.App.v3, p = N.App.p;
    const parts = {}; v.root.children.forEach((o) => { const k = o.userData && o.userData.part; if (k && (k.startsWith('env-') || k.startsWith('gl-'))) parts[k] = (parts[k] || 0) + 1; });
    const F = N.Terrain.streetFrame(p);
    return { parts, F: F && { side: F.side, ok: F.gateOk, guessed: F.guessed, L: Math.round(F.L) }, keep: v.env.keep.length, paths: v.env.paths };
  });
  ok(A.F && A.F.side === 'S' && A.F.ok && A.F.guessed, 'streetFrame: be p.site.street – pusė pagal vartus (S), vartų kraštinė sutampa');
  ok(['env-street', 'env-gate', 'env-path', 'env-horizon'].every((k) => A.parts[k] > 0) && (A.parts['env-neighbors'] > 0 || A.parts['gl-neighbors'] > 0) && (A.parts['env-lamps'] > 0 || A.parts['gl-lamps'] > 0) && (A.parts['env-forest'] > 0 || A.parts['gl-forest-near'] > 0 || A.parts['gl-forest-far'] > 0), 'G2 dalys: ' + Object.keys(A.parts).join(','));
  ok(A.keep > 3 && A.paths > 0, 'G2: žolės išimtys (keep) ir takas iki vartų (' + A.keep + ' / ' + A.paths + ')');

  // p.site.street nurodyta: c-roof.js gatvė / kaimynai pašalinami (be dubliavimo), gatvė piešiama tik čia
  const B = await pg.evaluate(async () => {
    const A = N.App; A.newFromTemplate('seimos-100'); A.p.site.street = 'N'; A.p.site.neighbors = true; A.commit(); await new Promise((r) => setTimeout(r, 250));
    const v = A.v3, c = { street: 0, neighbors: 0, env: 0 };
    v.root.children.forEach((o) => { const k = o.userData && o.userData.part; if (k === 'street') c.street++; if (k === 'neighbors') c.neighbors++; if (k === 'env-street') c.env++; });
    return Object.assign(c, { side: v.env && v.env.side, gateOk: v.env && v.env.gateOk });
  });
  ok(B.street === 0 && B.neighbors === 0 && B.env > 0 && B.side === 'N', 'p.site.street=N: senoji gatvė/kaimynai pašalinti, nauja – N pusėje (' + JSON.stringify(B) + ')');

  // išjungimas
  const C = await pg.evaluate(async () => { const A = N.App; A.newFromTemplate('seimos-100'); A.p.site.env = false; A.commit(); await new Promise((r) => setTimeout(r, 250)); let n = 0; A.v3.root.children.forEach((o) => { const k = o.userData && o.userData.part; if (k && k.startsWith('env-')) n++; }); return { n, env: A.v3.env }; });
  ok(C.n === 0 && !C.env, 'p.site.env=false: aplinkos sluoksnio nėra');

  // šlaitas: gatvė ir kaimynai nepadaro klaidų
  const n1 = errs.length;
  const D = await pg.evaluate(async () => { const A = N.App; A.newFromTemplate('seimos-100'); A.applySlope('slope', { dz: 400, dir: 180 }); A.commit(); await new Promise((r) => setTimeout(r, 250)); return A.v3.env && A.v3.env.meshes; });
  ok(D >= 10 && errs.length === n1, 'šlaitas: aplinka sudaryta be klaidų (' + D + ')');

  // Z-kovos: dvi persidengiančios vienodos dangos – skirtingi aukščiai ir polygonOffset (nemirga)
  const Z = await pg.evaluate(async () => {
    const A = N.App; A.newFromTemplate('seimos-100'); const p = A.p, S = N.Core.site, x = N.Terrain.siteOf(p).x + 300, y = N.Terrain.siteOf(p).y + 300;
    const a = S.add(p, { kind: 'paving', geom: { t: 'polygon', pts: [[x, y], [x + 400, y], [x + 400, y + 300], [x, y + 300]] }, cfg: { mat: 'out-paving' } });
    const b = S.add(p, { kind: 'paving', geom: { t: 'polygon', pts: [[x + 100, y + 50], [x + 500, y + 50], [x + 500, y + 350], [x + 100, y + 350]] }, cfg: { mat: 'out-paving' } });
    A.commit(); await new Promise((r) => setTimeout(r, 300));
    const out = [];
    A.v3.root.children.forEach((o) => { if (o.userData && o.userData.siteId && [a.id || (a.obj && a.obj.id), b.id || (b.obj && b.obj.id)].includes(o.userData.siteId)) { const bb = new THREE.Box3().setFromObject(o); let po = true; o.traverse((m) => { if (m.isMesh && !(m.material.polygonOffset)) po = false; }); out.push({ top: bb.max.y, po }); } });
    return out;
  });
  ok(Z.length === 2 && Math.abs(Z[0].top - Z[1].top) >= 0.0015 && Z.every((q) => q.po), 'Z-kovos: dvi persidengiančios dangos – aukščiai skiriasi ≥ 1,5 mm ir yra polygonOffset (' + JSON.stringify(Z) + ')');

  // žolė: sklypo ir aplinkos tinklai – ta pati medžiaga (spalva sutampa), tekstūra ≤ 512 px, kaukė nustatyta
  const Gz = await pg.evaluate(async () => {
    const A = N.App; A.newFromTemplate('seimos-100'); await new Promise((r) => setTimeout(r, 300));
    const c = A.v3.ctx, ms = [c.terrain, c.terrainPlot].filter(Boolean), src = (m) => (m.material.userData.vcSrc || m.material);
    const g = src(ms[0]);
    return { n: ms.length, same: ms.every((m) => src(m) === g), grass: !!g.userData.grass, tex: g.map && g.map.image && g.map.image.width, mip: g.map && g.map.generateMipmaps, aniso: g.map && g.map.anisotropy, far: A.v3.root.children.some((o) => o.userData.part === 'env-horizon' && src(o) === g) };
  });
  ok(Gz.n >= 2 && Gz.same && Gz.grass && Gz.tex <= 512 && Gz.mip && Gz.aniso >= 8 && Gz.far, 'žolė: viena medžiaga sklypui, išorei ir pagrindo žiedui; tekstūra ' + Gz.tex + ' px, mipmaps, anizotropija ' + Gz.aniso);

  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISI OK');
  await b.close(); srv.close(); process.exit(fails.length ? 1 : 0);
});
