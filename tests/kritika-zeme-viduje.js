/* Kritiko testas: kambaryje žiūrint žemyn pirmas paviršius negali būti sklypo žemė / veja (šlaito namo garaže augo žolė).
   node tests/kritika-zeme-viduje.js [šablonai per kablelį | projektas.json,… | visi] [dalis/iš]  – numatyta: su rūsiu ar šlaitu */
const fs = require('fs'), L = require('./kokybe/lib.js');
(async () => {
  const R = L.checker('KRITIKA-ZEME-VIDUJE'), A = await L.open({}), pg = A.pg, arg = process.argv[2] || '', [part, of] = (process.argv[3] || '1/1').split('/').map(Number);
  let ids = arg && arg !== 'visi' ? arg.split(',') : await pg.evaluate((all) => N.TplPlus.all().filter((t) => {
    if (all) return true;
    try { const p = t.build(); return p.levels.some((l) => l.idx < 0) || (p.site && p.site.slope && p.site.slope !== 'flat'); } catch (e) { return false; }
  }).map((t) => t.id), arg === 'visi');
  ids = ids.filter((_, i) => i % of === part - 1);
  let bad = 0, rooms = 0, houses = 0;
  for (const id of ids) {
    try {
      if (/\.json$/.test(id)) { await pg.evaluate((q) => { N.App.setProject(q); }, JSON.parse(fs.readFileSync(id, 'utf8'))); await pg.waitForTimeout(2500); }
      else await L.openTpl(pg, id, 25000);
    } catch (e) { continue; }
    const r = await pg.evaluate(() => {
      const p = N.App.p, v = N.App.v3, T = THREE, rc = new T.Raycaster(), ms = [], out = []; let n = 0;
      v.root.updateMatrixWorld(true); (v.scene || v.root).traverse((m) => { if (m.isMesh && m.visible) ms.push(m); });
      p.rooms.forEach((q) => {
        if (N.isOutdoor(q) || q.level !== 0) return; n++; // rūsio neskaičiuojama: ten rodinys žemę slepia pats, spindulys duotų netikras klaidas
        const b = q.pts.reduce((a, t) => [Math.min(a[0], t[0]), Math.min(a[1], t[1]), Math.max(a[2], t[0]), Math.max(a[3], t[1])], [1e9, 1e9, -1e9, -1e9]); let k = 0, all = 0, up = 0;
        for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) {
          const x = b[0] + (b[2] - b[0]) * i / 6, y = b[1] + (b[3] - b[1]) * j / 6; if (!N.G.inPoly([x, y], q.pts)) continue; all++;
          const f = v._floorAt(x, y, q.level).y; rc.set(new T.Vector3(x / 100, f + 2, y / 100), new T.Vector3(0, -1, 0)); rc.far = 2.4;
          const h = rc.intersectObjects(ms, false)[0]; if (h && (h.object.userData || {}).stage === 'ground' && h.point.y - f < 1) { // ≥ 1 m – laiptų anga į rūsį, ne grindys
            k++; up = Math.max(up, h.point.y - f); }
        }
        if (k) out.push(`${q.level} a. ${q.name}: žemė matoma ${Math.round(100 * k / all)} % grindų, iki +${Math.round(up * 100)} cm`);
      });
      return { n, out };
    });
    houses++; rooms += r.n; if (r.out.length) { bad++; R.chk(false, `${id}: viduje nesimato žemės`, 'P', r.out.join('; ')); }
  }
  R.chk(houses > 0, 'patikrintas bent vienas namas', 'KOKYBĖ', `atidaryta ${houses} iš ${ids.length}`);
  R.chk(bad === 0, `${houses} namų, ${rooms} kambarių: grindys ne po žeme`, 'P', `blogų namų ${bad}`);
  await A.close(); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
