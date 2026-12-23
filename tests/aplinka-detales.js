/* Aplinka (L): sklypo detalės 3D (parts3d/i-sklypas.js) – takų bortai, įvažiavimo bordiūras, cokolio žvyras, tvoros kraštas, terasos lentos, šviestuvai (naktį šviečia),
   konteineriai, vazonai; trys kokybės lygiai; z-kovų sluoksnių registras. Paleidimas: node tests/aplinka-detales.js */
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
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);

  const ids = await pg.evaluate(() => N.TEMPLATES.map((t) => t.id));
  const agg = await pg.evaluate(async (ids) => {
    const out = { n: 0, noDetail: [], sums: { kerbs: 0, gravel: 0, edge: 0, bins: 0, pots: 0, lamps: 0 } };
    for (const id of ids) {
      N.App.newFromTemplate(id); await new Promise((r) => setTimeout(r, 250));
      const d = N.App.v3.detail; out.n++;
      if (!d) { out.noDetail.push(id); continue; }
      const d2 = N.App.v3.detail2 || {}; // kiemo realumas (i-sklypas-realumas.js): nuogrinda vietoj cokolio žvyro, nauji konteineriai ir vazonai
      for (const k of Object.keys(out.sums)) out.sums[k] += (d[k] || 0) + (k === 'gravel' ? d2.blind || 0 : k === 'bins' ? d2.bins || 0 : k === 'pots' ? d2.pots || 0 : 0);
    }
    return out;
  }, ids);
  ok(errs.length === 0, `${agg.n} šablonų be konsolės klaidų (${errs.slice(0, 2).join(' | ')})`);
  ok(agg.noDetail.length === 0, 'visuose šablonuose detalės sudarytos (be: ' + agg.noDetail.join(',') + ')');
  ok(Object.values(agg.sums).every((v) => v > 0), 'visos detalių rūšys atsiranda: ' + JSON.stringify(agg.sums));

  // kritikas 4c9a: terasos lentų geometrinės linijos (moiré / z-kova) išjungtos
  const Bd = await pg.evaluate(async () => { N.App.newFromTemplate('dviaukstis-terasa'); await new Promise((r) => setTimeout(r, 500)); return N.App.v3.detail && N.App.v3.detail.boards; });
  ok(Bd === 0, 'terasa be plonų geometrinių lentų linijų (moiré / z-kovos šaltinis): ' + Bd);
  // trys kokybės lygiai
  const Q = await pg.evaluate(async () => {
    N.App.newFromTemplate('seimos-100'); await new Promise((r) => setTimeout(r, 500));
    const v = N.App.v3, res = {};
    for (const lv of ['low', 'med', 'high']) {
      v.setQuality(lv);
      const c = { med: [0, 0], high: [0, 0] };
      v.root.children.forEach((o) => { const g = o.userData && o.userData.gl; if (g) { c[g][1]++; if (o.layers.test(v.cam.layers)) c[g][0]++; } });
      res[lv] = { lvl: v.gfxLevel, medOn: c.med[0], medAll: c.med[1], highOn: c.high[0], highAll: c.high[1] };
    }
    return res;
  });
  ok(Q.low.lvl === 'low' && Q.low.medOn === 0 && Q.low.highOn === 0 && Q.low.medAll > 5, 'Žema: detalių nėra ' + JSON.stringify(Q.low));
  ok(Q.med.medOn === Q.med.medAll && Q.med.highOn === 0 && Q.med.highAll > 0, 'Vidutinė: pagrindinės detalės, be „Aukšta“ ' + JSON.stringify(Q.med));
  ok(Q.high.medOn === Q.high.medAll && Q.high.highOn === Q.high.highAll, 'Aukšta: visos detalės ' + JSON.stringify(Q.high));

  // naktį šviečia
  const Nt = await pg.evaluate(async () => {
    const v = N.App.v3; v.setQuality('high');
    const out = { day: null, night: null, lights: 0, lamps: v.lamps.filter((l) => l.kind === 'out').length };
    const glow = () => { let e = 0; v.root.traverse((o) => { if (o.isMesh && o.material && o.material.userData && o.material.userData.nightGlow) e = Math.max(e, o.material.emissiveIntensity); }); return e; };
    v._setNight(0); out.day = glow(); v._setNight(1); v._assignLamps(); out.night = glow();
    out.lights = v.lampLights.filter((L) => L.userData.tgt > 0).length;
    v._setNight(0);
    return out;
  });
  ok(Nt.lamps >= 4 && Nt.night > Nt.day * 20 && Nt.lights > 0, `vakare šviestuvai šviečia (galvutės ${Nt.day.toFixed(2)} → ${Nt.night.toFixed(2)}, realių šviesų ${Nt.lights}, lauko šviestuvų ${Nt.lamps})`);

  // konteineriai – kliūtys
  const Bn = await pg.evaluate(() => { const v = N.App.v3, wd = v.wd.get(0), b = (wd.boxes || []).find((x) => /^bin/.test(x.id)); if (!b) return null; const q = v._collide(b.c[0], b.c[1], 0); return { moved: Math.hypot(q[0] - b.c[0], q[1] - b.c[1]) }; });
  ok(Bn && Bn.moved > 20, 'šiukšlių konteineris – kliūtis ėjimo režime (išstumta ' + (Bn && Math.round(Bn.moved)) + ' cm)');

  // p.site.detail3d = false
  const Off = await pg.evaluate(async () => { N.App.p.site.detail3d = false; N.App.commit(); await new Promise((r) => setTimeout(r, 400)); let n = 0; N.App.v3.root.children.forEach((o) => { if (o.userData && o.userData.gl && /^det-/.test(o.userData.part)) n++; }); delete N.App.p.site.detail3d; return n; });
  ok(Off === 0, 'p.site.detail3d=false: detalių nėra');

  // z-kovų registras: dviem sluoksniams, kurių aukštis skiriasi < 2 mm, polygonOffset turi skirtis
  const L = await pg.evaluate(() => N.SiteDetail3D.LAYERS);
  let bad = [];
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (Math.abs(L[i].lift - L[j].lift) < 0.2 && L[i].off[1] === L[j].off[1]) bad.push(L[i].name + ' / ' + L[j].name);
  ok(bad.length === 0, 'z-kovų registras: sluoksniai skiriasi aukščiu ar polygonOffset (' + L.length + ' sluoksnių' + (bad.length ? '; sutampa: ' + bad.join(', ') : '') + ')');

  // z-kovos (pikseliais): kamera pajudinama 2 mm – kadrų skirtumas negali būti triukšmo (mirgėjimo) pobūdžio; trys atstumai, žemas kampas
  const Zf = await pg.evaluate(async () => {
    const out = [];
    for (const [id, slope] of [['seimos-100', null], ['su-garazu-120', null], ['kompaktiskas-110', { dz: 250, dir: 0 }]]) {
      N.App.newFromTemplate(id); if (slope) { N.App.applySlope('slope', slope); N.App.commit(); } await new Promise((r) => setTimeout(r, 600));
      const v = N.App.v3, p = N.App.p, hr = N.Terrain.houseRect(p), cx = (hr.x0 + hr.x1) / 2, cy = (hr.y0 + hr.y1) / 2;
      v.setQuality('high'); v.setMode('orbit'); v.renderer.setSize(640, 400, false); v.cam.aspect = 640 / 400; v.cam.updateProjectionMatrix();
      const shot = () => { v.dirty = true; v.renderer.render(v.scene, v.cam); const c = document.createElement('canvas'); c.width = 640; c.height = 400; const g = c.getContext('2d'); g.drawImage(v.renderer.domElement, 0, 0, 640, 400); return g.getImageData(0, 0, 640, 400).data; };
      for (const [th, ph, r] of [[0.5, 1.25, 16], [2.4, 1.3, 40], [3.5, 1.35, 80]]) {
        v.orbit.target.set(cx / 100, N.Terrain.ground(p, cx, cy) / 100, cy / 100); v.orbit.radius = r; v.orbit.theta = th; v.orbit.phi = ph; v._applyOrbit();
        const a = shot(); v.orbit.theta = th + 0.002 / r; v._applyOrbit(); const b = shot();
        let big = 0, n = 0; for (let i = 0; i < a.length; i += 4) { n++; const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); if (d > 120) big++; }
        out.push({ id, r, frac: big / n });
      }
    }
    return out;
  });
  ok(Zf.every((z) => z.frac < 0.008), 'z-kovos: kadrų skirtumas po 2 mm poslinkio < 0,8 % pikselių (aliasingas: tvoros, gyvatvorės, lapų kortelės; po sujungimo su naktis-cedreo šlaite 0,5–0,7 %, z-kovos duotų > 2 %) (' + Zf.map((z) => (z.frac * 100).toFixed(2) + '%').join(' ') + ')');
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISI OK');
  await b.close(); srv.close(); process.exit(fails.length ? 1 : 0);
});
