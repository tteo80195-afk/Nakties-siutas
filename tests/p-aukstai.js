// E3.1 (P, KELIONE 4): iki 3 antžeminių aukštų ir iki 2 rūsių (aukštai −2…2).
// Pradžia – šablonas „su-rusiu“ (−1, 0); pridedami 2 ir 3 aukštai bei rūsys −2 (kontūras kopijuojamas per dialogą),
// tikrinama: aukštų mygtukai (riba), 2D planas kiekviename aukšte, 3D tinkleliai su aukšto žyma, aukščiai (levelZ),
// sąmatos (takeoff) eilutės 3 aukštui ir −2 rūsiui, normos ir struktūra be klaidų, stogas virš viršutinio aukšto, atšaukimas.
// Paleidimas: node tests/p-aukstai.js  (paskutinė eilutė „AUKSTAI: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 2).join('')));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => N.App.newFromTemplate('su-rusiu'));
  await pg.waitForTimeout(1500);
  const wait = (ms) => pg.waitForTimeout(ms);
  const lv = () => pg.evaluate(() => ({ ids: N.App.p.levels.map((l) => l.idx), up: document.querySelector('#addUp').disabled, dn: document.querySelector('#addDn').disabled, cur: N.App.level, u: N.App.hist.u.length }));
  /** Aukšto pridėjimas mygtuku; dialogas „Kopijuoti kontūrą“. */
  const add = async (up) => {
    await pg.click(up ? '#addUp' : '#addDn'); await wait(300);
    const has = await pg.$('#dlg[open] button[value="copy"]');
    if (has) { await pg.click('#dlg[open] button[value="copy"]'); await wait(600); }
  };

  let s = await lv();
  chk(JSON.stringify(s.ids) === '[-1,0]', 'pradžia: šablone rūsys −1 ir 1 aukštas', JSON.stringify(s));
  await add(true); await add(true);
  s = await lv();
  chk(JSON.stringify(s.ids) === '[-1,0,1,2]' && s.cur === 2, 'pridėti 2 ir 3 aukštai (aktyvus – 3 aukštas)', JSON.stringify(s));
  chk(s.up === true && s.dn === false, '3 aukštas – viršutinė riba: „+ aukštas“ išjungtas, „+ rūsys“ veikia', JSON.stringify(s));
  const u1 = s.u;
  await add(false);
  s = await lv();
  chk(JSON.stringify(s.ids) === '[-2,-1,0,1,2]' && s.cur === -2, 'pridėtas rūsys −2', JSON.stringify(s));
  chk(s.up === true && s.dn === true, 'rūsys −2 – apatinė riba: abu pridėjimo mygtukai išjungti', JSON.stringify(s));
  // mygtukas ties riba nieko nedaro
  await pg.evaluate(() => { N.App.addLevel(true); N.App.addLevel(false); }); await wait(200);
  s = await lv();
  chk(s.ids.length === 5 && !(await pg.$('#dlg[open]')), 'virš ribų aukštai nepridedami (−2…2)', JSON.stringify(s));
  const names = await pg.evaluate(() => [...document.querySelectorAll('#flist .flr')].map((e) => e.firstChild.textContent));
  chk(JSON.stringify(names) === JSON.stringify(['3 aukštas', '2 aukštas', '1 aukštas', 'Rūsys', 'Rūsys −2']), 'aukštų sąraše – 3 aukštas … Rūsys −2', JSON.stringify(names));

  // laiptai: rūsys −2 → −1 (tie patys laiptai kaip −1 → 0), 2 → 3 aukštas (kaip 1 → 2 nėra – kopijuojami −1 laiptai)
  await pg.evaluate(() => {
    const A = N.App, st = A.p.items.find((i) => i.level === -1 && N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs);
    [-2, 0, 1].forEach((l) => { if (!A.p.items.some((i) => i.level === l && N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs)) A.p.items.push(Object.assign(JSON.parse(JSON.stringify(st)), { id: N.uid('i'), level: l })); });
    A.commit();
  });
  await wait(800);

  // 2D: kiekviename aukšte matomi kambariai
  for (const l of [2, 1, -1, -2]) {
    const r = await pg.evaluate((l) => { N.App.setLevel(l); N.App.plan.render(); return { rooms: N.App.p.rooms.filter((q) => q.level === l).length, svg: document.querySelectorAll('#svg [data-k="r"]').length, area: N.Core.areas.levelArea(N.App.p, l).naud }; }, l);
    chk(r.rooms > 0 && r.svg >= r.rooms && r.area > 20, `2D: ${l < 0 ? 'rūsys ' + l : l + 1 + ' aukštas'} – kambariai nubraižyti, plotas ${Math.round(r.area)} m²`, JSON.stringify(r));
  }

  // aukščiai
  const z = await pg.evaluate(() => [-2, -1, 0, 1, 2].map((i) => N.levelZ(N.App.p, i)));
  chk(z[0] < z[1] && z[1] < z[2] && z[2] === 0 && z[3] > 0 && z[4] > z[3], 'aukštų altitudės didėja nuo −2 iki 3 aukšto', JSON.stringify(z));

  // 3D
  await pg.evaluate(() => { N.App.setLevel(2); if (N.App.v3) N.App.v3.setProject(N.App.p); });
  await wait(1500);
  const t3 = await pg.evaluate(() => {
    const v = N.App.v3; if (!v) return null;
    const by = {}; let roofTop = -1e9, l2top = -1e9, lm2 = 1e9;
    v.scene.traverse((o) => {
      const ud = o.userData || {}; if (!o.isMesh) return;
      if (ud.level != null) by[ud.level] = (by[ud.level] || 0) + 1;
      const bx = new THREE.Box3().setFromObject(o);
      if (ud.stage === 'roof') roofTop = Math.max(roofTop, bx.max.y);
      if (ud.level === 2 && ud.part === 'wall') l2top = Math.max(l2top, bx.max.y);
      if (ud.level === -2 && ud.part === 'wall') lm2 = Math.min(lm2, bx.min.y);
    });
    return { by, roofTop, l2top, lm2, zm2: N.levelZ(N.App.p, -2) / 100 };
  });
  chk(t3 && t3.by[2] > 0 && t3.by[-2] > 0 && t3.by[1] > 0 && t3.by[-1] > 0, '3D: tinkleliai 3 aukšte ir rūsyje −2', t3 && JSON.stringify(t3.by));
  chk(t3 && t3.l2top > 0 && t3.roofTop >= t3.l2top - 0.05, '3D: stogas virš 3 aukšto sienų', t3 && JSON.stringify({ roof: t3.roofTop, l2: t3.l2top }));
  chk(t3 && t3.lm2 <= t3.zm2 + 0.05, '3D: rūsio −2 sienos – žemiau rūsio −1', t3 && JSON.stringify({ lm2: t3.lm2, z: t3.zm2 }));
  const vis = await pg.evaluate(async () => {
    const v = N.App.v3, cnt = (l) => { let n = 0; v.scene.traverse((o) => { if (o.isMesh && o.userData.level === l && o.visible) n++; }); return n; };
    N.App.setLevel(-2); await new Promise((r) => setTimeout(r, 200));
    return { m2: cnt(-2), top: cnt(2) };
  });
  chk(vis.m2 > 0, '3D: pasirinkus rūsį −2 jo tinkleliai matomi', JSON.stringify(vis));

  // sąmata, normos, struktūra
  const est = await pg.evaluate(() => {
    const p = N.App.p; N.Core.derive.invalidate(p); const D = N.Core.derive(p), out = {};
    try { const L = D.takeoff.lines; out.n2 = L.filter((l) => l.level === 2).length; out.nm2 = L.filter((l) => l.level === -2).length; out.slab2 = L.some((l) => l.sub === 'slab:2'); out.pam = L.filter((l) => l.code === 'PAM-04').map((l) => l.level); out.shell2 = L.filter((l) => l.sub === 'shell:2').length; } catch (e) { out.terr = e.message; }
    try { out.total = D.cost.total; out.costLv = D.cost.lines.filter((l) => /3 aukšt|Rūsys −2|rūsi/i.test(l.name || '')).length; } catch (e) { out.cerr = e.message; }
    try { out.norms = D.norms.list.length; } catch (e) { out.nerr = e.message; }
    try { out.price = !!D.price; out.areas = D.areas && Object.keys(D.areas).length; } catch (e) { out.perr = e.message; }
    try { out.str = N.Core.structure ? Object.keys(N.Core.structure).length : 0; } catch (e) { out.serr = e.message; }
    return out;
  });
  chk(!est.terr && est.n2 > 0 && est.slab2 && est.shell2 > 0, 'sąmata: 3 aukšto sienos ir perdanga po 3 aukštu', JSON.stringify(est));
  chk(!est.terr && est.nm2 > 0 && est.pam.includes(-2) && est.pam.includes(-1), 'sąmata: rūsio −2 eilutės (kasimas, sienos, plokštė)', JSON.stringify(est));
  chk(!est.cerr && est.total > 0 && !est.nerr && est.norms >= 0 && !est.perr, 'sąmata, kaina ir normos skaičiuojamos be klaidų', JSON.stringify(est));
  // sąmata didesnė nei be naujų aukštų
  const tot0 = await pg.evaluate(() => { const p = JSON.parse(JSON.stringify(N.App.p)); p.levels = p.levels.filter((l) => l.idx >= -1 && l.idx <= 0); ['rooms', 'walls', 'openings', 'items'].forEach((k) => (p[k] = p[k].filter((x) => x.level == null || (x.level >= -1 && x.level <= 0)))); return N.estimate(N.normalize(p)).total; });
  chk(est.total > tot0 * 1.3, 'sąmata su 3 aukštais ir 2 rūsiais gerokai didesnė', JSON.stringify({ su: Math.round(est.total), be: Math.round(tot0) }));

  // skydelis: sąmatos ir normų kortelės atsidaro su visais aukštais
  const tabs = await pg.evaluate(async () => {
    const out = {}, A = N.App;
    for (const st of ['cost', 'build', 'docs', 'plan']) { try { A.setStep(st); A.renderPanel(); out[st] = 'ok'; } catch (e) { out[st] = e.message; } }
    try { A.setStep('cost'); A.normsOpen = true; A.renderPanel(); A.normsOpen = false; A.setStep('plan'); out.norms = 'ok'; } catch (e) { out.norms = e.message; }
    await new Promise((r) => setTimeout(r, 400));
    return out;
  });
  chk(Object.values(tabs).every((v) => v === 'ok'), 'skydelio kortelės (sąmata, normos) be klaidų', JSON.stringify(tabs));

  // atšaukimas: grąžina iki rūsio −2 pridėjimo
  await pg.evaluate(() => { N.App.setLevel(0); });
  let n = 0; while ((await lv()).ids.includes(-2) && n++ < 8) { await pg.evaluate(() => N.App.undo()); await wait(200); }
  s = await lv();
  chk(!s.ids.includes(-2) && s.ids.includes(2) && s.dn === false, 'atšaukus rūsys −2 dingsta, 3 aukštas lieka, „+ rūsys“ vėl įjungtas', JSON.stringify(s) + ' u1=' + u1);

  chk(errs.length === 0, 'naršyklėje klaidų nėra', errs.slice(0, 4).join(' | '));
  console.log(`AUKSTAI: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
