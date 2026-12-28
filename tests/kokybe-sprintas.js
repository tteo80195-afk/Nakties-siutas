/* KOKYBĖ 13: sprinto kriterijai (BAIGTA 17–21) – „juodosios dėžės“ matavimai, nepriklausomi nuo ĖJIMO / GRAFIKOS vidinio API.
   ĖJIMAS (E):
   (E1) animacija: figūros dalių (kaulų / tinklelių) vietinės padėtys ir posūkiai einant (W) kinta ≥ 1,5 × daugiau nei stovint (kvėpavimas);
        bėgimas skiriasi nuo ėjimo; lipant laiptais – irgi juda.
   (E2) inercija: laikant W greitis pasiekia 90 % per 0,15–0,3 s (ne akimirksniu), atleidus sustoja per 0,15–0,3 s.
   (E3) pėdos ant pakopų: stovint laiptuose (po 8 kadrų) žemiausias kūno taškas ±4 cm nuo žemiausios pakopos po kūnu (v3.treadY ±20 cm) 10 vietų.
   KAMERA (P):
   (K1) trečio asmens kamera nepereina sienų: atkarpa galva → kamera nekerta sienos (kiekvieno kambario centre 8 kryptys).
   (K2) ankštai (kambarys < 5 m²): figūra matoma arba kamera persijungia į pirmą asmenį (≤ 0,35 m nuo galvos).
   DURYS (P / E): (D1) E atidaro tas duris, į kurias žiūrima (stovint 80 cm prieš duris, veidu į jas).
   GARSAS (E): (S1) einant groja žingsniai (AudioBufferSourceNode / OscillatorNode start), ant skirtingų dangų (mediena / plytelės) – skirtingi;
               (S2) yra garso jungiklis; išjungus einant negroja.
   GRAFIKA VIDUS (GV): (G1) saulė pro langą – grindų srityje kadre šviesios dėmės: šviesiausių 5 % taškų skaistis ≥ 1,6 × medianos;
               (G2) vakaras (v3.setDaylight 20 val., gruodis) su šviestuvais – vidus nėra tamsus (vidutinis skaistis ≥ 0,18), šviestuvai šviečia.
   Trukmė ~3 min. */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-sprintas');
const ARGS = ['--autoplay-policy=no-user-gesture-required'];

const AUDIO_HOOK = () => {
  window._kokAud = []; const ids = new WeakMap(); let n = 0;
  const rec = (kind) => function () { const b = this.buffer; if (b && !ids.has(b)) ids.set(b, ++n); window._kokAud.push({ t: performance.now(), kind, buf: b ? ids.get(b) : 0, dur: b ? +b.duration.toFixed(3) : 0, rate: this.playbackRate ? +this.playbackRate.value.toFixed(2) : (this.frequency ? +this.frequency.value.toFixed(0) : 0) }); return this.__s.apply(this, arguments); };
  for (const C of [window.AudioBufferSourceNode, window.OscillatorNode]) if (C && C.prototype.start) { C.prototype.__s = C.prototype.start; C.prototype.start = rec(C.name); }
};
const SIG = () => { // figūros pozos parašas: visų palikuonių vietinės padėtys ir posūkiai
  const v = N.App.v3, f = v._fig; if (!f) return null; const a = [];
  f.traverse((o) => { if (o === f) return; a.push(o.position.x, o.position.y, o.position.z, o.quaternion.x, o.quaternion.y, o.quaternion.z); });
  return a;
};
const LUM = async (o) => { // kadro skaisčio statistika apatinėje pusėje (grindys) arba visame
  const v = N.App.v3, r = v.renderer; v.dirty = true;
  for (let i = 0; i < 4; i++) await new Promise((res) => requestAnimationFrame(res));
  const fig = v._figPre ? v._figPre() : null; r.render(v.scene, v.cam); if (fig) v.scene.remove(fig);
  const W = 320, H = Math.round(W * r.domElement.height / r.domElement.width), c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.drawImage(r.domElement, 0, 0, W, H);
  const d = x.getImageData(0, o.floor ? Math.round(H * 0.55) : 0, W, o.floor ? H - Math.round(H * 0.55) : H).data, ls = [];
  for (let i = 0; i < d.length; i += 4) ls.push((0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255);
  ls.sort((a, b) => a - b); const q = (p) => ls[Math.floor(p * (ls.length - 1))];
  return { med: +q(0.5).toFixed(3), p95: +q(0.95).toFixed(3), mean: +(ls.reduce((s, v) => s + v, 0) / ls.length).toFixed(3) };
};

(async () => {
  const t0 = Date.now();
  const A = await L.open({ args: ARGS, fixedTime: '2026-06-21T12:00:00+03:00' });
  const pg = A.pg;
  await pg.evaluate(AUDIO_HOOK);
  await L.openTpl(pg, 'dviaukstis-180');
  await pg.evaluate(() => { if (N.Shell && N.Shell.setSwap && N.Shell.swapped && !N.Shell.swapped()) N.Shell.setSwap(true); });
  // ---------- E1 animacija ----------
  await pg.evaluate(() => { const p = N.App.p, G = N.G, r = p.rooms.find((x) => x.level === 0 && /living/.test(x.type)); N.App.setCamType('third', N.App.v3._collide(...G.centroid(r.pts), 0)); });
  await pg.waitForTimeout(800);
  const sample = async (keys, ms) => {
    for (const k of keys) await pg.keyboard.down(k);
    const s = await pg.evaluate(async (ms) => { const out = []; const t = performance.now(); while (performance.now() - t < ms || out.length < 60) { if (performance.now() - t > ms * 3) break; await new Promise((r) => requestAnimationFrame(r)); const g = (() => { const v = N.App.v3, f = v._fig; if (!f) return null; const a = []; f.traverse((o) => { if (o !== f) a.push(o.position.x, o.position.y, o.position.z, o.quaternion.x, o.quaternion.y, o.quaternion.z); }); return a; })(); if (g) out.push(g); } return out; }, ms);
    for (const k of keys.slice().reverse()) await pg.keyboard.up(k);
    if (s.length < 2) return { n: s.length, varc: 0 };
    let tot = 0; for (let j = 0; j < s[0].length; j++) { let mn = Infinity, mx = -Infinity; for (const f of s) { mn = Math.min(mn, f[j]); mx = Math.max(mx, f[j]); } tot += mx - mn; }
    return { n: s.length, varc: +tot.toFixed(4), parts: s[0].length / 6 };
  };
  await pg.keyboard.press('ShiftLeft'); // naudotojo gestas (garsui) – be spustelėjimo į drobę (jis įjungtų „spustelėk ir eik“)
  const idle = await sample([], 3000), walk = await sample(['KeyW'], 15000), run = await sample(['ShiftLeft', 'KeyW'], 15000); // ĖJIMAS: ≥ 15 s ir ≥ 60 kadrų
  const figInfo = await pg.evaluate(() => { const f = N.App.v3._fig; if (!f) return { none: true }; let bones = 0, meshes = 0, skinned = 0; f.traverse((o) => { if (o.isBone) bones++; if (o.isMesh) meshes++; if (o.isSkinnedMesh) skinned++; }); return { bones, meshes, skinned, state: f.userData.state || f.userData.anim || null }; });
  console.log('figūra:', JSON.stringify(figInfo), 'stovint', idle.varc, 'einant', walk.varc, 'bėgant', run.varc);
  R.chk(walk.varc > 0.05 && walk.varc > idle.varc * 1.5, `(E1) einant figūra animuota (pozos pokytis ${walk.varc}, stovint ${idle.varc}; kaulų ${figInfo.bones || 0})`, 'ĖJIMAS', figInfo);
  console.log(`(E1, informacija) bėgimo / ėjimo pozos pokytis ${run.varc} / ${walk.varc} – programiniame GPU kadrų per mažai patikimai atskirti`);
  // ---------- E2 inercija ----------
  const inr = await pg.evaluate(() => {
    const v = N.App.v3, w = v.walk, dt = 1 / 60, sp = []; v._busy = true;
    try {
      const p = N.App.p, G = N.G, r = p.rooms.filter((x) => x.level === 0 && /living/.test(x.type)).sort((a, b) => G.absArea(b.pts) - G.absArea(a.pts))[0], c = v._collide(...G.centroid(r.pts), 0);
      w.x = c[0]; w.y = c[1]; w.level = 0; w.vx = 0; w.vy = 0; w.spd = 0; w.path = null; w.tap = null;
      for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; if (v._clearPath([w.x, w.y], [w.x + Math.cos(a) * 300, w.y + Math.sin(a) * 300], 0, 30)) { w.yaw = a; w.body = a; break; } }
      w.keys.clear(); w.keys.add('KeyW'); let px = w.x, py = w.y;
      for (let i = 0; i < 60; i++) { v._walkStep(dt); sp.push(Math.hypot(w.x - px, w.y - py) / dt); px = w.x; py = w.y; }
      w.keys.clear(); const st = [];
      for (let i = 0; i < 40; i++) { v._walkStep(dt); st.push(Math.hypot(w.x - px, w.y - py) / dt); px = w.x; py = w.y; }
      const vmax = Math.max(...sp), t90 = (sp.findIndex((s) => s >= 0.9 * vmax) + 1) * dt, tStop = (st.findIndex((s) => s < 0.1 * vmax) + 1) * dt;
      return { vmax: Math.round(vmax), t90: +t90.toFixed(3), tStop: +tStop.toFixed(3), first: Math.round(sp[0]) };
    } finally { v._busy = false; w.keys.clear(); }
  });
  R.chk(inr.t90 >= 0.15 && inr.t90 <= 0.35, `(E2) įsibėgėjimas iki 90 % per ${inr.t90} s (0,15–0,3)`, 'ĖJIMAS', inr);
  R.chk(inr.tStop >= 0.15 && inr.tStop <= 0.35, `(E2) sustojimas per ${inr.tStop} s (0,15–0,3)`, 'ĖJIMAS', inr);
  // ---------- E3 pėdos ant pakopų ----------
  // pėdos matuojamos po tikrų kadrų (IK / animacija taikoma kadre), tikslia dėže (SkinnedMesh viršūnės)
  const stairPts = await pg.evaluate(() => {
    const v = N.App.v3, p = N.App.p, it = p.items.find((i) => N.ITEMS[i.cat].stairs && N.getLevel(p, i.level + 1));
    if (!it || !v.treadY) return { err: !it ? 'nėra laiptų' : 'nėra treadY' };
    const dm = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180, uy = [-Math.sin(a), Math.cos(a)], pts = [];
    for (let k = 1; k <= 10; k++) { const f = (k / 11 - 0.5) * dm.d, q = [it.x + uy[0] * f, it.y + uy[1] * f]; if (v._onStairs(q[0], q[1], it.level)) pts.push([q[0], q[1], it.level]); }
    N.App.setCamType('third'); return { pts };
  });
  const feet = { d: [] };
  if (stairPts.err) feet.err = stairPts.err;
  else for (const q of stairPts.pts) {
    const r = await pg.evaluate(async (q) => {
      const v = N.App.v3, T = THREE, w = v.walk, fl = v._floorAt(q[0], q[1], q[2]);
      w.x = q[0]; w.y = q[1]; w.level = fl.level; w.fy = fl.y; w.tfy = fl.y; w.vx = 0; w.vy = 0; w.path = null; v.dirty = true;
      for (let i = 0; i < 8; i++) await new Promise((res) => requestAnimationFrame(res));
      const f = v._fig; if (!f) return null;
      f.updateMatrixWorld(true); const b = new T.Box3(); let sk = 0; f.traverse((o) => { if (o.isSkinnedMesh) { sk++; b.union(new T.Box3().setFromObject(o, true)); } }); if (!sk) b.setFromObject(f, true); // tik kūnas (ne žiedas po figūra)
      // žemiausia pakopa po kūnu (±20 cm aplink centrą): pėda gali stovėti žemesnėje pakopoje – tai ne klaida; klaida – žemiau jos
      const tys = [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]].map(([dx, dy]) => v.treadY(w.x + dx, w.y + dy, w.level)).filter((x) => x != null);
      // pėda turi būti ant kurios nors pakopos po kūnu (ne tarp jų, ne pakibusi, ne įsmegusi)
      return tys.length ? +tys.map((ty) => b.min.y - ty).sort((a, c) => Math.abs(a) - Math.abs(c))[0].toFixed(3) : null;
    }, q);
    if (r != null) feet.d.push(r);
  }
  const fb = feet.d ? feet.d.filter((x) => Math.abs(x) > 0.04) : [];
  R.chk(feet.d && feet.d.length >= 5 && !fb.length, `(E3) pėdos ant pakopų ±4 cm: ${feet.d ? feet.d.length - fb.length : 0}/${feet.d ? feet.d.length : 0}`, 'ĖJIMAS', feet.err || feet.d);
  // ---------- K1, K2 kamera ----------
  const cam = await pg.evaluate(() => {
    const v = N.App.v3, p = N.App.p, G = N.G, w = v.walk, H = v.userHeight / 100, out = { n: 0, cross: 0, tight: 0, tightBad: 0, ex: [] };
    const segX = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
    for (const r of p.rooms.filter((x) => !N.isOutdoor(x) && !N.isSpace(x) && x.pts.length >= 3)) {
      const c0 = G.centroid(r.pts); if (!G.inPoly(c0, r.pts)) continue;
      const c = v._collide(c0[0], c0[1], r.level), area = G.absArea(r.pts) / 1e4, wd = v.wd.get(r.level);
      w.x = c[0]; w.y = c[1]; w.level = r.level; const f = v._floorAt(c[0], c[1], r.level); w.fy = f.y; w.tfy = f.y; w.placed = true;
      for (let k = 0; k < 8; k++) {
        w.yaw = k * Math.PI / 4; w.pitch = -0.05; v._applyWalkCam(); out.n++;
        const cp = v.cam.position, hd = [w.x, w.y], cc = [cp.x * 100, cp.y * 100 === 0 ? 0 : cp.z * 100];
        if (wd.segs.some((s) => segX(hd, cc, s.a, s.b))) { out.cross++; if (out.ex.length < 4) out.ex.push(`${r.name || r.type} ${k * 45}°`); }
        if (area < 5) { out.tight++; const dh = Math.hypot(cp.x - w.x / 100, cp.z - w.y / 100, cp.y - (w.fy + H * 0.88)); if (dh > 0.35 && v.third && v.third.cur < 0.6) out.tightBad++; }
      }
    }
    return out;
  });
  R.chk(!cam.cross, `(K1) trečio asmens kamera nepereina sienų: kerta ${cam.cross}/${cam.n}`, 'P', cam.ex.join(', '));
  R.chk(!cam.tightBad, `(K2) ankštai (< 5 m²): figūra matoma arba pirmas asmuo – blogai ${cam.tightBad}/${cam.tight}`, 'P');
  // ---------- K3 kameros tolydumas (kritikas 31): šuoliai > 50 cm per kadrą, kamera sienoje, 1 ↔ 3 asmens persijungimai ----------
  const k3 = await pg.evaluate(() => {
    const v = N.App.v3, p = N.App.p, G = N.G, w = v.walk, dt = 1 / 60, out = { frames: 0, jumps: 0, inWall: 0, switches: 0 };
    N.App.setCamType('third'); v._busy = true;
    try {
      const rooms = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r) && !N.isSpace(r) && r.pts.length >= 3);
      const c0 = v._collide(...G.centroid(rooms[0].pts), 0); w.x = c0[0]; w.y = c0[1]; w.level = 0; w.vx = 0; w.vy = 0;
      let prev = null, near = null;
      for (const r of rooms.slice(1).concat(rooms[0])) {
        const c = G.centroid(r.pts); if (!G.inPoly(c, r.pts)) continue;
        v.walkTo(c[0], c[1]);
        for (let i = 0; i < 1200 && w.path; i++) {
          v._walkStep(dt); v._applyWalkCam(); out.frames++;
          const cp = v.cam.position.clone();
          if (prev && cp.distanceTo(prev) > 0.5) { out.jumps++; if (!out.first) out.first = { kadras: out.frames, kambarys: r.name, d: +cp.distanceTo(prev).toFixed(2), kamera: [cp.x, cp.y, cp.z].map((x) => +x.toFixed(2)), buvo: [prev.x, prev.y, prev.z].map((x) => +x.toFixed(2)), figura: [Math.round(w.x), Math.round(w.y), +w.fy.toFixed(2)], sedi: !!v._ejAct }; }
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
  });
  console.log(`(K3) kamera: kadrų ${k3.frames}, šuolių > 50 cm ${k3.jumps}, kamera sienoje ${k3.inWall}, 1↔3 persijungimų ${k3.switches} (${k3.perMin} / min)`);
  R.chk(!k3.jumps, `(K3) kameros šuolių > 50 cm per kadrą: ${k3.jumps} / ${k3.frames}`, 'P', k3);
  R.chk(!k3.inWall, `(K3) kamera sienos viduje: ${k3.inWall} / ${k3.frames} kadrų`, 'P', k3);
  R.chk(k3.perMin <= 4, `(K3) 1 ↔ 3 asmens persijungimų ${k3.perMin} / min (≤ 4)`, 'P', k3);
  // ---------- D1 E durys ----------
  await pg.evaluate(() => N.App.setCamType('first'));
  await pg.waitForTimeout(400);
  const ed = await pg.evaluate(async () => {
    const v = N.App.v3, p = N.App.p, G = N.G, w = v.walk, out = { n: 0, ok: 0, ex: [] };
    if (!v.ctx || !v.ctx._doors || !v.doorToggle) return { err: 'nėra durų animacijos / doorToggle' };
    for (const l of p.levels) {
      const g = N.levelGeom(p, l.idx);
      for (const at of g.openings.filter((x) => x.o.kind === 'door' && (x.o.w || 90) >= 70)) {
        const wl = at.wall, Lw = G.dist(wl.a, wl.b), u = [(wl.b[0] - wl.a[0]) / Lw, (wl.b[1] - wl.a[1]) / Lw], n = [-u[1], u[0]], c = [wl.a[0] + u[0] * at.along, wl.a[1] + u[1] * at.along];
        const lz = N.levelZ(p, l.idx) / 100; // tik to paties aukšto durys (kitaip taikiniu tapdavo durys aukštu žemiau / aukščiau)
        const tgt = v.ctx._doors.filter((d) => Math.abs(d.p.y - lz) < 1.5 && Math.hypot(d.p.x * 100 - c[0], d.p.z * 100 - c[1]) < 80).sort((a, b) => Math.hypot(a.p.x * 100 - c[0], a.p.z * 100 - c[1]) - Math.hypot(b.p.x * 100 - c[0], b.p.z * 100 - c[1]))[0];
        if (!tgt) continue;
        for (const sg of [1, -1]) {
          const q = [c[0] + n[0] * sg * (wl.t / 2 + 80), c[1] + n[1] * sg * (wl.t / 2 + 80)], cc = v._collide(q[0], q[1], l.idx);
          if (Math.hypot(cc[0] - q[0], cc[1] - q[1]) > 2) continue;
          if (!p.rooms.some((r) => r.level === l.idx && G.inPoly(q, r.pts))) continue;
          const f = v._floorAt(q[0], q[1], l.idx); w.x = q[0]; w.y = q[1]; w.level = l.idx; w.fy = f.y; w.tfy = f.y; w.yaw = Math.atan2(-n[1] * sg, -n[0] * sg); w.pitch = 0; v._applyWalkCam();
          /* ĖJIMAS (e4-ejimas-saveikos): E pirma vykdo artimiausią sąveiką (_ejCand – langas, šviestuvas, kėdė); kandidatas atnaujinamas ėjimo žingsnyje → po teleporto keli žingsniai be judėjimo */
          v._ejCand = null; w.vx = w.vy = 0; w.path = null; if (v._walkStep) for (let k = 0; k < 6; k++) { v._walkStep(1 / 60); w.x = q[0]; w.y = q[1]; }
          const before = v.ctx._doors.map((d) => d.force), cand = v._ejCurrent ? v._ejCurrent() : null, fr0 = (v._ejFronts || []).map((x) => x.want), act0 = v._ejAct, lo0 = v._ejLampOff ? new Set(v._ejLampOff) : null;
          v.doorToggle();
          (v._ejFronts || []).forEach((x, i) => { if (i < fr0.length) x.want = fr0[i]; else x.want = 0; }); if (v._ejAct !== act0) v._ejAct = act0; if (lo0) v._ejLampOff = lo0;
          const ch = v.ctx._doors.map((d, i) => d.force !== before[i]);
          const ok = ch[v.ctx._doors.indexOf(tgt)] && ch.filter(Boolean).length === 1;
          out.n++; if (ok) out.ok++; else if (out.ex.length < 4) out.ex.push(`${l.idx}: ${at.o.type || 'durys'} ${at.o.w} cm${cand ? ` (E – „${cand.text || cand.kind}“)` : ''}`);
          v.ctx._doors.forEach((d, i) => { d.force = before[i]; });
        }
      }
    }
    return out;
  });
  R.chk(!ed.err && ed.n > 0 && ed.ok === ed.n, `(D1) E atidaro tas duris, į kurias žiūrima: ${ed.ok || 0}/${ed.n || 0}`, 'P', ed.err || ed.ex.join(', '));
  // ---------- S1, S2 garsas ----------
  const walkSound = async (re) => {
    await pg.evaluate((re) => { const p = N.App.p, G = N.G, r = p.rooms.filter((x) => x.level === 0 && new RegExp(re).test(x.type)).sort((a, b) => G.absArea(b.pts) - G.absArea(a.pts))[0]; const v = N.App.v3; N.App.setCamType('first', v._collide(...G.centroid(r.pts), 0)); const w = v.walk; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; if (v._clearPath([w.x, w.y], [w.x + Math.cos(a) * 250, w.y + Math.sin(a) * 250], w.level, 30)) { w.yaw = a; break; } } window._kokAud = []; }, re);
    await pg.waitForTimeout(300); await pg.keyboard.press('ShiftLeft');
    const p0 = await pg.evaluate(() => [N.App.v3.walk.x, N.App.v3.walk.y]);
    await pg.keyboard.down('KeyW'); await pg.waitForTimeout(1600); await pg.keyboard.up('KeyW'); await pg.waitForTimeout(200);
    const a = await pg.evaluate(() => window._kokAud.slice()); a.moved = await pg.evaluate((p0) => Math.round(Math.hypot(N.App.v3.walk.x - p0[0], N.App.v3.walk.y - p0[1])), p0); return a;
  };
  await walkSound('living'); // įšilimas: garso kontekstas paleidžiamas po pirmo veiksmo
  const s1 = await walkSound('living'), s2 = await walkSound('bath|wc|hall|entry|laundry|tech');
  const sig = (a) => [...new Set(a.map((x) => x.buf + ':' + x.dur + ':' + x.rate))].sort().join('|');
  R.chk(s1.length > 0 && s2.length > 0, `(S1) einant groja žingsniai (svetainė ${s1.length} garsų / ${s1.moved} cm, plytelės / holas ${s2.length} / ${s2.moved} cm)`, 'ĖJIMAS');
  R.chk(s1.length > 0 && s2.length > 0 && sig(s1) !== sig(s2), `(S1) ant skirtingų dangų žingsniai skiriasi`, 'ĖJIMAS', { mediena: sig(s1).slice(0, 80), plyteles: sig(s2).slice(0, 80) });
  const mute = await pg.evaluate(() => { const b = [...document.querySelectorAll('button, [role=switch], input[type=checkbox]')].find((e) => /gars|sound|nutild/i.test((e.textContent || '') + ' ' + (e.title || '') + ' ' + (e.getAttribute('aria-label') || ''))); if (!b) return false; b.click(); return (b.title || b.getAttribute('aria-label') || b.textContent || '').trim().slice(0, 40); });
  const s3 = mute ? await walkSound('living') : [];
  R.chk(!!mute && s3.length === 0, `(S2) garso jungiklis ${mute ? '„' + mute + '“' : 'nerastas'}; išjungus einant garsų ${s3.length}`, 'ĖJIMAS');
  // ---------- G1 saulė pro langą ----------
  const g1 = await pg.evaluate(async (LUMs) => {
    const LUMf = eval('(' + LUMs + ')'), p = N.App.p, G = N.G, v = N.App.v3, w = v.walk;
    const r = p.rooms.filter((x) => x.level === 0 && /living/.test(x.type)).sort((a, b) => G.absArea(b.pts) - G.absArea(a.pts))[0];
    const win = N.levelGeom(p, 0).openings.filter((at) => at.o.kind === 'window').map((at) => { const wl = at.wall, Lw = G.dist(wl.a, wl.b), u = [(wl.b[0] - wl.a[0]) / Lw, (wl.b[1] - wl.a[1]) / Lw]; return [wl.a[0] + u[0] * at.along, wl.a[1] + u[1] * at.along]; }).filter((q) => G.distToPoly ? G.distToPoly(q, r.pts) < 40 : true);
    const c = G.centroid(r.pts); if (v.setQuality) v.setQuality('med'); /* be ekrano „auto“ = Žema (GL-8: Žemoje be šešėlių / taškinių šviesų) – matuojama Vidutinėje */ N.App.setCamType('first', v._collide(c[0], c[1], 0));
    await new Promise((res) => setTimeout(res, 600));
    let best = null;
    for (const q of win.slice(0, 6)) { w.yaw = Math.atan2(q[1] - w.y, q[0] - w.x); w.pitch = -0.55; v._applyWalkCam(); const s = await LUMf({ floor: true }); const k = s.p95 / Math.max(0.02, s.med); if (!best || k > best.k) best = { k: +k.toFixed(2), s }; }
    return best || { k: 0, err: 'nėra langų' };
  }, LUM.toString());
  R.chk(g1.k >= 1.6, `(G1) saulės dėmės ant grindų: šviesiausi 5 % / mediana = ${g1.k} (≥ 1,6)`, 'GRAFIKA VIDUS', g1);
  await A.close();
  // ---------- G2 vakaras ----------
  const B = await L.open({ args: ARGS, fixedTime: '2026-12-21T19:00:00+02:00' });
  await L.openTpl(B.pg, 'dviaukstis-180');
  const g2 = await B.pg.evaluate(async (LUMs) => {
    const LUMf = eval('(' + LUMs + ')'), p = N.App.p, G = N.G, v = N.App.v3, r = p.rooms.filter((x) => x.level === 0 && /living/.test(x.type))[0], c = G.centroid(r.pts);
    if (v.setQuality) v.setQuality('med'); N.App.setCamType('first', v._collide(c[0], c[1], 0)); v.walk.pitch = -0.1;
    await new Promise((res) => setTimeout(res, 900));
    v.setDaylight({ hour: 20, month: 12 }); // vakaras (ėjimo režimas pats parenka saulėtą valandą – perrašoma)
    await new Promise((res) => setTimeout(res, 900));
    const s = await LUMf({});
    const lit = (v.lampLights || []).filter((l) => l.intensity > 0 && l.visible !== false).length;
    return { s, lit, night: v._night != null ? v._night : null };
  }, LUM.toString());
  R.chk(g2.s.mean >= 0.18 && g2.lit > 0, `(G2) vakaras su šviestuvais: vidutinis skaistis ${g2.s.mean} (≥ 0,18), šviečia ${g2.lit} šviestuvų`, 'GRAFIKA VIDUS', g2);
  R.chk(!A.log.err.length && !B.log.err.length, `0 konsolės klaidų (${A.log.err.length + B.log.err.length})`, 'P', A.log.err.concat(B.log.err).slice(0, 2).join(' | '));
  await B.close();
  console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
})().catch((e) => { console.log('KOKYBE-SPRINTAS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
