// ĖJIMAS 33: laiptai (pėdos ant pakopų, stairsUp / stairsDown), ranka prie durų rankenos, žingsnių ir durų garsai.
// Tikrinama fiksuotu žingsniu (_walkStep + _figPre(dt)): lipant tiesiais laiptais aukštyn – būsena 'stairsUp', atraminės pėdos ant
// pakopų (|pėda − _figTread| < 3 cm, pėdų aukščių skirtumas – pakopos aukščio kartotinis), užlipama į 2 aukštą; žemyn – 'stairsDown';
// priėjus prie durų – jos atsidaro, ranka siekia rankenos (reach > 0,5, plaštaka ≤ 30 cm nuo rankenos); žingsnių garsų įvykiai pagal
// dangą (laiptai – 'laiptai'), durų garsas atsidarant; dangų klasifikacija; sintezuoti garsai negirdimi nebūna (smailė > 0,1),
// trumpi (< 0,25 s); garsumo jungiklis išsaugomas; mygtukas „Garsas“ vaikštant matomas; konsolėje klaidų nėra.
// Paleidimas: node tests/ejimas-laiptai-durys.js  (paskutinė eilutė „EJIMAS-LAIPTAI-DURYS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null ? ' – ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 700) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1100, height: 760 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if ((m.type() === 'error' || /ėjimo sluoksniai|figūrėlės animacija/.test(m.text())) && !/GPU stall|GL Driver|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  const tpl = await pg.evaluate(() => {
    const ok = (p) => p.items.some((i) => i.level === 0 && N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs === 'straight') && p.levels && p.levels.length > 1;
    for (const id of ['dviaukstis-180', ...N.TEMPLATES.map((t) => t.id)]) { const t = N.TEMPLATES.find((q) => q.id === id); try { if (t && ok(t.build())) return id; } catch (e) { /* kitas */ } }
    return null;
  });
  chk(!!tpl, 'dviaukštis šablonas su tiesiais laiptais', tpl);
  await pg.evaluate((id) => N.App.newFromTemplate(id), tpl);
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd && N.App.v3.wd.get(1), null, { timeout: 30000 });
  await pg.waitForTimeout(600);
  const S0 = await pg.evaluate(() => {
    const p = N.App.p, it = p.items.find((i) => i.level === 0 && N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs === 'straight');
    const pa = N.stairWorldPath(it), A = pa[0], B = pa[pa.length - 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
    const g = N.stairGeom(it, p);
    return { start: [A[0] - d[0] * 130, A[1] - d[1] * 130], yaw: Math.atan2(d[1], d[0]), A, B, d, n: g.n, h: g.h / 100, z0: N.levelZ(p, 0) / 100 };
  });
  await pg.evaluate((S0) => { N.App.setCamType('third', S0.start); }, S0);
  await pg.waitForFunction(() => N.App.v3.mode === 'walk' && N.App.v3.walk.placed, null, { timeout: 20000 });
  await pg.waitForTimeout(400);
  /** Ėjimas klavišais sec sekundžių, žingsnis 1/30; renka būsenas, pėdų patikras. */
  const walkSim = (keys, sec) => pg.evaluate(([keys, sec, S0]) => {
    const v = N.App.v3, w = v.walk, dt = 1 / 30;
    v._hold = true; N.Ejimas.quality = 'med';
    w.keys.clear(); for (const k of keys) w.keys.add(k);
    const out = { gaits: {}, treadBad: [], nonInt: 0, stanceOnStair: 0, maxLevel: w.level, minLevel: w.level, surf: {} };
    for (let k = 0; k < Math.round(sec / dt); k++) {
      v._walkStep(dt); v._applyWalkCam(); v._figPre(dt); if (v._fig) v.scene.remove(v._fig);
      const s = v.figState();
      out.gaits[s.gait] = (out.gaits[s.gait] || 0) + 1;
      out.maxLevel = Math.max(out.maxLevel, w.level); out.minLevel = Math.min(out.minLevel, w.level);
      if (s.surface) out.surf[s.surface] = (out.surf[s.surface] || 0) + 1;
      if (!s.ball) { out.noFig = (out.noFig || 0) + 1; continue; }
      for (let i = 0; i < 2; i++) {
        if (!s.stance[i]) continue;
        const q = s.ball[i], tr = v._figTread(q[0], q[1], w.level);
        if (Math.abs(s.feet[i] - tr) >= 0.03) out.treadBad.push([k, i, s.feet[i], +tr.toFixed(3)]);
        if (s.gait === 'stairsUp' || s.gait === 'stairsDown') { out.stanceOnStair++; const m = (s.feet[i] - S0.z0) / S0.h; if (Math.abs(m - Math.round(m)) > 0.15) out.nonInt++; }
      }
    }
    w.keys.clear(); N.Ejimas.quality = null; v._hold = false; v.dirty = true;
    return out;
  }, [keys, sec, S0]);
  const face = (yaw) => pg.evaluate((yaw) => { const w = N.App.v3.walk; w.yaw = w.body = yaw; w.vx = w.vy = 0; w.pitch = 0.1; }, yaw);
  // --- aukštyn ---
  await face(S0.yaw);
  const up = await walkSim(['KeyW'], 7);
  chk(up.gaits.stairsUp > 10, 'lipant aukštyn – stairsUp', up.gaits);
  chk(up.maxLevel === 1, 'užlipta į 2 aukštą', up.maxLevel);
  chk(!up.treadBad.length, 'atraminės pėdos ant pakopų / grindų (< 3 cm)', up.treadBad.slice(0, 5));
  chk(up.stanceOnStair > 10 && up.nonInt === 0, 'laiptuose pėdų aukštis – pakopos aukščio kartotinis', { n: up.stanceOnStair, bad: up.nonInt });
  chk(up.surf.laiptai > 0, 'žingsnio danga laiptuose – „laiptai“', up.surf);
  // --- žemyn: nuo viršutinio galo atgal ---
  await pg.evaluate((S0) => { const v = N.App.v3; v.walkStart(S0.B[0] + S0.d[0] * 70, S0.B[1] + S0.d[1] * 70, 1); }, S0);
  await face(S0.yaw + Math.PI);
  const dn = await walkSim(['KeyW'], 7);
  chk(dn.gaits.stairsDown > 10, 'lipant žemyn – stairsDown', dn.gaits);
  chk(dn.minLevel === 0, 'nulipta į 1 aukštą', dn.minLevel);
  chk(!dn.treadBad.length, 'žemyn: atraminės pėdos ant pakopų (< 3 cm)', dn.treadBad.slice(0, 5));
  // --- durys: rankena ---
  const D = await pg.evaluate(() => {
    const v = N.App.v3, ds = (v.ctx && v.ctx._doors) || [];
    const res = [];
    for (const d of ds) {
      if (d.o.userData.doorPivot.secret || Math.abs(d.p.y - N.levelZ(N.App.p, 0) / 100) > 0.6) continue;
      const box = new THREE.Box3().setFromObject(d.o), c = box.getCenter(new THREE.Vector3());
      const hx = d.p.x + (c.x - d.p.x) * 1.8, hz = d.p.z + (c.z - d.p.z) * 1.8;
      const ux = hx - d.p.x, uz = hz - d.p.z, L = Math.hypot(ux, uz); if (L < 0.4) continue;
      const nx = -uz / L, nz = ux / L, mx = (d.p.x + hx) / 2 * 100, mz = (d.p.z + hz) / 2 * 100;
      for (const sg of [1, -1]) {
        const sx = mx + nx * sg * 200, sz = mz + nz * sg * 200, c2 = v._collide(sx, sz, 0);
        if (Math.hypot(c2[0] - sx, c2[1] - sz) > 1 || !v._insideAt(sx, sz, 0)) continue;
        res.push({ s: [sx, sz], yaw: Math.atan2(-nz * sg, -nx * sg) });
        break;
      }
      if (res.length >= 4) break;
    }
    return res;
  });
  chk(D.length > 0, 'rastos durys su laisva vieta priešais', D.length);
  let best = null;
  for (const dd of D) {
    await pg.evaluate((dd) => { const v = N.App.v3; v.walkStart(dd.s[0], dd.s[1], 0); const w = v.walk; w.yaw = w.body = dd.yaw; w.vx = w.vy = 0; if (v.ctx && v.ctx._doors) for (const d of v.ctx._doors) { d.force = null; } }, dd);
    // durys uždaromos (išėjus jos užsidaro – palaukiama)
    await pg.evaluate(() => { const v = N.App.v3; v._hold = true; for (let i = 0; i < 60; i++) v._doorsTick(1 / 30); v._hold = false; });
    const r = await pg.evaluate(() => {
      const v = N.App.v3, w = v.walk, dt = 1 / 30; v._hold = true; N.Ejimas.quality = 'med'; v._ej.slow = true;
      N.EjimasGarsai.played.length = 0;
      w.keys.clear(); w.keys.add('KeyW');
      let mx = 0, dmin = 1e9, opened = false;
      for (let k = 0; k < 120; k++) {
        if (k === 75) w.keys.clear();
        v._walkStep(dt); v._applyWalkCam(); v._doorsTick(dt); v._figPre(dt); if (v._fig) v.scene.remove(v._fig);
        const s = v.figState();
        if (v.ctx._doors.some((d) => d.cur > 0.3)) opened = true;
        if (s.reach > mx) mx = s.reach;
        if (s.hand && s.handle && s.reach > 0.5) dmin = Math.min(dmin, Math.hypot(s.hand[0] - s.handle[0], s.hand[1] - s.handle[1], (s.hand[2] - s.handle[2]) * 100));
      }
      v._ej.slow = false; w.keys.clear(); N.Ejimas.quality = null; v._hold = false; v.dirty = true;
      return { mx, dmin: Math.round(dmin), opened, snd: N.EjimasGarsai.played.map((q) => q[0]) };
    });
    if (!best || r.mx > best.mx || (r.mx === best.mx && r.dmin < best.dmin)) best = r;
    if (r.mx > 0.5 && r.dmin <= 30) break;
  }
  chk(best && best.opened, 'priėjus durys atsidaro', best);
  chk(best && best.mx > 0.5, 'ranka siekia durų rankenos (reach > 0,5)', best && best.mx);
  chk(best && best.dmin <= 30, 'plaštaka ≤ 30 cm nuo rankenos', best && best.dmin);
  chk(best && best.snd.includes('door:open'), 'durų garsas atsidarant', best && best.snd.slice(0, 12));
  chk(best && best.snd.some((q) => /^step:/.test(q)), 'žingsnių garsų įvykiai', best && best.snd.slice(0, 12));
  // --- dangos ir sintezė ---
  const G = await pg.evaluate(() => {
    const E = N.EjimasGarsai;
    const cls = ['fl-oak-natural', 'fl-lam-oak', 'fl-tile-grey', 'fl-t-white-60', 'fl-concrete', 'fl-carpet-beige', 'out-grass', 'out-gravel', 'out-deck', 'out-paving', 'fl-tile-wood'].map((id) => [id, E.classOf(id)]);
    const syn = E.SURF.map((s) => { const a = E.synthStep(s, 44100, 1); let m = 0, bad = 0; for (const x of a) { if (!Number.isFinite(x)) bad++; m = Math.max(m, Math.abs(x)); } return [s, +m.toFixed(2), +(a.length / 44100).toFixed(3), bad]; });
    const dr = [true, false].map((o) => { const a = E.synthDoor(o, 44100); let m = 0; for (const x of a) m = Math.max(m, Math.abs(x)); return +m.toFixed(2); });
    const on0 = E.on; E.set(false); const ls = JSON.parse(localStorage.getItem('nk-ejimas-garsas')); E.set(true, 0.25);
    const btn = document.querySelector('.ej-garsas');
    return { cls, syn, dr, on0, ls, btn: btn ? { txt: btn.textContent, vis: btn.style.display !== 'none' } : null };
  });
  const want = { 'fl-oak-natural': 'parketas', 'fl-lam-oak': 'parketas', 'fl-tile-grey': 'plyteles', 'fl-t-white-60': 'plyteles', 'fl-concrete': 'plyteles', 'fl-carpet-beige': 'kilimas', 'out-grass': 'zole', 'out-gravel': 'zole', 'out-deck': 'parketas', 'out-paving': 'plyteles', 'fl-tile-wood': 'plyteles' };
  chk(G.cls.every(([id, c]) => want[id] === c), 'dangų klasifikacija (parketas / plytelės / žolė / kilimas)', G.cls);
  chk(G.syn.every((q) => q[1] > 0.1 && q[2] < 0.25 && q[3] === 0), 'žingsnių garsai: girdimi, trumpi, be NaN', G.syn);
  chk(G.dr.every((m) => m > 0.1), 'durų garsai sintezuoti', G.dr);
  chk(G.on0 === true && G.ls && G.ls.on === false, 'numatytai įjungta; jungiklis išsaugomas', { on0: G.on0, ls: G.ls });
  chk(G.btn && G.btn.vis && /Garsas/.test(G.btn.txt), 'mygtukas „Garsas“ vaikštant matomas', G.btn);
  chk(!errs.length, 'konsolėje klaidų nėra', errs.join(' | '));
  console.log('EJIMAS-LAIPTAI-DURYS: ' + (failN ? 'KLAIDA' : 'OK') + ' ' + okN + '/' + (okN + failN));
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
