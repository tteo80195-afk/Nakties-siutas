/* Baldų patikra plane: susidūrimai su sienomis ir kitais baldais, durų varstymo zona,
   praėjimai ≥ 80 cm nuo durų iki baldų (laisvos erdvės tinklelis 10 cm).
   N.FurnCheck.run(p, li) → [{ id, room, kind, msg }] ; rezultatas kešuojamas pagal p._rev. */
(function () {
  const N = (window.N = window.N || {});
  const G = N.G;
  const RAD = Math.PI / 180;
  const PASS = 75;     // praėjimas tarp durų, cm (ergonominė rekomendacija 75–80)
  const REACH = 60;    // priėjimas prie baldo, cm
  const CELL = 10;     // tinklelio žingsnis, cm
  const TOL = 2;       // persidengimo tolerancija, cm

  const DEF = (cat) => (N.ITEMS && N.ITEMS[cat]) || {};
  /** Ar daiktas netrukdo vaikščioti / statyti (kilimai, lubų, aukštai pakabinti). */
  const isFlat = (c, dm) => dm.h <= 3 || dm.d <= 6 || /mirror|veidrod/i.test((c.model || '') + (c.name || '')) || c.sym === 'rug' || /rug|runner|kilim/i.test(c.model || '');
  const isCurtain = (c) => /curtain/i.test((c.model || '') + (c.sym || ''));
  const zOf = (it, c) => (it.z != null ? it.z : c.z || 0);
  const SEAT = /chair|stool|kėd/i;
  const TABLE = /table|desk|dining|island|bar|stal/i;
  const pairOk = (a, b) => {
    const ka = (a.c.model || '') + ' ' + a.it.cat, kb = (b.c.model || '') + ' ' + b.it.cat;
    if ((SEAT.test(ka) && TABLE.test(kb)) || (SEAT.test(kb) && TABLE.test(ka))) return true; // kėdės po stalu
    return false;
  };

  /* --- geometrija --- */
  function sat(A, B, tol) {
    for (const P of [A, B]) {
      for (let i = 0; i < P.length; i++) {
        const a = P[i], b = P[(i + 1) % P.length];
        const ax = [-(b[1] - a[1]), b[0] - a[0]];
        const L = Math.hypot(ax[0], ax[1]) || 1;
        let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
        for (const q of A) { const v = (q[0] * ax[0] + q[1] * ax[1]) / L; if (v < a0) a0 = v; if (v > a1) a1 = v; }
        for (const q of B) { const v = (q[0] * ax[0] + q[1] * ax[1]) / L; if (v < b0) b0 = v; if (v > b1) b1 = v; }
        if (a1 - tol <= b0 || b1 - tol <= a0) return false;
      }
    }
    return true;
  }
  const segDist = (p, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const L2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2));
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  };
  const polyDist = (p, P) => {
    if (G.inPoly(p, P)) return 0;
    let m = Infinity;
    for (let i = 0; i < P.length; i++) m = Math.min(m, segDist(p, P[i], P[(i + 1) % P.length]));
    return m;
  };
  const wallRect = (w) => {
    const L = G.dist(w.a, w.b) || 1;
    const n = [-(w.b[1] - w.a[1]) / L * w.t / 2, (w.b[0] - w.a[0]) / L * w.t / 2];
    return [[w.a[0] + n[0], w.a[1] + n[1]], [w.b[0] + n[0], w.b[1] + n[1]], [w.b[0] - n[0], w.b[1] - n[1]], [w.a[0] - n[0], w.a[1] - n[1]]];
  };

  /** Durų varstymo zona (kvadratas durų pločio į varstymo pusę) ir įėjimo taškai abiejose pusėse. */
  function doorInfo(x) {
    const o = x.o;
    const { u, n, c, t } = N.openingFrame(x);
    const dt = (N.DOOR_TYPES && N.DOOR_TYPES[o.type]) || {};
    const s = o.flip ? -1 : 1;
    const sv = [n[0] * s, n[1] * s];
    const hw = o.w / 2;
    const off = t / 2 + 1;
    let zone = null;
    if (!dt.style || ['panel', 'classic', 'glass', 'side', 'double'].includes(dt.style)) {
      const L = dt.style === 'double' ? o.w / 2 : o.w;
      const p0 = [c[0] - u[0] * hw + sv[0] * off, c[1] - u[1] * hw + sv[1] * off];
      const p1 = [c[0] + u[0] * hw + sv[0] * off, c[1] + u[1] * hw + sv[1] * off];
      zone = [p0, p1, [p1[0] + sv[0] * L, p1[1] + sv[1] * L], [p0[0] + sv[0] * L, p0[1] + sv[1] * L]];
    }
    const e = t / 2 + REACH / 2 + 2;
    return { zone, pts: [[c[0] + n[0] * e, c[1] + n[1] * e], [c[0] - n[0] * e, c[1] - n[1] * e]], c, n, t };
  }

  const cache = new WeakMap();
  function run(p, li) {
    let pc = cache.get(p);
    if (!pc || pc.rev !== (p._rev || 0)) { pc = { rev: p._rev || 0, m: new Map() }; cache.set(p, pc); }
    if (pc.m.has(li)) return pc.m.get(li);
    const res = compute(p, li);
    pc.m.set(li, res);
    return res;
  }

  function compute(p, li) {
    const out = [];
    const g = N.levelGeom(p, li);
    const walls = g.walls.filter((w) => w.kind !== 'fence' && w.kind !== 'rail');
    const rooms = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3);
    const roomOf = (pt) => rooms.find((r) => G.inPoly(pt, r.pts));
    const L = [];
    for (const it of p.items || []) {
      if (it.level !== li) continue;
      const c = DEF(it.cat);
      if (c.ceiling || c.outdoor) continue;
      const dm = N.itemDims(it);
      if (isFlat(c, dm)) continue;
      const P = G.itemPts(it, dm.w, dm.d);
      const z = zOf(it, c);
      const r = roomOf([it.x, it.y]);
      L.push({ it, c, dm, P, z, v: [z, z + dm.h], r });
    }
    const add = (o, kind, msg, other) => out.push(Object.assign({ id: o.it.id, room: o.r ? o.r.id : null, kind, msg }, other ? { other } : {}));
    const name = (o) => o.it.name || o.c.name || o.it.cat;

    // 1. sienos
    const WR = walls.map((w) => ({ w, R: wallRect(w) }));
    const doors = g.openings.filter((x) => x.wall && x.o.kind !== 'window');
    const wins = g.openings.filter((x) => x.wall && x.o.kind === 'window');
    for (const o of L) {
      for (const { w, R } of WR) {
        if (!sat(o.P, R, TOL)) continue;
        add(o, 'wall', `${name(o)} kerta sieną`);
        break;
      }
    }
    // 1b. konstrukcinės kolonos (p.supports) – kaip sienos
    for (const sc of p.supports || []) {
      if (sc.kind !== 'column' || sc.level !== li || sc.x == null) continue;
      const hs = N.colHalf ? N.colHalf(sc) : 7, R = [[sc.x - hs, sc.y - hs], [sc.x + hs, sc.y - hs], [sc.x + hs, sc.y + hs], [sc.x - hs, sc.y + hs]];
      for (const o of L) if (!o.c.stairs && sat(o.P, R, TOL) && o.v[0] < 250) add(o, 'wall', `${name(o)} kerta kolonos vietą`);
      for (const it of p.items || []) { // plokšti sieniniai daiktai (veidrodžiai, paveikslai) – irgi nelenda į koloną
        if (it.level !== li || L.some((o) => o.it === it)) continue;
        const c = DEF(it.cat); if (c.ceiling || c.outdoor || c.stairs || c.sym === 'rug' || /rug|runner|kilim/i.test(c.model || '') || isCurtain(c)) continue;
        const dm = N.itemDims(it), P = G.itemPts(it, dm.w, dm.d);
        if (zOf(it, c) < 250 && sat(P, R, TOL)) { const r0 = roomOf([it.x, it.y]); out.push({ id: it.id, room: r0 ? r0.id : null, kind: 'wall', msg: `${it.name || c.name || it.cat} kerta kolonos vietą` }); }
      }
    }
    // 1c. pastogė: daiktas neturi lįsti pro stogo nuolydį (lubų aukštis kiekviename kampe ≥ daikto viršus)
    {
      const att = N.Attic && N.Attic.info ? N.Attic.info(p) : null;
      if (att && att.li === li && N.Attic.ceilAt) {
        for (const it of p.items || []) { // visi daiktai (ir veidrodžiai, paveikslai), išskyrus kilimus, lubų ir lauko
          if (it.level !== li) continue;
          const c = DEF(it.cat);
          if (c.ceiling || c.outdoor || c.stairs || c.sym === 'rug' || /rug|runner|kilim/i.test(c.model || '') || isCurtain(c)) continue;
          const dm = N.itemDims(it), z = zOf(it, c);
          const top = /^(bed|crib|bunk)/.test(it.cat) ? Math.min(z + dm.h, z + 65) : z + dm.h;
          const P = G.itemPts(it, dm.w, dm.d);
          if (P.some((q) => N.Attic.ceilAt(p, q[0], q[1]) < top - 1)) { const r0 = roomOf([it.x, it.y]); out.push({ id: it.id, room: r0 ? r0.id : null, kind: 'roof', msg: `${it.name || c.name || it.cat} per aukštas po stogo nuolydžiu` }); }
        }
      }
    }
    // 2. baldai tarpusavyje (rūšiuojama pagal x – tikrinamos tik persidengiančių ribų poros)
    for (const o of L) { let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; for (const q of o.P) { a0 = Math.min(a0, q[0]); a1 = Math.max(a1, q[0]); b0 = Math.min(b0, q[1]); b1 = Math.max(b1, q[1]); } o.bb = [a0, b0, a1, b1]; }
    const SX = L.slice().sort((a, b) => a.bb[0] - b.bb[0]);
    for (let i = 0; i < SX.length; i++) {
      const A = SX[i];
      for (let j = i + 1; j < SX.length; j++) {
        const B = SX[j];
        if (B.bb[0] >= A.bb[2] - TOL) break;
        if (B.bb[1] >= A.bb[3] - TOL || A.bb[1] >= B.bb[3] - TOL) continue;
        if (!(A.v[0] < B.v[1] - 1 && B.v[0] < A.v[1] - 1)) continue;
        if (isCurtain(A.c) || isCurtain(B.c) || pairOk(A, B)) continue;
        if (!sat(A.P, B.P, TOL)) continue;
        add(A, 'item', `${name(A)} persidengia su: ${name(B)}`, B.it.id);
        add(B, 'item', `${name(B)} persidengia su: ${name(A)}`, A.it.id);
      }
    }
    // 3. durų varstymo zona
    const DI = doors.map((x) => ({ x, ...doorInfo(x) }));
    for (const d of DI) {
      if (!d.zone) continue;
      for (const o of L) if (o.z < 200 && sat(o.P, d.zone, TOL)) add(o, 'door', `${name(o)} trukdo atsidaryti durims`);
    }
    // 4. praėjimai ≥ 80 cm
    const low = L.filter((o) => o.z < 60 && o.dm.h > 15 && !isCurtain(o.c));
    for (const r of rooms) {
      // garažo vartai – automobilio stovėjimo vieta, ne praėjimas (S23): į praėjimų / priėjimo patikrą neįtraukiami
      const roomDoors = DI.filter((d) => d.pts.some((q) => G.inPoly(q, r.pts)) && !(r.type === 'garage' && /garage/.test(((N.DOOR_TYPES || {})[(d.x.o || d.x).type] || {}).style || '')));
      if (!roomDoors.length) continue;
      const bb = G.bbox ? G.bbox(r.pts) : null;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      if (bb && bb.x0 != null) ({ x0, y0, x1, y1 } = bb);
      else r.pts.forEach((q) => { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
      const nx = Math.ceil((x1 - x0) / CELL), ny = Math.ceil((y1 - y0) / CELL);
      if (nx * ny > 120000) continue;
      const rw = WR.filter(({ w }) => w.rooms.includes(r.id) || (!w.derived));
      const ri = low.filter((o) => o.r === r || o.P.some((q) => G.inPoly(q, r.pts)));
      if (!ri.some((o) => !o.c.stairs)) continue; // kambaryje be baldų (tik laiptai) siauras praėjimas – ne baldų, o plano geometrijos klaida (žr. normų patikrą)
      const clr = new Float32Array(nx * ny).fill(-1);
      const half = PASS / 2;
      const R = half + 1; // toliau nei praėjimo pusplotis atstumas nebesvarbus
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (G.inPoly([x0 + (i + 0.5) * CELL, y0 + (j + 0.5) * CELL], r.pts)) clr[j * nx + i] = R;
      // kiekviena kliūtis atnaujina tik langelius savo ribose + R (O(kliūčių plotas), ne langeliai × kliūtys)
      const stamp = (bx0, by0, bx1, by1, dist) => {
        const i0 = Math.max(0, Math.floor((bx0 - R - x0) / CELL)), i1 = Math.min(nx - 1, Math.floor((bx1 + R - x0) / CELL));
        const j0 = Math.max(0, Math.floor((by0 - R - y0) / CELL)), j1 = Math.min(ny - 1, Math.floor((by1 + R - y0) / CELL));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const k = j * nx + i;
          if (clr[k] <= 0) continue;
          const d = dist([x0 + (i + 0.5) * CELL, y0 + (j + 0.5) * CELL]);
          if (d < clr[k]) clr[k] = Math.max(0, d);
        }
      };
      for (const { w } of rw) stamp(Math.min(w.a[0], w.b[0]) - w.t / 2, Math.min(w.a[1], w.b[1]) - w.t / 2, Math.max(w.a[0], w.b[0]) + w.t / 2, Math.max(w.a[1], w.b[1]) + w.t / 2, (q) => segDist(q, w.a, w.b) - w.t / 2);
      for (const o of ri) stamp(o.bb[0], o.bb[1], o.bb[2], o.bb[3], (q) => polyDist(q, o.P));
      const grid = (lim) => {
        const free = new Uint8Array(nx * ny);
        for (let k = 0; k < nx * ny; k++) free[k] = clr[k] >= lim - 0.01 ? 1 : 0; // -1 = už patalpos
        const comp = new Int32Array(nx * ny).fill(-1);
        let nc = 0;
        for (let k = 0; k < nx * ny; k++) {
          if (!free[k] || comp[k] >= 0) continue;
          const st = [k]; comp[k] = nc;
          while (st.length) {
            const c0 = st.pop(), ci = c0 % nx, cj = (c0 - ci) / nx;
            for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const ii = ci + di, jj = cj + dj;
              if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue;
              const kk = jj * nx + ii;
              if (free[kk] && comp[kk] < 0) { comp[kk] = nc; st.push(kk); }
            }
          }
          nc++;
        }
        // artimiausias laisvas langelis 3 langelių spinduliu (tinklelio paklaida)
        const at = (q) => {
          const i = Math.floor((q[0] - x0) / CELL), j = Math.floor((q[1] - y0) / CELL);
          let best = -1, bd = Infinity;
          for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) {
            const ii = i + di, jj = j + dj;
            if (ii < 0 || jj < 0 || ii >= nx || jj >= ny || !free[jj * nx + ii]) continue;
            const d = di * di + dj * dj;
            if (d < bd) { bd = d; best = jj * nx + ii; }
          }
          return best >= 0 ? comp[best] : -1;
        };
        return at;
      };
      const through = /^(living|kitchen|dining|hall|corridor)$/.test(r.type);
      const g60 = grid(REACH / 2), g80 = through ? grid(PASS / 2) : g60;
      if (N.FurnCheck && N.FurnCheck.debug) N.FurnCheck.debug.push({ room: r.id, x0, y0, nx, ny, clr: Array.from(clr), doors: roomDoors.map((d) => d.pts.find((q2) => G.inPoly(q2, r.pts))) });
      const reach = new Set();
      const dq = roomDoors.map((d) => d.pts.find((q2) => G.inPoly(q2, r.pts)));
      const doorComps = dq.map((q) => g80(q));
      dq.forEach((q) => { const cc = g60(q); if (cc >= 0) reach.add(cc); });
      const rName = (N.ROOM_TYPES && N.ROOM_TYPES[r.type] && N.ROOM_TYPES[r.type].name) || r.name || 'Patalpa';
      if (roomDoors.length >= 2 && (doorComps.some((cc) => cc < 0) || new Set(doorComps).size > 1)) {
        out.push({ id: null, room: r.id, kind: 'pass', msg: `${r.name || rName}: praėjimas tarp durų siauresnis nei ${through ? PASS : REACH} cm` });
      } else if (!reach.size) {
        out.push({ id: null, room: r.id, kind: 'pass', msg: `${r.name || rName}: už durų mažiau nei ${REACH} cm laisvos vietos` });
      }
      if (!reach.size) continue;
      // ar prie kiekvieno baldo galima prieiti (priekis baldams prie sienos, bet kuri pusė kitiems)
      for (const o of L) {
        if (o.r !== r || o.z >= 60 || o.dm.h < 30 || isCurtain(o.c) || o.c.km === 'filler') continue; // virtuvės užpildas – ne spintelė
        const a = (o.it.rot || 0) * RAD;
        const f = [-Math.sin(a), Math.cos(a)], s = [Math.cos(a), Math.sin(a)];
        const dirs = [[f, o.dm.d], [[-f[0], -f[1]], o.dm.d], [s, o.dm.w], [[-s[0], -s[1]], o.dm.w]];
        // kampinė virtuvės spintelė: abu šonai užstatyti gretimomis spintelėmis, prieinama įstrižai iš vidinio kampo
        if (/kitchenCorner/.test(o.c.model || '') || o.c.km === 'corner') for (const [a1, a2] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) dirs.push([[(f[0] * a1 + s[0] * a2) / Math.SQRT2, (f[1] * a1 + s[1] * a2) / Math.SQRT2], Math.hypot(o.dm.w, o.dm.d)]);
        const ok = dirs.some(([dv, sz]) => reach.has(g60([o.it.x + dv[0] * (sz / 2 + REACH / 2 + 3), o.it.y + dv[1] * (sz / 2 + REACH / 2 + 3)])));
        if (!ok) add(o, 'reach', `Prie baldo „${name(o)}“ neprieinama (laisvos vietos < ${REACH} cm)`);
      }
    }
    // dublikatai
    const seen = new Set();
    return out.filter((x) => { const k = x.id + '|' + x.msg; if (seen.has(k)) return false; seen.add(k); return true; });
  }

  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /** 2D plano sluoksnis: raudonas punktyras aplink baldus su pastabomis. */
  function svg(p, li) {
    let iss;
    try { iss = run(p, li); } catch (e) { return ''; }
    const bad = new Set(iss.filter((x) => x.id).map((x) => x.id));
    const badR = new Set(iss.filter((x) => !x.id && x.room).map((x) => x.room));
    if (!bad.size && !badR.size) return '';
    let o = '<g class="fc-bad" pointer-events="none">';
    for (const r of p.rooms) if (badR.has(r.id)) o += `<polygon points="${r.pts.map((q) => q[0] + ',' + q[1]).join(' ')}" fill="none" stroke="#e07a00" stroke-width="2.5" stroke-dasharray="10 6" vector-effect="non-scaling-stroke"/>`;
    for (const it of p.items) {
      if (!bad.has(it.id) || it.level !== li) continue;
      const dm = N.itemDims(it);
      const P = G.itemPts(it, dm.w + 8, dm.d + 8);
      o += `<polygon points="${P.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ')}" fill="rgba(220,40,40,.08)" stroke="#d62828" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>`;
    }
    return o + '</g>';
  }
  const ICON = { wall: 'Siena', item: 'Susidūrimas', door: 'Durys', pass: 'Praėjimas', reach: 'Priėjimas' };
  /** Pastabos pasirinktam baldui (dešinysis skydelis). */
  function itemBlock(app, it) {
    const iss = run(app.p, it.level).filter((x) => x.id === it.id);
    if (!iss.length) return '';
    return `<div class="note warn"><b>Baldų patikra</b><br>${iss.map((x) => esc(x.msg)).join('<br>')}<br><span class="mu">Alt – laisvas statymas be prisiklijavimo.</span></div>`;
  }
  /** Visų aukšto pastabų sąrašas (aukšto skydelis). */
  function levelBlock(app) {
    const iss = run(app.p, app.level);
    if (!iss.length) return `<div><h2>Baldų patikra</h2><p class="mu">Susidūrimų, užstotų durų ir siaurų praėjimų nerasta (praėjimai ≥ ${PASS} cm, priėjimas prie baldų ≥ ${REACH} cm).</p></div>`;
    const rows = iss.slice(0, 30).map((x) => `<button class="btn sm ghost fc-row" data-fc="${esc(x.id || '')}" data-fcr="${esc(x.room || '')}" title="Rodyti plane"><span class="mu fc-tag">${ICON[x.kind] || ''}</span><span class="fc-msg">${esc(x.msg)}</span></button>`).join('');
    return `<div><h2>Baldų patikra · ${iss.length}</h2><div class="fc-list">${rows}</div>${iss.length > 30 ? `<p class="mu">… ir dar ${iss.length - 30}</p>` : ''}<p class="mu">Praėjimai tarp durų ≥ ${PASS} cm (miegamuosiuose ir pagalbinėse ≥ ${REACH} cm), priėjimas prie baldų ≥ ${REACH} cm, durų varstymo zona laisva.</p></div>`;
  }
  function click(app, b) {
    if (b.dataset.fc == null) return false;
    if (b.dataset.fc) app.select({ kind: 'item', id: b.dataset.fc });
    else if (b.dataset.fcr) app.select({ kind: 'room', id: b.dataset.fcr });
    return true;
  }

  N.FurnCheck = { run, compute, svg, itemBlock, levelBlock, click, PASS, REACH };
})();
