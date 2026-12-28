#!/usr/bin/env node
/* P e1228 7: (1) „Padalinti į du“ – dalys lieka ten, kur kambarys matomas (kritikas b5a1 2: atsirasdavo toli nuo namo);
   (2) „Greitas namas“ L forma – sparnas aiškiai kyšo (≥ 45 % pagrindinio tūrio gylio), be normų klaidų ir įspėjimų;
   (3) „Kopijuoti kontūrą“ puslapio nesustabdo (automatinių laiptų paieška; buvo ~15 s). */
const L = require('./kokybe/lib.js');
(async () => {
  const R = L.checker('p-dalijimas'), A = await L.open({ viewport: { width: 1000, height: 700 } }), pg = A.pg;
  const D = await pg.evaluate(() => {
    const G = N.G, all = N.TEMPLATES.concat(N.TplPlus.all()), out = []; let btn = null; const toast = N.App.toast;
    N.App.toast = (m, b, f) => { btn = { m, b, f }; };
    const near = (a, b) => { let m = 1e9; for (const [P, Q] of [[a, b], [b, a]]) P.forEach((v) => Q.forEach((u, i) => { m = Math.min(m, G.proj(u, Q[(i + 1) % Q.length], v).d); })); return m; };
    const over = (a, b) => { const A = G.bbox(a), B = G.bbox(b); return Math.max(0, Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0)) * Math.max(0, Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0)); }; // dalys – stačiakampės
    for (const id of ['jaukus-80', 'seimos-100', 'su-rusiu', 'dviaukstis-180']) for (const side of ['desine', 'kaire', 'apacia', 'ant']) for (const [w, d] of [[2000, 1100], [4000, 3000]]) {
      const p = N.normalize(all.find((x) => x.id === id).build()); p.site.x -= 6000; p.site.y -= 6000; p.site.w += 12000; p.site.d += 12000;
      N.App.p = p; N.Apsaugos.remember(p);
      const { x0, y0, x1, y1 } = G.bbox(p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)).flatMap((r) => r.pts)), old = new Set(p.rooms.map((r) => r.id));
      const at = { desine: [x1, y0], kaire: [x0 - w, y0], apacia: [x0, y1], ant: [x0 + 100, y0 + 100] }[side];
      p.rooms.push({ id: N.uid('r'), level: 0, type: 'bedroom', name: 'Didelis', pts: G.rectPts(at[0], at[1], w, d) }); btn = null; N.App.commit();
      const seen = p.rooms.filter((r) => !old.has(r.id)).map((r) => r.pts.slice()); let act = btn && btn.b;
      if (!/Padalinti|Pataisyti/.test(act || '')) { btn = null; const is = N.Apsaugos.check(p).find((i) => i.code === 'big'); if (!is || !N.Apsaugos.fix(p, is)) { out.push({ k: id + ' ' + side, err: 'nedalijama ' + act }); continue; } N.App.commit(); act = 'fix'; } else btn.f();
      const P = N.App.p, parts = P.rooms.filter((r) => !old.has(r.id)).map((r) => r.pts), h = P.rooms.filter((r) => old.has(r.id) && r.level === 0 && !N.isOutdoor(r)).map((r) => r.pts);
      const bb = G.bbox(seen[0]), tol = w === 4000 ? 200 : 2; // sumažintas kambarys gali grįžti į nubraižytą dydį (40 × 30 m, po ≤ 1,8 m į šoną)
      out.push({ k: `${id} ${side} ${w / 100}×${d / 100}`, act, n: parts.length, off: Math.round(Math.max(...parts.flat().map((v) => Math.max(bb.x0 - v[0], v[0] - bb.x1, bb.y0 - v[1], v[1] - bb.y1, 0)))), tol,
        ov: Math.round(parts.reduce((s, a, i) => s + parts.slice(i + 1).reduce((q, b) => q + over(a, b), 0), 0) / 1e4 * 10) / 10,
        house: P.rooms.filter((r) => !old.has(r.id)).filter((r) => N.Apsaugos.check(P).some((i) => i.id === r.id && i.code === 'overlap')).length,
        gap: Math.round(Math.min(...parts.map((a) => Math.min(...h.map((b) => near(a, b)))))), gap0: Math.round(Math.min(...h.map((b) => near(seen[0], b)))),
        apart: Math.round(Math.max(...parts.map((a) => Math.min(...parts.filter((b) => b !== a).map((b) => near(a, b)))))) });
    }
    N.App.toast = toast; return out;
  });
  const bad = D.filter((o) => o.err || o.n !== 2 || o.off > o.tol || o.ov > 0.1 || o.house || o.gap > o.gap0 + 1 || o.apart > 1);
  R.chk(D.length === 32 && !bad.length, `„Padalinti į du“: dalys – matomo kambario vietoje, viena prie kitos, ant nieko neužlipa (${D.length - bad.length}/${D.length})`, 'P', JSON.stringify(bad.slice(0, 4)));
  const W = await pg.evaluate(() => [['1', 100, 3], ['1', 130, 4], ['1.5', 140, 3], ['2', 130, 3], ['2', 170, 4]].map(([fl, area, bed]) => {
    const w = N.TplPlus.wizard({ form: 'L', fl, area, bed, bas: 0 }), rs = w.p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)), G = N.G, y = (r) => G.bbox(r.pts).y1, day = rs.reduce((a, b) => (y(b) > y(a) ? b : a));
    const B = G.bbox(rs.filter((r) => r !== day).flatMap((r) => r.pts)); return { k: fl + 'a ' + area + ' m² ' + bed, form: w.form, A: w.area, ext: Math.round((100 * (y(day) - B.y1)) / B.h), err: w.errors.length, warn: w.warn.length };
  }));
  R.chk(W.every((o) => o.form === 'L' && o.ext >= 45 && !o.err && !o.warn), '„Greitas namas“, L forma: sparnas kyšo ≥ 45 % namo gylio, be klaidų ir įspėjimų', 'P', JSON.stringify(W));
  const T = await pg.evaluate(() => { const p = N.normalize(N.TEMPLATES.find((x) => x.id === 'jaukus-80').build()); N.App.p = p; N.Apsaugos.remember(p); p.levels.push({ idx: 1, height: 270, slab: 30 }); N.sortLevels(p); N.App.setLevel(1); N.App.copyOutline(0, 1); p._rev = (p._rev || 0) + 1; const t = performance.now(), s = N.autoStair(p, 0); return { ms: Math.round(performance.now() - t), stairs: !!s, rooms: p.rooms.filter((r) => r.level === 1).length }; });
  R.chk(T.rooms > 0 && T.ms < 3000, `nukopijavus kontūrą laiptų vieta surandama per < 3 s (${T.ms} ms)`, 'P', JSON.stringify(T));
  const Z = await pg.evaluate(() => N.TEMPLATES.concat(N.TplPlus.all()).filter((t) => !t.d || t.d.tiny || /spiral/.test(JSON.stringify(t.d))).map((t) => { const p = N.normalize(t.build()); return p.items.filter((i) => (N.ITEMS[i.cat] || {}).stairs === 'spiral').map((i) => ({ k: t.id, rot: i.rot || 0, ok: N.spiralOk(p, i) })); }).flat());
  R.chk(Z.length > 0 && Z.every((z) => z.ok), 'šablonų sraigtinių laiptų apačia ir viršus – laisvose grindyse (BAIGTA 9)', 'P', JSON.stringify(Z));
  await A.close(); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
