/* Namo konfigūratorius — šablonų sutvarkymas prieš atidarant (nepriklausomo audito 9 radinys).
   Šablonai sudaromi programiškai (templates.js), todėl kai kurie baldai atsiduria prieš langus ar užstoja praėjimus.
   Čia – vienas bendras taisytojas:
   1) virtuvės blokas su viršutinėmis spintelėmis prieš langą → apatinės spintelės + viršutinės tik tarp langų;
      aukšta spinta ar spintelė prieš langą – pastumiama palei sieną;
   2) baldų patikros (furncheck.js) pastabos – baldas pastumiamas (palei sieną arba nuo jos), jei nepavyksta ir baldas
      neprivalomas (augalas, toršeras, lentyna…) – pašalinamas;
   3) namas arčiau nei 3 m nuo sklypo ribos – sklypas pastumiamas (norms.js „Pastumti iki normos“) arba pažymimas kaimyno sutikimas.
   Kad šablonų atidarymas nesulėtėtų, pataisos apskaičiuojamos iš anksto: `node tests/sablonu-baldai.js --write` įrašo jas į
   js/tplfix-data.js (N.TPLFIX_DATA). Čia jos tik pritaikomos – su patikra, kad baldas tas pats (kategorija ir vieta);
   pasikeitus šablonui pasenusi pataisa praleidžiama, o testas parodo, kad reikia sugeneruoti iš naujo. */
(function () {
  const N = window.N;
  if (!N || !N.TEMPLATES || !N.G) return;
  const G = N.G;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const DEF = (cat) => N.ITEMS[cat] || {};
  const r1 = (v) => Math.round(v * 10) / 10;
  const OPTIONAL = /^(plant|lamp-floor|armchair|pouf|shelf|nightstand|dresser|bench|toy|bookcase|side-table|lamp)/;
  const TALL = /^(kit-tall|wardrobe|shelf|pantry|fridge|bookcase|closet|hall-wardrobe)/;

  /* ---------- Geometrija ---------- */
  const axes = (it) => { const a = ((it.rot || 0) * Math.PI) / 180; return { u: [Math.cos(a), Math.sin(a)], f: [-Math.sin(a), Math.cos(a)] }; };
  const zOf = (it) => (it.z != null ? it.z : DEF(it.cat).z || 0);
  /** Langai, prieš kuriuos stovi daiktas (nugarėlė prie lango sienos, persidengia išilgai, aukščiai kertasi). */
  function windowsBehind(p, it, g) {
    const dm = N.itemDims(it), { u, f } = axes(it);
    const back = [it.x - f[0] * dm.d / 2, it.y - f[1] * dm.d / 2];
    const z0 = zOf(it), z1 = z0 + dm.h;
    const out = [];
    g.openings.forEach((x) => {
      if (!x.wall || x.o.kind !== 'window' || x.roof) return;
      const fr = N.openingFrame(x);
      const v = [fr.c[0] - back[0], fr.c[1] - back[1]];
      const along = v[0] * u[0] + v[1] * u[1], off = Math.abs(v[0] * f[0] + v[1] * f[1]);
      if (off > fr.t / 2 + 20 || Math.abs(fr.u[0] * u[0] + fr.u[1] * u[1]) < 0.9) return;
      const a = along - x.o.w / 2, b = along + x.o.w / 2;
      if (b < -dm.w / 2 + 3 || a > dm.w / 2 - 3) return;
      const sill = +x.o.sill || 0, top = sill + (+x.o.h || 0);
      if (!(z0 < top - 1 && z1 > sill + 1)) return;
      out.push({ a, b, sill, top });
    });
    return out;
  }
  const roomOf = (p, it) => p.rooms.find((r) => r.level === it.level && !N.isOutdoor(r) && G.inPoly([it.x, it.y], r.pts));
  const issuesOf = (p, li) => N.FurnCheck.compute(p, li);

  /* ---------- Pataisų skaičiavimas (generatorius ir testas) ---------- */
  /** raw – šablono build() rezultatas. Grąžina operacijų sąrašą. */
  function compute(raw) {
    const p = N.normalize(clone(raw));
    if (!p.items || p.items.length !== (raw.items || []).length) return [];
    const ops = [];
    const idx = (it) => p.items.indexOf(it);
    const key = (it) => ({ i: idx(it), cat: it.cat, x: r1(it.x), y: r1(it.y) });
    const orig = new Map(p.items.map((it) => [it, key(it)]));
    // 0) langas už aukštos spintos ar virtuvės bloko – pastumiamas palei sieną ten, kur už jo nėra spintelių (dažniausiai – virš stalviršio)
    const CAB = /^(kit-|km-|wardrobe|shelf|pantry|closet|bookcase|fridge|hall-wardrobe|dresser)/;
    const isCab = (it) => CAB.test(it.cat) && !DEF(it.cat).outdoor;
    const tallBlock = (it, W) => (DEF(it.cat).model === 'kitchen' ? W.some((w) => w.sill < 90) : true); // virtuvės blokas – tik jei palangė žemiau stalviršio
    p.levels.forEach((L) => {
      for (let guard = 0; guard < 12; guard++) {
        const g = N.levelGeom(p, L.idx);
        const blocked = (q, gg) => { const W = windowsBehind(p, q, gg); return W.length && tallBlock(q, W); };
        const bad = p.items.filter((it) => it.level === L.idx && isCab(it) && blocked(it, g));
        if (!bad.length) break;
        const it = bad[0], { u, f } = axes(it), dmi = N.itemDims(it);
        const back = [it.x - f[0] * dmi.d / 2, it.y - f[1] * dmi.d / 2];
        const x = g.openings.find((q) => { if (!q.wall || q.o.kind !== 'window') return false; const fr = N.openingFrame(q); const v = [fr.c[0] - back[0], fr.c[1] - back[1]]; return Math.abs(v[0] * f[0] + v[1] * f[1]) <= fr.t / 2 + 20 && Math.abs(v[0] * u[0] + v[1] * u[1]) < dmi.w / 2 + q.o.w / 2; });
        if (!x) break;
        const o = x.o, oi = p.openings.indexOf(o), w = x.wall, Lw = G.dist(w.a, w.b), wu = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw];
        const t0 = (o.x - w.a[0]) * wu[0] + (o.y - w.a[1]) * wu[1], ox = o.x, oy = o.y;
        const others = g.openings.filter((q) => q.o !== o && q.wall === w).map((q) => { const tq = (q.o.x - w.a[0]) * wu[0] + (q.o.y - w.a[1]) * wu[1]; return [tq - q.o.w / 2, tq + q.o.w / 2]; });
        const rIn = (pt) => p.rooms.some((r) => r.level === L.idx && !N.isOutdoor(r) && G.inPoly([pt[0] + f[0] * 30, pt[1] + f[1] * 30], r.pts) && G.inPoly([pt[0] + f[0] * 30, pt[1] + f[1] * 30], r.pts));
        let done = false;
        for (let s = 10; s <= 400 && !done; s += 10) for (const sg of [1, -1]) {
          const t = t0 + s * sg;
          if (t - o.w / 2 < 30 || t + o.w / 2 > Lw - 30 || others.some(([a2, b2]) => t - o.w / 2 < b2 + 20 && t + o.w / 2 > a2 - 20)) continue;
          // ne arčiau kaip 70 cm nuo patalpos kampo (kitaip kampe stovinčios spintelės uždengtų langą)
          const pc = [w.a[0] + wu[0] * t, w.a[1] + wu[1] * t], rr = p.rooms.find((q) => q.level === L.idx && !N.isOutdoor(q) && G.inPoly([pc[0] + f[0] * 30, pc[1] + f[1] * 30], q.pts));
          if (!rr) continue;
          const ts = rr.pts.filter((v) => G.proj(w.a, w.b, v).d < 3).map((v) => (v[0] - w.a[0]) * wu[0] + (v[1] - w.a[1]) * wu[1]);
          const lo = Math.max(...ts.filter((x2) => x2 <= t), -1e9), hi = Math.min(...ts.filter((x2) => x2 >= t), 1e9);
          if (t - o.w / 2 < lo + 70 || t + o.w / 2 > hi - 70) continue;
          o.x = r1(w.a[0] + wu[0] * t); o.y = r1(w.a[1] + wu[1] * t);
          p._rev = (p._rev || 0) + 1; // geometrija (angos) kešuojama pagal p._rev
          const g2 = N.levelGeom(p, L.idx);
          if (rIn([o.x, o.y]) && !blocked(it, g2)) {
            // naujoje vietoje už lango – jokios aukštos spintelės
            const still = p.items.filter((q) => q.level === L.idx && isCab(q) && blocked(q, g2));
            if (still.length < bad.length) { ops.push({ op: 'opmove', oi, kind: o.kind, x: r1(ox), y: r1(oy), tx: o.x, ty: o.y }); done = true; break; }
          }
          o.x = ox; o.y = oy; p._rev = (p._rev || 0) + 1;
        }
        if (!done) { o.x = ox; o.y = oy; p._rev = (p._rev || 0) + 1; break; }
      }
    });
    // 0b) jei langas nepasislinko: virtuvės blokas prieš žemą (prancūzišką) langą – palangė pakeliama virš stalviršio;
    //     kita spintelė (komoda, lentyna) – pašalinama, jei ne būtina
    const nErr0 = () => N.Norms.check(p).filter((x) => x.severity === 'klaida').length;
    p.levels.forEach((L) => {
      let g = N.levelGeom(p, L.idx);
      p.items.filter((it) => it.level === L.idx && isCab(it) && orig.has(it)).forEach((it) => {
        const W = windowsBehind(p, it, g);
        if (!W.length || !tallBlock(it, W)) return;
        if (DEF(it.cat).model === 'kitchen') {
          const { u, f } = axes(it), dmi = N.itemDims(it), back = [it.x - f[0] * dmi.d / 2, it.y - f[1] * dmi.d / 2];
          g.openings.forEach((x) => {
            if (!x.wall || x.o.kind !== 'window' || (+x.o.sill || 0) >= 90) return;
            const fr = N.openingFrame(x), v = [fr.c[0] - back[0], fr.c[1] - back[1]];
            if (Math.abs(v[0] * f[0] + v[1] * f[1]) > fr.t / 2 + 20 || Math.abs(v[0] * u[0] + v[1] * u[1]) > dmi.w / 2 + x.o.w / 2) return;
            const o = x.o, oi = p.openings.indexOf(o), st = { sill: o.sill, h: o.h }, e0 = nErr0();
            const top = (+o.sill || 0) + o.h;
            o.sill = 100; o.h = Math.max(60, Math.min(o.h, top - 100)); p._rev = (p._rev || 0) + 1;
            if (nErr0() <= e0) ops.push({ op: 'opsill', oi, kind: o.kind, x: r1(o.x), y: r1(o.y), sill: o.sill, h: o.h });
            else { Object.assign(o, st); p._rev = (p._rev || 0) + 1; }
          });
          g = N.levelGeom(p, L.idx);
        } else if (it.cat === 'kit-tall' && N.ITEMS['kit-base-low'] && W.every((w) => w.sill >= 92)) {
          // aukšta spintelė su technika prieš langą, langas nepasislenka – vietoje jos apatinės spintelės (po langu)
          it.cat = 'kit-base-low'; ops.push(Object.assign({ op: 'cat', to: 'kit-base-low' }, orig.get(it)));
        } else if (OPTIONAL.test(it.cat) || /^(dresser|shelf|bookcase|wardrobe|hall-wardrobe|kit-tall)/.test(it.cat)) {
          p.items.splice(p.items.indexOf(it), 1); ops.push(Object.assign({ op: 'del' }, orig.get(it)));
        }
      });
    });
    // 1) virtuvė ir aukšti baldai prieš langus
    p.levels.forEach((L) => {
      const g = N.levelGeom(p, L.idx);
      p.items.filter((it) => it.level === L.idx).slice().forEach((it) => {
        const c = DEF(it.cat);
        if (c.outdoor || c.stairs) return;
        const W = windowsBehind(p, it, g);
        if (!W.length) return;
        if (c.model === 'kitchen' && N.ITEMS['kit-base-low'] && N.ITEMS['kit-upper']) {
          // apatinės lieka (langų palangės aukščiau stalviršio), viršutinės – tik sienos dalyse be langų
          if (W.some((w) => w.sill < 90)) return;
          const dm = N.itemDims(it), { u, f } = axes(it);
          ops.push(Object.assign({ op: 'cat', to: 'kit-base-low' }, orig.get(it)));
          it.cat = 'kit-base-low';
          let free = [[-dm.w / 2, dm.w / 2]];
          W.forEach((w) => { const a = w.a - 5, b = w.b + 5; free = free.flatMap(([s, e]) => [[s, Math.min(e, a)], [Math.max(s, b), e]]).filter(([s, e]) => e - s >= 40); });
          free.forEach(([s, e]) => {
            const m = (s + e) / 2, back = [it.x - f[0] * dm.d / 2, it.y - f[1] * dm.d / 2], ud = N.ITEMS['kit-upper'].d;
            const ni = { id: N.uid('i'), level: it.level, cat: 'kit-upper', x: r1(back[0] + u[0] * m + f[0] * ud / 2), y: r1(back[1] + u[1] * m + f[1] * ud / 2), rot: it.rot || 0, w: Math.round(e - s), color: it.color };
            ops.push({ op: 'add', item: ni, need: [orig.get(it)] });
            p.items.push(ni);
          });
          return;
        }
        if (TALL.test(it.cat) || CAB.test(it.cat) || dm(it).h >= 150) {
          const r = roomOf(p, it);
          const { u } = axes(it), x0 = it.x, y0 = it.y;
          const n0 = issuesOf(p, L.idx).length;
          for (let s = 10; s <= 400; s += 10) {
            let done = false;
            for (const sg of [1, -1]) {
              it.x = r1(x0 + u[0] * s * sg); it.y = r1(y0 + u[1] * s * sg);
              const P = G.itemPts(it, N.itemDims(it).w, N.itemDims(it).d);
              if (r && P.every((q) => G.inPoly(q, r.pts)) && !windowsBehind(p, it, g).length && issuesOf(p, L.idx).length <= n0) { done = true; break; }
            }
            if (done) break;
            it.x = x0; it.y = y0;
          }
          if (it.x !== x0 || it.y !== y0) ops.push(Object.assign({ op: 'move', tx: it.x, ty: it.y }, orig.get(it)));
        }
      });
    });
    // 2) baldų patikros pastabos
    const tryMoves = (it, li, accept) => {
      const c = DEF(it.cat), { u, f } = axes(it), x0 = it.x, y0 = it.y, r = roomOf(p, it);
      const cand = [];
      for (let s = 10; s <= 150; s += 10) cand.push([u, s], [u, -s]);
      if (!c.wall) for (let s = 10; s <= 60; s += 10) cand.push([f, s], [f, -s]);
      for (const [d, s] of cand) {
        it.x = r1(x0 + d[0] * s); it.y = r1(y0 + d[1] * s);
        if (r && !G.inPoly([it.x, it.y], r.pts)) continue;
        if (accept()) return true;
      }
      it.x = x0; it.y = y0;
      return false;
    };
    p.levels.forEach((L) => {
      for (let guard = 0; guard < 25; guard++) {
        const iss = issuesOf(p, L.idx);
        if (!iss.length) break;
        const n0 = iss.length;
        let progressed = false;
        // a) konkretus baldas
        for (const x of iss.filter((q) => q.id)) {
          const it = p.items.find((q) => q.id === x.id);
          if (!it || DEF(it.cat).stairs || !orig.has(it)) continue;
          const x0 = it.x, y0 = it.y;
          if (tryMoves(it, L.idx, () => { const n = issuesOf(p, L.idx); return n.length < n0 && !n.some((q) => q.id === it.id); })) {
            ops.push(Object.assign({ op: 'move', tx: it.x, ty: it.y }, orig.get(it) || key(it)));
            progressed = true; break;
          }
          it.x = x0; it.y = y0;
          if (OPTIONAL.test(it.cat) && orig.has(it)) {
            const i = p.items.indexOf(it); p.items.splice(i, 1);
            if (issuesOf(p, L.idx).length < n0) { ops.push(Object.assign({ op: 'del' }, orig.get(it))); progressed = true; break; }
            p.items.splice(i, 0, it);
          }
        }
        if (progressed) continue;
        // b) patalpos praėjimas – ieškoma, kuris baldas trukdo
        for (const x of iss.filter((q) => !q.id && q.room)) {
          const r = p.rooms.find((q) => q.id === x.room);
          if (!r) continue;
          const cands = p.items.filter((it) => it.level === L.idx && G.inPoly([it.x, it.y], r.pts) && !DEF(it.cat).ceiling && zOf(it) < 60 && (N.itemDims(it).h > 3 || DEF(it.cat).stairs) && orig.has(it))
            .sort((a, b) => (OPTIONAL.test(a.cat) ? 0 : 1) - (OPTIONAL.test(b.cat) ? 0 : 1));
          for (const it of cands) {
            const x0 = it.x, y0 = it.y;
            const sc0 = DEF(it.cat).stairs && N.stairClash ? N.stairClash(p, it).bad : 0;
            const okStair = () => !DEF(it.cat).stairs || !N.stairClash || !(N.stairClash(p, it).bad > sc0);
            if (tryMoves(it, L.idx, () => okStair() && issuesOf(p, L.idx).length < n0)) { ops.push(Object.assign({ op: 'move', tx: it.x, ty: it.y }, orig.get(it))); progressed = true; break; }
            it.x = x0; it.y = y0;
          }
          if (progressed) break;
          for (const it of cands.filter((q) => OPTIONAL.test(q.cat))) {
            const i = p.items.indexOf(it); p.items.splice(i, 1);
            if (issuesOf(p, L.idx).length < n0) { ops.push(Object.assign({ op: 'del' }, orig.get(it))); progressed = true; break; }
            p.items.splice(i, 0, it);
          }
          if (progressed) break;
          // patalpa apstatoma iš naujo (autofurnish.js), jei liko tie patys pagrindiniai baldai (lovos, stalai, spintos)
          if (N.furnishRoom && N.canFurnish && N.canFurnish(r)) {
            const before = p.items.slice(), inRoom = before.filter((it) => it.level === L.idx && G.inPoly([it.x, it.y], r.pts) && !DEF(it.cat).stairs && !DEF(it.cat).ceiling);
            const main = (list) => list.filter((it) => /^(bed|dining|sofa|kit-)/.test(it.cat)).map((it) => it.cat).sort().join(','); // lovos, stalas, sofa, virtuvė – tie patys
            try { N.furnishRoom(p, r, { mode: 'replace' }); } catch (e) { p.items = before; }
            const now = p.items.filter((it) => it.level === L.idx && G.inPoly([it.x, it.y], r.pts) && !DEF(it.cat).stairs && !DEF(it.cat).ceiling);
            if (issuesOf(p, L.idx).length < n0 && main(now) === main(inRoom) && inRoom.every((it) => orig.has(it))) {
              inRoom.forEach((it) => { if (!p.items.includes(it)) ops.push(Object.assign({ op: 'del' }, orig.get(it))); });
              const need = inRoom.filter((it) => !p.items.includes(it)).map((it) => orig.get(it));
              now.forEach((it) => { if (!before.includes(it)) ops.push({ op: 'add', item: clone(it), need }); });
              progressed = true; break;
            }
            p.items = before;
          }
        }
        if (!progressed) break;
      }
    });
    // 2b) durys: jei patalpos praėjimas vis dar per siauras – durų varstymo pusė, vyriai arba nedidelis poslinkis palei sieną
    const nErr = () => N.Norms.check(p).filter((x) => x.severity === 'klaida').length;
    p.levels.forEach((L) => {
      for (let guard = 0; guard < 10; guard++) {
        const iss = issuesOf(p, L.idx);
        const roomIss = iss.filter((q) => q.room || q.kind === 'door');
        if (!roomIss.length) break;
        const n0 = iss.length, e0 = nErr();
        let progressed = false;
        for (const x of roomIss) {
          const it0 = x.id && p.items.find((q) => q.id === x.id);
          const r = p.rooms.find((q) => q.id === x.room) || (it0 && roomOf(p, it0));
          if (!r) continue;
          const g = N.levelGeom(p, L.idx);
          const doors = g.openings.filter((q) => q.wall && q.o.kind === 'door' && r.pts.some((a2, i2) => G.proj(a2, r.pts[(i2 + 1) % r.pts.length], N.openingFrame(q).c).d < 30));
          for (const d of doors) {
            const o = d.o, oi = p.openings.indexOf(o), st = { x: o.x, y: o.y, flip: !!o.flip, hinge: o.hinge || 'l' };
            const w = d.wall, Lw = G.dist(w.a, w.b), wu = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], t0 = (o.x - w.a[0]) * wu[0] + (o.y - w.a[1]) * wu[1];
            const others = g.openings.filter((q) => q.o !== o && q.wall === w).map((q) => { const tq = (q.o.x - w.a[0]) * wu[0] + (q.o.y - w.a[1]) * wu[1]; return [tq - q.o.w / 2, tq + q.o.w / 2]; });
            const cand = [{ flip: !st.flip }, { hinge: st.hinge === 'l' ? 'r' : 'l' }, { flip: !st.flip, hinge: st.hinge === 'l' ? 'r' : 'l' }];
            for (let s2 = 10; s2 <= 100; s2 += 10) cand.push({ dt: s2 }, { dt: -s2 });
            for (const c of cand) {
              const t = t0 + (c.dt || 0);
              if (c.dt && (t - o.w / 2 < 15 || t + o.w / 2 > Lw - 15 || others.some(([a3, b3]) => t - o.w / 2 < b3 + 10 && t + o.w / 2 > a3 - 10))) continue;
              o.x = r1(w.a[0] + wu[0] * t); o.y = r1(w.a[1] + wu[1] * t);
              if (c.flip != null) o.flip = c.flip; if (c.hinge) o.hinge = c.hinge;
              p._rev = (p._rev || 0) + 1;
              if (issuesOf(p, L.idx).length < n0 && nErr() <= e0) { ops.push({ op: 'door', oi, kind: o.kind, x: r1(st.x), y: r1(st.y), tx: o.x, ty: o.y, flip: !!o.flip, hinge: o.hinge || 'l' }); progressed = true; break; }
              Object.assign(o, { x: st.x, y: st.y, flip: st.flip, hinge: st.hinge }); p._rev = (p._rev || 0) + 1;
            }
            if (progressed) break;
          }
          if (progressed) break;
        }
        if (!progressed) break;
      }
    });
    // 2d) jei niekas nepadėjo – pašalinamas vienas ar du nebūtini baldai (lovos, sofos, stalai, virtuvė ir santechnika lieka)
    const ESSENTIAL = /^(bed|sofa|dining|kit-|km-|bath|shower|toilet|wc|sink|vanity|washer|stairs|boiler|recup|heatpump|car)/;
    p.levels.forEach((L) => {
      for (let guard = 0; guard < 6; guard++) {
        const iss = issuesOf(p, L.idx);
        if (!iss.length) break;
        const n0 = iss.length;
        let progressed = false;
        for (const x of iss) {
          const it0 = x.id && p.items.find((q) => q.id === x.id);
          const r = p.rooms.find((q) => q.id === x.room) || (it0 && roomOf(p, it0));
          if (!r) continue;
          const cands = p.items.filter((it) => it.level === L.idx && orig.has(it) && G.inPoly([it.x, it.y], r.pts) && !ESSENTIAL.test(it.cat) && !DEF(it.cat).ceiling && !DEF(it.cat).stairs);
          const tryDel = (list) => { const keep = p.items; p.items = p.items.filter((q) => !list.includes(q)); if (issuesOf(p, L.idx).length < n0) { list.forEach((q) => ops.push(Object.assign({ op: 'del' }, orig.get(q)))); return true; } p.items = keep; return false; };
          for (const it of cands) if (tryDel([it])) { progressed = true; break; }
          if (!progressed) outer: for (let a2 = 0; a2 < cands.length; a2++) for (let b2 = a2 + 1; b2 < cands.length; b2++) if (tryDel([cands[a2], cands[b2]])) { progressed = true; break outer; }
          if (progressed) break;
        }
        if (!progressed) break;
      }
    });
    // 2c) paskutinė priemonė: didelis patalpos baldas perstatomas kitur toje pačioje patalpoje (tinklelis 20 cm, 4 kryptys)
    p.levels.forEach((L) => {
      for (let guard = 0; guard < 6; guard++) {
        const iss = issuesOf(p, L.idx);
        if (!iss.length) break;
        const n0 = iss.length;
        let progressed = false;
        for (const x of iss) {
          const it0 = x.id && p.items.find((q) => q.id === x.id);
          const r = p.rooms.find((q) => q.id === x.room) || (it0 && roomOf(p, it0));
          if (!r) continue;
          const bb = G.bbox(r.pts);
          const cands = p.items.filter((it) => it.level === L.idx && orig.has(it) && G.inPoly([it.x, it.y], r.pts) && !DEF(it.cat).stairs && !DEF(it.cat).ceiling && zOf(it) < 60 && N.itemDims(it).h > 30)
            .sort((a2, b2) => N.itemDims(b2).w * N.itemDims(b2).d - N.itemDims(a2).w * N.itemDims(a2).d);
          for (const it of cands) {
            const st = { x: it.x, y: it.y, rot: it.rot || 0 }, dmi = N.itemDims(it);
            let best = null;
            for (const rot of [st.rot, (st.rot + 90) % 360, (st.rot + 180) % 360, (st.rot + 270) % 360]) {
              for (let X = bb.x0 + 20; X <= bb.x1 - 20 && !best; X += 20) for (let Y = bb.y0 + 20; Y <= bb.y1 - 20; Y += 20) {
                it.x = X; it.y = Y; it.rot = rot;
                const P = G.itemPts(it, dmi.w, dmi.d);
                if (!P.every((q) => G.inPoly(q, r.pts))) continue;
                const n = issuesOf(p, L.idx);
                if (n.length < n0) { best = { x: X, y: Y, rot }; break; }
              }
              if (best) break;
            }
            if (best) { Object.assign(it, best); ops.push(Object.assign({ op: 'move', tx: it.x, ty: it.y, trot: it.rot }, orig.get(it))); progressed = true; break; }
            Object.assign(it, st);
          }
          if (progressed) break;
        }
        if (!progressed) break;
      }
    });
    // perkelti ir vėliau pašalinti / dar kartą perkelti baldai: paliekama paskutinė operacija
    const last = new Map();
    ops.forEach((o, k) => { if (o.op === 'move' || o.op === 'del') last.set(o.i, k); });
    const ops2 = ops.filter((o, k) => !(o.op === 'move' || o.op === 'del') || last.get(o.i) === k);
    // 3) namas per arti sklypo ribos
    const bd = N.Norms.check(p).find((x) => x.code === 'boundary' && x.severity === 'klaida');
    if (bd) {
      const v = N.Norms.siteFit && N.Norms.siteFit.plan(p, bd.fx && bd.fx.need);
      if (v) ops2.push({ op: 'site', dx: v[0], dy: v[1] }); else ops2.push({ op: 'consent' });
    }
    return ops2;
  }
  // dm() trumpinys aukščiui
  function dm(it) { return N.itemDims(it); }

  /* ---------- Pataisų pritaikymas (šablono build) ---------- */
  function apply(raw, ops) {
    const items = raw.items || [];
    const snap = items.map((it) => ({ cat: it.cat, x: r1(it.x), y: r1(it.y) })); // pradinė būsena: kelios operacijos tam pačiam daiktui
    const same = (o) => { const it = snap[o.i]; return it && it.cat === o.cat && Math.abs(it.x - o.x) < 1.5 && Math.abs(it.y - o.y) < 1.5; };
    let skipped = 0;
    const del = [];
    ops.forEach((o) => {
      if (o.op === 'cat') { if (same(o)) items[o.i].cat = o.to; else skipped++; }
      else if (o.op === 'move') { if (same(o)) { items[o.i].x = o.tx; items[o.i].y = o.ty; if (o.trot != null) items[o.i].rot = o.trot; } else skipped++; }
      else if (o.op === 'del') { if (same(o)) del.push(o.i); else skipped++; }
      else if (o.op === 'add') { if (!o.need || o.need.every(same)) items.push(Object.assign({}, o.item, { id: N.uid('i') })); else skipped++; } // pridedama tik kartu su pakeičiamais baldais
      else if (o.op === 'door') { const op = (raw.openings || [])[o.oi]; if (op && op.kind === o.kind && Math.abs(r1(op.x) - o.x) < 1.5 && Math.abs(r1(op.y) - o.y) < 1.5) { op.x = o.tx; op.y = o.ty; op.flip = o.flip; op.hinge = o.hinge; } else skipped++; }
      else if (o.op === 'opsill') { const op = (raw.openings || [])[o.oi]; if (op && op.kind === o.kind && Math.abs(r1(op.x) - o.x) < 1.5 && Math.abs(r1(op.y) - o.y) < 1.5) { op.sill = o.sill; op.h = o.h; } else skipped++; }
      else if (o.op === 'opmove') { const op = (raw.openings || [])[o.oi]; if (op && op.kind === o.kind && Math.abs(r1(op.x) - o.x) < 1.5 && Math.abs(r1(op.y) - o.y) < 1.5) { op.x = o.tx; op.y = o.ty; } else skipped++; }
      else if (o.op === 'site' && raw.site) { const s = raw.site; if (s.poly) s.poly = s.poly.map((v) => [v[0] + o.dx, v[1] + o.dy]); else { s.x = (s.x || 0) + o.dx; s.y = (s.y || 0) + o.dy; } if (Array.isArray(s.points)) s.points.forEach((q) => { q.x += o.dx; q.y += o.dy; }); }
      else if (o.op === 'consent' && raw.site) raw.site.consent = true;
    });
    del.sort((a, b) => b - a).forEach((i) => items.splice(i, 1));
    return skipped;
  }
  const DATA = () => N.TPLFIX_DATA || {};
  N.TEMPLATES.forEach((t) => {
    if (t.build0) return;
    t.build0 = t.build;
    t.build = function () { const raw = t.build0.apply(this, arguments); const ops = DATA()[t.id]; if (ops && ops.length) t.fixSkipped = apply(raw, ops); return raw; };
  });
  N.TplFix = { compute, apply, windowsBehind, OPTIONAL };
})();
