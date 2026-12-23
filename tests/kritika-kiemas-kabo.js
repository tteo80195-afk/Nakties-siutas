#!/usr/bin/env node
/* KRITIKA → KOKYBĖ: ar kiemo daiktas (sk-*) stovi ant žemės: žemiausias matomas daikto taškas ≤ 2 cm virš žemės (žemė – spindulys žemyn į ground tinklelį).
   node tests/kritika-kiemas-kabo.js   – visi N.ITEMS sk-* be -e / -p variantų, po vieną tuščiame kieme */
const L = require('./kokybe/lib.js');
(async () => {
  const R = L.checker('kritika-kiemas-kabo'), A = await L.open({ viewport: { width: 900, height: 600 } }), pg = A.pg; await L.openTpl(pg, 'g-1-0-3-1', 25000);
  await pg.evaluate(() => { const v = N.App.v3; v._renderMain = () => {}; });
  const all = await pg.evaluate(() => Object.keys(N.ITEMS).filter((k) => /^sk-/.test(k) && !/-[ep]$/.test(k))), out = [];
  await pg.evaluate(() => { const s = N.App.p.site; s.x -= 6000; s.w += 6000; });
  for (let i = 0; i < all.length; i += 12) {
    await pg.evaluate((L) => { const p = N.App.p; p.items = p.items.filter((q) => !/^kabo/.test(q.id)); L.forEach((c, j) => p.items.push({ id: 'kabo' + j, level: 0, cat: c, x: -1600 - (j % 4) * 1300, y: 200 + Math.floor(j / 4) * 900, rot: 0 })); N.App.commit(); }, all.slice(i, i + 12));
    await pg.waitForTimeout(2500);
    out.push(...await pg.evaluate((L) => { const v = N.App.v3, T = THREE; v.root.updateMatrixWorld(true); const B = {};
      v.root.traverse((m) => { if (!m.isMesh || m.visible === false) return; let q = m, id = null; while (q && !id) { const u = q.userData || {}; if (u.pick && /^kabo/.test(u.pick.id || '')) id = u.pick.id; q = q.parent; } if (!id) return; if (m.material && m.material.transparent && m.material.opacity < 0.15) return; const b = new T.Box3().setFromObject(m); if (b.isEmpty()) return; B[id] = Math.min(B[id] == null ? 99 : B[id], b.min.y); });
      return L.map((c, j) => { const it = N.App.p.items.find((q) => q.id === 'kabo' + j), g = N.Terrain.ground(N.App.p, it.x, it.y) / 100; return { c, min: B['kabo' + j], g }; }); }, all.slice(i, i + 12)));
  }
  const kabo = out.filter((q) => q.min != null && q.min - q.g > 0.02), nera = out.filter((q) => q.min == null);
  R.chk(!kabo.length, `kiemo daiktai stovi ant žemės (${out.length - nera.length})`, 'APLINKA', kabo.map((q) => `${q.c} +${Math.round((q.min - q.g) * 100)} cm`).join(', '));
  if (nera.length) console.log('  be 3D arba be pick: ' + nera.map((q) => q.c).join(', '));
  await A.close(); R.summary();
})().catch((e) => { console.log('lūžo ' + e.stack); process.exit(1); });
