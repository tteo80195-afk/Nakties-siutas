#!/usr/bin/env node
/* GRAFIKA-L: „Perspektyva“ – kino skrydis (N.GL.cine): kelias tolis → kiemas → terasa → pro langą į svetainę, auksinė valanda.
   Tikrinama: kelias sudarytas ir sklandus (greičio šuoliai), paskutinis taškas svetainėje, GV vidaus režimas įsijungia, Esc praleidžia ir grąžina kamerą,
   grojimas baigiasi pats; kadrai: 9 kino kadrai (960 × 540, draw calls) + 3 pristatymo kadrai 1920 × 1080.
   Naudojimas: [KOKYBE=med|low|high] [MOOD=auksine|esamas] node tests/grafika-laukas-pristatymas.js [žyma=po] [šablonas=dviaukstis-180] */
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'po', tpl = process.argv[3] || 'dviaukstis-180', Q = process.env.KOKYBE || 'med', MOOD = process.env.MOOD || 'auksine';
const SUF = (Q === 'med' ? '' : '-' + Q) + (MOOD === 'auksine' ? '' : '-' + MOOD) + (tpl === 'dviaukstis-180' ? '' : '-' + tpl);
const DIR = path.join(L.ROOT, 'docs', 'reports', 'kadrai', 'grafika-laukas', tag);
const res = []; const ok = (c, m, d) => { res.push(!!c); console.log((c ? 'OK   ' : 'FAIL ') + m + (d ? ' – ' + d : '')); };
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const A = await L.open({ viewport: { width: 1280, height: 720 }, fixedTime: '2026-07-10T12:00:00+03:00' });
  const pg = A.pg, out = { frames: {} };
  await L.openTpl(pg, tpl);
  await pg.evaluate((q) => { N.App.v3.setQuality(q); N.App.v3.setDaylight({ hour: 13, month: 7 }); }, Q);
  await pg.waitForTimeout(1200);
  // kelias
  const info = await pg.evaluate(() => {
    const v = N.App.v3, P0 = N.GL.cine.path(v); if (!P0) return null;
    const dt = 1 / 30; let prev = null, pv = null, maxJ = 0, maxV = 0, len = 0;
    for (let t = 0; t <= P0.dur; t += dt) {
      const q = N.GL.cine.at(v, t); if (prev) { const sp = q.pos.distanceTo(prev) / dt; len += q.pos.distanceTo(prev); maxV = Math.max(maxV, sp); if (pv != null) maxJ = Math.max(maxJ, Math.abs(sp - pv)); pv = sp; } prev = q.pos;
    }
    const F0 = N.GL.cine.mainFacade(v.p), b = v._bbox(), q0 = N.GL.cine.at(v, 0).pos, dx = q0.x - (b.x0 + b.x1) / 200, dz = q0.z - (b.y0 + b.y1) / 200, fac = F0 ? (dx * F0[0] + dz * F0[1]) / Math.hypot(dx, dz) : null;
    const e = N.GL.cine.at(v, P0.dur), inside = v._insideAt(e.pos.x * 100, e.pos.z * 100, 0), inRoom = N.G.inPoly([e.pos.x * 100, e.pos.z * 100], P0.room.pts);
    return { fac: fac == null ? null : +fac.toFixed(2), dur: P0.dur, keys: P0.keys.length, win: [P0.win.x, P0.win.y, P0.win.w, P0.win.h], room: P0.room.name, len: +len.toFixed(1), maxV: +maxV.toFixed(1), maxJump: +maxJ.toFixed(2), inside, inRoom };
  });
  ok(info && info.keys >= 6, 'kelias sudarytas', JSON.stringify(info));
  ok(info && info.dur >= 15 && info.dur <= 20, 'trukmė 15–20 s', info && info.dur);
  ok(info && info.inside && info.inRoom, 'pabaiga – svetainėje (pro langą)');
  ok(info && info.fac != null && info.fac > 0.5, 'pradžia – prieš pagrindinį fasadą (3/4 kampu)', info && 'cos = ' + info.fac);
  ok(info && info.maxJump < 1.5, 'sklandus greitis (šuolis tarp kadrų < 1,5 m/s)', info && info.maxJump + ' m/s, maks. ' + info.maxV + ' m/s');
  out.path = info;
  // 9 kino kadrai (kamera N.GL.cine.apply, kaip grojant) + draw calls
  const TS = [0, 3, 6, 9, 11.5, 13.5, 15, 16.6, info ? info.dur : 19];
  for (const t of TS) {
    const r = await pg.evaluate(async ([t, mood]) => {
      const v = N.App.v3, raf = () => new Promise((res) => requestAnimationFrame(res));
      if (!N.GL.cine.active(v)) { const C = N.GL.cine.prepare(v, { mood }); C.playing = true; }
      const q = N.GL.cine.at(v, t);
      for (let i = 0; i < 6; i++) { N.GL.cine.apply(v, q); v.dirty = true; await raf(); }
      const R = v.renderer, W = 960, H = 540, old = R.getSize(new THREE.Vector2()), pr = R.getPixelRatio();
      R.setPixelRatio(1); R.setSize(W, H, false); v.cam.aspect = W / H; v.cam.updateProjectionMatrix();
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      try { v.sky.position.copy(v.cam.position); v._renderMain(); v._renderMain(); c.getContext('2d').drawImage(R.domElement, 0, 0); }
      finally { R.setPixelRatio(pr); R.setSize(old.x, old.y, false); v.cam.aspect = old.x / old.y; v.cam.updateProjectionMatrix(); }
      const st = v._gfxStats || {};
      return { url: c.toDataURL('image/jpeg', 0.85), calls: st.calls, tris: st.tris, gvk: v._gv ? +v._gv.k.toFixed(2) : null };
    }, [t, MOOD]);
    const nm = 'kino-' + String(t).replace('.', '_');
    fs.writeFileSync(path.join(DIR, nm + SUF + '.jpg'), Buffer.from(r.url.split(',')[1], 'base64'));
    out.frames[t] = { calls: r.calls, tris: r.tris, gvk: r.gvk };
    console.log('  t=' + t, JSON.stringify(out.frames[t]));
  }
  const last = out.frames[TS[TS.length - 1]];
  ok(last && last.gvk > 0.9, 'svetainėje – GV vidaus režimas', last && last.gvk);
  ok(out.frames[0] && out.frames[0].gvk < 0.1, 'lauke – lauko režimas');
  await pg.evaluate(() => { const v = N.App.v3; N.GL.cine.restore(v); });
  // 3 kadrai pristatymui 1920 × 1080
  const st = await pg.evaluate(async (mood) => (await N.GL.cine.stills(N.App.v3, { mood })).map((s) => ({ name: s.name, t: s.t, url: s.url })), MOOD);
  ok(st.length === 3, '3 pristatymo kadrai', st.map((s) => s.name).join(', '));
  st.forEach((s) => fs.writeFileSync(path.join(DIR, 'pristatymas-' + s.name + SUF + '.jpg'), Buffer.from(s.url.split(',')[1], 'base64')));
  // grojimas: Esc praleidžia, kamera grąžinama; be Esc – baigiasi pats
  const play = await pg.evaluate(async () => {
    const v = N.App.v3, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    v.orbit.target.set(9, 1.5, 5.3); v.orbit.theta = 0.7; v.orbit.phi = 1.2; v.orbit.radius = 26; v._applyOrbit();
    const h0 = v.daylight.hour, p0 = v.cam.position.clone(), n0 = N.App.p.items.length, sv0 = N.Store && N.Store.save;
    let end = null; const pl = N.GL.cine.play(v, { onEnd: (e) => { end = e; } });
    await wait(1500); const mid = v.cam.position.distanceTo(p0), act = N.GL.cine.active(v), nIn = N.App.p.items.length, svIn = N.Store && N.Store.save !== sv0;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await wait(1600);
    const back = v.cam.position.distanceTo(p0), h1 = v.daylight.hour, n1 = N.App.p.items.length, svBack = !N.Store || N.Store.save === sv0;
    let end2 = null, ft = [], lt = performance.now(); N.GL.cine.play(v, { speed: 5, onEnd: (e) => { end2 = e; } });
    const t0 = performance.now(); while (!end2 && performance.now() - t0 < 12000) { await new Promise((r) => requestAnimationFrame(r)); const n = performance.now(); ft.push(n - lt); lt = n; }
    ft.sort((a, b) => a - b);
    return { pl: !!pl, act, mid: +mid.toFixed(1), items: [n0, nIn, n1], svIn, svBack, end, back: +back.toFixed(2), hour: [h0, h1], end2, after: N.GL.cine.active(v), ftMed: +(ft[ft.length >> 1] || 0).toFixed(1), ftP95: +(ft[Math.floor(ft.length * 0.95)] || 0).toFixed(1) };
  });
  ok(play.pl && play.act && play.mid > 5, 'grojimas prasidėjo (kamera skrenda)', JSON.stringify(play));
  ok(play.end && play.end.skipped && play.back < 0.5 && Math.abs(play.hour[0] - play.hour[1]) < 1e-6, 'Esc – praleista, kamera ir paros laikas grąžinti');
  ok(play.end2 && !play.end2.skipped && !play.after, 'be Esc – grojimas baigiasi pats');
  if (play.items[1] > play.items[0]) ok(play.items[2] === play.items[0] && play.svIn && play.svBack, 'tuščia svetainė – apstatyta skrydžiui, po Esc daiktai ir išsaugojimas grąžinti', play.items.join(' → '));
  else ok(play.items[2] === play.items[0] && play.svBack, 'svetainė jau apstatyta – daiktai nekeisti', play.items.join(' → '));
  out.play = play;
  // tuščia svetainė: baldai išimami → skrydžiui apstatoma (N.furnishHouse), po Esc – vėl tuščia, išsaugojimas – be laikinų baldų
  const fur = await pg.evaluate(async () => {
    const v = N.App.v3, p = N.App.p, wait = (ms) => new Promise((r) => setTimeout(r, ms)), r = p.rooms.find((q) => q.type === 'living');
    if (!r || !N.roomItems || !N.furnishHouse) return null;
    const keep = p.items; p.items = p.items.filter((i) => !N.roomItems(p, { level: r.level, pts: r.pts, type: r.type }).includes(i)); v.rebuild();
    const n0 = p.items.length; let saved = null; const sv = N.Store.save; N.Store.save = (pp) => { saved = pp.items.length; return Promise.resolve('local'); };
    N.GL.cine.play(v, {}); await wait(1500); const nIn = p.items.length, inRoom = N.roomItems(p, r).length; N.Store.save(p);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await wait(1200);
    const n1 = p.items.length; N.Store.save = sv; p.items = keep; v.rebuild();
    return { n0, nIn, inRoom, n1, saved };
  });
  if (fur) ok(fur.nIn > fur.n0 && fur.inRoom > 0 && fur.n1 === fur.n0 && fur.saved === fur.n0, 'tuščia svetainė – apstatoma skrydžiui, po Esc tuščia, išsaugoma be laikinų baldų', JSON.stringify(fur));
  out.furnish = fur;
  out.errors = A.log.err.slice(0, 10);
  ok(!out.errors.length, 'konsolėje klaidų nėra', out.errors.join(' | '));
  fs.writeFileSync(path.join(DIR, 'pristatymas' + SUF + '.json'), JSON.stringify(out, null, 1));
  await A.close();
  const n = res.filter(Boolean).length;
  console.log(`PRISTATYMAS: ${n === res.length ? 'OK' : 'FAIL'} ${n}/${res.length} (${tag}, ${Q}, ${MOOD}, ${tpl})`);
  process.exit(n === res.length ? 0 : 1);
})().catch((e) => { console.log('PRISTATYMAS: lūžo – ' + e.message); process.exit(1); });
