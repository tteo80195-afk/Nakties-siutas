/* ================= ĖJIMAS 33: šviesos jungikliai prie durų (ėjimo režimas) =================
 * Kambariuose, kur nėra jungiklio daikto (katalogas 'switch'), prie kiekvienų vidaus durų – jungiklis ant sienos kambario pusėje
 * (15 cm nuo staktos, 110 cm aukštyje, plokštelė 8 × 8 cm; visi – vienas InstancedMesh, 1 piešimo kvietimas, tik ėjimo kadrui).
 * Žiūrint į jį ≤ 1 m – „E – išjungti / įjungti šviesą jungikliu“: perjungiami visi to kambario šviestuvai (this.lamps – ir
 * GRAFIKOS-V nakties lempelės / LED, ir P virtualūs lubų šviestuvai); išjungtų tikroms šviesoms tgt 0 (e4-ejimas-saveikos.js
 * _assignLamps), įvykis 'ej-sviesa' – GRAFIKAI-V (gaubtų švytėjimas). Prie durų jungikliui pirmenybė, kai žiūrima į jį.
 * Failų, licencijų – nėra. */
(function () {
  const N = (window.N = window.N || {});
  const T = window.THREE;
  if (!T || !N.View3D) return;
  const P = N.View3D.prototype;
  const E = (N.Ejimas = N.Ejimas || {});
  const M = (v) => v / 100;
  const EN = () => N.LANG === 'en';
  const inPoly = (x, y, pts) => N.G.inPoly([x, y], pts);
  const isGate = (o) => !!(N.Arch && N.Arch.isGarageDoor && N.Arch.isGarageDoor(o));
  const SW_H = 110; // cm nuo grindų

  /** Jungikliai aukšte li: [{ x, y, level, nx, ny (į kambarį), room, door }] – talpykla pagal v.wd. */
  function switchesOf(v, li) {
    const C = v._ejSwC && v._ejSwC.wd === v.wd ? v._ejSwC : (v._ejSwC = { wd: v.wd, m: new Map() });
    if (C.m.has(li)) return C.m.get(li);
    const p = v.p, out = [];
    let g = null;
    try { g = N.levelGeom(p, li); } catch (e) { g = null; }
    const rooms = p.rooms.filter((r) => (r.level || 0) === li && !N.isOutdoor(r) && r.pts && r.pts.length >= 3);
    const hasItem = (r) => p.items.some((it) => it.cat === 'switch' && (it.level || 0) === li && inPoly(it.x, it.y, r.pts));
    if (g) for (const at of g.openings) {
      const o = at.o, w = at.wall;
      if (!w || o.kind !== 'door' || isGate(o) || ((N.DOOR_TYPES || {})[o.type] || {}).secret) continue;
      const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]];
      for (const sg of [1, -1]) {
        const nn = [n[0] * sg, n[1] * sg], c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
        const probe = [c[0] + nn[0] * (w.t / 2 + 30), c[1] + nn[1] * (w.t / 2 + 30)];
        const r = rooms.find((q) => inPoly(probe[0], probe[1], q.pts));
        if (!r || hasItem(r)) continue;
        // šone nuo durų (rankenos pusė – kur laisva siena): ±(plotis/2 + 15 cm), taškas sienos paviršiuje
        for (const s of [1, -1]) {
          const al = at.along + s * ((o.w || 90) / 2 + 15);
          if (al < 10 || al > L - 10) continue;
          const q = [w.a[0] + u[0] * al + nn[0] * (w.t / 2 + 1), w.a[1] + u[1] * al + nn[1] * (w.t / 2 + 1)];
          const inside = [q[0] + nn[0] * 25, q[1] + nn[1] * 25];
          if (!inPoly(inside[0], inside[1], r.pts)) continue;
          const cl = v._collide(inside[0] + nn[0] * 10, inside[1] + nn[1] * 10, li);
          if (Math.hypot(cl[0] - inside[0] - nn[0] * 10, cl[1] - inside[1] - nn[1] * 10) > 12) continue; // statmena siena / baldas
          if (out.some((x) => x.room === r && Math.hypot(x.x - q[0], x.y - q[1]) < 40)) break;
          out.push({ x: q[0], y: q[1], level: li, nx: nn[0], ny: nn[1], room: r, door: o.id, z: SW_H });
          break;
        }
      }
    }
    C.m.set(li, out);
    return out;
  }
  const lampKey = (l) => l.level + ':' + Math.round(l.x * 100) + ':' + Math.round(l.z * 100); // kaip e4-ejimas-saveikos.js
  const roomLamps = (v, r) => (v.lamps || []).filter((l) => l.level === (r.level || 0) && l.kind !== 'out' && inPoly(l.x * 100, l.z * 100, r.pts));

  /* ---------- Kandidatas ---------- */
  (E.cands = E.cands || []).push(function (v, w, take) {
    const fx = Math.cos(w.yaw), fy = Math.sin(w.yaw);
    for (const s of switchesOf(v, w.level)) {
      const dx = s.x - w.x, dy = s.y - w.y, d = Math.hypot(dx, dy);
      if (d > 100 || (dx * fx + dy * fy) / (d || 1) < 0.3) continue;
      if (dx * s.nx + dy * s.ny > 0) continue; // iš kitos sienos pusės
      const ls = roomLamps(v, s.room);
      if (!ls.length) continue;
      const anyOn = ls.some((l) => !(v._ejLampOff && v._ejLampOff.has(lampKey(l))));
      take({ kind: 'lamp', sw: { x: s.x, y: s.y, z: s.z }, lamps: ls, lamp: ls[0], on: anyOn, d: d - 60,
        text: EN() ? (anyOn ? 'switch the light off' : 'switch the light on') : (anyOn ? 'išjungti' : 'įjungti') + ' šviesą jungikliu' });
    }
  });

  /* ---------- Plokštelės (tik ėjimo kadrui) ---------- */
  let GEO = null, MAT = null, KEY = null;
  function plates(v) {
    const sw = [];
    for (const L of (v.p && v.p.levels) || [{ idx: 0 }]) sw.push(...switchesOf(v, L.idx != null ? L.idx : 0));
    if (v._ejSwMesh && v._ejSwMesh.userData.wd === v.wd) return v._ejSwMesh;
    if (v._ejSwMesh) { v._ejSwMesh.dispose(); v._ejSwMesh = null; }
    if (!sw.length) return null;
    if (!GEO) { GEO = new T.BoxGeometry(0.08, 0.08, 0.012); MAT = new T.MeshStandardMaterial({ color: '#f4f4f1', roughness: 0.45 }); KEY = new T.MeshStandardMaterial({ color: '#dcdcd8', roughness: 0.5 }); }
    const m = new T.InstancedMesh(GEO, MAT, sw.length), o = new T.Object3D();
    sw.forEach((s, i) => {
      o.position.set(M(s.x + s.nx * 0.6), M(N.levelZ(v.p, s.level) + s.z), M(s.y + s.ny * 0.6));
      o.rotation.set(0, Math.atan2(s.nx, s.ny), 0);
      o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.userData.wd = v.wd; m.name = 'ej-jungikliai';
    m.castShadow = false; m.receiveShadow = false;
    v._ejSwMesh = m;
    return m;
  }
  const _tick = P._tick;
  if (_tick) P._tick = function () {
    const on = this.mode === 'walk' && this.p && this.wd && this.walk && this.walk.placed;
    let m = null;
    if (on) { try { m = plates(this); } catch (e) { m = null; } if (m) this.scene.add(m); }
    try { return _tick.apply(this, arguments); } finally { if (m && m.parent) m.parent.remove(m); }
  };
  const _dispose = P.dispose;
  if (_dispose) P.dispose = function () { if (this._ejSwMesh) { this._ejSwMesh.dispose(); this._ejSwMesh = null; } return _dispose.apply(this, arguments); };
  /** Testams: jungikliai aukšte li ir plokštelių tinklas. */
  E.switches = (v, li) => switchesOf(v, li).map((s) => ({ x: Math.round(s.x), y: Math.round(s.y), level: s.level, room: s.room.type, door: s.door }));
  E._switchMesh = (v) => plates(v);
})();
