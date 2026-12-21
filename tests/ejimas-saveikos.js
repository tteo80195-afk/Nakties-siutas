// ĖJIMAS 33: sąveikos su E (e4-ejimas-saveikos.js). Tikrinama fiksuotu žingsniu: prie sofos / fotelio / kėdės ir lovos – užuomina
// „E – atsisėsti …“, E (doorToggle) → sėdima (dubuo sėdynės aukštyje, kulkšnys prie grindų, figūra veidu nuo baldo), W → atsistojama ir
// einama; šviestuvas naktį – „E – išjungti šviesą“, išjungus jo šviesos stiprumas 0, vėl įjungiama; balkono turėklas – „E – atsiremti“,
// rankos ~1 m aukštyje, W – atsitraukiama; konsolėje klaidų nėra. Paleidimas: node tests/ejimas-saveikos.js („EJIMAS-SAVEIKOS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null ? ' – ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 500) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1000, height: 720 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if ((m.type() === 'error' || /ėjimo sąveikos|ėjimo sluoksniai/.test(m.text())) && !/GPU stall|GL Driver|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  const open = async (id) => {
    await pg.evaluate((id) => N.App.newFromTemplate(id), id);
    await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd, null, { timeout: 30000 });
    await pg.evaluate(() => N.App.setCamType('third'));
    await pg.waitForFunction(() => N.App.v3.mode === 'walk' && N.App.v3.walk.placed, null, { timeout: 20000 });
    await pg.waitForTimeout(400);
  };
  // pagalbinės puslapyje
  await pg.addScriptTag({ content: `
    window.__sim = function (keys, sec, e) {
      const v = N.App.v3, w = v.walk, dt = 1 / 30; v._hold = true;
      w.keys.clear(); keys.forEach((k) => w.keys.add(k));
      for (let i = 0; i < Math.round(sec / dt); i++) { if (e && i === 1) v.doorToggle(); v._walkStep(dt); v._applyWalkCam(); const f = v._figPre(dt); if (f) v.scene.remove(f); }
      w.keys.clear(); v._hold = false; v.dirty = true;
      const s = v.figState(), H = v.userHeight / 100, bn = v._fig ? v._fig.userData.parts.bones : null;
      return { act: s.act, hint: s.hint, x: Math.round(w.x), y: Math.round(w.y), fy: w.fy, body: w.body,
        pel: bn ? +(bn[0].position.y * H).toFixed(3) : null, head: bn ? +(bn[3].position.y * H).toFixed(3) : null, ank: bn ? [+(bn[10].position.y * H).toFixed(3), +(bn[13].position.y * H).toFixed(3)] : null,
        hand: bn ? [5, 7].map((i) => { const q = new THREE.Vector3(0, -0.19, 0).applyQuaternion(bn[i].quaternion).add(bn[i].position); return +(w.fy + q.y * H).toFixed(3); }) : null };
    };
    /** Vieta prieš baldą: 85 cm nuo krašto, veidu į jį (laisva, kambario viduje). */
    window.__front = function (it) {
      const v = N.App.v3, dd = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
      for (const [nx, ny, h] of [[0, 1, dd.d / 2], [0, -1, dd.d / 2], [1, 0, dd.w / 2], [-1, 0, dd.w / 2]]) {
        const lx = nx * (h + 75), ly = ny * (h + 75), x = it.x + lx * ca - ly * sa, y = it.y + lx * sa + ly * ca, c = v._collide(x, y, it.level || 0);
        if (Math.hypot(c[0] - x, c[1] - y) < 1 && v._insideAt(x, y, it.level || 0)) return [x, y, Math.atan2(it.y - y, it.x - x)];
      }
      return null;
    };
    window.__seats = function (re) { const p = N.App.p; return p.items.filter((it) => { const d = N.ITEMS[it.cat]; return d && re.test((d.model || '') + ' ' + it.cat) && !/dining/.test(d.model || ''); }).map((it) => it.id); };
  ` });
  await open('dviaukstis-180');
  // --- sėdėjimas: sofa / fotelis / kėdė, tada lova ---
  for (const [nm, re] of [['sofa / fotelis / kėdė', /sofa|armchair|chair/], ['lova', /^bed/]]) {
    const r = await pg.evaluate((src) => {
      const re = new RegExp(src), v = N.App.v3, w = v.walk;
      for (const id of window.__seats(re)) {
        const it = N.App.p.items.find((q) => q.id === id), f = window.__front(it);
        if (!f) continue;
        v.walkStart(f[0], f[1], it.level || 0); w.yaw = w.body = f[2]; w.vx = w.vy = 0; v._ejAct = null;
        const s0 = window.__sim([], 0.4);
        if (!/atsisėsti|atsigulti/.test(s0.hint)) continue;
        const s1 = window.__sim([], 1.0, true);
        const H = (N.Ejimas && v.userHeight / 100) || 1.8;
        const s2 = window.__sim(['KeyW'], 1.4);
        return { cat: it.cat, hint: s0.hint, sit: s1, stand: s2, h: v._ejAct ? null : 'ok', dist: Math.round(Math.hypot(s2.x - s1.x, s2.y - s1.y)) };
      }
      return { none: true };
    }, re.source);
    if (r.none) { chk(false, nm + ': rastas baldas su laisva vieta priešais'); continue; }
    const bed = nm === 'lova';
    chk(bed ? /^E – atsigulti į lovą/.test(r.hint) : /^E – atsisėsti/.test(r.hint), nm + ' (' + r.cat + '): užuomina', r.hint);
    chk(r.sit.act && r.sit.act.kind === 'sit' && r.sit.act.phase === 'hold', nm + (bed ? ': E – atsigulama' : ': E – atsisėdama'), r.sit.act);
    if (bed) chk(r.sit.pel > 0.5 && r.sit.pel < 0.8 && r.sit.head > r.sit.pel + 0.04, 'lova: gulima ant čiužinio (dubuo 0,5–0,8 m, galva ant pagalvės)', { pel: r.sit.pel, head: r.sit.head });
    else {
      chk(r.sit.pel > 0.38 && r.sit.pel < 0.66, nm + ': dubuo sėdynės aukštyje (0,38–0,66 m)', r.sit.pel);
      chk(r.sit.ank && r.sit.ank.every((y) => y < 0.14), nm + ': kulkšnys prie grindų', r.sit.ank);
    }
    chk(bed ? /atsikelti iš lovos/.test(r.sit.hint) : /atsistoti/.test(r.sit.hint), nm + ': užuomina „E – ' + (bed ? 'atsikelti iš lovos' : 'atsistoti') + '“', r.sit.hint);
    chk(!r.stand.act && r.dist > 30, nm + ': W – atsistojama ir einama', { act: r.stand.act, dist: r.dist });
  }
  // --- spintų / šaldytuvo durelės ---
  for (const model of ['wardrobe', 'kitchenLow', 'kitchenUpper', 'kitchenTall', 'fridge']) {
    const tid = await pg.evaluate((model) => { if (N.App.p.items.some((it) => N.ITEMS[it.cat] && N.ITEMS[it.cat].model === model)) return null; for (const t of N.TEMPLATES) { try { if (t.build().items.some((it) => N.ITEMS[it.cat] && N.ITEMS[it.cat].model === model)) return t.id; } catch (e) { /* kitas */ } } return 'nera'; }, model);
    if (tid === 'nera') { console.log('INFO ' + model + ': šablonuose nėra'); continue; }
    if (tid) await open(tid);
    const r = await pg.evaluate((model) => {
      const v = N.App.v3, w = v.walk, p = N.App.p;
      const its = p.items.filter((it) => N.ITEMS[it.cat] && N.ITEMS[it.cat].model === model);
      for (const it of its) {
        const dd = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180, ly = dd.d / 2 + 70, x = it.x - ly * Math.sin(a), y = it.y + ly * Math.cos(a);
        const c = v._collide(x, y, it.level || 0);
        if (Math.hypot(c[0] - x, c[1] - y) > 3) continue;
        v.walkStart(x, y, it.level || 0); w.yaw = w.body = Math.atan2(it.y - y, it.x - x); w.vx = w.vy = 0; v._ejAct = null;
        const s0 = window.__sim([], 0.4);
        if (!/atidaryti/.test(s0.hint)) continue;
        const s1 = window.__sim([], 0.7, true);
        const f = (v._ejFronts || [])[0], ang = f ? +Math.abs(f.piv.rotation.y).toFixed(2) : null, vis = f ? f.g.visible : false, inScene = f ? !!f.g.parent : false;
        const s2 = window.__sim([], 0.8, true);
        return { cat: it.cat, hint: s0.hint, hint1: s1.hint, ang, vis, inScene, left: (v._ejFronts || []).length, reach: true };
      }
      return { none: true, n: its.length };
    }, model);
    if (r.none) { console.log('INFO ' + model + ': šablone nėra / nepasiekiama', r.n); continue; }
    chk(/^E – atidaryti/.test(r.hint), model + ' (' + r.cat + '): užuomina', r.hint);
    chk(r.vis && r.inScene && r.ang > 1.4, model + ': E – durelės atsidaro (≥ 80°)', r);
    chk(/^E – uždaryti/.test(r.hint1), model + ': užuomina „E – uždaryti“', r.hint1);
    chk(r.left === 0, model + ': E – uždaroma, persidengimas pašalintas', r.left);
  }
  // --- šviestuvas naktį ---
  const L = await pg.evaluate(() => {
    const v = N.App.v3, w = v.walk, p = N.App.p;
    v._setNight(1); v._assignLamps();
    const rooms = p.rooms.filter((r) => (r.level || 0) === 0 && !N.isOutdoor(r) && /hall|corridor|bath|wc|tech|storage|laundry/.test(r.type));
    for (const r of rooms) {
      const c = N.G.centroid(r.pts), q = v._collide(c[0], c[1], 0);
      v.walkStart(q[0], q[1], 0); v._ejAct = null;
      const s0 = window.__sim([], 0.4);
      if (!/šviesą/.test(s0.hint)) continue;
      const lamp = v._ejCand && v._ejCand.lamp;
      const s1 = window.__sim([], 0.2, true);
      v._assignLamps();
      const Ls = v.lampLights.filter((L2) => L2.userData.lamp === lamp);
      const off = Ls.length ? Ls.every((L2) => L2.userData.tgt === 0) : null;
      const s2 = window.__sim([], 0.4);
      const s3 = window.__sim([], 0.2, true); v._assignLamps();
      const on = v.lampLights.filter((L2) => L2.userData.lamp === lamp).every((L2) => L2.userData.tgt > 0);
      return { room: r.type, hint: s0.hint, hint2: s2.hint, off, on, slots: Ls.length };
    }
    return { none: true };
  });
  chk(!L.none && /išjungti šviesą/.test(L.hint), 'šviestuvas: užuomina „E – išjungti šviesą“', L);
  chk(!L.none && L.off !== false && /įjungti šviesą/.test(L.hint2), 'šviestuvas: E – išjungiama (stiprumas 0), užuomina „įjungti“', L);
  chk(!L.none && L.on, 'šviestuvas: E – vėl įjungiama', L);
  // --- jungiklis (pridedamas priešais figūrą): perjungia visas kambario lempas, įvykis „ej-sviesa“ GRAFIKAI-V ---
  const SW = await pg.evaluate(() => {
    const v = N.App.v3, w = v.walk, p = N.App.p, G = N.G;
    let ev = 0; window.addEventListener('ej-sviesa', () => { ev++; });
    for (const r of p.rooms.filter((q) => (q.level || 0) === 0 && !N.isOutdoor(q) && G.absArea(q.pts) > 9e4)) {
      const ls = (v.lamps || []).filter((l) => l.level === 0 && l.kind !== 'out' && G.inPoly([l.x * 100, l.z * 100], r.pts));
      if (!ls.length) continue;
      const c = v._collide(...G.centroid(r.pts), 0); v.walkStart(c[0], c[1], 0); w.yaw = w.body = 0; v._ejAct = null;
      p.items.push({ id: 'ej-jungiklis', cat: 'switch', x: c[0] + 60, y: c[1], level: 0, rot: 0 });
      const s0 = window.__sim([], 0.4);
      if (!/jungikliu/.test(s0.hint)) { p.items.pop(); continue; }
      window.__sim([], 0.3, true); v._assignLamps();
      const offAll = ls.every((l) => v._ejLampOff.has(N.Ejimas.lampKey(l))), tg = v.lampLights.filter((L2) => ls.includes(L2.userData.lamp)).map((L2) => L2.userData.tgt);
      const s2 = window.__sim([], 0.4); window.__sim([], 0.3, true);
      const onAll = ls.every((l) => N.Ejimas.lampOn(v, l));
      p.items.pop();
      return { room: r.type, n: ls.length, hint: s0.hint, offAll, tg, hint2: s2.hint, onAll, ev };
    }
    return { none: true };
  });
  chk(!SW.none && /^E – išjungti šviesą jungikliu/.test(SW.hint), 'jungiklis: užuomina „E – išjungti šviesą jungikliu“', SW);
  chk(!SW.none && SW.offAll && SW.tg.every((t) => t === 0) && /įjungti šviesą jungikliu/.test(SW.hint2), 'jungiklis: E – visos kambario lempos išjungtos (tikra šviesa 0)', SW);
  chk(!SW.none && SW.onAll && SW.ev >= 2, 'jungiklis: E – vėl įjungta; įvykis „ej-sviesa“ GRAFIKAI-V', SW);
  await pg.evaluate(() => { const v = N.App.v3; v._setNight(0); v._ejLampOff && v._ejLampOff.clear(); });
  // --- balkono turėklas ---
  // stogo terasa 2 aukšte šalia namo (lauko zona – vaikštoma); prijungti balkonai (p.exterior.attach) ėjimo duomenyse dar nevaikštomi (→ P)
  const bal = await pg.evaluate(() => {
    const p = N.App.p, G = N.G, rs = p.rooms.filter((r) => (r.level || 0) === 1 && !N.isOutdoor(r));
    if (!rs.length) return null;
    const bb = rs.reduce((a, q) => { const k = G.bbox(q.pts); return { x0: Math.min(a.x0, k.x0), x1: Math.max(a.x1, k.x1), y1: Math.max(a.y1, k.y1) }; }, { x0: 1e9, x1: -1e9, y1: -1e9 });
    const x0 = (bb.x0 + bb.x1) / 2 - 150, y0 = bb.y1 + 40;
    p.rooms.push({ id: 'ej-terasa', name: 'Terasa', type: 'terrace', level: 1, pts: [[x0, y0], [x0 + 300, y0], [x0 + 300, y0 + 160], [x0, y0 + 160]] });
    N.App.commit();
    return [x0 + 150, y0 + 160];
  });
  await pg.waitForTimeout(1500);
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.wd && !N.App.v3._busy, null, { timeout: 30000 });
  if (!bal) chk(false, 'antras aukštas terasai');
  else {
    const r = await pg.evaluate((m) => {
      const v = N.App.v3, w = v.walk, q = [m[0], m[1] - 50];
      if (N.App.v3.mode !== 'walk') N.App.setCamType('third');
      v.walkStart(q[0], q[1], 1); w.yaw = w.body = Math.PI / 2; w.vx = w.vy = 0; v._ejAct = null;
      const s0 = window.__sim([], 0.4);
      if (!/turėkl/.test(s0.hint)) return { none: true, hint: s0.hint, lv: w.level, x: w.x, y: w.y };
      const s1 = window.__sim([], 1.0, true), s2 = window.__sim(['KeyS'], 1.2);
      return { hint: s0.hint, lean: s1, out: s2 };
    }, bal);
    chk(!r.none, 'terasoje (2 aukštas) – užuomina „E – atsiremti į turėklą“', r.none ? r : r.hint);
    if (!r.none) {
      chk(r.lean.act && r.lean.act.kind === 'lean' && r.lean.act.phase === 'hold', 'turėklas: E – atsiremiama', r.lean.act);
      chk(r.lean.hand && r.lean.hand.every((y) => y - r.lean.fy > 0.8 && y - r.lean.fy < 1.2), 'turėklas: rankos ~1 m aukštyje', { hand: r.lean.hand, fy: r.lean.fy });
      chk(!r.out.act, 'turėklas: judant – atsitraukiama', r.out.act);
    }
  }
  chk(!errs.length, 'konsolėje klaidų nėra', errs.join(' | '));
  console.log('EJIMAS-SAVEIKOS: ' + (failN ? 'KLAIDA' : 'OK') + ' ' + okN + '/' + (okN + failN));
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
