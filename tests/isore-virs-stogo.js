/* IŠORĖ (KS, BAIGTA 24): niekas nekyšo virš stogo (pastogės durys prie šlaito, langas po šlaitu) ir atkurti paslėpti šablonai
   rodomi galerijoje be normų įspėjimų. Detektorius – tas pats kaip tests/kokybe-kritika-k1.js (S).
   node tests/isore-virs-stogo.js */
const L = require('./kokybe/lib');
const R = L.checker('isore-virs-stogo');
const RESTORED = ['inf-ma-0r-2m-01', 'inf-ma-0r-2m-02', 'inf-2a-0r-3m-03', 'inf-1a-1r-3m-01', 'inf-1a-1r-3m-02', 'inf-1a-1r-3m-03', 'inf-1a-1r-4m-01', 'inf-ma-0r-4m-16', 'inf-ma-0r-1m-02', 'inf-3a-0r-4m-01', 'inf-3a-0r-4m-02'];
const ROOF = ['inf-ma-0r-3m-02', 'mansarda-130', 'inf-ma-0r-3m-05', 'g-15-1-5-4']; // pirmas atidarytas šablonas rodo tik 1 aukštą – mansarda-130 ne pirma

(async () => {
  const A = await L.open();
  const pg = A.pg;
  const shown = await pg.evaluate((ids) => ids.filter((id) => N.TplPlus.all().some((t) => t.id === id)), RESTORED);
  R.chk(shown.length === RESTORED.length, `galerijoje rodoma ${shown.length} iš ${RESTORED.length} atkurtų šablonų`, 'IŠORĖ', RESTORED.filter((id) => !shown.includes(id)).join(', '));
  for (const id of ROOF.concat(shown)) {
    await L.openTpl(pg, id);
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
    const warn = RESTORED.includes(id) ? await pg.evaluate(() => N.Norms.check(N.App.p).filter((x) => x.severity !== 'patarimas').map((x) => x.code)) : [];
    R.chk(!r.out.length && !warn.length, `${id}: virš stogo ${r.out.length}, normų įspėjimų ${warn.length}`, 'IŠORĖ', r.out.concat(warn).slice(0, 3).join(' | '));
  }
  await A.close();
  R.summary();
})();
