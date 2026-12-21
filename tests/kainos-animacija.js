// K (E11): statybų animacija – parts3d/g-statyba.js + simui.js. Naršyklėje: šablonas → Statyba → ▶ Statyti → pauzė skirtingomis dienomis:
// kasimas (ekskavatorius), klojiniai, betonavimas (pamatai kyla), sienos kyla eilėmis, stogo karkasas ir danga, fasadas (pastoliai), baigta (technikos nėra).
// Ekrano kopijos: OUT (numatyta docs/reports/animacija-*.png). Naudojimas: node tests/kainos-animacija.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), APP = path.join(ROOT, 'app');
const OUT = process.env.OUT || path.join(ROOT, 'docs/reports');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const PORT = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if ((m.type() === 'error' || /animacija/.test(m.text())) && !/favicon/.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${PORT}/`);
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => { try { localStorage.clear(); if (window.N && N.LS) N.LS.set('nk-ui-version', 'builder'); } catch (e) {} });
  await pg.click('#start [data-act="templates"]'); await pg.waitForTimeout(800);
  await (await pg.$('[data-tpl="seimos-100"]')).click();
  await pg.waitForTimeout(1500);
  await pg.click('#steps li[data-step="build"]');
  await pg.waitForTimeout(1000);
  chk(await pg.evaluate(() => !!(N.View3D && N.View3D.prototype.setBuildAnim && N.Schedule.animPlan)), 'View3D.setBuildAnim ir Schedule.animPlan yra');
  // „Statybų video“ mygtukas Statybos skydelyje (P tvarkyklė data-act="buildvideo"): yra prieš paleidžiant ir statant
  chk(await pg.isVisible('#pb [data-act="buildvideo"]'), 'Statybos skydelyje – mygtukas „Statybų video“ (prieš paleidžiant)');
  await pg.click('[data-act="simstart"]');
  await pg.waitForTimeout(800);
  chk(await pg.isVisible('#pb [data-act="buildvideo"]'), 'mygtukas „Statybų video“ ir statant');
  // sustabdome ir šokame į pasirinktas dienas (greitis 0 – kadras nekinta)
  const seek = (day) => pg.evaluate((d) => { const A = N.App; A.p.sim.status = 'paused'; A.p.sim.day = d; A.applyStage(); A.v3._bStep(true); A.v3.dirty = true; }, day);
  const info = () => pg.evaluate(() => {
    const v = N.App.v3, a = v.bAnim, F = v._bF;
    let clipped = 0, ghosts = 0, visible = 0;
    v.root.children.forEach((o) => { if (o.visible) visible++; o.traverse((m) => { if (m.isMesh && m.material) { (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => { if (x.clippingPlanes && x.clippingPlanes.length) clipped++; }); if (m.userData.ghost && m.visible) ghosts++; } }); });
    return { on: !!a, items: (v._bItems || []).map((i) => i.name || (i.wk != null ? 'worker' : 'obj')), clipped, ghosts, visible, rises: F ? F.rises.map((r) => r.g + ':' + r.f.toFixed(2)) : [], act: F ? F.act.map((x) => x.s.key + '/' + (x.ph && x.ph.id)) : [] };
  });
  const plan = await pg.evaluate(() => JSON.parse(JSON.stringify(N.Schedule.animPlan(N.App.p.sim))));
  const ph = (kind, id) => { const s = plan.find((x) => x.kind === kind); const f = s && s.phases.find((q) => q.id === id); return f ? (f.t0 + f.t1) / 2 : null; };
  const shot = async (name) => { await pg.waitForTimeout(1200); try { await pg.screenshot({ path: path.join(OUT, 'animacija-' + name + '.png') }); } catch (e) { /* ekrano kopija neprivaloma */ } };

  const dDig = ph('prep', 'dig');
  await seek(dDig); let I = await info();
  chk(I.on && I.items.includes('ekskavatorius') && I.items.filter((x) => x === 'worker').length >= 1, 'kasimas: ekskavatorius ir dirbantieji (' + I.items.join(',') + '; fazė ' + I.act.join(',') + ')');
  await shot('1-kasimas');
  const dForm = ph('found', 'form');
  await seek(dForm); I = await info();
  chk(I.items.includes('obj') && !I.items.includes('ekskavatorius'), 'klojiniai: klojinių objektas, ekskavatoriaus nebėra');
  const dPour = ph('found', 'pour');
  await seek(dPour); I = await info();
  chk(I.items.includes('betono maišyklė') && I.rises.some((r) => r.startsWith('found')), 'betonavimas: maišyklė, pamatai kyla (' + I.rises.join(',') + ')');
  await shot('2-betonavimas');
  const dWalls = ph('frame', 'walls') || ph('walls', 'walls');
  await seek(dWalls); I = await info();
  chk(I.items.includes('kranas') && I.rises.some((r) => r.startsWith('shell')) && I.clipped > 0, 'sienos kyla eilėmis: kranas, kirpimas aktyvus (' + I.clipped + ' medžiagų; ' + I.rises.join(',') + ')');
  const f1 = await pg.evaluate(() => N.App.v3._bF.rises.find((r) => r.g === 'shell').f);
  const dWalls2 = dWalls + (ph('frame', 'slab') || dWalls) - dWalls + 0.0001;
  await shot('3-sienos');
  await seek(plan.find((x) => x.kind === 'frame' || x.kind === 'walls').phases[0].t0 + 0.2 * (plan.find((x) => x.kind === 'frame' || x.kind === 'walls').phases[0].t1 - plan.find((x) => x.kind === 'frame' || x.kind === 'walls').phases[0].t0));
  const f0 = await pg.evaluate(() => { const r = N.App.v3._bF.rises.find((q) => q.g === 'shell'); return r ? r.f : 0; });
  chk(f0 < f1 + 1e-9, `sienų kilimas didėja (${f0.toFixed(2)} → ${f1.toFixed(2)})`);
  const dRoof = ph('frame', 'roof') || ph('roof', 'truss');
  await seek(dRoof); I = await info();
  chk(I.rises.some((r) => r.startsWith('roof')), 'stogas: karkasas / danga kyla (' + I.rises.join(',') + ', šmėklų ' + I.ghosts + ')');
  await shot('4-stogas');
  const dFac = ph('facade', 'finish') || ph('facade', 'insul');
  await seek(dFac); I = await info();
  chk(I.items.includes('pastoliai') && I.rises.some((r) => r.startsWith('facade')), 'fasadas: pastoliai ir apdaila kyla');
  await shot('5-fasadas');
  await pg.evaluate(() => { N.App.renderPanel(); });
  await pg.waitForTimeout(300);
  const pn = await pg.evaluate(() => ({ phase: (document.querySelector('.simphase') || {}).textContent, now: !!document.querySelector('.cashw .cnow'), bars: document.querySelectorAll('.cashw rect.cb').length, info: (document.querySelector('.cashinfo') || {}).textContent }));
  chk(pn.phase && pn.phase.length > 5 && pn.now && pn.bars > 1, `skydelis: fazė „${pn.phase}“, išlaidų grafikas su šiandienos žyme (${pn.bars} mėn.; ${pn.info})`);
  await shot('5b-skydelis');
  const dInt = ph('interior', 'paint');
  await seek(dInt); I = await info();
  chk(I.on && I.rises.length === 0, 'vidaus darbai: kirpimo nebėra (visi korpusai pastatyti)');
  chk(await pg.evaluate(() => N.App.v3.cutaway === true), 'vidaus darbų etape automatiškai rodomas pjūvis');
  await shot('6-vidus');
  await seek(plan[plan.length - 1].t1 + 0.1); await pg.evaluate(() => { N.App.p.sim.status = 'done'; N.App.applyStage(); });
  I = await info();
  chk(!I.on && I.clipped === 0 && (await pg.evaluate(() => N.App.v3.cutaway === false)) && !(await pg.evaluate(() => !!N.App.v3._bGroup)), 'baigus: animacija išjungta, technikos ir kirpimo nėra');
  // statybų laiko skritulys: recordVideo({kind:'build'}) – kadras po kadro, be klaidų, po įrašo animacija išjungta
  await pg.evaluate(() => { const A = N.App; A.p.sim.status = 'paused'; A.p.sim.day = 5; A.applyStage(); });
  const vid = await pg.evaluate(async () => {
    const v = N.App.v3;
    if (!v.canRecordFrames()) return { skip: true };
    try { const blob = await v.recordVideo({ kind: 'build', w: 320, h: 180, fps: 6, seconds: 3, quality: 'fast', titles: false }); return { bytes: blob.size, frames: v.lastVideoStats.frames, anim: !!v.bAnim, day: Math.round(v.bAnim.day) }; } catch (e) { return { err: String(e && e.message) }; }
  });
  chk(vid.skip || (vid.bytes > 500 && vid.anim && vid.day === 5), 'statybų video (laiko skritulys, po įrašo grąžinama simuliacijos diena): ' + JSON.stringify(vid));
  // pagrindinis krūvis: nėra klaidų, 3D matomi objektai
  // šablonų įvairovė: rūsys, mansarda, plokščias / vienšlaitis / drugelio stogas, 3 aukštai – animacija per visą statybų laiką be klaidų
  const VAR = ['su-rusiu', 'mansarda-130', 'vienslaitis-100', 'atriumas-170', 'miesto-3', 'drugelis-110'];
  const vr = [];
  for (const id of VAR) {
    await pg.evaluate((id) => { N.App.newFromTemplate(id); }, id); await pg.waitForTimeout(500);
    await pg.click('#steps li[data-step="build"]'); await pg.waitForTimeout(300);
    const has = await pg.$('[data-act="simstart"]'); if (has) { await has.click(); await pg.waitForTimeout(300); }
    vr.push(await pg.evaluate((id) => {
      const A = N.App, v = A.v3, plan = N.Schedule.animPlan(A.p.sim), tot = Math.max(...plan.map((s) => s.t1));
      A.p.sim.status = 'paused'; let bad = '';
      for (let i = 0; i <= 12 && !bad; i++) { try { A.p.sim.day = (tot * i) / 12; A.applyStage(); v._bStep(true); v.renderer.render(v.scene, v.cam); } catch (e) { bad = i + ': ' + String(e).slice(0, 80); } }
      return { id, stages: plan.length, bad, on: !!v.bAnim };
    }, id));
  }
  chk(vr.every((x) => x.stages >= 8 && !x.bad && x.on), 'įvairūs šablonai (' + VAR.join(', ') + '): animacija per visą laiką be klaidų', vr);
  // G4 (savininkas 2026-12-21): gyva statyba – kiekviename etape kas nors juda (technika, aura figūros su įrankiais), dalelės (dulkės, žiežirbos, purslai, vanduo)
  const g4 = [];
  for (const id of ['su-rusiu', 'cabin-40']) {
    await pg.evaluate((id) => { N.App.newFromTemplate(id); }, id); await pg.waitForTimeout(500);
    await pg.click('#steps li[data-step="build"]'); await pg.waitForTimeout(300);
    const has = await pg.$('[data-act="simstart"]'); if (has) { await has.click(); await pg.waitForTimeout(300); }
    g4.push(await pg.evaluate((id) => {
      const A = N.App, v = A.v3, plan = N.Schedule.animPlan(A.p.sim); A.p.sim.status = 'paused';
      const snap = () => { let h = 0; (v._bItems || []).forEach((it) => it.m.traverse((o) => { h += o.position.x * 1.1 + o.position.y * 1.3 + o.position.z * 1.7 + o.rotation.x * 2.1 + o.rotation.y * 2.3 + o.rotation.z * 2.9; })); return h; };
      const still = [], seen = { dust: 0, spark: 0, splash: 0, water: 0, puff: 0 }; let err = '', roles = {}, models = {};
      plan.forEach((s) => [0.15, 0.5, 0.85].forEach((u) => {
        try {
          const day = s.t0 + (s.t1 - s.t0) * u; A.p.sim.day = day; A.applyStage(); v._bStep(true);
          let now = performance.now(); for (let k = 0; k < 60; k++) { now += 50; v._bMove(day, now); }
          const a = snap(); for (let k = 0; k < 14; k++) { now += 50; v._bMove(day, now); }
          if (Math.abs(a - snap()) < 1e-6) still.push(s.key + '@' + u);
          Object.keys(seen).forEach((k) => { const S = v._bFxS && v._bFxS[k]; if (S) { let n = 0; for (let j = 0; j < S.n; j++) if (S.ag[j] < 1) n++; seen[k] = Math.max(seen[k], n); } });
          (v._bItems || []).forEach((it) => { if (it.role) roles[it.role] = 1; if (it.m.userData.upd && !it.role) models[it.name || (it.pane ? 'pane' : 'upd')] = 1; });
          v.renderer.render(v.scene, v.cam);
        } catch (e) { err = String(e).slice(0, 100); }
      }));
      return { id, stages: plan.length, still, err, seen, roles: Object.keys(roles), models: Object.keys(models) };
    }, id));
  }
  chk(g4.every((x) => x.stages >= 12 && !x.still.length && !x.err), 'G4: kiekviename etape (3 momentai) kas nors juda – technika / aura figūros su įrankiais', g4.map((x) => ({ id: x.id, stages: x.stages, still: x.still, err: x.err })));
  chk(g4[0].seen.dust > 0 && g4[0].seen.spark > 0 && g4[0].seen.splash > 0 && g4[0].seen.puff > 0, 'G4: dalelės – dulkės, žiežirbos, betono purslai ir plytų dulkelės atsiranda', g4[0].seen);
  chk(['mason', 'hammer', 'carry', 'weld', 'paint', 'plaster', 'screed'].every((r) => g4[0].roles.includes(r)), 'G4: aura figūros dirba skirtingus darbus (mūrininkas, plaktukas, nešimas, suvirinimas, dažymas, tinkavimas, lyginamasis)', g4[0].roles);
  // G4: 3 animacijos kokybės lygiai – mažesnė kokybė = mažiau dalelių ir dirbančiųjų; mygtukai Statybos skydelyje; kranas kelia santvarą (stogo etape)
  const q3 = await pg.evaluate(() => {
    const A = N.App, v = A.v3, plan = N.Schedule.animPlan(A.p.sim); A.p.sim.status = 'paused';
    const roof = plan.find((s) => /roof/.test(s.kind || (s.anim && s.anim.kind) || '')) || plan[4];
    const out = {};
    [0, 1, 2].forEach((q) => {
      v.setBuildQuality(q);
      const day = (roof.t0 + roof.t1) / 2; A.p.sim.day = day; A.applyStage(); v._bStep(true);
      let now = performance.now(); for (let k = 0; k < 80; k++) { now += 50; v._bMove(day, now); }
      let live = 0; Object.keys(v._bFxS).forEach((k) => { const S = v._bFxS[k]; for (let j = 0; j < S.n; j++) if (S.ag[j] < 1) live++; });
      out[q] = { workers: (v._bItems || []).filter((it) => it.role).length, live, aura: (v._bItems || []).some((it) => it.role && it.m.children[0].children.length > 5) };
    });
    v.setBuildQuality(2);
    return { out, btn: !!document.querySelector('[data-bq]') };
  });
  chk(q3.out[0].workers <= 2 && q3.out[1].workers <= 4 && q3.out[0].workers <= q3.out[2].workers && q3.out[0].live <= q3.out[2].live, 'G4: 3 kokybės lygiai – maža kokybė turi mažiau dirbančiųjų ir dalelių', q3.out);
  // 10 etaloninių namų (P, data/etalonai-10): animacija per visą laiką be klaidų, namas telpa į kadrą (tikslus kadravimas _bFit: gabaritinės dėžės kampai matomoje dalyje)
  const E10 = path.join(__dirname, '..', 'data', 'etalonai-10');
  const e10 = fs.existsSync(E10) ? fs.readdirSync(E10).filter((f) => /^\d\d-.*\.json$/.test(f) && !/saltiniai|fiksuota/.test(f)) : [];
  const er = [];
  for (const f of e10) {
    const json = JSON.parse(fs.readFileSync(path.join(E10, f), 'utf8'));
    await pg.evaluate((j) => { N.App.setProject(N.normalize(j), true); const st = document.getElementById('start'); if (st) st.style.display = 'none'; }, json); await pg.waitForTimeout(500);
    await pg.click('#steps li[data-step="build"]'); await pg.waitForTimeout(300);
    const has = await pg.$('[data-act="simstart"]'); if (has) { await has.click(); await pg.waitForTimeout(300); }
    er.push(await pg.evaluate((id) => {
      const A = N.App, v = A.v3, plan = N.Schedule.animPlan(A.p.sim), tot = Math.max(...plan.map((s) => s.t1));
      A.p.sim.status = 'paused'; let bad = '';
      for (let i = 0; i <= 12 && !bad; i++) { try { A.p.sim.day = (tot * i) / 12; A.applyStage(); v._bStep(true); v.renderer.render(v.scene, v.cam); } catch (e) { bad = i + ': ' + String(e).slice(0, 80); } }
      // namo gabaritinės dėžės kampai matomi kadre (NDC |x|,|y| ≤ 1)
      const b = v._bbox(), top = Math.max(0, ...A.p.levels.map((l) => l.idx)), H = (N.levelZ(A.p, top) + (N.getLevel(A.p, top) || { height: 280 }).height) / 100;
      v.cam.updateMatrixWorld(true); let out = 0;
      [b.x0, b.x1].forEach((x) => [b.y0, b.y1].forEach((z) => [0, H].forEach((y) => { const q = v.cam.position.clone().set(x / 100, y, z / 100).project(v.cam); if (Math.abs(q.x) > 1 || Math.abs(q.y) > 1) out++; })));
      return { id, stages: plan.length, bad, out };
    }, f));
  }
  chk(!e10.length || (er.length === e10.length && er.every((x) => x.stages >= 8 && !x.bad && x.out === 0)), `10 etaloninių namų (${e10.length}): animacija per visą laiką be klaidų, namas telpa kadre`, er.filter((x) => x.bad || x.out));
  chk(!errs.length, 'be klaidų konsolėje ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.close();
  console.log(bad ? `ANIMACIJA: KLAIDA ${bad}` : `ANIMACIJA: OK ${ok}/${ok + bad}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
