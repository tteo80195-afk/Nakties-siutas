#!/usr/bin/env node
/* KOKYBĖ ← KRITIKAS 1 (8): SIENOS LYGUMAS (K7 – SSAO juostos ant sienų). Pirmo asmens kamera 2,2 m nuo tuščios dažytos sienos
   (≥ 2,5 m be angų), 1,5 m aukštyje, žiūri statmenai; tikras kadro kelias (_renderMain), „Vidutinė“ ir „Aukšta“.
   Kadro vidurio juostoje (60 % pločio, 30–70 % aukščio) – stulpelių vidutinis šviesumas; nuo jo slenkamo vidurkio (±12 px) nuokrypis
   ≤ 3 % (lygi siena tamsėja tik į kampus – tolygiai, be vertikalių juostų). Šablonai: dviaukstis-180, jaukus-80, klasika-mansarda. */
const L = require('./kokybe/lib');
const R = L.checker('kokybe-kritika-k2');
const TPL = ['dviaukstis-180', 'jaukus-80', 'klasika-mansarda'];

(async () => {
  const t0 = Date.now();
  const A = await L.open({ viewport: { width: 1280, height: 800 }, fixedTime: '2026-06-21T12:00:00+03:00' });
  const pg = A.pg, bad = [], res = [];
  for (const id of TPL) {
    await L.openTpl(pg, id);
    for (const q of ['med', 'high']) {
      const r = await pg.evaluate(async (q) => {
        const p = N.App.p, G = N.G, v = N.App.v3; if (v.setQuality) v.setQuality(q);
        const out = [];
        const rooms = p.rooms.filter((r) => r.level === 0 && /living|bedroom|kids|office/.test(r.type) && G.absArea(r.pts) > 9e4);
        for (const r of rooms.slice(0, 2)) {
          const g = N.levelGeom(p, 0), c = G.centroid(r.pts);
          // ilgiausia kambario kraštinė be angų
          let best = null;
          for (let i = 0; i < r.pts.length; i++) {
            const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length], Lw = G.dist(a, b); if (Lw < 250) continue;
            const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
            const ops = g.openings.filter((at) => { const w = at.wall, m = [w.a[0] + (w.b[0] - w.a[0]) * at.along / G.dist(w.a, w.b), w.a[1] + (w.b[1] - w.a[1]) * at.along / G.dist(w.a, w.b)]; return G.proj(a, b, m).d < 30 && G.proj(a, b, m).t > -0.05 && G.proj(a, b, m).t < 1.05; });
            if (ops.length) continue;
            if (!best || Lw > best.Lw) best = { a, b, Lw, mid };
          }
          if (!best) continue;
          const u = [(best.b[0] - best.a[0]) / best.Lw, (best.b[1] - best.a[1]) / best.Lw]; let n = [-u[1], u[0]];
          if (!G.inPoly([best.mid[0] + n[0] * 50, best.mid[1] + n[1] * 50], r.pts)) n = [-n[0], -n[1]];
          const cam = [best.mid[0] + n[0] * 220, best.mid[1] + n[1] * 220];
          if (!G.inPoly(cam, r.pts)) continue;
          N.App.setCamType('first', cam); await new Promise((z) => setTimeout(z, 500));
          for (const ang of [0, 0.6]) { /* statmenai ir 35° kampu (kritikas: juostos matomos žiūrint kampu) */
          const w = v.walk; w.x = cam[0]; w.y = cam[1]; w.yaw = Math.atan2(-n[1], -n[0]) + ang; w.pitch = 0; for (let k = 0; k < 20; k++) v._applyWalkCam();
          for (let k = 0; k < 3; k++) { v.dirty = true; await new Promise((z) => requestAnimationFrame(z)); }
          const rr = v.renderer, W = 640, H = 400, old = rr.getSize(new THREE.Vector2()), pr = rr.getPixelRatio(), asp = v.cam.aspect;
          rr.setPixelRatio(1); rr.setSize(W, H, false); v.cam.aspect = W / H; v.cam.updateProjectionMatrix(); v._applyWalkCam();
          /* baldai, angos, daiktai paslepiami – matuojama tik siena; juosta – sienos projekcija ekrane be 15 % kraštų (kampai) */
          const hid = []; v.root.traverse((o) => { const u = o.userData || {}; if (o.visible && (/furniture|openings|landscape/.test(u.stage || '') || (u.pick && /item|opening/.test(u.pick.kind)))) { o.visible = false; hid.push(o); } });
          const z0 = N.levelZ(p, 0) / 100 + 1.5, sp = (q) => { const P = new THREE.Vector3(q[0] / 100, z0, q[1] / 100).project(v.cam); return (P.x + 1) / 2 * W; };
          const fig = v._figPre ? v._figPre() : null; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; let xa, xb;
          try { v._renderMain ? v._renderMain() : rr.render(v.scene, v.cam); cv.getContext('2d').drawImage(rr.domElement, 0, 0); xa = sp(best.a); xb = sp(best.b); } finally { hid.forEach((o) => { o.visible = true; }); if (fig) v.scene.remove(fig); rr.setPixelRatio(pr); rr.setSize(old.x, old.y, false); v.cam.aspect = asp; v.cam.updateProjectionMatrix(); v.dirty = true; }
          const lo = Math.max(0, Math.min(xa, xb)), hi = Math.min(W, Math.max(xa, xb)), m15 = (hi - lo) * 0.15;
          const d = cv.getContext('2d').getImageData(0, 0, W, H).data, x0 = Math.round(Math.max(W * 0.05, lo + m15)), x1 = Math.round(Math.min(W * 0.95, hi - m15)), y0 = Math.round(H * 0.3), y1 = Math.round(H * 0.7);
          if (x1 - x0 < 60) continue;
          const col = []; for (let x = x0; x < x1; x++) { let s = 0; for (let y = y0; y < y1; y++) { const i = (y * W + x) * 4; s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; } col.push(s / (y1 - y0)); }
          const mean = col.reduce((a2, b2) => a2 + b2, 0) / col.length; let dev = 0;
          for (let i = 0; i < col.length; i++) { const a0 = Math.max(0, i - 12), a1 = Math.min(col.length, i + 13); let s = 0; for (let j = a0; j < a1; j++) s += col[j]; dev = Math.max(dev, Math.abs(col[i] - s / (a1 - a0))); }
          out.push({ ang: ang ? 35 : 0, room: r.name || r.type, mean: +mean.toFixed(1), dev: +(100 * dev / Math.max(1, mean)).toFixed(2), wall: Math.round(best.Lw), img: 100 * dev / Math.max(1, mean) > 3 ? cv.toDataURL('image/jpeg', 0.8) : null });
          }
        }
        return out;
      }, q);
      for (const x of r) { if (x.img) require('fs').writeFileSync(require('path').join(process.env.OUT || require('os').tmpdir(), `kokybe-k2-${id}-${q}-${x.ang}-${x.room.replace(/\W+/g, '_')}.jpg`), Buffer.from(x.img.split(',')[1], 'base64')); res.push(`${id} ${q} „${x.room}“ ${x.ang}° ${x.dev} %`); if (x.dev > 3) bad.push(`${id} („${x.room}“, ${q === 'high' ? 'Aukšta' : 'Vidutinė'}, ${x.ang}°): stulpelių šviesumo nuokrypis ${x.dev} % (vidurkis ${x.mean})`); }
    }
  }
  console.log(res.join(' | '));
  R.chk(res.length > 0 && !bad.length, `(L) siena lygi – be vertikalių juostų (stulpelių nuokrypis ≤ 3 %): juostuotos ${bad.length} iš ${res.length} sienų`, 'GRAFIKA-V', bad.slice(0, 6).join(' | ') || (res.length ? '' : 'nerasta tuščių sienų'));
  console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-KRITIKA-K2: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
