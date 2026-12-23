#!/usr/bin/env node
/* KRITIKA → KOKYBĖ: ar kiekviena kambario siena turi SAVO kambario apdailą (dažai / plytelės), o ne gretimo kambario.
   Spindulys iš kambario į sieną kas 40 cm, 25 cm virš grindų; rasta medžiaga lyginama su r.tile / r.wall / ROOM_TYPES numatytąja (kaip b-build.js r_tile, wallMatId).
   node tests/kritika-apdaila-kambario.js [šablonai kableliais | projektas.json,… | skaičius=8 pastogės šablonų] */
const L = require('./kokybe/lib.js'), fs = require('fs'), path = require('path');
const PROBE = () => {
  const v = N.App.v3, T = THREE, p = N.App.p, D = N.Core.derive(p), G = N.G, rc = new T.Raycaster(); v.root.updateMatrixWorld(true);
  const vis = (o) => { for (let q = o; q; q = q.parent) if (q.visible === false) return false; return true; }, objs = [];
  v.root.traverse((o) => { if (o.isMesh && vis(o) && (o.userData || {}).part === 'finish' && o.userData.stage === 'interior') objs.push(o); });
  const wet = (r) => (N.ROOM_TYPES[r.type] || {}).wet && r.type !== 'sauna';
  const tileOf = (r) => (r.tile === null ? null : r.tile || (wet(r) ? { mat: 'tile-white-big', h: r.type === 'bath' ? 'full' : 120 } : null));
  const wallOf = (r) => r.wall || (N.ROOM_TYPES[r.type] || {}).wall || 'paint-white';
  const key = (m) => (m.map ? m.map.uuid : '-') + (m.color ? m.color.getHexString() : ''), KM = (id) => key(N._matOf(id, { overlay: true }));
  const names = new Map(); p.rooms.forEach((r) => { const t = tileOf(r), w = wallOf(r); if (t) names.set(KM(t.mat), t.mat); names.set(KM(w), w); if (r.accent) names.set(KM(r.accent), r.accent); });
  const out = [];
  for (const d of Object.values(D.rooms)) {
    const r = p.rooms.find((q) => q.id === d.id); if (!r || (N.isOutdoor && N.isOutdoor(r)) || r.type === 'void') continue;
    const P = d.netPts, c = G.centroid ? G.centroid(P) : P[0], f = v._floorAt(c[0], c[1], r.level), y = (f ? f.y : 0) + 0.25, t = tileOf(r), ok = new Set([KM(t ? t.mat : wallOf(r))]); if (r.accent) ok.add(KM(r.accent)); if (r.sideMat) continue;
    let n = 0, bad = 0; const by = {};
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length], W = Math.hypot(b[0] - a[0], b[1] - a[1]); if (W < 60) return; const u = [(b[0] - a[0]) / W, (b[1] - a[1]) / W]; let nr = [-u[1], u[0]];
      if (!G.inPoly([(a[0] + b[0]) / 2 + nr[0] * 4, (a[1] + b[1]) / 2 + nr[1] * 4], P)) nr = [-nr[0], -nr[1]];
      for (let s = 20; s < W - 10; s += 40) {
        rc.set(new T.Vector3((a[0] + u[0] * s + nr[0] * 30) / 100, y, (a[1] + u[1] * s + nr[1] * 30) / 100), new T.Vector3(-nr[0], 0, -nr[1])); rc.far = 0.45;
        const h = rc.intersectObjects(objs, false).find((q) => q.face); if (!h) continue; n++;
        const k = key(h.object.material); if (!ok.has(k)) { bad++; const m = names.get(k) || '?'; by[m] = (by[m] || 0) + 1; }
      }
    });
    if (bad > 1) out.push({ r: r.name, t: r.type, l: r.level, pr: Math.round(100 * bad / n), want: t ? t.mat : wallOf(r), by });
  }
  return { out, n: Object.keys(D.rooms).length };
};
(async () => {
  const R = L.checker('kritika-apdaila-kambario'), A = await L.open({ viewport: { width: 900, height: 600 } }), pg = A.pg, a = process.argv[2] || '8';
  const ids = /^\d+$/.test(a) ? await pg.evaluate((n) => { const q = N.TplPlus.all().filter((t) => { try { const p = t.build(); N.normalize && N.normalize(p); return N.Attic && N.Attic.info(p); } catch (e) { return false; } }).map((t) => t.id); return Array.from({ length: n }, (_, i) => q[Math.floor((i + 0.5) * q.length / n)]); }, +a) : a.split(',');
  await pg.evaluate(() => { const t = setInterval(() => { const v = N.App && N.App.v3; if (v && !v._krS) { v._krS = 1; v._renderMain = () => {}; } }, 20); void t; });
  let kn = 0, kb = 0;
  for (const id of ids) {
    if (/\.json$/.test(id)) { const pj = JSON.parse(fs.readFileSync(id, 'utf8')); await pg.evaluate((q) => { N.App.setProject(q.project || q); if (N.App.setLevel) N.App.setLevel(0); }, pj); await pg.waitForTimeout(2500); } else await L.openTpl(pg, id, 25000);
    const o = await pg.evaluate(PROBE); kn += o.n; kb += o.out.length;
    R.chk(!o.out.length, `${path.basename(id, '.json')}: kambariai turi savo apdailą (${o.n})`, 'P', o.out.map((q) => `${q.l + 1} a. ${q.r}: ${q.pr} % ne ${q.want}, o ${JSON.stringify(q.by)}`).join('; '));
  }
  console.log(`Kambarių ${kn}, su svetima apdaila ${kb}`); await A.close(); R.summary();
})().catch((e) => { console.log('lūžo ' + e.stack); process.exit(1); });
