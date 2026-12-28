/* Namų šablonai. Kiekvienas šablonas pilnai sukomplektuotas: kambariai, apdaila, durys,
   langai, laiptai, baldai, stogas, fasadas, sklypas.
   Konvencijos: kambariai – sienų ašių daugiakampiai (cm, y žemyn). Daikto rot 0 – nugara
   į −y (plane viršų), priekis į +y; teigiamas kampas – pagal laikrodžio rodyklę plane.
   Durų flip=false – varstosi į kairės normalės (−dy, dx) pusę nuo išvestinės sienos a→b;
   šablonuose flip nustatomas taip, kad durys vertųsi į kambarį. */
(function () {
  const N = (window.N = window.N || {});
  const G = N.G;

  let P = null, TH = null, dirty = true;
  let SPIRAL_D = 0; // K3: sraigtinių laiptų skersmuo (o.spiralD, cm) – didesnis skersmuo, ilgesnė pakopa (gylis ≥ 25 cm)

  /* ---------- Tema (apdaila) ---------- */
  const THEME0 = {
    day: 'fl-oak-natural', night: 'fl-oak-natural', wet: 'fl-tile-grey', tech: 'fl-epoxy-grey', hallFloor: null,
    tile: 'tile-white-big', wall: 'paint-white', bed: 'paint-blue-mist', kids: 'paint-sage', office: 'paint-warm-white',
    ceil: 'ceil-gk-white', frame: 'pvc', frameColor: '#2f3338', door: '#f5f5f2', intDoor: 'int-flat', handle: 'minimal',
    extDoor: 'ext-classic', extDoorColor: '#2f3338', fabric: '#8c8f94', wood: '#c9a27a', kitchen: '#f2f2ef',
    bedWin: 'Dvivėris', bigWin: 'Iki grindų',
  };

  /* ---------- Pagalbinės ---------- */
  function start(id, name, theme) {
    P = N.newProject(name);
    P.template = id;
    P.levels = [];
    P._drives = [];
    P._out = [];
    TH = Object.assign({}, THEME0, theme || {});
    dirty = true;
    return P;
  }
  function level(idx, height = 280, slab = 30) {
    if (!N.getLevel(P, idx)) P.levels.push({ idx, height, slab });
  }
  const FLOOR_BY = { living: 'day', kitchen: 'day', dining: 'day', bedroom: 'night', kids: 'night', office: 'night', wardrobe: 'night', corridor: 'day', hall: 'hallFloor', bath: 'wet', wc: 'wet', laundry: 'wet', sauna: 'wet', tech: 'tech', storage: 'tech', garage: 'tech', gym: 'night', cinema: 'night', room: 'day' };
  const WALL_BY = { bedroom: 'bed', kids: 'kids', office: 'office' };
  function room(level, type, name, x, y, w, h, fin = {}) {
    const rt = N.ROOM_TYPES[type];
    const r = { id: N.uid('r'), level, type, name: name || rt.name, pts: G.rectPts(x, y, w, h) };
    if (rt.outdoor) {
      r.floor = fin.floor || rt.floor;
    } else {
      const fk = FLOOR_BY[type] || 'day';
      r.floor = fin.floor || (fk === 'hallFloor' ? TH.hallFloor || TH.wet : TH[fk]) || rt.floor;
      r.wall = fin.wall || TH[WALL_BY[type]] || TH.wall;
      r.ceil = fin.ceil || (type === 'garage' || type === 'tech' || (/^ceil-wood/.test(TH.ceil || '') && !['living', 'dining', 'bedroom', 'kids', 'office', 'kitchen', 'gym', 'cinema'].includes(type)) ? 'ceil-gk-white' : TH.ceil); // APDAILA (kritika S6): medinės lubos tik gyvenamosiose patalpose
      if (type === 'sauna') { r.wall = 'deco-lime'; r.ceil = 'ceil-wood-light'; }
      if (rt.wet) r.tile = fin.tile || { mat: TH.tile, h: type === 'bath' ? 'full' : type === 'sauna' ? 120 : 120 };
    }
    r._rect = { x, y, w, h };
    P.rooms.push(r);
    dirty = true;
    return r;
  }
  function geo(li) {
    if (dirty) { P._rev = (P._rev || 0) + 1; N.invalidate(); dirty = false; }
    return N.levelGeom(P, li);
  }
  function wallHalf(li, pt) {
    const g = geo(li);
    for (const s of g.raw) {
      const pr = G.proj(s.a, s.b, pt);
      if (pr.t >= -0.001 && pr.t <= 1.001 && pr.d < 1.5) return (s.ext ? P.settings.extWall : P.settings.intWall) / 2;
    }
    return 0;
  }
  function insets(r) {
    const { x, y, w, h } = r._rect, L = r.level;
    const S = (pts) => Math.max(...pts.map((p) => wallHalf(L, p)));
    const fr = [0.12, 0.3, 0.5, 0.7, 0.88];
    return {
      n: S(fr.map((f) => [x + w * f, y])), s: S(fr.map((f) => [x + w * f, y + h])),
      w: S(fr.map((f) => [x, y + h * f])), e: S(fr.map((f) => [x + w, y + h * f])),
    };
  }
  function clear(r) {
    const i = insets(r), { x, y, w, h } = r._rect;
    return { x: x + i.w, y: y + i.n, w: w - i.w - i.e, h: h - i.n - i.s };
  }
  // Kanoninis rėmas: durys pietinėje (S) sienoje vakariniame gale, langas šiauriniame (N).
  const MATS = { 's,start': [1, 0, 0, 1], 's,end': [-1, 0, 0, 1], 'n,start': [1, 0, 0, -1], 'n,end': [-1, 0, 0, -1], 'e,start': [0, 1, 1, 0], 'e,end': [0, 1, -1, 0], 'w,start': [0, -1, 1, 0], 'w,end': [0, -1, -1, 0] };
  function frame(r, doorSide = 's', doorEnd = 'start') {
    const c = clear(r), M = MATS[doorSide + ',' + doorEnd];
    const tr = M[1] !== 0;
    const CW = tr ? c.h : c.w, CH = tr ? c.w : c.h, cx = c.x + c.w / 2, cy = c.y + c.h / 2;
    return {
      r, CW, CH,
      pt(u, v) { const dx = u - CW / 2, dy = v - CH / 2; return [cx + M[0] * dx + M[1] * dy, cy + M[2] * dx + M[3] * dy]; },
      rot(deg) {
        const a = (deg * Math.PI) / 180, bx = Math.sin(a), by = -Math.cos(a);
        const ax = M[0] * bx + M[1] * by, ay = M[2] * bx + M[3] * by;
        return ((Math.round((Math.atan2(ax, -ay) * 180) / Math.PI) % 360) + 360) % 360;
      },
    };
  }
  function themeColor(cat) {
    const d = N.ITEMS[cat];
    if (!d || !d.colors) return null;
    const hx = d.colors.map((c) => c[0]);
    for (const c of [TH.fabric, TH.wood, TH.kitchen]) if (hx.includes(c)) return c;
    return null;
  }
  function item(level, cat, x, y, rot = 0, o = {}) {
    if (!N.ITEMS[cat]) throw new Error('nėra daikto ' + cat);
    const it = { id: N.uid('i'), level, cat, x: Math.round(x), y: Math.round(y), rot: ((Math.round(rot) % 360) + 360) % 360 };
    const col = o.color || themeColor(cat);
    if (col) it.color = col;
    if (o.w) it.w = o.w;
    if (o.d) it.d = o.d;
    P.items.push(it);
    return it;
  }
  /** Padeda daiktą rėme F prie sienos (n|s|w|e) arba laisvai ('f', o.u, o.v, o.rot). */
  function put(F, cat, side, at = 'c', o = {}) {
    const d = N.ITEMS[cat];
    const w = o.w || d.w, dd = o.d || d.d;
    const along = (len, size) => (at === 'c' ? len / 2 : at === 'start' ? size / 2 : at === 'end' ? len - size / 2 : at >= 0 ? at + size / 2 : len + at - size / 2);
    let u, v, rot;
    if (side === 'n') { u = along(F.CW, w); v = dd / 2; rot = 0; }
    else if (side === 's') { u = along(F.CW, w); v = F.CH - dd / 2; rot = 180; }
    else if (side === 'w') { v = along(F.CH, w); u = dd / 2; rot = 270; }
    else if (side === 'e') { v = along(F.CH, w); u = F.CW - dd / 2; rot = 90; }
    else { u = o.u; v = o.v; rot = o.rot || 0; }
    const pt = F.pt(u, v);
    return item(o.level != null ? o.level : F.r.level, cat, pt[0], pt[1], F.rot(rot), o);
  }
  function light(r, cat = 'ceiling-light', fx = 0.5, fy = 0.5) {
    const c = clear(r);
    item(r.level, cat, c.x + c.w * fx, c.y + c.h * fy, 0);
  }

  /* ---------- Angos ---------- */
  function sideSeg(r, side) {
    const { x, y, w, h } = r._rect;
    return { n: [[x, y], [x + w, y]], s: [[x, y + h], [x + w, y + h]], w: [[x, y], [x, y + h]], e: [[x + w, y], [x + w, y + h]] }[side];
  }
  function alongPt(a, b, at, w, off) {
    const L = G.dist(a, b);
    const c = at === 'c' ? L / 2 : at === 'start' ? off + w / 2 : at === 'end' ? L - off - w / 2 : at >= 0 ? at : L + at;
    return [Math.round(a[0] + ((b[0] - a[0]) * c) / L), Math.round(a[1] + ((b[1] - a[1]) * c) / L)];
  }
  function presetOf(name) { return N.WIN_PRESETS.find((q) => q.name === name) || N.WIN_PRESETS[1]; }
  function win(r, side, preset = 'Standartinis', o = {}) {
    const pr = presetOf(preset);
    const w = o.w || pr.w, h = o.h || pr.h;
    const [a, b] = sideSeg(r, side);
    const pt = alongPt(a, b, o.at != null ? o.at : 'c', w, 45);
    const op = { id: N.uid('o'), level: r.level, kind: 'window', x: pt[0], y: pt[1], w, h, sill: o.sill != null ? o.sill : pr.sill, style: o.style || pr.style, frame: o.frame || TH.frame, color: o.color || TH.frameColor };
    // STR 2.02.12:2026 35.1 p.: viršutiniuose aukštuose palangė ≥ 0,9 m, o langams iki grindų – aptvaras (prancūziškas balkonas)
    if (r.level >= 1 && o.sill == null && op.sill > 0 && op.sill < 90) { op.h -= 90 - op.sill; op.sill = 90; }
    if (r.level >= 1 && op.sill < 50) op.guard = true;
    P.openings.push(op);
    return op;
  }
  /** Didžiausias kraštinės ruožas, kurio neliečia kiti to paties aukšto kambariai: [pradžia, ilgis]. */
  function freeSpan(r, side) {
    const R = r._rect;
    const horiz = side === 'n' || side === 's';
    const line = side === 'n' ? R.y : side === 's' ? R.y + R.h : side === 'w' ? R.x : R.x + R.w;
    const s0 = horiz ? R.x : R.y, s1 = horiz ? R.x + R.w : R.y + R.h;
    let iv = [[s0, s1]];
    for (const q of P.rooms) {
      if (q === r || q.level !== r.level || N.isOutdoor(q) || !q._rect) continue;
      const Q = q._rect;
      const touch = side === 'n' ? Q.y + Q.h === line : side === 's' ? Q.y === line : side === 'w' ? Q.x + Q.w === line : Q.x === line;
      if (!touch) continue;
      const a = horiz ? Q.x : Q.y, b = horiz ? Q.x + Q.w : Q.y + Q.h;
      iv = iv.flatMap(([x, y]) => (b <= x || a >= y ? [[x, y]] : [[x, Math.max(x, a)], [Math.min(y, b), y]].filter(([u, v]) => v - u > 1)));
    }
    if (!iv.length) return [0, 0];
    iv.sort((u, v) => v[1] - v[0] - (u[1] - u[0]));
    return [iv[0][0] - s0, iv[0][1] - iv[0][0]];
  }
  function wins(r, side, n, preset, o = {}) {
    const [st, len] = freeSpan(r, side);
    const w = o.w || presetOf(preset).w;
    while (n > 0 && len < n * w + (n + 1) * 45) n--;
    // netelpa – imame didžiausią telpantį (gyvenamiesiems kambariams ne „Mažas“, kad užtektų šviesos)
    const fallback = len >= w + 90 ? preset : w > 90 && len >= 240 ? 'Dvivėris' : w > 90 && len >= 180 ? 'Standartinis' : 'Mažas';
    if (n <= 0 && len >= Math.min(60, w) + 90) { win(r, side, fallback, Object.assign({}, o, { at: Math.round(st + len / 2) })); return; }
    for (let i = 0; i < n; i++) win(r, side, preset, Object.assign({}, o, { at: Math.round(st + (len * (i + 0.5)) / n) }));
  }
  function shared(A0, B0) {
    const A = A0._rect, B = B0._rect;
    if (A.x + A.w === B.x || B.x + B.w === A.x) {
      const x = A.x + A.w === B.x ? B.x : A.x;
      const y0 = Math.max(A.y, B.y), y1 = Math.min(A.y + A.h, B.y + B.h);
      if (y1 > y0) return [[x, y0], [x, y1]];
    }
    if (A.y + A.h === B.y || B.y + B.h === A.y) {
      const y = A.y + A.h === B.y ? B.y : A.y;
      const x0 = Math.max(A.x, B.x), x1 = Math.min(A.x + A.w, B.x + B.w);
      if (x1 > x0) return [[x0, y], [x1, y]];
    }
    return null;
  }
  /** Durys tarp kambarių a ir b; varstosi į b. at matuojamas nuo bendros kraštinės pradžios (mažesnės koordinatės). */
  function door(a, b, o = {}) {
    const s = shared(a, b);
    if (!s) throw new Error('nėra bendros sienos: ' + a.name + ' / ' + b.name);
    const type = o.type || TH.intDoor;
    const t = N.DOOR_TYPES[type];
    const w = o.w || t.w;
    const pt = alongPt(s[0], s[1], o.at != null ? o.at : 'c', w, 22);
    const op = { id: N.uid('o'), level: a.level, kind: 'door', type, x: pt[0], y: pt[1], w, h: o.h || t.h, sill: 0, color: o.color || TH.door, handle: o.handle || TH.handle, hinge: 'l', flip: false, _into: b.id };
    P.openings.push(op);
    return op;
  }
  /** Lauko durys kambario r sienoje side. */
  function edoor(r, side, o = {}) {
    const type = o.type || TH.extDoor;
    const t = N.DOOR_TYPES[type];
    const w = o.w || t.w;
    const [a, b] = sideSeg(r, side);
    const pt = alongPt(a, b, o.at != null ? o.at : 'c', w, 45);
    const op = { id: N.uid('o'), level: r.level, kind: 'door', type, x: pt[0], y: pt[1], w, h: o.h || t.h, sill: 0, color: o.color || TH.extDoorColor, handle: o.handle || (t.style === 'garage' ? 'lever' : 'long'), hinge: 'l', flip: false, _into: r.id };
    P.openings.push(op);
    return op;
  }

  /* ---------- Baldų rinkiniai (kanoniniame rėme) ---------- */
  const FURN = {
    bedroom(F, o = {}) {
      const bed = o.bed || (F.CW >= 360 && F.CH >= 330 ? 'bed180' : 'bed160');
      const bw = N.ITEMS[bed].w;
      put(F, bed, 'e', 'c');
      const wl = Math.floor((F.CH - 125) / 10) * 10;
      const wW = F.CW - 215 - 60 >= 75 && wl >= 100;
      const wS = !wW && F.CW - 125 >= 120;
      // naktinė spintelė ne prie durų (antros durys rytinėje sienoje – praėjimas tarp durų ≥ 60 cm, baldų patikra)
      const byDoor = (u, v) => { const q = F.pt(u, v); return P.openings.filter((o) => o.kind === 'door' && o.level === F.r.level).concat(F.r._futureDoors || []).some((o) => Math.hypot(o.x - q[0], o.y - q[1]) < o.w / 2 + 70); };
      if (F.CH >= bw + 120) {
        if (!byDoor(F.CW - 20, F.CH / 2 - bw / 2 - 28)) put(F, 'nightstand', 'f', 0, { u: F.CW - 20, v: F.CH / 2 - bw / 2 - 28, rot: 90 });
        if ((!wS || F.CH / 2 + bw / 2 + 55 <= F.CH - 62) && !byDoor(F.CW - 20, F.CH / 2 + bw / 2 + 28)) put(F, 'nightstand', 'f', 0, { u: F.CW - 20, v: F.CH / 2 + bw / 2 + 28, rot: 90 });
      }
      if (wW) put(F, 'wardrobe', 'w', 'start', { w: Math.min(240, wl) });
      else if (wS) put(F, 'wardrobe', 's', 'end', { w: Math.min(200, Math.floor((F.CW - 125 - 10) / 10) * 10) });
      if (o.dresser && F.CW - 215 >= 180 + (wW ? 70 : 0)) put(F, 'dresser', 'n', wW ? 70 : 'start');
      if (F.CW > 330 && F.CH > 330) put(F, 'rug', 'f', 0, { u: F.CW - 150, v: F.CH / 2, rot: 90, w: 200, d: 140 });
      light(F.r);
    },
    kids(F) {
      if (F.CW < 300 && F.CH >= 360) {
        // siauras kambarys (< 3 m): lova šiaurės rytų kampe, stalas pietų rytuose – prie durų (pietvakariai) lieka ≥ 60 cm
        // laisvos vietos (baldų patikra „už durų“; durų varstymo zona ir priėjimas)
        put(F, 'bed90', 'e', 'start');
        const dw = Math.min(120, Math.floor((F.CW - 100) / 10) * 10);
        if (dw >= 80) {
          put(F, 'desk', 's', 'end', { w: dw, d: 60 });
          put(F, 'office-chair', 'f', 0, { u: F.CW - dw / 2, v: F.CH - 95, rot: 0 });
        }
        const kl = Math.min(200, Math.floor((F.CH - 110 - 140) / 10) * 10);
        if (kl >= 100) put(F, 'kids-set', 'w', 110, { w: kl, d: 45 });
        light(F.r);
        return;
      }
      // lova galvūgaliu į rytinę sieną pietiniame kampe, stalas prie lango
      put(F, 'bed90', 'e', F.CH >= 330 ? 'end' : 'start');
      const setW = F.CH - 125 >= 150;
      const dx = setW ? 55 : 15;
      const dw = Math.min(120, Math.floor((F.CW - (F.CH >= 330 ? 0 : 210) - dx - 10) / 10) * 10);
      if (dw >= 80) {
        put(F, 'desk', 'n', dx, { w: dw, d: 60 });
        put(F, 'office-chair', 'f', 0, { u: dx + dw / 2, v: 95, rot: 180 });
      }
      if (setW) put(F, 'kids-set', 'w', 'start', { w: Math.min(200, Math.floor((F.CH - 125) / 10) * 10), d: 45 });
      else if (F.CW - 125 - 110 >= 120) put(F, 'kids-set', 's', 'end', { w: 120, d: 45 });
      if (F.CW >= 300) put(F, 'rug', 'f', 0, { u: F.CW / 2 - 30, v: F.CH / 2 + 20, w: 150, d: 100 });
      light(F.r);
    },
    office(F) {
      put(F, 'desk', 'n', 'c');
      put(F, 'office-chair', 'f', 0, { u: F.CW / 2, v: 100, rot: 180 });
      if (F.CH >= 160) put(F, 'shelf', 'e', 'c', { w: Math.min(120, F.CH - 30) });
      if (F.CW >= 300 && F.CH >= 300) put(F, 'armchair', 'f', 0, { u: F.CW - 120 - 45, v: F.CH - 50, rot: 0 });
      if (F.CW >= 260 && F.CH >= 240) put(F, 'plant', 'f', 0, { u: F.CW - 30, v: F.CH - 30 });
      light(F.r);
    },
    bath(F, o = {}) {
      const big = F.CW >= 300 && F.CH >= 200;
      const sh = F.CW >= 250 ? 'shower' : 'shower-sq';
      const shd = N.ITEMS[sh].d;
      if (!o.noShower) put(F, sh, 'n', 'end');
      if (big || o.noShower) put(F, o.free && F.CW >= 330 && F.CH >= 260 ? 'bath-free' : 'bathtub', o.free && F.CW >= 330 && F.CH >= 260 ? 'f' : 'n', 'start', o.free && F.CW >= 330 && F.CH >= 260 ? { u: 60 + 85, v: 80, rot: 0 } : {});
      if (F.CH - shd - 15 - 40 >= 100) put(F, 'toilet', 'e', shd + 20);
      const sinkV = big || o.noShower ? (o.free && F.CW >= 330 && F.CH >= 260 ? 135 : 90) : 10;
      const sink = F.CW >= 300 && F.CH - sinkV >= 250 ? 'sink2' : 'sink';
      if (F.CH - sinkV - N.ITEMS[sink].w >= 100) {
        put(F, sink, 'w', sinkV);
        put(F, 'mirror', 'w', sinkV);
      }
      put(F, 'towel', 's', 'end', { w: 50 });
      if (o.washer && F.CW >= 130 + 60 + 70) put(F, 'washer', 's', 125);
      light(F.r);
    },
    wc(F) {
      put(F, 'toilet', 'n', 'c');
      if (F.CW >= 150) put(F, 'sink', 'e', 'start', { w: 50, d: 35 });
      light(F.r);
    },
    laundry(F) {
      put(F, 'washer', 'n', 'start');
      put(F, 'dryer', 'n', 65);
      if (F.CH >= 180) put(F, 'shelf', 'e', 'start', { w: Math.min(120, F.CH - 110), d: 35 });
      light(F.r);
    },
    hall(F) {
      const len = Math.floor((F.CH - 20) / 10) * 10;
      if (len >= 100) put(F, 'wardrobe', 'e', 'c', { w: Math.min(200, len), d: 55 });
      light(F.r);
    },
    tech(F) {
      put(F, 'heatpump-in', 'n', 'end');
      if (F.CH >= 160) put(F, 'recup', 'e', 'end');
      if (F.CW >= 200) put(F, 'shelf', 'n', 'start', { w: Math.min(100, F.CW - 160), d: 35 });
      light(F.r);
    },
    storage(F) {
      put(F, 'shelf', 'e', 'c', { w: Math.min(150, Math.floor((F.CH - 20) / 10) * 10), d: 40 });
      if (F.CW >= 180) put(F, 'shelf', 'n', 'start', { w: Math.min(120, F.CW - 110), d: 40 });
      light(F.r);
    },
    wardrobe(F) {
      put(F, 'wardrobe', 'e', 'c', { w: Math.min(300, Math.floor((F.CH - 20) / 10) * 10) });
      if (F.CW >= 60 + 60 + 90) put(F, 'wardrobe', 'w', 'start', { w: Math.min(250, Math.floor((F.CH - 120) / 10) * 10) });
      light(F.r);
    },
    sauna(F) {
      put(F, 'sauna-bench', 'n', 'start', { w: Math.min(200, F.CW - 70) });
      put(F, 'sauna-stove', 'n', 'end');
      light(F.r);
    },
    gym(F) {
      put(F, 'rug', 'f', 0, { u: F.CW / 2, v: F.CH / 2, w: Math.min(250, F.CW - 60), d: Math.min(170, F.CH - 60) });
      put(F, 'shelf', 'e', 'c', { w: 120, d: 35 });
      put(F, 'tv', 'n', 'c');
      light(F.r);
    },
    cinema(F) {
      put(F, 'tv', 'n', 'c', { w: 240 });
      put(F, 'sofa3', 'f', 0, { u: F.CW / 2, v: Math.min(F.CH - 50, 360), rot: 0 });
      light(F.r);
    },
    garage(F, o = {}) {
      if (o.cars === 2 && F.CW >= 500) {
        put(F, 'car', 'f', 0, { u: F.CW / 2 - 140, v: F.CH / 2 + 10 });
        put(F, 'car', 'f', 0, { u: F.CW / 2 + 140, v: F.CH / 2 + 10, color: '#1d1e20' });
      } else put(F, 'car', 'f', 0, { u: F.CW / 2 - (F.CW > 360 ? 40 : 0), v: Math.max(F.CH / 2, 245) });
      if (F.CH >= 560) put(F, 'workbench', 'n', 'end', { w: 140 });
      light(F.r);
    },
    corridor(F) { light(F.r); },
    // Svetainė juostoje (kanoninis rėmas)
    living(F) {
      const big = F.CW >= 520;
      put(F, 'tv', 'w', 'c');
      const sofa = big && F.CH >= 330 ? 'sofaL' : 'sofa3';
      const sd = N.ITEMS[sofa].d;
      const su = Math.min(F.CW - sd / 2 - 5, 45 + 290 + sd / 2);
      put(F, sofa, 'f', 0, { u: su, v: F.CH / 2, rot: 90 });
      put(F, 'coffee', 'f', 0, { u: (45 + su - sd / 2) / 2 + 10, v: F.CH / 2, rot: 90 });
      put(F, 'rug', 'f', 0, { u: (45 + su) / 2 + 10, v: F.CH / 2, rot: 90 });
      if (F.CH >= 360 && (su - sd / 2 > 210 || F.CH / 2 - N.ITEMS[sofa].w / 2 > 95)) put(F, 'armchair', 'f', 0, { u: 160, v: F.CH / 2 - 150 > 50 ? 50 : 45, rot: 180 });
      const pu = big ? F.CW - 155 : F.CW - 30;
      if (Math.abs(pu - su) > sd / 2 + 30 || F.CH / 2 - N.ITEMS[sofa].w / 2 > 60) put(F, 'plant', 'f', 0, { u: pu, v: 30 });
      if (big) put(F, 'shelf', 'n', 'end', { w: 120 });
      light(F.r);
    },
    kitchen(F) {
      const kl = Math.max(180, Math.min(360, Math.floor((F.CW - 140) / 10) * 10));
      put(F, 'kit-base', 'n', 'start', { w: kl });
      if (F.CW - kl >= 120 + 10) put(F, 'kit-tall', 'n', 'end');
      else put(F, 'fridge', 'e', 'start');
      let v = 62 + 110;
      if (F.CH - (v + 160) >= 200 && F.CW >= 360) {
        put(F, 'kit-island', 'f', 0, { u: kl / 2, v: v + 50, w: Math.min(200, kl - 40) });
        v += 100 + 60;
        put(F, 'pendant', 'f', 0, { u: kl / 2, v: 62 + 160 });
      }
      if (F.CH - v >= 200) {
        put(F, F.CW >= 380 ? 'dining6' : 'dining4', 'f', 0, { u: F.CW / 2, v: v + (F.CH - v) / 2 });
        put(F, 'pendant', 'f', 0, { u: F.CW / 2, v: v + (F.CH - v) / 2 });
      }
    },
    dining(F) {
      put(F, F.CW >= 380 ? 'dining6' : 'dining4', 'f', 0, { u: F.CW / 2, v: F.CH / 2 });
      put(F, 'pendant', 'f', 0, { u: F.CW / 2, v: F.CH / 2 });
    },
  };

  /** Dienos zona: virtuvė šiaurėje, svetainė pietuose (prie terasos), vakarinė siena – TV. */
  function furnishDay(r, o = {}) {
    const F = frame(r, 's', 'start');
    const CW = F.CW, CH = F.CH;
    const kl = Math.max(180, Math.min(o.kitchenLen || 360, Math.floor((CW - 150) / 10) * 10));
    put(F, 'kit-base', 'n', 'start', { w: kl });
    if (CW - kl >= 150) put(F, 'kit-tall', 'n', kl + 10);
    else put(F, 'fridge', 'e', 'start');
    let v = 62;
    const sofa0 = CW >= 520 ? 'sofaL' : CW >= 430 ? 'sofa3' : 'sofa2';
    const needLiving = N.ITEMS[sofa0].w + 40;
    const island = !o.noIsland && CW >= 380 && CH - (62 + 300) >= 250 + needLiving;
    if (island) {
      put(F, 'kit-island', 'f', 0, { u: kl / 2 + 10, v: v + 120 + 50, w: Math.min(220, kl - 40) });
      put(F, 'pendant', 'f', 0, { u: kl / 2 + 10, v: v + 170 });
      [-60, 0, 60].forEach((dx) => put(F, 'stool', 'f', 0, { u: kl / 2 + 10 + dx, v: v + 120 + 100 + 25, rot: 180 }));
      v += 120 + 100 + 80;
    } else v += 120;
    const din = CW >= 400 ? 'dining6' : 'dining4';
    let lv0;
    if (CH - v >= 250 + needLiving) {
      const dv = v + 125;
      put(F, din, 'f', 0, { u: CW / 2 + (CW > 520 ? 40 : 0), v: dv });
      put(F, 'pendant', 'f', 0, { u: CW / 2 + (CW > 520 ? 40 : 0), v: dv });
      lv0 = dv + 135;
    } else {
      // kompaktiškas: apvalus stalas prie virtuvės rytinėje pusėje, svetainė po juo
      lv0 = v + 10;
      if (CW >= 420 && CH - v >= 330) {
        put(F, 'dining-round', 'f', 0, { u: CW - 75, v: CH - 80 });
        put(F, 'pendant', 'f', 0, { u: CW - 75, v: CH - 80 });
      }
    }
    const lzone = CH - lv0;
    let sofa = sofa0;
    if (N.ITEMS[sofa].w + 20 > lzone) sofa = lzone >= 240 ? 'sofa3' : 'sofa2';
    if (sofa === 'sofaL' && lzone < 330) sofa = 'sofa3';
    const sd = N.ITEMS[sofa].d, sw = N.ITEMS[sofa].w;
    const lc = lv0 + lzone / 2;
    const compact = lv0 === v + 10;
    const view = compact ? 210 : 300;
    const su = Math.min(CW - sd / 2 - (compact && CW >= 420 ? 160 : 5), 45 + view + sd / 2);
    const sv = N.clamp(lc, lv0 + sw / 2, CH - sw / 2 - 5);
    if (o.fireplace && lzone >= 360) {
      put(F, 'fireplace', 'w', Math.max(lv0, sv - 70 - 140 / 2 - 110) + 0);
      put(F, 'tv', 'w', Math.min(CH - 205, sv + 10));
    } else put(F, 'tv', 'w', N.clamp(sv - 100, lv0, CH - 205));
    put(F, sofa, 'f', 0, { u: su, v: sv, rot: 90 });
    const gap = su - sd / 2 - 45;
    if (gap >= 140) {
      put(F, 'rug', 'f', 0, { u: 45 + gap / 2 + 30, v: sv, rot: 90, w: Math.min(230, sw), d: Math.min(170, gap + 40) });
      put(F, 'coffee', 'f', 0, { u: su - sd / 2 - 40 - 30, v: sv, rot: 90, w: Math.min(110, sw - 60) });
    }
    if (!compact && su + sd / 2 + 50 < CW) put(F, 'lamp-floor', 'f', 0, { u: su + sd / 2 + 25, v: Math.min(CH - 25, sv + sw / 2 + 5) });
    if (!compact && sv - sw / 2 > lv0 + 20) put(F, 'plant', 'f', 0, { u: 30, v: lv0 - 30 });
    put(F, 'ceiling-light', 'f', 0, { u: (45 + su) / 2, v: sv });
    return { kl };
  }

  /* ---------- Juostinis planas ---------- */
  /**
   * Sukuria juostas: viršutinė (šiaurė) – kambariai, vidurinė – koridorius/holas, apatinė (pietūs) – kambariai.
   * spec: [type, name, width|'*', opts]. opts: via:'prev'|'next' (durys į kaimyną), win: preset|false, wins: n,
   * end:'start'|'end', furn:{...}, noDoor.
   */
  function bands(L, x0, y0, W, Ht, Cw, Hb, top, bottom, o = {}) {
    const mk = (spec, y, h) => {
      let x = x0;
      const fixed = spec.reduce((s, q) => s + (q[2] === '*' ? 0 : q[2]), 0);
      const nstar = spec.filter((q) => q[2] === '*').length;
      return spec.map((q) => {
        const w = q[2] === '*' ? (W - fixed) / nstar : q[2];
        const r = room(L, q[0], q[1], x, y, Math.round(w), h, (q[3] || {}).fin);
        r._spec = q[3] || {};
        x += Math.round(w);
        return r;
      });
    };
    const T = top.length ? mk(top, y0, Ht) : [];
    const cor = room(L, o.corType || 'corridor', o.corName || 'Koridorius', x0, y0 + Ht, W, Cw);
    const B = bottom.length ? mk(bottom, y0 + Ht + Cw, Hb) : [];
    return { top: T, cor, bottom: B };
  }
  /** Durys, langai ir baldai juostoms. avoid: [x0,x1] – koridoriaus šiaurinės pusės ruožas (laiptai). */
  /** Laisva durų vieta kambario sienoje prie koridoriaus (absoliuti x), kai galai užimti laiptų; null – nėra. */
  function doorFree(r, avs) {
    const { x, w } = r._rect, dw = N.DOOR_TYPES[(r._spec && r._spec.door) || TH.intDoor].w;
    let segs = [[x + 22, x + w - 22]];
    avs.forEach((a) => { segs = segs.flatMap(([s0, s1]) => [[s0, Math.min(s1, a[0] - 10)], [Math.max(s0, a[1] + 10), s1]]).filter(([s0, s1]) => s1 - s0 >= dw); });
    if (!segs.length) return null;
    const sg = segs[0];
    return sg[0] + dw / 2; // arčiausiai kambario pradžios
  }
  function dressBands(b, o = {}) {
    const doW = (r) => N.DOOR_TYPES[r._spec.door || TH.intDoor].w;
    const pick = (r, isTop) => {
      if (r._spec.end) return r._spec.end;
      const { x, w } = r._rect;
      const dw = doW(r);
      const iv = { start: [x + 22, x + 22 + dw], end: [x + w - 22 - dw, x + w - 22] };
      const av = isTop ? o.avoid : o.avoidS;
      if (!av) return isTop ? 'start' : 'start';
      const avs = Array.isArray(av[0]) ? av : [av];
      const ok = (k) => avs.every((a) => iv[k][1] < a[0] - 10 || iv[k][0] > a[1] + 10);
      if (ok('start')) return 'start';
      if (ok('end')) return 'end';
      const fx = doorFree(r, avs);
      if (fx != null) { r._doorX = fx; return 'start'; } // durys tarp laiptų ir kambario kampo
      return 'start';
    };
    const rows = [[b.top, true], [b.bottom, false]];
    // durys „per kaimyną“ (via) atsiranda vėliau nei kaimyno baldai – iš anksto pažymima jų vieta (baldai ne prie durų)
    for (const [arr, isTop] of rows) arr.forEach((r, i) => {
      const via = r._spec.via; if (!via) return;
      const nb = via === 'prev' ? arr[i - 1] : arr[i + 1]; if (!nb) return;
      const sg = shared(nb, r); if (!sg) return;
      const L = G.dist(sg[0], sg[1]), dw = N.DOOR_TYPES[r._spec.door || TH.intDoor].w, at = isTop ? L - 22 - dw / 2 : 22 + dw / 2;
      (nb._futureDoors = nb._futureDoors || []).push({ x: sg[0][0] + (sg[1][0] - sg[0][0]) * at / L, y: sg[0][1] + (sg[1][1] - sg[0][1]) * at / L, w: dw });
    });
    for (const [arr, isTop] of rows) {
      arr.forEach((r, i) => {
        const sp = r._spec;
        const outer = isTop ? 'n' : 's';
        let F;
        if (sp.via) {
          const nb = sp.via === 'prev' ? arr[i - 1] : arr[i + 1];
          const side = sp.via === 'prev' ? 'w' : 'e';
          const end = isTop ? 'end' : 'start';
          const s = shared(nb, r);
          const L = G.dist(s[0], s[1]);
          const dw = N.DOOR_TYPES[sp.door || TH.intDoor].w;
          door(nb, r, { at: end === 'end' ? L - 22 - dw / 2 : 22 + dw / 2, type: sp.door });
          F = frame(r, side, end);
        } else if (!sp.noDoor) {
          const end = pick(r, isTop);
          const s = shared(b.cor, r);
          if (!s) throw new Error('kambarys neliečia koridoriaus: ' + r.name);
          const L = G.dist(s[0], s[1]);
          const dw = doW(r);
          // durys tame pačiame gale kaip ir rėmas
          const relStart = (isTop ? r._rect.x : r._rect.x) - s[0][0];
          const at = r._doorX != null ? r._doorX - s[0][0] : end === 'start' ? relStart + 22 + dw / 2 : relStart + r._rect.w - 22 - dw / 2;
          door(b.cor, r, { at: N.clamp(at, dw / 2 + 10, L - dw / 2 - 10), type: sp.door, w: sp.doorW });
          F = frame(r, isTop ? 's' : 'n', end);
        } else F = frame(r, isTop ? 's' : 'n', 'start');
        if (sp.ext) {
          const eo = typeof sp.ext === 'object' ? Object.assign({}, sp.ext) : {};
          const [st, len] = freeSpan(r, outer);
          const dw = eo.w || N.DOOR_TYPES[eo.type || TH.extDoor].w;
          const dc = st + Math.max(dw / 2 + 35, (len - 80) / 2);
          eo.at = Math.round(dc);
          edoor(r, outer, eo);
          if (sp.win !== false && st + len - 70 >= dc + dw / 2 + 12) win(r, outer, 'Siauras', { at: Math.round(st + len - 50) });
        } else if (sp.win !== false) {
          const preset = sp.win || defaultWin(r.type);
          if (preset) {
            const n = sp.wins || (r._rect.w >= 520 && ['bedroom', 'kids', 'living', 'kitchen', 'office', 'dining'].includes(r.type) ? 2 : 1);
            wins(r, outer, n, preset);
          }
        }
        if (sp.sideWin) win(r, sp.sideWin, sp.sideWinPreset || 'Standartinis');
        if (!sp.noFurn) {
          const fn = FURN[sp.furn || r.type];
          if (fn) fn(F, sp.fo || {});
        }
      });
    }
    FURN.corridor(frame(b.cor));
    if (b.cor._rect.w > 700) light(b.cor, 'ceiling-light', 0.2, 0.5), light(b.cor, 'ceiling-light', 0.8, 0.5);
  }
  function defaultWin(type) {
    return { bedroom: TH.bedWin, kids: 'Dvivėris', office: 'Dvivėris', living: 'Platus', kitchen: 'Dvivėris', dining: 'Dvivėris', bath: 'Vonios', wc: 'Mažas', laundry: 'Mažas', tech: 'Mažas', gym: 'Dvivėris', sauna: 'Mažas', hall: 'Siauras', cinema: null, storage: null, wardrobe: null, corridor: null, garage: null }[type];
  }

  /** Laiptai: daiktas apatiniame aukšte, padėtis – viršutinio koridoriaus šiaurinėje pusėje rytiniame gale. */
  /** Laiptų vieta koridoriuje taip, kad kiekvieno kambario durys (laiptų pusėje) galėtų būti šalia laiptų, ne už jų.
      rooms: { top: kambariai laiptų pusėje, all: visi koridoriaus kambariai }; u0 – pageidaujama vieta (rėmo koordinatė).
      Be šito durys atsidurdavo sienoje už laiptų – holas „praėjimas tarp durų < 75 cm“ (baldų patikra, 7 šablonai). */
  function stairsOk(F, rooms, len, wide) {
    const toX = (u) => { const a = F.pt(u - len / 2, 0)[0], b = F.pt(u + len / 2, 0)[0]; return [Math.min(a, b), Math.max(a, b)]; };
    // durys gali būti bet kur sienos dalyje šalia laiptų (dressBands: doorFree)
    // jau padėti laiptai ir jų angos tame aukšte (pvz. laiptai į stogą šalia apatinių laiptų angos) – durys ir ne už jų
    const occ = {};
    const occOf = (li) => occ[li] || (occ[li] = P.items.filter((i) => ((i.level || 0) === li || (i.level || 0) === li - 1) && (N.ITEMS[i.cat] || {}).stairs)
      .map((i) => { const dm = N.itemDims(i), bb = G.bbox(G.itemPts(i, dm.w, dm.d)); return [bb.x0, bb.x1]; }));
    const roomOk = (r, sx) => doorFree(r, [sx].concat(occOf(r.level))) != null;
    const hasDoor = (r) => !(r._spec && (r._spec.noDoor || r._spec.via));
    const hc = rooms.cor ? clear(rooms.cor) : null; // vidiniai sienų paviršiai (ne ašys) – laiptai neįlenda į sieną
    return (u) => {
      const sx = toX(u);
      if (hc && (sx[0] < hc.x + 3 || sx[1] > hc.x + hc.w - 3)) return false; // laiptai – apatinio aukšto hole
      if (!rooms.top.filter(hasDoor).every((r) => roomOk(r, sx))) return false;
      // platūs (U formos) laiptai užima visą koridoriaus plotį – abiejų pusių ir abiejų aukštų durys turi likti šalia jų, ne už jų
      if (wide) return (rooms.allU || rooms.all).filter(hasDoor).every((r) => roomOk(r, sx));
      return true;
    };
  }
  function stairsU(F, rooms, len, u0, wide, strict) {
    if (!rooms) return u0;
    const ok = stairsOk(F, rooms, len, wide);
    if (ok(u0)) return u0;
    const lo = len / 2 + 5, hi = F.CW - len / 2 - 5;
    for (let k = 10; k <= F.CW; k += 10) for (const u of [u0 - k, u0 + k]) if (u >= lo && u <= hi && ok(u)) return u;
    return strict ? null : u0;
  }
  /** Laisva aikštelė prie laiptų galų (cm): viršuje – privaloma (kitaip paskutinė pakopa atsiremia į sieną), apačioje – pageidautina.
      Patogumo prielaida (ne normos skaičius): aikštelė ne trumpesnė už laiptų plotį, ~0,9 m. */
  const STAIR_LAND = 90;
  /** Laiptų angos perdangoje aukšte li (laiptai iš aukšto li − 1): x intervalai su y intervalu. */
  function holesOn(li) {
    return P.items.filter((i) => (i.level || 0) === li - 1 && (N.ITEMS[i.cat] || {}).stairs).map((i) => { const dm = N.itemDims(i); return G.bbox(G.itemPts(i, dm.w, dm.d)); });
  }
  function stairsAt(lowerLevel, upperCor, cat = 'stairs-straight', where = 'end', gap = 5, rooms = null) {
    const F = frame(upperCor, 's', 'start');
    let d = N.ITEMS[cat];
    let it;
    if (cat === 'stairs-straight') {
      // ilgis pagal aukštį (stairs.js): patogūs – 2h + b ≈ 62, h ≈ 17,5 (N.stairFit), jei koridoriuje netelpa – trumpiausi tinkami
      // (2h + b = 60–65, h ≤ 18,5, b ≥ 25; N.stairMinLen); seniau – pakopa ≤ 20 cm, todėl 19,4 × 25 „netinka“
      const L = N.getLevel(P, lowerLevel);
      const steps = L ? Math.ceil((L.height + L.slab) / 20) : 0;
      const old = Math.max(d.d, Math.ceil(((steps - 1) * 25) / 10) * 10);
      const probe = { cat, level: lowerLevel, w: d.w, d: d.d };
      const cands = N.stairFit && N.stairMinLen ? [N.stairFit(probe, P).d, N.stairMinLen(probe, P)].map((x) => Math.max(d.d, x)) : [];
      // vieta ir kryptis: durys šalia laiptų (stairsOk), viršuje laisva aikštelė (≥ STAIR_LAND), apačioje – kiek galima daugiau;
      // laiptai nestatomi ant žemesnio aukšto laiptų angos (3 aukštų namuose kitaip antri laiptai „kabo“ virš pirmųjų)
      const hc = clear(rooms && rooms.cor ? rooms.cor : upperCor), uc = clear(upperCor);
      const roof = upperCor.level === lowerLevel; // laiptai į stogo terasą – viršuje išėjimas į stogą
      const holes = holesOn(lowerLevel);
      const v = d.w / 2 + 2, y0 = F.pt(0, v - d.w / 2)[1], y1 = F.pt(0, v + d.w / 2)[1];
      const inBand = (h) => h.y1 > Math.min(y0, y1) + 1 && h.y0 < Math.max(y0, y1) - 1;
      const bandHoles = holes.filter(inBand);
      let len = old, u = null, rot = 90, best = null, best2 = null;
      // laiptų aukštyn (iš aukšto, į kurį čia lipama) pirmos pakopos aikštelė (su 3 cm atsarga – kitaip tarp angos ir pakopos lieka plyšys) toje pačioje juostoje, x intervalai
      const footZones = roof || !N.stairWorldPath ? [] : P.items.filter((i) => (i.level || 0) === lowerLevel + 1 && (N.ITEMS[i.cat] || {}).stairs && (N.ITEMS[i.cat] || {}).stairs !== 'spiral').map((i) => { const w = N.stairWorldPath(i), a = w && w[0], b = w && w[1]; if (!a || Math.abs(a[1] - (y0 + y1) / 2) > 60 || Math.abs(b[0] - a[0]) < 1) return null; return b[0] > a[0] ? [a[0] - 70, a[0] + 3] : [a[0] - 3, a[0] + 70]; }).filter(Boolean);
      cands.forEach((c, ci) => {
        if (c > F.CW - 2 * gap) return;
        const ok = rooms ? stairsOk(F, rooms, c, false) : () => true;
        const u0 = where === 'end' ? F.CW - c / 2 - gap : c / 2 + gap;
        for (let uu = c / 2 + gap; uu <= F.CW - c / 2 - gap + 0.01; uu += 5) {
          const a = F.pt(uu - c / 2, 0)[0], b = F.pt(uu + c / 2, 0)[0], sx0 = Math.min(a, b), sx1 = Math.max(a, b);
          if (bandHoles.some((h) => h.x1 > sx0 + 1 && h.x0 < sx1 - 1)) continue;
          if (!ok(uu)) continue;
          // laisvas ilgis nuo laiptų galo iki koridoriaus galo ar angos (apačioje – šio aukšto angos)
          const run = (x, dir, lim) => { let e = dir > 0 ? lim - x : x - lim; bandHoles.forEach((h) => { if (dir > 0 && h.x0 >= x - 1) e = Math.min(e, h.x0 - x); if (dir < 0 && h.x1 <= x + 1) e = Math.min(e, x - h.x1); }); return e; };
          for (const dir of [1, -1]) { // 1 – lipama +x kryptimi (rot 90), −1 – priešinga (rot 270)
            const top = roof ? 999 : dir > 0 ? uc.x + uc.w - sx1 : sx0 - uc.x;
            const bot = dir > 0 ? run(sx0, -1, hc.x) : run(sx1, 1, hc.x + hc.w);
            const sc = (top >= STAIR_LAND ? 0 : 1000 + (STAIR_LAND - top) * 10) + Math.max(0, STAIR_LAND - bot) * 3 + ci * 100 + Math.abs(uu - u0) * 0.05 + (dir < 0 ? 0.5 : 0);
            if (!best || sc < best.sc) best = { sc, c, u: uu, rot: dir > 0 ? 90 : 270 };
            // e1228: prieinami laiptai – prieš pirmą pakopą ≥ 70 cm, o anga neiškertama ten, kur prasideda laiptai aukštyn (g-2-1-3-1: anga po pirma pakopa)
            const hit = footZones.some((z) => z[0] < sx1 - 1 && z[1] > sx0 + 1);
            const sc2 = (hit ? 5000 : 0) + (bot < 70 ? 1000 + (70 - bot) * 10 : 0) + (top >= STAIR_LAND ? 0 : 300 + (STAIR_LAND - top)) + ci * 100 + Math.abs(uu - u0) * 0.05 + (dir < 0 ? 0.5 : 0);
            if (best.sc === sc && best.u === uu && best.c === c) best.bad = hit || bot < 70;
            if (!best2 || sc2 < best2.sc) best2 = { sc: sc2, c, u: uu, rot: dir > 0 ? 90 : 270, bad: hit || bot < 70 };
          }
        }
      });
      if (best && best.bad && best2 && !best2.bad) best = best2; // tik kai įprasta vieta neprieinama – kiti šablonai nesikeičia
      if (best) { len = best.c; u = best.u; rot = best.rot; }
      // durims laisvos vietos nėra nė vienam ilgiui – kaip ir anksčiau, koridoriaus gale, bet bent trumpiausio tinkamo ilgio
      if (u == null && cands[1] && cands[1] <= F.CW - 2 * gap) len = cands[1];
      if (u == null) u = stairsU(F, rooms, len, where === 'end' ? F.CW - len / 2 - gap : len / 2 + gap, false);
      it = put(F, cat, 'f', 0, { u, v, rot, level: lowerLevel, d: len > d.d ? len : 0 });
      const bb = G.bbox(G.itemPts(it, d.w, len));
      return [bb.x0, bb.x1];
    } else if (cat === 'stairs-u') {
      // U formos (du maršai ir aikštelė): visu koridoriaus pločiu, atvira pusė (pradžia ir išėjimas) – į koridorių;
      // keliuose aukštuose – vieni virš kitų (laiptinė), todėl kito aukšto U laiptai statomi toje pačioje vietoje
      const w = Math.min(d.w, Math.floor(F.CH - 4));
      const len = N.stairFit ? Math.max(d.d, N.stairFit({ cat, level: lowerLevel, w, d: d.d }, P).d) : d.d;
      const u0 = where === 'end' ? F.CW - len / 2 - gap : len / 2 + gap;
      const u = stairsU(F, rooms, len, u0, true, false);
      it = put(F, cat, 'f', 0, { u, v: F.CH / 2, rot: u >= F.CW / 2 ? 90 : 270, level: lowerLevel, w: w < d.w ? w : 0, d: len > d.d ? len : 0 });
      const bb = G.bbox(G.itemPts(it, w, len));
      const iv = [bb.x0, bb.x1];
      iv.both = true; // užima abi koridoriaus puses – durys ir pietinėje pusėje šalia laiptų
      return iv;
    } else {
      // sraigtiniai, kurių pakopos per aukštos (2h + b, h ≤ 18,5, b ≥ 25 – stairs.js), keičiami tiesiais, jei jie koridoriuje telpa šalia durų
      const sd0 = cat === 'stairs-spiral' && SPIRAL_D ? SPIRAL_D : 0;
      if (sd0) d = Object.assign({}, d, { w: sd0, d: sd0 });
      const sg = N.stairGeom ? N.stairGeom({ cat, level: lowerLevel, x: 0, y: 0, w: d.w, d: d.d }, P) : null;
      if (sg && !sg.ok && cat === 'stairs-spiral' && N.stairMinLen) {
        const sd = N.ITEMS['stairs-straight'], c = Math.max(sd.d, N.stairMinLen({ cat: 'stairs-straight', level: lowerLevel }, P));
        const uu = c <= F.CW - 2 * gap ? stairsU(F, rooms, c, where === 'end' ? F.CW - c / 2 - gap : c / 2 + gap, false, true) : null;
        if (uu != null) return stairsAt(lowerLevel, upperCor, 'stairs-straight', where, gap, rooms);
      }
      const u0 = where === 'end' ? F.CW - d.w / 2 - 5 : d.w / 2 + 5;
      // sraigtiniai – koridoriaus gale, kur už jų nėra durų
      const u = rooms ? [u0, F.CW - u0].find((uu) => { const a = F.pt(uu - d.w / 2, 0)[0], b2 = F.pt(uu + d.w / 2, 0)[0], sx = [Math.min(a, b2), Math.max(a, b2)]; return rooms.all.every((r) => { if (r._spec && (r._spec.noDoor || r._spec.via)) return true; const { x, w } = r._rect, dw = N.DOOR_TYPES[(r._spec && r._spec.door) || TH.intDoor].w; return [[x + 22, x + 22 + dw], [x + w - 22 - dw, x + w - 22]].some((iv) => iv[1] < sx[0] - 10 || iv[0] > sx[1] + 10); }); }) : u0;
      it = put(F, cat, 'f', 0, Object.assign({ u: u != null ? u : u0, v: d.d / 2 + 2, rot: 0, level: lowerLevel }, sd0 ? { w: sd0, d: sd0 } : {}));
    }
    const pts = G.itemPts(it, d.w, d.d);
    const bb = G.bbox(pts);
    return [bb.x0, bb.x1];
  }

  /* ---------- Pagrindinis generatorius ---------- */
  /**
   * o: W, D – namo matmenys; Lw – dienos zonos plotis (0 = nėra); Ht, Cw, top, bottom – dešinės dalies juostos;
   * dayName, dayExt (L forma), garage {w, d, cars, side}, wing {w, ext, rooms:[[type,name,h,opts]]},
   * terrace {d}, pool, upper {top, bottom, Ht, Cw, x0, height, stairs}, upper2, basement {top,bottom,x0?}, h0 (aukščio).
   */
  function house(o) {
    start(o.id, o.name, o.theme);
    SPIRAL_D = +o.spiralD || 0;
    const W = o.W, D = o.D, Lw = o.Lw || 0;
    const two = !!o.upper;
    const Cw = o.Cw || (two || o.basement ? 240 : 150);
    const Ht = o.Ht;
    const Hb = D - Ht - Cw;
    level(0, o.h0 || 280, 30);
    let day = null;
    if (Lw) {
      day = room(0, 'living', o.dayName || 'Virtuvė su svetaine', 0, 0, Lw, D + (o.dayExt || 0));
    }
    const g = bands(0, Lw, 0, W - Lw, Ht, Cw, Hb, o.top, o.bottom, { corType: two || o.basement ? 'hall' : 'corridor', corName: two || o.basement ? 'Holas' : 'Koridorius' });
    let avoid = null, avoid2 = null;
    let up = null, up2 = null, bas = null;
    // Laiptai į viršų
    if (two) {
      const u = o.upper;
      level(1, u.height || 280, 30);
      const ux0 = u.x0 != null ? u.x0 : 0;
      up = bands(1, ux0, 0, W - ux0, Ht, Cw, Hb, u.top, u.bottom, {});
      avoid = stairsAt(0, up.cor, u.stairs || 'stairs-straight', 'end', 5, { top: g.top.concat(up.top), all: g.top.concat(g.bottom), allU: g.top.concat(g.bottom, up.top, up.bottom), cor: g.cor }); // durys šalia laiptų abiejuose aukštuose
      if (o.upper2) {
        const u2 = o.upper2;
        level(2, u2.height || 280, 30);
        up2 = bands(2, ux0, 0, W - ux0, Ht, Cw, Hb, u2.top, u2.bottom, {});
        avoid2 = stairsAt(1, up2.cor, u.stairs || 'stairs-straight', 'end', 5, { top: up.top.concat(up2.top), all: up.top.concat(up.bottom), allU: up.top.concat(up.bottom, up2.top, up2.bottom), cor: up.cor });
      }
    }
    // Laiptai į eksploatuojamą stogą: viršutiniame aukšte, koridoriaus pradžioje
    let avoidR = null;
    if (o.roofStairs && up) avoidR = stairsAt(up2 ? 2 : 1, (up2 || up).cor, o.roofStairs, 'start', 5, { top: (up2 || up).top, all: (up2 || up).top.concat((up2 || up).bottom), cor: (up2 || up).cor });
    let avoidB = null;
    if (o.basement) {
      const b = o.basement;
      level(-1, 250, 30);
      const bx0 = b.x0 != null ? b.x0 : Lw;
      bas = bands(-1, bx0, 0, W - bx0, Ht, Cw, Hb, b.top, b.bottom, { corName: 'Rūsio koridorius' });
      const fakeCor = { level: 0, _rect: g.cor._rect };
      avoidB = stairsAt(-1, fakeCor, 'stairs-straight', 'start', 25, { top: bas.top.concat(g.top), all: bas.top.concat(bas.bottom), cor: bas.cor }); // rūsio išorinė siena storesnė už vidinę virš jos
    }
    // E5: antras rūsys (−2) po pirmuoju, laiptai – kitame koridoriaus gale (ne ant −1 → 0 laiptų angos)
    let bas2 = null, avoidB2 = null;
    if (o.basement2 && bas) {
      const b2 = o.basement2;
      level(-2, 250, 30);
      const bx0 = o.basement.x0 != null ? o.basement.x0 : Lw;
      bas2 = bands(-2, bx0, 0, W - bx0, Ht, Cw, Hb, b2.top, b2.bottom, { corName: 'Rūsio koridorius' });
      avoidB2 = stairsAt(-2, { level: -1, _rect: bas.cor._rect }, 'stairs-straight', 'end', 25, { top: bas2.top.concat(bas.top), all: bas2.top.concat(bas2.bottom), cor: bas2.cor });
    }
    // Garažo ir sparno patalpos (geometrija prieš langų išdėstymą)
    let gr = null;
    const wingRooms = [];
    if (o.garage) {
      const gg = o.garage;
      gr = room(0, 'garage', 'Garažas', W, D - gg.d, gg.w, gg.d);
    }
    if (o.wing) {
      let y = D;
      const wx = o.wing.x != null ? o.wing.x : W - o.wing.w; // E5: T forma – sparnas ne rytiniame gale
      o.wing.rooms.forEach((q) => {
        const r = room(0, q[0], q[1], wx, y, o.wing.w, q[2]);
        r._spec = q[3] || {};
        y += q[2];
        wingRooms.push(r);
      });
    }
    // E5: atriumas – U formos kiemą iš pietų uždaro stiklinė galerija tarp dienos zonos ir sparno
    let gal = null;
    if (o.gallery && o.wing && o.dayExt && day) {
      const gw = o.gallery.w || 160, wx = o.wing.x != null ? o.wing.x : W - o.wing.w;
      gal = room(0, 'corridor', o.gallery.name || 'Galerija', Lw, D + o.dayExt - gw, wx - Lw, gw);
    }
    const av0 = avoid && avoidB ? [Math.min(avoid[0], avoidB[0]), Math.max(avoid[1], avoidB[1])] : avoid || avoidB;
    // U formos laiptai užima visą koridoriaus plotį – durys šalia jų ir pietinėje pusėje (avoidS)
    const both = (...a) => { const l = a.filter((x) => x && x.both); return l.length ? l : null; };
    dressBands(g, { avoid: av0, avoidS: both(avoid) });
    // 2 aukšte – apatinių laiptų anga ir laiptai į 3 aukštą; 3 aukšte – jų anga
    const upAv = [avoid, avoid2, avoidR && !up2 ? avoidR : null].filter(Boolean);
    if (up) dressBands(up, { avoid: upAv.length > 1 ? upAv : avoid, avoidS: both(avoid, avoid2) });
    if (up2) { const a2 = [avoid2 || avoid, avoidR].filter(Boolean); dressBands(up2, { avoid: a2.length > 1 ? a2 : a2[0], avoidS: both(avoid2) }); }
    if (bas) dressBands(bas, { avoid: avoidB2 ? [avoidB, avoidB2] : avoidB });
    if (bas2) dressBands(bas2, { avoid: avoidB2 });
    // Dienos zona
    if (day) {
      // laiptai prie pat vakarinės holo sienos (trumpas holas) – anga į dienos zoną pietinėje sienos dalyje, ne prieš laiptų galą
      const dw0 = o.dayDoor === 'opening' || two ? 120 : undefined;
      let dAt = 'c', dW = dw0;
      if (avoid && !avoid.both && avoid[0] < g.cor._rect.x + STAIR_LAND) {
        const s = shared(g.cor, day), L = G.dist(s[0], s[1]), c = clear(g.cor), ys = c.y + 112 + 4; // laiptų juosta ~ 112 cm nuo šiaurinės sienos
        dW = Math.min(dw0 || N.DOOR_TYPES[o.dayDoor || 'int-glass'].w, Math.floor((c.y + c.h - 6 - ys) / 10) * 10);
        const cy = c.y + c.h - 6 - dW / 2, t = (cy - s[0][1]) / (s[1][1] - s[0][1]);
        dAt = Math.round(N.clamp(t * L, dW / 2 + 5, L - dW / 2 - 5));
      }
      door(g.cor, day, { type: o.dayDoor || (two ? 'opening' : 'int-glass'), w: dW, at: dAt });
      furnishDay(day, o.dayFurn || {});
      // langai: virtuvė (šiaurė), vakarai (valgomasis), pietūs – HST į terasą
      const c = clear(day);
      win(day, 'n', 'Dvivėris', { at: 20 + Math.min(180, (c.w - 150) / 2), h: 100, sill: 110 });
      if (Lw >= 520) win(day, 'n', 'Standartinis', { at: Lw - 120, h: 100, sill: 110 });
      win(day, 'w', TH.bigWin, { at: 62 + 120 + (D >= 1000 && Lw >= 380 ? 300 : 0) + 125 });
      if (o.dayExt) {
        win(day, 's', 'Platus', { at: 'c' });
        const ce = o.dayExt - (gal ? (o.gallery.w || 160) : 0); // kiemo pusės ilgis (be galerijos)
        win(day, 'e', 'Terasos HST', { at: D + ce / 2, w: Math.min(300, ce - 80) });
      } else win(day, 's', o.hstPreset || 'Terasos HST', { at: Lw / 2 + (Lw >= 500 ? 40 : 0), w: Math.min(o.hstW || 300, Lw - 120) });
    }
    // Garažas
    if (gr) {
      const gg = o.garage;
      const nb = (g.bottom.length ? g.bottom : g.top).slice().reverse().find((r) => shared(r, gr));
      if (nb) door(nb, gr, { type: 'int-fire', at: 'c' }); // EI 30 į garažą (priešgaisrinės taisyklės; norms.js „garage“)
      edoor(gr, 's', { type: gg.cars === 2 ? 'garage-double' : 'garage', color: TH.extDoorColor });
      FURN.garage(frame(gr, 's', 'start'), gg);
      if (gg.d >= 600) win(gr, 'e', 'Mažas');
      P._drives.push([W + 30, W + gg.w - 30, D + 20]);
    }
    // Sparnas (U forma)
    if (o.wing) {
      const wg = o.wing;
      let prev = (wg.x != null && g.bottom.find((r) => Math.abs(r._rect.x - wg.x) < 2)) || g.bottom.slice().reverse().find((r) => r._rect.x + r._rect.w === W) || g.cor;
      wingRooms.forEach((r) => {
        const sp = r._spec;
        if (r.type === 'garage') {
          edoor(r, 's', { type: sp.cars === 2 ? 'garage-double' : 'garage' });
          if (shared(prev, r)) door(prev, r, { type: 'int-fire', at: wg.w > 400 ? 'end' : 'c' });
          FURN.garage(frame(r, 's', 'start'), sp);
          P._drives.push([r._rect.x + 30, r._rect.x + r._rect.w - 30, r._rect.y + r._rect.h + 20]);
        } else {
          door(prev, r, { at: 'c' });
          wins(r, 'e', 1, defaultWin(r.type) || 'Standartinis');
          const fn = FURN[r.type];
          if (fn) fn(frame(r, 'n', 'start'), sp.fo || {});
        }
        prev = r;
      });
    }
    if (gal) {
      door(day, gal, { type: 'int-glass', at: 'c' });
      wins(gal, 'n', Math.max(1, Math.floor(gal._rect.w / 260)), 'Iki grindų');
      wins(gal, 's', Math.max(1, Math.floor(gal._rect.w / 360)), 'Standartinis');
    }
    // Įėjimas: pirmas apatinės juostos kambarys su ext
    // Terasa
    const tz = o.terrace || {};
    if (day && tz.d !== 0) {
      const td = tz.d || 350;
      if (o.dayExt) {
        const wx1 = o.wing ? (o.wing.x != null ? o.wing.x : W - o.wing.w) - 20 : W;
        zone('terrace', 'Terasa', Lw + 20, D + 20, Math.min(wx1 - Lw - 20, 600), Math.min(o.dayExt - 20 - (gal ? (o.gallery.w || 160) + 20 : 0), 500), tz.floor);
      } else zone('terrace', 'Terasa', 20, D + 20, Math.min(Lw + 100, Lw - 40 + 60), td, tz.floor);
    }
    if (o.pool) {
      const py = D + (o.dayExt || 0) + (tz.d || 350) + 120;
      zone('pool', 'Baseinas', 120, py, 800, 400);
      zone('terrace', 'Baseino terasa', 0, py + 400, 1040, 150, 'out-deck-grey');
    }
    if (o.after) o.after(P, { g, up, up2, bas, bas2, gal, day, W, D, Lw });
    return finish(o);
  }

  function zone(type, name, x, y, w, h, floor) {
    const r = room(0, type, name, Math.round(x), Math.round(y), Math.round(w), Math.round(h), floor ? { floor } : {});
    return r;
  }

  /** Užbaigia: durų kryptys, sklypas, įvažiavimas, takai, medžiai, stogas, fasadas. */
  /** Pastogės aukštas (N.Attic): pusaukštė sienelė knee; langai, kurie atsiremtų į nuožulnias lubas, keičiami stoglangiais. */
  function atticize(knee) {
    const top = N.topLevel(P), L = P.levels.find((l) => l.idx === top);
    if (!L || !N.Attic || !N.Attic.eligible(P, top)) return;
    L.knee = knee;
    P._rev = (P._rev || 0) + 1;
    if (N.Attic.convertWindows(P)) P._rev++;
  }

  function finish(o) {
    P.levels.sort((a, b) => a.idx - b.idx);
    if (o.roof) Object.assign(P.roof, o.roof);
    if (o.knee) atticize(o.knee);
    if (o.exterior) Object.assign(P.exterior, o.exterior);
    // A++: Kers > 1 (STR 2.01.02 2 priedo 89 p.) su šilumos siurbliu pasiekiama tik su saulės elektrine – numatytoji 3 kW (savininko sprendimas 2026-12-14)
    P.utilities = Object.assign({ solar: 3 }, P.utilities || {}, o.utilities || {});
    P.exterior.frame = TH.frameColor;
    // Sklypas
    const pts = [];
    P.rooms.forEach((r) => r.pts.forEach((v) => pts.push(v)));
    const bb = G.bbox(pts);
    const m = o.margins || [900, 800, 1100, 800]; // šiaurė, rytai, pietūs, vakarai
    P.site = Object.assign(P.site, {
      x: N.round(bb.x0 - m[3], 50), y: N.round(bb.y0 - m[0], 50),
      w: N.round(bb.w + m[1] + m[3], 50), d: N.round(bb.h + m[0] + m[2], 50),
      fence: o.fence || 'fence-panel',
    });
    const S = P.site;
    const sy1 = S.y + S.d;
    // Įvažiavimai iki sklypo krašto
    const entrance = P.openings.find((q) => q.kind === 'door' && N.DOOR_TYPES[q.type].ext && N.DOOR_TYPES[q.type].style !== 'garage' && q.level === 0);
    if (!P._drives.length) {
      // automobilių stovėjimo aikštelė šalia įėjimo
      const ex = entrance ? entrance.x : bb.x1 - 300;
      const dx = N.clamp(ex + 200, S.x + 50, S.x + S.w - 400);
      P._drives.push([dx, dx + 350, bb.y1 + 300]);
    }
    P._drives.forEach(([x0, x1, y]) => {
      const yy = Math.max(y, bb.y1 + 20);
      const r = zone('driveway', 'Įvažiavimas', x0, yy, x1 - x0, sy1 - yy - 10);
      if (overlapsAny(r)) P.rooms.splice(P.rooms.indexOf(r), 1);
    });
    if (entrance && entrance.y >= bb.y1 - 25) {
      const path = zone('patio', 'Takas', entrance.x - 70, entrance.y + 20, 140, Math.max(60, sy1 - entrance.y - 30));
      if (overlapsAny(path)) {
        // trumpas takelis prie durų
        P.rooms.splice(P.rooms.indexOf(path), 1);
        const p2 = zone('patio', 'Prie įėjimo', entrance.x - 90, entrance.y + 20, 180, 150);
        if (overlapsAny(p2)) P.rooms.splice(P.rooms.indexOf(p2), 1);
        else item(0, 'lamp-out', entrance.x + 120, entrance.y + 60, 0);
      } else {
        item(0, 'lamp-out', entrance.x + 110, entrance.y + 200, 0);
        item(0, 'mailbox', entrance.x + 110, sy1 - 60, 0);
      }
    }
    // Sodas
    const out = (cat, x, y, rot = 0, opt) => {
      const it = item(0, cat, x, y, rot, opt);
      if (!outdoorOk(it)) P.items.splice(P.items.indexOf(it), 1);
    };
    out('tree', S.x + 300, S.y + 300);
    out('conifer', S.x + S.w - 250, S.y + 250);
    out('tree-small', S.x + S.w - 300, sy1 - 450);
    out('tree-small', S.x + 250, sy1 - 350);
    for (let x = S.x + 200; x < S.x + S.w - 200; x += 140) out('thuja', x, S.y + 70);
    out('bush', S.x + 120, (S.y + sy1) / 2);
    out('bush', S.x + S.w - 120, (S.y + sy1) / 2 + 150);
    out('flowerbed', S.x + 200, sy1 - 120);
    if (o.garden !== 'min') {
      out('swing', S.x + 260, S.y + 650);
      out('trampoline', S.x + S.w - 300, S.y + 650);
    }
    const terr = P.rooms.find((r) => r.type === 'terrace' && r.level === 0);
    if (terr) {
      const b = G.bbox(terr.pts);
      if (b.w >= 300 && b.h >= 300) out('out-table', b.x0 + Math.min(b.w / 2, 170), b.y0 + b.h / 2);
      if (b.w >= 520) out('grill', b.x1 - 80, b.y0 + 50, 0);
    }
    const pool = P.rooms.find((r) => r.type === 'pool');
    if (pool) {
      const b = G.bbox(pool.pts);
      out('lounger', b.x1 + 80, b.y0 + 120, 0);
      out('lounger', b.x1 + 80, b.y0 + 230, 0);
    }
    // šilumos siurblio lauko blokas prie techninės patalpos
    const tech = P.rooms.find((r) => r.type === 'tech' && r.level === 0);
    if (tech) {
      const t = tech._rect;
      const g0 = geo(0);
      const cand = [[t.x + t.w / 2, t.y - 50, 0], [t.x + t.w / 2, t.y + t.h + 50, 180], [t.x + t.w + 50, t.y + t.h / 2, 90], [t.x - 50, t.y + t.h / 2, 270]];
      for (const c of cand) {
        const inside = P.rooms.some((r) => r.level === 0 && G.inPoly([c[0], c[1]], r.pts));
        if (!inside) { const it = item(0, 'heatpump-out', c[0], c[1], c[2]); if (!outdoorOk(it)) P.items.splice(P.items.indexOf(it), 1); else break; }
      }
      void g0;
    }
    if (o.extras) o.extras(P, S);
    fixDoors();
    // išvalymas
    P.rooms.forEach((r) => { delete r._rect; delete r._spec; });
    delete P._drives; delete P._out;
    P._rev = (P._rev || 0) + 1;
    N.invalidate();
    return P;
  }
  function overlapsAny(r) {
    const b = G.bbox(r.pts);
    return P.rooms.some((q) => q !== r && q.level === r.level && (() => {
      const c = G.bbox(q.pts);
      return Math.min(b.x1, c.x1) - Math.max(b.x0, c.x0) > 1 && Math.min(b.y1, c.y1) - Math.max(b.y0, c.y0) > 1;
    })());
  }
  function outdoorOk(it) {
    const d = N.itemDims(it);
    const pts = G.itemPts(it, d.w, d.d);
    const S = P.site;
    if (pts.some((p) => p[0] < S.x || p[1] < S.y || p[0] > S.x + S.w || p[1] > S.y + S.d)) return false;
    const grow = 30;
    for (const r of P.rooms) {
      if (r.level !== 0) continue;
      const out = N.isOutdoor(r);
      const b = G.bbox(r.pts);
      const ib = G.bbox(pts);
      const g = out && !['terrace', 'pool', 'driveway', 'patio'].includes(r.type) ? 0 : out ? (r.type === 'terrace' && ['out-table', 'grill'].includes(it.cat) ? -1e9 : 0) : grow;
      if (g === -1e9) continue;
      if (Math.min(b.x1 + g, ib.x1) - Math.max(b.x0 - g, ib.x0) > 0 && Math.min(b.y1 + g, ib.y1) - Math.max(b.y0 - g, ib.y0) > 0) return false;
    }
    for (const q of P.items) {
      if (q === it || q.level !== 0 || !N.ITEMS[q.cat].outdoor) continue;
      const dq = N.itemDims(q);
      const bq = G.bbox(G.itemPts(q, dq.w, dq.d)), ib = G.bbox(pts);
      if (Math.min(bq.x1, ib.x1) - Math.max(bq.x0, ib.x0) > 0 && Math.min(bq.y1, ib.y1) - Math.max(bq.y0, ib.y0) > 0) return false;
    }
    return true;
  }
  /** Durų varstymo pusė – į kambarį _into, vyris – arčiau artimiausio kampo. */
  function fixDoors() {
    dirty = true;
    const lv = [...new Set(P.openings.map((q) => q.level))];
    lv.forEach((li) => {
      const g = geo(li);
      g.openings.forEach(({ o, wall, along }) => {
        if (o.kind !== 'door' || !wall || !o._into) return;
        const rm = P.rooms.find((r) => r.id === o._into);
        const dx = wall.b[0] - wall.a[0], dy = wall.b[1] - wall.a[1];
        const L = Math.hypot(dx, dy);
        const nx = -dy / L, ny = dx / L;
        const off = wall.t / 2 + 25;
        const test = [o.x + nx * off, o.y + ny * off];
        const into = rm && G.inPoly(test, rm.pts);
        o.flip = !into;
        const sn = into ? [nx, ny] : [-nx, -ny];
        // artimiausias kambario kraštinės, ant kurios durys, galas
        let best = null;
        if (rm) {
          const n = rm.pts.length;
          for (let i = 0; i < n; i++) {
            const A = rm.pts[i], B = rm.pts[(i + 1) % n];
            const pr = G.proj(A, B, [o.x, o.y]);
            if (pr.d < 1.5 && pr.t > 0 && pr.t < 1) best = G.dist(A, [o.x, o.y]) < G.dist(B, [o.x, o.y]) ? A : B;
          }
        }
        if (!best) best = along < L / 2 ? wall.a : wall.b;
        const f = [-sn[0], -sn[1]]; // žiūrima į duris
        const right = [-f[1], f[0]];
        const v = [best[0] - o.x, best[1] - o.y];
        o.hinge = v[0] * right[0] + v[1] * right[1] > 0 ? 'r' : 'l';
      });
    });
    P.openings.forEach((q) => delete q._into);
  }

  /** Veidrodinė kopija (dvibučiui). */
  function mirrorInto(p, axis) {
    const map = new Map();
    const nid = (id) => { if (!map.has(id)) map.set(id, N.uid(id[0])); return map.get(id); };
    const rooms = p.rooms.map((r) => Object.assign(N.clone(r), { id: nid(r.id), pts: r.pts.map((v) => [2 * axis - v[0], v[1]]).reverse() }));
    const ops = p.openings.map((q) => {
      const c = N.clone(q);
      c.id = nid(q.id); c.x = 2 * axis - q.x;
      if (q.kind === 'door') c.hinge = q.hinge === 'l' ? 'r' : 'l';
      return c;
    });
    const its = p.items.map((q) => Object.assign(N.clone(q), { id: nid(q.id), x: 2 * axis - q.x, rot: (360 - (q.rot || 0)) % 360 }));
    return { rooms, ops, its };
  }

  /* ---------- Šablonų sąrašas ---------- */
  const T = [];
  // K3: šablono pataisos (konstrukcijos, sąramos, energija, langai) – iš anksto apskaičiuotos ir saugomos app/js/p-sablonai-baziniai.js
  // (N.TPL_BASE_FIX[id], tools/sablonai-baziniai.js); pritaikomos tuo pačiu N.TplPlus.applyFix kaip papildomiems šablonams
  const withFix = (id, build) => () => { const f = (N.TPL_BASE_FIX || {})[id]; const p = build(); return f && N.TplPlus ? N.TplPlus.applyFix(N.normalize(p), f) : p; };
  const def = (id, name, desc, tags, build) => T.push({ id, name, desc, tags, build: withFix(id, build) });

  def('cabin-40', 'Namelis', 'Kompaktiškas namelis vienam ar dviem: atvira virtuvė su svetaine, miegamasis ir vonia.', ['vienaaukštis', 'kompaktiškas'], () =>
    house({
      id: 'cabin-40', name: 'Namelis', W: 1000, D: 640, Lw: 520, Ht: 340, Cw: 120,
      top: [['bedroom', 'Miegamasis', '*', { win: 'Dvivėris' }]],
      bottom: [['bath', 'Vonia', 260, { ext: false }], ['hall', 'Prieškambaris', '*', { ext: { type: 'ext-glass' } }]],
      dayFurn: { noIsland: true, kitchenLen: 240 }, hstW: 240, terrace: { d: 300 },
      theme: { day: 'fl-pine', night: 'fl-pine', wall: 'paint-warm-white', bed: 'paint-sage', frameColor: '#6b4a33', frame: 'pvcl', extDoor: 'ext-glass', extDoorColor: '#6b4a33', wood: '#e4d6c2', fabric: '#6f7d5c', ceil: 'ceil-wood-light', tile: 'tile-white-metro' },
      roof: { type: 'gable', pitch: 40, overhang: 50, cover: 'roof-seam-graphite' },
      exterior: { facade: 'fac-wood-natural', plinth: '#3b3f45' },
      fence: 'fence-wood', margins: [700, 600, 900, 600], garden: 'min',
    })
  );

  def('jaukus-80', 'Jaukus dviejų miegamųjų', 'Vieno aukšto namas su dviem miegamaisiais ir erdvia svetaine prie terasos.', ['vienaaukštis', 'kompaktiškas'], () =>
    house({
      id: 'jaukus-80', name: 'Jaukus dviejų miegamųjų', W: 1320, D: 880, Lw: 560, Ht: 380, Cw: 150,
      top: [['bedroom', 'Miegamasis', 380], ['kids', 'Vaikų kambarys', '*']],
      bottom: [['hall', 'Prieškambaris', 230, { ext: {} }], ['bath', 'Vonia', 270, { fo: { washer: true } }], ['tech', 'Techninė patalpa', '*']],
      theme: { day: 'fl-oak-white', night: 'fl-oak-white', bed: 'paint-blue-mist', kids: 'paint-mint', fabric: '#d8d0c4', wood: '#e4d6c2', tile: 'tile-sand', wet: 'fl-tile-beige', frameColor: '#ffffff', extDoor: 'ext-classic', extDoorColor: '#2f3338', frame: 'pvcA' },
      roof: { type: 'gable', pitch: 35, overhang: 50, cover: 'roof-concrete-graphite' },
      exterior: { facade: 'fac-plaster-white', plinth: '#55595f' },
    })
  );

  def('seimos-100', 'Šeimos namas', 'Trijų miegamųjų vieno aukšto namas su atskira vonia ir WC.', ['vienaaukštis'], () =>
    house({
      id: 'seimos-100', name: 'Šeimos namas', W: 1540, // K3: vaikų kambariai ≥ 2,6 m grynojo pločio
      D: 960, Lw: 580, Ht: 420, Cw: 150,
      top: [['bedroom', 'Tėvų miegamasis', 380], ['kids', 'Vaikų kambarys', 290], ['kids', 'Vaikų kambarys', '*']],
      bottom: [['hall', 'Prieškambaris', 250, { ext: {} }], ['wc', 'WC', 140], ['bath', 'Vonia', 280], ['tech', 'Techninė patalpa', '*']],
      theme: { day: 'fl-oak-natural', night: 'fl-lam-oak', kids: 'paint-sky', bed: 'paint-sand', fabric: '#3e4a5c', wood: '#c9a27a', kitchen: '#3b3f45', tile: 'tile-grey-big', frameColor: '#2f3338', frame: 'pvcA' },
      roof: { type: 'gable', pitch: 30, overhang: 60, cover: 'roof-concrete-brown' },
      exterior: { facade: 'fac-plaster-cream', accent: 'fac-wood-natural', plinth: '#55595f' },
    })
  );

  // Dažniausias LT užsakymas: ~120 m² vieno aukšto namas su prijungtu vienviečiu garažu po atskiru žemesniu stogu (p.roofs – „Atskiri stogai“)
  def('su-garazu-120', 'Vienaaukštis su garažu', 'Trijų miegamųjų ~120 m² vieno aukšto namas su prijungtu garažu po atskiru žemesniu stogu.', ['vienaaukštis', 'su garažu', 'populiarus'], () =>
    house({
      id: 'su-garazu-120', name: 'Vienaaukštis su garažu', W: 1460, // K3: vaikų kambariai ≥ 2,6 m
      D: 960, Lw: 580, Ht: 420, Cw: 150,
      top: [['bedroom', 'Tėvų miegamasis', 300], ['kids', 'Vaikų kambarys', 290], ['kids', 'Vaikų kambarys', '*']],
      bottom: [['hall', 'Prieškambaris', 250, { ext: {} }], ['wc', 'WC', 140], ['bath', 'Vonia', 280], ['tech', 'Techninė patalpa', '*']],
      garage: { w: 400, d: 640, cars: 1 },
      theme: { day: 'fl-oak-natural', night: 'fl-lam-oak', kids: 'paint-mint', bed: 'paint-sand', fabric: '#6b6f75', wood: '#c9a27a', kitchen: '#f2f2ef', tile: 'tile-grey-big', frameColor: '#2f3338' },
      roof: { type: 'gable', pitch: 35, overhang: 50, cover: 'roof-concrete-graphite' },
      exterior: { facade: 'fac-plaster-white', accent: 'fac-wood-natural', plinth: '#3b3f45' },
      after: (P) => {
        const gr = P.rooms.find((r) => r.type === 'garage');
        if (gr) P.roofs = [{ id: 'rf-garage', rooms: [gr.id], type: 'gable', pitch: 22, overhang: 40, finish: 'membrane', parapet: 45, fall: 'auto' }];
      },
    })
  );

  def('erdvus-120', 'Erdvus vienaaukštis', 'Vieno aukšto namas su trimis miegamaisiais, kabinetu ir keturšlaičiu stogu.', ['vienaaukštis'], () =>
    house({
      id: 'erdvus-120', name: 'Erdvus vienaaukštis', W: 1680, D: 1040, Lw: 620, Ht: 430, Cw: 150,
      top: [['bedroom', 'Miegamasis', 400, { fo: { dresser: true } }], ['bath', 'Vonia', 260, { via: 'prev', fo: { free: false } }], ['kids', 'Vaikų kambarys', '*']],
      bottom: [['hall', 'Prieškambaris', 260, { ext: { type: 'ext-glass' } }], ['wc', 'WC', 150], ['office', 'Kabinetas', 300], ['kids', 'Vaikų kambarys', '*']],
      theme: { day: 'fl-herring-oak', night: 'fl-oak-natural', bed: 'paint-blue-mist', kids: 'paint-blush', office: 'paint-sage', fabric: '#8c8f94', wood: '#6e4a32', kitchen: '#f2f2ef', tile: 'tile-marble', wet: 'fl-tile-marble', frameColor: '#2f3338', intDoor: 'int-groove' },
      roof: { type: 'hip', pitch: 25, overhang: 60, cover: 'roof-ceramic-black' },
      exterior: { facade: 'fac-plaster-grey', plinth: '#3b3f45' }, dayFurn: { fireplace: true },
    })
  );

  def('l-150', 'L formos namas', 'L formos namas su keturiais miegamaisiais ir apsaugota terasa tarp sparnų.', ['vienaaukštis', 'L formos'], () =>
    house({
      id: 'l-150', name: 'L formos namas', W: 1840, D: 1000, Lw: 580, dayExt: 420, Ht: 430, Cw: 150,
      top: [['bedroom', 'Tėvų miegamasis', 420], ['wardrobe', 'Drabužinė', 180, { via: 'prev', win: false }], ['bath', 'Vonia', 260, { via: 'prev' }], ['kids', 'Vaikų kambarys', '*']],
      bottom: [['hall', 'Prieškambaris', 280, { ext: {} }], ['wc', 'WC', 150], ['tech', 'Techninė patalpa', 200], ['kids', 'Vaikų kambarys', 300], ['bedroom', 'Svečių kambarys', '*']],
      theme: { day: 'fl-oak-smoked', night: 'fl-oak-smoked', bed: 'paint-olive', kids: 'paint-sky', fabric: '#6f7d5c', wood: '#6e4a32', kitchen: '#5f6f5a', tile: 'tile-green', wet: 'fl-tile-terrazzo', frameColor: '#111214', frame: 'alu', extDoor: 'ext-pivot', extDoorColor: '#111214' },
      roof: { type: 'gable', pitch: 30, overhang: 40, cover: 'roof-seam-black' },
      exterior: { facade: 'fac-plaster-white', accent: 'fac-wood-black', plinth: '#2b2b2b' },
    })
  );

  def('su-garazu-180', 'Vienaaukštis su garažu ir baseinu', 'Didelis vieno aukšto namas su dvivietčiu garažu, kabinetu ir skalbykla.', ['vienaaukštis', 'su garažu', 'didelis'], () =>
    house({
      id: 'su-garazu-180', name: 'Vienaaukštis su garažu ir baseinu', W: 2100, D: 1120, Lw: 700, Ht: 450, Cw: 150,
      top: [['bedroom', 'Tėvų miegamasis', 440, { fo: { dresser: true } }], ['bath', 'Tėvų vonia', 280, { via: 'prev', fo: { free: true } }], ['kids', 'Vaikų kambarys', 340], ['kids', 'Vaikų kambarys', '*']],
      bottom: [['hall', 'Prieškambaris', 300, { ext: { type: 'ext-alu-side' } }], ['wc', 'WC', 160], ['office', 'Kabinetas', 320], ['bath', 'Vonia', 260], ['laundry', 'Skalbykla', 200], ['tech', 'Techninė patalpa', '*']],
      garage: { w: 620, d: 640, cars: 2 },
      theme: { day: 'fl-tile-wood', night: 'fl-oak-natural', bed: 'paint-blue-mist', kids: 'paint-lavender', office: 'paint-navy', fabric: '#d8d0c4', wood: '#c9a27a', kitchen: '#3b3f45', tile: 'tile-grey-big', wet: 'fl-tile-dark', frameColor: '#2f3338', extDoor: 'ext-alu-side', intDoor: 'int-hidden', door: '#f5f5f2' },
      roof: { type: 'hip', pitch: 22, overhang: 70, cover: 'roof-concrete-graphite' },
      exterior: { facade: 'fac-plaster-white', accent: 'fac-stone', plinth: '#3b3f45' }, pool: true,
    })
  );

  def('atriumas-170', 'Namas su atriumu', 'U formos namas su vidiniu kiemu-terasa, garažu sparne ir plokščiu stogu.', ['vienaaukštis', 'plokščias stogas', 'su garažu', 'didelis'], () =>
    house({
      id: 'atriumas-170', name: 'Namas su atriumu', W: 1920, D: 1000, Lw: 560, dayExt: 450, Ht: 430, Cw: 150,
      top: [['bedroom', 'Miegamasis', 420], ['bath', 'Vonia', 260, { via: 'prev' }], ['kids', 'Vaikų kambarys', 320], ['kids', 'Vaikų kambarys', '*']],
      bottom: [['hall', 'Prieškambaris', 280, { ext: {} }], ['wc', 'WC', 150], ['office', 'Kabinetas', 300], ['laundry', 'Skalbykla', 220], ['tech', 'Techninė patalpa', '*']],
      wing: { w: 420, rooms: [['garage', 'Garažas', 640, { cars: 1 }]] },
      theme: { day: 'fl-micro-light', night: 'fl-oak-white', bed: 'paint-light-grey', kids: 'paint-sage', office: 'paint-graphite', fabric: '#2d2e30', wood: '#e4d6c2', kitchen: '#f2f2ef', tile: 'tile-terrazzo', wet: 'fl-micro-grey', frameColor: '#111214', frame: 'alu', extDoor: 'ext-pivot', extDoorColor: '#111214', bigWin: 'Iki grindų' },
      roof: { type: 'flat', pitch: 2, overhang: 30, cover: 'roof-pvc-grey' },
      exterior: { facade: 'fac-plaster-white', accent: 'fac-wood-thermo', plinth: '#2b2b2b' }, fence: 'fence-slat',
    })
  );

  def('barn-90', 'Barnhouse', 'Ilgas ir siauras barnhouse stiliaus namas su skarda dengtu stogu be karnizų.', ['vienaaukštis', 'barnhouse'], () =>
    house({
      id: 'barn-90', name: 'Barnhouse', W: 1700, D: 760, Lw: 620, Ht: 330, Cw: 140,
      top: [['bedroom', 'Miegamasis', 380], ['bath', 'Vonia', 240], ['kids', 'Vaikų kambarys', '*']],
      bottom: [['hall', 'Prieškambaris', 240, { ext: { type: 'ext-glass' } }], ['tech', 'Techninė patalpa', 180], ['office', 'Kabinetas', '*']],
      dayFurn: { noIsland: true },
      theme: { day: 'fl-ash-grey', night: 'fl-ash-grey', bed: 'paint-light-grey', fabric: '#8c8f94', wood: '#2b2b2c', kitchen: '#3b3f45', tile: 'tile-black', wet: 'fl-tile-dark', frameColor: '#111214', frame: 'alu', extDoorColor: '#111214', bigWin: 'Iki grindų', ceil: 'ceil-wood-light' },
      roof: { type: 'barn', pitch: 45, overhang: 0, cover: 'roof-seam-black' },
      exterior: { facade: 'fac-wood-black', plinth: '#2b2b2b', insFloor: 30 }, fence: 'fence-slat',
    })
  );

  def('barn-15', 'Barnhouse 1,5 aukšto', 'Barnhouse su antresole: dienos zona apačioje, miegamieji po stogu.', ['su mansarda', 'barnhouse'], () =>
    house({
      id: 'barn-15', name: 'Barnhouse 1,5 aukšto', W: 1450, D: 820, Lw: 600, Ht: 290, Cw: 240,
      // laiptai holo šiaurinėje pusėje: WC – pietinėje eilėje prie prieškambario (šiaurėje jo durys likdavo už laiptų)
      top: [['office', 'Kabinetas', 400], ['laundry', 'Skalbykla', '*']],
      bottom: [['hall', 'Prieškambaris', 300, { ext: {} }], ['wc', 'WC', 170, { win: 'Mažas' }], ['tech', 'Techninė patalpa', '*']],
      upper: { height: 250, x0: 0, top: [['bedroom', 'Miegamasis', 420], ['wardrobe', 'Drabužinė', 180, { via: 'prev', win: false }], ['kids', 'Vaikų kambarys', 380], ['bath', 'Vonia', '*']], bottom: [['kids', 'Vaikų kambarys', 420], ['kids', 'Vaikų kambarys', 400], ['storage', 'Sandėliukas', '*', { win: false }]] },
      dayFurn: { noIsland: true },
      theme: { day: 'fl-micro-grey', night: 'fl-oak-natural', bed: 'paint-sage', kids: 'paint-sky', fabric: '#b0623f', wood: '#c9a27a', kitchen: '#2d2e30', tile: 'tile-white-metro', wet: 'fl-tile-hex', frameColor: '#111214', frame: 'woodal', extDoorColor: '#111214', bigWin: 'Iki grindų' },
      knee: 130, // siauras barnhouse (8,2 m): aukštesnė sienelė, kad kambariai liktų naudingi
      roof: { type: 'barn', pitch: 45, overhang: 0, cover: 'roof-seam-graphite' },
      exterior: { facade: 'fac-wood-thermo', upper: 'fac-wood-thermo', plinth: '#2b2b2b' }, fence: 'fence-wood',
    })
  );

  def('mansarda-130', 'Namas su mansarda', 'Namas su gyvenama mansarda ir laužtiniu stogu: dienos zona apačioje, miegamieji viršuje.', ['su mansarda'], () =>
    house({
      id: 'mansarda-130', name: 'Namas su mansarda', W: 1260, D: 960, Lw: 560, Ht: 380, Cw: 240,
      top: [['bedroom', 'Svečių kambarys', 380], ['wc', 'WC', '*', { win: 'Mažas' }]],
      bottom: [['hall', 'Prieškambaris', 260, { ext: {} }], ['tech', 'Techninė patalpa', '*']],
      upper: { height: 250, top: [['bedroom', 'Miegamasis', 440], ['bath', 'Vonia', 280], ['kids', 'Vaikų kambarys', '*']], bottom: [['kids', 'Vaikų kambarys', 400], ['office', 'Kabinetas', 340], ['storage', 'Sandėliukas', '*', { win: false }]] },
      theme: { day: 'fl-oak-natural', night: 'fl-lam-oak', bed: 'paint-blush', kids: 'paint-mint', fabric: '#d8d0c4', wood: '#c9a27a', kitchen: '#d8cbb6', tile: 'tile-sand', frameColor: '#6b4a33', frame: 'pvcA', extDoorColor: '#6b4a33' },
      knee: 100,
      roof: { type: 'mansard', pitch: 60, overhang: 50, cover: 'roof-ceramic-red' },
      exterior: { facade: 'fac-plaster-cream', upper: 'fac-plaster-cream', plinth: '#6b4535', insFloor: 30 }, fence: 'fence-wood',
    })
  );

  def('klasika-mansarda', 'Klasika su mansarda', 'Klasikinis dvišlaitis namas su stačiu stogu ir trimis miegamaisiais mansardoje.', ['su mansarda'], () =>
    house({
      id: 'klasika-mansarda', name: 'Klasika su mansarda', W: 1200, D: 1000, Lw: 560, Ht: 400, Cw: 240,
      // holo šiaurinėje sienoje – laiptai: durys tik abiejuose laiptų galuose (WC vakaruose, kabinetas rytuose), sandėliukas – pietinėje eilėje
      top: [['wc', 'WC', 170, { win: 'Mažas' }], ['office', 'Kabinetas', '*']],
      bottom: [['hall', 'Prieškambaris', 280, { ext: { type: 'ext-classic' } }], ['storage', 'Sandėliukas', 140, { win: false }], ['tech', 'Techninė patalpa', '*']],
      upper: { height: 250, top: [['bath', 'Vonia', 280], ['bedroom', 'Miegamasis', 420], ['wardrobe', 'Drabužinė', 180, { via: 'prev', win: false }], ['storage', 'Sandėliukas', '*', { win: false }]], bottom: [['kids', 'Vaikų kambarys', 400], ['kids', 'Vaikų kambarys', 400], ['bedroom', 'Svečių kambarys', '*']] },
      theme: { day: 'fl-herring-light', night: 'fl-oak-white', bed: 'paint-blue-mist', kids: 'paint-blush', fabric: '#e9e6df', wood: '#e4d6c2', kitchen: '#f2f2ef', tile: 'tile-white-metro', wet: 'fl-tile-hex', frameColor: '#ffffff', frame: 'pvcA', intDoor: 'int-panel', extDoor: 'ext-classic', extDoorColor: '#1f3a5f' },
      knee: 100,
      roof: { type: 'gable', pitch: 45, overhang: 50, cover: 'roof-ceramic-engobe' },
      exterior: { facade: 'fac-plaster-white', upper: 'fac-plaster-white', plinth: '#55595f' }, fence: 'fence-wood',
    })
  );

  def('kubas-160', 'Kubas su terasa ant stogo', 'Dviejų aukštų kubo formos namas su plokščiu stogu-terasa.', ['dviaukštis', 'plokščias stogas', 'terasa ant stogo'], () =>
    house({
      id: 'kubas-160', name: 'Kubas su terasa ant stogo', W: 1100, D: 1000, Lw: 520, Ht: 400, Cw: 240,
      // holas (5,8 m) trumpesnis už laiptus su durimis abiejuose galuose (≥ 6,2 m): šiaurėje – vienas kabinetas, WC – pietinėje eilėje;
      // 2 aukšte koridoriaus šiaurėje – anga ir laiptai į stogą, todėl šiaurėje tik miegamasis su drabužine ir vonia (per miegamąjį), bendra vonia – pietuose
      top: [['office', 'Kabinetas', '*']],
      bottom: [['hall', 'Prieškambaris', 260, { ext: { type: 'ext-pivot' } }], ['wc', 'WC', 150, { win: 'Mažas' }], ['tech', 'Techninė patalpa', '*']],
      upper: { height: 280, top: [['wardrobe', 'Drabužinė', 240, { via: 'next', win: false }], ['bedroom', 'Miegamasis', 520], ['bath', 'Vonia', '*', { via: 'prev' }]], bottom: [['kids', 'Vaikų kambarys', 380], ['bath', 'Vonia', 260], ['kids', 'Vaikų kambarys', '*']] },
      dayFurn: { noIsland: true },
      theme: { day: 'fl-micro-light', night: 'fl-oak-natural', bed: 'paint-light-grey', kids: 'paint-sky', fabric: '#2d2e30', wood: '#2b2b2c', kitchen: '#f2f2ef', tile: 'tile-grey-big', wet: 'fl-micro-grey', frameColor: '#111214', frame: 'alu', extDoor: 'ext-pivot', extDoorColor: '#111214', bedWin: 'Iki grindų', bigWin: 'Panoraminis' },
      roof: { type: 'terrace', pitch: 2, overhang: 0, cover: 'roof-pvc-grey' }, roofStairs: 'stairs-spiral',
      exterior: { facade: 'fac-plaster-white', upper: 'fac-fc-dark', plinth: '#2b2b2b', insWall: 30, insFloor: 30 }, fence: 'fence-slat',
    })
  );

  def('dviaukstis-terasa', 'Dviaukštis su terasa 2 aukšte', 'Antras aukštas mažesnis – virš svetainės įrengta didelė terasa.', ['dviaukštis', 'terasa ant stogo'], () =>
    house({
      id: 'dviaukstis-terasa', name: 'Dviaukštis su terasa 2 aukšte', W: 1480, // K3: kabinetas ≥ 2,6 m
      D: 1000, Lw: 600, Ht: 400, Cw: 240,
      // svečių vonia – per svečių kambarį: holo šiaurinėje sienoje laiptai, durys lieka tik jų galuose
      top: [['bedroom', 'Svečių kambarys', 380], ['bath', 'Vonia', 200, { win: 'Vonios', via: 'prev' }], ['office', 'Kabinetas', '*']],
      bottom: [['hall', 'Prieškambaris', 280, { ext: {} }], ['wc', 'WC', 150], ['tech', 'Techninė patalpa', '*']],
      upper: { height: 280, x0: 600, top: [['bedroom', 'Miegamasis', 400], ['wardrobe', 'Drabužinė', 180, { via: 'prev', win: false }], ['bath', 'Vonia', '*']], bottom: [['kids', 'Vaikų kambarys', 440], ['kids', 'Vaikų kambarys', '*']] },
      theme: { day: 'fl-oak-natural', night: 'fl-oak-natural', bed: 'paint-sand', kids: 'paint-sage', fabric: '#8c8f94', wood: '#c9a27a', kitchen: '#5f6f5a', tile: 'tile-sand', frameColor: '#2f3338' },
      roof: { type: 'hip', pitch: 22, overhang: 50, cover: 'roof-concrete-graphite', exposed: 'terrace' },
      exterior: { facade: 'fac-plaster-white', upper: 'fac-wood-natural', plinth: '#3b3f45' },
      after(p, c) {
        // išėjimas į terasą iš 2 aukšto
        const r = c.up.top[0];
        win(r, 'w', 'Terasos HST', { w: 240 });
      },
    })
  );

  def('su-rusiu', 'Namas su rūsiu', 'Vieno aukšto namas su rūsiu: pirtis, sporto salė, sandėlis ir techninė patalpa.', ['vienaaukštis', 'su rūsiu'], () =>
    house({
      id: 'su-rusiu', name: 'Namas su rūsiu', W: 1600, D: 1060, Lw: 600, Ht: 410, Cw: 240,
      top: [['bedroom', 'Miegamasis', 380], ['kids', 'Vaikų kambarys', 320], ['kids', 'Vaikų kambarys', '*']],
      bottom: [['hall', 'Prieškambaris', 260, { ext: {} }], ['bath', 'Vonia', 280], ['wc', 'WC', 150], ['laundry', 'Skalbykla', '*']],
      basement: { top: [['gym', 'Sporto salė', 440, { win: false }], ['sauna', 'Pirtis', 240, { win: false }], ['bath', 'Dušas', '*', { win: false, via: 'prev' }]], bottom: [['tech', 'Techninė patalpa', 300, { win: false }], ['storage', 'Sandėlis', 300, { win: false }], ['cinema', 'Kino kambarys', '*', { win: false }]] },
      theme: { day: 'fl-oak-natural', night: 'fl-oak-natural', bed: 'paint-blue-mist', kids: 'paint-mint', fabric: '#3e4a5c', wood: '#c9a27a', kitchen: '#f2f2ef', tile: 'tile-blue', wet: 'fl-tile-grey', frameColor: '#2f3338', tech: 'fl-epoxy-grey' },
      roof: { type: 'gable', pitch: 35, overhang: 50, cover: 'roof-concrete-red' },
      exterior: { facade: 'fac-brick-red', plinth: '#55595f' },
    })
  );

  def('miesto-3', 'Siauras miesto namas', 'Trijų aukštų siauras namas mažam miesto sklypui su plokščiu stogu.', ['dviaukštis', 'plokščias stogas', 'kompaktiškas'], () =>
    house({
      id: 'miesto-3', name: 'Siauras miesto namas', W: 760, D: 1160, Lw: 0, Ht: 520, Cw: 240,
      top: [['kitchen', 'Virtuvė su valgomuoju', '*', { win: 'Iki grindų', wins: 2, end: 'start' }]],
      // trys aukštai 7,6 m pločio name: U formos laiptai vieni virš kitų (laiptinė rytiniame koridoriaus gale); tiesūs antri laiptai
      // stovėdavo ant pirmųjų angos. Durys – vakariau laiptų: techninė – per prieškambarį, vonios – vakariniame gale
      bottom: [['wc', 'WC', 160], ['hall', 'Prieškambaris', 300, { ext: { type: 'ext-glass' } }], ['tech', 'Techninė', '*', { via: 'prev' }]],
      upper: { height: 280, stairs: 'stairs-u', top: [['living', 'Svetainė', '*', { win: 'Iki grindų', wins: 2 }]], bottom: [['bath', 'Vonia', 260], ['office', 'Kabinetas', '*', { wins: 2 }]] },
      upper2: { height: 280, top: [['bedroom', 'Miegamasis', '*', { fo: { dresser: true } }], ['wardrobe', 'Drabužinė', 200, { via: 'prev', win: false }]], bottom: [['bath', 'Vonia', 280], ['kids', 'Vaikų kambarys', '*']] },
      theme: { day: 'fl-herring-dark', night: 'fl-oak-smoked', bed: 'paint-navy', kids: 'paint-blush', fabric: '#b0623f', wood: '#6e4a32', kitchen: '#1f3a5f', tile: 'tile-black', wet: 'fl-tile-terrazzo', frameColor: '#111214', frame: 'alu', extDoorColor: '#111214', intDoor: 'int-hidden' },
      roof: { type: 'flat', pitch: 2, overhang: 0, cover: 'roof-gravel' },
      exterior: { facade: 'fac-brick-brown', upper: 'fac-brick-brown', plinth: '#2b2b2b' },
      margins: [900, 500, 1100, 500], garden: 'min', fence: 'fence-hedge', // K3: užstatymo intensyvumas ≤ bendrosios normos
    })
  );

  def('dvibutis', 'Sublokuotas namas', 'Du veidrodiniai dviejų aukštų butai su bendra siena ir atskirais įėjimais.', ['dviaukštis', 'didelis'], () => {
    const p = house({
      id: 'dvibutis', name: 'Sublokuotas namas', W: 900, D: 1020, // K3: svetainė ≥ 3,3 m ir ≥ 16 m² (gilesnė apatinė juosta, siauresnis prieškambaris ir WC)
      Lw: 0, Ht: 400, Cw: 240,
      top: [['kitchen', 'Virtuvė su valgomuoju', '*', { win: 'Iki grindų', wins: 2, furn: 'kitchen', end: 'start' }]],
      bottom: [['hall', 'Prieškambaris', 240, { ext: {} }], ['wc', 'WC', 150], ['living', 'Svetainė', '*', { win: 'Platus', furn: 'living' }]],
      upper: { height: 270, top: [['bedroom', 'Miegamasis', 400], ['wardrobe', 'Drabužinė', 220, { via: 'prev', win: false }], ['bath', 'Vonia', '*']], bottom: [['kids', 'Vaikų kambarys', 440], ['kids', 'Vaikų kambarys', '*']] },
      theme: { day: 'fl-lam-light', night: 'fl-lam-light', bed: 'paint-sky', kids: 'paint-sage', fabric: '#d8d0c4', wood: '#e4d6c2', kitchen: '#f2f2ef', tile: 'tile-white-big', frameColor: '#2f3338' },
      roof: { type: 'gable', pitch: 30, overhang: 50, cover: 'roof-concrete-graphite' },
      exterior: { facade: 'fac-plaster-white', upper: 'fac-wood-grey', plinth: '#3b3f45' },
      margins: [900, 300, 1000, 900], garden: 'min',
    });
    // veidrodinis antras butas (be sodo daiktų, jie lieka abiems)
    const m = mirrorInto({ rooms: p.rooms.filter((r) => !N.isOutdoor(r) || r.type !== 'lawn'), openings: p.openings, items: p.items.filter((q) => !N.ITEMS[q.cat].outdoor) }, 900);
    const ib = G.bbox(p.rooms.filter((r) => !N.isOutdoor(r)).flatMap((r) => r.pts));
    p.rooms.push(...m.rooms.filter((r) => !N.isOutdoor(r) || G.bbox(r.pts).x0 >= 900));
    p.openings.push(...m.ops);
    p.items.push(...m.its);
    p.site.w = N.round(2 * (900 - p.site.x), 50);
    p.items = p.items.filter((q) => !N.ITEMS[q.cat].outdoor || (q.x > p.site.x + 60 && q.x < p.site.x + p.site.w - 60 && !(q.x > ib.x0 && q.x < 2 * 900 - ib.x0 && q.y > ib.y0 && q.y < ib.y1)));
    p._rev++;
    N.invalidate();
    return p;
  });

  def('vila-220', 'Moderni vila', 'Erdvi dviejų aukštų vila su plokščiu stogu, garažu ir baseinu.', ['dviaukštis', 'plokščias stogas', 'su garažu', 'didelis'], () =>
    house({
      id: 'vila-220', name: 'Moderni vila', W: 1700, D: 1100, Lw: 760, Ht: 440, Cw: 240,
      top: [['office', 'Kabinetas', 360], ['bedroom', 'Svečių kambarys', 340], ['bath', 'Svečių vonia', '*', { via: 'prev' }]],
      bottom: [['hall', 'Prieškambaris', 320, { ext: { type: 'ext-pivot' } }], ['wc', 'WC', 170], ['laundry', 'Skalbykla', 200], ['tech', 'Techninė patalpa', '*']],
      garage: { w: 620, d: 700, cars: 2 },
      upper: { height: 290, top: [['bedroom', 'Šeimininkų miegamasis', 520, { fo: { dresser: true } }], ['wardrobe', 'Drabužinė', 220, { via: 'prev', win: false }], ['bath', 'Šeimininkų vonia', 320, { via: 'prev', fo: { free: true } }], ['kids', 'Vaikų kambarys', '*']], bottom: [['kids', 'Vaikų kambarys', 420], ['bath', 'Vonia', 300], ['cinema', 'Kino kambarys', 400, { win: false }], ['office', 'Biblioteka', '*']] },
      theme: { day: 'fl-tile-marble', night: 'fl-walnut', bed: 'paint-graphite', kids: 'paint-sky', office: 'paint-forest', fabric: '#e9e6df', wood: '#6e4a32', kitchen: '#2d2e30', tile: 'tile-marble', wet: 'fl-tile-marble', frameColor: '#111214', frame: 'alu', extDoor: 'ext-pivot', extDoorColor: '#111214', intDoor: 'int-hidden', bedWin: 'Iki grindų', bigWin: 'Panoraminis', ceil: 'ceil-stretch' },
      roof: { type: 'flat', pitch: 2, overhang: 60, cover: 'roof-pvc-white' },
      exterior: { facade: 'fac-plaster-white', upper: 'fac-wood-thermo', plinth: '#2b2b2b', insWall: 30, insFloor: 30 }, pool: true, fence: 'fence-slat',
      dayFurn: { fireplace: true },
    })
  );

  def('keturslaitis-140', 'Klasikinis keturšlaitis', 'Tradicinis klinkerio namas su keturšlaičiu čerpių stogu ir keturiais miegamaisiais.', ['vienaaukštis'], () =>
    house({
      id: 'keturslaitis-140', name: 'Klasikinis keturšlaitis', W: 1800, D: 1080, Lw: 640, Ht: 440, Cw: 150,
      top: [['bedroom', 'Miegamasis', 400], ['kids', 'Vaikų kambarys', 320], ['kids', 'Vaikų kambarys', '*']],
      bottom: [['hall', 'Prieškambaris', 280, { ext: { type: 'ext-classic' } }], ['wc', 'WC', 150], ['bath', 'Vonia', 300], ['office', 'Kabinetas', 300], ['tech', 'Techninė patalpa', '*']],
      theme: { day: 'fl-oak-natural', night: 'fl-lam-oak', bed: 'paint-sand', kids: 'paint-lavender', fabric: '#b0623f', wood: '#6e4a32', kitchen: '#d8cbb6', tile: 'tile-sand', wet: 'fl-tile-beige', frameColor: '#6b4a33', frame: 'pvcl', intDoor: 'int-panel', door: '#b48a62', extDoor: 'ext-classic', extDoorColor: '#6b4a33', handle: 'brass' },
      roof: { type: 'hip', pitch: 30, overhang: 60, cover: 'roof-ceramic-red' },
      exterior: { facade: 'fac-brick-red', plinth: '#6b4535' }, fence: 'fence-wood', dayFurn: { fireplace: true },
    })
  );

  def('drugelis-110', 'Drugelio stogas', 'Modernus vieno aukšto namas su V formos stogu ir didelėmis stiklo sienomis.', ['vienaaukštis'], () =>
    house({
      id: 'drugelis-110', name: 'Drugelio stogas', W: 1640, // K3: kabinetas ≥ 2,6 m ir ≥ 9 m²
      D: 940, Lw: 620, Ht: 410, Cw: 150,
      top: [['bedroom', 'Miegamasis', 400], ['kids', 'Vaikų kambarys', '*']],
      bottom: [['hall', 'Prieškambaris', 260, { ext: { type: 'ext-glass' } }], ['bath', 'Vonia', 280], ['tech', 'Techninė patalpa', 180], ['office', 'Kabinetas', '*']],
      theme: { day: 'fl-vinyl-oak', night: 'fl-vinyl-oak', bed: 'paint-sky', kids: 'paint-mint', fabric: '#6f7d5c', wood: '#c9a27a', kitchen: '#5f6f5a', tile: 'tile-green', frameColor: '#3d5244', frame: 'woodal', extDoorColor: '#3d5244', bigWin: 'Panoraminis' },
      roof: { type: 'butterfly', pitch: 12, overhang: 60, cover: 'roof-seam-zinc' },
      exterior: { facade: 'fac-fc-white', accent: 'fac-wood-natural', plinth: '#3b3f45' },
    })
  );

  def('vienslaitis-100', 'Vienšlaitis', 'Paprastas vienšlaičio stogo namas su fibrocemento fasadu ir aukštais langais.', ['vienaaukštis'], () =>
    house({
      id: 'vienslaitis-100', name: 'Vienšlaitis', W: 1540, // K3: vaikų kambariai ≥ 2,6 m
      D: 940, Lw: 580, Ht: 410, Cw: 150,
      top: [['bedroom', 'Miegamasis', 380], ['kids', 'Vaikų kambarys', 290], ['kids', 'Vaikų kambarys', '*']],
      bottom: [['hall', 'Prieškambaris', 250, { ext: {} }], ['bath', 'Vonia', 280, { fo: { washer: true } }], ['tech', 'Techninė patalpa', '*']],
      theme: { day: 'fl-vinyl-grey', night: 'fl-vinyl-grey', bed: 'paint-light-grey', kids: 'paint-sky', fabric: '#3e4a5c', wood: '#f2f2ef', kitchen: '#f2f2ef', tile: 'tile-grey-big', wet: 'fl-tile-grey', frameColor: '#2f3338', bedWin: 'Iki grindų', frame: 'pvcA' },
      roof: { type: 'shed', pitch: 12, overhang: 60, cover: 'roof-profile-graphite' },
      exterior: { facade: 'fac-fc-grey', plinth: '#2b2b2b' },
    })
  );

  def('zalias-130', 'Žalias stogas', 'Ekologiškas namas su augaliniu plokščiu stogu ir termomedžio fasadu.', ['vienaaukštis', 'plokščias stogas'], () =>
    house({
      id: 'zalias-130', name: 'Žalias stogas', W: 1720, D: 1000, Lw: 620, Ht: 430, Cw: 150,
      top: [['bedroom', 'Miegamasis', 400], ['bath', 'Vonia', 260, { via: 'prev' }], ['kids', 'Vaikų kambarys', '*']],
      bottom: [['hall', 'Prieškambaris', 260, { ext: {} }], ['wc', 'WC', 150], ['tech', 'Techninė patalpa', 200], ['office', 'Kabinetas', '*']],
      theme: { day: 'fl-oak-natural', night: 'fl-oak-natural', bed: 'paint-sage', kids: 'paint-mint', office: 'paint-olive', fabric: '#6f7d5c', wood: '#c9a27a', kitchen: '#5f6f5a', tile: 'tile-terrazzo', wet: 'fl-tile-terrazzo', frameColor: '#6b4a33', frame: 'woodal', extDoorColor: '#6b4a33', ceil: 'ceil-wood-light' },
      roof: { type: 'green', pitch: 2, overhang: 40, cover: 'roof-green' },
      exterior: { facade: 'fac-wood-thermo', plinth: '#3b3f45' }, fence: 'fence-hedge',
    })
  );

  def('skandinaviskas-120', 'Skandinaviškas', 'Raudonas medinis namas su baltais langais ir dideliu terasos sparnu.', ['vienaaukštis', 'L formos'], () =>
    house({
      id: 'skandinaviskas-120', name: 'Skandinaviškas', W: 1640, D: 960, Lw: 600, dayExt: 420, Ht: 420, Cw: 150,
      top: [['bedroom', 'Miegamasis', 400], ['kids', 'Vaikų kambarys', 300], ['kids', 'Vaikų kambarys', '*']],
      bottom: [['hall', 'Prieškambaris', 260, { ext: { type: 'ext-classic' } }], ['bath', 'Vonia', 300, { fo: { washer: true } }], ['tech', 'Techninė patalpa', '*']],
      theme: { day: 'fl-pine', night: 'fl-pine', bed: 'paint-blue-mist', kids: 'paint-blush', fabric: '#3e4a5c', wood: '#e4d6c2', kitchen: '#f2f2ef', tile: 'tile-white-metro', wet: 'fl-tile-light', frameColor: '#ffffff', intDoor: 'int-panel', extDoorColor: '#1f3a5f', ceil: 'ceil-wood-light' },
      roof: { type: 'gable', pitch: 38, overhang: 50, cover: 'roof-seam-black' },
      exterior: { facade: 'fac-wood-red', plinth: '#2b2b2b' }, fence: 'fence-wood',
    })
  );

  def('dviaukstis-180', 'Dviaukštis klasikinis', 'Dviejų aukštų šeimos namas su dvišlaičiu stogu, kabinetu ir garažu.', ['dviaukštis', 'su garažu', 'didelis'], () =>
    house({
      id: 'dviaukstis-180', name: 'Dviaukštis klasikinis', W: 1400, D: 1060, Lw: 640, Ht: 420, Cw: 240,
      // holo šiaurinėje sienoje laiptai: durys tik jų galuose (WC vakaruose, kabinetas rytuose), sandėliukas – pietinėje eilėje
      top: [['wc', 'WC', 180, { win: 'Mažas' }], ['office', 'Kabinetas', '*']],
      bottom: [['hall', 'Prieškambaris', 300, { ext: {} }], ['storage', 'Sandėliukas', 180, { win: false }], ['tech', 'Techninė patalpa', '*']],
      garage: { w: 400, d: 640, cars: 1 },
      upper: { height: 280, top: [['bedroom', 'Miegamasis', 440], ['wardrobe', 'Drabužinė', 180, { via: 'prev', win: false }], ['bath', 'Vonia', 300, { via: 'prev' }], ['office', 'Darbo kambarys', '*']], bottom: [['kids', 'Vaikų kambarys', 380], ['kids', 'Vaikų kambarys', 360], ['bath', 'Vonia', 280], ['laundry', 'Skalbykla', '*']] },
      theme: { day: 'fl-oak-natural', night: 'fl-oak-natural', bed: 'paint-blue-mist', kids: 'paint-sage', fabric: '#8c8f94', wood: '#c9a27a', kitchen: '#3b3f45', tile: 'tile-white-big', frameColor: '#2f3338', intDoor: 'int-groove' },
      roof: { type: 'gable', pitch: 35, overhang: 50, cover: 'roof-concrete-graphite' },
      exterior: { facade: 'fac-plaster-cream', upper: 'fac-plaster-cream', plinth: '#55595f' },
    })
  );

  def('kompaktiskas-110', 'Kompaktiškas dviaukštis', 'Mažo užstatymo dviejų aukštų namas siauram sklypui.', ['dviaukštis', 'kompaktiškas'], () =>
    house({
      id: 'kompaktiskas-110', name: 'Kompaktiškas dviaukštis', W: 960, D: 860, Lw: 480, Ht: 340, Cw: 240,
      // holas (4,8 m) vos ilgesnis už laiptus (≥ 4,0 m): šiaurinėje holo sienoje durų nėra – sandėliukas atsidaro į virtuvę (prie holo),
      // WC – pietinėje eilėje šalia prieškambario; 2 aukšte vonia ir miegamojo durys – vakariau angos, drabužinė – per miegamąjį
      top: [['storage', 'Sandėliukas', '*', { win: false, noDoor: true }]],
      bottom: [['hall', 'Prieškambaris', '*', { ext: {} }], ['wc', 'WC', 160, { win: 'Mažas' }]],
      upper: { height: 270, top: [['bath', 'Vonia', 280], ['bedroom', 'Miegamasis', 480], ['wardrobe', 'Drabužinė', '*', { via: 'prev', win: false }]], bottom: [['kids', 'Vaikų kambarys', 480], ['kids', 'Vaikų kambarys', '*']] },
      dayFurn: { noIsland: true },
      theme: { day: 'fl-lam-grey', night: 'fl-lam-grey', bed: 'paint-light-grey', kids: 'paint-sky', fabric: '#3e4a5c', wood: '#f2f2ef', kitchen: '#f2f2ef', tile: 'tile-white-big', frameColor: '#2f3338' },
      roof: { type: 'gable', pitch: 40, overhang: 40, cover: 'roof-seam-graphite' },
      exterior: { facade: 'fac-plaster-grey', upper: 'fac-wood-black', plinth: '#2b2b2b' }, margins: [800, 400, 1000, 400],
      after(p, c) {
        // sandėliukas – iš virtuvės-svetainės, pietiniame bendros sienos gale (prie holo)
        if (c.day && c.g.top[0]) door(c.day, c.g.top[0], { at: 'end' });
      },
    })
  );

  def('sodyba-pirtis', 'Sodybos namas su pirtimi', 'Medinis kaimo namas su pirtimi, poilsio kambariu ir didele terasa.', ['vienaaukštis'], () =>
    house({
      id: 'sodyba-pirtis', name: 'Sodybos namas su pirtimi', W: 1700, D: 980, Lw: 640, Ht: 420, Cw: 150,
      top: [['bedroom', 'Miegamasis', 400], ['bedroom', 'Svečių kambarys', 360], ['office', 'Kabinetas', '*']],
      bottom: [['hall', 'Prieškambaris', 260, { ext: { type: 'ext-classic' } }], ['bath', 'Vonia', 260], ['sauna', 'Pirtis', 240, { via: 'prev' }], ['room', 'Poilsio kambarys', '*', { furn: 'living', win: 'Dvivėris', sideWin: 'e', sideWinPreset: 'Dvivėris' }]],
      theme: { day: 'fl-pine', night: 'fl-pine', bed: 'paint-warm-white', fabric: '#6f7d5c', wood: '#c9a27a', kitchen: '#c9a27a', tile: 'tile-sand', wet: 'fl-tile-wood', frameColor: '#6b4a33', frame: 'pvcl', extDoorColor: '#6b4a33', ceil: 'ceil-wood-light', handle: 'lever' },
      roof: { type: 'gable', pitch: 38, overhang: 60, cover: 'roof-profile-red' },
      exterior: { facade: 'fac-wood-natural', plinth: '#55595f' }, terrace: { d: 450, floor: 'out-deck' }, fence: 'fence-wood',
      dayFurn: { fireplace: true },
    })
  );

  def('su-kabinetu-garazu', 'Dviaukštis su dvivietčiu garažu', 'Dviejų aukštų namas su dvivietčiu garažu, kabinetu ir keturiais miegamaisiais.', ['dviaukštis', 'su garažu', 'didelis'], () =>
    house({
      id: 'su-kabinetu-garazu', name: 'Dviaukštis su dvivietčiu garažu', W: 1800, // K3: svečių kambarys ≥ 2,6 m
      D: 1040, Lw: 660, Ht: 420, Cw: 240,
      top: [['office', 'Kabinetas', 340], ['bath', 'Vonia', 280, { win: 'Vonios' }], ['bedroom', 'Svečių kambarys', '*']],
      bottom: [['hall', 'Prieškambaris', 300, { ext: { type: 'ext-alu-side' } }], ['laundry', 'Skalbykla', 200], ['tech', 'Techninė patalpa', '*']],
      garage: { w: 620, d: 640, cars: 2 },
      upper: { height: 280, top: [['bedroom', 'Miegamasis', 460], ['wardrobe', 'Drabužinė', 200, { via: 'prev', win: false }], ['bath', 'Vonia', 280, { via: 'prev' }], ['kids', 'Vaikų kambarys', 360], ['office', 'Darbo kambarys', '*']], bottom: [['kids', 'Vaikų kambarys', 440], ['kids', 'Vaikų kambarys', 420], ['bath', 'Vonia', 300], ['storage', 'Sandėliukas', '*', { win: false }]] },
      theme: { day: 'fl-tile-beige', night: 'fl-oak-white', bed: 'paint-sand', kids: 'paint-lavender', office: 'paint-navy', fabric: '#d8d0c4', wood: '#e4d6c2', kitchen: '#d8cbb6', tile: 'tile-sand', wet: 'fl-tile-beige', frameColor: '#2f3338', extDoor: 'ext-alu-side' },
      roof: { type: 'hip', pitch: 25, overhang: 60, cover: 'roof-concrete-graphite' },
      exterior: { facade: 'fac-plaster-white', upper: 'fac-brick-grey', plinth: '#3b3f45' },
    })
  );

  def('mini-barn-60', 'Mini barnhouse', 'Mažas barnhouse vasarnamis su dviem miegamaisiais.', ['vienaaukštis', 'barnhouse', 'kompaktiškas'], () =>
    house({
      id: 'mini-barn-60', name: 'Mini barnhouse', W: 1260, D: 760, // K3: antrasis miegamasis ≥ 2,6 m
      Lw: 500, Ht: 330, Cw: 130,
      top: [['bedroom', 'Miegamasis', 380], ['bath', 'Vonia', '*']],
      bottom: [['hall', 'Prieškambaris', 230, { ext: { type: 'ext-glass' } }], ['kids', 'Miegamasis', '*']],
      dayFurn: { noIsland: true, kitchenLen: 240 }, hstW: 240,
      theme: { day: 'fl-oak-white', night: 'fl-oak-white', bed: 'paint-light-grey', kids: 'paint-sage', fabric: '#d8d0c4', wood: '#e4d6c2', kitchen: '#f2f2ef', tile: 'tile-white-metro', wet: 'fl-tile-light', frameColor: '#111214', frame: 'alu', extDoorColor: '#111214' },
      roof: { type: 'barn', pitch: 45, overhang: 0, cover: 'roof-seam-grey' },
      exterior: { facade: 'fac-wood-grey', plinth: '#2b2b2b', insFloor: 30 }, fence: 'fence-wood', margins: [700, 600, 900, 600], garden: 'min',
    })
  );

  def('pusantro-160', 'Pusantro aukšto su garažu', 'Klasikinis 1,5 aukšto namas su penkiais miegamaisiais ir garažu sparne.', ['su mansarda', 'su garažu', 'L formos'], () =>
    house({
      id: 'pusantro-160', name: 'Pusantro aukšto su garažu', W: 1380, D: 1000, Lw: 620, Ht: 400, Cw: 240,
      top: [['bedroom', 'Svečių kambarys', 400], ['bath', 'Vonia', '*', { win: 'Vonios' }]],
      bottom: [['hall', 'Prieškambaris', 280, { ext: {} }], ['tech', 'Techninė patalpa', '*']],
      wing: { w: 400, rooms: [['garage', 'Garažas', 620, { cars: 1 }]] },
      upper: { height: 250, top: [['bedroom', 'Miegamasis', 440], ['wardrobe', 'Drabužinė', 180, { via: 'prev', win: false }], ['bath', 'Vonia', 280, { via: 'prev' }], ['kids', 'Vaikų kambarys', '*']], bottom: [['kids', 'Vaikų kambarys', 420], ['bath', 'Vonia', 260], ['kids', 'Vaikų kambarys', 420], ['storage', 'Sandėliukas', '*', { win: false }]] },
      theme: { day: 'fl-herring-oak', night: 'fl-lam-oak', bed: 'paint-blush', kids: 'paint-mint', fabric: '#b0623f', wood: '#c9a27a', kitchen: '#f2f2ef', tile: 'tile-white-big', frameColor: '#ffffff', frame: 'pvcA', intDoor: 'int-panel' },
      knee: 100,
      roof: { type: 'gable', pitch: 42, overhang: 50, cover: 'roof-concrete-brown' },
      exterior: { facade: 'fac-plaster-sand', upper: 'fac-plaster-sand', plinth: '#6b4535' },
    })
  );

  N.TEMPLATES = T;
  // generatoriui (generator.js): universalus namo kūrėjas
  N._house = (o) => N.normalize(house(o));

  /** Šablono statistika. */
  N.templateStats = (p) => {
    const indoor = p.rooms.filter((r) => !N.isOutdoor(r) && r.type !== 'garage');
    const area = N.Norms ? N.Norms.areas(p).naud : indoor.reduce((s, r) => s + N.roomNetArea(p, r), 0);
    const floors = new Set(indoor.map((r) => r.level)).size;
    return {
      area: Math.round(area),
      floors,
      bedrooms: indoor.filter((r) => ['bedroom', 'kids'].includes(r.type)).length,
      baths: indoor.filter((r) => ['bath', 'wc'].includes(r.type)).length,
    };
  };
})();
