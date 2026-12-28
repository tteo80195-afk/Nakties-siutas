#!/usr/bin/env node
/* PAGRINDINIS (e1228): pro lauko duris įeinama į namą. Figūra statoma 150 cm prieš kiekvienas lauko duris (ne garažo vartus) ir eina tiesiai
   ta pačia programos funkcija (_walkTry). Kritimas: neperžengia slenksčio arba ant jo nukrenta žemiau žemės prieš duris
   (šlaite su išėjimu iš rūsio slenkstis buvo −3,2 m duobėje – inf-1a-1r-3m-01, inf-2a-1r-4m-02, inf-3a-1r-3m-01 …).
   Paleidimas: node tests/p-iejimas.js [k/n | id,id]   (be argumento – visi šablonai su rūsiu) */
const L = require('./kokybe/lib');
const R = L.checker('p-iejimas');
(async () => {
  const A = await L.open(), pg = A.pg; pg.setDefaultTimeout(0);
  const a = process.argv[2] || '', kn = a.match(/^(\d+)\/(\d+)$/);
  let ids = a && !kn ? a.split(',') : await pg.evaluate(() => N.TEMPLATES.concat(N.TplPlus.all()).filter((t) => t.build().levels.some((l) => l.idx < 0)).map((t) => t.id));
  if (kn) ids = ids.filter((x, i) => i % +kn[2] === +kn[1]);
  const bad = []; let doors = 0;
  for (const id of ids) {
    await L.openTpl(pg, id);
    const r = await pg.evaluate(() => {
      const p = N.App.p, G = N.G, v = N.App.v3, out = [], w0 = Object.assign({}, v.walk);
      for (const at of N.levelGeom(p, 0).openings) {
        if (at.o.kind !== 'door' || !at.wall.ext || (at.o.type || at.o.cat) === 'garage') continue;
        const wl = at.wall, Lw = G.dist(wl.a, wl.b), u = [(wl.b[0] - wl.a[0]) / Lw, (wl.b[1] - wl.a[1]) / Lw], n = [-u[1], u[0]];
        const c = [wl.a[0] + u[0] * at.along, wl.a[1] + u[1] * at.along];
        const ins = (k) => p.rooms.some((q) => q.level === 0 && !N.isOutdoor(q) && G.inPoly([c[0] + n[0] * k, c[1] + n[1] * k], q.pts)), sg = ins(60) ? -1 : 1;
        const q = [c[0] + n[0] * sg * 150, c[1] + n[1] * sg * 150], d = [-n[0] * sg, -n[1] * sg], w = v.walk;
        Object.assign(w, { x: q[0], y: q[1], level: 0, path: null, vx: 0, vy: 0, tfy: null }); w.fy = v._floorAt(q[0], q[1], 0, 0).y;
        const f0 = w.fy; let mn = f0, got = 0;
        for (let i = 0; i < 90; i++) { // 1,5 s po 150 cm/s
          v._walkTry(w.x + d[0] * 2.5, w.y + d[1] * 2.5);
          const tf = w.tfy != null ? w.tfy : w.fy; w.fy += (tf - w.fy) * 0.2; mn = Math.min(mn, w.fy);
          got = (w.x - q[0]) * d[0] + (w.y - q[1]) * d[1];
        }
        out.push({ got: Math.round(got), f0: +f0.toFixed(2), mn: +mn.toFixed(2) });
      }
      Object.assign(v.walk, w0);
      return out;
    });
    doors += r.length;
    if (!r.length) bad.push(`${id}: lauko durų nėra`);
    r.forEach((x) => { if (x.got < 180 || x.mn < x.f0 - 0.3) bad.push(`${id}: nuėjo ${x.got} cm (reikia ≥ 180), žemiausiai ${x.mn} m (pradžia ${x.f0})`); });
  }
  R.chk(!bad.length, `pro lauko duris įeinama: ${ids.length} šablonų, ${doors} durų, nepavyko ${bad.length}`, 'P', bad.slice(0, 12).join(' | '));
  R.summary(); await A.close();
  process.exit(process.exitCode || 0);
})();
