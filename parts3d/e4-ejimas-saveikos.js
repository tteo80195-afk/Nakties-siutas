
/* ================= ĖJIMAS 33: sąveikos kaip žaidime (klavišas E / pultelio X, Y) =================
 * Apgaubia e-view.js doorToggle (E): jei šalia yra mano sąveika ir ji arčiau už duris – atliekama ji, kitaip – durys (P).
 *  - atsisėsti ant sofos, fotelio, kėdės, lovos krašto (artimiausia baldo pusė, veidu nuo baldo) ir atsistoti (E arba bet kuris
 *    judėjimo klavišas): figūra per 0,45 s nueina į sėdėjimo vietą, sėdi (dubuo – sėdynės aukštyje, šlaunys į priekį, rankos ant kelių);
 *  - atsiremti į balkono / terasos turėklą (lauko zonos kraštas antrame ir aukštesniame aukšte): liemuo pasvyra, abi rankos ant turėklo;
 *  - įjungti / išjungti šviestuvą kambaryje (naktį – tikra šviesa užgęsta; dieną būsena išsaugoma ir taikoma sutemus);
 *  - užuomina ekrane „E – …“ (tik vaikštant). Būsena: figState().act, N.Ejimas.hint(v).
 *  - spintų, virtuvės spintelių ir šaldytuvo durelės: sujungtame baldo tinklelyje varčios atskirai nesisuka, todėl atidarant ant fasado
 *    uždedama varčia ant vyrių (sukasi 0,5 s) ir vidaus anga su lentynomis (šaldytuve – šviesi); uždarius – pašalinama; ranka siekia rankenos. */
(function () {
  const N = (window.N = window.N || {});
  const T = window.THREE;
  if (!T || !N.View3D) return;
  const P = N.View3D.prototype;
  const E = (N.Ejimas = N.Ejimas || {});
  const M = (v) => v / 100;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const adiff = (a, b) => { let d = a - b; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; return d; };
  const HIP_W = 0.082, THIGH = 0.245, SHIN = 0.247, ABD_Y = 0.075, CHEST_Y = 0.085, SH_Y = 0.116, SH_W = 0.14, NECK_Y = 0.148;
  const SEAT = [[/^swing\b|sūpyn/i, 0.44, 'ant sūpynių', 'swing'], [/hammock|hamak/i, 0.62, 'į hamaką', 'hammock'], [/hotTub|kubil/i, 0.5, 'į kubilą', 'in'], [/lounger|gult/i, 0.38, 'ant gulto', 'lie'], [/sofa/i, 0.43, 'ant sofos'], [/armchair|fotel/i, 0.42, 'į fotelį'], [/bed|lov/i, 0.6, 'į lovą', 'bed'], [/chair|kėd|stool|taburet/i, 0.46, 'ant kėdės'], [/bench|suol/i, 0.45, 'ant suolo']];

  /** Daikto su durelėmis aprašas: name (kilmininkas), doors(w, h) → [{ x0, x1, y0, y1, hinge: -1 kairė | 1 dešinė }] (m, daikto koordinatėmis). */
  function frontOf(it) {
    const def = N.ITEMS[it.cat], m = (def && def.model) || '';
    if (m === 'fridge') return { name: 'šaldytuvą', fridge: true, doors: (w, h) => [{ x0: -w / 2 + 0.004, x1: w / 2 - 0.004, y0: h * 0.607, y1: h - 0.01, hinge: -1 }, { x0: -w / 2 + 0.004, x1: w / 2 - 0.004, y0: 0.02, y1: h * 0.6, hinge: -1 }] };
    if (m === 'wardrobe') return { name: 'spintą', doors: (w, h) => { const n = Math.max(2, Math.round(w / 0.5)), dw = (w - 0.04) / n; return Array.from({ length: n }, (_, i) => ({ x0: -w / 2 + 0.02 + i * dw, x1: -w / 2 + 0.02 + (i + 1) * dw, y0: 0.03, y1: h - 0.02, hinge: i % 2 ? 1 : -1 })); } };
    if (m === 'kitchen' || m === 'kitchenLow') return { name: 'spintelę', doors: (w, h) => { const n = Math.max(1, Math.round(w / 0.6)), dw = w / n; return Array.from({ length: n }, (_, i) => ({ x0: -w / 2 + i * dw + 0.003, x1: -w / 2 + (i + 1) * dw - 0.003, y0: 0.1, y1: 0.86, hinge: i % 2 ? 1 : -1 })); } };
    if (m === 'kitchenUpper') return { name: 'viršutinę spintelę', doors: (w, h) => { const n = Math.max(1, Math.round(w / 0.6)), dw = w / n; return Array.from({ length: n }, (_, i) => ({ x0: -w / 2 + i * dw + 0.003, x1: -w / 2 + (i + 1) * dw - 0.003, y0: 0.02, y1: h - 0.02, hinge: i % 2 ? 1 : -1 })); } };
    if (m === 'kitchenTall') return { name: /technik/i.test((def && def.name) || '') ? 'spintą su šaldytuvu' : 'spintą', fridge: /technik/i.test((def && def.name) || ''), doors: (w, h) => { const n = Math.max(1, Math.round(w / 0.6)), dw = w / n; return Array.from({ length: n }, (_, i) => ({ x0: -w / 2 + i * dw + 0.003, x1: -w / 2 + (i + 1) * dw - 0.003, y0: 0.1, y1: h - 0.02, hinge: i % 2 ? 1 : -1 })); } };
    return null;
  }
  function inPoly(x, y, pts) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1] || 1e-9) + a[0]) c = !c; } return c; }
  function seatOf(it) {
    const def = N.ITEMS[it.cat];
    if (!def) return null;
    const key = (def.model || '') + ' ' + it.cat + ' ' + (def.name || '');
    if (/dining|stal|table/i.test(def.model || '')) return null;
    for (const [re, h, txt, mode] of SEAT) if (re.test(key)) return { h, txt, mode: mode || '' };
    return null;
  }

  /* ---------- Kandidatai ---------- */
  /** Artimiausia sąveika: { kind: 'sit'|'lean'|'lamp', d (cm), text, ... } arba null. */
  P._ejFind = function () {
    const w = this.walk, p = this.p;
    if (!p || !w || !w.placed || this.mode !== 'walk') return null;
    const fx = Math.cos(w.body != null ? w.body : w.yaw), fy = Math.sin(w.body != null ? w.body : w.yaw);
    let best = null;
    const take = (c) => { if (!best || c.d < best.d) best = c; };
    const room = p.rooms.find((r) => (r.level || 0) === w.level && !N.isOutdoor(r) && r.pts && inPoly(w.x, w.y, r.pts));
    // sėdimi baldai: sėdėjimo vieta – baldo pusėje, į kurią stovima (artimiausia pusė), 22 cm nuo krašto į vidų
    for (const it of p.items) {
      if ((it.level || 0) !== w.level) continue;
      const st = seatOf(it);
      if (!st) continue;
      const dd = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
      const rx = w.x - it.x, ry = w.y - it.y, lx = rx * ca + ry * sa, ly = -rx * sa + ry * ca;
      const hw = dd.w / 2, hd = dd.d / 2;
      if (Math.abs(lx) > hw + 140 || Math.abs(ly) > hd + 140) continue;
      // pusė: kur figūra „išsikiša“ labiausiai (pagal pusės ilgį)
      const ex = Math.abs(lx) / hw, ey = Math.abs(ly) / hd;
      let nx, ny, off, sx = clamp(lx, -hw + 30, hw - 30), sy = clamp(ly, -hd + 30, hd - 30);
      if (ey >= ex) { nx = 0; ny = Math.sign(ly) || 1; off = Math.max(10, hd - 24); sy = ny * off; } else { nx = Math.sign(lx) || 1; ny = 0; off = Math.max(10, hw - 24); sx = nx * off; }
      const ox = nx * ca - ny * sa, oy = nx * sa + ny * ca;
      if (st.mode === 'swing') {
        // sūpynės (d-furn.js swing): dvi sėdynės ties vietiniu x = ±0,25·w; sėdama veidu į pusę, iš kurios prieita (vietinė ±z)
        const W = dd.w, si = lx < 0 ? -1 : 1, sxl = si * 0.25 * W, px = it.x + sxl * ca, py = it.y + sxl * sa, d = Math.hypot(px - w.x, py - w.y) - 20;
        if (d > 130) continue;
        const fz = Math.sign(ly) || 1;
        take({ kind: 'sit', swing: { it, sx: sxl / 100, fz }, d, x: px, y: py, body: Math.atan2(fz * ca, -fz * sa), h: st.h, text: 'supuotis ' + st.txt, it });
        continue;
      }
      if (st.mode === 'hammock') {
        // hamakas (d-furn.js hammock): gulama išilgai (vietinė z), galva – tolimesniame gale, švelniai siūbuoja
        const fe = Math.sign(ly) || 1, d = Math.hypot(it.x - w.x, it.y - w.y) - Math.min(hw, hd) - 40;
        if (d > 130) continue;
        // d-furn.js hammock: audinys – vamzdis (spindulys 0,35) išilgai kreivės, žemiausia ašis ~0,5·h + 0,05 → gulima ant jo viršaus
        take({ kind: 'sit', lie: true, hammock: true, d, x: it.x, y: it.y, body: Math.atan2(fe * ca, -fe * sa), h: dd.h / 200 + 0.05 + 0.3, text: 'atsigulti ' + st.txt, it });
        continue;
      }
      if (st.mode === 'bed') {
        // lova: gulima ant nugaros, galva prie galvūgalio (vietinė −y, kaip d-furn.js bed), arčiau esančioje lovos pusėje (dvigulė)
        const side = dd.w > 120 ? (Math.sign(lx) || 1) * dd.w * 0.24 : 0, lyp = -hd + 105;
        const px = it.x + side * ca - lyp * sa, py = it.y + side * sa + lyp * ca, d = Math.max(0, Math.hypot(px - w.x, py - w.y) - Math.min(hw, hd) - 30);
        if (d > 130 || ly < -hd - 20) continue; // iš galvūgalio pusės – ne
        take({ kind: 'sit', lie: true, bed: true, d, x: px, y: py, body: Math.atan2(ca, -sa), h: st.h, text: 'atsigulti ' + st.txt, it });
        continue;
      }
      if (st.mode === 'lie') {
        // gultas: gulama išilgai (vietinė y); galva – tolimesniame gale, kojos – arčiau figūros; dubuo šiek tiek už centro
        const fe = Math.sign(ly) || 1, lyc = -fe * 0.08 * dd.d, px = it.x - lyc * sa, py = it.y + lyc * ca, d = Math.hypot(it.x - w.x, it.y - w.y) - Math.min(hw, hd);
        if (d > 130) continue;
        take({ kind: 'sit', lie: true, d, x: px, y: py, body: Math.atan2(fe * ca, -fe * sa), h: st.h, text: 'atsigulti ' + st.txt, it });
        continue;
      }
      if (st.mode === 'in') { // kubilas: sėdima viduje prie artimiausios sienelės, veidu į centrą
        const k2 = (ey >= ex ? hd : hw) - 32; sx = nx * Math.max(5, k2); sy = ny * Math.max(5, k2);
      }
      const px = it.x + sx * ca - sy * sa, py = it.y + sx * sa + sy * ca;
      const d = Math.hypot(px - w.x, py - w.y) - (st.mode === 'in' ? 40 : 0);
      if (d > 130) continue;
      take({ kind: 'sit', tub: st.mode === 'in', d, x: px, y: py, body: st.mode === 'in' ? Math.atan2(-oy, -ox) : Math.atan2(oy, ox), h: st.h, text: (st.mode === 'in' ? 'įlipti ' : 'atsisėsti ') + st.txt, it });
    }
    // valgomojo stalas (d-furn.js dining: kėdės ilgosiose pusėse ir galuose) – artimiausia kėdė atitraukiama ir atsisėdama
    for (const it of p.items) {
      const def = N.ITEMS[it.cat];
      if (!def || def.model !== 'dining' || (it.level || 0) !== w.level) continue;
      const dd = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
      const W = dd.w / 100, D = dd.d / 100, seats = def.seats || 6, per = Math.max(1, Math.floor(seats / 2)), ends = seats - per * 2, ch = [];
      for (let i = 0; i < per; i++) { const x = -W / 2 + (W * (i + 0.5)) / per; ch.push([x, -D / 2 - 0.12, 0, -1]); ch.push([x, D / 2 + 0.12, 0, 1]); }
      if (ends > 0) ch.push([-W / 2 - 0.12, 0, -1, 0]); if (ends > 1) ch.push([W / 2 + 0.12, 0, 1, 0]);
      // vietinė 3D (x, z) → planas: x – (ca, sa), z – (−sa, ca)
      const P2 = (x, z) => [it.x + (x * ca - z * sa) * 100, it.y + (x * sa + z * ca) * 100];
      ch.forEach((q, ci) => {
        const ox = q[2] || 0, oz = q[3] || 0, pulled = P2(q[0] + ox * 0.28, q[1] + oz * 0.28), d = Math.hypot(pulled[0] - w.x, pulled[1] - w.y);
        if (d > 110) return;
        const out = [ox * ca - oz * sa, ox * sa + oz * ca]; // nuo stalo (plane)
        take({ kind: 'sit', dining: { it, ci, lx: q[0], lz: q[1], ox, oz }, d, x: pulled[0], y: pulled[1], body: Math.atan2(-out[1], -out[0]), h: 0.46, text: 'atsisėsti prie stalo' });
      });
    }
    // balkono / terasos turėklas (2 aukštas ir aukščiau): lauko zonos kraštas ≤ 75 cm, žiūrima į jį, ne prie sienos
    if (w.level >= 1) {
      const wd = this.wd && this.wd.get(w.level);
      for (const r of p.rooms) {
        if ((r.level || 0) !== w.level || !N.isOutdoor(r) || !r.pts || r.pts.length < 3 || !inPoly(w.x, w.y, r.pts)) continue;
        for (let i = 0; i < r.pts.length; i++) {
          const A = r.pts[i], B = r.pts[(i + 1) % r.pts.length], vx = B[0] - A[0], vy = B[1] - A[1], L2 = vx * vx + vy * vy;
          if (L2 < 400) continue;
          const t = clamp(((w.x - A[0]) * vx + (w.y - A[1]) * vy) / L2, 0.05, 0.95), qx = A[0] + vx * t, qy = A[1] + vy * t, d = Math.hypot(qx - w.x, qy - w.y);
          if (d > 75) continue;
          const nx = (qx - w.x) / (d || 1), ny = (qy - w.y) / (d || 1);
          if (nx * fx + ny * fy < 0.3) continue;
          // prie namo sienos – ne turėklas
          if (wd && wd.segs.some((s) => { const sx = s.b[0] - s.a[0], sy = s.b[1] - s.a[1], l2 = sx * sx + sy * sy || 1, u = clamp(((qx - s.a[0]) * sx + (qy - s.a[1]) * sy) / l2, 0, 1); return Math.hypot(s.a[0] + sx * u - qx, s.a[1] + sy * u - qy) < 25 && !s.door; })) continue;
          take({ kind: 'lean', d: d + 20, x: qx - nx * 38, y: qy - ny * 38, body: Math.atan2(ny, nx), rail: [qx, qy], text: 'atsiremti į turėklą' });
        }
      }
    }
    // prijungtas balkonas (p.exterior.attach, core/facade.js): stačiakampis A + u·s + n·h, turėklas – išorinis kraštas ir galai
    // + Išorės architektūros balkonai (p.exterior.arch, e4-ejimas-balkonas.js N.Ejimas.balconies)
    const balc = E.balconies ? E.balconies(p, w.level) : ((p.exterior && p.exterior.attach) || []).filter((q) => q.kind === 'balcony' && (q.level || 0) === w.level);
    for (const at of balc) {
      if (!at.a || !at.u || !at.n) continue;
      const rx = w.x - at.a[0], ry = w.y - at.a[1], s0 = rx * at.u[0] + ry * at.u[1], h0 = rx * at.n[0] + ry * at.n[1];
      if (s0 < 0 || s0 > at.w || h0 < 0 || h0 > at.d) continue;
      for (const [ds, dh, nx, ny] of [[0, at.d - h0, at.n[0], at.n[1]], [s0, 0, -at.u[0], -at.u[1]], [at.w - s0, 0, at.u[0], at.u[1]]]) {
        const d = ds || dh;
        if (d > 75 || nx * fx + ny * fy < 0.3) continue;
        const qx = w.x + nx * d, qy = w.y + ny * d;
        take({ kind: 'lean', d: d + 20, x: qx - nx * 38, y: qy - ny * 38, body: Math.atan2(ny, nx), rail: [qx, qy], text: 'atsiremti į turėklą' });
      }
    }
    // spintų, virtuvės spintelių, šaldytuvo durelės (fasadas – daikto vietinė +y pusė plane, kaip d-furn.js +z)
    for (const it of p.items) {
      if ((it.level || 0) !== w.level) continue;
      const fr = frontOf(it);
      if (!fr) continue;
      const dd = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
      const rx = w.x - it.x, ry = w.y - it.y, lx = rx * ca + ry * sa, ly = -rx * sa + ry * ca;
      if (ly < dd.d / 2 || ly > dd.d / 2 + 130 || Math.abs(lx) > dd.w / 2 + 20) continue;
      const nx = -sa, ny = ca; // fasado normalė plane
      if (-(nx * fx + ny * fy) < 0.3) continue; // žiūrima į fasadą
      const doors = fr.doors(dd.w / 100, dd.h / 100);
      let di = 0, bd = 1e9;
      doors.forEach((q, i) => { const c = ((q.x0 + q.x1) / 2) * 100, dl = Math.abs(c - lx); if (dl < bd) { bd = dl; di = i; } });
      const key = it.id + ':' + di, open = this._ejFronts && this._ejFronts.find((f) => f.key === key && f.want > 0);
      take({ kind: 'front', d: ly - dd.d / 2 + 10, it, door: doors[di], di, key, fr, text: (open ? 'uždaryti ' : 'atidaryti ') + fr.name });
    }
    // langai (iš vidaus, ≤ 1,2 m, žiūrint į juos): E – atidaryti / uždaryti varčią
    if (this.ctx && this.ctx.pick) for (const o of p.openings || []) {
      if (o.kind !== 'window' || (o.level || 0) !== w.level || o.style === 'fixed') continue;
      const dx = o.x - w.x, dy = o.y - w.y, d = Math.hypot(dx, dy);
      if (d > 120 || (dx * fx + dy * fy) / (d || 1) < 0.35) continue;
      if ((o.sill || 0) > 150) continue; // per aukštai (stoglangiai ir pan.)
      const key = 'w:' + o.id, open = this._ejFronts && this._ejFronts.find((f) => f.key === key && f.want > 0);
      take({ kind: 'window', d: d - 20, o, key, text: (open ? 'uždaryti' : 'atidaryti') + ' langą' });
    }
    // šviesos jungiklis (catalog.js 'switch', ant sienos ~110 cm): ≤ 1 m, žiūrima į jį – perjungia visus to kambario šviestuvus
    for (const it of p.items) {
      if (it.cat !== 'switch' || (it.level || 0) !== w.level) continue;
      const d = Math.hypot(it.x - w.x, it.y - w.y);
      if (d > 100 || ((it.x - w.x) * fx + (it.y - w.y) * fy) / (d || 1) < 0.2) continue;
      const rm = room || p.rooms.find((r) => (r.level || 0) === w.level && !N.isOutdoor(r) && r.pts && inPoly(it.x, it.y, r.pts));
      const ls = (this.lamps || []).filter((l) => l.level === w.level && l.kind !== 'out' && rm && inPoly(l.x * 100, l.z * 100, rm.pts));
      if (!ls.length) continue;
      const anyOn = ls.some((l) => !(this._ejLampOff && this._ejLampOff.has(lampKey(l))));
      take({ kind: 'lamp', sw: it, lamps: ls, lamp: ls[0], on: anyOn, d: d - 30, text: (anyOn ? 'išjungti' : 'įjungti') + ' šviesą jungikliu' });
    }
    // šviestuvas tame pačiame kambaryje (arba ≤ 2,5 m)
    const room2 = p.rooms.find((r) => (r.level || 0) === w.level && !N.isOutdoor(r) && r.pts && inPoly(w.x, w.y, r.pts));
    let lb = null;
    for (const l of this.lamps || []) {
      if (l.level !== w.level || l.kind === 'out') continue;
      const d = Math.hypot(l.x * 100 - w.x, l.z * 100 - w.y);
      const inRoom = room2 && inPoly(l.x * 100, l.z * 100, room2.pts);
      if (!inRoom && d > 250) continue;
      if (!lb || d < lb.d) lb = { l, d };
    }
    if (lb) {
      const off = this._ejLampOff && this._ejLampOff.has(lampKey(lb.l));
      // šviestuvas – mažiau svarbus už baldą ar turėklą (atstumas + 150 cm)
      take({ kind: 'lamp', d: lb.d + 150, lamp: lb.l, text: off ? 'įjungti šviesą' : 'išjungti šviesą' });
    }
    // kiti ĖJIMO failai (e4-ejimas-gyvas.js: automobilis, garažo vartai): E.cands – (v, w, take) => void
    for (const fn of E.cands || []) { try { fn(this, w, take); } catch (e) { console.warn('ėjimo sąveikos', e); } }
    return best;
  };
  const lampKey = (l) => l.level + ':' + Math.round(l.x * 100) + ':' + Math.round(l.z * 100);

  /** Artimiausių durų (P) atstumas priekyje (cm) – kad E atidarytų duris, kai jos arčiau. */
  P._ejDoorDist = function () {
    const ctx = this.ctx, w = this.walk;
    if (!ctx || !ctx._doors) return 1e9;
    const fx = Math.cos(w.yaw), fy = Math.sin(w.yaw);
    let b = 1e9;
    for (const d of ctx._doors) {
      if (Math.abs(d.p.y - w.fy) > 1.5) continue;
      const dx = d.p.x * 100 - w.x, dy = d.p.z * 100 - w.y, L = Math.hypot(dx, dy);
      if (L < 240 && (dx * fx + dy * fy) / (L || 1) > 0.2) b = Math.min(b, L);
    }
    return b;
  };

  /** Kiek tiesiai žiūrima į tašką plane (cm): kampo kosinusas (1 – tiesiai). */
  P._ejAim = function (q) { const w = this.walk, dx = q[0] - w.x, dy = q[1] - w.y; return (dx * Math.cos(w.yaw) + dy * Math.sin(w.yaw)) / (Math.hypot(dx, dy) || 1); };
  /** Tiesiausiai žiūrimos durys, kurias pasiekia E (varčios vidurys ≤ 220 cm, kaip doorToggle). */
  P._ejDoorAim = function () {
    const w = this.walk; let b = -1;
    for (const d of (this.ctx && this.ctx._doors) || []) { if (Math.abs(d.p.y - w.fy) > 1.5) continue; const m = this._doorMid(d); if (Math.hypot(m[0] - w.x, m[1] - w.y) < 220) b = Math.max(b, this._ejAim(m)); }
    return b;
  };

  /* ---------- Veiksmai ---------- */
  /** Dabartinė sąveika (užuominai ir E): sėdint / atsirėmus – „atsistoti“. */
  P._ejCurrent = function () {
    const a = this._ejAct;
    if (a) return { kind: 'stand', text: a.kind === 'sit' ? (a.swing ? 'nulipti nuo sūpynių' : a.hammock ? 'išlipti iš hamako' : a.car ? 'išlipti iš automobilio' : a.bed ? 'atsikelti iš lovos' : a.lie ? 'atsikelti' : a.tub ? 'išlipti iš kubilo' : 'atsistoti') : 'atsitraukti nuo turėklo' };
    const c = this._ejCand;
    if (!c) return null;
    if (c.kind === 'lamp' && c.sw && c.d < 70 && this._ejAim([c.sw.x, c.sw.y]) >= this._ejDoorAim()) return c; // žiūrima į jungiklį labiau nei į duris šalia jo – jungiklis (BAIGTA 19: stovint tiesiai prieš duris E – durys)
    if (c.kind !== 'lamp') { const da = this._ejDoorAim(); if (da > 0.97 && this._ejAim(c.it ? [c.it.x, c.it.y] : [c.x, c.y]) < da - 0.03) return null; } // žiūrima tiesiai į duris, o lova / kėdė / spintelė – šone: E – durys
    if (c.kind !== 'lamp' && this._ejDoorDist() < c.d) return null; // durys arčiau – E jas atidaro (P)
    if (c.kind === 'lamp' && this._ejDoorDist() < 230) return null; // P doorToggle siekia 220 cm – durims pirmenybė
    return c;
  };
  P._ejDo = function () {
    const w = this.walk, a = this._ejAct, c = this._ejCurrent();
    if (!c) return false;
    if (c.kind === 'stand') { if (a.phase !== 'out') { a.phase = 'out'; a.t = 0; } return true; }
    if (c.run) { const r = c.run.call(this, c); this._ejCand = null; this.dirty = true; return r !== false; } // E.cands veiksmas
    if (c.kind === 'window') {
      const L = this._ejFronts || (this._ejFronts = []);
      let f = L.find((q) => q.key === c.key);
      if (!f) { f = this._ejWindowMake(c.o, c.key); if (!f) return false; L.push(f); }
      f.want = f.want > 0 ? 0 : 1;
      this._ejReach = { x: f.hx, y: f.hy, h: f.hh, until: performance.now() + 700 };
      if (N.EjimasGarsai) N.EjimasGarsai.door(f.want > 0, 0.25, 0);
      this._ejCand = null; this.dirty = true;
      return true;
    }
    if (c.kind === 'front') {
      const L = this._ejFronts || (this._ejFronts = []);
      let f = L.find((q) => q.key === c.key);
      if (!f) { f = this._ejFrontMake(c); if (!f) return false; L.push(f); }
      f.want = f.want > 0 ? 0 : 1;
      // ranka siekia rankenos (figūros sluoksnis: _ejDoorTarget), garsas
      const a = ((c.it.rot || 0) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), dd = N.itemDims(c.it);
      const hx = (c.door.hinge < 0 ? c.door.x1 - 0.05 : c.door.x0 + 0.05) * 100, hy = dd.d / 2 + 2;
      const hy2 = Math.min(1.6, M(c.it.z || dd.z || 0) + (c.door.y0 + c.door.y1) / 2 + (c.fr.fridge ? 0.15 : 0));
      this._ejReach = { x: c.it.x + hx * ca - hy * sa, y: c.it.y + hx * sa + hy * ca, h: hy2, until: performance.now() + 700 };
      if (N.EjimasGarsai) N.EjimasGarsai.door(f.want > 0, 0.35, 0);
      this._ejCand = null; this.dirty = true;
      return true;
    }
    if (c.kind === 'lamp') {
      const s = this._ejLampOff || (this._ejLampOff = new Set());
      if (c.lamps) { for (const l of c.lamps) { if (c.on) s.add(lampKey(l)); else s.delete(lampKey(l)); } } // jungiklis – visas kambarys
      else { const k = lampKey(c.lamp); if (s.has(k)) s.delete(k); else s.add(k); }
      if (c.sw) this._ejReach = { x: c.sw.x, y: c.sw.y, h: M(c.sw.z != null ? c.sw.z : 110), until: performance.now() + 700 };
      try { window.dispatchEvent(new CustomEvent('ej-sviesa', { detail: { off: Array.from(s) } })); } catch (e) { /* senos naršyklės */ }
      if (this._assignLamps && this.lampLights && this.lampLights.length) this._assignLamps();
      this._ejCand = null; this.dirty = true;
      if (N.EjimasGarsai && N.EjimasGarsai.click) N.EjimasGarsai.click();
      return true;
    }
    // atsisėsti / atsiremti
    if (c.tub && N.EjimasGarsai && N.EjimasGarsai.splash) N.EjimasGarsai.splash(0.5);
    if (c.dining) { try { this._ejDiningMake(c.dining); } catch (e) { console.warn('ėjimo sąveikos', e); } }
    if (c.swing) { try { this._ejSwingMake(c.swing); } catch (e) { console.warn('ėjimo sąveikos', e); } }
    this._ejAct = { kind: c.kind, lie: !!c.lie, bed: !!c.bed, tub: !!c.tub, dining: c.dining || null, swing: c.swing || null, hammock: !!c.hammock, car: c.car || null, phase: 'in', t: 0, k: 0, x0: w.x, y0: w.y, b0: w.body != null ? w.body : w.yaw, x1: c.x, y1: c.y, b1: c.body, h: c.h || 0.45, rail: c.rail || null, it: c.it || null };
    w.vx = w.vy = 0; w.path = null;
    this._ejCand = null; this.dirty = true;
    return true;
  };
  const _dt = P.doorToggle;
  if (_dt) P.doorToggle = function () {
    if (this.mode === 'walk' && this._ejDo()) return true;
    return _dt.apply(this, arguments);
  };

  /** Iš e4-ejimas-valdymas.js _walkIn: sėdint / atsirėmus – judėti negalima, judėjimo klavišas – atsistoti. Grąžina [f, s] arba null. */
  const _z = [0, 0];
  P._ejActIn = function (dt, f, s) {
    const a = this._ejAct;
    if (!a) return null;
    if ((f || s) && a.phase === 'hold') { a.phase = 'out'; a.t = 0; }
    return _z;
  };
  /** Kiekvienam ėjimo žingsniui: perėjimai (0,45 s), figūros vieta ir kryptis, kandidatų paieška (~7 k/s), užuomina. */
  P._ejActStep = function (dt) {
    const w = this.walk, a = this._ejAct;
    if (a) {
      const D = 0.45;
      a.t += dt;
      if (a.phase === 'in') {
        const u = clamp(a.t / D, 0, 1), e = u * u * (3 - 2 * u);
        w.x = a.x0 + (a.x1 - a.x0) * e; w.y = a.y0 + (a.y1 - a.y0) * e; w.body = a.b0 + adiff(a.b1, a.b0) * e; a.k = e;
        if (u >= 1) { a.phase = 'hold'; a.t = 0; }
      } else if (a.phase === 'hold') { w.x = a.x1; w.y = a.y1; w.body = a.b1; a.k = 1; }
      else if (a.phase === 'out') {
        const u = clamp(a.t / D, 0, 1), e = u * u * (3 - 2 * u);
        // atsistojus – žingsnis į priekį (nuo baldo / turėklo), kad nebūtų balde
        const out = a.tub ? -80 : a.lie ? 0 : 30; // kubilas – išlipama atgal per sienelę, gultas – atsikeliama į šoną (žemiau)
        let bx = a.kind === 'sit' ? a.x1 + Math.cos(a.b1) * out : a.x1 - Math.cos(a.b1) * 15, by = a.kind === 'sit' ? a.y1 + Math.sin(a.b1) * out : a.y1 - Math.sin(a.b1) * 15;
        if (a.lie) { bx = a.x0; by = a.y0; }
        if (a.dining) { bx = a.x1 - Math.cos(a.b1) * 30; by = a.y1 - Math.sin(a.b1) * 30; } // atsistojama atgal nuo stalo
        if (a.swing || a.hammock || a.car) { bx = a.x0; by = a.y0; } // grįžtama ten, iš kur prieita
        w.x = a.x1 + (bx - a.x1) * e; w.y = a.y1 + (by - a.y1) * e; a.k = 1 - e;
        if (u >= 1) { this._ejAct = null; if (this._ejDin) this._ejDiningEnd(); if (this._ejSwg) this._ejSwingEnd(); if (a.car && E.carOut) E.carOut(this, a); }
      }
      // sūpynės / hamakas: svyravimas (sūpynės – svyruoklė T ≈ 2,5 s, amplitudė įsibėgėja; hamakas – ±3°, ~4 s)
      if (a && (a.swing || a.hammock)) {
        a.st = (a.st || 0) + dt;
        const amp = a.phase === 'hold' ? Math.min(1, (a.st - 0.45) / 2) : a.phase === 'out' ? 0 : 0;
        a.amp = (a.amp || 0) + (Math.max(0, amp) - (a.amp || 0)) * Math.min(1, dt * 3);
        a.th = a.swing ? 0.42 * a.amp * Math.sin((2 * Math.PI * a.st) / 2.5) : 0.05 * a.amp * Math.sin((2 * Math.PI * a.st) / 4);
        if (this._ejSwg) this._ejSwg.piv.rotation.x = a.th * this._ejSwg.dir;
      }
      if (this._ejDin) { const k = this._ejAct ? clamp(this._ejAct.k * 1.6, 0, 1) : 0; this._ejDin.chair.position.set(this._ejDin.ox * 0.28 * k, 0, this._ejDin.oz * 0.28 * k); }
      w.vx = w.vy = 0;
      this.dirty = true;
    } else {
      // sėlinant (Ctrl) trečiu asmeniu kūnas žiūri kameros kryptimi – einama į šoną ir atbulomis (ne apsisukant)
      if (this._ej && this._ej.sneak && this.camType === 'third') w.body = w.yaw;
      this._ejFT = (this._ejFT || 0) - dt;
      if (this._ejFT <= 0) { this._ejFT = 0.15; this._ejCand = this._ejFind(); }
    }
    if (this._ejFronts && this._ejFronts.length) this._ejFrontsTick(dt);
    this._ejHint();
  };
  // sėdint baldas yra kliūtis – automatinis „ištraukimas“ neveikia
  const _sc = P._stuckCheck;
  if (_sc) P._stuckCheck = function () { if (this._ejAct) return; return _sc.apply(this, arguments); };
  const _ws = P._walkStep;
  if (_ws) P._walkStep = function (dt) {
    const r = _ws.call(this, dt);
    if (this.mode === 'walk') { try { this._ejActStep(dt); } catch (e) { if (!this._ejSErr) { this._ejSErr = true; console.warn('ėjimo sąveikos', e); } } }
    return r || !!this._ejAct;
  };
  // šviestuvai: išjungtų tikslinis stiprumas – 0
  const _al = P._assignLamps;
  if (_al) P._assignLamps = function () {
    const r = _al.apply(this, arguments);
    const off = this._ejLampOff;
    if (off && off.size && this.lampLights) for (const L of this.lampLights) { const l = L.userData.lamp; if (l && off.has(lampKey(l))) L.userData.tgt = 0; }
    return r;
  };

  /* ---------- Valgomojo kėdė (atitraukiama) ---------- */
  // Originalus komplektas paslepiamas (instancija – nulinė matrica, kitaip visible = false), vietoj jo – N.item3D kopijos: (a) stalas ir
  // kitos kėdės, (b) tik pasirinkta kėdė (kitų viršūnės sutraukiamos į tašką), kuri atitraukiama 28 cm; atsistojus – grąžinama.
  const _m0 = new T.Matrix4().makeScale(0, 0, 0);
  P._ejDiningMake = function (dn) {
    if (this._ejDin) this._ejDiningEnd();
    const it = dn.it, v = this;
    if (!N.item3D) return;
    const hide = [];
    this.root.traverse((o) => {
      if (o.isInstancedMesh && o.userData.instIds) { const i = o.userData.instIds.indexOf(it.id); if (i >= 0) { const m = new T.Matrix4(); o.getMatrixAt(i, m); hide.push({ o, i, m }); o.setMatrixAt(i, _m0); o.instanceMatrix.needsUpdate = true; } }
    });
    const pk = this.ctx && this.ctx.pick && this.ctx.pick.get(it.id);
    if (!hide.length && pk && !pk.isInstancedMesh) { hide.push({ o: pk, vis: pk.visible }); pk.visible = false; }
    const a = ((it.rot || 0) * Math.PI) / 180, dd = N.itemDims(it), tableH = dd.h / 100;
    // kėdės sritis (vietinė 3D): ±0,26 aplink kėdės centrą, ne stalviršis (stalo plote aukščiau h − 6 cm)
    const inChair = (x, y, z) => Math.abs(x - dn.lx) < 0.27 && Math.abs(z - dn.lz) < 0.27 && y < 0.95 && !(Math.abs(x) < dd.w / 200 && Math.abs(z) < dd.d / 200 && y > tableH - 0.06);
    const mk = (keepChair) => {
      const g = N.item3D(it);
      g.traverse((m) => {
        if (!m.isMesh) return;
        m.geometry = m.geometry.clone();
        const pa = m.geometry.attributes.position; let anchor = null;
        for (let i = 0; i < pa.count; i++) {
          const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), ic = inChair(x, y, z);
          if (ic !== keepChair) { if (!anchor) anchor = [x, y, z]; pa.setXYZ(i, anchor[0], anchor[1], anchor[2]); }
        }
        pa.needsUpdate = true; m.geometry.computeBoundingSphere();
        m.castShadow = true; m.receiveShadow = true; m.userData.ejFront = true;
      });
      return g;
    };
    const grp = new T.Group(), table = mk(false), chair = mk(true);
    grp.add(table, chair);
    const z0 = M(N.levelZ(this.p, it.level || 0)) + M(it.z || 0);
    grp.position.set(M(it.x), (this._floorAt ? this._floorAt(it.x, it.y, it.level || 0).y : z0), M(it.y)); grp.rotation.y = -a;
    this.scene.add(grp);
    this._ejDin = { grp, chair, hide, ox: dn.ox, oz: dn.oz, id: it.id };
    this.dirty = true;
  };
  P._ejDiningEnd = function () {
    const d = this._ejDin;
    if (!d) return;
    for (const h of d.hide) { if (h.m) { h.o.setMatrixAt(h.i, h.m); h.o.instanceMatrix.needsUpdate = true; } else h.o.visible = h.vis !== false; }
    this.scene.remove(d.grp);
    d.grp.traverse((m) => { if (m.isMesh) m.geometry.dispose(); });
    this._ejDin = null;
    this.dirty = true;
  };
  /* ---------- Sūpynės: pasirinkta sėdynė su virvėmis kabo ant skersinio ir svyruoja (originalas paslepiamas, kaip valgomajame) ---------- */
  P._ejSwingMake = function (sw) {
    if (this._ejSwg) this._ejSwingEnd();
    const it = sw.it, dd = N.itemDims(it), H = dd.h / 100, a = ((it.rot || 0) * Math.PI) / 180;
    if (!N.item3D) return;
    const hide = [];
    this.root.traverse((o) => { if (o.isInstancedMesh && o.userData.instIds) { const i = o.userData.instIds.indexOf(it.id); if (i >= 0) { const m = new T.Matrix4(); o.getMatrixAt(i, m); hide.push({ o, i, m }); o.setMatrixAt(i, _m0); o.instanceMatrix.needsUpdate = true; } } });
    const pk = this.ctx && this.ctx.pick && this.ctx.pick.get(it.id);
    if (!hide.length && pk && !pk.isInstancedMesh) { hide.push({ o: pk, vis: pk.visible }); pk.visible = false; }
    const inSeat = (x, y, z) => Math.abs(x - sw.sx) < 0.27 && y < H - 0.12 && Math.abs(z) < 0.15;
    const mk = (keep) => { const g = N.item3D(it); g.traverse((m) => { if (!m.isMesh) return; m.geometry = m.geometry.clone(); const pa = m.geometry.attributes.position; let an = null; for (let i = 0; i < pa.count; i++) { const ic = inSeat(pa.getX(i), pa.getY(i), pa.getZ(i)); if (ic !== keep) { if (!an) an = [pa.getX(i), pa.getY(i), pa.getZ(i)]; pa.setXYZ(i, an[0], an[1], an[2]); } } pa.needsUpdate = true; m.geometry.computeBoundingSphere(); m.castShadow = true; m.userData.ejFront = true; }); return g; };
    const grp = new T.Group(), frame = mk(false), seat = mk(true), piv = new T.Group();
    piv.position.set(0, H - 0.06, 0); seat.position.set(0, -(H - 0.06), 0); piv.add(seat); grp.add(frame, piv);
    grp.position.set(M(it.x), this._floorAt ? this._floorAt(it.x, it.y, it.level || 0).y : 0, M(it.y)); grp.rotation.y = -a;
    this.scene.add(grp);
    this._ejSwg = { grp, piv, hide, L: H - 0.06 - 0.44, dir: 1, it: it.id, fz: sw.fz, sa: Math.sin(a), ca: Math.cos(a) };
    this.dirty = true;
  };
  P._ejSwingEnd = function () {
    const d = this._ejSwg; if (!d) return;
    for (const h of d.hide) { if (h.m) { h.o.setMatrixAt(h.i, h.m); h.o.instanceMatrix.needsUpdate = true; } else h.o.visible = h.vis !== false; }
    this.scene.remove(d.grp); d.grp.traverse((m) => { if (m.isMesh) m.geometry.dispose(); });
    this._ejSwg = null; this.dirty = true;
  };
  // figūra kartu su sėdyne (svyruoklė): poslinkis ir pasvirimas – tik vaizde (walk.x / y nekeičiami)
  const _fp = P._figPre;
  if (_fp) P._figPre = function (dtSim) {
    const f = _fp.call(this, dtSim), a = this._ejAct, fig = f || this._fig;
    if (!fig) return f;
    const pr = fig.userData.parts;
    if (a && (a.swing || a.hammock) && a.th) {
      const th = a.th;
      if (a.swing && this._ejSwg) {
        // sėdynės vietinė z kryptis plane – figūros „priekis“ (body); svyruoklė apie skersinį: z = L·sin θ, y = L·(1 − cos θ)
        // sėdynė sukasi apie skersinį (vietinė x): taškas (0, −L, 0) → z = −L·sin θ, y = −L·cos θ; vietinė z plane = (−sin a, cos a)
        const S = this._ejSwg, L = S.L, zl = -L * Math.sin(th);
        fig.position.x += zl * -S.sa; fig.position.z += zl * S.ca; fig.position.y += L * (1 - Math.cos(th));
        pr.body.rotation.z = -th * S.fz; // figūra žiūri į ±z – pasvyra kartu su sėdyne
      } else if (a.hammock) pr.body.rotation.x = th;
      pr.ejSwing = true;
      fig.updateMatrixWorld(true);
    } else if (pr.ejSwing) { pr.body.rotation.z = 0; pr.body.rotation.x = 0; pr.ejSwing = false; fig.updateMatrixWorld(true); }
    return f;
  };
  E.swingState = (v) => (v && v._ejSwg && v._ejAct ? { th: +(v._ejAct.th || 0).toFixed(3), piv: +v._ejSwg.piv.rotation.x.toFixed(3) } : null);
  E.diningState = (v) => (v && v._ejDin ? { id: v._ejDin.id, off: +Math.hypot(v._ejDin.chair.position.x, v._ejDin.chair.position.z).toFixed(3) } : null);

  /* ---------- Durelės (persidengimas virš sujungto baldo fasado) ---------- */
  P._ejFrontMake = function (c) {
    const it = c.it, def = N.ITEMS[it.cat], dd = N.itemDims(it), q = c.door;
    const col = it.color || (def.colors && def.colors[0] && def.colors[0][0]) || '#e8e6e2';
    const g = new T.Group(), a = ((it.rot || 0) * Math.PI) / 180;
    g.position.set(M(it.x), this._floorAt(it.x, it.y, it.level || 0).y + M(it.z || dd.z || 0), M(it.y));
    g.rotation.y = -a;
    const zf = dd.d / 200, dw = q.x1 - q.x0, dh = q.y1 - q.y0;
    // vidus: tamsi anga (šaldytuve – šviesi, su lentynomis), uždengia uždarą fasadą
    const inM = new T.MeshStandardMaterial({ color: c.fr.fridge ? '#e9eef2' : '#24221f', roughness: 0.9, emissive: c.fr.fridge ? '#cfe3ff' : '#000000', emissiveIntensity: c.fr.fridge ? 0.35 : 0 });
    const cav = new T.Mesh(new T.BoxGeometry(dw - 0.012, dh - 0.012, 0.004), inM);
    cav.position.set((q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2, zf + 0.004);
    g.add(cav);
    const shM = new T.MeshStandardMaterial({ color: c.fr.fridge ? '#cfd8de' : '#55504a', roughness: 0.8 });
    const ns = Math.max(1, Math.floor(dh / 0.35));
    for (let i = 1; i <= ns; i++) { const sh = new T.Mesh(new T.BoxGeometry(dw - 0.03, 0.012, 0.01), shM); sh.position.set((q.x0 + q.x1) / 2, q.y0 + (i * dh) / (ns + 1), zf + 0.008); g.add(sh); }
    // varčia ant vyrių
    const lfM = new T.MeshStandardMaterial({ color: col, roughness: 0.45, metalness: c.fr.fridge ? 0.3 : 0 });
    const piv = new T.Group();
    piv.position.set(q.hinge < 0 ? q.x0 : q.x1, q.y0, zf + 0.012);
    const leaf = new T.Mesh(new T.BoxGeometry(dw, dh, 0.022), lfM);
    leaf.position.set((q.hinge < 0 ? 1 : -1) * dw / 2, dh / 2, -0.011);
    piv.add(leaf);
    const hd = new T.Mesh(new T.BoxGeometry(0.014, Math.min(0.3, dh * 0.4), 0.03), new T.MeshStandardMaterial({ color: '#9aa0a6', metalness: 0.8, roughness: 0.3 }));
    hd.position.set((q.hinge < 0 ? 1 : -1) * (dw - 0.04), dh * (c.fr.fridge && q.y0 > 0.5 ? 0.25 : 0.55), 0.012);
    piv.add(hd);
    g.add(piv);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; o.userData.ejFront = true; } });
    g.visible = false;
    this.scene.add(g);
    return { key: c.key, g, piv, sign: q.hinge < 0 ? -1 : 1, cur: 0, want: 0, max: c.fr.fridge ? 1.75 : 1.6 };
  };
  /** Langas: lango grupėje (b-build.js, ctx.pick) paslepiamas stiklas, arčiausias stulpelis – atidaroma varčia (rėmas + stiklas) ant vyrių
   *  į kambario pusę (75°), kiti stulpeliai / viršlangis – uždari stiklai. Uždarius – stiklas grąžinamas, persidengimas pašalinamas. */
  P._ejWindowMake = function (o, key) {
    const grp = this.ctx.pick.get(o.id), w = this.walk;
    if (!grp) return null;
    const st = (N.WIN_STYLES && (N.WIN_STYLES[o.style] || N.WIN_STYLES[o.cat] || N.WIN_STYLES.single)) || { cols: 1, rows: 1 };
    const glassM = []; grp.children.forEach((m) => { if (m.isMesh && m.material && m.material.transparent) glassM.push(m); });
    if (!glassM.length) return null;
    grp.updateMatrixWorld(true);
    // kambario (figūros) pusė lango vietinėse koordinatėse
    const loc = grp.worldToLocal(new T.Vector3(M(w.x), w.fy + 1, M(w.y))), sIn = loc.z >= 0 ? 1 : -1;
    const W = M(o.w), Hh = M(o.h), ft = 0.065, iw = W - 2 * ft, ih = Hh - 2 * ft, cols = st.cols || 1, rows = st.rows || 1;
    const t = (() => { const g = N.levelGeom(this.p, o.level || 0); const at = g.openings.find((q) => q.o === o || q.o.id === o.id); return at && at.wall ? M(at.wall.t) : 0.3; })();
    const zc = -sIn * (t / 2 - 0.11);
    const rh0 = rows === 2 ? ih * 0.7 : ih;
    // arčiausias stulpelis
    const colW = iw / cols; let ci = Math.floor((loc.x + iw / 2) / colW); ci = Math.max(0, Math.min(cols - 1, ci));
    const g = new T.Group(), gm = glassM[0].material, fm = new T.MeshStandardMaterial({ color: o.colorIn || '#f4f4f2', roughness: 0.45 });
    const box = (par, x0, y0, z0, x1, y1, z1, m) => { const b = new T.Mesh(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); par.add(b); return b; };
    // uždari stiklai kitur
    for (let c = 0; c < cols; c++) {
      const x0 = -W / 2 + ft + c * colW, x1 = x0 + colW;
      if (c !== ci) box(g, x0, ft, zc - 0.006, x1, ft + rh0, zc + 0.006, gm);
      if (rows === 2) box(g, x0, ft + rh0, zc - 0.006, x1, Hh - ft, zc + 0.006, gm);
    }
    // atidaroma varčia: vyriai kairėje (vietinė x0), sukasi į kambario pusę
    const x0 = -W / 2 + ft + ci * colW + 0.01, sw = colW - 0.02, sh = rh0 - 0.02, sa = 0.045;
    const piv = new T.Group(); piv.position.set(x0, ft + 0.01, zc); g.add(piv);
    box(piv, 0, 0, -0.03, sw, sa, 0.03, fm); box(piv, 0, sh - sa, -0.03, sw, sh, 0.03, fm); box(piv, 0, 0, -0.03, sa, sh, 0.03, fm); box(piv, sw - sa, 0, -0.03, sw, sh, 0.03, fm);
    box(piv, sa, sa, -0.006, sw - sa, sh - sa, 0.006, gm);
    box(piv, sw - sa / 2 - 0.012, sh * 0.5, sIn * 0.03, sw - sa / 2 + 0.012, sh * 0.5 + 0.12, sIn * 0.05, new T.MeshStandardMaterial({ color: '#c9ccd0', metalness: 0.8, roughness: 0.3 }));
    g.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.userData.ejFront = true; } });
    g.visible = false;
    grp.add(g);
    // rankena (pasaulio cm) – rankai
    const hw = new T.Vector3(x0 + sw - 0.03, ft + sh * 0.55, zc + sIn * 0.05); grp.localToWorld(hw);
    return { key, g, piv, sign: -sIn, cur: 0, want: 0, max: 1.3, hx: hw.x * 100, hy: hw.z * 100, hh: hw.y - w.fy,
      onShow: () => glassM.forEach((m) => { m.visible = false; }), onRemove: () => { glassM.forEach((m) => { m.visible = true; }); grp.remove(g); } };
  };
  P._ejFrontsTick = function (dt) {
    const L = this._ejFronts;
    for (let i = L.length - 1; i >= 0; i--) {
      const f = L[i];
      if (Math.abs(f.want - f.cur) > 1e-3) {
        f.cur += Math.sign(f.want - f.cur) * Math.min(Math.abs(f.want - f.cur), dt / 0.5);
        const e = f.cur * f.cur * (3 - 2 * f.cur);
        f.piv.rotation.y = f.sign * e * f.max;
        f.g.visible = f.cur > 0.001;
        if (f.g.visible && f.onShow && !f.shown) { f.shown = true; f.onShow(); }
        this.dirty = true;
      } else if (f.want === 0 && f.cur <= 0.001) {
        if (f.onRemove) f.onRemove(); else this.scene.remove(f.g);
        f.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && !(f.onRemove && o.material.transparent)) o.material.dispose(); });
        L.splice(i, 1);
      }
    }
  };

  /* ---------- Poza (iš e4-ejimas-figura.js _ejPost) ---------- */
  const _q = new T.Quaternion(), _q2 = new T.Quaternion(), _v = new T.Vector3(), _t = new T.Vector3(), _Z = new T.Vector3(0, 0, 1), _DOWN = new T.Vector3(0, -1, 0);
  const SP = Array.from({ length: 14 }, () => ({ p: new T.Vector3(), q: new T.Quaternion() }));
  function setB(i, x, y, z, q) { SP[i].p.set(x, y, z); SP[i].q.copy(q || _q.identity()); }
  /** Sėdėjimo poza (kūno koordinatėmis, ūgio dalimis): s – sėdynės aukštis. */
  function sitPose(s) {
    const pel = [-0.03, s + 0.035, 0];
    _q2.setFromAxisAngle(_Z, 0.06); setB(0, pel[0], pel[1], pel[2], _q2);
    const lean = 0.1;
    _q2.setFromAxisAngle(_Z, lean);
    _v.set(0, ABD_Y, 0).applyQuaternion(_q2); const abd = [pel[0] + _v.x, pel[1] + _v.y, 0]; setB(1, abd[0], abd[1], 0, _q2);
    _v.set(0, CHEST_Y, 0).applyQuaternion(_q2); const ch = [abd[0] + _v.x, abd[1] + _v.y, 0]; setB(2, ch[0], ch[1], 0, _q2);
    _v.set(0, NECK_Y, 0).applyQuaternion(_q2); const _qh = new T.Quaternion().setFromAxisAngle(_Z, 0.02); setB(3, ch[0] + _v.x, ch[1] + _v.y, 0, _qh);
    for (let i = 0; i < 2; i++) {
      const sd = i === 0 ? -1 : 1;
      _v.set(0, SH_Y, sd * SH_W).applyQuaternion(_q2); setB(i === 0 ? 4 : 6, ch[0] + _v.x, ch[1] + _v.y, _v.z, _q2);
      setB(i === 0 ? 5 : 7, ch[0] + _v.x, ch[1] + _v.y - 0.17, _v.z, _q2); // pataisoma rankos IK
      const hip = [pel[0], pel[1] - 0.02, sd * HIP_W * 1.1];
      const kneeY = clamp(0.04 + SHIN * 0.97, hip[1] - THIGH * 0.5, hip[1] + THIGH * 0.45);
      const dy = hip[1] - kneeY, kx = hip[0] + Math.sqrt(Math.max(0, THIGH * THIGH - dy * dy));
      const drop = kneeY - 0.04, ax = kx + Math.sqrt(Math.max(0, SHIN * SHIN - Math.min(drop, SHIN) ** 2)), ay = drop > SHIN ? kneeY - SHIN : 0.04;
      const z = sd * HIP_W * 1.15;
      _q.setFromUnitVectors(_DOWN, _t.set(kx - hip[0], kneeY - hip[1], z - hip[2]).normalize()); setB(i === 0 ? 8 : 11, hip[0], hip[1], hip[2], _q);
      _q.setFromUnitVectors(_DOWN, _t.set(ax - kx, ay - kneeY, 0).normalize()); setB(i === 0 ? 9 : 12, kx, kneeY, z, _q);
      setB(i === 0 ? 10 : 13, ax, ay, z, null);
    }
  }
  /** Gulėjimo poza ant gulto (aukštis s): liemuo atlošu atgal ir aukštyn (30°), kojos į priekį, pėdos pirštais aukštyn, rankos prie šonų. */
  function liePose(s, be) {
    const pel = [0, s + 0.035, 0];
    const t = new T.Vector3(-Math.cos(be), Math.sin(be), 0); // liemens kryptis (galva – atgal ir aukštyn)
    const qT = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), t);
    setB(0, pel[0], pel[1], 0, qT);
    const abd = new T.Vector3(...pel).addScaledVector(t, ABD_Y), ch = abd.clone().addScaledVector(t, CHEST_Y), hd = ch.clone().addScaledVector(t, NECK_Y);
    setB(1, abd.x, abd.y, 0, qT); setB(2, ch.x, ch.y, 0, qT); setB(3, hd.x, hd.y, 0, qT);
    const arm = t.clone().negate().add(new T.Vector3(0, -0.25, 0)).normalize(), qA = new T.Quaternion().setFromUnitVectors(_DOWN, arm);
    for (let i = 0; i < 2; i++) {
      const sd = i === 0 ? -1 : 1;
      const sh = ch.clone().add(new T.Vector3(0, SH_Y, sd * (SH_W + 0.01)).applyQuaternion(qT));
      setB(i === 0 ? 4 : 6, sh.x, sh.y, sh.z, qA);
      const el = sh.clone().addScaledVector(arm, 0.175); setB(i === 0 ? 5 : 7, el.x, el.y, el.z, qA);
      const hip = [pel[0], pel[1], sd * HIP_W], kd = new T.Vector3(Math.cos(0.12), Math.sin(0.12), 0), sdv = new T.Vector3(Math.cos(0.12), -Math.sin(0.12), 0);
      const kn = new T.Vector3(...hip).addScaledVector(kd, THIGH), an = kn.clone().addScaledVector(sdv, SHIN);
      setB(i === 0 ? 8 : 11, hip[0], hip[1], hip[2], new T.Quaternion().setFromUnitVectors(_DOWN, kd));
      setB(i === 0 ? 9 : 12, kn.x, kn.y, kn.z, new T.Quaternion().setFromUnitVectors(_DOWN, sdv));
      setB(i === 0 ? 10 : 13, an.x, an.y, an.z, new T.Quaternion().setFromAxisAngle(_Z, Math.PI / 2 - 0.2));
    }
  }
  // gyventojams (e4-ejimas-gyventojai.js): tos pačios pozos – kaulų { p, q } masyvas (bendras, perrašomas kito kvietimo)
  E._sitPose = (s) => { sitPose(s); return SP; };
  E._liePose = (s, be) => { liePose(s, be); return SP; };
  P._ejActPose = function (S, bones, H, dt, armIK) {
    const a = this._ejAct;
    if (!a || a.k <= 0.001) return;
    const k = a.k * a.k * (3 - 2 * a.k);
    if (a.kind === 'sit' && a.lie) {
      liePose(clamp(a.h / H, 0.12, 0.6), a.bed ? 0.17 : a.hammock ? 0.32 : (30 * Math.PI) / 180); // lovoje – ant pagalvės (~10°), gulte – atlošas 30°
      for (let i = 0; i < 14; i++) { bones[i].position.lerp(SP[i].p, k); bones[i].quaternion.slerp(SP[i].q, k); }
    } else if (a.kind === 'sit') {
      sitPose(clamp(a.h / H, 0.15, 0.45));
      for (let i = 0; i < 14; i++) { bones[i].position.lerp(SP[i].p, k); bones[i].quaternion.slerp(SP[i].q, k); }
      // rankos ant kelių
      for (let i = 0; i < 2; i++) {
        const sd = i === 0 ? -1 : 1, kn = bones[i === 0 ? 9 : 12].position;
        if (armIK) armIK(bones, i, _t.set(kn.x - 0.06, kn.y + 0.03, sd * 0.1), k);
      }
    } else if (a.kind === 'lean' && armIK) {
      // liemuo pasvyra į turėklą, abi rankos ant jo (≈ 1,0 m aukštyje, 38 cm priekyje)
      const piv = bones[1].position;
      _q.setFromAxisAngle(_Z, -0.28 * k);
      for (const bi of [2, 3, 4, 5, 6, 7]) { const bn = bones[bi]; bn.position.sub(piv).applyQuaternion(_q).add(piv); bn.quaternion.premultiply(_q); }
      for (let i = 0; i < 2; i++) armIK(bones, i, _t.set(0.37 / H, 1.02 / H, (i === 0 ? -1 : 1) * 0.17 / H), k);
    }
  };

  /* ---------- Užuomina ekrane ---------- */
  P._ejHint = function () {
    const c = this.mode === 'walk' ? this._ejCurrent() : null;
    const txt = c ? 'E – ' + c.text : '';
    if (txt === (this._ejHintTxt || '')) return;
    this._ejHintTxt = txt;
    const el = this.renderer && this.renderer.domElement, host = el && el.parentElement;
    if (!host) return;
    let h = this._ejHintEl;
    if (!h || h.parentElement !== host) {
      h = document.createElement('div');
      h.className = 'ej-uzuomina';
      h.setAttribute('role', 'status');
      h.style.cssText = 'position:absolute;left:50%;bottom:86px;transform:translateX(-50%);z-index:6;font:13px/1.2 system-ui,sans-serif;padding:6px 12px;border-radius:14px;background:rgba(20,22,28,.62);color:#fff;pointer-events:none;display:none';
      host.appendChild(h);
      this._ejHintEl = h;
    }
    h.textContent = txt;
    h.style.display = txt ? '' : 'none';
  };
  E.hint = (v) => (v && v._ejHintTxt) || '';
  /** GRAFIKA-V ir kt.: ar šviestuvas (this.lamps elementas) įjungtas naudotojo (E / jungiklis). Raktas – aukštas:x:z (cm). */
  E.lampOn = (v, l) => !(v && v._ejLampOff && v._ejLampOff.has(lampKey(l)));
  E.lampKey = lampKey;
  const _tick = P._tick;
  if (_tick) P._tick = function () {
    if (this._ejDin && (this.mode !== 'walk' || !this._ejAct)) this._ejDiningEnd();
    if (this._ejSwg && (this.mode !== 'walk' || !this._ejAct)) this._ejSwingEnd();
    if (this.mode !== 'walk' && (this._ejHintTxt || this._ejAct)) { this._ejAct = null; this._ejHintTxt = ''; if (this._ejHintEl) this._ejHintEl.style.display = 'none'; }
    if (this._ejFronts && this._ejFronts.length && (this.mode !== 'walk' || this._ejFrontsP !== this.p)) { for (const f of this._ejFronts) { f.want = 0; f.cur = 0; } this._ejFrontsTick(0); }
    this._ejFrontsP = this.p;
    return _tick.apply(this, arguments);
  };
  const _dispose = P.dispose;
  if (_dispose) P.dispose = function () { if (this._ejHintEl) { this._ejHintEl.remove(); this._ejHintEl = null; } return _dispose.apply(this, arguments); };
})();
