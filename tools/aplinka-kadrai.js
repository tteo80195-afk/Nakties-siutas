#!/usr/bin/env node
/* APLINKA: kadrai „prieš / po“ 1600 × 900 (diena, vakaras, stambus planas) + FPS (vid. kadro laikas, programinis WebGL).
   Naudojimas: node tools/aplinka-kadrai.js <scena|visos> <žyma: pries|po> [--be-fps]   (APP_ROOT=/kelias/app – kita programos kopija „prieš“)
   Išvestis: docs/reports/kadrai/aplinka/<scena>-<žyma>-{diena,vakaras,stambiai}.jpg ir docs/reports/kadrai/aplinka/fps.csv.
   Scenos aprašytos SCENES (setup – JS programoje; tgt – taikinys (cm) arba daikto kategorija; cam – [theta, phi, radius] trims kadrams). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), APP = process.env.APP_ROOT || path.join(ROOT, 'app'), OUT = path.join(ROOT, 'docs', 'reports', 'kadrai', 'aplinka');
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const ADD = (cat, v) => `N.App.v3.setQuality('high'); N.App.newFromTemplate('seimos-100'); await new Promise(r=>setTimeout(r,600)); { const S=N.SkDaiktai; const r=S.add(N.App,'${cat}',${v|0}); } N.App.v3.setQuality('high'); N.App.v3.rebuild(N.App.p); await new Promise(r=>setTimeout(r,900));`;
const SCENES = {
  spa: { setup: ADD('sk-spa', 0), item: 'sk-spa', cam: [[0.7, 1.0, 9], [0.7, 1.05, 8], [0.4, 1.2, 4.2]] },
  'spa-apvalus': { setup: ADD('sk-spa', 3), item: 'sk-spa', cam: [[0.7, 1.0, 9], [0.7, 1.05, 8], [0.4, 1.2, 4.2]] },
  'spa-pripuciamas': { setup: ADD('sk-spa', 6), item: 'sk-spa', cam: [[0.7, 1.0, 9], [0.7, 1.05, 8], [0.4, 1.2, 4.2]] },
  'spa-pavesine': { setup: ADD('sk-spa', 9), item: 'sk-spa', cam: [[0.7, 1.0, 10], [0.7, 1.05, 9], [0.4, 1.2, 5]] },
  'saltas-kubilas': { setup: ADD('sk-saltas-kubilas', 0), item: 'sk-saltas-kubilas', cam: [[0.7, 1.0, 8], [0.7, 1.05, 7], [0.4, 1.2, 3.4]] },
  'saltas-kubilas-vonia': { setup: ADD('sk-saltas-kubilas', 3), item: 'sk-saltas-kubilas', cam: [[0.7, 1.0, 8], [0.7, 1.05, 7], [0.4, 1.2, 3.4]] },
  'saltas-kubilas-ledas': { setup: ADD('sk-saltas-kubilas', 6), item: 'sk-saltas-kubilas', cam: [[0.7, 1.0, 8], [0.7, 1.05, 7], [0.4, 1.2, 3.4]] },
  'saltas-kubilas-terasa': { setup: ADD('sk-saltas-kubilas', 9), item: 'sk-saltas-kubilas', cam: [[0.7, 1.0, 8], [0.7, 1.05, 7], [0.4, 1.2, 3.4]] },
  'pirtis-statine': { setup: ADD('sk-pirtis-statine', 0), item: 'sk-pirtis-statine', cam: [[0.7, 1.0, 12], [0.7, 1.05, 11], [0.5, 1.2, 5.5]] },
  'pirtis-statine-mini': { setup: ADD('sk-pirtis-statine', 3), item: 'sk-pirtis-statine', cam: [[0.7, 1.0, 12], [0.7, 1.05, 11], [0.5, 1.2, 5.5]] },
  'pirtis-statine-panorama': { setup: ADD('sk-pirtis-statine', 6), item: 'sk-pirtis-statine', cam: [[0.7, 1.0, 12], [0.7, 1.05, 11], [0.5, 1.2, 5.5]] },
  'pirtis-kubas': { setup: ADD('sk-pirtis-statine', 9), item: 'sk-pirtis-statine', cam: [[0.7, 1.0, 12], [0.7, 1.05, 11], [0.5, 1.2, 5.5]] },
  dusas: { setup: ADD('sk-dusas', 0), item: 'sk-dusas', cam: [[0.7, 1.0, 7], [0.7, 1.05, 6], [0.4, 1.2, 3.2]] },
  'dusas-ekranas': { setup: ADD('sk-dusas', 6), item: 'sk-dusas', cam: [[0.7, 1.0, 7], [0.7, 1.05, 6], [0.4, 1.2, 3.2]] },
  'dusas-aptvaras': { setup: ADD('sk-dusas', 12), item: 'sk-dusas', cam: [[0.7, 1.0, 7], [0.7, 1.05, 6], [0.4, 1.2, 3.2]] },
  'sodo-namelis': { setup: ADD('sk-sodo-namelis', 0), item: 'sk-sodo-namelis', cam: [[0.7, 1.0, 15], [0.7, 1.05, 13], [0.5, 1.2, 7]] },
  'sodo-namelis-kaimiskas': { setup: ADD('sk-sodo-namelis', 4), item: 'sk-sodo-namelis', cam: [[0.7, 1.0, 15], [0.7, 1.05, 13], [0.5, 1.2, 7]] },
  'sodo-namelis-a': { setup: ADD('sk-sodo-namelis', 8), item: 'sk-sodo-namelis', cam: [[0.7, 1.0, 15], [0.7, 1.05, 13], [0.5, 1.2, 7]] },
  'sodo-namelis-vienslaitis': { setup: ADD('sk-sodo-namelis', 12), item: 'sk-sodo-namelis', cam: [[0.7, 1.0, 15], [0.7, 1.05, 13], [0.5, 1.2, 7]] },
  baseinas: { setup: ADD('sk-baseinas', 0), item: 'sk-baseinas', cam: [[0.7, 1.0, 16], [0.7, 1.05, 14], [0.4, 1.22, 6.5]] },
  'baseinas-apvalus': { setup: ADD('sk-baseinas', 6), item: 'sk-baseinas', cam: [[0.7, 1.0, 16], [0.7, 1.05, 14], [0.4, 1.22, 6.5]] },
  'baseinas-natura': { setup: ADD('sk-baseinas', 10), item: 'sk-baseinas', cam: [[0.7, 1.0, 16], [0.7, 1.05, 14], [0.4, 1.22, 6.5]] },
  'baseinas-keramika': { setup: ADD('sk-baseinas', 1), item: 'sk-baseinas', cam: [[0.7, 1.0, 16], [0.7, 1.05, 14], [0.4, 1.22, 6.5]] },
  'baseinas-begalybes': { frontZ: true, setup: ADD('sk-baseinas', 8), item: 'sk-baseinas', cam: [[0.7, 1.0, 16], [0.7, 1.05, 14], [0.4, 1.22, 6.5]] },
  kubilas: { setup: ADD('sk-kubilas', 0), item: 'sk-kubilas', cam: [[0.7, 1.0, 9], [0.7, 1.05, 8], [0.4, 1.2, 4]] },
  'japonu-sodas': { empty: true, setup: ADD('sk-japonu-sodas', 0), item: 'sk-japonu-sodas', cam: [[0.7, 1.0, 12], [0.7, 1.05, 11], [0.3, 1.25, 4.5]] },
  zoles: { empty: true, setup: ADD('sk-zoles', 0), item: 'sk-zoles', cam: [[0.7, 1.0, 10], [0.7, 1.05, 9], [0.3, 1.3, 3.5]] },
  gelynas: { empty: true, setup: ADD('sk-gelynas', 0), item: 'sk-gelynas', cam: [[0.7, 1.0, 10], [0.7, 1.05, 9], [0.3, 1.3, 3.5]] },
  fontanas: { empty: true, setup: ADD('sk-fontanas', 0), item: 'sk-fontanas', cam: [[0.7, 1.0, 9], [0.7, 1.05, 8], [0.3, 1.25, 3.5]] },
  'japonu-tvenkinys': { empty: true, setup: ADD('sk-japonu-sodas', 4), item: 'sk-japonu-sodas', cam: [[0.7, 1.0, 12], [0.7, 1.05, 11], [0.3, 1.25, 4.5]] },
  'japonu-bonsai': { empty: true, setup: ADD('sk-japonu-sodas', 9), item: 'sk-japonu-sodas', cam: [[0.7, 1.0, 12], [0.7, 1.05, 11], [0.3, 1.25, 4.0]] },
  'fontanas-modernus': { empty: true, setup: ADD('sk-fontanas', 4), item: 'sk-fontanas', cam: [[0.7, 1.0, 9], [0.7, 1.05, 8], [0.3, 1.25, 3.5]] },
  'gelynas-levanda': { empty: true, setup: ADD('sk-gelynas', 6), item: 'sk-gelynas', cam: [[0.7, 1.0, 10], [0.7, 1.05, 9], [0.3, 1.3, 3.5]] },
  virtuve: { setup: ADD('sk-virtuve', 0), item: 'sk-virtuve', cam: [[0.7, 1.0, 9], [0.7, 1.05, 8], [0.3, 1.22, 4]] },
  pergola: { setup: ADD('sk-pergola', 0), item: 'sk-pergola', cam: [[0.7, 1.0, 11], [0.7, 1.05, 10], [0.3, 1.22, 5]] },
  siltnamis: { setup: ADD('sk-siltnamis', 0), item: 'sk-siltnamis', cam: [[0.7, 1.0, 10], [0.7, 1.05, 9], [0.3, 1.22, 4.5]] },
  lysves: { setup: ADD('sk-lysves', 0), item: 'sk-lysves', cam: [[0.7, 1.0, 9], [0.7, 1.05, 8], [0.3, 1.22, 4]] },
  sandeliukas: { setup: ADD('sk-sandeliukas', 0), item: 'sk-sandeliukas', cam: [[0.7, 1.0, 9], [0.7, 1.05, 8], [0.3, 1.22, 4]] },
  tvenkinys: { setup: ADD('sk-tvenkinys', 0), item: 'sk-tvenkinys', cam: [[0.7, 1.0, 11], [0.7, 1.05, 10], [0.3, 1.22, 4.5]] },
  aikstele: { setup: ADD('sk-aikstele', 0), item: 'sk-aikstele', cam: [[0.7, 1.0, 11], [0.7, 1.05, 10], [0.3, 1.22, 5]] },
  robotas: { setup: ADD('sk-robotas', 0), item: 'sk-robotas', cam: [[0.7, 1.0, 7], [0.7, 1.05, 6], [0.3, 1.25, 3]] },
  laistymas: { setup: ADD('sk-laistymas', 0), item: 'sk-laistymas', cam: [[0.7, 1.0, 9], [0.7, 1.05, 8], [0.3, 1.25, 4]] },
  'virtuve-sala': { setup: ADD('sk-virtuve', 8), item: 'sk-virtuve', cam: [[0.7, 1.0, 9], [0.7, 1.05, 8], [0.3, 1.22, 4]] },
  'virtuve-krosnis': { setup: ADD('sk-virtuve', 10), item: 'sk-virtuve', cam: [[0.7, 1.0, 9], [0.7, 1.05, 8], [0.3, 1.22, 4]] },
  'pergola-bio': { setup: ADD('sk-pergola', 6), item: 'sk-pergola', cam: [[0.7, 1.0, 11], [0.7, 1.05, 10], [0.3, 1.22, 5]] },
  'pergola-stiklas': { setup: ADD('sk-pergola', 8), item: 'sk-pergola', cam: [[0.7, 1.0, 11], [0.7, 1.05, 10], [0.3, 1.22, 5]] },
  'lysves-aukstos': { setup: ADD('sk-lysves', 6), item: 'sk-lysves', cam: [[0.7, 1.0, 9], [0.7, 1.05, 8], [0.3, 1.22, 4]] },
  'lysves-trys': { setup: ADD('sk-lysves', 9), item: 'sk-lysves', cam: [[0.7, 1.0, 9], [0.7, 1.05, 8], [0.3, 1.22, 4]] },
  'sandeliukas-plokscias': { setup: ADD('sk-sandeliukas', 3), item: 'sk-sandeliukas', cam: [[0.7, 1.0, 9], [0.7, 1.05, 8], [0.3, 1.22, 4]] },
  'tvenkinys-terasa': { setup: ADD('sk-tvenkinys', 4), item: 'sk-tvenkinys', cam: [[0.7, 1.0, 11], [0.7, 1.05, 10], [0.3, 1.22, 4.5]] },
  'virtuve-L': { setup: ADD('sk-virtuve', 6), item: 'sk-virtuve', cam: [[0.7, 1.0, 9], [0.7, 1.05, 8], [0.3, 1.22, 4.5]] },
  'siltnamis-pristatomas': { setup: ADD('sk-siltnamis', 6), item: 'sk-siltnamis', cam: [[0.7, 1.0, 10], [0.7, 1.05, 9], [0.3, 1.22, 4.5]] },
  'siltnamis-kupolas': { setup: ADD('sk-siltnamis', 8), item: 'sk-siltnamis', cam: [[0.7, 1.0, 10], [0.7, 1.05, 9], [0.3, 1.22, 4.5]] },
  'siltnamis-oranzerija': { setup: ADD('sk-siltnamis', 10), item: 'sk-siltnamis', cam: [[0.7, 1.0, 10], [0.7, 1.05, 9], [0.3, 1.22, 4.5]] },
  'sandeliukas-veranda': { setup: ADD('sk-sandeliukas', 6), item: 'sk-sandeliukas', cam: [[0.7, 1.0, 9], [0.7, 1.05, 8], [0.3, 1.22, 4.5]] },
  'sandeliukas-rastinis': { setup: ADD('sk-sandeliukas', 9), item: 'sk-sandeliukas', cam: [[0.7, 1.0, 9], [0.7, 1.05, 8], [0.3, 1.22, 4.5]] },
  'lauzaviete-dujos': { setup: ADD('sk-lauzaviete', 6), item: 'sk-lauzaviete', cam: [[0.7, 1.0, 8], [0.7, 1.05, 7], [0.3, 1.25, 3]] },
  'lauzaviete-cimineja': { setup: ADD('sk-lauzaviete', 8), item: 'sk-lauzaviete', cam: [[0.7, 1.0, 8], [0.7, 1.05, 7], [0.3, 1.25, 3]] },
  'pergola-pavesine': { setup: ADD('sk-pergola', 10), item: 'sk-pergola', cam: [[0.7, 1.0, 11], [0.7, 1.05, 10], [0.3, 1.22, 5]] },
  'tvenkinys-papludimys': { setup: ADD('sk-tvenkinys', 8), item: 'sk-tvenkinys', cam: [[0.7, 1.0, 11], [0.7, 1.05, 10], [0.3, 1.22, 4.5]] },
  'aikstele-siena': { setup: ADD('sk-aikstele', 6), item: 'sk-aikstele', cam: [[0.7, 1.0, 11], [0.7, 1.05, 10], [0.3, 1.22, 5]] },
  'aikstele-supuokles': { setup: ADD('sk-aikstele', 8), item: 'sk-aikstele', cam: [[0.7, 1.0, 11], [0.7, 1.05, 10], [0.3, 1.22, 5]] },
  'aikstele-lipimas': { setup: ADD('sk-aikstele', 10), item: 'sk-aikstele', cam: [[0.7, 1.0, 11], [0.7, 1.05, 10], [0.3, 1.22, 5]] },
  lauzaviete: { setup: ADD('sk-lauzaviete', 0), item: 'sk-lauzaviete', cam: [[0.7, 1.0, 8], [0.7, 1.05, 7], [0.3, 1.25, 3]] },
  sviestuvai: { empty: true, setup: ADD('sk-sodo-sviestuvai', 0), item: 'sk-sodo-sviestuvai', cam: [[0.7, 1.0, 10], [0.7, 1.05, 9], [0.3, 1.25, 4]] }
};
for (const k of ['virtuve', 'pergola', 'lauzaviete', 'siltnamis', 'lysves', 'sandeliukas', 'tvenkinys', 'aikstele', 'robotas', 'laistymas', 'baseinas']) if (SCENES[k]) SCENES[k + '-ziema'] = Object.assign({}, SCENES[k], { winter: true, setup: SCENES[k].setup + "; N.App.p.site.time = Object.assign({}, N.App.p.site.time, { season: 'winter' }); N.App.commit(); await new Promise(r=>setTimeout(r,800));" });
(async () => {
  const names = process.argv[2] === 'visos' || !process.argv[2] ? Object.keys(SCENES) : [process.argv[2]], tag = process.argv[3] || 'po', FPS = !process.argv.includes('--be-fps');
  fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, s) => { let p = path.join(APP, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
  await new Promise((r) => srv.once('listening', r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 900 } });
  pg.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  const rows = [];
  for (const name of names) {
    const S = SCENES[name]; if (!S) { console.log('nėra scenos', name); continue; }
    const ok = await pg.evaluate(new Function('return (async()=>{ try { ' + S.setup + '; await new Promise(r=>setTimeout(r,900)); N.App.v3.setQuality("med"); const _it=N.App.p.items.find(i=>i.cat==="' + S.item + '"); if(!_it) return false; window.__ghost={cat:_it.cat,x:_it.x,y:_it.y}; window.__frontZ=' + (!!S.frontZ) + '; if(' + (S.empty && tag === 'pries') + '){ N.App.p.items=N.App.p.items.filter(i=>i!==_it); N.App.p._rev=(N.App.p._rev||0)+1; N.App.v3.rebuild&&N.App.v3.rebuild(N.App.p); } return true; } catch(e){ return "ERR "+e.message; } })()'));
    if (ok !== true) { console.log(name, 'nepavyko:', ok); continue; }
    for (const [k, shot] of ['diena', 'vakaras', 'stambiai'].entries()) {
      const [th, ph, rr] = S.cam[k];
      const url = await pg.evaluate(async ([cat, th, ph, rr, night, k]) => {
        const v = N.App.v3, p = N.App.p, it = p.items.find((i) => i.cat === cat) || window.__ghost;
        N.App.select && N.App.select(null); N.App.sel = null; v.setMode('orbit'); v.cam.userData.noLod = true; /* d-furn tolimas LOD (viena plokščia medžiaga) kadruose išjungiamas */ v.setQuality(k === 0 ? 'med' : 'high');
        v.setDaylight(night ? { hour: 21.5, month: 7 } : { hour: 14, month: 6 }); v._setNight(night ? 1 : 0); v._nightMats && v._nightMats();
        v.orbit.target.set(it.x / 100, N.Terrain.ground(p, it.x, it.y) / 100 + 0.6, it.y / 100); v.orbit.radius = rr; v.orbit.phi = ph; { const hr = N.Terrain.houseRect(p), hc = [(hr.x0 + hr.x1) / 200, (hr.y0 + hr.y1) / 200]; let best = null; const S0 = p.site || {}, inP = (x, z) => x > ((S0.x || 0) + 120) / 100 && x < ((S0.x || 0) + (S0.w || 1e5) - 120) / 100 && z > ((S0.y || 0) + 120) / 100 && z < ((S0.y || 0) + (S0.d || 1e5) - 120) / 100; for (let a = 0; a < 12; a++) { const th2 = th + a * 0.5236; v.orbit.theta = th2; v._applyOrbit(); const d = Math.hypot(v.cam.position.x - hc[0], v.cam.position.z - hc[1]), sc = (inP(v.cam.position.x, v.cam.position.z) ? 100 : 0) + d - Math.abs(a - 0) * 0.05 + (window.__frontZ && Math.abs(v.cam.position.x - it.x / 100) < 4 && v.cam.position.z > it.y / 100 + 3 ? 500 : 0); if (!best || sc > best.sc) best = { sc, th2 }; } v.orbit.theta = best.th2; v._applyOrbit(); }
        const R = v.renderer; R.setPixelRatio(1); R.setSize(1600, 900, false); v.cam.aspect = 16 / 9; v.cam.updateProjectionMatrix(); v.dirty = true;
        for (let i = 0; i < 4; i++) { v.renderer.render(v.scene, v.cam); await new Promise((r) => setTimeout(r, 120)); }
        R.render(v.scene, v.cam); return R.domElement.toDataURL('image/jpeg', 0.9);
      }, [S.item, th, ph, rr, shot === 'vakaras', k]);
      fs.writeFileSync(path.join(OUT, `${name}-${tag}-${shot}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    }
    if (FPS) {
      const ms = await pg.evaluate(async (cat) => { const v = N.App.v3; v.setQuality('med'); v.setDaylight({ hour: 14, month: 6 }); v._setNight(0); const t = performance.now(); for (let i = 0; i < 20; i++) { v.dirty = true; v.renderer.render(v.scene, v.cam); } v.renderer.getContext().finish && v.renderer.getContext().finish(); return (performance.now() - t) / 20; }, S.item);
      rows.push(`${name},${tag},${ms.toFixed(1)}`);
    }
    console.log('OK', name, tag);
  }
  if (rows.length) { const f = path.join(OUT, 'fps.csv'); if (!fs.existsSync(f)) fs.writeFileSync(f, 'scena,žyma,ms_per_kadra_programinis_WebGL\n'); fs.appendFileSync(f, rows.join('\n') + '\n'); }
  await b.close(); srv.close();
})();
