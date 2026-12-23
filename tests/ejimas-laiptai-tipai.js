// ĖJIMAS 33: figūra visų tipų laiptais (tiesūs, L, U, sraigtiniai, kompaktiški L / U su pasukamomis pakopomis – dviaukstis-180, laiptai
// pakeičiami; į rūsį – su-rusiu), aukštyn ir žemyn. Pasukamoms pakopoms – ir spindulys žemyn į 3D pakopą, ir kameros šuoliai.
// Figūra vedama laiptų ėjimo linija (N.stairWorldPath) 140 cm/s, fiksuotu žingsniu 1/30 s (_floorAt – aukštis ir aukštas, kaip ėjime).
// Tikrinama: atraminės pėdos ant pakopos (|pėda − _figTread| < 3 cm), būsena stairsUp / stairsDown, aukštas pasikeičia, poza be NaN,
// ranka ant turėklo (jei laiptai jį turi), pėdos posūkis pasaulio koordinatėmis ≤ 15° per kadrą (kritikas 31 – nebetrūkčioja; be e4-ejimas-*.js buvo iki 94°), konsolėje klaidų nėra.
// Sraigtinių aukšto keitimas ir U aikštelės vienas kadras – INFO (žinoma P, tas pats be ĖJIMO failų).
// Paleidimas: node tests/ejimas-laiptai-tipai.js  (paskutinė eilutė „EJIMAS-LAIPTAI-TIPAI: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.json') ? 'application/json' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null ? ' – ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 500) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if ((m.type() === 'error' || /ėjimo sluoksniai|figūrėlės animacija/.test(m.text())) && !/GPU stall|GL Driver|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  if (process.env.EJ_CAM) await pg.evaluate(() => { window.__cam = true; });
  const CASES = process.env.EJ_CASES ? JSON.parse(process.env.EJ_CASES) : [['dviaukstis-180', 'stairs-straight'], ['dviaukstis-180', 'stairs-l'], ['dviaukstis-180', 'stairs-u'], ['dviaukstis-180', 'stairs-spiral'], ['su-rusiu', null],
    ['dviaukstis-180', 'stairs-l-winder'], ['dviaukstis-180', 'stairs-u-winder']]; // kompaktiški su pasukamomis pakopomis (P, b3-laiptai-pasukami.js)
  for (const [tpl, cat] of CASES) {
    const ok = await pg.evaluate((id) => { if (!N.TEMPLATES.some((t) => t.id === id)) return false; N.App.newFromTemplate(id); return true; }, tpl);
    if (!ok) { chk(false, tpl + ': šablonas rastas'); continue; }
    await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd, null, { timeout: 30000 });
    if (cat) { await pg.evaluate((cat) => { const p = N.App.p; p.items.filter((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs).forEach((i) => { i.cat = cat; }); N.App.commit(); }, cat); }
    await pg.waitForTimeout(1500);
    await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.wd && !N.App.v3._busy, null, { timeout: 30000 });
    await pg.evaluate(() => N.App.setCamType('third'));
    await pg.waitForFunction(() => N.App.v3.mode === 'walk' && N.App.v3.walk.placed, null, { timeout: 20000 });
    await pg.waitForTimeout(300);
    for (const down of [false, true]) {
      const r = await pg.evaluate(([down, rusys]) => {
        const v = N.App.v3, p = N.App.p, w = v.walk, dt = 1 / 30;
        const it = p.items.find((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs && N.getLevel(p, i.level + 1) && (rusys ? i.level < 0 : true));
        if (!it) return { err: 'nėra laiptų' };
        let pa = N.stairWorldPath(it).map((q) => [q[0], q[1]]);
        const ext = (a, b2, d) => { const L = Math.hypot(a[0] - b2[0], a[1] - b2[1]) || 1; return [a[0] + ((a[0] - b2[0]) / L) * d, a[1] + ((a[1] - b2[1]) / L) * d]; };
        const sp = N.ITEMS[it.cat].stairs === 'spiral'; // sraigtiniai: liestinė atgal veda į angą – pradedama nuo pirmos pakopos
        pa = [ext(pa[0], pa[1], sp ? 5 : 70), ...pa, ext(pa[pa.length - 1], pa[pa.length - 2], sp ? 40 : 70)];
        if (down) pa.reverse();
        const segs = []; let tot = 0;
        for (let i = 0; i < pa.length - 1; i++) { const L = Math.hypot(pa[i + 1][0] - pa[i][0], pa[i + 1][1] - pa[i][1]); if (L > 1e-6) { segs.push([pa[i], pa[i + 1], L, tot]); tot += L; } }
        const at = (s) => { for (const g of segs) if (s <= g[3] + g[2]) { const k = (s - g[3]) / g[2]; return [g[0][0] + (g[1][0] - g[0][0]) * k, g[0][1] + (g[1][1] - g[0][1]) * k, Math.atan2(g[1][1] - g[0][1], g[1][0] - g[0][0])]; } const g = segs[segs.length - 1]; return [g[1][0], g[1][1], Math.atan2(g[1][1] - g[0][1], g[1][0] - g[0][0])]; };
        v._hold = true; N.Ejimas.quality = 'med';
        const L0 = down ? it.level + 1 : it.level;
        let q = at(0);
        w.x = q[0]; w.y = q[1]; w.level = L0; w.fy = v._floorAt(q[0], q[1], L0).y; w.tfy = null; w.path = null; w.yaw = w.body = q[2]; w.vx = w.vy = 0; w.keys.clear();
        v._figS = null;
        const out = { gaits: {}, bad: [], nan: 0, rot: 0, rotAt: null, lv0: L0, lv1: L0, n: 0, len: Math.round(tot), rayN: 0, rayBad: [], camJump: 0 };
        const wind = /Lw|Uw/.test(N.ITEMS[it.cat].stairs || ''), rc = new THREE.Raycaster(); let camP = null; const process_cam = !!window.__cam;
        const fq = [null, null], tq = new THREE.Quaternion();
        const spd = 140;
        for (let s = 0, k = 0; s <= tot + 40 && k < 900; s += spd * dt, k++) {
          q = at(Math.min(s, tot));
          const moving = s < tot;
          w.vx = moving ? Math.cos(q[2]) * spd : 0; w.vy = moving ? Math.sin(q[2]) * spd : 0;
          w.x = q[0]; w.y = q[1];
          const fl = v._floorAt(q[0], q[1], w.level); w.level = fl.level; w.fy += (fl.y - w.fy) * Math.min(1, dt * 12); w.body = q[2]; w.yaw = q[2];
          const f = v._figPre(dt); if (f) v.scene.remove(f);
          const st = v.figState(); out.n++;
          out.gaits[st.gait] = (out.gaits[st.gait] || 0) + 1;
          out.rail = Math.max(out.rail || 0, st.rail || 0);
          out.lv1 = w.level;
          if (!st.ball) continue;
          if (!st.feet.every(Number.isFinite)) out.nan++;
          for (let i = 0; i < 2; i++) {
            if (!st.stance[i]) continue;
            const tr = v._figTread(st.ball[i][0], st.ball[i][1], w.level);
            // sukrauti / U laiptai: tame plane taške kelios pakopos – tinka bet kuri tikra pakopa (treadY su pėdos aukščiu kaip atskaita)
            const fy0 = w.fy; w.fy = st.feet[i]; const tr2 = v.treadY(st.ball[i][0], st.ball[i][1], w.level); w.fy = fy0;
            if (Math.abs(st.feet[i] - tr) >= 0.03 && Math.abs(st.feet[i] - tr2) >= 0.03 && out.bad.length < 6) out.bad.push([k, i, st.feet[i], +tr.toFixed(3), +tr2.toFixed(3), v._figOn ? 'rodoma' : 'paslėpta']);
          }
          // pasukamos pakopos: atraminė pėda – ant tikro 3D pakopos paviršiaus (spindulys žemyn), ne ore
          if (wind && k % 3 === 0) for (let i = 0; i < 2; i++) {
            if (!st.stance[i]) continue;
            rc.set(new THREE.Vector3(st.ball[i][0] / 100, st.feet[i] + 0.3, st.ball[i][1] / 100), new THREE.Vector3(0, -1, 0)); rc.far = 0.9;
            // lubų šviestuvai – ne pakopa (šablone pakeitus laiptus į platesnius Uw, 200 cm, 1 a. kambario šviestuvai lieka laiptų angoje 2,60–2,80 m)
            const h = rc.intersectObjects(v.root.children, true).find((q) => q.object.visible && !(q.object.userData && (q.object.userData.fig || q.object.userData.ejFront || q.object.userData.ceilingItem)));
            out.rayN++;
            if (!h || Math.abs(h.point.y - st.feet[i]) >= 0.03) { if (out.rayBad.length < 6) out.rayBad.push([k, i, st.feet[i], h ? +h.point.y.toFixed(3) : null]); }
          }
          // kamera (trečiu asmeniu): šuolis per kadrą
          if (wind || process_cam) { v._applyWalkCam(); const cp = v.cam.position; if (camP) out.camJump = Math.max(out.camJump, Math.hypot(cp.x - camP.x, cp.y - camP.y, cp.z - camP.z)); camP = cp.clone(); }
          const bones = v._fig.userData.parts.bones;
          v._fig.updateMatrixWorld(true);
          [10, 13].forEach((bi, i) => { bones[bi].getWorldQuaternion(tq); if (fq[i] && k > 2) { const a = fq[i].angleTo(tq); if (a > out.rot) { out.rot = a; out.rotAt = k; } } fq[i] = tq.clone(); });
        }
        N.Ejimas.quality = null; v._hold = false; v.dirty = true;
        out.rot = +out.rot.toFixed(3);
        try { const g = N.stairGeom(it, p); out.rails = g && g.rail ? g.rail.rails : []; } catch (e) { out.rails = []; }
        return out;
      }, [down, tpl === 'su-rusiu']);
      const nm = tpl + ' ' + (cat || 'į rūsį') + (down ? ' žemyn' : ' aukštyn');
      if (r.err) { chk(false, nm, r.err); continue; }
      // žinoma P (2026-12-21, tas pats be e4-ejimas-*.js): sraigtiniuose _floorAt neperjungia aukšto emuliuojant ėjimo liniją
      // (P taiso, p-laiptai-tipai WIP); U aikštelėje vienas kadras – pėda ant kitos vijos pakopos. Rodoma kaip INFO, ne klaida.
      // pasukamos U (Uw) – P pataisė (2026-12-21): pėdos taikinys posūkyje nebeiššoka už laiptų galo, kamera sukasi ≤ 35 cm lanko / kadrą
      // ir pirma pritraukiama prie sienos – tikrinama kaip visi (nebe INFO)
      const knownP = cat === 'stairs-spiral' || (cat === 'stairs-u' && r.bad.length <= 1 && !r.nan);
      const chkP = (c, name, extra) => { if (c || !knownP) chk(c, name, extra); else console.log('INFO (žinoma P) ' + name + ' – ' + JSON.stringify(extra).slice(0, 300)); };
      chkP(r.lv1 !== r.lv0, nm + ': aukštas pasikeitė', [r.lv0, r.lv1, r.len]);
      chkP((r.gaits[down ? 'stairsDown' : 'stairsUp'] || 0) > 5, nm + ': būsena ' + (down ? 'stairsDown' : 'stairsUp'), r.gaits);
      chkP(!r.bad.length && !r.nan, nm + ': atraminės pėdos ant pakopų (< 3 cm), be NaN', { bad: r.bad, nan: r.nan });
      if (r.rails && r.rails.length) chkP(r.rail > 0.5, nm + ': ranka ant turėklo (' + r.rails.join(', ') + ')', r.rail); else console.log('INFO ' + nm + ': turėklų nėra');
      if (/winder/.test(cat || '')) {
        chkP(r.rayN > 5 && !r.rayBad.length, nm + ': pėda ant tikro 3D pakopos paviršiaus (spindulys, < 3 cm) – nežengia į orą', { n: r.rayN, bad: r.rayBad });
        chkP(r.camJump < 0.5, nm + ': kamera nešokinėja (< 50 cm per kadrą)', +r.camJump.toFixed(3));
      }
      chk(r.rot <= 0.262, nm + ': pėdos posūkis pasaulyje ≤ 15°/kadrą', { rot: r.rot, at: r.rotAt });
    }
  }
  chk(!errs.length, 'konsolėje klaidų nėra', errs.join(' | '));
  console.log('EJIMAS-LAIPTAI-TIPAI: ' + (failN ? 'KLAIDA' : 'OK') + ' ' + okN + '/' + (okN + failN));
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
