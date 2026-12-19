/* Virtuvės planuotojas (kitchen.js): visų šablonų su virtuve automatinis išdėstymas ir patikros, formų perjungimas,
   skydelio mygtukai, tempimas plane, sąmata, išklotinės ir 3D.
   Tikrina kiekvienam šablonui: išdėstymas rastas, 0 užstotų durų ir langų, darbo trikampis normoje (suma 3,6–7,9 m,
   kraštinės 1,2–2,7 m), darbinis paviršius ≥ 60 cm, kaitlentė ≥ 30 cm nuo aukštos spintos / sienos, praėjimai,
   kiekvienos eilės modulių pločių suma = eilės ilgis ±5 cm, užpildai ≤ 5 cm, viršutinės spintelės ne virš langų.
   Paleidimas: node tests/virtuve.js  (OUT=katalogas – plano ir 3D nuotraukos; numatyta /tmp/virtuve) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const OUT = process.env.OUT || '/tmp/virtuve';
fs.mkdirSync(OUT, { recursive: true });
let PORT = +(process.env.PORT || 0); // 0 – laisvas prievadas (lygiagretūs testai nesusiduria)
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
}).listen(PORT, () => { PORT = srv.address().port; });
const SHOTS = ['seimos-100', 'erdvus-120', 'su-rusiu', 'dvibutis', 'mini-barn-60'];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|deprecated/.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${PORT}/`);
  await pg.waitForTimeout(1500);
  const fails = [];
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

  /* ---------- 1. Visi šablonai su virtuve ---------- */
  const R = await pg.evaluate(() => {
    const G = N.G, K = N.Kitchen, out = [];
    const BASE = /^(base|drawer|sink|dish|hob|corner|filler|tall)$/;
    for (const t of N.TEMPLATES) {
      const p = N.normalize(t.build());
      for (const r of p.rooms.filter((q) => K.eligible(p, q))) {
        const t0 = performance.now();
        const res = K.generate(p, r, { auto: true });
        const ms = performance.now() - t0;
        const o = { id: t.id, room: r.name, ms: Math.round(ms), ok: !!res.ok, err: res.err || null, shape: res.shape };
        if (!res.items) { out.push(o); continue; }
        const its = p.items.filter((i) => i.kg === r.id);
        let ch = K.checks(p, r);
        // Modulis A: praėjimas ≥ 120 cm (R-KIT-PASSAGE) – jei trukdo tik ne virtuvės baldai, „Patraukti baldus“ (fixPassage) turi jį sutvarkyti
        const pc = ch.find((c) => c.code === 'pass');
        if (pc && !pc.ok && pc.fix === 'pass' && ch.filter((c) => !c.ok).length === 1 && K.fixPassage(p, r)) { o.passFixed = true; ch = K.checks(p, r); }
        o.bad = ch.filter((c) => !c.ok).map((c) => c.code + ': ' + c.msg);
        o.tri = (ch.find((c) => c.code === 'tri') || {}).ok;
        o.open = (ch.find((c) => c.code === 'open') || {}).ok;
        o.n = its.filter((i) => i.km !== 'top' && i.km !== 'stool').length;
        // eilių modulių sumos
        o.runs = res.L.R.map((q) => {
          const role = q.role;
          const sum = its.filter((i) => i.kr === role && BASE.test(i.km)).reduce((s, i) => s + (i.km === 'corner' ? 90 : N.itemDims(i).w), 0);
          return { role, len: Math.round((q.o1 - q.o0) * 10) / 10, sum: Math.round(sum * 10) / 10 };
        });
        o.fill = Math.max(0, ...its.filter((i) => i.km === 'filler').map((i) => N.itemDims(i).w));
        // viršutinės spintelės ir gartraukis – ne virš lango
        const ctx = K.context(p, r);
        let upWin = 0;
        its.filter((i) => i.km === 'upper' || (i.km === 'hood' && i.kr !== 'i')).forEach((it) => {
          const dm = N.itemDims(it), P = G.itemPts(it, dm.w, dm.d), z0 = it.z != null ? it.z : N.ITEMS[it.cat].z, z1 = z0 + dm.h;
          ctx.E.forEach((e) => {
            const L2 = P.map((q) => { const v = [q[0] - e.A[0], q[1] - e.A[1]]; return [v[0] * e.u[0] + v[1] * e.u[1], v[0] * e.nIn[0] + v[1] * e.nIn[1]]; });
            if (Math.min(...L2.map((v) => v[1])) > 3) return;
            const s0 = Math.min(...L2.map((v) => v[0])), s1 = Math.max(...L2.map((v) => v[0]));
            e.ops.forEach((w) => { if (w.win && w.a < s1 - 1 && s0 < w.b - 1 && w.sill < z1 - 1 && z0 < w.top - 1) upWin++; });
          });
        });
        o.upWin = upWin;
        // sąmata: kiekvienas modulis – atskira eilutė
        const est = N.estimate(p);
        const km = est.lines.filter((l) => /^KM-/.test(l.id));
        o.estN = km.length; o.estT = Math.round(km.reduce((s, l) => s + l.t, 0));
        o.nAll = p.items.filter((i) => i.kg && i.km !== 'top' && i.km !== 'stool').length;
        o.topLine = est.lines.some((l) => /Stalviršis/.test(l.name) && l.unit === 'm' && l.t > 0);
        out.push(o);
      }
    }
    return out;
  });
  const shapes = {};
  R.forEach((o) => { shapes[o.shape] = (shapes[o.shape] || 0) + 1; });
  console.log(`— ${R.length} virtuvių šablonuose: ${Object.entries(shapes).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  const noLay = R.filter((o) => !o.shape);
  ok(!noLay.length && R.length >= 25, `išdėstymas rastas visoms ${R.length} virtuvėms${noLay.length ? ': trūksta ' + noLay.map((o) => o.id + ' (' + o.err + ')').join('; ') : ''}`);
  const allOk = R.filter((o) => o.shape && !o.bad.length);
  ok(allOk.length === R.length, `visos patikros žalios: ${allOk.length}/${R.length}` + R.filter((o) => o.bad && o.bad.length).map((o) => `\n       ${o.id}: ${o.bad.join(' | ')}`).join(''));
  ok(R.every((o) => o.open), 'durys ir langai neužstoti (0 persidengimų)');
  ok(R.every((o) => o.tri), 'darbo trikampis normoje visose virtuvėse');
  const badRun = R.filter((o) => o.runs && o.runs.some((x) => Math.abs(x.sum - x.len) > 5));
  ok(!badRun.length, 'modulių pločių suma = eilės ilgis ±5 cm' + badRun.map((o) => ` ${o.id}: ${o.runs.map((x) => `${x.role} ${x.sum}/${x.len}`).join(', ')}`).join(';'));
  ok(R.every((o) => o.fill <= 5.01), 'užpildai ≤ 5 cm (didžiausias ' + Math.max(...R.map((o) => o.fill || 0)) + ' cm)');
  ok(R.every((o) => o.upWin === 0), 'viršutinės spintelės ir gartraukiai ne virš langų');
  ok(R.every((o) => o.estN === o.nAll && o.estT > 0 && o.topLine), 'sąmatoje kiekvienas modulis atskira eilute su kaina ir stalviršis metrais');
  const maxMs = Math.max(...R.map((o) => o.ms));
  ok(maxMs < 1500, `išdėstymo laikas ≤ 1,5 s (ilgiausias ${maxMs} ms)`);

  /* ---------- 2. Formos vienoje patalpoje ---------- */
  const F = await pg.evaluate(() => {
    const out = {};
    for (const id of ['seimos-100', 'erdvus-120', 'su-rusiu']) {
      const t = N.TEMPLATES.find((x) => x.id === id), p = N.normalize(t.build());
      const r = p.rooms.find((q) => N.Kitchen.eligible(p, q));
      out[id] = N.Kitchen.SHAPES.map(([s]) => { const res = N.Kitchen.plan(p, r, { shape: s }); return s + ':' + (res.items ? (res.ok ? 'ok' : 'pažeidimai') : 'netelpa'); }).join(' ');
    }
    return out;
  });
  // uždara virtuvė 3,2×4,4 m (U) ir koridorinė 2,6×5 m (dvieilė): langas trumpoje sienoje, durys priešais
  const S = await pg.evaluate(() => {
    const A = N.App, out = {};
    const mk = (W, D, tag) => {
      A.setProject(N.newProject(), true); A.showStart(false); A.setStep('plan');
      A.roomType = 'kitchen'; A.addRoom([[0, 0], [W, 0], [W, D], [0, D]]);
      A.roomType = 'hall'; A.addRoom([[0, D], [W, D], [W, D + 200], [0, D + 200]]);
      A.roomType = 'auto';
      const p = A.p, t = N.DOOR_TYPES[Object.keys(N.DOOR_TYPES)[0]];
      p.openings.push({ id: N.uid('o'), level: 0, kind: 'window', x: W / 2, y: 0, w: 100, h: 120, sill: 100, style: 'turn', frame: 'pvc', color: '#ffffff' });
      p.openings.push({ id: N.uid('o'), level: 0, kind: 'door', type: Object.keys(N.DOOR_TYPES)[0], x: W / 2, y: D, w: 90, h: 210, sill: 0, hinge: 'l', flip: false });
      void t; A.commit();
      const r = p.rooms.find((q) => q.type === 'kitchen');
      out[tag] = N.Kitchen.SHAPES.map(([sh]) => { const res = N.Kitchen.plan(p, r, { shape: sh }); return sh + ':' + (res.items ? (res.ok ? 'ok' : 'pažeidimai') : 'netelpa'); }).join(' ');
    };
    mk(320, 440, 'uždara 3,2×4,4');
    mk(280, 500, 'koridorinė 2,8×5');
    return out;
  });
  Object.assign(F, S);
  Object.entries(F).forEach(([k, v]) => console.log(`     ${k}: ${v}`));
  const okSh = new Set(Object.values(F).flatMap((v) => (v.match(/(\w+):ok/g) || []).map((x) => x.split(':')[0])));
  ok(['line', 'L', 'U', 'island', 'par'].every((s) => okSh.has(s)), 'visos 5 formos išdėstomos be pažeidimų bent vienoje patalpoje: ' + [...okSh].join(', '));
  ok(/U:ok/.test(F['uždara 3,2×4,4']) && /par:ok/.test(F['koridorinė 2,8×5']), 'uždaroje virtuvėje tinka U, koridorinėje – dvieilė');

  /* ---------- 3. Skydelis, tempimas, šalinimas ---------- */
  console.log('— skydelis');
  await pg.evaluate(() => { const A = N.App; const t = N.TEMPLATES.find((x) => x.id === 'seimos-100'); A.setProject(N.normalize(t.build()), true); A.showStart(false); A.setStep('plan');
    const r = A.p.rooms.find((q) => N.Kitchen.eligible(A.p, q)); A.select({ kind: 'room', id: r.id }); });
  await pg.waitForTimeout(300);
  const oldN = await pg.evaluate(() => N.App.p.items.filter((i) => /^kit-/.test(i.cat)).length);
  await pg.click('#pb [data-kmgo="auto"]');
  await pg.waitForTimeout(400);
  const s1 = await pg.evaluate(() => { const A = N.App, r = A.selObj(); return { n: A.p.items.filter((i) => i.kg === r.id).length, shape: r.kitchen && r.kitchen.shape, auto: r.kitchen && 'auto' in r.kitchen, ck: document.querySelectorAll('#pb .kmck.ok').length, bad: document.querySelectorAll('#pb .kmck.bad').length, toast: (document.querySelector('.toast,#toast') || {}).textContent || '' }; });
  ok(s1.n > 8 && s1.shape && !s1.auto, `„Suplanuoti virtuvę“: ${s1.n} daiktų, forma ${s1.shape}`);
  ok(s1.ck >= 4 && s1.bad === 0, `skydelyje patikros: ${s1.ck} žalios, ${s1.bad} raudonos`);
  await pg.click('#pb [data-kmshape="L"]');
  await pg.waitForTimeout(300);
  const s2 = await pg.evaluate(() => { const r = N.App.selObj(); return { shape: r.kitchen.shape, corner: N.App.p.items.some((i) => i.kg === r.id && i.km === 'corner') }; });
  ok(s2.shape === 'L' && s2.corner, 'forma „L“ – su kampine spintele');
  const front = await pg.$eval('#pb [data-kmfront]:not(.on)', (e) => e.dataset.kmfront);
  await pg.click(`#pb [data-kmfront="${front}"]`);
  await pg.waitForTimeout(200);
  ok(await pg.evaluate((c) => { const r = N.App.selObj(); return N.App.p.items.filter((i) => i.kg === r.id && i.km === 'base').every((i) => i.color === c); }, front), 'fasadų spalva pakeista visiems moduliams');
  const topB = await pg.$('#pb [data-kmtop]');
  if (topB) {
    const mid = await topB.evaluate((e) => e.dataset.kmtop);
    await topB.click(); await pg.waitForTimeout(200);
    ok(await pg.evaluate((mid) => { const r = N.App.selObj(); const t = N.App.p.items.find((i) => i.kg === r.id && i.km === 'top'); return t && t.cat === 'km-top@' + mid; }, mid), 'stalviršio medžiaga pakeista');
  }
  // tempimas: pagrindinės eilės galas
  await pg.click('#pb [data-kmshape="line"]');
  await pg.waitForTimeout(300);
  const before = await pg.evaluate(() => N.App.selObj().kitchen.s1 - N.App.selObj().kitchen.s0);
  const hp = await pg.evaluate(() => { const el = [...document.querySelectorAll('[data-k="kmh"]')].find((e) => e.dataset.h === 's1'); if (!el) return null; const q = el.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, h: el.dataset.h, s: N.App.plan.view.s }; });
  ok(!!hp, 'plane rodomi eilės tempimo taškai');
  if (hp) {
    await pg.evaluate(() => { document.querySelectorAll('.mission,#mission').forEach((e) => (e.hidden = true)); });
    const k0 = await pg.evaluate(() => N.App.selObj().kitchen);
    // laisvas eilės galas tempiamas 80 cm link eilės vidurio
    const dir = await pg.evaluate((h) => { const k = N.App.selObj().kitchen; const ctx = N.Kitchen.context(N.App.p, N.App.selObj()); const e = ctx.E.find((x) => x.i === k.e); return h === 's1' ? [-e.u[0], -e.u[1]] : e.u; }, hp.h);
    const dpx = 80 * hp.s;
    // E1.4: vienu paspaudimu niekas nejuda – virtuvė (kambarys) pirma aktyvuojama dukart paspaudus tempimo tašką
    await pg.mouse.dblclick(hp.x, hp.y); await pg.waitForTimeout(600);
    await pg.mouse.move(hp.x, hp.y); await pg.mouse.down();
    await pg.mouse.move(hp.x + dir[0] * dpx, hp.y + dir[1] * dpx, { steps: 6 }); await pg.mouse.up();
    await pg.waitForTimeout(400);
    const after = await pg.evaluate(() => N.App.selObj().kitchen.s1 - N.App.selObj().kitchen.s0);
    ok(after < before - 30, `tempiant galą eilė sutrumpėja (${Math.round(before)} → ${Math.round(after)} cm)`);
    void k0;
  }
  await pg.screenshot({ path: path.join(OUT, 'skydelis.png') });
  await pg.click('#pb [data-kmdel]');
  await pg.waitForTimeout(300);
  const s3 = await pg.evaluate(() => { const A = N.App, r = A.selObj(); return { km: A.p.items.filter((i) => i.kg).length, old: A.p.items.filter((i) => /^kit-/.test(i.cat)).length, k: !!r.kitchen }; });
  ok(s3.km === 0 && s3.old === oldN && !s3.k, `„Pašalinti virtuvę“ atstato ankstesnius baldus (${s3.old}/${oldN})`);

  /* ---------- 4. Išklotinės ---------- */
  const el = await pg.evaluate(() => {
    const t = N.TEMPLATES.find((x) => x.id === 'seimos-100'), p = N.normalize(t.build());
    const r = p.rooms.find((q) => N.Kitchen.eligible(p, q)); N.Kitchen.generate(p, r, { auto: true });
    const sh = N.Drawings.sheetSVG(p, 'int', r.id);
    const txt = [...sh.svg.matchAll(/>(\d{3,4})</g)].map((m) => m[1]);
    const ws = p.items.filter((i) => i.kg === r.id && i.km !== 'top' && i.km !== 'stool' && i.km !== 'filler' && N.itemDims(i).w >= 40).map((i) => String(Math.round(N.itemDims(i).w * 10))); // 30 cm moduliui užrašo grandinėje gali nelikti vietos
    return { len: sh.svg.length, miss: [...new Set(ws)].filter((w) => !txt.includes(w)) };
  });
  ok(el.len > 1000 && !el.miss.length, 'išklotinėse moduliai su pločių matmenimis' + (el.miss.length ? ' – trūksta ' + el.miss.join(', ') : ''));

  /* ---------- 5. Nuotraukos: planas ir 3D ---------- */
  for (const id of SHOTS) {
    const rid = await pg.evaluate((id) => { const A = N.App; const t = N.TEMPLATES.find((x) => x.id === id); A.setProject(N.normalize(t.build()), true); A.showStart(false); A.setStep('plan');
      const r = A.p.rooms.find((q) => N.Kitchen.eligible(A.p, q)); N.Kitchen.generate(A.p, r, { auto: true }); A.commit(); A.select({ kind: 'room', id: r.id }); return r.id; }, id);
    await pg.waitForTimeout(900);
    const clip = await pg.evaluate((rid) => { const A = N.App, p = A.p, r = p.rooms.find((q) => q.id === rid);
      const P = p.items.filter((i) => i.kg === rid).flatMap((i) => N.G.itemPts(i, N.itemDims(i).w, N.itemDims(i).d)).concat(r.pts);
      const bb = N.G.bbox(P), pl = A.plan, rc = pl.svg.getBoundingClientRect(), I = A.insets;
      const W = rc.width - I.l - I.r, H = rc.height - I.t - I.b;
      pl.view.s = Math.min(W / (bb.w + 80), H / (bb.h + 80)); pl.view.x = I.l + W / 2 - (bb.x0 + bb.w / 2) * pl.view.s; pl.view.y = I.t + H / 2 - (bb.y0 + bb.h / 2) * pl.view.s; pl.render();
      return { x: rc.left + I.l, y: rc.top + I.t, width: W, height: H }; }, rid);
    await pg.waitForTimeout(200);
    await pg.screenshot({ path: path.join(OUT, id + '-planas.png'), clip });
    const url = await pg.evaluate((rid) => { const A = N.App, v = A.v3, p = A.p, r = p.rooms.find((q) => q.id === rid);
      A.cutaway = true; v.setCutaway(true);
      const its = p.items.filter((i) => i.kg === rid && i.km !== 'stool'), bb = N.G.bbox(its.map((i) => [i.x, i.y])), c = N.G.bbox(r.pts);
      const o = v.orbit; o.target.set((bb.x0 + bb.w / 2) / 100, 1.0, (bb.y0 + bb.h / 2) / 100);
      o.theta = Math.atan2((c.x0 + c.w / 2) - (bb.x0 + bb.w / 2), (c.y0 + c.h / 2) - (bb.y0 + bb.h / 2)); o.phi = 0.95; o.radius = 6.5; v._applyOrbit();
      return v.snapshot(1200, 800); }, rid);
    fs.writeFileSync(path.join(OUT, id + '-3d.png'), Buffer.from(url.split(',')[1], 'base64'));
  }
  ok(SHOTS.every((id) => fs.existsSync(path.join(OUT, id + '-3d.png'))), `nuotraukos: ${SHOTS.length} virtuvės (planas + 3D) → ${OUT}`);
  ok(errs.length === 0, 'konsolės klaidų: ' + errs.length + (errs.length ? ' – ' + errs.slice(0, 3).join(' | ') : ''));
  fs.writeFileSync(path.join(OUT, 'rezultatai.json'), JSON.stringify(R, null, 1));
  await b.close(); srv.close();
  console.log(fails.length ? `VIRTUVĖ: ${fails.length} KLAIDOS` : `VIRTUVĖ: OK (${R.length} virtuvių, ${Object.keys(shapes).length} formos)`);
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
