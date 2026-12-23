#!/usr/bin/env node
/* GRAFIKA-L / KRITIKAS K10: priartėjus (≤ 12 m) neturi dingti lauko daiktai prie fasado (šilumos siurblys, kepsninė).
   Kiekvienam daiktui 29 / 12 / 6 m atstumu (30 m riba – d-furn: daiktai mišriose partijose toliau nei 30 m nepiešiami, → I): kadras A (įprastas) ir B (be to daikto: suliejimas išjungtas, daikto tinklai paslėpti) →
   skirtingų pikselių skaičius = daikto matomi pikseliai; neturi kristi iki 0 (≥ 150 px 800 × 450 kadre). Šablonai: dviaukstis-180, barn-90, atriumas-170.
   Naudojimas: [KOKYBE=med|low] node tests/grafika-laukas-k10.js */
const L = require('./kokybe/lib.js');
const Q = process.env.KOKYBE || 'med';
const res = []; const ok = (c, m, d) => { res.push(!!c); console.log((c ? 'OK   ' : 'FAIL ') + m + (d ? ' – ' + d : '')); };
(async () => {
  const A = await L.open({ viewport: { width: 800, height: 450 } });
  for (const tpl of ['dviaukstis-180', 'barn-90', 'atriumas-170']) {
    await L.openTpl(A.pg, tpl);
    await A.pg.evaluate((q) => N.App.v3.setQuality(q), Q);
    await A.pg.waitForTimeout(800);
    const r = await A.pg.evaluate(async () => {
      const v = N.App.v3, p = N.App.p, raf = () => new Promise((res) => requestAnimationFrame(res)), out = [];
      const items = p.items.filter((i) => /grill|heatpump-out/.test(i.cat));
      const grab = () => { v.sky.position.copy(v.cam.position); v._renderMain(); const c = v.renderer.domElement, cv = document.createElement('canvas'); cv.width = c.width; cv.height = c.height; const g = cv.getContext('2d'); g.drawImage(c, 0, 0); return g.getImageData(0, 0, cv.width, cv.height).data; };
      for (const it of items) for (const d of [29, 12, 6]) {
        N.App.setCamType('top'); const g = (N.Terrain.ground(p, it.x, it.y) || 0) / 100;
        const hb = v._bbox(), hx = (hb.x0 + hb.x1) / 2, hy = (hb.y0 + hb.y1) / 2; // kamera iš lauko pusės (nuo namo centro per daiktą) – kad neužstotų namas
        const tgt = new THREE.Vector3(it.x / 100, Math.max(0.4, g + 0.5), it.y / 100), id0 = String(it.id), rc = new THREE.Raycaster();
        // matoma kryptis: spindulys nuo kameros iki daikto pirmiausia pataiko į patį daiktą (atriume ir pan. – kitos kryptys); nėra – praleidžiama
        let th = null; for (let k = 0; k < 12 && th == null; k++) { const t2 = Math.atan2(it.x - hx, it.y - hy) + 0.35 + k * 0.5236, cp = new THREE.Vector3(Math.sin(1.25) * Math.sin(t2), Math.cos(1.25), Math.sin(1.25) * Math.cos(t2)).multiplyScalar(d).add(tgt);
          rc.set(cp, tgt.clone().sub(cp).normalize()); rc.far = d + 1; const h = rc.intersectObjects(v.root.children, true).find((x) => !x.object.userData.glL && x.object.userData.part !== 'gl-merged');
          if (h && ((h.object.userData.instIds || []).map(String).includes(id0) || (h.object.userData.pick && String(h.object.userData.pick.id) === id0))) th = t2; }
        if (th == null) { out.push({ cat: it.cat, d, px: -1 }); continue; }
        v.orbit.target.copy(tgt); v.orbit.theta = th; v.orbit.phi = 1.25; v.orbit.radius = d; v._applyOrbit();
        for (let i = 0; i < 8; i++) { v.dirty = true; await raf(); }
        await new Promise((res) => setTimeout(res, 1300)); for (let i = 0; i < 3; i++) { v.dirty = true; await raf(); }
        v.dirty = true; await raf(); const a = grab();
        // B: be daikto
        const id = String(it.id), hid = []; N.GL_MERGE_OFF = true; v._glMergeAt = 1; v.dirty = true; await raf(); await raf();
        v.root.traverse((o) => { const u = o.userData || {}; if (o.isMesh && ((u.instIds || []).map(String).includes(id) || (u.pick && String(u.pick.id) === id)) && o.visible) { o.visible = false; hid.push(o); } });
        const keepV = (o) => { o.userData.__k10 = true; };
        hid.forEach(keepV);
        const rh = v._renderMain; v._renderMain = function () { hid.forEach((o) => { o.visible = false; }); return rh.apply(this, arguments); };
        v.dirty = true; await raf(); v.dirty = true; await raf(); const b = grab();
        v._renderMain = rh; hid.forEach((o) => { o.visible = true; delete o.userData.__k10; }); N.GL_MERGE_OFF = false; v._glMergeAt = performance.now() + 100;
        let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 30) n++;
        out.push({ cat: it.cat, d, px: n });
      }
      return out;
    });
    r.forEach((x) => { if (x.px < 0) { console.log(`--   ${tpl}: ${x.cat} ${x.d} m – užstotas iš visų krypčių (praleista)`); return; } ok(x.px >= 150, `${tpl}: ${x.cat} ${x.d} m – matomi pikseliai`, String(x.px)); });
  }
  await A.close();
  const n = res.filter(Boolean).length; console.log(`K10: ${n === res.length ? 'OK' : 'FAIL'} ${n}/${res.length} (${Q})`); process.exit(n === res.length ? 0 : 1);
})().catch((e) => { console.log('K10: lūžo – ' + e.message); process.exit(1); });
