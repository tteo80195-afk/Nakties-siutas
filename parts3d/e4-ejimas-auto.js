/* ================= ĖJIMAS 33: GYVAS NAMAS 2 – automobilis ir garažo vartai =================
 * - Automobilis (katalogas 'car', garaže ar ant įvažos): priėjus prie vairuotojo durelių (kairė pusė) – „E – sėsti į automobilį“;
 *   figūra įsėda (sėdėjimo poza, e4-ejimas-saveikos.js), E / judėjimo klavišas – išlipa ten, kur stovėjo. Jei automobilis garaže –
 *   įsėdus artimiausi garažo vartai atsidaro.
 * - Garažo vartai (N.Arch.isGarageDoor): prie jų (iš vidaus ar lauko) – „E – atidaryti / uždaryti garažo vartus“. Segmentiniai vartai
 *   važiuoja bėgiais: vertikaliai aukštyn ir po lubomis į garažą (b-build.js sujungtos vartų plokštės deformuojamos viršūnėmis –
 *   naujų objektų ir piešimo kvietimų nėra; kreiptuvai ir antbriaunis lieka).
 * Kandidatai – per N.Ejimas.cands (e4-ejimas-saveikos.js _ejFind). Failų, licencijų – nėra. */
(function () {
  const N = (window.N = window.N || {});
  const T = window.THREE;
  if (!T || !N.View3D) return;
  const P = N.View3D.prototype;
  const E = (N.Ejimas = N.Ejimas || {});
  const M = (v) => v / 100;
  const EN = () => N.LANG === 'en';
  const sm = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  const isGate = (o) => !!(N.Arch && N.Arch.isGarageDoor ? N.Arch.isGarageDoor(o) : o && o.kind === 'door' && /garage/.test(o.type || ''));

  function L2P(it, lx, lz) { const a = ((it.rot || 0) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a); return [it.x + lx * ca - lz * sa, it.y + lx * sa + lz * ca]; }
  const frontYaw = (it) => { const a = ((it.rot || 0) * Math.PI) / 180; return Math.atan2(Math.cos(a), -Math.sin(a)); };

  /* ---------- Garažo vartai ---------- */
  /** Vartų centrai plane (cm) aukšte li: [{ o, c: [x, y] }]. */
  function gatesOf(v, li) {
    const out = [];
    let g = null;
    try { g = N.levelGeom(v.p, li); } catch (e) { g = null; }
    if (!g) return out;
    for (const at of g.openings) {
      if (!at.wall || !isGate(at.o)) continue;
      const w = at.wall, L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L];
      out.push({ o: at.o, c: [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along], u });
    }
    return out;
  }
  /** Vartų būsena: sujungtos plokštės (deformuojamos), aukštis, vidaus pusė. */
  function gateMake(v, gt) {
    const grp = v.ctx && v.ctx.pick && v.ctx.pick.get(gt.o.id);
    if (!grp) return null;
    const box = new T.Box3(), parts = [];
    let H = 0, W = M(gt.o.w), z0 = 0, z1 = 0, top = 0;
    const ms = grp.children.filter((m) => m.isMesh && m.geometry && m.geometry.attributes.position);
    for (const m of ms) { m.geometry.computeBoundingBox(); top = Math.max(top, m.geometry.boundingBox.max.y); }
    for (const m of ms) {
      box.copy(m.geometry.boundingBox);
      const wd = box.max.x - box.min.x;
      // užuolaida: beveik visas angos plotis ir žemiau antbriaunio (kreiptuvai ir antbriaunis – aukščiausi, lieka; nuleistose
      // garažo grindyse vartai aukštesni už o.h – N.Arch.garageDoorDrop)
      if (wd < W * 0.7 || box.max.y > top - 0.06) continue;
      parts.push(m);
      H = Math.max(H, box.max.y);
      z0 = parts.length === 1 ? box.min.z : Math.min(z0, box.min.z); z1 = parts.length === 1 ? box.max.z : Math.max(z1, box.max.z);
    }
    if (!parts.length || H < 0.5) return null;
    // vidaus pusė: kur garažas (kambarys su garage tipu) arba – kur nėra lauko
    grp.updateMatrixWorld(true);
    const nrm = [-gt.u[1], gt.u[0]], p = v.p;
    const sideRoom = (s) => p.rooms.find((r) => (r.level || 0) === (gt.o.level || 0) && !N.isOutdoor(r) && r.pts && N.G.inPoly([gt.c[0] + nrm[0] * s * 60, gt.c[1] + nrm[1] * s * 60], r.pts));
    const rIn = sideRoom(1) ? 1 : sideRoom(-1) ? -1 : 1, q = [gt.c[0] + nrm[0] * rIn * 80, gt.c[1] + nrm[1] * rIn * 80];
    const loc = grp.worldToLocal(new T.Vector3(M(q[0]), grp.position.y + 1, M(q[1])));
    const sIn = loc.z >= 0 ? 1 : -1;
    const meshes = parts.map((m) => ({ m, pos: m.geometry.attributes.position.array.slice(), nor: m.geometry.attributes.normal ? m.geometry.attributes.normal.array.slice() : null }));
    return { id: gt.o.id, grp, meshes, H: H + 0.001, zc: (z0 + z1) / 2, sIn, k: 0, want: 0, c: gt.c, level: gt.o.level || 0, room: sideRoom(rIn) || null };
  }
  /** Vartų užuolaida bėgiais: kelias s (m) – vertikaliai iki H, toliau horizontaliai į vidų. */
  function gateApply(g) {
    const s = sm(g.k) * (g.H + 0.08), H = g.H, zc = g.zc, sIn = g.sIn;
    for (const q of g.meshes) {
      const pa = q.m.geometry.attributes.position, na = q.m.geometry.attributes.normal, a = pa.array, o = q.pos, on = q.nor;
      for (let i = 0; i < a.length; i += 3) {
        const y = o[i + 1], z = o[i + 2], u = y + s, dz = z - zc;
        if (u <= H) { a[i + 1] = u; a[i + 2] = z; if (on) { na.array[i + 1] = on[i + 1]; na.array[i + 2] = on[i + 2]; } }
        else {
          const e = u - H;
          a[i + 1] = H - sIn * dz; a[i + 2] = zc + sIn * e;
          if (on) { na.array[i + 1] = -sIn * on[i + 2]; na.array[i + 2] = sIn * on[i + 1]; }
        }
      }
      pa.needsUpdate = true;
      if (na) na.needsUpdate = true;
      q.m.geometry.computeBoundingSphere();
      q.m.frustumCulled = g.k < 0.001;
    }
  }
  function gateGet(v, gt) {
    const L = v._ejGates || (v._ejGates = new Map());
    let g = L.get(gt.o.id);
    const grp = v.ctx && v.ctx.pick && v.ctx.pick.get(gt.o.id);
    if (!g || g.grp !== grp) { g = gateMake(v, gt); if (g) L.set(gt.o.id, g); else L.delete(gt.o.id); }
    return g;
  }
  function gateSet(v, gt, open) {
    const g = gateGet(v, gt);
    if (!g) return false;
    g.want = open ? 1 : 0;
    if (N.EjimasGarsai && N.EjimasGarsai.door) N.EjimasGarsai.door(open, 0.5, 0);
    v.dirty = true;
    return true;
  }
  function gatesTick(v, dt) {
    const L = v._ejGates;
    if (!L || !L.size) return false;
    let mv = false;
    for (const g of L.values()) {
      if (!g.grp.parent) { L.delete(g.id); continue; } // namas perkurtas – nauji vartai uždaryti
      if (Math.abs(g.want - g.k) < 1e-4) continue;
      g.k += Math.sign(g.want - g.k) * Math.min(Math.abs(g.want - g.k), dt / 3.2); // ~3 s
      gateApply(g);
      mv = true;
      if (Math.abs(g.want - g.k) < 1e-4) { v._shDirty = true; if (N.EjimasGarsai && N.EjimasGarsai.door) N.EjimasGarsai.door(false, 0.25, 0); }
    }
    return mv;
  }

  /* ---------- Kandidatai (e4-ejimas-saveikos.js E.cands) ---------- */
  (E.cands = E.cands || []).push(function (v, w, take) {
    const p = v.p;
    // automobilis: prie vairuotojo durelių (kairė pusė, žiūrint į priekį)
    for (const it of p.items) {
      if ((it.level || 0) !== w.level || it.cat !== 'car' || !N.ITEMS[it.cat]) continue;
      const dd = N.itemDims(it), door = L2P(it, dd.w / 2 + 38, -15), d = Math.hypot(door[0] - w.x, door[1] - w.y);
      if (d > 120) continue;
      const seat = L2P(it, dd.w * 0.2, -15);
      take({ kind: 'sit', car: { id: it.id }, d: d - 40, x: seat[0], y: seat[1], body: frontYaw(it), h: 0.42, text: EN() ? 'get into the car' : 'sėsti į automobilį', it });
    }
    // garažo vartai
    for (const gt of gatesOf(v, w.level)) {
      const d = Math.hypot(gt.c[0] - w.x, gt.c[1] - w.y);
      if (d > 190) continue;
      const g = v._ejGates && v._ejGates.get(gt.o.id), open = !!(g && g.want > 0.5);
      take({ kind: 'gate', d: d - 30, o: gt.o, text: open ? (EN() ? 'close the garage door' : 'uždaryti garažo vartus') : EN() ? 'open the garage door' : 'atidaryti garažo vartus',
        run() { return gateSet(this, gt, !open); } });
    }
  });
  /** Įsėdus į automobilį garaže – atsidaro artimiausi to garažo vartai. Iš e4-ejimas-saveikos.js (_ejDo → _ejAct.car). */
  E.carIn = function (v, it) {
    const li = it.level || 0, room = v.p.rooms.find((r) => (r.level || 0) === li && !N.isOutdoor(r) && r.pts && N.G.inPoly([it.x, it.y], r.pts));
    if (!room) return false;
    let best = null;
    for (const gt of gatesOf(v, li)) {
      const bb = N.G.bbox(room.pts);
      if (gt.c[0] < bb.x0 - 60 || gt.c[0] > bb.x1 + 60 || gt.c[1] < bb.y0 - 60 || gt.c[1] > bb.y1 + 60) continue;
      const d = Math.hypot(gt.c[0] - it.x, gt.c[1] - it.y);
      if (!best || d < best.d) best = { gt, d };
    }
    return best ? gateSet(v, best.gt, true) : false;
  };
  E.carOut = function () { if (N.EjimasGarsai && N.EjimasGarsai.door) N.EjimasGarsai.door(false, 0.45, 0); };
  E.gateState = (v) => Array.from((v && v._ejGates && v._ejGates.values()) || []).map((g) => ({ id: g.id, k: +g.k.toFixed(3), want: g.want, H: +g.H.toFixed(2), sIn: g.sIn, parts: g.meshes.length }));
  E._gatesOf = gatesOf;

  /* ---------- Kabliukai ---------- */
  const _ws = P._walkStep;
  if (_ws) P._walkStep = function (dt) {
    const r = _ws.call(this, dt);
    const a = this._ejAct;
    if (a && a.car && !a.carGate) { a.carGate = true; const it = this.p.items.find((q) => q.id === a.car.id); if (it) { try { E.carIn(this, it); } catch (e) { console.warn('ėjimo automobilis', e); } } }
    let mv = false;
    try { mv = gatesTick(this, dt); } catch (e) { if (!this._ejGateErr) { this._ejGateErr = true; console.warn('ėjimo vartai', e); } }
    if (mv) this.dirty = true;
    return r || mv;
  };
  const _sp = P.setProject;
  if (_sp) P.setProject = function () { this._ejGates = null; return _sp.apply(this, arguments); };
})();
