#!/usr/bin/env node
/* KRITIKA → KOKYBĖ: ar kiekvienas LANGAS ir LAUKO DURYS tikrai matomi 3D – iš lauko, iš vidaus ir ar nekyšo virš stogo.
   Aruodo matuoklis lygina tik p.openings (planą); čia tikrinamas vaizdas: 5 × 5 spindulių į angos plokštumą iš 90 cm lauke ir 60 cm viduje.
   Pirmas paliestas paviršius turi būti pati anga (pick opening id); „uždengta“ – siena, frontonas, stogas, kita. „virš stogo“ – iš lango taško aukštyn nieko nėra, o iš kambario vidurio – yra.
   node tests/kritika-langai-matomi.js [šablonai kableliais | projektas.json,… | skaičius=12] */
const L = require('./kokybe/lib.js'), fs = require('fs'), path = require('path');
const PROBE = () => {
  const v = N.App.v3, T = THREE, p = N.App.p, G = N.G, rc = new T.Raycaster(); v.root.updateMatrixWorld(true);
  const vis = (o) => { for (let q = o; q; q = q.parent) if (q.visible === false) return false; return true; };
  const up1 = (o, f) => { for (let q = o; q; q = q.parent) { const r = f(q.userData || {}); if (r) return r; } return null; };
  const oid = (o) => up1(o, (u) => u.pick && u.pick.kind === 'opening' && u.pick.id), objs = [], grp = {};
  v.root.traverse((o) => { if (o.userData && o.userData.pick && o.userData.pick.kind === 'opening') grp[o.userData.pick.id] = grp[o.userData.pick.id] || o; if (o.isMesh && vis(o) && !up1(o, (u) => /furniture|landscape|ground|prep|mep/.test(u.stage || '') || (u.pick && u.pick.kind === 'item'))) objs.push(o); });
  const cast = (o, d, far) => { rc.set(new T.Vector3(...o), new T.Vector3(...d)); rc.near = 0; rc.far = far; const h = rc.intersectObjects(objs, false).find((q) => { if (!q.face) return false; const m = Array.isArray(q.object.material) ? q.object.material[(q.face && q.face.materialIndex) || 0] : q.object.material; return !(m && ((m.transparent && m.opacity < 0.6) || (m.transmission || 0) > 0.3)); }); /* NAUJI NAMAI: skaidrus paviršius (stiklinis turėklas, stiklas) – ne kliūtis */ return h ? { d: h.distance, id: oid(h.object), u: h.object.userData } : null; };
  const inR = (q, l) => p.rooms.some((r) => r.level === l && !(N.isOutdoor && N.isOutdoor(r)) && G.inPoly(q, r.pts));
  const out = [];
  for (const o of p.openings) {
    const l = o.level || 0; let best = null;
    for (const r of p.rooms) if (r.level === l && !(N.isOutdoor && N.isOutdoor(r))) r.pts.forEach((a, i) => { const b = r.pts[(i + 1) % r.pts.length], W = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / W, (b[1] - a[1]) / W], s = (o.x - a[0]) * u[0] + (o.y - a[1]) * u[1], d = Math.abs((o.x - a[0]) * u[1] - (o.y - a[1]) * u[0]); if (s > -5 && s < W + 5 && (!best || d < best.d)) best = { d, u }; });
    if (!best || best.d > 60) continue;
    let n = [-best.u[1], best.u[0]]; const A = inR([o.x + n[0] * 60, o.y + n[1] * 60], l), B = inR([o.x - n[0] * 60, o.y - n[1] * 60], l);
    if (A === B) continue; if (A) n = [-n[0], -n[1]]; // n – į lauką
    if (/opening|arka/.test(o.type || '')) continue;
    const g = grp[o.id], bx = g && new T.Box3().setFromObject(g); if (!g || bx.isEmpty()) { out.push({ id: o.id, l, k: o.kind, x: o.x, y: o.y, w: o.w, h: o.h, nera: 1 }); continue; }
    const F0 = [[60, l], [160, l], [-60, l], [60, 0]].map(([k, q]) => (v._floorAt(o.x - n[0] * k, o.y - n[1] * k, q) || {}).y).filter((q) => q != null).concat(bx.max.y - (o.h + (o.sill || 0)) / 100);
    const zb = F0.map((q) => q + (o.sill || 0) / 100).sort((q, w) => Math.abs(bx.max.y - q - o.h / 100) - Math.abs(bx.max.y - w - o.h / 100))[0]; // garažo grindys žemiau – aukštis pagal pačios angos 3D gabaritą
    const c = { lauke: 0, viduj: 0, virs: 0 }, by = {}; let t = 0;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      const s = (i + 0.5) / 5 * o.w - o.w / 2, y = zb + (j + 0.5) / 5 * o.h / 100, q = [o.x + best.u[0] * s, o.y + best.u[1] * s]; t++;
      const F = cast([(q[0] + n[0] * 90) / 100, y, (q[1] + n[1] * 90) / 100], [-n[0], 0, -n[1]], 1.6), I = cast([(q[0] - n[0] * 60) / 100, y, (q[1] - n[1] * 60) / 100], [n[0], 0, n[1]], 1.3);
      const nm = (h) => h.u.zone === 'gable' ? 'frontonas' : [h.u.stage, h.u.part, String(h.u.zone || '').split(':')[0]].filter(Boolean).join('/');
      if (F && F.id !== o.id) { c.lauke++; by['L:' + nm(F)] = (by['L:' + nm(F)] || 0) + 1; } if (I && I.id !== o.id) { c.viduj++; by['V:' + nm(I)] = (by['V:' + nm(I)] || 0) + 1; }
      if (!cast([(q[0] - n[0] * 12) / 100, y, (q[1] - n[1] * 12) / 100], [0, 1, 0], 40)) c.virs++;
    }
    const pr = (q) => Math.round(100 * q / t); out.push({ id: o.id, l, k: o.kind, x: o.x, y: o.y, w: o.w, h: o.h, lauke: pr(c.lauke), viduj: pr(c.viduj), virs: pr(c.virs), by });
  }
  return out;
};
(async () => {
  const R = L.checker('kritika-langai-matomi'), A = await L.open({ viewport: { width: 900, height: 600 } }), pg = A.pg, a = process.argv[2] || '12';
  const ids = /^\d+$/.test(a) ? await pg.evaluate((n) => { const q = N.TplPlus.all().map((t) => t.id); return Array.from({ length: n }, (_, i) => q[Math.floor((i + 0.5) * q.length / n)]); }, +a) : a.split(',');
  await pg.evaluate(() => { const t = setInterval(() => { const v = N.App && N.App.v3; if (v && !v._krS) { v._krS = 1; v._renderMain = () => {}; } }, 20); void t; });
  let n = 0, b = 0;
  for (const id of ids) {
    if (/\.json$/.test(id)) { const pj = JSON.parse(fs.readFileSync(id, 'utf8')); await pg.evaluate((q) => { N.App.setProject(q.project || q); N.App.setLevel && N.App.setLevel(0); }, pj); await pg.waitForTimeout(2500); } else await L.openTpl(pg, id, 25000);
    await pg.evaluate(() => { if (N.App.setCamType) N.App.setCamType('top'); }); await pg.waitForTimeout(300);
    const o = await pg.evaluate(PROBE), bl = o.filter((q) => q.nera || q.lauke > 24 || q.viduj > 24 || q.virs > 24 || (q.by['L:found/plinth/plinth'] || 0) > 3); n += o.length; b += bl.length;
    R.chk(!bl.length, `${path.basename(id, '.json')}: visi langai ir lauko durys matomi (${o.length})`, 'P', bl.map((q) => `${q.l < 0 ? 'rūsys' : q.l + 1 + ' a.'} ${q.k === 'door' ? 'durys' : 'langas'} ${q.w}×${q.h} (${q.x}; ${q.y}) ` + (q.nera ? '3D NĖRA' : `uždengta lauke ${q.lauke} %, viduje ${q.viduj} %, virš stogo ${q.virs} % ${JSON.stringify(q.by)}`)).join('; '));
  }
  console.log(`Iš viso angų ${n}, blogų ${b}`); await A.close(); R.summary();
})().catch((e) => { console.log('lūžo ' + e.stack); process.exit(1); });
