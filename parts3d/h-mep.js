/* ================= Inžinerija 3D: vamzdynai, ortakiai, šildymas, kabeliai ir kolizijos =================
 * Atskiras failas (savas IIFE), išplečia N.View3D.prototype: rebuild ir _updateVisibility apgaubiami.
 * Geometrija – iš N.Eng.mep3d (engineering.js; tos pačios plano linijos ir tikri skersmenys), kolizijos – N.Eng.clashes.
 * Greitis: kiekvienai sistemai ir aukštui – vienas InstancedMesh (cilindrai) ir vienas sujungimams (sferos),
 * todėl piešimo kvietimų skaičius nepriklauso nuo vamzdžių kiekio. „Rentgenas“ – pastatas permatomas.
 */
(() => {
  'use strict';
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype;
  const M = (cm) => cm / 100;
  const V3 = (q) => new T.Vector3(M(q[0]), M(q[2]), M(q[1]));
  const UP = new T.Vector3(0, 1, 0);
  const JOINT = new Set(['sup', 'ext', 'fresh', 'exh', 'sewer', 'stack', 'nat', 'cold', 'hot', 'heat']);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pl = (n, a, b, c) => (N.Eng && N.Eng.pl ? N.Eng.pl(n, a, b, c) : c);

  let GEO = null;
  const geos = () => GEO || (GEO = { cyl: new T.CylinderGeometry(1, 1, 1, 10, 1, false), sph: new T.SphereGeometry(1, 10, 6), box: new T.BoxGeometry(1, 1, 1) });
  const MATS = new Map();
  const matOf = (col, o = {}) => {
    const k = col + JSON.stringify(o);
    if (!MATS.has(k)) { const m = new T.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.55, metalness: 0.08 }, o)); m.userData.cached = true; MATS.set(k, m); }
    return MATS.get(k);
  };
  const state = (v) => v.mep || (v.mep = { on: false, xray: true, L: { water: true, sewer: true, vent: true, heat: true, cable: true }, grp: null, hl: null, xr: new Map(), stats: null, clashes: [] });

  /** Sluoksnio grupės išvalymas (geometrijos bendros, medžiagos talpykloje – neišmetamos). */
  const clearGroup = (g) => { if (!g) return; g.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.userData.own) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); } }); g.clear(); };

  P._mepBuild = function () {
    const S = state(this);
    if (!S.grp) { S.grp = new T.Group(); S.grp.name = 'mep'; this.scene.add(S.grp); }
    clearGroup(S.grp);
    S.stats = null; S.clashes = []; S.act = null;
    if (!S.on || !this.p || !N.Eng) { this.dirty = true; return; }
    const t0 = performance.now();
    const d = N.Eng.view(this.p);
    const geo = d && N.Eng.mep3d(this.p, d);
    if (!geo) { this.dirty = true; return; }
    let R = { list: [] };
    try { R = N.Eng.clashes(this.p, d, geo); } catch (e) { console.error('kolizijos', e); }
    S.clashes = R.list;
    const SUB = N.Eng.MEP_SUB, CC = N.Eng.CABLE_COL;
    const G0 = geos();
    // kibirai: sistema (| kabelių grupė); egzemplioriai surikiuoti pagal aukštą – „Be stogo“ režime
    // aukštesni aukštai nupjaunami per InstancedMesh.count, todėl piešimo kvietimų skaičius nepriklauso nuo aukštų
    const bk = new Map();
    const put = (k, o) => { if (!bk.has(k)) bk.set(k, []); bk.get(k).push(o); };
    geo.segs.forEach((s) => put(s.s + '|' + (s.g || ''), s));
    const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), pos = new T.Vector3(), dir = new T.Vector3();
    let inst = 0, meshes = 0;
    const byLv = (arr) => arr.sort((a, b) => a.li - b.li);
    const levelsOf = (arr) => arr.map((o) => o.li);
    const mk = (geoU, mat, arr, set, info, sub) => {
      byLv(arr);
      const im = new T.InstancedMesh(geoU, mat, arr.length);
      arr.forEach((o, i) => im.setMatrixAt(i, set(o)));
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      im.userData = { mep: info.L, sub, lv: levelsOf(arr) };
      im.castShadow = false; im.receiveShadow = false;
      S.grp.add(im); meshes++; inst += arr.length;
      return im;
    };
    for (const [k, arr] of bk) {
      const [sub, g] = k.split('|');
      const info = SUB[sub] || { L: 'water', col: '#888' };
      const col = sub === 'cable' ? CC[g] || info.col : info.col;
      const mat = matOf(col, sub === 'diff' ? { roughness: 0.4 } : sub === 'dhw' ? { metalness: 0.3, roughness: 0.35 } : {});
      mk(G0.cyl, mat, arr, (s) => {
        const a = V3(s.a), b = V3(s.b);
        dir.subVectors(b, a);
        const L = dir.length();
        q.setFromUnitVectors(UP, dir.normalize());
        pos.addVectors(a, b).multiplyScalar(0.5);
        sc.set(M(s.r), L, M(s.r));
        return m4.compose(pos, q, sc);
      }, info, sub);
      if (JOINT.has(sub)) {
        // sujungimai (alkūnės): sfera kiekviename taške, kuriame susieina ≥ 2 atkarpos
        const seen = new Map();
        arr.forEach((s) => [s.a, s.b].forEach((v) => { const kk = v.map((x) => Math.round(x)).join(','); const r = seen.get(kk); if (!r) seen.set(kk, { v, r: s.r, n: 1, li: s.li }); else { r.n++; r.r = Math.max(r.r, s.r); r.li = Math.min(r.li, s.li); } }));
        const pts = [...seen.values()].filter((x) => x.n > 1);
        if (pts.length) mk(G0.sph, mat, pts, (x) => { sc.setScalar(M(x.r)); return m4.compose(V3(x.v), q.identity(), sc); }, info, sub);
      }
    }
    const bb = new Map();
    geo.boxes.forEach((b) => { if (!bb.has(b.s)) bb.set(b.s, []); bb.get(b.s).push(b); });
    const eu = new T.Euler();
    for (const [sub, arr] of bb) {
      const info = SUB[sub] || { L: 'water', col: '#888' };
      mk(G0.box, matOf(info.col, sub === 'rad' ? { roughness: 0.35 } : {}), arr, (b) => {
        q.setFromEuler(eu.set(0, (-(b.ang || 0) * Math.PI) / 180, 0));
        sc.set(M(b.w), M(b.h), M(b.d));
        return m4.compose(V3(b.c), q, sc);
      }, info, sub);
    }
    S.stats = { meshes, inst, segs: geo.segs.length, boxes: geo.boxes.length, ms: performance.now() - t0, geoMs: geo.ms, clashMs: R.ms || 0 };
    this._mepVis();
    this._mepXray();
    this._mepUI();
    this.dirty = true;
  };

  /** Matomumas: sluoksniai ir „Be stogo“ (aukštesni aukštai paslepiami). */
  P._mepVis = function () {
    const S = state(this);
    if (!S.grp) return;
    const cut = this.cutaway && this.mode !== 'walk';
    S.grp.visible = S.on;
    S.grp.children.forEach((o) => {
      const u = o.userData;
      let n = u.lv.length;
      if (cut) { n = 0; while (n < u.lv.length && u.lv[n] <= this.focus) n++; }
      o.count = n;
      o.visible = S.L[u.mep] !== false && n > 0;
    });
    if (S.hl) S.hl.visible = S.on;
    this.dirty = true;
  };

  /** Rentgenas: pastato medžiagos permatomos (originalios reikšmės saugomos ir atstatomos). */
  P._mepXray = function () {
    const S = state(this);
    const want = S.on && S.xray;
    if (!want) {
      for (const [m, o] of S.xr) { m.transparent = o.t; m.opacity = o.o; m.depthWrite = o.w; m.needsUpdate = true; }
      S.xr.clear();
      if (S.shadow) { S.shadow.forEach((v, o) => (o.castShadow = v)); S.shadow = null; }
      this.dirty = true;
      return;
    }
    S.shadow = S.shadow || new Map();
    this.root.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      if (!S.shadow.has(o)) { S.shadow.set(o, o.castShadow); o.castShadow = false; }
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
        if (S.xr.has(m)) return;
        S.xr.set(m, { t: m.transparent, o: m.opacity, w: m.depthWrite });
        m.transparent = true; m.opacity = Math.min(m.opacity, 0.16); m.depthWrite = false; m.needsUpdate = true;
      });
    });
    this.dirty = true;
  };

  P.mepSet = function (o = {}) {
    const S = state(this);
    if (o.on != null) S.on = !!o.on;
    if (o.xray != null) S.xray = !!o.xray;
    if (o.L) Object.assign(S.L, o.L);
    const btn = document.getElementById('v3mep');
    if (btn) btn.classList.toggle('on', S.on);
    if (o.on != null || o.rebuild) this._mepBuild();
    else { this._mepVis(); this._mepXray(); this._mepUI(); }
    if (!S.on) this._mepHL(null);
  };

  /** Paryškinimas: raudona permatoma sfera ir žiedas (matomi per sienas). */
  P._mepHL = function (c) {
    const S = state(this);
    if (S.hl) { clearGroup(S.hl); this.scene.remove(S.hl); S.hl = null; }
    cancelAnimationFrame(this._mepPulse || 0);
    if (!c) { this.dirty = true; return; }
    const g = (S.hl = new T.Group());
    const at = V3(c.at), r = M(c.r || 30);
    const s = new T.Mesh(new T.SphereGeometry(r, 24, 16), new T.MeshBasicMaterial({ color: '#e5372b', transparent: true, opacity: 0.28, depthTest: false, depthWrite: false }));
    s.position.copy(at); s.renderOrder = 10; s.userData.own = true;
    const ring = new T.Mesh(new T.TorusGeometry(r * 1.25, Math.max(0.012, r * 0.06), 8, 48), new T.MeshBasicMaterial({ color: '#e5372b', depthTest: false, depthWrite: false }));
    ring.position.copy(at); ring.rotation.x = Math.PI / 2; ring.renderOrder = 11; ring.userData.own = true;
    g.add(s, ring);
    this.scene.add(g);
    const t0 = performance.now();
    const pulse = () => {
      const t = (performance.now() - t0) / 1000;
      const k = 1 + 0.18 * Math.sin(t * 6);
      ring.scale.setScalar(k);
      s.material.opacity = 0.2 + 0.12 * (0.5 + 0.5 * Math.sin(t * 6));
      this.dirty = true;
      if (t < 4) this._mepPulse = requestAnimationFrame(pulse); else { ring.scale.setScalar(1); s.material.opacity = 0.28; }
    };
    this._mepPulse = requestAnimationFrame(pulse);
  };

  /** Kamera nuskrenda į koliziją (orbitos centras – kolizijos taškas, ~4,5 m atstumu). */
  P.mepFocus = function (c) {
    const S = state(this);
    if (!S.on) this.mepSet({ on: true });
    this._mepHL(c);
    S.min = true;
    this._mepUI(c.id);
    if (this.mode === 'walk') { this.dirty = true; return; }
    const o = this.orbit;
    const from = { t: o.target.clone(), r: o.radius, ph: o.phi, th: o.theta };
    const to = { t: V3(c.at), r: 6, ph: c.k === 'rafter' || c.k === 'roof' ? 1.0 : 0.9, th: o.theta };
    const t0 = performance.now(), dur = 850;
    cancelAnimationFrame(this._mepFly || 0);
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      o.target.lerpVectors(from.t, to.t, e);
      o.radius = from.r + (to.r - from.r) * e;
      o.phi = from.ph + (to.ph - from.ph) * e;
      this._applyOrbit();
      this.dirty = true;
      if (k < 1) this._mepFly = requestAnimationFrame(step);
    };
    this._mepFly = requestAnimationFrame(step);
  };

  /* ---------- Skydelis 3D vaizde ---------- */
  P._mepUI = function (activeId) {
    const S = state(this);
    const host = this.el && this.el.closest ? this.el.closest('#v3') || this.el.parentNode : null;
    if (!host) return;
    let pop = host.querySelector('.v3mep');
    if (!S.on) { if (pop) pop.remove(); return; }
    if (!pop) {
      pop = document.createElement('div');
      pop.className = 'v3mep';
      host.appendChild(pop);
      pop.addEventListener('click', (e) => {
        const b = e.target.closest('[data-mep]');
        if (!b) return;
        const k = b.dataset.mep;
        if (k === 'close') return this.mepSet({ on: false });
        if (k === 'xray') return this.mepSet({ xray: !S.xray });
        if (k === 'min') { S.min = !S.min; return this._mepUI(); }
        if (k.startsWith('L:')) { const L = k.slice(2); return this.mepSet({ L: { [L]: !S.L[L] } }); }
        if (k.startsWith('c:')) {
          const c = S.clashes.find((x) => x.id === k.slice(2));
          if (!c) return;
          if (N.App && N.App.v3 === this && N.Eng.focusClash) N.Eng.focusClash(N.App, c); else this.mepFocus(c);
        }
      });
    }
    const SUB = N.Eng.MEP_SUB, LY = N.Eng.MEP_LAYERS;
    const dot = { water: SUB.cold.col, sewer: SUB.sewer.col, vent: SUB.sup.col, heat: SUB.heat.col, cable: SUB.cable.col };
    const C = S.clashes;
    const lv = (li) => (N.levelName ? N.levelName(li) : li + ' aukštas');
    let h = `<div class="v3mep-h"><b>Inžinerija 3D</b><button class="v3mep-x" data-mep="close" title="Uždaryti" aria-label="Uždaryti">×</button></div>`;
    h += `<div class="v3mep-ly">${Object.entries(LY).map(([k, t]) => `<button class="chip${S.L[k] ? ' on' : ''}" data-mep="L:${k}"><i class="engdot" style="background:${dot[k]}"></i>${esc(t)}</button>`).join('')}</div>`;
    h += `<label class="v3mep-xr"><input type="checkbox" data-mep="xray"${S.xray ? ' checked' : ''}> Rentgenas – permatomas pastatas</label>`;
    h += `<div class="v3mep-k"><b>${C.length ? C.length + ' ' + pl(C.length, 'kolizija', 'kolizijos', 'kolizijų') : 'Kolizijų nerasta'}</b>${C.length ? (S.min ? ` · <button class="lnk" data-mep="min">Rodyti sąrašą</button>` : ` – paspauskite, kad nuskristumėte. <button class="lnk" data-mep="min">Slėpti</button>`) : ''}</div>`;
    if (activeId !== undefined) S.act = activeId;
    const act = S.min && C.find((c) => c.id === S.act);
    if (act) h += `<div class="v3mep-c on"><span>${esc(lv(act.li))} · ${esc(act.kind)}</span>${esc(act.msg)}</div>`;
    if (C.length && !S.min) h += `<div class="v3mep-l">${C.map((c) => `<button class="v3mep-c${c.id === S.act ? ' on' : ''}" data-mep="c:${c.id}"><span>${esc(lv(c.li))} · ${esc(c.kind)}</span>${esc(c.msg)}</button>`).join('')}</div>`;
    pop.innerHTML = h;
  };

  /* ---------- Apgaubiami e-view.js metodai ---------- */
  const _rebuild = P.rebuild;
  P.rebuild = function () {
    const S = state(this);
    if (S.xr.size) { for (const [m, o] of S.xr) { m.transparent = o.t; m.opacity = o.o; m.depthWrite = o.w; m.needsUpdate = true; } S.xr.clear(); S.shadow = null; }
    _rebuild.apply(this, arguments);
    if (S.on) this._mepBuild();
  };
  const _vis = P._updateVisibility;
  P._updateVisibility = function () {
    _vis.apply(this, arguments);
    if (this.mep && this.mep.grp) this._mepVis();
  };

  /* ---------- Mygtukas „Inžinerija“ 3D juostoje ir stiliai ---------- */
  const css = `.v3mep{position:absolute;right:8px;top:52px;z-index:3;width:300px;max-height:calc(100% - 64px);display:flex;flex-direction:column;gap:8px;padding:10px;background:var(--card);color:var(--ink);border-radius:12px;box-shadow:0 6px 24px var(--shadow);font-size:13px}
.v3mep-h{display:flex;align-items:center;justify-content:space-between}.v3mep-x{border:0;background:none;font-size:20px;line-height:1;cursor:pointer;color:var(--mut);padding:0 4px}
.v3mep-ly{display:flex;flex-wrap:wrap;gap:4px}.v3mep .chip{min-height:28px;padding:0 9px;font-size:12px;cursor:pointer;color:var(--ink)}.v3mep .chip.on{border-color:var(--acc);background:var(--soft)}.v3mep-xr{display:flex;align-items:center;gap:6px;color:var(--ink2)}
.v3mep-k{color:var(--ink2)}.v3mep-l{display:flex;flex-direction:column;gap:4px;overflow:auto;min-height:0}
.v3mep-c{text-align:left;border:1px solid var(--line);border-left:3px solid #e5372b;border-radius:8px;background:var(--card);color:var(--ink);padding:6px 8px;font:inherit;font-size:12px;line-height:1.35;cursor:pointer}
.v3mep-c span{display:block;font-weight:600;color:var(--mut);font-size:11px}.v3mep-c:hover,.v3mep-c.on{background:var(--soft)}`;
  const addBtn = () => {
    if (!document.getElementById('v3mep-css')) { const st = document.createElement('style'); st.id = 'v3mep-css'; st.textContent = css; document.head.appendChild(st); }
    const bar = document.querySelector('#v3 .v3bar');
    if (!bar || document.getElementById('v3mep')) return;
    const b = document.createElement('button');
    b.id = 'v3mep'; b.className = 'vb';
    b.title = 'Inžinerinės sistemos 3D: vanduo, kanalizacija, vėdinimas, šildymas, kabeliai ir kolizijos';
    b.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 7h8a3 3 0 0 1 3 3v11"/><path d="M3 12h5a2 2 0 0 1 2 2v7"/><path d="M14 4h7M17.5 4v6"/></svg><span>Inžinerija</span>';
    b.addEventListener('click', () => { const v = N.App && N.App.v3; if (v) v.mepSet({ on: !(v.mep && v.mep.on) }); });
    const fit = document.getElementById('v3fit');
    bar.insertBefore(b, fit || null);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addBtn); else addBtn();
})();
