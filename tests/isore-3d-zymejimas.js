/* IŠORĖ: iš lauko spustelėjus langą 3D vaizde pažymimas langas, o ne patalpa už jo (GL-L suliejimas paslepia originalus).
   node tests/isore-3d-zymejimas.js */
const L = require('./kokybe/lib');
const R = L.checker('isore-3d-zymejimas');
(async () => {
  const A = await L.open(), pg = A.pg;
  await L.openTpl(pg, 'g-15-1-5-4'); await pg.waitForTimeout(2000);
  for (const lv of ['low', 'high']) {
    const r = await pg.evaluate(async (lv) => {
      const v = N.App.v3, T = THREE, p = N.App.p, hr = N.Terrain.houseRect(p), out = { tried: 0, ok: 0, merged: 0, miss: [] };
      v.setGfx ? v.setGfx(lv) : (v.gfxLevel = lv);
      for (const th of [0, 90, 180, 270]) {
        v.mode = 'orbit'; v.cutaway = false; v.setStep && v.setStep('site');
        const ob = v.orbit; ob.target.set((hr.x0 + hr.x1) / 200, 1.5, (hr.y0 + hr.y1) / 200); ob.theta = th * Math.PI / 180; ob.phi = 1.45; ob.radius = 22; v._applyOrbit();
        v.dirty = true; await new Promise((q) => setTimeout(q, 3500));
        out.merged = Math.max(out.merged, (v._glMergeInfo || {}).sources || 0);
        const el = v.renderer.domElement, rc = el.getBoundingClientRect(); v.cam.updateMatrixWorld(true);
        for (const c of v.root.children) {
          if (c.userData.part !== 'opening' || !c.userData.pick) continue;
          const bb = new T.Box3().setFromObject(c); if (bb.isEmpty()) continue;
          const q = bb.getCenter(new T.Vector3()).project(v.cam); if (Math.abs(q.x) > 0.9 || Math.abs(q.y) > 0.9 || q.z > 1) continue;
          const off = v._ndc(rc.left + rc.width / 2, rc.top + rc.height / 2, rc);
          const cx = rc.left + (q.x - off.x + 1) / 2 * rc.width, cy = rc.top + (1 - (q.y - off.y)) / 2 * rc.height;
          // tik tos angos, kurios iš tiesų matomos tame taške (pirmas neperregimas paviršius, skaičiuojant ir sulietus originalus)
          const ray = new T.Raycaster(); ray.setFromCamera(v._ndc(cx, cy, rc), v.cam);
          const h = ray.intersectObjects(v.root.children.filter((o) => o.visible), true).find((h) => { let o = h.object; while (o && o !== v.root) { if (!o.visible && !o.userData.glMerged) return false; o = o.parent; } return !(h.object.material && h.object.material.transparent && h.object.material.opacity < 0.35) && h.object.userData.part !== 'gl-merged'; });
          let top = h && h.object; while (top && top.parent !== v.root) top = top.parent;
          if (top !== c) continue;
          out.tried++;
          const pk = v._pickAt({ clientX: cx, clientY: cy });
          if (pk && pk.id === c.userData.pick.id) out.ok++; else out.miss.push(pk && pk.kind);
        }
      }
      return out;
    }, lv);
    R.chk(r.merged > 0 && r.tried > 0 && r.ok === r.tried, `${lv}: spustelėjus langą pažymėta ${r.ok}/${r.tried} (suliejamų tinklų ${r.merged}; kitaip: ${r.miss.join(',')})`, 'IŠORĖ');
  }
  await A.close();
  R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
