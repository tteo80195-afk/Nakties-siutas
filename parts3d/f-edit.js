
/* ================= 3D redagavimas: baldų vilkimas, katalogo įmetimas, dažymas, paryškinimas =================
 * Atskiras failas (savas IIFE), išplečia N.View3D.prototype: _bind, rebuild ir _pick apgaubiami,
 * todėl e-view.js lieka nepakeistas. Naudoja tą patį pritraukimą kaip 2D (N.snapItemAt) ir tą pačią
 * istoriją (N.App.commit → hist). Redaguojama tik apžvalgos režimu, kai projektas neužrakintas.
 */
(() => {
  'use strict';
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const G = N.G;
  const M = (cm) => cm / 100;
  const P = N.View3D.prototype;
  const HOV = new T.Color('#6aa8ff');
  const GROUP_LT = { wall: 'Sienos', floor: 'Grindys', ceil: 'Lubos', facade: 'Fasadas' };
  const roomName = (r) => (r && (r.name || (N.ROOM_TYPES[r.type] || {}).name)) || 'Patalpa';
  const baseWallMat = (r) => r.wall || (r.type === 'sauna' ? 'ceil-wood-light' : (N.ROOM_TYPES[r.type] || {}).wall || 'paint-white');

  const hostOf = (v) => (N.App && N.App.v3 === v ? N.App : null);
  const editable = (v) => {
    const a = hostOf(v);
    return !!(a && a.p && v.p && v.ctx && !a.locked && v.mode === 'orbit' && !v._busy && a.step !== 'build' && a.step !== 'cost');
  };
  const rayFrom = (v, e) => {
    const r = v.renderer.domElement.getBoundingClientRect();
    const q = v._ndc ? v._ndc(e.clientX, e.clientY, r) : new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); // kritikas 2 (16): su 2D langelio poslinkiu
    const rc = (v._erc = v._erc || new T.Raycaster());
    rc.setFromCamera(q, v.cam);
    return rc;
  };
  const planeHit = (v, e, y) => {
    const rc = rayFrom(v, e);
    const pt = rc.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -y), new T.Vector3());
    return pt ? [pt.x * 100, pt.z * 100] : null;
  };
  const overEl = (el, e) => {
    const r = el.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return false;
    const top = document.elementFromPoint(e.clientX, e.clientY);
    return !top || top === el || el.contains(top);
  };
  const levelAtY = (p, ycm) => {
    let best = 0;
    for (const l of [...p.levels].sort((a, b) => a.idx - b.idx)) if (ycm >= N.levelZ(p, l.idx) - 1) best = l.idx;
    return best;
  };
  const roomAtPt = (p, li, pt, indoor) => p.rooms.find((r) => r.level === li && r.pts.length >= 3 && (!indoor || !N.isOutdoor(r)) && G.inPoly(pt, r.pts)) || null;
  const disposeGroup = (g) => {
    g.traverse((o) => { if (o.userData.own) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); } });
    g.clear();
  };

  /* ---------- Paviršiaus po žymekliu nustatymas (bendra vilkimui, paryškinimui ir dažymui) ---------- */
  /** { kind:'item', id } | { kind:'wall', w, sg, li, room, ext } | { kind:'floor'|'ceil', room, li } | null */
  P._surfHit = function (e, wantItems) {
    const p = this.p;
    if (!p || !this.ctx) return null;
    const rc = rayFrom(this, e);
    const hits = rc.intersectObjects(this.root.children.filter((o) => o.visible), true);
    for (const h of hits) {
      let o = h.object, pk = null, vis = true, lvl = null, part = null, stage = null;
      while (o && o !== this.root) {
        if (!o.visible) { vis = false; break; }
        const u = o.userData;
        if (!pk && u.pick) pk = u.pick;
        if (lvl == null && typeof u.level === 'number') lvl = u.level;
        if (!part && u.part) part = u.part;
        if (!stage && u.stage) stage = u.stage;
        o = o.parent;
      }
      if (!vis) continue;
      const mat = h.object.material;
      if (mat && !Array.isArray(mat) && mat.transparent && mat.opacity < 0.35) continue;
      if (pk && pk.kind === 'item') {
        if (!wantItems) continue; // dažant baldai praleidžiami – galima nudažyti sieną už spintos
        const id = h.object.isInstancedMesh && h.object.userData.instIds && h.instanceId != null ? h.object.userData.instIds[h.instanceId] : pk.id;
        return { kind: 'item', id };
      }
      if (stage === 'ground' || !h.face) return null;
      const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
      if (n.dot(rc.ray.direction) > 0) n.negate(); // BackSide paviršiai (lubos): normalė į kamerą
      const li = lvl != null ? lvl : levelAtY(p, h.point.y * 100);
      const pt = [h.point.x * 100, h.point.z * 100];
      if ((part === 'floor' || part === 'ceil' || (part === 'finish' && stage === 'interior')) && Math.abs(n.y) > 0.7) {
        const room = roomAtPt(p, li, pt, true);
        if (!room) return null;
        return { kind: n.y > 0 ? 'floor' : 'ceil', room, li };
      }
      if ((part === 'wall' || part === 'facade' || (part === 'finish' && stage === 'interior')) && Math.abs(n.y) < 0.3) {
        const g = N.levelGeom(p, li);
        let best = null;
        for (const w of g.walls) {
          if (w.kind === 'fence') continue;
          const pr = G.proj(w.a, w.b, pt);
          if (pr.t < -0.02 || pr.t > 1.02) continue;
          if (!best || pr.d < best.d) best = { d: pr.d, w, pr };
        }
        if (!best || best.d > best.w.t / 2 + 25) return null;
        const w = best.w, Lw = G.dist(w.a, w.b);
        const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], wn = [-u[1], u[0]];
        const sg = n.x * wn[0] + n.z * wn[1] >= 0 ? 1 : -1;
        // kambarys ties spustelėjimo vieta (ilga siena gali ribotis su keliais kambariais)
        const sAt = N.clamp(best.pr.t, 0, 1) * Lw, off = w.t / 2 + 15;
        const at = [w.a[0] + u[0] * sAt, w.a[1] + u[1] * sAt];
        const room = roomAtPt(p, li, [at[0] + wn[0] * off * sg, at[1] + wn[1] * off * sg], false);
        let s0 = 0, s1 = Lw;
        const idx = room ? N.roomSideIdx(room, w.a, w.b) : -1;
        if (idx >= 0) {
          const ea = room.pts[idx], eb = room.pts[(idx + 1) % room.pts.length];
          const ta = (ea[0] - w.a[0]) * u[0] + (ea[1] - w.a[1]) * u[1], tb = (eb[0] - w.a[0]) * u[0] + (eb[1] - w.a[1]) * u[1];
          s0 = Math.max(0, Math.min(ta, tb)); s1 = Math.min(Lw, Math.max(ta, tb));
        }
        return { kind: 'wall', w, sg, li, room, ext: !room || N.isOutdoor(room), s0, s1 };
      }
      return null;
    }
    return null;
  };
  P._instOf = function (id) {
    const out = [];
    for (const m of this.root.children) {
      if (!m.isInstancedMesh || !m.userData.instIds) continue;
      m.userData.instIds.forEach((x, i) => { if (x === id) out.push([m, i]); });
    }
    return out;
  };

  /* ---------- 1. Pažymėto baldo vilkimas 3D ---------- */
  P._dragApply = function () {
    const d = this._drag;
    if (!d) return;
    const g = d.grp;
    if (g) {
      g.position.x = M(d.x); g.position.z = M(d.y);
      g.rotation.y = -(d.rot * Math.PI) / 180;
      g.updateMatrix();
      for (const [m, i] of d.inst) { m.setMatrixAt(i, g.matrix); m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; }
    }
    if (this._gz && this._gz.visible) { this._gz.position.x = M(d.x); this._gz.position.z = M(d.y); }
    this.dirty = true;
  };
  P._dragSnap = function (e) {
    const d = this._drag, a = hostOf(this);
    if (!d || !a) return;
    const t0 = performance.now();
    if (e) d.last = { clientX: e.clientX, clientY: e.clientY, altKey: e.altKey };
    const ev = d.last;
    const f = ev && planeHit(this, ev, d.yPlane);
    if (!f) return;
    const it = d.it;
    if (!axisMove(d, f, !!ev.altKey)) {
      const r = N.snapItemAt(a.p, d.li, Object.assign({}, it, { rot: d.rot }), [f[0] + d.off[0], f[1] + d.off[1]], !!ev.altKey);
      d.x = r.x; d.y = r.y;
      if (r.rot != null) d.rot = r.rot;
    }
    this._dragApply();
    this._editTip(`${ev.altKey ? 'Laisvai' : 'Pritraukiama'} · Δ ${Math.round(Math.hypot(d.x - d.x0, d.y - d.y0))} cm · ${Math.round(d.rot)}°  —  Alt – be pritraukimo, R – 90°, Shift+R – 15°, Esc – atšaukti`);
    (this._dragStats = this._dragStats || []).push(performance.now() - t0);
    if (this._dragStats.length > 600) this._dragStats.shift();
  };
  P._dragEnd = function (commit) {
    const d = this._drag;
    if (!d) return;
    this._drag = null;
    const a = hostOf(this);
    const el = this.renderer.domElement;
    el.style.cursor = '';
    this.selGroup.visible = true;
    this._editTip(null);
    const moved = d.active && (Math.abs(d.x - d.x0) > 0.05 || Math.abs(d.y - d.y0) > 0.05 || Math.abs(d.rot - d.rot0) > 0.01);
    if (commit && moved && a && a.p.items.includes(d.it)) {
      d.it.x = d.x; d.it.y = d.y; d.it.rot = ((d.rot % 360) + 360) % 360;
      a.commit(); // ta pati istorija kaip 2D – Ctrl+Z atšaukia
      this.rebuild();
      this._afterDrop(d.id);
      return;
    }
    if (d.active) { d.x = d.x0; d.y = d.y0; d.rot = d.rot0; this._drag = d; this._dragApply(); this._drag = null; this._updateSel(); }
  };
  P._editDown = function (e) {
    if (e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey || this._paint || !editable(this)) return;
    const a = hostOf(this);
    const s = a.sel;
    // E3 (kritikas 2): judinimo rankenėlė (rodyklės X / Z, žiedas – laisvai) – tik judinimo režime pažymėtam baldui ar medžiui
    const gz = s && s.kind === 'item' && this._gzHit ? this._gzHit(e) : null;
    // vilkti galima bet kurį baldą be išankstinio pažymėjimo: tempimas prasideda po 4 px, kitaip – tik pažymima;
    // kamera sukasi tik paspaudus tuščią vietą. Lietimu – tik jau pažymėtą (vienas pirštas kitaip suka vaizdą).
    const hit = gz ? { kind: 'item', id: s.id } : this._surfHit(e, true);
    if (!hit || hit.kind !== 'item') return;
    // E1.4 (KELIONE 6): vienu paspaudimu niekas nejuda – baldas ar medis tempiamas tik judinimo režime (dukart paspaudus);
    // kitaip paspaudimas tik pažymi, o tempimas suka kamerą (e-view.js).
    const MM = N.MoveMode, me = { kind: 'item', id: hit.id };
    if (MM) {
      if (!MM.is(me)) MM.press(me, e.clientX, e.clientY);
      if (!MM.is(me)) return;
      if (!(s && s.kind === 'item' && s.id === hit.id)) a.pick3d(me);
    }
    if (e.pointerType === 'touch' && !(s && s.kind === 'item' && s.id === hit.id) && !(MM && MM.is(me))) return;
    const it = a.p.items.find((x) => x.id === hit.id);
    const def = it && N.ITEMS[it.cat];
    if (!def) return;
    const li = it.level || 0;
    const y = M(N.levelZ(a.p, li));
    const f = planeHit(this, e, y);
    if (!f) return;
    e.stopImmediatePropagation(); // e-view.js pasukimas neprasideda
    e.preventDefault();
    const el = this.renderer.domElement;
    el.focus();
    try { el.setPointerCapture(e.pointerId); } catch (_) { /* rodyklės fiksavimas neprivalomas (pvz. jau atleista ar naršyklė nepalaiko) */ }
    this._drag = {
      id: it.id, it, li, yPlane: y, off: [it.x - f[0], it.y - f[1]], sx: e.clientX, sy: e.clientY, active: false,
      x0: it.x, y0: it.y, rot0: it.rot || 0, x: it.x, y: it.y, rot: it.rot || 0,
      grp: this.ctx.pick.get(it.id), inst: this._instOf(it.id), last: { clientX: e.clientX, clientY: e.clientY, altKey: e.altKey },
      axis: gz ? gz.axis : null,
    };
    if (gz) { this._drag.active = true; this.selGroup.visible = false; el.style.cursor = 'grabbing'; } // rankenėlė – tempimas iškart
  };
  const planeY = (d) => d.yPlane;
  P._dragMove = function (e) {
    const d = this._drag;
    if (!d) return false;
    if (!d.active) {
      if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4) return true;
      d.active = true;
      const a0 = hostOf(this);
      if (a0 && !(a0.sel && a0.sel.kind === 'item' && a0.sel.id === d.id)) a0.pick3d({ kind: 'item', id: d.id });
      this.selGroup.visible = false;
      this._hoverSet(null);
      this.renderer.domElement.style.cursor = 'grabbing';
    }
    const t0 = performance.now();
    d.last = { clientX: e.clientX, clientY: e.clientY, altKey: e.altKey };
    const f = planeHit(this, d.last, planeY(d));
    if (!f) return true;
    const a = hostOf(this);
    if (!axisMove(d, f, !!e.altKey)) {
      const r = N.snapItemAt(a.p, d.li, Object.assign({}, d.it, { rot: d.rot }), [f[0] + d.off[0], f[1] + d.off[1]], !!e.altKey);
      d.x = r.x; d.y = r.y;
      if (r.rot != null) d.rot = r.rot;
    }
    this._dragApply();
    this._editTip(`${e.altKey ? 'Laisvai' : 'Pritraukiama'} · pastumta ${Math.round(Math.hypot(d.x - d.x0, d.y - d.y0))} cm · ${Math.round(d.rot)}°  —  Alt – be pritraukimo, R – 90°, Shift+R – 15°, Esc – atšaukti`);
    (this._dragStats = this._dragStats || []).push(performance.now() - t0);
    if (this._dragStats.length > 600) this._dragStats.shift();
    return true;
  };
  P._dragRotate = function (deg) {
    const d = this._drag;
    if (!d || !d.active) return;
    d.rot = (((d.rot + deg) % 360) + 360) % 360;
    // pakartotinai pritraukiame su nauja kryptimi
    const ev = d.last;
    const f = ev && planeHit(this, ev, planeY(d));
    if (f) {
      const r = N.snapItemAt(hostOf(this).p, d.li, Object.assign({}, d.it, { rot: d.rot }), [f[0] + d.off[0], f[1] + d.off[1]], !!ev.altKey);
      d.x = r.x; d.y = r.y;
      if (r.rot != null) d.rot = r.rot;
    }
    this._dragApply();
  };
  P._editTip = function (txt) {
    let t = this._tipEl;
    if (!t) {
      t = this._tipEl = document.createElement('div');
      t.className = 'v3etip';
      this.el.parentNode.appendChild(t);
    }
    t.hidden = !txt;
    if (txt) t.textContent = txt;
  };

  /* ---------- 4. Paryškinimas po žymekliu ---------- */
  P._hoverSet = function (hit) {
    const key = !hit ? '' : hit.kind === 'item' ? 'i' + hit.id : hit.kind === 'wall' ? 'w' + (hit.w.id || hit.w.a + hit.w.b) + hit.sg + hit.li + (hit.room ? hit.room.id : '') : hit.kind + hit.room.id;
    const pm = this._paint && this._paint.mat;
    const k2 = key + '|' + (pm || '');
    if (k2 === this._hovKey) return;
    this._hovKey = k2;
    let g = this._hov;
    if (!g) { g = this._hov = new T.Group(); g.renderOrder = 5; this.scene.add(g); }
    disposeGroup(g);
    this.dirty = true;
    const el = this.renderer.domElement;
    const a = hostOf(this);
    el.style.cursor = this._paint ? (hit ? 'crosshair' : 'not-allowed') : hit && hit.kind === 'item' ? 'grab' : '';
    if (!hit || !this.p) return;
    const p = this.p;
    const colr = pm && N.MAT[pm] ? new T.Color(N.MAT[pm].color) : HOV;
    const op = pm ? 0.5 : 0.16;
    const basic = () => new T.MeshBasicMaterial({ color: colr, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    if (hit.kind === 'item') {
      if (this._paint) return;
      const obj = this.ctx && this.ctx.pick.get(hit.id);
      if (!obj) return;
      obj.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(obj);
      if (box.isEmpty()) return;
      box.expandByScalar(0.015);
      const h = new T.Box3Helper(box, HOV);
      h.userData.own = true;
      g.add(h);
      return;
    }
    if (hit.kind === 'wall') {
      const w = hit.w, Lw = G.dist(w.a, w.b);
      const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1] * hit.sg, u[0] * hit.sg];
      const L = N.getLevel(p, hit.li) || { height: 270, slab: 25 };
      const z0 = M(N.levelZ(p, hit.li)), z1 = z0 + M(hit.ext ? L.height + (L.slab || 0) : L.height);
      const k = w.t / 2 + 0.8;
      const s0 = hit.s0 != null ? hit.s0 : 0, s1 = hit.s1 != null ? hit.s1 : Lw;
      const P0 = [w.a[0] + u[0] * s0 + n[0] * k, w.a[1] + u[1] * s0 + n[1] * k], P1 = [w.a[0] + u[0] * s1 + n[0] * k, w.a[1] + u[1] * s1 + n[1] * k];
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute([M(P0[0]), z0, M(P0[1]), M(P1[0]), z0, M(P1[1]), M(P1[0]), z1, M(P1[1]), M(P0[0]), z1, M(P0[1])], 3));
      geo.setIndex([0, 1, 2, 0, 2, 3]);
      const m = new T.Mesh(geo, basic());
      m.userData.own = true;
      g.add(m);
      const lg = geo.clone(); lg.setIndex(null);
      const ln = new T.LineLoop(lg, new T.LineBasicMaterial({ color: colr }));
      ln.userData.own = true;
      g.add(ln);
      return;
    }
    // grindys / lubos (tik dažant)
    if (!this._paint) return;
    const r = hit.room;
    const L = N.getLevel(p, hit.li) || { height: 270 };
    const y = M(N.levelZ(p, hit.li)) + (hit.kind === 'ceil' ? M(L.height) - 0.02 : 0.03);
    const sh = new T.Shape(r.pts.map((q) => new T.Vector2(M(q[0]), -M(q[1]))));
    const geo = new T.ShapeGeometry(sh);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, y, 0);
    const m = new T.Mesh(geo, basic());
    m.userData.own = true;
    g.add(m);
  };
  P._hoverMove = function (e) {
    this._hovEv = e;
    if (this._hovRaf) return;
    this._hovRaf = requestAnimationFrame(() => {
      this._hovRaf = 0;
      const ev = this._hovEv;
      if (!ev || this._drag || !editable(this)) { this._hoverSet(null); return; }
      let hit = this._surfHit(ev, !this._paint);
      if (hit && hit.kind === 'wall' && !this._paint && hit.ext) hit = null; // išorė be dažymo neryškinama
      this._hoverSet(hit);
    });
  };

  /* ---------- 3. Dažymo režimas ---------- */
  P._paintSet = function (on) {
    const a = hostOf(this);
    if (on && !editable(this)) { if (a) a.toast(a.locked ? 'Projektas užrakintas – dažyti negalima.' : 'Dažyti galima tik apžiūros režimu plano ar išorės žingsnyje.'); on = false; }
    const btn = document.getElementById('v3paint');
    const pal = this._palEl;
    if (!on) {
      this._paint = null;
      if (btn) btn.classList.remove('on');
      if (pal) pal.hidden = true;
      this._hoverSet(null);
      return;
    }
    this._paint = this._paint || { group: 'wall', mat: null };
    if (btn) btn.classList.add('on');
    this._palRender();
  };
  P._palRender = function () {
    let pal = this._palEl;
    if (!pal) {
      pal = this._palEl = document.createElement('div');
      pal.className = 'v3pal card';
      pal.id = 'v3pal';
      this.el.parentNode.appendChild(pal);
      pal.addEventListener('click', (e) => {
        const t = e.target.closest('[data-pg],[data-pm],[data-pclose]');
        if (!t) return;
        if (t.dataset.pclose != null) return this._paintSet(false);
        if (t.dataset.pg) { this._paint.group = t.dataset.pg; this._paint.mat = null; }
        if (t.dataset.pm) this._paint.mat = t.dataset.pm;
        this._palRender();
      });
      pal.addEventListener('pointerdown', (e) => e.stopPropagation());
    }
    const ps = this._paint;
    const mats = N.matsOf(ps.group);
    if (!ps.mat || !N.MAT[ps.mat]) ps.mat = (mats[0] || {}).id || null;
    const cur = N.MAT[ps.mat];
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const hint = ps.group === 'wall' ? 'Spustelėkite sienos pusę – pasikeis tik ji. Su Shift – visos kambario sienos.'
      : ps.group === 'facade' ? 'Spustelėkite išorinę sieną – pasikeis tik ji. Su Shift – viso aukšto fasadas.'
      : ps.group === 'floor' ? 'Spustelėkite kambario grindis.' : 'Spustelėkite kambario lubas (žiūrint iš apačios ar per pjūvį).';
    pal.innerHTML = `<div class="v3pal-h"><b>Dažymas</b><button class="v3pal-x" data-pclose title="Baigti dažyti (Esc)">×</button></div>
      <div class="v3pal-tabs">${Object.entries(GROUP_LT).map(([k, t]) => `<button data-pg="${k}" class="${k === ps.group ? 'on' : ''}">${t}</button>`).join('')}</div>
      <div class="v3pal-grid">${mats.map((m) => `<button data-pm="${m.id}" class="v3sw${m.id === ps.mat ? ' on' : ''}" title="${esc(m.name)}" style="background:${m.color}"></button>`).join('')}</div>
      <div class="v3pal-cur">${cur ? `<i style="background:${cur.color}"></i>${esc(cur.name)}` : ''}</div>
      <p class="v3pal-hint">${hint}</p>`;
    pal.hidden = false;
    this._hovKey = null;
  };
  P._paintAt = function (e) {
    const a = hostOf(this), ps = this._paint;
    if (!a || !ps || !ps.mat) return;
    if (a.locked) return a.lockedToast ? a.lockedToast() : null;
    const m = N.MAT[ps.mat];
    const hit = this._surfHit(e, false);
    if (!hit) { a.toast('Spustelėkite sieną, grindis arba lubas.'); return; }
    const p = a.p;
    const want = hit.kind === 'wall' ? (hit.ext ? 'facade' : 'wall') : hit.kind;
    if (want !== ps.group) {
      const need = { wall: 'Sienos', facade: 'Fasadas', floor: 'Grindys', ceil: 'Lubos' }[want];
      a.toast(`Šiam paviršiui pasirinkite medžiagą skirtuke „${need}“.`);
      return;
    }
    let msg;
    if (want === 'wall') {
      const r = hit.room;
      if (e.shiftKey) {
        r.wall = ps.mat; delete r.sideMat;
        msg = `„${m.name}“ – visos sienos: ${roomName(r)}`;
      } else {
        const idx = N.roomSideIdx(r, hit.w.a, hit.w.b);
        if (idx < 0) { r.wall = ps.mat; msg = `„${m.name}“ – visos sienos: ${roomName(r)}`; }
        else {
          const sm = Object.assign({}, r.sideMat || {});
          if (ps.mat === baseWallMat(r)) delete sm[idx]; else sm[idx] = ps.mat;
          if (Object.keys(sm).length) r.sideMat = sm; else delete r.sideMat;
          msg = `„${m.name}“ – viena siena: ${roomName(r)}`;
        }
      }
    } else if (want === 'facade') {
      p.exterior = p.exterior || {};
      const upper = hit.li >= 1 && p.exterior.upper;
      if (e.shiftKey || !N.setWallFacade) {
        if (upper) p.exterior.upper = ps.mat; else p.exterior.facade = ps.mat;
        // viso aukšto fasadas: atskirai nudažytos to aukšto sienos grąžinamos į bendrą
        if (p.exterior.wallFac) { p.exterior.wallFac = p.exterior.wallFac.filter((x) => !!(x.li >= 1 && p.exterior.upper) !== !!upper); if (!p.exterior.wallFac.length) delete p.exterior.wallFac; }
        msg = `„${m.name}“ – viso aukšto fasadas`;
      } else {
        const lvlMat = upper ? p.exterior.upper : p.exterior.facade;
        N.setWallFacade(p, hit.li, hit.w.a, hit.w.b, ps.mat === lvlMat ? null : ps.mat);
        msg = `„${m.name}“ – viena išorinė siena`;
      }
    } else {
      hit.room[want === 'floor' ? 'floor' : 'ceil'] = ps.mat;
      msg = `„${m.name}“ – ${want === 'floor' ? 'grindys' : 'lubos'}: ${roomName(hit.room)}`;
    }
    a.commit();
    this.rebuild();
    this._hovKey = null;
    a.toast(msg);
  };

  /* ---------- 2. Katalogo daikto įmetimas į 3D ---------- */
  P._dropMove = function (cd, e) {
    const a = hostOf(this);
    if (!a || !editable(this)) return this._dropClear();
    const el = this.renderer.domElement;
    if (!overEl(el, e)) { this._dropClear(); return; }
    const def = N.ITEMS[cd.cat];
    if (!def) return;
    const li = def.outdoor ? 0 : a.level;
    const y = M(N.levelZ(a.p, li));
    const f = planeHit(this, e, y);
    if (!f) { this._dropClear(); return; }
    const it = { id: '__drop', cat: cd.cat, rot: cd.rot || 0, level: li };
    const r = N.snapItemAt(a.p, li, it, f, e.altKey);
    cd.x = r.x; cd.y = r.y; cd.snapRot = r.rot; cd.li = li; cd.ok = true;
    let g = this._dropG;
    if (!g || g.userData.cat !== cd.cat) {
      this._dropClear();
      g = N.item3D ? N.item3D(it) : null;
      if (!g) {
        const dm = N.itemDims(it);
        g = new T.Group();
        const b = new T.Mesh(new T.BoxGeometry(M(dm.w), M(dm.h), M(dm.d)), new T.MeshStandardMaterial({ color: '#9fb7d8', transparent: true, opacity: 0.6 }));
        b.position.y = M(dm.h) / 2; b.userData.own = true;
        g.add(b); g.userData.liftCm = 0;
      }
      g.userData.cat = cd.cat;
      const dm = N.itemDims(it);
      const box = new T.Box3(new T.Vector3(-M(dm.w) / 2 - 0.01, 0, -M(dm.d) / 2 - 0.01), new T.Vector3(M(dm.w) / 2 + 0.01, M(dm.h) + 0.01, M(dm.d) / 2 + 0.01));
      const bh = new T.Box3Helper(box, new T.Color('#ff5a1f'));
      bh.userData.own = true;
      g.add(bh);
      this._dropG = g;
      this.scene.add(g);
    }
    const L = N.getLevel(a.p, li) || { height: 270 };
    const lift = g.userData.liftCm == null ? L.height - N.itemDims(it).h : g.userData.liftCm;
    g.position.set(M(cd.x), y + M(lift), M(cd.y));
    g.rotation.y = -(((cd.snapRot != null ? cd.snapRot : cd.rot) || 0) * Math.PI) / 180;
    this.dirty = true;
  };
  P._dropClear = function () {
    const g = this._dropG;
    if (!g) return;
    this._dropG = null;
    this.scene.remove(g);
    g.traverse((o) => { if (o.userData.own) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); } });
    this.dirty = true;
  };
  P._dropEnd = function (cd, e) {
    const a = hostOf(this);
    const ok = cd.ok && this._dropG && overEl(this.renderer.domElement, e);
    this._dropClear();
    if (!ok || !a) return false;
    a.addItem({ cat: cd.cat, x: cd.x, y: cd.y, rot: cd.snapRot != null ? cd.snapRot : cd.rot || 0 }, true);
    this.rebuild();
    if (a.sel && a.sel.kind === 'item') this._afterDrop(a.sel.id);
    return true;
  };

  /* ---------- Baldų patikros (N.FurnCheck) paryškinimas po numetimo ---------- */
  P._issueDraw = function () {
    let g = this._iss;
    if (!g) { g = this._iss = new T.Group(); this.scene.add(g); }
    disposeGroup(g);
    const a = hostOf(this);
    if (!this._issOn || !a || !N.FurnCheck || !this.ctx || !this.p) return [];
    let iss = [];
    try { iss = N.FurnCheck.run(this.p, a.level); } catch (e) { return []; }
    const red = new T.Color('#e5372b');
    const seen = new Set();
    for (const x of iss) {
      if (!x.id || seen.has(x.id)) continue;
      seen.add(x.id);
      const obj = this.ctx.pick.get(x.id);
      if (!obj) continue;
      obj.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(obj);
      if (box.isEmpty()) continue;
      box.expandByScalar(0.02);
      const h = new T.Box3Helper(box, red);
      h.userData.own = true;
      g.add(h);
      const sz = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3());
      const m = new T.Mesh(new T.BoxGeometry(sz.x, sz.y, sz.z), new T.MeshBasicMaterial({ color: red, transparent: true, opacity: 0.16, depthWrite: false }));
      m.position.copy(c);
      m.userData.own = true;
      g.add(m);
    }
    this.dirty = true;
    return iss;
  };
  /** Po numetimo: įjungiamas patikros sluoksnis ir pranešama apie numesto baldo pastabas. */
  P._afterDrop = function (id) {
    this._issOn = true;
    const iss = this._issueDraw().filter((x) => x.id === id);
    const a = hostOf(this);
    if (iss.length && a) a.toast(iss[0].msg + (iss.length > 1 ? ` (dar ${iss.length - 1})` : ''));
  };

  /* ---------- E3 (kritikas 2): judinimo rankenėlė 3D (judinimo režime pažymėtam baldui ar medžiui) ----------
     Raudona rodyklė – tik X kryptimi, mėlyna – tik Z (plano Y), žiedas – laisvai (su pritraukimu kaip 2D). Matoma per daiktus.
     Rodoma, kai N.MoveMode.is(pažymėtas daiktas) ir redaguoti galima (apžvalga, neužrakinta). */
  /** Ašinis tempimas: true – padėtis nustatyta (be pritraukimo; 1 cm, be Alt – 5 cm žingsnis). */
  function axisMove(d, f, alt) {
    if (!d.axis || d.axis === 'xz') return false;
    const st = alt ? 1 : 5, raw = [f[0] + d.off[0], f[1] + d.off[1]];
    if (d.axis === 'x') { d.x = d.x0 + Math.round((raw[0] - d.x0) / st) * st; d.y = d.y0; }
    else { d.y = d.y0 + Math.round((raw[1] - d.y0) / st) * st; d.x = d.x0; }
    return true;
  }
  const gzMat = (c, o) => new T.MeshBasicMaterial({ color: c, depthTest: false, depthWrite: false, transparent: true, opacity: o == null ? 0.95 : o });
  P._gzBuild = function () {
    const g = new T.Group();
    g.name = 'e3-gizmo';
    const add = (geo, mat, axis, fn) => { const m = new T.Mesh(geo, mat); m.renderOrder = 999; m.userData.gzAxis = axis; if (fn) fn(m); g.add(m); return m; };
    [['x', '#e5484d'], ['z', '#2f6fed']].forEach(([ax, c]) => {
      const rot = (m) => { if (ax === 'x') m.rotation.z = -Math.PI / 2; else m.rotation.x = Math.PI / 2; };
      const sh = add(new T.CylinderGeometry(0.022, 0.022, 1.6, 8), gzMat(c), ax, rot);
      sh.userData.part = 'shaft';
      [-1, 1].forEach((k) => add(new T.ConeGeometry(0.07, 0.18, 14), gzMat(c), ax, (m) => {
        rot(m); if (k < 0) m.rotation[ax === 'x' ? 'z' : 'x'] += Math.PI;
        m.position[ax] = k * 0.86; m.userData.part = 'tip';
      }));
      add(new T.CylinderGeometry(0.1, 0.1, 1.9, 6), gzMat(c, 0), ax, rot).userData.part = 'hit'; // platesnė paspaudimo zona
    });
    add(new T.RingGeometry(0.13, 0.21, 28), gzMat('#f5a524'), 'xz', (m) => { m.rotation.x = -Math.PI / 2; m.material.side = T.DoubleSide; m.userData.part = 'ring'; });
    g.visible = false;
    this.scene.add(g);
    return (this._gz = g);
  };
  /** Rankenėlės matomumas ir vieta pagal pažymėjimą ir judinimo režimą. */
  P._gzUpdate = function () {
    if (!this.scene) return;
    const a = hostOf(this), MMx = N.MoveMode, s = a && a.sel;
    const it = s && s.kind === 'item' && MMx && MMx.is(s) && editable(this) ? a.p.items.find((q) => q.id === s.id) : null;
    const g = this._gz || (it ? this._gzBuild() : null);
    if (!g) return;
    const was = g.visible;
    g.visible = !!it;
    if (it) {
      const dm = N.itemDims ? N.itemDims(it) : { w: 100, d: 100 }, sc = N.clamp ? N.clamp(Math.max(dm.w, dm.d) / 100 * 0.7 + 0.4, 0.6, 3) : 1;
      g.position.set(M(it.x), M(N.levelZ(a.p, it.level || 0)) + 0.06, M(it.y));
      g.scale.setScalar(sc);
    }
    if (was !== g.visible || it) this.dirty = true;
  };
  /** Paspausta rankenėlė: { axis: 'x' | 'z' | 'xz' } arba null. */
  P._gzHit = function (e) {
    const g = this._gz;
    if (!g || !g.visible) return null;
    g.updateMatrixWorld(true);
    const hits = rayFrom(this, e).intersectObjects(g.children, false);
    const h = hits.find((x) => x.object.userData.gzAxis);
    return h ? { axis: h.object.userData.gzAxis } : null;
  };
  const _updSel = P._updateSel;
  if (_updSel) P._updateSel = function () { const r = _updSel.apply(this, arguments); try { this._gzUpdate(); } catch (err) { console.error('3D rankenėlė', err); } return r; };
  const _setMode = P.setMode;
  if (_setMode) P.setMode = function () { const r = _setMode.apply(this, arguments); if (this._gz) this._gzUpdate(); return r; };
  if (N.MoveMode && typeof N.MoveMode.changed === 'function') {
    const _mmc = N.MoveMode.changed;
    N.MoveMode.changed = function () { const r = _mmc.apply(this, arguments); const v = N.App && N.App.v3; if (v && v._gzUpdate) v._gzUpdate(); return r; };
  }

  /* ---------- Apgaubiami e-view.js metodai ---------- */
  const _bind = P._bind;
  P._bind = function () {
    _bind.apply(this, arguments);
    const el = this.renderer.domElement;
    this._eh = {
      down: (e) => this._editDown(e),
      move: (e) => {
        if (this._drag) { this._dragMove(e); return; }
        if (e.buttons === 0) this._hoverMove(e); else if (this._hovKey) this._hoverSet(null);
      },
      up: (e) => {
        const d = this._drag;
        if (!d) return;
        try { el.releasePointerCapture(e.pointerId); } catch (_) { /* rodyklės fiksavimas neprivalomas (pvz. jau atleista ar naršyklė nepalaiko) */ }
        if (!d.active) { this._drag = null; const a = hostOf(this); if (a) a.pick3d({ kind: 'item', id: d.id }); return; }
        this._dragEnd(e.type !== 'pointercancel');
      },
      leave: () => { if (!this._drag) this._hoverSet(null); },
    };
    el.addEventListener('pointerdown', this._eh.down, true); // gaudymo fazė – anksčiau už pasukimą
    el.addEventListener('pointermove', this._eh.move);
    el.addEventListener('pointerup', this._eh.up);
    el.addEventListener('pointercancel', this._eh.up);
    el.addEventListener('pointerleave', this._eh.leave);
  };
  const _rebuild = P.rebuild;
  P.rebuild = function () {
    _rebuild.apply(this, arguments);
    this._hovKey = null;
    if (this._issOn) this._issueDraw();
    if (this._hov) { disposeGroup(this._hov); }
    const d = this._drag;
    if (d && this.ctx) { // perstatyta vilkimo metu – iš naujo susiejame su nauja grupe
      d.grp = this.ctx.pick.get(d.id); d.inst = this._instOf(d.id);
      if (d.active) { this._dragApply(); this.selGroup.visible = false; }
    }
  };
  const _pick = P._pick;
  P._pick = function (e) {
    if (this._paint && editable(this)) return this._paintAt(e);
    return _pick.apply(this, arguments);
  };

  /* ---------- Klaviatūra (gaudymo fazė, kad nesuveiktų bendras R) ---------- */
  window.addEventListener('keydown', (e) => {
    const a = N.App, v = a && a.v3;
    if (!v) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const k = (e.key || '').toLowerCase();
    if (v._drag && v._drag.active) {
      if (k === 'r') { v._dragRotate(e.shiftKey ? 15 : 90); }
      else if (k === 'escape') v._dragEnd(false);
      else if (k === 'alt') { /* Alt – laisvai */ }
      else return;
      e.preventDefault(); e.stopImmediatePropagation();
      return;
    }
    if (CD && CD.active && k === 'r') { CD.rot = ((CD.rot || 0) + (e.shiftKey ? 15 : 90)) % 360; if (CD.lastEv) v._dropMove(CD, CD.lastEv); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (k === 'escape' && v._paint && !(document.getElementById('dlg') || {}).open) { v._paintSet(false); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (k === 'r' && e.shiftKey && !e.ctrlKey && !e.metaKey && a.sel && a.sel.kind === 'item' && document.activeElement === v.renderer.domElement && editable(v)) {
      a.rotateSel(15); e.preventDefault(); e.stopImmediatePropagation();
    }
  }, true);
  window.addEventListener('keyup', (e) => {
    const v = N.App && N.App.v3;
    if (v && v._drag && v._drag.active && e.key === 'Alt') { e.preventDefault(); v._dragSnap({ clientX: v._drag.last.clientX, clientY: v._drag.last.clientY, altKey: false }); }
  }, true);

  /* ---------- Katalogo vilkimas (dokumento lygiu) ---------- */
  let CD = null, FLOAT = null;
  document.addEventListener('dragstart', (e) => { if (e.target.closest && e.target.closest('.ci[data-cat]')) e.preventDefault(); }, true);
  // Lietimu: palaikius pirštą 0,35 s ant kortelės ji „pakeliama“ (iki tol pirštas slenka sąrašą), tada tempiama į 3D ar planą.
  const LONG_MS = 350;
  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const b = e.target.closest && e.target.closest('.ci[data-cat]');
    if (!b || !N.App || !N.ITEMS[b.dataset.cat]) return;
    CD = { cat: b.dataset.cat, sx: e.clientX, sy: e.clientY, active: false, rot: 0, btn: b, touch: e.pointerType === 'touch', ready: e.pointerType !== 'touch' };
    if (CD.touch) {
      const c = CD;
      c.timer = setTimeout(() => {
        if (CD !== c) return;
        c.ready = true;
        b.classList.add('v3-lifted');
        if (navigator.vibrate) try { navigator.vibrate(15); } catch (_) { /* vibracija neprivaloma (nepalaikoma ar uždrausta) */ }
        activateCD({ clientX: c.sx, clientY: c.sy });
      }, LONG_MS);
    }
  }, true);
  // pakėlus kortelę sąrašas nebeslenka (touchmove dar atšaukiamas, nes slinkimas neprasidėjo)
  document.addEventListener('touchmove', (e) => { if (CD && CD.touch && CD.ready && e.cancelable) e.preventDefault(); }, { capture: true, passive: false });
  document.addEventListener('contextmenu', (e) => { if (CD && CD.touch) e.preventDefault(); }, true);
  function activateCD(e) {
    if (CD.active) return;
    CD.active = true;
    FLOAT = document.createElement('div');
    FLOAT.className = 'v3drag-float';
    const pic = CD.btn.querySelector('img[src]') || CD.btn.querySelector('svg');
    if (pic) FLOAT.appendChild(pic.cloneNode(true));
    const nm = document.createElement('span');
    nm.textContent = (N.ITEMS[CD.cat] || {}).name || '';
    FLOAT.appendChild(nm);
    document.body.appendChild(FLOAT);
    document.body.classList.add('v3-dragging');
    FLOAT.style.transform = `translate(${e.clientX + 12}px, ${e.clientY + 12}px)`;
  }
  document.addEventListener('pointermove', (e) => {
    if (!CD) return;
    if (CD.touch && !CD.ready) {
      // pirštas pajudėjo anksčiau nei pakėlimas – tai sąrašo slinkimas
      if (Math.hypot(e.clientX - CD.sx, e.clientY - CD.sy) > 8) { clearTimeout(CD.timer); CD = null; }
      return;
    }
    if (!CD.active) {
      if (Math.hypot(e.clientX - CD.sx, e.clientY - CD.sy) < 7) return;
      activateCD(e);
    }
    CD.lastEv = { clientX: e.clientX, clientY: e.clientY, altKey: e.altKey };
    FLOAT.style.transform = `translate(${e.clientX + 12}px, ${e.clientY + 12}px)`;
    const v = N.App && N.App.v3;
    if (v) { v._dropMove(CD, e); FLOAT.classList.toggle('in3d', !!v._dropG); }
  }, true);
  const endCD = (e, cancel) => {
    if (!CD) return;
    const c = CD; CD = null;
    clearTimeout(c.timer);
    if (c.btn) c.btn.classList.remove('v3-lifted');
    if (!c.active) return;
    if (FLOAT) { FLOAT.remove(); FLOAT = null; }
    document.body.classList.remove('v3-dragging');
    const a = N.App, v = a && a.v3;
    // vilkimo pabaigoje nereikalingas paspaudimas (katalogo mygtukas) nuslopinamas
    const kill = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
    window.addEventListener('click', kill, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', kill, true), 50);
    if (cancel || !a) { if (v) v._dropClear(); return; }
    if (v && v._dropEnd(c, e)) return;
    // numesta 2D plane – dedama ten pat (tas pats pritraukimas)
    const svg = a.plan && a.plan.svg;
    if (svg && overEl(svg, e) && !a.locked) {
      const w = a.plan.toWorld(e);
      const def = N.ITEMS[c.cat];
      const li = def.outdoor ? 0 : a.level;
      const r = N.snapItemAt(a.p, li, { id: '__drop', cat: c.cat, rot: c.rot || 0, level: li }, w, e.altKey);
      a.addItem({ cat: c.cat, x: r.x, y: r.y, rot: r.rot != null ? r.rot : c.rot || 0 }, true);
    }
  };
  document.addEventListener('pointerup', (e) => endCD(e, false), true);
  document.addEventListener('pointercancel', (e) => endCD(e, true), true);

  /* ---------- Mygtukas „Dažyti“ 3D juostoje ---------- */
  const addBtn = () => {
    const bar = document.querySelector('#v3 .v3bar');
    if (!bar || document.getElementById('v3paint')) return;
    const b = document.createElement('button');
    b.id = 'v3paint'; b.className = 'vb';
    b.title = 'Dažyti sienas, grindis ir lubas tiesiai 3D vaizde';
    b.innerHTML = '<svg class="ic" viewBox="0 0 24 24"><rect x="4" y="3" width="14" height="6" rx="1.5"/><path d="M18 6h2v5h-8v3"/><rect x="10.5" y="14" width="3" height="7" rx="1"/></svg><span>Dažyti</span>';
    b.addEventListener('click', () => { const v = N.App && N.App.v3; if (v) v._paintSet(!v._paint); });
    const fit = document.getElementById('v3fit');
    bar.insertBefore(b, fit || null);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addBtn); else addBtn();
})();
