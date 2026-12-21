/* GRK-14. Paprasta konstrukcijų patikra su žyma „Patikrinti konstruktoriui“ (agentas B2).
   Saugiausia statybininkui – perspėti, o ne skaičiuoti už konstruktorių: radiniai yra įspėjimai (normų sąraše, PDF, PP pakete ir ZIP).
   Tikrinama:
     1) sąramos atrama kiekvienoje angos pusėje laikančioje sienoje (ir mūro stulpas tarp dviejų angų);
     2) perdangos tarpatramis kiekvienam laukui pagal tipą (PER-01 kanalinės plokštės, PER-02 medinės sijos) ir storį – lentelė data/rules/structure/ (T34: tarpatramis.js, su pasiūlymais);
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
  /** Perdangos lentelės eilutė pagal tipą ir konstrukcinį storį (mm): didžiausia, kurios storis ≤ turimo; plonesnei už lentelės
   *  minimumą – null (T44: radinys „Netinkamas konstrukcinis storis“, core/structure.js). */
  function slabRow(type, tMm) {
    const CS = N.Core && N.Core.Structure;
    if (CS && CS.slabRow) return CS.slabRow(type, tMm);
    const rows = (RU().slab.rows || []).filter((r) => r.type === type).sort((a, b) => a.tMm - b.tMm);
    return rows.filter((r) => r.tMm <= tMm + 0.5).pop() || null;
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

    /* 2. Perdangos tarpatramis kiekvienam laukui (T34, tarpatramis.js): tarpaukštinės, viršutinio aukšto lubų ir plokščio stogo
       perdangos; atramos – laikančios sienos ir sijos; radinys su pasiūlymais (laikanti siena, sija, sija su kolona) */
    if (N.Core && N.Core.Structure) N.Core.Structure.findings(p).forEach((f) => out.push(f));
    if (N.Core && N.Core.Structure && N.Core.Structure.beamFindings) N.Core.Structure.beamFindings(p).forEach((f) => out.push(f)); // V2-E5: per silpnas sijos profilis

    /* 3. Laikančios sienos virš ir po – ašių poslinkis */
    const WO = RU().wallOffset;
    levels.forEach((li) => {
      const below = li - 1;
      if (!levels.includes(below) || (att && att.li === li)) return; // pastogės sienelės – lengvos, stogas remiasi į apatines sienas
      // V2-E5: atrama apačioje – laikanti siena arba sija (p.supports) po viršutine siena
      const BWb = N.bearingWalls(p, below).concat(N.Core && N.Core.Structure ? N.Core.Structure.beamsOf(p, below) : []), lowP = N.levelPolys(p, below);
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

    /* T46. Gegnių tarpatramis (roofgeo.js structure: matoma gegnė plane − geometrijos karnizas; barnhouse – 5 cm) viršija
       didžiausią programos gegnių lentelės (RAFTER_TABLE) tarpatramį → reikalinga tarpinė atrama */
    if (N.RoofGeo && N.RoofGeo.structure) {
      let ST = null;
      try { ST = N.RoofGeo.structure(p); } catch (e) { ST = null; }
      const TB = N.RoofGeo.RAFTER_TABLE || [], top = TB.filter((r) => isFinite(r[0])).pop() || [640, 75, 225], lim = top[0];
      ((ST && ST.roofs) || []).forEach((r) => {
        if (!r.sec || !r.sec.support) return;
        // K3: tarpiniai gulekšniai (p.roof.purlins – statramsčiai su gulekšniu ant laikančių sienų ar sijų) dalija gegnės tarpatramį
        const pur = Math.max(0, Math.round(+((p.roof || {}).purlins) || 0));
        if (pur && (r.spanMax / (pur + 1)) * Math.sqrt((r.step || 80) / 80) <= lim + 0.5) return;
        const lv = levels.length ? levels[levels.length - 1] : 0;
        add('str-rafter', t('Gegnių tarpatramis {s} m > {m} m', { s: f2(r.spanMax / 100), m: f1(lim / 100) }),
          t('{nm}: gegnės horizontalus tarpatramis ~{s} m (nuo sienos išorės iki kraigo, be {o} cm karnizo{st}) viršija didžiausią programos gegnių lentelės tarpatramį {m} m ({sec} mm, žingsnis 80 cm; prielaida – tikslinama pagal LST EN 1995-1-1 ir sniego apkrovą).', { nm: r.label || t('Stogas'), s: f2(r.spanMax / 100), o: Math.round(r.ov || 0), st: r.step !== 80 ? t('; žingsniui {k} cm – {l} m', { k: r.step, l: f2(r.sec.L80 / 100) }) : '', m: f1(lim / 100), sec: top[1] + '×' + top[2] }),
          t('numatykite tarpinę atramą (statramstį su gulekšniu, sąvaržą ar kraigo siją) arba didesnio skerspjūvio gegnes pagal konstruktoriaus skaičiavimą.'), lv, { val: f2(r.spanMax / 100) + ' m', lim: '≤ ' + f1(lim / 100) + ' m', els: [] });
      });
    }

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
    if (f.span && f.bay && N.Span) return N.Span.focus(app, f); // T34: laukas plane ir pjūvyje
    if (f.level != null && f.level !== app.level && app.setLevel) app.setLevel(f.level);
    if (N.QBasis && N.QBasis.highlightEls) N.QBasis.highlightEls(app, f.els || [], 'str:' + f.code);
    else if (f.roomId) app.select({ kind: 'room', id: f.roomId });
    if (app.renderPanel) app.renderPanel();
  }
  N.Struct = { check, focus, mepFindings, rules: RU, slabRow, needBearing, vis, TAG };
})();
