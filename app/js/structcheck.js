/* GRK-14. Paprasta konstrukcijų patikra su žyma „Patikrinti konstruktoriui“ (agentas B2).
   Saugiausia statybininkui – perspėti, o ne skaičiuoti už konstruktorių: radiniai yra įspėjimai (normų sąraše, PDF, PP pakete ir ZIP).
   Tikrinama:
     1) sąramos atrama kiekvienoje angos pusėje laikančioje sienoje (ir mūro stulpas tarp dviejų angų);
     2) perdangos tarpatramis pagal tipą (PER-01 kanalinės plokštės, PER-02 medinės sijos) ir storį – lentelė data/rules/structure/;
     3) laikanti viršutinio aukšto siena be laikančios sienos po ja (ašių poslinkis > ribos);
     4) vamzdis ar ortakis kerta medinę siją ar sąramą (inžinerijos kolizijos, kai inžineriniai planai sugeneruoti).
   API: N.Struct.check(p) → radiniai normų formatu {severity: 'įspėjimas', code: 'str-…', title, text, fix, level, str: true, els};
        N.Struct.focus(app, f) – vieta plane ir 3D; N.Struct.rules() – lentelė (N.STRUCT_RULES, struct-data.js). */
(function () {
  const N = (window.N = window.N || {});
  const G = N.G;
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const f1 = (v) => N.fmtN(v, 1), f2 = (v) => N.fmtN(v, 2);
  const RU = () => N.STRUCT_RULES || { lintel: { minBearing: [{ spanMax: 99999, cm: 20 }] }, slab: { finishMm: 80, rows: [] }, wallOffset: { maxCm: 10, minSupported: 0.9 }, mep: {} };
  /** Šaltinio tekstas vartotojui: be kūrėjų žymų. */
  const vis = (s) => String(s || '').replace(/TODO-patikrinti:?\s*/g, 'prielaida – tikslinama: ');
  const TAG = 'Patikrinti konstruktoriui';
  const levelsOf = (p) => p.levels.map((l) => l.idx).filter((i) => p.rooms.some((r) => r.level === i && !N.isOutdoor(r) && r.pts.length >= 3)).sort((a, b) => a - b);
  const lvl = (p, i) => N.getLevel(p, i) || { height: 280, slab: 30 };
  const memo = new WeakMap();

  function needBearing(w) { const L = RU().lintel.minBearing; return (L.find((x) => w <= x.spanMax) || L[L.length - 1]).cm; }
  /** Perdangos lentelės eilutė pagal tipą ir konstrukcinį storį (mm): didžiausia, kurios storis ≤ turimo; plonesnei – mažiausia. */
  function slabRow(type, tMm) {
    const rows = (RU().slab.rows || []).filter((r) => r.type === type).sort((a, b) => a.tMm - b.tMm);
    if (!rows.length) return null;
    return rows.filter((r) => r.tMm <= tMm + 0.5).pop() || rows[0];
  }

  function check(p) {
    const m = memo.get(p);
    if (m && m.rev === (p._rev || 0)) return m.v;
    const v = run(p);
    memo.set(p, { rev: p._rev || 0, v });
    return v;
  }
  function run(p) {
    const out = [], levels = levelsOf(p);
    const add = (code, title, text, fix, level, ex) => out.push(Object.assign({ severity: 'įspėjimas', code, title: title + ' – ' + t(TAG).toLowerCase(), text, fix: t(TAG) + ': ' + fix, level, roomId: null, str: true }, ex || {}));
    const att = N.Attic && N.Attic.info ? N.Attic.info(p) : null;

    /* 1. Sąramų atramos laikančiose sienose */
    levels.forEach((li) => {
      const geo = N.levelGeom(p, li), byWall = new Map();
      geo.openings.forEach((x) => { if (!x.wall || x.wall.kind === 'fence' || !N.isBearingWall(x.wall)) return; if (!byWall.has(x.wall)) byWall.set(x.wall, []); byWall.get(x.wall).push(x); });
      byWall.forEach((ops, w) => {
        const L = G.dist(w.a, w.b);
        // sienos gale – sujungta laikanti siena (kampas, T sandūra): mūras tęsiasi dar pusę jos storio
        const endExt = (pt) => { const j = geo.walls.find((v) => v !== w && v.kind !== 'fence' && N.isBearingWall(v) && G.proj(v.a, v.b, pt).d < 1); return j ? (j.t || 20) / 2 : 0; };
        const e0 = endExt(w.a), e1 = endExt(w.b);
        ops.sort((a, b) => a.along - b.along);
        // Angos, tarp kurių mūro stulpas siauresnis nei dviem sąramoms atremti, dengiamos viena ištisine sąrama:
        // tikrinama bendros angos (nuo pirmos kairio iki paskutinės dešinio krašto) atrama abiejuose galuose.
        const groups = [];
        ops.forEach((x) => {
          const g = groups[groups.length - 1], y = g && g[g.length - 1];
          if (y && x.along - x.o.w / 2 - (y.along + y.o.w / 2) < needBearing(x.o.w) + needBearing(y.o.w) - 0.5) g.push(x); else groups.push([x]);
        });
        const at = (d) => { const u = d / (L || 1); return [w.a[0] + (w.b[0] - w.a[0]) * u, w.a[1] + (w.b[1] - w.a[1]) * u]; };
        groups.forEach((g, k) => {
          const x0 = g[0].along - g[0].o.w / 2, x1 = g[g.length - 1].along + g[g.length - 1].o.w / 2, span = x1 - x0, need = needBearing(span);
          const one = g.length === 1, nm = one ? (g[0].o.kind === 'window' ? t('Langas') : t('Durys')) + ' ' + g[0].o.w + ' cm' : t('{n} {a} su ištisine {s} cm sąrama (stulpai tarp jų per siauri atskiroms sąramoms)', { n: g.length, a: N.plural(g.length, 'anga', 'angos', 'angų'), s: Math.round(span) });
          const els = g.map((x) => ({ k: 'opening', id: x.o.id })).concat([{ k: 'seg', li, a: w.a, b: w.b, t: w.t, wallId: w.id }]);
          const side = (avail, end, pos) => {
            if (avail >= need - 0.5) return;
            add('str-lintel', t('Per maža sąramos atrama'), t('{n}: iki {e} tik {c} cm mūro, o {s} cm sąramai reikia ≥ {d} cm atramos kiekvienoje pusėje.', { n: nm, e: end ? t('sienos galo (kampo)') : t('gretimos angos'), c: Math.max(0, Math.round(avail)), s: Math.round(span), d: need }),
              end ? t('patraukite angą nuo kampo bent iki {d} cm arba numatykite plieninę ar g/b siją su atrama kampe.', { d: need }) : t('praplatinkite mūro stulpą arba sujunkite angas viena sąrama ar sija.'), li, { val: Math.round(avail) + ' cm', lim: '≥ ' + need + ' cm', at: at(pos), els });
          };
          // kairė: iki ankstesnės grupės (stulpą dalijasi dvi sąramos) arba iki sienos galo
          if (k > 0) { const pg = groups[k - 1], px1 = pg[pg.length - 1].along + pg[pg.length - 1].o.w / 2, pier = x0 - px1, pneed = needBearing(px1 - (pg[0].along - pg[0].o.w / 2)); side(pier - pneed, false, x0 - pier / 2); }
          else side(x0 + e0, true, Math.max(0, x0));
          if (k === groups.length - 1) side(L - x1 + e1, true, Math.min(L, x1));
        });
      });
    });

    /* 2. Perdangos tarpatramis (perdanga virš aukšto li−1 remiasi į jo laikančias sienas) */
    const type = (p.exterior && p.exterior.slabType) || 'PER-01';
    levels.forEach((li) => {
      const below = li - 1;
      if (!levels.includes(below)) return;
      const BW = N.bearingWalls(p, below);
      if (!BW.length) return;
      const tMm = lvl(p, below).slab * 10 - (RU().slab.finishMm || 80);
      const row = slabRow(type, tMm);
      if (!row) return;
      const up = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3);
      const low = N.levelPolys(p, below);
      const stairs = p.items.filter((it) => it.level === below && (N.ITEMS[it.cat] || {}).stairs).map((it) => { const d = N.itemDims(it); return G.itemPts(it, d.w + 20, d.d + 20); });
      if (!up.length || !low.length) return;
      const bb = G.bbox(up.flatMap((r) => r.pts));
      const ray = (pt, axis) => {
        let lo = null, hi = null;
        BW.forEach((w) => {
          const a = w.a, b = w.b, c0 = axis ? a[0] : a[1], c1 = axis ? b[0] : b[1], q0 = axis ? a[1] : a[0], q1 = axis ? b[1] : b[0];
          const pc = axis ? pt[0] : pt[1], pq = axis ? pt[1] : pt[0];
          if (Math.abs(c1 - c0) < 1) return; // lygiagreti spinduliui
          if (pc < Math.min(c0, c1) - 0.5 || pc > Math.max(c0, c1) + 0.5) return;
          const q = q0 + ((pc - c0) * (q1 - q0)) / (c1 - c0), d = q - pq, half = (w.t || 20) / 2;
          if (d < 0 && (!lo || -d < lo.d)) lo = { d: -d, half };
          if (d > 0 && (!hi || d < hi.d)) hi = { d, half };
        });
        if (!lo || !hi) return { span: Infinity };
        const A = axis ? [pt[0], pt[1] - lo.d] : [pt[0] - lo.d, pt[1]], B = axis ? [pt[0], pt[1] + hi.d] : [pt[0] + hi.d, pt[1]];
        return { span: lo.d + hi.d - lo.half - hi.half, A, B }; // laisvas tarpatramis tarp sienų paviršių
      };
      const cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
      let worst = null;
      for (let y = bb.y0 + 20; y < bb.y1; y += 40) for (let x = bb.x0 + 20; x < bb.x1; x += 40) {
        const pt = [x, y];
        if (!up.some((r) => G.inPoly(pt, r.pts)) || !low.some((q) => G.inPoly(pt, q)) || stairs.some((q) => G.inPoly(pt, q))) continue;
        const sx = ray(pt, 0), sy = ray(pt, 1), g = sx.span <= sy.span ? sx : sy, span = g.span;
        if (!isFinite(span)) continue;
        // lygiems tarpatramiams – arčiau vidurio esantis taškas (žymė plane – tarpatramio viduryje)
        const dc = Math.hypot(x - cx, y - cy);
        if (!worst || span > worst.span + 1 || (Math.abs(span - worst.span) <= 1 && dc < worst.dc)) worst = { span, pt: [(g.A[0] + g.B[0]) / 2, (g.A[1] + g.B[1]) / 2], A: g.A, B: g.B, dc };
      }
      if (worst && worst.span > row.maxSpanCm + 0.5) {
        const room = p.rooms.find((r) => r.level === below && !N.isOutdoor(r) && G.inPoly(worst.pt, r.pts));
        add('str-span', t('Didelis perdangos tarpatramis'), t('Perdanga virš {lv}{room}: laisvas tarpatramis tarp laikančių sienų ~{s} m, o {n} ({th} mm) – rekomenduojama iki {m} m ({src}).', { lv: N.levelName(below).toLowerCase(), room: room ? ' (' + (room.name || (N.ROOM_TYPES[room.type] || {}).name) + ')' : '', s: f1(worst.span / 100), n: t(row.name).toLowerCase(), th: Math.round(tMm), m: f1(row.maxSpanCm / 100), src: vis(row.src).split(':')[0] }),
          (() => { const nx = (RU().slab.rows || []).filter((r) => r.type === type && r.maxSpanCm >= worst.span).sort((a, b) => a.tMm - b.tMm)[0]; return nx ? t('numatykite laikančią sieną ar siją arba storesnę perdangą (pvz., {n} {th} mm – iki {m} m).', { n: t(nx.name).toLowerCase(), th: nx.tMm, m: f1(nx.maxSpanCm / 100) }) : t('numatykite laikančią sieną, siją ar kolonas – tokiam tarpatramiui tipinės perdangos neužtenka.'); })(), below, { val: f1(worst.span / 100) + ' m', lim: '≤ ' + f1(row.maxSpanCm / 100) + ' m', at: worst.pt, roomId: room ? room.id : null, els: [{ k: 'pt', li: below, x: worst.pt[0], y: worst.pt[1] }, { k: 'seg', li: below, a: worst.A, b: worst.B, t: 8 }].concat(room ? [{ k: 'room', id: room.id }] : []) });
      }
    });

    /* 3. Laikančios sienos virš ir po – ašių poslinkis */
    const WO = RU().wallOffset;
    levels.forEach((li) => {
      const below = li - 1;
      if (!levels.includes(below) || (att && att.li === li)) return; // pastogės sienelės – lengvos, stogas remiasi į apatines sienas
      const BWb = N.bearingWalls(p, below), lowP = N.levelPolys(p, below);
      const thin = N.levelGeom(p, below).walls.filter((v) => v.kind !== 'fence' && !N.isBearingWall(v)); // pertvaros (< 15 cm)
      N.bearingWalls(p, li).forEach((w) => {
        const L = G.dist(w.a, w.b);
        if (L < 60) return;
        const ang = Math.atan2(w.b[1] - w.a[1], w.b[0] - w.a[0]);
        const par = BWb.filter((v) => { const a2 = Math.atan2(v.b[1] - v.a[1], v.b[0] - v.a[0]); const d = Math.abs(Math.sin(ang - a2)); return d < 0.17; });
        const n = Math.max(2, Math.ceil(L / 20));
        let bad = 0, first = null, last = null, part = 0;
        for (let k = 0; k <= n; k++) {
          const u = k / n, pt = [w.a[0] + (w.b[0] - w.a[0]) * u, w.a[1] + (w.b[1] - w.a[1]) * u];
          // virš rūsio: už rūsio kontūro siena remiasi į pamatus, ne į perdangą
          if (li === 0 && !lowP.some((q) => G.inPoly(pt, q) || q.some((v, i2) => G.proj(v, q[(i2 + 1) % q.length], pt).d < 25))) continue;
          if (!par.some((v) => { const pr = G.proj(v.a, v.b, pt); return pr.d <= WO.maxCm + 0.5; })) {
            bad++; if (!first) first = pt; last = pt;
            if (thin.some((v) => G.proj(v.a, v.b, pt).d <= WO.maxCm + 0.5)) part++;
          }
        }
        const share = bad / (n + 1), badLen = share * L;
        if (share > 1 - WO.minSupported && badLen >= 50) {
          const mid = [(first[0] + last[0]) / 2, (first[1] + last[1]) / 2];
          const onPart = part / Math.max(1, bad) > 0.7;
          add('str-offset', t('Laikanti siena be atramos apačioje'), t('{lv}: {kind} siena (~{l} m) {how} – po ja ~{b} m nėra laikančios sienos (ašių poslinkis > {m} cm){pp}.', { lv: N.levelName(li), kind: w.ext ? t('išorinė') : t('laikanti vidinė'), l: f1(L / 100), how: share > 0.95 ? t('visa stovi ant perdangos') : t('dalimi stovi ant perdangos'), b: f1(badLen / 100), m: WO.maxCm, pp: onPart ? t('; apačioje toje vietoje – tik pertvara (plonesnė nei 15 cm)') : '' }),
            onPart ? t('apatinę pertvarą darykite laikančia siena (≥ 15 cm, su pamatu) arba numatykite siją.') : t('sulygiuokite su apatine laikančia siena arba numatykite siją ar sustiprintą perdangą po ja.'), li, { val: f1(badLen / 100) + ' m be atramos', lim: '≤ ' + WO.maxCm + ' cm poslinkis', at: mid, els: [{ k: 'seg', li, a: w.a, b: w.b, t: w.t, wallId: w.id }, { k: 'seg', li, a: first, b: last, t: (w.t || 20) + 10 }] });
        }
      });
    });

    /* 4. Vamzdis ar ortakis kerta siją ar sąramą (tik kai inžineriniai planai sugeneruoti) */
    if (p.eng && p.eng.v && N.Eng && N.Eng.clashes) {
      let CL = [];
      try { CL = N.Eng.clashes(p).list || []; } catch (e) { CL = []; }
      mepFind(p, CL, add);
    }
    return out;
  }
  /** Inžinerijos kolizijos → konstrukcijų radiniai: vamzdis per medinę siją; ortakis ar vamzdis per laikančią sieną sąramos zonoje virš angos. */
  function mepFind(p, CL, add) {
    {
      CL.filter((c) => c.k === 'joist').forEach((c) => add('str-mep', t('Vamzdis kerta medinę siją'), c.msg + '.', t('kiaurymės ir pakaitai sijose – tik pagal konstruktoriaus sprendinį.'), c.li, { at: [c.at[0], c.at[1]], els: [{ k: 'pt', li: c.li, x: c.at[0], y: c.at[1] }] }));
      CL.filter((c) => c.k === 'wall').forEach((c) => {
        const geo = N.levelGeom(p, c.li), z = c.at[2] - N.levelZ(p, c.li);
        const x = geo.openings.find((q) => {
          if (!q.wall || !N.isBearingWall(q.wall)) return false;
          const pr = G.proj(q.wall.a, q.wall.b, [c.at[0], c.at[1]]);
          if (pr.d > (q.wall.t || 20) / 2 + 10) return false;
          const top = (q.o.sill || 0) + q.o.h;
          return Math.abs(pr.t * pr.L - q.along) <= q.o.w / 2 + 10 && z >= top - 10 && z <= top + 45;
        });
        if (x) add('str-mep', t('Ortakis ar vamzdis kerta sąramą'), t('{m} – virš angos {w}×{h} cm, sąramos zonoje.', { m: c.msg.replace(/ – numatyti.*$/, ''), w: x.o.w, h: x.o.h }), t('perkelkite trasą virš ar šalia sąramos; sąramos nekirsti.'), c.li, { at: [c.at[0], c.at[1]], els: [{ k: 'opening', id: x.o.id }, { k: 'pt', li: c.li, x: c.at[0], y: c.at[1] }] });
      });
    }
  }
  /** Testams: kolizijų sąrašas → radiniai. */
  function mepFindings(p, CL) { const out = []; mepFind(p, CL, (code, title, text, fix, level, ex) => out.push(Object.assign({ severity: 'įspėjimas', code, title: title + ' – ' + t(TAG).toLowerCase(), text, fix: t(TAG) + ': ' + fix, level, str: true }, ex || {}))); return out; }

  /** Radinio vieta: aukštas, oranžinis paryškinimas plane (qbasis.js sluoksnis) ir 3D. */
  function focus(app, f) {
    if (f.level != null && f.level !== app.level && app.setLevel) app.setLevel(f.level);
    if (N.QBasis && N.QBasis.highlightEls) N.QBasis.highlightEls(app, f.els || [], 'str:' + f.code);
    else if (f.roomId) app.select({ kind: 'room', id: f.roomId });
    if (app.renderPanel) app.renderPanel();
  }
  N.Struct = { check, focus, mepFindings, rules: RU, slabRow, needBearing, vis, TAG };
})();
