/* KOKYBĖ 19: garažo grindys žemės lygyje, vartai iki žemės (koordinatorius 14:20; visi šablonai su garažu).
   3D „juodąja dėže“: garažo centre spindulys žemyn – grindų paviršius; 80 cm prieš garažo vartus (lauke) – žemės paviršius;
   vartų (opening type garage) tinklelių apačia. Riba: |grindys − žemė| ≤ 5 cm ir |vartų apačia − žemė| ≤ 5 cm.
   Greitai: 12 šablonų su garažu; KOKYBE_VISI=1 – visi. */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-garazas');
(async () => {
  const t0 = Date.now();
  const A = await L.open();
  const ids = await A.pg.evaluate(() => N.TEMPLATES.concat(N.TplPlus.all()).filter((t) => { try { const p = t._p || (t._p = N.normalize(t.build())); return p.rooms.some((r) => r.type === 'garage' && r.level === 0); } catch (e) { return false; } }).map((t) => t.id));
  const list = L.VISI ? ids : ids.filter((_, i) => i % Math.max(1, Math.ceil(ids.length / 12)) === 0);
  const bad = { floor: [], door: [], none: [], vis: [] }; let n = 0;
  for (const id of list) {
    await L.openTpl(A.pg, id);
    const r = await A.pg.evaluate(() => {
      const v = N.App.v3, T = THREE, p = N.App.p, G = N.G, rc = new T.Raycaster(), dn = new T.Vector3(0, -1, 0);
      const g = p.rooms.find((x) => x.type === 'garage' && x.level === 0); if (!g) return { none: 'nėra garažo' };
      const vis = (o) => { for (let q = o; q; q = q.parent) if (q.visible === false) return false; return true; };
      const objs = v.root.children.filter((o) => o.visible && !/landscape|furniture/.test(o.userData.stage || ''));
      const hitY = (x, y, skip) => { rc.set(new T.Vector3(x / 100, 30, y / 100), dn); rc.far = 60; const h = rc.intersectObjects(objs, true).find((q) => vis(q.object) && !(skip && skip(q.object)) && !(q.object.material && q.object.material.transparent && q.object.material.opacity < 0.5)); return h ? h.point.y : null; };
      const isRoof = (o) => { for (let q = o; q; q = q.parent) if (q.userData && /roof|slab|ceil|shell|openings/.test((q.userData.stage || '') + (q.userData.part || ''))) return true; return false; };
      const c = G.centroid(g.pts), fy = hitY(c[0], c[1], isRoof);
      const near = (o) => { let d = 1e9; for (let i = 0; i < g.pts.length; i++) d = Math.min(d, G.proj(g.pts[i], g.pts[(i + 1) % g.pts.length], [o.x, o.y]).d); return d; };
      const gd = p.openings.filter((o) => o.level === 0 && o.kind === 'door' && (/garage|vart|section|gate/i.test(o.type || '') || (o.w || 0) >= 220) && near(o) < 60).sort((a, b) => (b.w || 0) - (a.w || 0))[0];
      if (!gd) return { fy, none: 'nėra garažo vartų' };
      const at = N.levelGeom(p, 0).openings.find((a) => a.o === gd), w = at.wall, Lw = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw];
      const m = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along]; let nrm = [-u[1], u[0]]; if (G.inPoly([m[0] + nrm[0] * 40, m[1] + nrm[1] * 40], g.pts)) nrm = [-nrm[0], -nrm[1]];
      const out = [m[0] + nrm[0] * (w.t / 2 + 80), m[1] + nrm[1] * (w.t / 2 + 80)], gy = hitY(out[0], out[1], isRoof); /* P 23:45: 80 cm nuo sienos spindulys žemyn pataikydavo į stogo karnizą – praleidžiama */
      const box = new T.Box3(); let any = false; v.root.traverse((o) => { const pk = o.userData && o.userData.pick; if (pk && pk.kind === 'opening' && pk.id === gd.id) { box.union(new T.Box3().setFromObject(o)); any = true; } });
      /* K5 (kritikas 1): matomumas, ne dėžė – spindulys iš lauko 5 cm virš žemės (3 vietos vartų plotyje) pirma turi pataikyti į vartus, ne į cokolį */
      const visM = (o) => { if (o.userData && o.userData.glMerged) { for (let q = o.parent; q; q = q.parent) if (q.visible === false) return false; return true; } return vis(o); }; /* GL-8 sujungti originalai paslėpti, piešiami per sulietą tinklą (be raycast) – skaičiuojami kaip matomi */
      const objs2 = []; v.root.traverse((o) => { if (o.isMesh && visM(o) && !/landscape|furniture|ground/.test(o.userData.stage || '') && !(o.userData && o.userData.part === 'gl-merged')) objs2.push(o); });
      const gateOf = (o) => { for (let q = o; q; q = q.parent) { const pk = q.userData && q.userData.pick; if (pk && pk.kind === 'opening' && pk.id === gd.id) return true; } return false; };
      const seen = []; for (const f of [-0.35, 0, 0.35]) { const s0 = [out[0] + u[0] * f * gd.w, out[1] + u[1] * f * gd.w]; rc.set(new T.Vector3(s0[0] / 100, (gy == null ? 0 : gy) + 0.05, s0[1] / 100), new T.Vector3(-nrm[0], 0, -nrm[1])); rc.far = 3; const h = rc.intersectObjects(objs2, false).find((q) => !(q.object.material && q.object.material.transparent && q.object.material.opacity < 0.3)); seen.push(h ? (gateOf(h.object) ? 'vartai' : ((h.object.userData.stage || '') + '/' + (h.object.userData.part || '?'))) : 'nieko'); }
      return { fy, gy, dy: any ? box.min.y : null, seen };
    });
    n++;
    if (r.none) { bad.none.push(`${id}: ${r.none}`); continue; }
    const df = r.fy != null && r.gy != null ? Math.round((r.fy - r.gy) * 100) : null, dd = r.dy != null && r.gy != null ? Math.round((r.dy - r.gy) * 100) : null;
    if (df == null || Math.abs(df) > 5) bad.floor.push(`${id}: ${df} cm`);
    if (dd == null || Math.abs(dd) > 5) bad.door.push(`${id}: ${dd} cm`);
    if (!r.seen || r.seen.some((x) => x !== 'vartai')) bad.vis.push(`${id}: 5 cm virš žemės matosi ${r.seen ? r.seen.join(', ') : '?'}`);
  }
  console.log(`šablonų su garažu ${ids.length}, tikrinta ${n}`);
  R.chk(!bad.floor.length, `garažo grindys žemės lygyje (±5 cm): blogai ${bad.floor.length} / ${n}`, 'P', bad.floor.slice(0, 8).join(', '));
  R.chk(!bad.door.length, `garažo vartai iki žemės (±5 cm): blogai ${bad.door.length} / ${n}`, 'P', bad.door.slice(0, 8).join(', '));
  R.chk(!bad.vis.length, `(K5) garažo vartai matomi iki žemės (spindulys iš lauko 5 cm virš žemės pirma pataiko į vartus): blogai ${bad.vis.length} / ${n}`, 'P', bad.vis.slice(0, 6).join(' | '));
  R.chk(!bad.none.length, `garažas turi vartus: be vartų ${bad.none.length} / ${n}`, 'P', bad.none.slice(0, 5).join(', '));
  console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-GARAZAS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
