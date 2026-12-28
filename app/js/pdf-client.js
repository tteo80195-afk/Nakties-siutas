/* Namo konfigūratorius — „Pristatymas klientui“: trumpas (iki 12 psl.) PDF be statybinių brėžinių.
   Viršelis, 3 vizualizacijos (diena, auksinė valanda, svetainė), aukštų planai su plotais,
   LT plotų lentelė, trumpa specifikacija ir kaina iš vieno šaltinio (N.Price: bazinė + priedai, P50 / P90). Visi tekstai per N.t. */
(function () {
  const N = (window.N = window.N || {});
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const MAX_PAGES = 12;

  /** Labiausiai įstiklinto fasado išorinės normalės kampas θ (atan2(nx, ny)) arba null. */
  function facadeTheta(p) {
    const acc = {};
    try {
      (N.groundLevels ? N.groundLevels(p) : [0]).concat([1]).forEach((li) => {
        if (!N.getLevel(p, li)) return;
        const g = N.levelGeom(p, li), rooms = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3);
        g.openings.forEach((at) => {
          const w = at.wall; if (!w || !w.ext) return;
          const L = N.G.dist(w.a, w.b); if (L < 1) return;
          const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L];
          let n = [u[1], -u[0]];
          const m = [w.a[0] + u[0] * at.along + n[0] * (w.t / 2 + 25), w.a[1] + u[1] * at.along + n[1] * (w.t / 2 + 25)];
          if (rooms.some((r) => N.G.inPoly(m, r.pts))) n = [-n[0], -n[1]];
          const k = Math.round(Math.atan2(n[0], n[1]) / (Math.PI / 2));
          acc[k] = (acc[k] || 0) + ((at.o.w || 0) * (at.o.h || 0)) / 1e4;
        });
      });
    } catch (e) { return null; }
    const best = Object.entries(acc).sort((a, b) => b[1] - a[1])[0];
    return best ? (+best[0] * Math.PI) / 2 : null;
  }

  /* ---------- K29: vaizdas „nusistovi“ prieš nuotrauką ----------
     PDF metu v3._hold = true (pagrindinis langas nepiešiamas), o renderPhoto vyksta iškart po kameros perkėlimo, todėl kadro
     kabliukai, kurie atnaujina matomumą, nespėja suveikti: GRAFIKA-L našumo atranka (N.GL.frame → cull: iš lauko slepia vidaus apdailą
     ir baldus), ėjimo _occFade ir baldų LOD zondas (atnaujinamas tik piešiant, onBeforeRender) – svetainė išeidavo plikais blokais.
     Prieš kiekvieną renderPhoto: tie patys kabliukai + vienas mažas (64×40) piešimas į atskirą taikinį – vaizdas toks, kaip programoje. */
  let SETTLE_MAT = null;
  function settle(v, o) {
    try {
      const now = performance.now();
      // nuotraukos paros laikas – iš anksto (tą patį renderPhoto nustato viduje), kad vidaus zondas būtų padarytas tokiai pat šviesai
      const pr = o && o.preset && N.PHOTO_PRESETS && N.PHOTO_PRESETS[o.preset];
      if (pr && v.setDaylight) v.setDaylight({ hour: pr.auto ? v.bestHour(pr.auto, pr.month) : pr.hour, month: pr.month });
      if (v.mode === 'walk') { if (v._applyWalkCam) v._applyWalkCam(); if (v._occFade) v._occFade(now); } else if (v._applyOrbit) v._applyOrbit();
      if (N.GL && N.GL.frame) N.GL.frame(v, now);
      const T = window.THREE, r = v.renderer;
      if (T && r && v.scene && v.cam) {
        // tik kad suveiktų onBeforeRender (baldų LOD zondas): viena pigi medžiaga ir be šešėlių paso – nekompiliuojamos papildomos šešėliuoklės
        const rt = new T.WebGLRenderTarget(64, 40), old = r.getRenderTarget(), om = v.scene.overrideMaterial, sm = r.shadowMap, au = sm.autoUpdate, nu = sm.needsUpdate;
        SETTLE_MAT = SETTLE_MAT || new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
        try { v.scene.overrideMaterial = SETTLE_MAT; sm.autoUpdate = false; sm.needsUpdate = false; r.setRenderTarget(rt); r.render(v.scene, v.cam); }
        finally { r.setRenderTarget(old); rt.dispose(); v.scene.overrideMaterial = om; sm.autoUpdate = au; sm.needsUpdate = nu; }
      }
      if (N.GL && N.GL.frame) N.GL.frame(v, performance.now());
      // GRAFIKA-V vidaus apšvietimas (_gvTick) programoje pereina per ~0,15 s; čia – iškart (dt < 0 → tikslinė reikšmė), tada aplinkos zondas
      if (v._gvTick) { if (v._gv) v._gv.t = performance.now() + 1e9; v._gvTick(); if (v._gv) v._gv.t = performance.now(); }
      // GRAFIKA-V kambario zondas programoje daromas ≥ 0,7 s po paros laiko pakeitimo (kiekvienas PDF kadras jį keičia) – čia iškart
      if (v._probeEnv) { const g = v._gv, lb = v._lampBusy; if (g) { g.probeHold = 0; g.dlT = -1e9; } v._lampBusy = false; try { v._probeEnv(); } finally { v._lampBusy = lb; } }
    } catch (e) { console.warn('PDF: vaizdo paruošimas', e); }
  }
  (function wrapPhoto() {
    const P3 = N.View3D && N.View3D.prototype, rp = P3 && P3.renderPhoto;
    if (!rp || rp._settle) return;
    P3.renderPhoto = function (o) { if (!this._busy && o && o.settle !== false) settle(this, o); return rp.apply(this, arguments); };
    P3.renderPhoto._settle = true;
  })();
  N.settlePhotoView = settle;

  /* ---------- K2: namas šlaite – PDF fasade atidengtas apatinis aukštas ir tikra žemės linija ----------
     drawings.js rūsio paviršius laiko požeminiais (base) – nubrėžia tik punktyrą, o žemę – lygią (be groundProfile). Čia, per
     N.Drawings.faceHooks, rūsio sienos, langai ir durys, kurių žemė prie sienos žemesnė už įprastą, tampa matomais paviršiais
     (apkirpti pagal reljefą), o brėžinys daromas su reljefo profiliu. Lygiame sklype niekas nesikeičia. */
  const TER = -45; // įprastas žemės paviršius (cm) – kaip drawings.js
  const VIEW = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] };
  let slopeSide = null, slopeHit = null;
  function exposeBasement(p, F) {
    const v = slopeSide && VIEW[slopeSide], T = N.Terrain;
    if (!v || !T || !T.ground) return;
    /* matoma virš žemės: prie pačios sienos IR prie fasado linijos (gruntas priekyje uždengia tai, kas už jo; ta linija ir nubrėžiama) */
    const hr = T.houseRect && T.houseRect(p);
    const front = (q) => (!hr ? q : slopeSide === 'S' ? [q[0], hr.y1 + 30] : slopeSide === 'N' ? [q[0], hr.y0 - 30] : slopeSide === 'E' ? [hr.x1 + 30, q[1]] : [hr.x0 - 30, q[1]]);
    const ground = (q, n) => { const fq = front(q); return Math.max(T.ground(p, q[0] + n[0] * 30, q[1] + n[1] * 30), T.ground(p, fq[0], fq[1])); };
    const add = [];
    F.forEach((f) => {
      if (!f.base || f.li >= 0 || !f.n || f.n[0] * v[0] + f.n[1] * v[1] <= 0.02 || f.P.length !== 4) return;
      const a = f.P[0], b = f.P[1], z0 = Math.min(a[2], f.P[2][2]), z1 = Math.max(a[2], f.P[2][2]);
      const at = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      if (f.kind === 'win' || f.kind === 'door') { // anga matoma, jei bent pusė jos virš žemės
        if (ground(at(0.5), f.n) <= (z0 + z1) / 2) add.push(Object.assign({}, f, { base: false }));
        return;
      }
      if (f.kind !== 'wall') return;
      const top = Math.min(z1, TER), n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20));
      const S = [];
      let low = Infinity;
      const e = Math.min(0.5, 25 / Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1]))); // pačiame kampe (duobės kraštas) imama 25 cm į vidų
      for (let i = 0; i <= n; i++) { const g = ground(at(Math.max(e, Math.min(1 - e, i / n))), f.n); low = Math.min(low, g); S.push([i / n, Math.max(z0, Math.min(top, g))]); }
      if (low > TER - 30) return; // žemė beveik įprasta – cokolio juosta lieka kaip buvo
      const vis = S.map((s) => s[1] < top - 3);
      const i0 = vis.indexOf(true), i1 = vis.lastIndexOf(true);
      if (i0 < 0) return;
      let B = S.slice(Math.max(0, i0 - 1), Math.min(n, i1 + 1) + 1);
      B = B.filter((s, i) => !i || i === B.length - 1 || Math.abs(B[i - 1][1] + B[i + 1][1] - 2 * s[1]) > 1); // tiesūs gabalai – be tarpinių taškų
      const pt = (s, z) => at(s).concat(z);
      const P = [pt(B[0][0], B[0][1])].concat(B.slice(1).map((s) => pt(s[0], s[1])), [pt(B[B.length - 1][0], top), pt(B[0][0], top)]);
      add.push(Object.assign({}, f, { P, base: false, exposed: true }));
    });
    if (add.length) slopeHit = { faces: add.filter((f) => f.exposed).length, openings: add.filter((f) => f.kind === 'win' || f.kind === 'door').length };
    add.forEach((f) => F.push(f));
  }
  function sloped(p) {
    const T = N.Terrain, hr = T && T.houseRect && T.houseRect(p);
    if (!hr) return false;
    for (let i = 0; i <= 8; i++) {
      const x = hr.x0 - 30 + ((hr.x1 - hr.x0 + 60) * i) / 8, y = hr.y0 - 30 + ((hr.y1 - hr.y0 + 60) * i) / 8;
      if ([[x, hr.y0 - 30], [x, hr.y1 + 30], [hr.x0 - 30, y], [hr.x1 + 30, y]].some((q) => Math.abs(T.ground(p, q[0], q[1]) - TER) > 5)) return true;
    }
    return false;
  }
  /** Kliento PDF fasadas (tas pats rezultatas kaip contentSVG 'elev'); šlaite – su atidengtu apatiniu aukštu, `slope` – kas atidengta. */
  function elevSVG(p, side, opts = {}) {
    const DR = N.Drawings;
    DR.faceHooks = DR.faceHooks || [];
    if (!DR.faceHooks.includes(exposeBasement)) DR.faceHooks.push(exposeBasement);
    if (!sloped(p)) return DR.contentSVG(p, 'elev', side, opts);
    let r;
    slopeSide = side; slopeHit = null;
    try { r = DR.contentSVG(p, 'elev', side, Object.assign({}, opts, { groundProfile: true })); } finally { slopeSide = null; }
    let svg = r.svg, w = r.w;
    // „atidengto pamato“ pilkas plotas dengtų atidengto aukšto langus, o po konsolėmis jo iš viso nėra – tikros sienos jau nubrėžtos
    if (slopeHit) svg = svg.replace(/<polygon [^>]*fill="#7d8188"[^>]*\/>/, '');
    // klientui – viena tikra žemės linija (be esamo reljefo punktyro ir jo parašų)
    svg = svg.replace(/<polyline [^>]*style="stroke:#6b7280;stroke-dasharray:[^>]*\/>/g, '')
      .replace(/<text [^>]*>Esamas žemės paviršius \(punktyras\)<\/text>/, '').replace('>Projektinis žemės paviršius</text>', () => '>' + t('Žemės paviršius') + '</text>');
    // apatinio aukšto grindų altitudė
    const li = Math.min(...p.rooms.map((q) => q.level || 0)), L = DR.lib;
    if (slopeHit && li < 0 && L && N.levelZ && isFinite(r.info.hMax)) {
      const S = opts.S || 100, u = (mm) => (mm * S) / 10, z = N.levelZ(p, li), x = r.info.hMax + u(9), s = u(1.6), f = (n) => Math.round(n * 100) / 100;
      const mark = `<polygon points="${f(x - s)},${f(-z - s * 1.2)} ${f(x + s)},${f(-z - s * 1.2)} ${f(x)},${f(-z)}" class="st-thin" fill="#111"/>`
        + `<polyline points="${f(x - s * 2)},${f(-z)} ${f(x + u(16))},${f(-z)}" class="st-dim" fill="none"/>`
        + `<text x="${f(x + s * 1.6)}" y="${f(-z - u(0.7))}" font-size="${f(u(L.TXT.s))}" text-anchor="start" font-weight="700">${L.lvTxt(z)}</text>`
        + `<text x="${f(x + s * 1.6 + u(11))}" y="${f(-z - u(0.7))}" font-size="${f(u(1.8))}" text-anchor="start" style="fill:#5d6573;">${t('Apatinio aukšto grindys')}</text>`;
      svg = svg.replace(/<\/svg>$/, mark + '</svg>');
      // parašas netelpa brėžinio ribose – praplečiama dešinėn
      const vb = svg.match(/viewBox="([^"]+)"/), need = x + s * 1.6 + u(11) + u(1.8) * 0.56 * t('Apatinio aukšto grindys').length;
      if (vb) {
        const [vx, vy, vw, vh] = vb[1].split(' ').map(Number), nw = f(Math.max(vw, need - vx + u(2)));
        const k = nw / vw;
        w = Math.round(r.w * k);
        svg = svg.replace(vb[0], `viewBox="${vx} ${vy} ${nw} ${vh}"`).replace(/width="\d+"/, `width="${w}"`).replace(/(<rect [^>]*?)width="[^"]+"([^>]*fill="#fff"\/>)/, `$1width="${nw}"$2`);
      }
    }
    return Object.assign({}, r, { svg, w, slope: slopeHit });
  }
  N.PdfClient = Object.assign(N.PdfClient || {}, { elevSVG });

  /* ---------- KRITIKA 1330 #8: namas užima 60–70 % kadro pločio (ne fitView su visu sklypu, keliu ir kaimynais) ----------
     Namo dėžė: kambarių (be lauko zonų) planas × aukštis iki stogo viršaus; kamera nukreipta į jos centrą, atstumas parenkamas dvejetainės
     paieškos būdu, kad dėžės projekcija užimtų `fill` kadro pločio (ir ne daugiau kaip 80 % aukščio). θ, φ – orbitos kampai (φ didesnis – kamera žemiau). */
  function houseBox(v3, p) {
    const b = v3._bbox ? v3._bbox() : null; if (!b || !isFinite(b.x0)) return null;
    const lv = (p.levels || []).filter((l) => l.idx >= 0 && p.rooms.some((r) => r.level === l.idx && !N.isOutdoor(r)));
    let top = 0; lv.forEach((l) => { top = Math.max(top, (N.levelZ ? N.levelZ(p, l.idx) : 0) + (l.height || 270)); });
    const flat = p.roof && (p.roof.type === 'flat' || p.roof.flat), pitch = (p.roof && +p.roof.pitch) || 30;
    const ridge = flat ? 60 : Math.min(600, (Math.min(b.w, b.h) / 2) * Math.tan((pitch * Math.PI) / 180));
    return { x0: b.x0 / 100, x1: b.x1 / 100, z0: b.y0 / 100, z1: b.y1 / 100, y0: 0, y1: (top + ridge) / 100 };
  }
  function frameHouse(v3, p, theta, phi, aspect, fill, hmax) {
    hmax = hmax || 0.78;
    const T = window.THREE, ob = v3.orbit, B = houseBox(v3, p);
    if (!T || !ob || !B) return false;
    const cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, cy = B.y1 * 0.42;
    const cam = new T.PerspectiveCamera(v3.cam.fov || 42, aspect, 0.1, 2000), v = new T.Vector3();
    const C = []; [B.x0, B.x1].forEach((x) => [B.y0, B.y1].forEach((y) => [B.z0, B.z1].forEach((z) => C.push([x, y, z]))));
    const span = (R) => {
      const sp = Math.sin(phi);
      cam.position.set(cx + R * sp * Math.sin(theta), cy + R * Math.cos(phi), cz + R * sp * Math.cos(theta)); cam.lookAt(cx, cy, cz); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      let a = 1e9, b = -1e9, c = 1e9, d = -1e9; C.forEach((q) => { v.set(q[0], q[1], q[2]).project(cam); a = Math.min(a, v.x); b = Math.max(b, v.x); c = Math.min(c, v.y); d = Math.max(d, v.y); });
      return { w: (b - a) / 2, h: (d - c) / 2 };
    };
    let lo = 2, hi = 400;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2, s = span(m); if (s.w > fill || s.h > hmax) lo = m; else hi = m; }
    ob.target.set(cx, cy, cz); ob.theta = theta; ob.phi = phi; ob.radius = hi; v3._applyOrbit();
    (frameHouse.log = frameHouse.log || []).push(Object.assign({ theta, phi, hmax: +hmax.toFixed(3), R: +hi.toFixed(2) }, span(hi)));
    return true;
  }
  N.exportClientPDF_frame = frameHouse; // testams
  /* KRITIKA 1330 #7: pjūvio perspektyvoje sienos buvo pilki blokai – kamera už namo, todėl GRAFIKA-L atranka (N.GL) ir baldų LOD slėpė
     vidaus apdailą ir baldus kaip „iš lauko nematomus“. Pjūvio metu atranka išjungiama, LOD – kaip „Be stogo“ (cutaway), po to grąžinama. */
  async function sectRender(v3, p, o) {
    const GN = N.GL && N.GL.nasumas, off0 = N.GL_NASUMAS_OFF, cut0 = v3.cutaway;
    N.GL_NASUMAS_OFF = true; if (GN && GN.restoreAll) GN.restoreAll(v3); v3._glCullKey = null; v3.cutaway = true;
    try { return await N.PerspSection.render(v3, p, o); }
    finally { N.GL_NASUMAS_OFF = off0; v3.cutaway = cut0; v3._glCullKey = null; v3.dirty = true; }
  }
  N.exportClientPDF_sect = sectRender; // testams

  /* ---------- 3 vizualizacijos ---------- */
  async function renders(p, v3, L, o) {
    let W = o.w || 1600, H = o.h || 1000;
    let frames = o.frames || 16, shadowMap = 0, probeUrl = null;
    const res = { cover: null, day: null, golden: null, living: null, sect: null };
    const own = ((N.App && N.App.p === p && N.App.renders) || []).filter((r) => r.url && r.w && r.h);
    if (!v3) { // be 3D – naudotojo jau sukurti vaizdai
      if (own[0]) res.day = Object.assign({}, own[0]);
      if (own[1]) res.golden = Object.assign({}, own[1]);
      if (own[2]) res.living = Object.assign({}, own[2]);
      return res;
    }
    // mažai kadrų – be aplinkos užtamsinimo (AO), kitaip vaizdas triukšmingas
    const shot = async (preset) => {
      let url = null;
      if (v3.renderPhoto && !v3._busy && !N._pdfFast) { try { url = await v3.renderPhoto({ w: W, h: H, frames, quality: 0.86, preset, ao: frames >= 10 ? undefined : false, shadow: shadowMap || undefined }); } catch (e) { url = null; } }
      if (!url) { try { url = v3.snapshot(W, H); } catch (e) { url = null; } }
      return url ? L.toJpeg(url, W, 0.84) : null;
    };
    const ob = v3.orbit;
    const wasWalk = v3.mode === 'walk';
    const savedO = ob ? { theta: ob.theta, phi: ob.phi, radius: ob.radius, target: ob.target && ob.target.clone ? ob.target.clone() : null } : null;
    const savedW = v3.walk ? Object.assign({}, v3.walk, { keys: undefined }) : null;
    let extra = null; // atsarginiai vaizdai (auksinė valanda, pjūvis) – žr. žemiau
    v3._hold = true; // tarp vaizdų pagrindinis 3D langas nepiešiamas (programiniame WebGL kiekvienas kadras – sekundės)
    try {
      // išorė: vaizdas iš pietvakarių (diena) ir šiek tiek pasuktas (auksinė valanda)
      if (wasWalk) v3.setMode('orbit');
      if (ob) {
        if (v3.fitView) v3.fitView();
        const th0 = ob.theta, asp = W / H;
        if (!frameHouse(v3, p, th0, 1.3, asp, 0.66)) { ob.phi = 1.18; v3._applyOrbit(); } // #8: namas ~66 % kadro pločio, kamera žemiau
        // kadrų skaičius pagal laiko biudžetą: bandomasis 2 kadrų vaizdas tuo pačiu dydžiu parodo kadro kainą
        if (!o.frames && v3.renderPhoto && !N._pdfFast) {
          const t0 = performance.now();
          // bandomasis vaizdas iškart tinka „dienos“ vaizdui (tas pats kampas ir apšvietimas) – vienu vaizdu mažiau
          try { probeUrl = await v3.renderPhoto({ w: W, h: H, frames: 2, quality: 0.86, preset: 'diena', ao: false }); } catch (e) { probeUrl = null; }
          const probe = performance.now() - t0, per = probe / 2;
          const fit = (o.budget - probe) / (probeUrl ? 3 : 4) / Math.max(1, per); // viršelis, (diena), svetainė + atsarga pirmam vidaus kadrui (auksinė valanda ir pjūvis – tik jei trūksta)
          // laiko biudžetas laikomas ir lėtame (programiniame) WebGL: mažiau kadrų (iki 2, be AO) ir mažesnė raiška (iki 30 % ploto),
          // šešėlių žemėlapis 2048 vietoje 4096 (agentas F: anksčiau min. 5 kadrai ir ½ ploto – 50 s vietoje 18 s)
          frames = Math.max(fit < 1.5 ? 1 : 2, Math.min(24, Math.floor(fit)));
          if (fit < 2) { const k = Math.sqrt(Math.max(0.3, fit / 2)); W = Math.round(W * k); H = Math.round(H * k); }
          if (fit < 5) shadowMap = 2048;
        }
        res.frames = frames;
        res.day = probeUrl ? await L.toJpeg(probeUrl, W, 0.84) : await shot('diena');
        // viršeliui – kitas kampas: žemesnis 3/4 vaizdas į labiausiai įstiklintą fasadą (kamera plane – kryptis (sin θ, cos θ))
        const dif = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
        const tf = facadeTheta(p);
        let tc = tf == null ? th0 + 0.62 : tf + 0.45;
        if (dif(tc, th0) < 0.35 || dif(tc, ob.theta) < 0.35) tc = tf == null ? th0 - 0.9 : tf - 0.45;
        if (!frameHouse(v3, p, tc, 1.38, asp, 0.68, Math.min(0.78, 0.72 * asp / 2.02))) { ob.theta = tc; ob.phi = 1.3; v3._applyOrbit(); } // #8: viršelis – iš labiausiai įstiklinto fasado, žemai, namas ~68 % pločio; aukštis – tik matomoje juostoje (viršelio plotas 2,02:1 – nuotrauka apkerpama)
        res.cover = await shot('diena');
        // auksinė valanda ir pjūvio perspektyva – tik atsarginiai (dokumente 2 vizualizacijos: diena + svetainė): daromi po svetainės ir tik jei jų reikia.
        // Svetainės kadras dabar baigtas (K29: apdaila ir baldai), pirmą kartą sukompiliuojami vidaus šešėliuokliai – laikas taupomas čia.
        extra = async () => {
          const have = () => [res.day, res.living, res.golden, res.sect].filter(Boolean).length;
          if (have() >= 2 && (res.cover || res.day)) return;
          if (v3.mode === 'walk') v3.setMode('orbit');
          if (!frameHouse(v3, p, th0 - 0.45, 1.3, asp, 0.66)) { ob.theta = th0 - 0.45; ob.phi = 1.24; v3._applyOrbit(); }
          res.golden = await shot('saulelydis');
          if (have() >= 2) return;
          // pjūvio perspektyva A–A (persp-section.js): ta pati plokštuma kaip 2D pjūvio
          if (N.PerspSection && !N._pdfFast) {
            try {
              const ps = await sectRender(v3, p, { w: W, h: H, frames, ao: frames >= 10 ? undefined : false, shadow: shadowMap || undefined });
              if (ps && ps.url) { const j = await L.toJpeg(ps.url, W, 0.86); if (j) res.sect = Object.assign(j, { caption: N.PerspSection.caption(p) }); }
            } catch (e) { console.warn('Pjūvio perspektyva', e); }
          }
        };
      }
      // svetainė: stovime prie trumposios sienos ir žiūrime per ilgąją kambario ašį
      const lv = (N.groundLevels ? N.groundLevels(p) : [0])[0] || 0;
      const rooms = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3 && N.getLevel(p, r.level));
      const area = (r) => Math.abs(N.G.area(r.pts));
      const pick = rooms.filter((r) => r.type === 'living').sort((a, b) => area(b) - area(a))[0]
        || rooms.filter((r) => r.type === 'kitchen' || r.type === 'dining').sort((a, b) => area(b) - area(a))[0]
        || rooms.filter((r) => r.level === lv).sort((a, b) => area(b) - area(a))[0];
      if (pick && v3.walkStart) {
        const bb = N.G.bbox(pick.pts), alongX = bb.w >= bb.h;
        let x = (bb.x0 + bb.x1) / 2, y = (bb.y0 + bb.y1) / 2, yaw = alongX ? 0 : -Math.PI / 2;
        // atsitraukiame link kraštinės (iki 60 cm nuo sienos), kad matytųsi visas kambarys
        for (const f of [0.38, 0.3, 0.2, 0.1]) {
          const c = alongX ? [bb.x0 + 60 + (bb.w - 120) * (0.5 - f), y] : [x, bb.y1 - 60 - (bb.h - 120) * (0.5 - f)];
          if (N.G.inPoly(c, pick.pts)) { x = c[0]; y = c[1]; break; }
        }
        if (!N.G.inPoly([x, y], pick.pts)) { const c = N.G.centroid(pick.pts); x = c[0]; y = c[1]; }
        v3.walkStart(x, y, pick.level);
        v3.walk.yaw = yaw; v3.walk.pitch = -0.04;
        v3._applyWalkCam && v3._applyWalkCam();
        res.living = await shot('diena');
        if (res.living) res.living.room = pick.name || (N.ROOM_TYPES[pick.type] || {}).name || '';
      }
      if (extra) await extra();
    } finally {
      v3._hold = false;
      if (wasWalk && savedW) { Object.assign(v3.walk, savedW, { keys: v3.walk.keys }); v3.setMode('walk'); v3._applyWalkCam && v3._applyWalkCam(); }
      else { if (v3.mode === 'walk') v3.setMode('orbit'); if (savedO && ob) { ob.theta = savedO.theta; ob.phi = savedO.phi; ob.radius = savedO.radius; if (savedO.target) ob.target.copy(savedO.target); v3._applyOrbit && v3._applyOrbit(); } }
      v3.dirty = true;
    }
    // trūkstamus užpildome naudotojo vaizdais
    ['day', 'golden', 'living'].forEach((k, i) => { if (!res[k] && own[i]) res[k] = Object.assign({}, own[i]); });
    return res;
  }

  /* ---------- Specifikacija ---------- */
  function spec(p) {
    const ex = p.exterior || {};
    const R = N.ROOF_TYPES[p.roof.type] || {};
    const mat = (id) => (N.MAT[id] ? N.MAT[id].name : '–');
    let I = null; try { I = N.insulOf ? N.insulOf(p) : null; } catch (e) { N.reportError('pdfClient.sluoksniai', e); }
    let E = null; try { E = N.Norms ? (N.Norms.cached && N.Norms.cached.energy ? N.Norms.cached.energy(p) : N.Norms.energy(p)) : null; } catch (e) { N.reportError('pdfClient.energija', e); }
    const insN = (k) => (N.INSUL_TYPES && N.INSUL_TYPES[k] ? N.INSUL_TYPES[k].name : k || '');
    const U = (v) => (v ? ', U = ' + N.fmtN(v, 2) + ' W/m²K' : '');
    const win = p.openings.filter((o) => o.kind === 'window');
    const winA = win.reduce((s, o) => s + (o.w * o.h) / 1e4, 0);
    const frames = {}; win.forEach((o) => { const k = (N.WIN_FRAMES[o.frame] || N.WIN_FRAMES.pvc || {}).name || ''; if (k) frames[k] = (frames[k] || 0) + 1; });
    const heat = (N.HEATING || {})[(p.utilities || {}).heat || 'INZ-02'];
    const ut = p.utilities || {};
    const floors = {}; p.rooms.filter((r) => !N.isOutdoor(r)).forEach((r) => { const m = N.MAT[r.floor || (N.ROOM_TYPES[r.type] || {}).floor]; if (m) floors[m.short || m.name] = (floors[m.short || m.name] || 0) + N.Core.areas.roomNetArea(p, r); });
    const fl = Object.entries(floors).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k).join(', ');
    return [
      [t('Sienos'), [
        ((N.STRUCTURES || {})[ex.structure] || t('Keraminiai blokeliai')) + (I ? ', ' + insN(I.type) + ' ' + I.wall + ' cm' : '') + U(E && E.uWall),
        t('Fasadas') + ': ' + mat(ex.facade) + (ex.upper && N.MAT[ex.upper] ? ' + ' + mat(ex.upper) : ''),
      ]],
      [t('Stogas'), [
        (R.name || '') + (R.flat ? '' : ', ' + t('nuolydis') + ' ' + p.roof.pitch + '°') + (I ? ', ' + t('šiltinimas') + ' ' + I.roof + ' cm' : '') + U(E && E.uRoof),
        t('Danga') + ': ' + (R.flat ? (p.roof.type === 'green' ? t('žalias stogas') : t('bituminė / PVC membrana')) : mat(p.roof.cover)),
      ]],
      [t('Langai ir durys'), [
        win.length + ' ' + t('vnt.') + ', ' + N.fmtN(winA, 1) + ' m²' + (Object.keys(frames).length ? ' – ' + Object.keys(frames).join(', ') : ''),
        t('Lauko durys') + ': ' + p.openings.filter((o) => o.kind === 'door' && (N.DOOR_TYPES[o.type] || {}).ext).length + ' ' + t('vnt.'),
      ]],
      [t('Šildymas ir vėdinimas'), [
        heat ? heat.name : '–',
        ut.recup === false ? t('Natūralus vėdinimas') : t('Rekuperacinė vėdinimo sistema'),
        ...(E && E.cls ? [t('Energinė klasė') + ': ' + E.cls] : []),
      ]],
      [t('Apdaila'), [
        t('Grindys') + ': ' + (fl || '–'),
        t('Sienos ir lubos: dažytas tinkas / gipso kartonas; šlapios patalpos – plytelės'),
      ]],
      [t('Pamatai ir perdangos'), [
        ((N.FOUNDATIONS || {})[ex.foundation] || t('Juostiniai pamatai')) + (I ? ', ' + t('grindų šiltinimas') + ' ' + I.floor + ' cm' : ''),
        (N.SLABS || {})[ex.slabType] || t('Gelžbetoninė perdanga'),
      ]],
    ];
  }

  /* ---------- Dokumentas ---------- */
  N.exportClientPDF = async (p, view3d, opts = {}) => {
    const L = N._pdfLib;
    const tm = { start: performance.now() };
    await L.loadPdf();
    const { jsPDF } = window.jspdf;
    const A3 = opts.format === 'a3';
    const doc = new jsPDF({ unit: 'mm', format: A3 ? 'a3' : 'a4', orientation: 'landscape', compress: true });
    const W = A3 ? 420 : 297, H = A3 ? 297 : 210, K = W / 297, FK = A3 ? 1.22 : 1, M = 14 * K;
    let FN = 'helvetica', lt = L.ascii;
    try {
      const f = await L.loadFont();
      doc.addFileToVFS('WorkSans-Regular.ttf', f.reg); doc.addFont('WorkSans-Regular.ttf', 'WorkSans', 'normal');
      doc.addFileToVFS('WorkSans-Bold.ttf', f.bold); doc.addFont('WorkSans-Bold.ttf', 'WorkSans', 'bold');
      FN = 'WorkSans'; lt = L.uni;
    } catch (e) { console.warn('PDF šriftas', e); }
    const clean = (s) => lt(String(s).replace(/≈/g, '~').replace(/Ψ/g, 'psi').replace(/≤/g, '<=').replace(/·/g, '·'));
    const setF = (sz, bold, col) => { doc.setFont(FN, bold ? 'bold' : 'normal'); doc.setFontSize(sz * FK); if (col) doc.setTextColor(...col); };
    const T = (s, x, y, o) => doc.text(clean(s), x, y, o);
    const INK = [17, 19, 23], MUT = [93, 101, 115], BLUE = [35, 64, 255], ACC = [255, 90, 31], LINE = [222, 225, 230], SOFT = [244, 246, 250];
    const pro = N.Pro && N.Pro.on ? N.Pro : null;
    const cp = (v) => (pro && opts.offer !== 'cost' ? pro.client(v) : v);
    const brand = pro && pro.s.company ? pro.s.company : t('Namo konfigūratorius');
    const pname = p.name || t('Mano namas');
    const date = new Date().toLocaleDateString(N.LOCALE || 'lt-LT');
    const est = N.estimate(p);
    let A = null; try { A = N.Core.areas(p); } catch (e) { N.reportError('pdfClient.plotai', e); }
    const levels = p.levels.map((l) => l.idx).filter((i) => p.rooms.some((r) => r.level === i && !N.isOutdoor(r) && r.pts.length >= 3)).sort((a, b) => a - b);
    // T33: vienas kainos šaltinis – bazinė kaina (sąmata) + pavadinti priedai = statybos kaina; P50 / P90 – simuliacija (core/price-summary.js)
    const PS = N.Price ? N.Price.summary(p, pro && opts.offer !== 'cost' ? { est, cp } : { est }) : { base: cp(est.total), adds: [], addSum: 0, total: cp(est.total), p50: null, p90: null, unc: null };
    const E = (v) => N.Core.money(v, 'doc');
    const naud = A ? A.naud : est.net;
    const nRooms = p.rooms.filter((r) => !N.isOutdoor(r) && ['living', 'bedroom', 'kids', 'office'].includes(r.type)).length;
    const page = (title, sub) => {
      doc.addPage(A3 ? 'a3' : 'a4', 'landscape');
      setF(16, true, INK); T(title, M, 17 * K);
      if (sub) { setF(8.5, false, MUT); T(sub, M, 17 * K + 6 * FK); }
    };
    const imgCover = async (img, x, y, w, h, alias) => {
      const c = (await L.cropJpeg(img.url, w / h)) || img;
      doc.addImage(c.url, 'JPEG', x, y, w, h, alias, 'FAST');
    };

    // vizualizacijos
    const R = await renders(p, view3d, L, { w: A3 ? 1800 : 1600, h: A3 ? 1150 : 1000, frames: opts.frames, budget: opts.renderBudget || 18000 });
    tm.renders = performance.now() - tm.start;
    const hero = R.cover || R.day || R.golden || R.living;

    /* 1. Viršelis */
    doc.setFillColor(255, 255, 255); doc.rect(0, 0, W, H, 'F');
    const ch = H * 0.7;
    if (hero) await imgCover(hero, 0, 0, W, ch, 'cover');
    else { doc.setFillColor(...BLUE); doc.rect(0, 0, W, ch, 'F'); }
    doc.setFillColor(...ACC); doc.rect(M, ch + 9 * K, 6 * K, 2.2 * K, 'F');
    setF(9, true, MUT); T(brand.toUpperCase(), M + 9 * K, ch + 11 * K);
    setF(9, false, MUT); T(date, W - M, ch + 11 * K, { align: 'right' });
    // KRITIKA S49: pavadinimas per visą plotį (26 → 16 pt, ilgas – dvi eilutės), skaičiai – eilute žemiau (anksčiau nuo 112 mm toje pačioje eilutėje)
    setF(26, true, INK);
    const ft = L.fitTitle(doc, clean(pname), W - 2 * M, 26, 16, FK);
    let ty = ch + 22 * K;
    ft.lines.forEach((ln, i) => doc.text(ln, M, ty + i * ft.lh));
    ty += (ft.lines.length - 1) * ft.lh;
    setF(11, false, MUT); T(t('Namo pristatymas'), M, ty + 7 * FK);
    const kp = [[t('Naudingasis plotas'), N.fmtN(naud, 1) + ' m²'], [t('Kambariai'), String(nRooms)], [t('Aukštai'), String(levels.filter((l) => l >= 0).length)], [t('Statybos kaina'), E(PS.total)]];
    const kw = (W - 2 * M) / kp.length, ky = Math.min(H - 12 * K, ty + 17 * FK);
    kp.forEach(([a, b], i) => {
      const x = M + i * kw;
      setF(7.5, false, MUT); T(a.toUpperCase(), x, ky);
      setF(14, true, INK); T(b, x, ky + 7.5 * FK);
    });
    N.exportClientPDF.cover = { titlePt: ft.pt, lines: ft.lines.length, titleW: Math.max(...ft.lines.map((ln) => { setF(ft.pt, true); return doc.getTextWidth(ln); })), maxW: W - 2 * M, titleBottom: ty + 2 * K, kpiTop: ky - 3 * K, kpiBottom: ky + 7.5 * FK, pageH: H };

    /* 2–4. Vizualizacijos */
    // kliento šablonas: 2 vizualizacijos – lauko (diena) ir vidaus (svetainė); trūkstamą pakeičia auksinė valanda ar pjūvio vaizdas
    const vis = [[R.day, t('Vaizdas iš kiemo – diena')], [R.living, t('Svetainė') + (R.living && R.living.room && R.living.room !== t('Svetainė') ? ' – ' + R.living.room : '')], [R.golden, t('Auksinė valanda')], [R.sect, R.sect && R.sect.caption]].filter((v) => v[0]).slice(0, 2);
    const visImgs = [];
    vis.forEach(([img, cap], i) => {
      doc.addPage(A3 ? 'a3' : 'a4', 'landscape');
      // vaizdas per visą plotį, apačioje antraštė
      visImgs.push([img, H - 20 * K, 'vis' + i, doc.internal.getNumberOfPages()]);
      setF(13, true, INK); T(cap, M, H - 9 * K);
      setF(8.5, false, MUT); T(img === R.sect ? t('Pjūvis toje pačioje vietoje kaip brėžinyje; žmonių figūros – masteliui.') : t('Vizualizacija – informacinio pobūdžio, galutinės medžiagos ir spalvos derinamos.'), W - M, H - 9 * K, { align: 'right' });
    });

    for (const [img, bh, alias, pg] of visImgs) { doc.setPage(pg); await imgCover(img, 0, 0, W, bh, alias); }
    doc.setPage(doc.internal.getNumberOfPages());

    /* Planai (balti, su patalpų plotais) */
    const reserve = 3; // fasadai + plotų lentelė + specifikacija
    const planLv = levels.slice(0, Math.max(1, MAX_PAGES - doc.internal.getNumberOfPages() - reserve));
    for (const li of planLv) {
      const rooms = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3);
      const area = N.Core.areas.levelArea(p, li).bend;
      page(N.levelName(li), t('Bendrasis plotas {a} m², lubų aukštis {h} cm', { a: N.fmtN(area, 1), h: N.getLevel(p, li).height }));
      const pts = []; rooms.forEach((r) => r.pts.forEach((v) => pts.push(v)));
      const bb = N.G.bbox(pts), pad = 140;
      const vbW = bb.w + 2 * pad, vbH = bb.h + 2 * pad;
      const boxW = 196 * K, boxH = H - 36 * K;
      const k = Math.min(boxW / vbW, boxH / vbH);
      const pxW = Math.round(vbW * k * 6), pxH = Math.round(vbH * k * 6);
      const css = L.CSS + '.room{stroke:none;fill-opacity:.55}';
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bb.x0 - pad} ${bb.y0 - pad} ${vbW} ${vbH}" width="${pxW}" height="${pxH}"><rect x="${bb.x0 - pad}" y="${bb.y0 - pad}" width="${vbW}" height="${vbH}" fill="#fff"/><style>${css}</style>${N.drawLevel(p, li, { scale: (pxW / vbW) * 0.9 })}</svg>`;
      const png = await L.svgToPng(svg, pxW, pxH, 0.86);
      if (png) doc.addImage(png, 'JPEG', M, 27 * K + (boxH - vbH * k) / 2, vbW * k, vbH * k, undefined, 'FAST');
      // patalpų sąrašas
      let y = 34 * K;
      const lx = M + 206 * K;
      setF(9, true, INK); T(t('Patalpa'), lx, y); T('m²', W - M, y, { align: 'right' }); y += 2;
      doc.setDrawColor(...LINE); doc.setLineWidth(0.25); doc.line(lx, y, W - M, y); y += 4.6 * FK;
      const ra = (r) => N.Core.areas.roomArea(p, r);
      rooms.slice().sort((a, b) => ra(b) - ra(a)).forEach((r) => {
        if (y > H - 22 * K) return;
        const Tp = N.ROOM_TYPES[r.type] || {};
        doc.setFillColor(Tp.c || '#dddddd'); doc.rect(lx, y - 2.6 * FK, 2.6 * FK, 2.6 * FK, 'F');
        setF(9.5, false, INK);
        let nm = r.name || Tp.name || '';
        while (nm.length > 3 && doc.getTextWidth(clean(nm)) > W - M - lx - 18 * K) nm = nm.slice(0, -2) + '…';
        T(nm, lx + 4.5 * FK, y);
        T(N.fmtN(ra(r), 1), W - M, y, { align: 'right' });
        y += 5.6 * FK;
      });
      doc.line(lx, y - 3, W - M, y - 3);
      setF(9.5, true, INK); T(t('Iš viso'), lx + 4.5 * FK, y + 1.6); T(N.fmtN(area, 1), W - M, y + 1.6, { align: 'right' });
      setF(7.5, false, MUT); T(t('Brėžinys – informacinis, be mastelio.'), lx, H - 12 * K);
    }

    /* Fasadai: gatvės ir kiemo (spalvoti, su apdaila) */
    if (N.Drawings && N.Drawings.contentSVG) {
      let side = 'S';
      try { side = (N.Norms.siteReg(p).street || {}).side || 'S'; } catch (e) { /* pietūs */ }
      const opp = { S: 'N', N: 'S', E: 'W', W: 'E' }[side] || 'N';
      page(t('Fasadai'), t('Gatvės ir kiemo fasadai su apdaila ir spalvomis; brėžinys informacinis.'));
      const slots = [[side, t('Gatvės fasadas')], [opp, t('Kiemo fasadas')]], gw = (W - 2 * M - 10 * K) / 2, gh = H - 52 * K;
      for (let i = 0; i < 2; i++) {
        const [sd, cap] = slots[i];
        try {
          const r = elevSVG(p, sd, { S: 100, pxPerCm: 1, padMm: 2, color: true });
          const k = Math.min(gw / r.w, gh / r.h), w = r.w * k, h = r.h * k, x = M + i * (gw + 10 * K) + (gw - w) / 2, y = 30 * K + (gh - h) / 2;
          const png = await L.svgToPng(r.svg, Math.round(w * 6), Math.round(h * 6), 0.86);
          if (png) doc.addImage(png, 'JPEG', x, y, w, h, undefined, 'FAST');
        } catch (e) { console.warn('fasadas', e); }
        setF(10, true, INK); T(cap + ' – ' + (N.Drawings.sideName ? N.Drawings.sideName(sd) : sd).toLowerCase(), M + i * (gw + 10 * K), H - 16 * K);
      }
    }

    /* Plotų lentelė (STR 2.02.09 / RSV) */
    const AT = N.Core.areas.table;
    page(t('Plotai'), t('Pagal Lietuvos statybos techninių reglamentų sąvokas; šlaitinių lubų zona žemiau 1,6 m neįskaičiuojama.'));
    if (AT) {
      const tb = AT(p);
      const rows = tb.rows;
      const avail = H - 30 * K - 14 * K;
      let rh = 5.2 * FK, fs = 9;
      const twoCols = rows.length * rh > avail;
      const per = twoCols ? Math.ceil(rows.length / 2) : rows.length;
      if (per * rh > avail) { rh = avail / per; fs = Math.max(6.5, (9 * rh) / (5.2 * FK)); }
      const colW = twoCols ? (W - 2 * M - 10 * K) / 2 : Math.min(W - 2 * M, 180 * K);
      const drawCol = (list, x0) => {
        let y = 32 * K;
        setF(fs, true, MUT);
        T(t(tb.cols[0]), x0 + 1.5, y); T(t(tb.cols[1]), x0 + colW * 0.55, y); T(t('m²'), x0 + colW - 1.5, y, { align: 'right' });
        y += 2; doc.setDrawColor(...LINE); doc.line(x0, y, x0 + colW, y); y += rh;
        list.forEach((r) => {
          const bold = r.kind === 'level' || r.kind === 'sum' || r.kind === 'total';
          if (r.kind === 'level' || r.kind === 'total') { doc.setFillColor(...SOFT); doc.rect(x0, y - rh * 0.72, colW, rh, 'F'); }
          setF(fs, bold, r.kind === 'level' ? BLUE : INK);
          let nm = String(r.cells[0]);
          const ind = r.kind === 'room' || r.kind === 'out' ? 4 * K : 1.5;
          const maxW = (r.kind === 'sum' ? colW * 0.55 : colW * 0.53) - ind;
          while (nm.length > 3 && doc.getTextWidth(clean(nm)) > maxW) nm = nm.slice(0, -2) + '…';
          T(nm, x0 + ind, y);
          if (r.kind !== 'sum' && r.cells[1]) { setF(fs * 0.92, false, MUT); T(t(r.cells[1]), x0 + colW * 0.55, y); }
          setF(fs, bold, INK);
          if (r.cells[2]) T(r.cells[2], x0 + colW - 1.5, y, { align: 'right' });
          y += rh;
        });
      };
      drawCol(rows.slice(0, per), M);
      if (twoCols) drawCol(rows.slice(per), M + colW + 10 * K);
    } else {
      setF(10, false, INK); T(t('Naudingasis plotas') + ': ' + N.fmtN(naud, 1) + ' m²', M, 34 * K);
    }

    /* Specifikacija ir kaina */
    page(t('Trumpa specifikacija ir kaina'), t('Pagrindiniai sprendiniai; detalizuojama sutartyje ir darbo projekte.'));
    const S = spec(p);
    const sx = M, sw = W - 2 * M - 104 * K;
    let y = 33 * K;
    S.forEach(([g, lines]) => {
      setF(10, true, BLUE); T(g, sx, y);
      let yy = y;
      lines.forEach((ln) => {
        setF(9, false, INK);
        doc.splitTextToSize(clean(ln), sw - 52 * K).forEach((part) => { doc.text(part, sx + 52 * K, yy); yy += 4.6 * FK; });
      });
      y = Math.max(y + 4.6 * FK, yy) + 3 * K;
      doc.setDrawColor(...LINE); doc.line(sx, y - 4.5 * K, sx + sw, y - 4.5 * K);
    });
    // kainos blokas: statybos kaina = bazinė kaina + priedai (tie patys skaičiai kaip sąmatoje ir „Statybos“ skiltyje)
    const bx = W - M - 96 * K, by = 30 * K, bw = 96 * K, bh = 74 * K;
    doc.setFillColor(...BLUE); doc.roundedRect(bx, by, bw, bh, 2 * K, 2 * K, 'F');
    setF(9, false, [210, 218, 255]); T(t('Statybos kaina').toUpperCase() + ' · ' + t('su PVM'), bx + 7 * K, by + 11 * K); // TK-402: visos kainos su PVM – rašoma visada, ne tik statybininko režime
    setF(22, true, [255, 255, 255]); T(E(PS.total), bx + 7 * K, by + 24 * K);
    setF(8, false, [220, 226, 255]);
    const pn = [
      N.Price ? N.Price.eqText(PS) : '',
      PS.p50 != null ? t('Su rizikomis ({n} scenarijų):', { n: PS.n }) : '',
      PS.p50 != null ? 'P50 ' + E(PS.p50) + ' · P90 ' + E(PS.p90) : '',
      t('≈ {k} €/m² naudingojo ploto', { k: N.fmtN(Math.round(PS.total / Math.max(1, naud) / 10) * 10, 0) }),
      // trukmė – tas pats šaltinis kaip sąmatoje ir „Statybos“ skiltyje (Monte Karlo P50 / P90, simui.js)
      ((fc) => (fc ? t('Trukmė {d}', { d: N.durText(fc, true) }) : t('Trukmė ≈ {m} mėn.', { m: N.fmtMonths(est.stages.reduce((s, x) => s + x.days, 0) / 21) })))(N.buildForecast && N.buildForecast(p, est)),
    ].filter(Boolean);
    let py = by + 33 * K;
    pn.forEach((s) => doc.splitTextToSize(clean(s), bw - 12 * K).forEach((ln) => { doc.text(ln, bx + 7 * K, py); py += 4.6 * FK; }));
    setF(8, false, MUT);
    let ny = by + bh + 7 * K;
    const para = (s) => { doc.splitTextToSize(clean(s), bw).forEach((ln) => { doc.text(ln, bx, ny); ny += 4.2 * FK; }); ny += 1.2 * K; };
    if (PS.adds.length) para(t('Priedai pagal statybų grafiką (sąmatos etapas):') + ' ' + PS.adds.map((a) => (a.amount < 0 ? '− ' : '+ ') + a.name + ' ' + E(Math.abs(a.amount))).join('; ') + '.');
    if (N.Price && PS.unc) para(N.Price.uncText(PS) + '.');
    para(t('Kaina apima statybos darbus ir medžiagas iki pasirinktos baigtumo stadijos pagal dabartinius projekto pasirinkimus. Sklypo paruošimas, prisijungimai prie tinklų ir baldai įvertinami atskirai. Tiksli kaina – pagal sąmatą.'));

    // 3D peržiūros QR kodas (kai nuoroda žinoma), kitaip – vieta su paaiškinimu
    {
      const url = String(opts.viewerUrl || p.viewerUrl || '').trim();
      const qs = 34 * K, qy = Math.min(H - 12 * K - qs, Math.max(by + bh + 40 * K, ny + 3 * K));
      const qr = /^https?:\/\//i.test(url) && N.QR ? N.QR.svg(url, 600) : null;
      doc.setDrawColor(...LINE); doc.setLineWidth(0.3);
      if (qr) {
        const png = await L.svgToPng(qr, 600, 600, 0.95);
        if (png) doc.addImage(png, 'JPEG', bx, qy, qs, qs, 'qr', 'FAST');
      } else {
        doc.setFillColor(...SOFT); doc.roundedRect(bx, qy, qs, qs, 1.5 * K, 1.5 * K, 'FD');
        setF(18, true, LINE); T('QR', bx + qs / 2, qy + qs / 2 + 3 * K, { align: 'center' });
      }
      setF(9.5, true, INK); T(t('3D peržiūra'), bx + qs + 5 * K, qy + 5 * K);
      setF(8, false, MUT);
      doc.splitTextToSize(clean(qr ? t('Nuskenuokite kodą telefonu – atsidarys interaktyvi namo 3D peržiūra.') + ' ' + url : t('Nuorodos į 3D peržiūrą dar nėra: paskelbkite 3D peržiūrą ir įrašykite nuorodą PDF lange – čia atsiras QR kodas. 3D peržiūrą galima atsisiųsti ir kaip HTML failą (meniu → Atsisiųsti 3D peržiūrą).')), bw - qs - 5 * K).slice(0, 7).forEach((s2, i) => doc.text(s2, bx + qs + 5 * K, qy + 11 * K + i * 3.9 * FK));
      N.exportClientPDF.qr = { url: qr ? url : null, placeholder: !qr };
    }

    // poraštė
    const n = doc.internal.getNumberOfPages();
    for (let i = 2; i <= n; i++) {
      doc.setPage(i);
      setF(7.5, false, MUT);
      T(brand + ' · ' + pname + ' · ' + date, M, H - 4 * K);
      T(i + ' / ' + n, W - M, H - 4 * K, { align: 'right' });
    }
    tm.total = performance.now() - tm.start;
    N.exportClientPDF.last = { pages: n, ms: Math.round(tm.total), rendersMs: Math.round(tm.renders), frames: R.frames || null, vis: vis.length, qr: N.exportClientPDF.qr };
    return doc.output('blob');
  };
})();
