/* Kritiko testas: sieniniai baldai (lentyna, spinta, TV, virtuvės spintelės, klozetas, praustuvas…) stovi prie sienos, o ne kambario viduryje.
   Lentyna gali skirti zonas tik pasirinkta vartotojo – automatinis apstatymas jos vidury kambario nestato.
   node tests/kritika-baldai-prie-sienos.js [projektas.json,… | kas kelintas šablonas = 4] */
const fs = require('fs'), path = require('path'), L = require('./kokybe/lib.js');
(async () => {
  const R = L.checker('KRITIKA-BALDAI-PRIE-SIENOS'), A = await L.open({}), a = process.argv[2] || '4', fl = /json/.test(a) ? a.split(',') : null;
  const r = await A.pg.evaluate(({ st, pj }) => {
    const o = { namu: 0, n: 0, bad: [], kat: {} }, H = [];
    if (pj) pj.forEach((q) => H.push([q[0], N.normalize(q[1])])); else N.TplPlus.all().filter((t, i) => i % st === 0).forEach((t) => { try { const p = N.TplPlus.slopeFor(N.normalize(t.build()), t); N.furnCheckFix(p, { any: true }); N.TplPlus.afterFurn(p, t.id); H.push([t.id, p]); } catch (e) { /* nestatomas */ } });
    H.forEach(([id, p]) => { o.namu++;
      const T = {}; p.rooms.forEach((q) => { (T[q.level] = T[q.level] || []).push(...q.pts.map((v, i) => [v, q.pts[(i + 1) % q.pts.length]])); });
      (p.items || []).forEach((i) => { const c = N.ITEMS[i.cat] || {}; if (!c.wall || c.stairs || /^(arch|sk|ik-|art|curtain|mirror|towel)/.test(i.cat)) return; const q = p.rooms.find((k) => k.level === (i.level || 0) && !N.isOutdoor(k) && N.G.inPoly([i.x, i.y], k.pts)); if (!q) return; o.n++;
        const an = (i.rot || 0) * Math.PI / 180, dm = N.itemDims ? N.itemDims(i) : null, W = (dm && dm.w || i.w || c.w) / 2, D = (dm && dm.d || i.d || c.d) / 2, cs = Math.cos(an), sn = Math.sin(an);
        const E = [[0, -D], [0, D], [-W, 0], [W, 0]].map(([u, v]) => [i.x + u * cs - v * sn, i.y + u * sn + v * cs]); // visų 4 kraštų viduriai – nuo pasukimo susitarimo nepriklauso
        const seg = (b) => Math.min(...T[q.level].map(([s, e]) => { const vx = e[0] - s[0], vy = e[1] - s[1], t = Math.max(0, Math.min(1, ((b[0] - s[0]) * vx + (b[1] - s[1]) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(b[0] - s[0] - t * vx, b[1] - s[1] - t * vy); }));
        const ds = Math.min(...E.map(seg));
        if (ds > 60) { o.bad.push(`${id} ${q.name}: ${i.cat} ${Math.round(ds)} cm`); o.kat[i.cat] = (o.kat[i.cat] || 0) + 1; } }); });
    return o; }, { st: +a || 4, pj: fl && fl.map((f) => [path.basename(f, '.json'), JSON.parse(fs.readFileSync(f, 'utf8'))]) });
  R.chk(r.n > 0, 'yra sieninių baldų', 'KOKYBĖ', String(r.n));
  R.chk(!r.bad.length, `${r.namu} namų, ${r.n} sieninių baldų prie sienos (nors vienas kraštas ≤ 60 cm nuo sienos ašies)`, 'INTERJERAS', `${r.bad.length} ${JSON.stringify(r.kat)}: ${r.bad.slice(0, 10).join('; ')}`);
  await A.close(); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
