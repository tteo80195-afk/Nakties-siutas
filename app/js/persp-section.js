/* Pjūvio perspektyva: 3D vaizdas, nupjautas A–A pjūvio plokštuma (ta pati kaip 2D pjūvio, N.Drawings.secFrame).
   Pjūvio paviršius – tie patys 2D pjūvio daugiakampiai su legendos spalvomis ir brūkšniuote (sienos tamsios, šiluma geltona),
   uždėti ant plokštumos; kambariuose – žmonių figūros masteliui. Naudojama kliento ir brėžinių PDF. */
(function () {
  const N = window.N;
  const PS = (N.PerspSection = {});
  const EPS = 1; // cm: dangtelis – 1 cm už pjūvio plokštumos (matomoje pusėje), kad jo nenukirptų

  /** Pjūvio plokštuma: plane metrais (THREE), o v/hx/d0 – kaip 2D (cm). Paliekama dalis: v·(x, y) ≤ d0. */
  PS.frame = (p, sec) => {
    const D = N.Drawings;
    sec = sec || D.sectionsFor(p)[0];
    const fr = D.secFrame(sec);
    return { sec, v: fr.v, hx: fr.hx, d0: fr.d0, look: fr.look, n3: [-fr.v[0], 0, -fr.v[1]], c3: fr.d0 / 100 };
  };

  // 2D pjūvio daugiakampiai (sienos, perdangos, pamatai, šiluma, žemė)
  function cutPolys(p, sec) {
    const prims = N.Drawings.primsFor(p, 'sect', sec, 100).a;
    const res = [];
    for (const e of prims) {
      if (e.t !== 'pl' || !e.pts || e.pts.length < 2) continue;
      const earth = e.pat === 'earth';
      const fill = earth || (e.st === 'cut' && e.c && e.f && e.f !== 'none');
      const line = e.st === 'cut' && !fill;
      if (!fill && !line) continue;
      res.push({ pts: e.pts, f: earth ? '#9c8160' : e.f, pat: e.pat || '', earth, fill, closed: !!e.c });
    }
    return res;
  }
  PS.cutPolys = cutPolys;

  // brūkšniuotė kaip 2D legendoje
  function hatch(x, pat, bb, k) {
    const step = (pat === 'block' ? 10 : pat === 'conc' ? 7 : pat === 'earth' ? 14 : 0) * k;
    x.save();
    if (pat === 'ins') {
      // šiluma: banguota linija
      x.strokeStyle = 'rgba(120,96,20,.55)'; x.lineWidth = Math.max(1, 0.5 * k);
      const a = 3 * k, w = 6 * k;
      for (let y = bb.y0 + w / 2; y < bb.y1; y += w) {
        x.beginPath();
        for (let xx = bb.x0; xx <= bb.x1 + w; xx += w / 4) x.lineTo(xx, y + Math.sin((xx / w) * Math.PI * 2) * a * 0.5);
        x.stroke();
      }
    } else if (step) {
      x.strokeStyle = pat === 'earth' ? 'rgba(60,40,20,.55)' : 'rgba(20,22,26,.55)'; x.lineWidth = Math.max(1, (pat === 'conc' ? 0.35 : 0.5) * k);
      x.beginPath();
      for (let s = bb.x0 - (bb.y1 - bb.y0); s < bb.x1; s += step) { x.moveTo(s, bb.y1); x.lineTo(s + (bb.y1 - bb.y0), bb.y0); }
      x.stroke();
    }
    x.restore();
  }

  // pjūvio dangtelio tekstūra (h, z) – piešiama ta pačia tvarka kaip 2D
  function capCanvas(polys) {
    let h0 = Infinity, h1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    polys.forEach((q) => q.pts.forEach(([h, z]) => { h0 = Math.min(h0, h); h1 = Math.max(h1, h); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }));
    const pad = 4; h0 -= pad; h1 += pad; z0 -= pad; z1 += pad;
    const k = Math.min(2, 4096 / Math.max(h1 - h0, z1 - z0));
    const c = document.createElement('canvas');
    c.width = Math.ceil((h1 - h0) * k); c.height = Math.ceil((z1 - z0) * k);
    const x = c.getContext('2d');
    const P = ([h, z]) => [(h - h0) * k, (z1 - z) * k];
    for (const q of polys) {
      const pts = q.pts.map(P);
      const path = () => { x.beginPath(); pts.forEach((pt, i) => (i ? x.lineTo(pt[0], pt[1]) : x.moveTo(pt[0], pt[1]))); if (q.closed) x.closePath(); };
      path();
      if (q.fill) {
        x.fillStyle = q.f; x.fill();
        const bb = { x0: Math.min(...pts.map((t) => t[0])), x1: Math.max(...pts.map((t) => t[0])), y0: Math.min(...pts.map((t) => t[1])), y1: Math.max(...pts.map((t) => t[1])) };
        x.save(); x.clip(); hatch(x, q.pat, bb, k); x.restore();
      }
      if (!q.earth) { path(); x.strokeStyle = '#15171a'; x.lineWidth = Math.max(1.5, 0.9 * k); x.stroke(); }
    }
    return { c, h0, h1, z0, z1, k };
  }

  // žmogaus figūra (1,75 m), architektūrinio maketo stiliumi
  function person(T, mat, hgt) {
    const g = new T.Group(), s = (hgt || 175) / 175;
    const cap = (r, l, x, y) => { const m = new T.Mesh(new T.CapsuleGeometry(r, l, 4, 10), mat); m.position.set(x, y, 0); m.castShadow = true; g.add(m); };
    cap(0.065, 0.72, -0.09, 0.43); cap(0.065, 0.72, 0.09, 0.43); // kojos
    cap(0.17, 0.42, 0, 1.12); // liemuo
    cap(0.05, 0.52, -0.24, 1.08); cap(0.05, 0.52, 0.24, 1.08); // rankos
    const hd = new T.Mesh(new T.SphereGeometry(0.105, 16, 12), mat); hd.position.set(0, 1.645, 0); hd.castShadow = true; g.add(hd);
    g.scale.setScalar(s);
    return g;
  }

  // vietos žmonėms: kambariai, kuriuos kerta pjūvis, 1,1 m už plokštumos
  function peopleSpots(p, F, max) {
    const spots = [], used = new Set();
    const levels = [...new Set(p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3).map((r) => r.level))].filter((l) => l >= 0).sort((a, b) => a - b);
    const all = p.rooms.flatMap((r) => r.pts);
    if (!all.length) return spots;
    const hs = all.map((q) => q[0] * F.hx[0] + q[1] * F.hx[1]);
    const hmin = Math.min(...hs), hmax = Math.max(...hs);
    for (const li of levels) {
      const rooms = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3);
      for (const dd of [80, 130, 180]) {
        const d = F.d0 - dd;
        let run = null;
        const runs = [];
        for (let h = hmin; h <= hmax + 20; h += 20) {
          const pt = [h * F.hx[0] + d * F.v[0], h * F.hx[1] + d * F.v[1]];
          const r = rooms.find((q) => N.G.inPoly(pt, q.pts));
          if (r && run && run.r === r) run.h1 = h;
          else { if (run) runs.push(run); run = r ? { r, h0: h, h1: h, d } : null; }
        }
        if (run) runs.push(run);
        runs.filter((q) => q.h1 - q.h0 >= 100 && !used.has(q.r.id)).sort((a, b) => (b.h1 - b.h0) - (a.h1 - a.h0)).slice(0, 2).forEach((q) => {
          used.add(q.r.id);
          spots.push({ h: q.h0 + (q.h1 - q.h0) * (spots.length % 2 ? 0.35 : 0.6), d: q.d, z: N.levelZ(p, li), li, room: q.r.name });
        });
        if (runs.length) break;
      }
    }
    return spots.slice(0, max || 3);
  }
  PS.peopleSpots = peopleSpots;

  /** Pjūvio perspektyvos vaizdas. o: { w, h, frames, preset, sec, ao }. Grąžina { url, w, h, frame, spots, camera }. */
  PS.render = async (v3, p, o = {}) => {
    const T = window.THREE;
    if (!v3 || !v3.renderer || !T || !N.Drawings) return null;
    const F = PS.frame(p, o.sec);
    const polys = cutPolys(p, F.sec);
    const bld = polys.filter((q) => !q.earth && q.fill);
    if (!bld.length) return null;
    const W = o.w || 1600, H = o.h || 1000;
    const r = v3.renderer, scene = v3.scene;
    const plane = new T.Plane(new T.Vector3(F.n3[0], F.n3[1], F.n3[2]), F.c3);
    const grp = new T.Group(); grp.name = 'persp-section';
    // dangtelis
    const cap = capCanvas(polys);
    const tex = new T.CanvasTexture(cap.c);
    tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const capMat = new T.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: T.DoubleSide, toneMapped: false, fog: false });
    const wq = (cap.h1 - cap.h0) / 100, hq = (cap.z1 - cap.z0) / 100;
    const quad = new T.Mesh(new T.PlaneGeometry(wq, hq), capMat);
    const hc = (cap.h0 + cap.h1) / 2, zc = (cap.z0 + cap.z1) / 2, dq = F.d0 - EPS;
    const X = new T.Vector3(F.hx[0], 0, F.hx[1]), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3().crossVectors(X, Y);
    quad.matrixAutoUpdate = false;
    quad.matrix.makeBasis(X, Y, Z).setPosition((hc * F.hx[0] + dq * F.v[0]) / 100, zc / 100, (hc * F.hx[1] + dq * F.v[1]) / 100);
    quad.renderOrder = 2;
    grp.add(quad);
    // žmonės
    const spots = o.people === false ? [] : peopleSpots(p, F, 3);
    const pm = new T.MeshStandardMaterial({ color: '#e4e1da', roughness: 0.85 });
    spots.forEach((s, i) => {
      const fig = person(T, pm, [178, 168, 120][i % 3]);
      fig.position.set((s.h * F.hx[0] + s.d * F.v[0]) / 100, s.z / 100, (s.h * F.hx[1] + s.d * F.v[1]) / 100);
      fig.rotation.y = Math.atan2(F.v[0], F.v[1]) + [0.5, -0.7, 0.2][i % 3];
      grp.add(fig);
    });
    scene.add(grp);
    // nukerpama viskas, išskyrus dangų ir dangtelį
    const saved = [];
    scene.traverse((ob) => {
      if (!ob.material || ob === v3.sky || ob === quad) return;
      (Array.isArray(ob.material) ? ob.material : [ob.material]).forEach((m) => {
        if (!m || saved.some((s) => s.m === m)) return;
        saved.push({ m, cp: m.clippingPlanes, cs: m.clipShadows });
        m.clippingPlanes = [plane]; m.clipShadows = true; m.needsUpdate = true;
      });
    });
    const oldLocal = r.localClippingEnabled;
    r.localClippingEnabled = true;
    // kamera: iš nupjautos pusės, šiek tiek iš šono ir iš viršaus
    const ob = v3.orbit, wasWalk = v3.mode === 'walk';
    const so = ob ? { theta: ob.theta, phi: ob.phi, radius: ob.radius, target: ob.target.clone() } : null;
    let hb0 = Infinity, hb1 = -Infinity, zb0 = Infinity, zb1 = -Infinity;
    bld.forEach((q) => q.pts.forEach(([h, z]) => { hb0 = Math.min(hb0, h); hb1 = Math.max(hb1, h); zb0 = Math.min(zb0, z); zb1 = Math.max(zb1, z); }));
    zb0 = Math.max(zb0, -60);
    const back = 1.2; // taikinys – 1,2 m už plokštumos
    const tH = (hb0 + hb1) / 2, tD = F.d0 - back * 100;
    const side = o.side != null ? o.side : 0.32;
    const hd = [F.v[0] + F.hx[0] * side, F.v[1] + F.hx[1] * side], hl = Math.hypot(hd[0], hd[1]);
    const phi = o.phi || 1.3;
    const camInfo = {};
    let url = null;
    try {
      if (wasWalk) v3.setMode('orbit');
      if (ob) {
        ob.target.set((tH * F.hx[0] + tD * F.v[0]) / 100, (zb0 + zb1) / 200, (tH * F.hx[1] + tD * F.v[1]) / 100);
        ob.theta = Math.atan2(hd[0] / hl, hd[1] / hl);
        ob.phi = phi;
        const vf = ((v3.cam.fov || 45) * Math.PI) / 180, A = W / H, hf = 2 * Math.atan(Math.tan(vf / 2) * A);
        const need = Math.max(((hb1 - hb0) / 200 + 0.7) / Math.tan(hf / 2), ((zb1 - zb0) / 200 + 0.6) / Math.tan(vf / 2)) + back;
        // renderPhoto perskaičiuoja atstumą pagal ekrano kraštinių santykį – kompensuojame
        const fA = (a) => (a < 1 ? 1 / a : 1), kk = fA(A) / fA(Math.max(0.3, v3.cam.aspect || 1));
        ob.radius = need / kk;
        v3._applyOrbit();
        Object.assign(camInfo, { theta: ob.theta, phi, radius: need, target: ob.target.toArray() });
      }
      v3.dirty = true;
      if (v3.renderPhoto && !v3._busy && !N._pdfFast) {
        try { url = await v3.renderPhoto({ w: W, h: H, frames: o.frames || 12, quality: o.quality || 0.88, preset: o.preset || 'diena', ao: o.ao, shadow: o.shadow }); } catch (e) { url = null; }
      }
      if (!url && v3.snapshot) { try { url = v3.snapshot(W, H); } catch (e) { url = null; } }
    } finally {
      saved.forEach((s) => { s.m.clippingPlanes = s.cp; s.m.clipShadows = s.cs; s.m.needsUpdate = true; });
      r.localClippingEnabled = oldLocal;
      scene.remove(grp);
      grp.traverse((m) => { if (m.geometry) m.geometry.dispose(); });
      tex.dispose(); capMat.dispose(); pm.dispose();
      if (so && ob) { ob.theta = so.theta; ob.phi = so.phi; ob.radius = so.radius; ob.target.copy(so.target); v3._applyOrbit(); }
      if (wasWalk) v3.setMode('walk');
      v3.dirty = true;
    }
    return url ? { url, w: W, h: H, frame: F, spots, camera: camInfo, cap: { h0: cap.h0, h1: cap.h1, z0: cap.z0, z1: cap.z1, d: dq } } : null;
  };

  /** Antraštė PDF lapui. */
  PS.caption = (p, sec) => {
    const s = sec || N.Drawings.sectionsFor(p)[0];
    return N.t('Pjūvio perspektyva {a}–{a}', { a: s.name || 'A' }) + (N.Drawings.lookName ? ' (' + N.t(N.Drawings.lookName(s)) + ')' : '');
  };
})();
