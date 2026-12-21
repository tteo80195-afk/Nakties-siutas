// FABLE-B, kritikas 31 (BAIGTA A, KRITINĖ kainos klaida): daugiastogio namo su mansarda / pastoge 2 aukšto fasadas buvo įkainotas kaip
// 1 670 m² (110 240 €) – sienos taškui ne po pagrindiniu stogu (kambarys po atskiru stogu) N.Attic.wallProfile grąžindavo „iki ribos“ 99 999 cm.
// Tikrinama visiems šablonams su pastoge / mansarda (baziniai ir papildomi), kaip yra ir pridėjus atskirą plokščią stogą vienam viršutinio
// aukšto kambariui: kiekvienos sienos fasadas ≤ ilgis × (aukšto aukštis + 8 m), visas fasadas ≤ perimetras × pastato aukštis,
// mūro kiekis ≤ ta pati riba, o atskiras stogas kainos nepakeičia daugiau kaip 15 %.
// Paleidimas: node tests/fable-b-fasado-plotas.js   (FB_VISI=1 – atskiro stogo variantas visiems, ne kas 3-iam)
require('./fable-b/_narsykle')(async ({ pg, chk }) => {
  const r = await pg.evaluate((visi) => {
    const G = N.G, bad = [], rows = [];
    const meas = (p) => {
      p._rev = (p._rev || 0) + 1; if (N.Core.derive.invalidate) N.Core.derive.invalidate(p);
      const Z = N.Core.facade.zones(p), D = N.Core.derive(p), lv = (p.levels || []).filter((l) => l.idx >= 0);
      const Hb = lv.reduce((s, l) => s + l.height + (l.slab || 0), 0) / 100 + 8; // pastato aukštis su stogu (stogo pakilimas ≤ 8 m)
      const per = N.levelGeom(p, 0).walls.filter((w) => w.ext).reduce((s, w) => s + G.dist(w.a, w.b), 0) / 100;
      const perTop = Math.max(per, ...lv.map((l) => N.levelGeom(p, l.idx).walls.filter((w) => w.ext).reduce((s, w) => s + G.dist(w.a, w.b), 0) / 100));
      const fac = Z.walls.reduce((s, w) => s + w.gross, 0) + Z.gables.reduce((s, g) => s + g.gross, 0);
      const worst = Z.walls.reduce((m, w) => { const L = N.getLevel(p, w.li) || { height: 280 }, lim = Math.max(0.3, w.span) * (L.height / 100 + 8), k = w.gross / lim; return k > m.k ? { k, li: w.li, span: +w.span.toFixed(2), gross: +w.gross.toFixed(1) } : m; }, { k: 0 });
      const wallQty = D.takeoff.lines.filter((l) => l.stage && /^shell/.test(l.stage) && l.unit === 'm²' && /sien|mūr/i.test(l.name || '')).reduce((s, l) => s + l.qty, 0);
      return { fac, lim: perTop * Hb, worst, wallQty, cost: D.cost.total, facCost: D.takeoff.lines.filter((l) => l.stage === 'facade').reduce((s, l) => s + (l.total || 0), 0) };
    };
    const check = (id, tag, m) => {
      if (m.worst.k > 1) bad.push(`${id} ${tag}: ${m.worst.li} a. siena ${m.worst.span} m – fasadas ${m.worst.gross} m²`);
      if (m.fac > m.lim) bad.push(`${id} ${tag}: fasadas ${m.fac.toFixed(0)} m² > perimetras × aukštis ${m.lim.toFixed(0)} m²`);
      if (m.wallQty > m.lim * 1.5) bad.push(`${id} ${tag}: mūro ${m.wallQty.toFixed(0)} m² > ${(m.lim * 1.5).toFixed(0)} m²`);
    };
    const all = (N.TEMPLATES || []).map((t) => ({ id: t.id, mk: () => { N.App.newFromTemplate(t.id); return N.App.p; } })).concat((N.TplPlus ? N.TplPlus.all() : []).map((t) => ({ id: t.id, mk: () => N.normalize(t.build()) })));
    let n = 0, n2 = 0, k = 0;
    for (const t of all) {
      let p; try { p = t.mk(); } catch (e) { continue; }
      const top = N.topLevel(p);
      if (!(top >= 1 && N.Attic && N.Attic.kneeOf(p, top) > 0)) continue;
      n++;
      const a = meas(p); check(t.id, 'šablonas', a);
      if (!visi && k++ % 3 && n > 6) continue;
      // daugiastogis: vienas viršutinio aukšto kambarys (prie išorinės sienos) – po atskiru plokščiu stogu
      const rooms = p.rooms.filter((q) => q.level === top && !N.isOutdoor(q) && q.pts.length >= 3).sort((x, y) => G.absArea(x.pts) - G.absArea(y.pts));
      const pick = rooms[Math.floor(rooms.length / 2)];
      if (!pick || rooms.length < 2) continue;
      p.roofs = (p.roofs || []).concat([{ id: 'fb-rf', rooms: [pick.id], type: 'flat', pitch: 10, overhang: 30, finish: 'membrane', parapet: 45, fall: 'auto' }]);
      const b = meas(p); check(t.id, 'su atskiru stogu', b); n2++;
      if (Math.abs(b.cost / a.cost - 1) > 0.15) bad.push(`${t.id} su atskiru stogu: kaina ${Math.round(a.cost)} → ${Math.round(b.cost)} €`);
      if (rows.length < 4) rows.push(`${t.id}: fasadas ${a.fac.toFixed(0)} → ${b.fac.toFixed(0)} m², kaina ${Math.round(a.cost)} → ${Math.round(b.cost)} €`);
    }
    return { n, n2, bad, rows };
  }, !!process.env.FB_VISI);
  r.rows.forEach((x) => console.log('     ' + x));
  chk(r.n >= 12 && r.n2 >= 6, `tikrinta šablonų su pastoge / mansarda: ${r.n}, iš jų su pridėtu atskiru stogu: ${r.n2}`);
  chk(!r.bad.length, 'fasado plotas ≤ perimetras × aukštis; siena ≤ ilgis × (aukštas + 8 m); atskiras stogas kainos nepakeičia > 15 %', r.bad.length + ': ' + r.bad.slice(0, 6).join(' | '));
}, 'FABLE-B FASADO PLOTAS');
