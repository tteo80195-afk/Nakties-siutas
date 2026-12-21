// FABLE-A: trečio asmens kameros tolydumas (BAIGTA 18, K3) – ta pati metrika kaip tests/kokybe-sprintas.js (K3), bet greita (~30 s):
// šablonas dviaukstis-180, veikėjas apeina visus 1 a. kambarius; per kadrą (1/60 s) kamera nepajuda > 50 cm, nėra sienos viduje,
// „arti galvos ↔ toli“ (1 ↔ 3 asmens) persijungimų ≤ 4 / min.
// Naudojimas: node tests/fable-a-kamera.js   (KAMERA_DBG=1 – šuolių priežastys)
const L = require('./kokybe/lib.js');
(async () => {
  const A = await L.open({ fixedTime: '2026-06-21T12:00:00+03:00' });
  const pg = A.pg;
  await L.openTpl(pg, process.env.TPL || 'dviaukstis-180');
  const run = (camDt) => pg.evaluate((camDt) => {
    const v = N.App.v3, p = N.App.p, G = N.G, w = v.walk, dt = 1 / 60, out = { frames: 0, jumps: 0, inWall: 0, switches: 0, dbg: [] };
    N.App.setCamType('third'); v._busy = true;
    try {
      const rooms = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r) && !N.isSpace(r) && r.pts.length >= 3);
      const c0 = v._collide(...G.centroid(rooms[0].pts), 0); w.x = c0[0]; w.y = c0[1]; w.level = 0; w.vx = 0; w.vy = 0;
      let prev = null, near = null;
      for (const r of rooms.slice(1).concat(rooms[0])) {
        const c = G.centroid(r.pts); if (!G.inPoly(c, r.pts)) continue;
        v.walkTo(c[0], c[1]);
        for (let i = 0; i < 1200 && w.path; i++) {
          const t3 = v.third, b = { cur: t3.cur, fpk: t3.fpk || 0, sh: t3.sh || 0, dy: (t3.off || {}).dy || 0, de: (t3.off || {}).de || 0, yaw: w.yaw, cyaw: t3.yaw || 0, i };
          v._dt = camDt; v._walkStep(dt); v._dt = camDt; v._applyWalkCam(); out.frames++;
          const cp = v.cam.position.clone();
          if (prev && cp.distanceTo(prev) > 0.5) { out.jumps++; if (out.dbg.length < 12) out.dbg.push({ d: +cp.distanceTo(prev).toFixed(2), cur: [+(b.cur || 0).toFixed(2), +t3.cur.toFixed(2)], fpk: [+b.fpk.toFixed(2), +t3.fpk.toFixed(2)], dy: [+b.dy.toFixed(2), +t3.off.dy.toFixed(2)], de: [+b.de.toFixed(2), +t3.off.de.toFixed(2)], yaw: [+b.yaw.toFixed(2), +w.yaw.toFixed(2)], cyaw: [+b.cyaw.toFixed(2), +(t3.yaw || 0).toFixed(2)], sh: [+b.sh.toFixed(2), +(t3.sh || 0).toFixed(2)], i: b.i, path: !!w.path, room: r.name || r.type }); }
          prev = cp;
          const wd = v.wd.get(w.level); if (wd && wd.segs.some((s) => G.proj(s.a, s.b, [cp.x * 100, cp.z * 100]).d < s.r - 1 && cp.y * 100 < N.levelZ(p, w.level) + 250)) out.inWall++;
          const H = v.userHeight / 100, nr = Math.hypot(cp.x - w.x / 100, cp.z - w.y / 100, cp.y - (w.fy + H * 0.88)) < 0.35;
          if (near != null && nr !== near) out.switches++;
          near = nr;
        }
      }
    } finally { v._busy = false; }
    out.perMin = +(out.switches / Math.max(1, out.frames / 3600)).toFixed(1);
    return out;
  }, camDt);
  let bad = 0; const chk = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ KLAIDA: ') + m); if (!c) bad++; };
  // lėti kadrai: kokybe-sprintas (K3) kamerą kviečia su tikru kadro laiku (programiniame GPU ~0,1 s) – ribos turi galioti per kadrą
  const slow = await run(0.1);
  console.log('Lėti kadrai (kameros dt = 0,1 s):');
  if (process.env.KAMERA_DBG) slow.dbg.forEach((d) => console.log('  šuolis', JSON.stringify(d)));
  chk(slow.jumps === 0, `(K3) kameros šuolių > 50 cm per kadrą: ${slow.jumps} / ${slow.frames}`);
  chk(slow.inWall === 0, `(K3) kamera sienos viduje: ${slow.inWall} / ${slow.frames}`);
  chk(slow.perMin <= 4, `(K3) 1 ↔ 3 asmens persijungimų ${slow.perMin} / min (≤ 4), iš viso ${slow.switches}`);
  const k3 = await run(1 / 60);
  console.log('60 kadrų per sekundę:');
  if (process.env.KAMERA_DBG) k3.dbg.forEach((d) => console.log('  šuolis', JSON.stringify(d)));
  chk(k3.frames > 500, `kadrų ${k3.frames}`);
  chk(k3.jumps === 0, `(K3) kameros šuolių > 50 cm per kadrą: ${k3.jumps} / ${k3.frames}`);
  chk(k3.inWall === 0, `(K3) kamera sienos viduje: ${k3.inWall} / ${k3.frames}`);
  chk(k3.perMin <= 4, `(K3) 1 ↔ 3 asmens persijungimų ${k3.perMin} / min (≤ 4), iš viso ${k3.switches}`);
  console.log(`FABLE-A KAMERA: ${bad ? 'KLAIDA' : 'OK'} · 60 k/s: šuolių ${k3.jumps}, sienoje ${k3.inWall}, persijungimų ${k3.perMin} / min · lėti kadrai: šuolių ${slow.jumps}, sienoje ${slow.inWall}, persijungimų ${slow.perMin} / min`);
  await A.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
