/* E3.4 (P, KELIONE 4): nuovaža į požeminį garažą – tiesi, su 90° posūkiu, lenkta, zigzagu; nuo −2 / −1 iki 1 aukšto (žemės paviršiaus).
   Modelis: p.ramps = [{ id, type: straight|turn90|curved|zigzag, fromLevel (−2|−1), toLevel (−1|0), pts, width,
     x, y (apačia – prie namo sienos išorės), dir (°, kryptis nuo namo), len, len2, side (1 dešinėn, −1 kairėn), rad, ang, legs }].
   pts – ašis nuo apačios (garažo vartų) iki viršaus; skaičiuojama iš parametrų (N.Nuovaza.path). Nuolydis = aukščių skirtumas / ašies ilgis.
   Taisyklės: nuolydis ≤ 15 % (rekomenduojama), ≤ 18 % – tik trumpoje atkarpoje su pereinamosiomis dalimis, daugiau – per statu;
   plotis ≥ 3,0 m. Sąmata – N.Core.takeoff.ext (iškasa APL-ZEM-01, atraminės sienutės PAM-08, plokštė NUO-01, latakas NUO-02;
   be kainos kodo – „Trūksta kainos“). 2D – N.PlanExt sluoksnis ir įrankis „Nuovaža“; 3D – parts3d/b3-nuovaza.js; skydelis – N.ItemPanel. */
(function () {
  const N = window.N;
  if (!N || !N.G) return;
  const G = N.G;
  const t = (s, v) => (N.t ? N.t(s, v) : s.replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m)));
  const esc = N.esc || ((s) => String(s));
  const f1 = (v, d = 1) => (N.fmtN ? N.fmtN(v, d) : String(Math.round(v * 10) / 10).replace('.', ','));
  const TYPES = { straight: 'Tiesi', turn90: 'Su 90° posūkiu', curved: 'Lenkta', zigzag: 'Zigzagu' };
  const SLOPE_OK = 0.15, SLOPE_MAX = 0.18, MIN_W = 300, WALL = 20, R_IN_MIN = 500;
  const rad = (d) => (d * Math.PI) / 180;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const unit = (v) => { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; };

  /** Aukšto grindų aukštis (cm); trūkstamo rūsio – numatytasis (250 + 30 cm kiekvienam). */
  function levelZ(p, idx) {
    if (idx >= 0 || N.getLevel(p, idx)) return N.levelZ(p, idx);
    let z = 0;
    for (let k = -1; k >= idx; k--) { const l = N.getLevel(p, k) || { height: 250, slab: 30 }; z -= l.height + (l.slab || 0); }
    return z;
  }
  const groundZ = (p, x, y) => (N.Terrain && N.Terrain.ground ? N.Terrain.ground(p, x, y) : -45);

  /** Ašis (cm) pagal tipą ir parametrus – nuo apačios (namo) į viršų. */
  function path(r) {
    const B = [r.x, r.y], a = rad(r.dir || 0), d = [Math.cos(a), Math.sin(a)], s = r.side === -1 ? -1 : 1;
    const q = [-d[1] * s, d[0] * s]; // posūkio kryptis
    const L = Math.max(100, r.len || 1500);
    const at = (o, v, k) => [o[0] + v[0] * k, o[1] + v[1] * k];
    if (r.type === 'turn90') { const P1 = at(B, d, L); return [B, P1, at(P1, q, Math.max(100, r.len2 || L))]; }
    if (r.type === 'curved') {
      const R = Math.max(300, r.rad || 1000), th = rad(Math.min(270, Math.max(20, r.ang || 90)));
      const C = at(B, q, R), n = Math.max(4, Math.ceil(th / rad(5))), out = [];
      for (let i = 0; i <= n; i++) { const tt = (th * i) / n; out.push([C[0] + R * (-q[0] * Math.cos(tt) + d[0] * Math.sin(tt)), C[1] + R * (-q[1] * Math.cos(tt) + d[1] * Math.sin(tt))]); }
      return out;
    }
    if (r.type === 'zigzag') {
      const n = Math.max(2, Math.min(6, Math.round(r.legs || 2))), off = (r.width || MIN_W) + 2 * WALL + 20, out = [B];
      let cur = B;
      for (let i = 0; i < n; i++) {
        cur = at(cur, d, (i % 2 ? -1 : 1) * L); out.push(cur);
        if (i < n - 1) { cur = at(cur, q, off); out.push(cur); }
      }
      return out;
    }
    return [B, at(B, d, L)];
  }
  const length = (pts) => pts.reduce((s, v, i) => (i ? s + G.dist(pts[i - 1], v) : 0), 0);
  /** Lygiagreti linija atstumu h (kairė +, dešinė −), kampuose – sandūra. */
  function offset(pts, h) {
    const n = pts.length, out = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[Math.min(n - 1, i + 1)];
      let t1 = unit(sub(b, a)), t2 = unit(sub(c, b));
      if (i === 0) t1 = t2;
      if (i === n - 1) t2 = t1;
      const n1 = [-t1[1], t1[0]], n2 = [-t2[1], t2[0]];
      const m = unit([n1[0] + n2[0], n1[1] + n2[1]]), k = Math.max(0.35, m[0] * n1[0] + m[1] * n1[1]);
      out.push([b[0] + (m[0] * h) / k, b[1] + (m[1] * h) / k]);
    }
    return out;
  }
  /** Aukščiai: apačia – rūsio grindys, viršus – žemės paviršius (į 1 aukštą) arba aukšto grindys. */
  function profile(p, r) {
    const pts = r.pts && r.pts.length >= 2 ? r.pts : path(r);
    const L = length(pts), top = pts[pts.length - 1];
    const zBot = levelZ(p, r.fromLevel), zTop = r.inside || r.toLevel < 0 ? levelZ(p, r.toLevel) : groundZ(p, top[0], top[1]);
    const drop = zTop - zBot;
    return { pts, L, zBot, zTop, drop, slope: L > 0 ? drop / L : 0, need: Math.ceil(drop / SLOPE_OK / 10) * 10 };
  }
  /** z (cm) ašies taške i. */
  function zAlong(pr) {
    let s = 0;
    return pr.pts.map((v, i) => { if (i) s += G.dist(pr.pts[i - 1], v); return pr.zBot + (pr.drop * s) / (pr.L || 1); });
  }
  const levelName = (i) => (i >= 0 ? (N.levelName ? N.levelName(i) : i + 1 + ' aukštas') : N.levelName ? N.levelName(i) : 'Rūsys ' + i);
  /** Patikra: [{ lvl: 'err' | 'warn', msg }] + profilis. */
  function check(p, r) {
    const pr = profile(p, r), out = [];
    const pc = pr.slope * 100;
    if (pr.slope > SLOPE_MAX) out.push({ lvl: 'err', k: 'slope', msg: t('Per statu: nuolydis {s} % (leidžiama iki 18 %, rekomenduojama ≤ 15 %). Reikia ≥ {l} m ilgio – pailginkite nuovažą arba rinkitės lenktą ar zigzago tipą.', { s: f1(pc), l: f1(pr.need / 100) }) });
    else if (pr.slope > SLOPE_OK) out.push({ lvl: 'warn', k: 'slope', msg: t('Nuolydis {s} % – didesnis nei rekomenduojami 15 %. Iki 18 % leidžiama tik su švelnesnėmis pereinamosiomis dalimis viršuje ir apačioje.', { s: f1(pc) }) });
    if ((r.width || 0) < MIN_W) out.push({ lvl: 'err', k: 'width', msg: t('Plotis {w} m – per siaura: automobiliui reikia ≥ 3,0 m.', { w: f1(r.width / 100, 2) }) });
    if (r.type === 'curved' && (r.rad || 0) - r.width / 2 < R_IN_MIN) out.push({ lvl: 'warn', k: 'radius', msg: t('Vidinis lenkimo spindulys {r} m – rekomenduojama ≥ 5 m (prielaida – tikslinama).', { r: f1(((r.rad || 0) - r.width / 2) / 100) }) });
    const plot = N.sitePolygon ? N.sitePolygon(p) : null;
    if (!r.inside && plot && plot.length >= 3 && pr.pts.some((v) => !G.inPoly(v, plot))) out.push({ lvl: 'warn', k: 'site', msg: t('Nuovaža išeina už sklypo ribų – pasukite ją (kryptis) arba rinkitės kitą tipą.') });
    if (pr.drop <= 0) out.push({ lvl: 'err', k: 'drop', msg: t('Viršus ne aukščiau už apačią – patikrinkite aukštus.') });
    if (r.inside && !N.getLevel(p, r.toLevel)) out.push({ lvl: 'warn', k: 'level', msg: t('{l} dar nėra.', { l: levelName(r.toLevel) }) });
    if (r.inside && pr.pts.some((v) => !N.levelPolys(p, r.fromLevel).some((q) => G.inPoly(v, q)))) out.push({ lvl: 'warn', k: 'inside', msg: t('Vidinė nuovaža išeina už apatinio aukšto ribų – pasukite ją arba pakeiskite vietą.') });
    if (!N.getLevel(p, r.fromLevel)) out.push({ lvl: 'warn', k: 'level', msg: t('{l} dar nėra – spauskite „Sukurti požeminį garažą“.', { l: levelName(r.fromLevel) }) });
    else if (!p.rooms.some((q) => q.level === r.fromLevel && (N.ROOM_TYPES[q.type] || {}).garage)) out.push({ lvl: 'warn', k: 'garage', msg: t('{l}: garažo dar nėra – spauskite „Sukurti požeminį garažą“.', { l: levelName(r.fromLevel) }) });
    return { pr, issues: out };
  }
  /** Numatytieji tipo parametrai, kad nuolydis būtų ~14 %. */
  function fit(p, r, slope = 0.14) {
    const pr = profile(p, Object.assign({}, r, { pts: [[r.x, r.y], [r.x + 100, r.y]] }));
    const need = Math.max(300, Math.ceil(pr.drop / slope / 50) * 50);
    if (r.type === 'straight') r.len = need;
    else if (r.type === 'turn90') { r.len = Math.ceil(need / 100) * 50; r.len2 = Math.max(100, need - r.len); }
    else if (r.type === 'curved') { r.ang = r.ang || 90; r.rad = Math.max(700, Math.ceil(need / rad(r.ang) / 10) * 10); if (r.rad * rad(r.ang) < need) r.ang = Math.min(270, Math.ceil((need / r.rad) * 180 / Math.PI)); }
    else if (r.type === 'zigzag') { r.legs = r.legs || 2; const off = (r.width || MIN_W) + 2 * WALL + 20; r.len = Math.max(400, Math.ceil((need - off * (r.legs - 1)) / r.legs / 10) * 10); }
    r.pts = round(path(r));
    return r;
  }
  const round = (pts) => pts.map((v) => [Math.round(v[0]), Math.round(v[1])]);
  /** Nauja nuovaža: apačia B prie namo, kryptis dir (°). */
  function make(p, o) {
    const r = { id: N.uid('rmp'), type: TYPES[o.type] ? o.type : 'straight', fromLevel: o.fromLevel || -1, toLevel: o.toLevel != null ? o.toLevel : 0, width: o.width || MIN_W, x: Math.round(o.x), y: Math.round(o.y), dir: Math.round(o.dir || 0), side: o.side || 1 };
    if (o.inside) { r.inside = true; r.type = 'straight'; }
    return fit(p, r, o.slope || 0.14);
  }
  /** Kritika 31 L7: lauko nuovaža – tik prie namo ir sklype. Grąžina priežastį (tekstas) arba null. Vidinė – netikrinama. */
  function placeErr(p, r) {
    if (!r || r.inside) return null;
    const pts = r.pts && r.pts.length >= 2 ? r.pts : path(r);
    if (!pts || pts.length < 2 || !pts.every((v) => isFinite(v[0]) && isFinite(v[1]))) return t('Nuovažos padėtis netinkama.');
    const ins = (li) => p.rooms.filter((q) => q.level === li && !N.isOutdoor(q) && q.pts && q.pts.length >= 3).map((q) => q.pts);
    const house = ins(0).concat(ins(r.fromLevel)), foot = [r.x, r.y];
    const near = house.some((P) => G.inPoly(foot, P) || P.some((a, i) => G.proj(a, P[(i + 1) % P.length], foot).d <= 150));
    if (!house.length || !near) return t('Nuovaža statoma tik prie namo – spustelėkite ties namo išorine siena (ten bus garažo vartai).');
    const plot = N.sitePolygon ? N.sitePolygon(p) : null;
    if (plot && plot.length >= 3 && pts.some((v) => !G.inPoly(v, plot))) return t('Nuovaža išeitų už sklypo ribų – rinkitės kitą sieną, kryptį ar tipą (zigzagas – trumpesnis).');
    let s = 0;
    for (let i = 1; i < pts.length; i++) { // nuo 1 m nuo vartų ašis neina per 1 aukšto patalpas
      const a = pts[i - 1], b = pts[i], L = G.dist(a, b);
      for (let k = 0; k <= Math.ceil(L / 50); k++) {
        const d = s + Math.min(L, k * 50);
        if (d < 100) continue;
        const q = [a[0] + ((b[0] - a[0]) * Math.min(L, k * 50)) / (L || 1), a[1] + ((b[1] - a[1]) * Math.min(L, k * 50)) / (L || 1)];
        if (ins(0).some((P) => G.inPoly(q, P))) return t('Nuovaža eitų per namą – spustelėkite ties išorine siena, kad ji eitų į kiemą.');
      }
      s += L;
    }
    return null;
  }
  const ramp = (p, id) => (p.ramps || []).find((r) => r.id === id) || null;
  const regen = (r) => { if (r.x != null) r.pts = round(path(r)); return r; };

  /** Vieta pagal paspaudimą: artimiausia išorinė siena (aukšte li arba rūsyje) → apačia jos išorėje, kryptis nuo namo. */
  function placeAt(p, li, w, from) {
    let best = null;
    for (const lv of [li, from, 0]) {
      if (!N.getLevel(p, lv) || best) continue;
      const g = N.levelGeom(p, lv);
      for (const wl of g.walls) {
        if (!wl.ext || wl.kind === 'fence' || wl.kind === 'rail') continue;
        const pr = G.proj(wl.a, wl.b, w);
        if (pr.t < 0 || pr.t > 1 || pr.d > 150 || (best && pr.d >= best.d)) continue;
        best = { d: pr.d, wl, t: pr.t, lv };
      }
    }
    if (!best) return { x: w[0], y: w[1], dir: 90, wall: null };
    const { wl } = best, L = G.dist(wl.a, wl.b), u = [(wl.b[0] - wl.a[0]) / L, (wl.b[1] - wl.a[1]) / L];
    let n = [-u[1], u[0]];
    const foot = [wl.a[0] + u[0] * L * best.t, wl.a[1] + u[1] * L * best.t];
    const rooms = N.levelGeom(p, best.lv).rooms, probe = [foot[0] + n[0] * (wl.t / 2 + 20), foot[1] + n[1] * (wl.t / 2 + 20)];
    if (rooms.some((r) => G.inPoly(probe, r.pts))) n = [-n[0], -n[1]];
    return { x: foot[0] + n[0] * (wl.t / 2), y: foot[1] + n[1] * (wl.t / 2), dir: (Math.atan2(n[1], n[0]) * 180) / Math.PI, wall: wl, axis: foot };
  }

  /** Požeminis garažas: rūsio aukštai, garažo patalpa prie nuovažos apačios ir vartai į nuovažą. Grąžina pranešimą. */
  function ensureGarage(p, r) {
    const from = r.fromLevel, msgs = [];
    for (let k = -1; k >= from; k--) if (!N.getLevel(p, k)) { p.levels.push({ idx: k, height: 250, slab: 30 }); msgs.push(t('pridėtas aukštas „{l}“', { l: levelName(k) })); }
    N.sortLevels(p);
    const a = rad(r.dir || 0), d = [Math.cos(a), Math.sin(a)], u = [-d[1], d[0]];
    const tW = (p.settings && p.settings.extWall) || 40;
    const A = [r.x - d[0] * tW / 2, r.y - d[1] * tW / 2];
    const has = p.rooms.find((q) => q.level === from && (N.ROOM_TYPES[q.type] || {}).garage);
    if (!has) {
      const half = Math.max(300, r.width / 2 + 100);
      const rect = [[A[0] + u[0] * half, A[1] + u[1] * half], [A[0] - u[0] * half, A[1] - u[1] * half], [A[0] - u[0] * half - d[0] * 600, A[1] - u[1] * half - d[1] * 600], [A[0] + u[0] * half - d[0] * 600, A[1] + u[1] * half - d[1] * 600]].map((v) => [Math.round(v[0]), Math.round(v[1])]);
      const others = p.rooms.filter((q) => q.level === from && !N.isOutdoor(q) && q.pts.length >= 3);
      const c = G.centroid(rect);
      const clash = others.some((q) => G.inPoly(c, q.pts) || rect.some((v) => G.inPoly(v, q.pts)) || q.pts.some((v) => G.inPoly(v, rect)));
      if (clash) msgs.push(t('garažo patalpą nubraižykite patys – vieta užimta'));
      else {
        const names = p.rooms.filter((q) => q.level === from).map((q) => q.name);
        p.rooms.push({ id: N.uid('r'), level: from, type: 'garage', name: names.includes('Garažas') ? 'Garažas 2' : 'Garažas', pts: G.area(rect) > 0 ? rect : rect.reverse() });
        msgs.push(t('sukurtas požeminis garažas 6 × {w} m', { w: f1((2 * half) / 100) }));
      }
    }
    p._rev = (p._rev || 0) + 1;
    const g = N.levelGeom(p, from);
    const near = g.openings.some((x) => x.o.kind === 'door' && G.dist([x.o.x, x.o.y], A) < Math.max(150, r.width / 2));
    if (!near) {
      const wl = g.walls.filter((w) => w.ext).map((w) => ({ w, pr: G.proj(w.a, w.b, A) })).filter((x) => x.pr.t >= 0 && x.pr.t <= 1 && x.pr.d < 30).sort((x, y) => x.pr.d - y.pr.d)[0];
      if (wl) {
        const L = G.dist(wl.w.a, wl.w.b), dt = N.DOOR_TYPES.garage || { w: 250, h: 210 };
        const foot = [wl.w.a[0] + (wl.w.b[0] - wl.w.a[0]) * wl.pr.t, wl.w.a[1] + (wl.w.b[1] - wl.w.a[1]) * wl.pr.t];
        p.openings.push({ id: N.uid('o'), level: from, kind: 'door', type: 'garage', x: Math.round(foot[0]), y: Math.round(foot[1]), w: Math.min(dt.w, r.width - 40, L - 20), h: dt.h, sill: 0, hinge: 'l', flip: false, color: '#2f3338', handle: 'lever' });
        msgs.push(t('įdėti garažo vartai į nuovažą'));
      } else msgs.push(t('garažo vartų vietos nerasta – įdėkite duris rūsio sienoje prie nuovažos'));
    }
    return msgs;
  }

  /* ---------- Vidinė nuovaža tarp aukštų (etalonas 57273HA): p.ramps[] su inside: true, tiesi, iš aukšto L−1 į L ---------- */
  const HEAD = 210; // laisvas aukštis virš nuovažos, cm
  /** Perdangos anga virš vidinės nuovažos: ta ašies dalis, kur iki perdangos apačios < 2,1 m (kaip laiptų anga). */
  function holeOf(p, r) {
    if (!r.inside) return null;
    const pr = profile(p, r), pts = pr.pts;
    if (pts.length < 2 || !(pr.L > 0) || !(pr.drop > 0)) return null;
    const lv = N.getLevel(p, r.fromLevel) || {}, f0 = Math.max(0, 1 - ((lv.slab || 30) + HEAD) / pr.drop);
    const A = pts[0], B = pts[pts.length - 1], d = unit(sub(B, A)), n = [-d[1], d[0]], h = r.width / 2 + 10;
    const S = [A[0] + (B[0] - A[0]) * f0, A[1] + (B[1] - A[1]) * f0];
    return [[S[0] + n[0] * h, S[1] + n[1] * h], [B[0] + n[0] * h, B[1] + n[1] * h], [B[0] - n[0] * h, B[1] - n[1] * h], [S[0] - n[0] * h, S[1] - n[1] * h]].map((v) => [Math.round(v[0]), Math.round(v[1])]);
  }
  /** Angos perdangoje virš aukšto li (vidinės nuovažos, kurių apačia aukšte li). */
  const holes = (p, li) => (p.ramps || []).filter((r) => r.inside && r.fromLevel === li).map((r) => holeOf(p, r)).filter(Boolean);
  /** Sutherland–Hodgman: subj apkarpomas iškiliu clip. */
  function clip(subj, cl) {
    const s0 = G.area(cl) > 0 ? 1 : -1;
    let out = subj.slice();
    for (let i = 0; i < cl.length && out.length; i++) {
      const a = cl[i], b = cl[(i + 1) % cl.length], inp = out; out = [];
      const side = (v) => s0 * ((b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0])) >= 0;
      const X = (u, v) => { const du = [v[0] - u[0], v[1] - u[1]], e = [b[0] - a[0], b[1] - a[1]], den = du[0] * e[1] - du[1] * e[0]; const k = den ? ((a[0] - u[0]) * e[1] - (a[1] - u[1]) * e[0]) / den : 0; return [u[0] + du[0] * k, u[1] + du[1] * k]; };
      for (let j = 0; j < inp.length; j++) { const P1 = inp[j], P2 = inp[(j + 1) % inp.length], i1 = side(P1), i2 = side(P2); if (i1) out.push(P1); if (i1 !== i2) out.push(X(P1, P2)); }
    }
    return out;
  }
  /** Angų dalys patalpos kontūre poly (3D grindims ir perdangai). */
  const holesIn = (p, li, poly) => holes(p, li).map((h) => clip(poly, h)).filter((c) => c.length >= 3 && G.absArea(c) > 100);
  /** Vidinė nuovaža spustelėjus ant garažo aukšte li: viršus – spustelėjimo vieta, apačia – aukšte li−1 (garaže, jei telpa). */
  function makeInside(p, li, w, width) {
    const from = li - 1, up = p.rooms.find((q) => q.level === li && (N.ROOM_TYPES[q.type] || {}).garage && G.inPoly(w, q.pts));
    if (!up) return { err: t('Vidinei nuovažai spustelėkite ant garažo patalpos (aukšte, į kurį ji kyla).') };
    if (!N.getLevel(p, from)) return { err: t('Po šiuo aukštu aukšto nėra – vidinė nuovaža veda į žemesnį aukštą.') };
    const polys = N.levelPolys(p, from), gar = p.rooms.filter((q) => q.level === from && (N.ROOM_TYPES[q.type] || {}).garage);
    const inAll = (pts, set) => pts.every((v) => set.some((q) => G.inPoly(v, q)));
    let best = null;
    for (const slope of [0.14, 0.15, 0.17, 0.18]) {
      for (const dir of [0, 90, 180, 270]) {
        const r = make(p, { inside: true, type: 'straight', fromLevel: from, toLevel: li, width, x: w[0], y: w[1], dir, slope });
        const a = rad(dir); r.x = Math.round(w[0] - Math.cos(a) * r.len); r.y = Math.round(w[1] - Math.sin(a) * r.len); regen(r);
        const ax = path(r), sc = (inAll(ax, gar.map((q) => q.pts)) ? 2 : 0) + (inAll(ax, polys) ? 1 : 0);
        if (!best || sc > best.sc) best = { r, sc };
      }
      if (best && best.sc >= 2) break;
    }
    return { r: best.r, fits: best.sc >= 1 };
  }

  /* ---------- sąmata (core/takeoff.js ext) ---------- */
  function takeoffLines(p, X, add) {
    (p.ramps || []).forEach((r) => {
      const pr = profile(p, r);
      if (!(pr.L > 0) || !(pr.drop > 0)) return;
      const B = (f) => ({ f, el: [{ k: 'ramp', id: r.id }] });
      const L = pr.L / 100, w = r.width / 100, dm = pr.drop / 100, avg = dm / 2, nm = t('Nuovaža') + ' (' + t(TYPES[r.type] || TYPES.straight).toLowerCase() + ')';
      const exc = +(L * (w + 2 * 0.2 + 2 * 0.5) * (avg + 0.35)).toFixed(1);
      const wallA = +(2 * L * (avg + 0.3 + 0.1)).toFixed(1);
      const lv = r.fromLevel;
      if (r.inside) { // vidinė: tik gelžbetoninė plokštė (perdangos anga – kaip laiptų, iš perdangos ploto atimama)
        add('found', 'NUO-01', +(L * w).toFixed(1), { name: t('Vidinė nuovaža (tarp aukštų)') + ': ' + t('gelžbetoninė plokštė (šiurkštinta)'), unit: 'm²', level: lv, b: B(`ilgis ${f1(L)} m × plotis ${f1(w, 2)} m`) });
        return;
      }
      add('found', 'APL-ZEM-01', exc, { name: nm + ': ' + t('iškasa ir grunto išvežimas'), level: lv, b: B(`ilgis ${f1(L)} m × (plotis ${f1(w, 2)} + 2 × 0,2 sienutės + 2 × 0,5 darbo zona) m × (vid. gylis ${f1(avg, 2)} + 0,35 pagrindas) m`) });
      add('found', 'PAM-08', wallA, { name: nm + ': ' + t('atraminės gelžbetonio sienutės'), level: lv, b: B(`2 sienutės × ilgis ${f1(L)} m × (vid. gylis ${f1(avg, 2)} + 0,3 pamatas + 0,1 virš žemės) m`) });
      add('found', 'NUO-01', +(L * w).toFixed(1), { name: nm + ': ' + t('gelžbetoninė plokštė (šiurkštinta)'), unit: 'm²', level: lv, b: B(`ilgis ${f1(L)} m × plotis ${f1(w, 2)} m`) });
      add('found', 'NUO-02', +w.toFixed(2), { name: nm + ': ' + t('lietaus latakas su grotelėmis apačioje'), unit: 'm', level: lv, b: B(`nuovažos plotis ${f1(w, 2)} m`) });
    });
  }
  if (N.Core && N.Core.takeoff && N.Core.takeoff.ext) N.Core.takeoff.ext(takeoffLines);

  const API = (N.Nuovaza = { placeErr, TYPES, SLOPE_OK, SLOPE_MAX, MIN_W, WALL, path, length, offset, profile, zAlong, check, fit, make, regen, ramp, placeAt, ensureGarage, takeoffLines, levelZ, groundZ, holeOf, holes, holesIn, makeInside });

  /* ================= Sąsaja (tik naršyklėje su N.App) ================= */
  const A = N.App;
  if (!A || !N.PlanExt || !N.PlanExt.tool) return;
  const opt = (API.opt = { type: 'straight', fromLevel: -1, width: MIN_W, garage: true, inside: false });
  const P = (v) => v.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');
  const isSel = (r) => A.sel && A.sel.kind === 'ramp' && A.sel.id === r.id;

  /** Plano SVG vienai nuovažai (pasaulio koordinatės, cm). */
  function svgRamp(p, r, li, s, o = {}) {
    const ck = check(p, r), pr = ck.pr, pts = pr.pts, h = r.width / 2;
    if (pts.length < 2) return '';
    const under = li !== r.toLevel || li < 0;
    const L1 = offset(pts, h), R1 = offset(pts, -h), L2 = offset(pts, h + WALL), R2 = offset(pts, -h - WALL);
    const bad = ck.issues.some((x) => x.lvl === 'err' && (x.k === 'slope' || x.k === 'width'));
    const sel = isSel(r), px = (v) => (v / s).toFixed(2);
    const col = bad ? '#c0392b' : sel ? 'var(--accent,#2b6cb0)' : '#5d5a54';
    let g = `<g data-k="x" data-kind="ramp" data-id="${esc(r.id)}" class="ramp${sel ? ' selx' : ''}"${o.ghost ? ' opacity="0.55" style="pointer-events:none"' : ''}>`;
    g += `<polygon points="${P(L2.concat(R2.slice().reverse()))}" fill="#a8a49b" fill-opacity="${under ? 0.25 : 0.9}" stroke="${col}" stroke-width="${px(sel ? 2.5 : 1.2)}"${under ? ` stroke-dasharray="${px(6)} ${px(4)}"` : ''}/>`;
    g += `<polygon points="${P(L1.concat(R1.slice().reverse()))}" fill="#dedad2" fill-opacity="${under ? 0.35 : 0.95}" stroke="${col}" stroke-width="${px(1)}"${under ? ` stroke-dasharray="${px(6)} ${px(4)}"` : ''}/>`;
    // rodyklės žemyn (link garažo): kas ~1,5 m
    let acc = 0, next = 150;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], Ls = G.dist(a, b), d = unit(sub(a, b)), q = [-d[1], d[0]];
      while (next <= acc + Ls) {
        const k = (next - acc) / Ls, c = [b[0] + (a[0] - b[0]) * (1 - k), b[1] + (a[1] - b[1]) * (1 - k)];
        const w2 = Math.min(h * 0.55, 90);
        g += `<path d="M${(c[0] + q[0] * w2 - d[0] * 35).toFixed(1)} ${(c[1] + q[1] * w2 - d[1] * 35).toFixed(1)}L${c[0].toFixed(1)} ${c[1].toFixed(1)}L${(c[0] - q[0] * w2 - d[0] * 35).toFixed(1)} ${(c[1] - q[1] * w2 - d[1] * 35).toFixed(1)}" fill="none" stroke="${col}" stroke-width="${px(1.4)}" stroke-linecap="round"/>`;
        next += 150;
      }
      acc += Ls;
    }
    // apačia (vartai) – stora linija
    g += `<line x1="${L1[0][0].toFixed(1)}" y1="${L1[0][1].toFixed(1)}" x2="${R1[0][0].toFixed(1)}" y2="${R1[0][1].toFixed(1)}" stroke="${col}" stroke-width="${px(3)}"/>`;
    // užrašas ašies viduryje
    let half = pr.L / 2, mid = pts[0];
    for (let i = 1; i < pts.length; i++) { const Ls = G.dist(pts[i - 1], pts[i]); if (half <= Ls) { const k = half / Ls; mid = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]; break; } half -= Ls; }
    const lab = t('Nuovaža') + ' ' + f1(pr.slope * 100) + ' %' + (sel ? ' · ' + f1(pr.L / 100) + ' × ' + f1(r.width / 100, 2) + ' m' : '');
    g += `<text x="${mid[0].toFixed(1)}" y="${mid[1].toFixed(1)}" font-size="${px(12)}" text-anchor="middle" dominant-baseline="middle" fill="${bad ? '#a5281b' : '#2d2b28'}" stroke="#fff" stroke-width="${px(3)}" paint-order="stroke" style="pointer-events:none;font-weight:600">${esc(lab)}</text>`;
    return g + '</g>';
  }
  N.PlanExt.layer('nuovaza', (plan, p, li, s) => {
    if (!p.ramps || !p.ramps.length) return '';
    return p.ramps.filter((r) => li >= r.fromLevel && li <= Math.max(0, r.toLevel)).map((r) => svgRamp(p, r, li, s)).join('');
  });

  const IC = '<path d="M3 18h18"/><path d="M3 18L19 8v10"/><path d="M8 15l4-2.5M12 12.6l4-2.5" stroke-dasharray="2 2"/>';
  N.PlanExt.tool('ramp', {
    name: t('Nuovaža'), ic: IC, after: 'stairs',
    panel(app) {
      const chip = (on, attr, v, tx) => `<button class="chip${on ? ' on' : ''}" data-nz="${attr}" data-v="${v}">${esc(t(tx))}</button>`;
      return `<div><h2>${esc(t('Įrankis'))}</h2><h3>${esc(t('Nuovaža į požeminį garažą'))}</h3><p class="mu">${esc(t('Spustelėkite plane ties namo išorine siena, kur bus garažo vartai – nuovaža nusities nuo namo į kiemą. Matmenis vėliau keisite skaičiais skydelyje.'))}</p></div>` +
        `<div><h2>${esc(t('Vieta'))}</h2><div class="chips">${chip(!opt.inside, 'in', 0, 'Lauke (į požeminį garažą)')}${chip(opt.inside, 'in', 1, 'Vidinė (tarp aukštų)')}</div>${opt.inside ? `<p class="mu nz-in-help">${esc(t('Spustelėkite ant garažo patalpos – nuovaža nusileis iš šio aukšto į žemesnį, perdangoje bus anga.'))}</p>` : ''}</div>` +
        `<div><h2>${esc(t('Tipas'))}</h2><div class="chips">${Object.keys(TYPES).map((k) => chip(opt.type === k, 'type', k, TYPES[k])).join('')}</div></div>` +
        `<div><h2>${esc(t('Nuo aukšto'))}</h2><div class="chips">${[-1, -2].map((k) => chip(opt.fromLevel === k, 'from', k, levelName(k))).join('')}</div><p class="mu">${esc(t('Viršus – žemės paviršius prie 1 aukšto.'))}</p></div>` +
        `<label class="f">${esc(t('Plotis, m'))}<input id="nz-tw" type="text" inputmode="decimal" value="${f1(opt.width / 100, 2)}"></label>` +
        `<label class="f" style="flex-direction:row;gap:8px;align-items:center"><input id="nz-tg" type="checkbox"${opt.garage ? ' checked' : ''}> ${esc(t('Sukurti požeminį garažą su vartais, jei jo nėra'))}</label>` +
        `<div class="row"><button class="btn" data-act="tool-select">${esc(t('Baigti (Esc)'))}</button></div>`;
    },
    down(plan, w) {
      const app = plan.app, p = app.p;
      if (app.locked) return app.lockedToast();
      if (opt.inside) {
        const res = makeInside(p, plan.li, w, opt.width);
        if (res.err) return app.toast(res.err);
        (p.ramps = p.ramps || []).push(res.r);
        app.commit(); app.setTool('select'); app.select({ kind: 'ramp', id: res.r.id, level: plan.li });
        const c2 = check(p, res.r);
        return app.toast(t('Vidinė nuovaža: {l} m, nuolydis {s} %', { l: f1(c2.pr.L / 100), s: f1(c2.pr.slope * 100) }) + (res.fits ? '' : ' – ' + t('netelpa žemesniame aukšte, pasukite ją skydelyje')) + '.');
      }
      const pl = placeAt(p, plan.li, w, opt.fromLevel);
      const r = make(p, { type: opt.type, fromLevel: opt.fromLevel, width: opt.width, x: pl.x, y: pl.y, dir: pl.dir });
      { const er = placeErr(p, r); if (er) return app.toast(er); } // kritika 31 L7: tik prie namo ir sklype
      (p.ramps = p.ramps || []).push(r);
      const msgs = opt.garage ? ensureGarage(p, r) : [];
      app.commit();
      app.setTool('select');
      app.select({ kind: 'ramp', id: r.id, level: plan.li });
      const ck = check(p, r);
      app.toast(t('Nuovaža: {l} m, nuolydis {s} %', { l: f1(ck.pr.L / 100), s: f1(ck.pr.slope * 100) }) + (msgs.length ? ' – ' + msgs.join('; ') : '') + '.');
    },
    preview(plan, p, li, s) {
      if (opt.inside) { const res = makeInside(p, li, plan.cursor, opt.width); return res.r ? svgRamp(p, res.r, li, s, { ghost: true }) : ''; }
      const pl = placeAt(p, li, plan.cursor, opt.fromLevel);
      const r = make(p, { type: opt.type, fromLevel: opt.fromLevel, width: opt.width, x: pl.x, y: pl.y, dir: pl.dir });
      return svgRamp(p, r, 0, s, { ghost: true });
    },
  });

  /* ---------- įrankio skydelio įvykiai ---------- */
  const wrap = (obj, name, fn) => { const o = obj[name]; if (typeof o !== 'function') return; obj[name] = function (...a) { return fn.call(this, o, ...a); }; };
  const parseM = (v) => { const x = parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); return isFinite(x) ? x : null; };
  wrap(A, 'panelClick', function (orig, e) {
    const b = e && e.target && e.target.closest ? e.target.closest('[data-nz]') : null;
    if (b && this.plan.tool === 'ramp') {
      if (b.dataset.nz === 'type') opt.type = b.dataset.v;
      if (b.dataset.nz === 'from') opt.fromLevel = +b.dataset.v;
      if (b.dataset.nz === 'in') opt.inside = b.dataset.v === '1';
      this.renderPanel(); this.plan.render();
      return;
    }
    return orig.call(this, e);
  });
  wrap(A, 'panelInput', function (orig, e, live) {
    const el = e && e.target;
    if (el && (el.id === 'nz-tw' || el.id === 'nz-tg')) {
      if (live) return;
      if (el.id === 'nz-tg') opt.garage = !!el.checked;
      else { const v = parseM(el.value); if (v == null || v < 2 || v > 10) { this.toast(t('Plotis – nuo 2 iki 10 m.')); this.renderPanel(); return; } opt.width = Math.round(v * 100); }
      this.plan.render();
      return;
    }
    return orig.call(this, e, live);
  });
  wrap(A, 'deleteSel', function (orig) {
    const s = this.sel;
    if (s && s.kind === 'ramp') {
      if (this.locked) return this.lockedToast();
      this.p.ramps = (this.p.ramps || []).filter((r) => r.id !== s.id);
      this.sel = null; this.commit();
      return;
    }
    return orig.call(this);
  });

  /* ---------- pažymėtos nuovažos skydelis (N.ItemPanel) ---------- */
  if (!N.ItemPanel) return;
  N.ItemPanel.head('ramp', (app, s) => {
    const r = ramp(app.p, s.id);
    if (!r) return app.panelLevel ? app.panelLevel() : '';
    return `<div><h2>${esc(t('Nuovaža'))}</h2><h3>${esc(r.inside ? t('Vidinė (tarp aukštų)') : t(TYPES[r.type] || TYPES.straight))} · ${esc(levelName(r.fromLevel))} → ${esc(levelName(r.toLevel))}</h3></div>`;
  });
  const fld = (f, label, val, o = {}) => `<label class="f">${esc(t(label))}<input data-f="${f}" id="nz-${f}" type="text" inputmode="decimal" value="${esc(val)}"${o.ro ? ' readonly' : ''}></label>`;
  const sel = (f, label, opts, cur) => `<label class="f">${esc(t(label))}<select data-f="${f}" id="nz-${f}">${opts.map(([v, tx]) => `<option value="${v}"${String(v) === String(cur) ? ' selected' : ''}>${esc(t(tx))}</option>`).join('')}</select></label>`;
  N.ItemPanel.register('p-nuovaza', {
    kinds: ['ramp'], order: 10, title: t('Matmenys ir nuolydis'),
    render(s, p, D) {
      const r = ramp(p, s.id);
      if (!r) return '';
      const ck = check(p, r), pr = ck.pr;
      let h = r.inside ? '' : sel('type', 'Tipas', Object.entries(TYPES), r.type);
      if (!r.inside) h += sel('fromLevel', 'Nuo aukšto', [[-1, levelName(-1)], [-2, levelName(-2)]], r.fromLevel);
      h += fld('width', 'Plotis, m', f1(r.width / 100, 2));
      if (r.x != null) {
        if (r.type === 'straight') h += fld('len', 'Ilgis, m', f1(r.len / 100, 2));
        if (r.type === 'turn90') h += fld('len', 'Pirma atkarpa, m', f1(r.len / 100, 2)) + fld('len2', 'Antra atkarpa (po posūkio), m', f1(r.len2 / 100, 2));
        if (r.type === 'curved') h += fld('rad', 'Spindulys (pagal ašį), m', f1(r.rad / 100, 2)) + fld('ang', 'Lenkimo kampas, °', Math.round(r.ang));
        if (r.type === 'zigzag') h += fld('len', 'Vienos atkarpos ilgis, m', f1(r.len / 100, 2)) + fld('legs', 'Atkarpų skaičius', r.legs || 2);
        if (r.type !== 'straight') h += sel('side', 'Posūkis', [[1, 'Į dešinę'], [-1, 'Į kairę']], r.side === -1 ? -1 : 1);
        h += fld('dir', r.inside ? 'Kryptis (apačia → viršus), °' : 'Kryptis nuo namo, °', Math.round(((r.dir % 360) + 360) % 360)) + fld('x', 'Apačia X, m', f1(r.x / 100, 2)) + fld('y', 'Apačia Y, m', f1(r.y / 100, 2));
      }
      h += fld('L', 'Ilgis pagal ašį, m', f1(pr.L / 100, 2), { ro: true }) + fld('drop', 'Aukščių skirtumas, m', f1(pr.drop / 100, 2), { ro: true }) + fld('slope', 'Nuolydis, %', f1(pr.slope * 100), { ro: true });
      h += ck.issues.map((x) => `<p class="note${x.lvl === 'err' ? ' warn' : ''} nz-${x.lvl}" data-k="${x.k}">${esc(x.msg)}</p>`).join('');
      if (!ck.issues.some((x) => x.k === 'slope' || x.k === 'width')) h += `<p class="note nz-ok">${esc(t('Nuolydis ir plotis tinka (≤ 15 %, ≥ 3,0 m).'))}</p>`;
      // sąmata – iš D.cost (tos pačios eilutės kaip sąmatoje)
      const lines = ((D && D.cost && D.cost.lines) || []).filter((l) => l.b && (l.b.el || []).some((e) => e.k === 'ramp' && e.id === r.id));
      if (lines.length) {
        h += `<h2>${esc(t('Sąmatoje'))}</h2><div class="nz-est">` + lines.map((l) => `<div class="nz-line" data-code="${esc(l.id)}" style="display:flex;justify-content:space-between;gap:8px;font-size:12.5px;padding:2px 0"><span>${esc(l.name)} · ${f1(l.qty)} ${esc(l.unit || '')}</span><b>${l.src === 'missing' ? `<span class="nz-miss" style="color:#a5281b">${esc(t('Trūksta kainos'))}</span>` : esc(N.fmtE ? N.fmtE(l.t) : Math.round(l.t) + ' €')}</b></div>`).join('') + '</div>';
      }
      h += `<div class="row" style="flex-wrap:wrap"><button class="btn" data-k="fit">${esc(t('Pritaikyti ilgį (14 %)'))}</button>${r.inside ? '' : `<button class="btn" data-k="garage">${esc(t('Sukurti požeminį garažą'))}</button>`}<button class="btn danger" data-k="del">${esc(t('Ištrinti nuovažą'))}</button></div>`;
      return h;
    },
    onInput(e, s, p) {
      const r = ramp(p, s.id), el = e.target, f = el && el.dataset.f;
      if (!r || !f || el.readOnly) return false;
      const v = el.tagName === 'SELECT' ? el.value : parseM(el.value);
      const bad = (m) => { A.toast(t(m)); A.renderPanel(); return true; };
      if (v == null || v === '') return bad('Netinkama reikšmė.');
      if (f === 'type') { r.type = TYPES[v] ? v : 'straight'; if (r.x != null) fit(p, r); }
      else if (f === 'fromLevel') { r.fromLevel = +v; if (r.x != null) fit(p, r); }
      else if (f === 'side') r.side = +v === -1 ? -1 : 1;
      else if (f === 'width') { if (v < 2 || v > 10) return bad('Plotis – nuo 2 iki 10 m.'); r.width = Math.round(v * 100); }
      else if (f === 'len' || f === 'len2') { if (v < 1 || v > 80) return bad('Ilgis – nuo 1 iki 80 m.'); r[f] = Math.round(v * 100); }
      else if (f === 'rad') { if (v < 3 || v > 50) return bad('Spindulys – nuo 3 iki 50 m.'); r.rad = Math.round(v * 100); }
      else if (f === 'ang') { if (v < 20 || v > 270) return bad('Kampas – nuo 20 iki 270°.'); r.ang = Math.round(v); }
      else if (f === 'legs') { if (v < 2 || v > 6) return bad('Atkarpų – nuo 2 iki 6.'); r.legs = Math.round(v); }
      else if (f === 'dir') r.dir = Math.round(v) % 360;
      else if (f === 'x' || f === 'y') { if (Math.abs(v) > 500) return bad('Netinkama reikšmė.'); r[f] = Math.round(v * 100); }
      else return false;
      regen(r);
      A.commit();
      return true;
    },
    onClick(e, s, p) {
      const b = e.target.closest('[data-k]'), r = ramp(p, s.id);
      if (!b || !r) return false;
      if (b.dataset.k === 'fit') { if (r.x == null) return true; fit(p, r); A.commit(); return true; }
      if (b.dataset.k === 'garage') { const m = ensureGarage(p, r); A.commit(); A.toast(m.length ? m.join('; ') + '.' : t('Garažas ir vartai jau yra.')); return true; }
      if (b.dataset.k === 'del') { p.ramps = p.ramps.filter((x) => x.id !== r.id); A.sel = null; A.commit(); return true; }
      return false;
    },
  });
})();
