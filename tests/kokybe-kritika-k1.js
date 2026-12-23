#!/usr/bin/env node
/* KOKYBĖ ← KRITIKAS 1 (docs/kritika/kritika-2125.md „Testai → KOKYBĖ“):
   (V) virtuvė ↔ langas (K9): viršutinė spintelė, aukšta spinta ar gartraukis neuždengia lango – plane spintelė prie lango sienos
       (≤ sienos pusstoris + 15 cm), persidengimas sienos kryptimi > 10 cm ir aukščių intervalai persidengia. Visi šablonai, be 3D (greita).
   (S) niekas nekyšo virš stogo (K11): kiekvieno fasado / sienų / angų tinklo viršaus taške spindulys iš viršaus pirma turi pataikyti į stogą
       (ne į tą tinklą) – išskyrus kaminus, alsuoklius, antenas, PV, stoglangius. 3D, imtis 12 šablonų (KOKYBE_VISI=1 – visi).
   node tests/kokybe-kritika-k1.js */
const L = require('./kokybe/lib');
const R = L.checker('kokybe-kritika-k1');

(async () => {
  const t0 = Date.now();
  const A = await L.open();
  const pg = A.pg;
  // ---------- V: virtuvė ↔ langas (duomenys, visi šablonai) ----------
  const V = await pg.evaluate(() => {
    const G = N.G, out = { n: 0, bad: [], tpl: 0 };
    const all = N.TEMPLATES.concat(N.TplPlus && N.TplPlus.all ? N.TplPlus.all() : []);
    for (const t of all) {
      let p; try { p = t._p || (t._p = N.normalize(t.build())); } catch (e) { continue; }
      const ups = p.items.filter((i) => /^(kit-upper|kit-tall|hood|kit-hood)/.test(i.cat) || /gartrauk/i.test((N.ITEMS[i.cat] || {}).name || ''));
      if (!ups.length) continue;
      out.tpl++;
      const lv = [...new Set(ups.map((i) => i.level || 0))];
      for (const li of lv) {
        let g; try { g = N.levelGeom(p, li); } catch (e) { continue; }
        for (const at of g.openings.filter((a) => a.o.kind === 'window')) {
          const w = at.wall, Lw = G.dist(w.a, w.b); if (!Lw) continue;
          const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], o = at.o, s0 = at.along - o.w / 2, s1 = at.along + o.w / 2, z0 = o.sill || 0, z1 = z0 + (o.h || 0);
          for (const it of ups.filter((i) => (i.level || 0) === li)) {
            const d = N.itemDims(it), def = N.ITEMS[it.cat] || {}, iz0 = it.z != null ? it.z : def.z != null ? def.z : 0, iz1 = iz0 + d.h;
            if (iz1 <= z0 + 5 || iz0 >= z1 - 5) continue;
            const P = G.itemPts ? G.itemPts(it, d.w, d.d) : null; if (!P || !P.every((q) => isFinite(q[0]) && isFinite(q[1]))) continue;
            const pr = P.map((q) => G.proj(w.a, w.b, q)), near = Math.min(...pr.map((x) => x.d));
            if (near > (w.t || 20) / 2 + 15) continue;
            const along = pr.map((x) => (x.t != null ? x.t * Lw : (x.s != null ? x.s : ((q) => (q[0] - w.a[0]) * u[0] + (q[1] - w.a[1]) * u[1])(P[pr.indexOf(x)])))), a0 = Math.min(...along), a1 = Math.max(...along);
            const ov = Math.min(a1, s1) - Math.max(a0, s0);
            out.n++;
            if (ov > 10) out.bad.push(`${t.id}: ${it.cat} (${Math.round(iz0)}–${Math.round(iz1)} cm) prieš langą ${o.w}×${o.h} (palangė ${o.sill || 0}) – persidengia ${Math.round(ov)} cm`);
          }
        }
      }
    }
    return out;
  });
  console.log(`(V) šablonų su viršutinėmis spintelėmis ${V.tpl}, porų spintelė–langas prie tos pačios sienos ${V.n}, blogų ${V.bad.length}`);
  R.chk(!V.bad.length, `(V) virtuvės viršutinės spintelės / gartraukis neuždengia lango: uždengia ${V.bad.length} (šablonų su spintelėmis ${V.tpl})`, 'INTERJERAS', V.bad.slice(0, 6).join(' | '));
  // ---------- S: niekas nekyšo virš stogo (3D) ----------
  const ids = await pg.evaluate(() => N.TEMPLATES.concat(N.TplPlus && N.TplPlus.all ? N.TplPlus.all() : []).filter((t) => { try { const p = t._p || (t._p = N.normalize(t.build())); return p.roof && !/flat|none|terrace|green/.test(p.roof.type); } catch (e) { return false; } }).map((t) => t.id));
  const list = L.VISI ? ids : ids.filter((_, i) => i % Math.max(1, Math.ceil(ids.length / 12)) === 0);
  const S = { n: 0, bad: [] };
  for (const id of list) {
    try { await L.openTpl(pg, id); } catch (e) { continue; }
    await pg.waitForFunction(() => N.App.v3 && !N.App.v3._busy, null, { timeout: 30000 }).catch(() => {});
    const r = await pg.evaluate(() => {
      const v = N.App.v3, T = THREE, rc = new T.Raycaster(), out = [];
      const vis = (o) => { for (let q = o; q; q = q.parent) if (q.visible === false) return false; return true; };
      const st = (o) => { for (let q = o; q; q = q.parent) { const u = q.userData || {}; if (u.stage) return u.stage + '/' + (u.part || ''); } return ''; };
      const allow = /chimney|kamin|vent|alsuok|antena|antenna|solar|pv|roofwin|stoglang|dormer|skylight|snow|sniego|gl-/i;
      const objs = []; v.root.traverse((o) => { if (o.isMesh && vis(o)) objs.push(o); });
      const isRoof = (o) => /^roof/.test(st(o));
      const cand = objs.filter((o) => /^(facade|shell|openings)/.test(st(o)) && !allow.test(st(o) + ' ' + (o.name || '')));
      let n = 0;
      for (const o of cand) {
        const b = new T.Box3().setFromObject(o); if (b.isEmpty()) continue;
        const sz = b.getSize(new T.Vector3());
        if (sz.x > 4 && sz.z > 4) continue; // dideli (sujungti) tinklai – viršus ne vienas taškas
        const x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2;
        rc.set(new T.Vector3(x, b.max.y + 20, z), new T.Vector3(0, -1, 0)); rc.far = 40;
        const hs = rc.intersectObjects(objs, false).filter((h) => !/ground|landscape/.test(st(h.object)));
        if (!hs.length) continue;
        n++;
        const first = hs[0];
        if (first.object === o && !hs.some((h) => isRoof(h.object) && h.point.y > first.point.y - 0.03)) {
          const roofBelow = hs.find((h) => isRoof(h.object));
          if (roofBelow && first.point.y - roofBelow.point.y > 0.05) out.push(`${st(o)} ties (${Math.round(x * 100)}; ${Math.round(z * 100)}) kyšo ${Math.round((first.point.y - roofBelow.point.y) * 100)} cm virš stogo`);
        }
      }
      return { n, out };
    });
    S.n += r.n;
    r.out.slice(0, 3).forEach((x) => S.bad.push(`${id}: ${x}`));
    if (r.out.length > 3) S.bad.push(`${id}: +${r.out.length - 3}`);
  }
  console.log(`(S) šablonų ${list.length}, tikrinta tinklų viršų ${S.n}, kyšo ${S.bad.length}`);
  R.chk(!S.bad.length, `(S) niekas nekyšo virš stogo (fasado / sienų / angų tinklai, be kaminų, alsuoklių, PV): kyšo ${S.bad.length} (šablonų ${list.length})`, 'IŠORĖ', S.bad.slice(0, 6).join(' | '));
  console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-KRITIKA-K1: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
