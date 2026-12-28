#!/usr/bin/env node
/* P: žemės paviršius ir patalpos žemiau žemės (e1228 užduotys 1 ir 2, K1 / K1(a)).
   Visi šablonai su rūsiu + Aruodo projektai (docs/aruodas/projektai), kuriuose yra rūsys ar patalpa žemiau žemės.
   Tikrinama geometrija (terrain + terrainPlot trikampiai plane), statoma ta pačia programos funkcija N.terrainMeshes, be piešimo:
   (1) visame sklype ir 5 m aplink jį už rūsio (nuleistos patalpos) kontūro žemė yra 100 % taškų (tinklelis 25 cm + taškai 3 cm už kontūro);
   (2) kontūro viduje (≥ 3 cm nuo krašto) žemės nėra; (3) žemė niekur nedubliuojama (z-fighting).
   Imtis visada pilna. DALIS=i/n – tik i-toji dalis (lygiagrečiam paleidimui). */
const L = require('./kokybe/lib.js'), fs = require('fs'), path = require('path');
const PROBE = ([id, j]) => {
  const p = N.normalize(j || N.TEMPLATES.concat(N.TplPlus.all()).find((t) => t.id === id).build()), c = N.terrainMeshes(p), G = N.G, flat = !N.Terrain || N.Terrain.isFlat(p);
  const low = p.rooms.filter((r) => {
    if (N.isOutdoor(r)) return false; if (r.level < 0) return true;
    const z = N.levelZ(p, r.level) + N.Arch.floorOff(p, r);
    return r.pts.concat([G.centroid(r.pts)]).some((v) => z < (flat ? -45 : N.Terrain.ground(p, v[0], v[1])) - 1);
  }).map((r) => r.pts);
  const S = N.Terrain.siteOf(p), st = 25, x0 = S.x - 500 + 0.37, y0 = S.y - 500 + 0.41, nx = Math.floor((S.w + 1000) / st), ny = Math.floor((S.d + 1000) / st);
  const near = (q) => { let m = 1e9; low.forEach((P) => P.forEach((v, i) => { m = Math.min(m, G.proj(v, P[(i + 1) % P.length], q).d); })); return m; };
  const inLow = (q) => low.some((P) => G.inPoly(q, P));
  const pts = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) pts.push([x0 + i * st, y0 + j * st]);
  low.forEach((P) => P.forEach((v, i) => { const w = P[(i + 1) % P.length], l = G.dist(v, w) || 1, n = [-(w[1] - v[1]) / l, (w[0] - v[0]) / l]; for (let t = 7.3; t < l; t += 20) for (const s of [-3, 3]) pts.push([v[0] + (w[0] - v[0]) * t / l + n[0] * s, v[1] + (w[1] - v[1]) * t / l + n[1] * s]); }));
  // taškų kibirai 50 cm langeliuose – kad šlaito tinklelio trikampiai nebūtų lyginami su visais taškais
  const B = new Map(), kb = 50, key = (a, b) => a * 100003 + b; pts.forEach((q, k) => { const h = key(Math.floor(q[0] / kb), Math.floor(q[1] / kb)); if (!B.has(h)) B.set(h, []); B.get(h).push(k); });
  const hit = new Uint8Array(pts.length), bx = [Math.floor((x0 - 60) / kb), Math.floor((x0 + nx * st + 60) / kb)], by = [Math.floor((y0 - 60) / kb), Math.floor((y0 + ny * st + 60) / kb)];
  [c.terrain, c.terrainPlot].forEach((m) => {
    const P = m.geometry.getAttribute('position'), I = m.geometry.index;
    for (let t = 0; t < I.count; t += 3) {
      const a = I.getX(t), b = I.getX(t + 1), d = I.getX(t + 2), ax = P.getX(a) * 100, ay = P.getZ(a) * 100, cx = P.getX(b) * 100, cy = P.getZ(b) * 100, dx = P.getX(d) * 100, dy = P.getZ(d) * 100;
      const ar = (cx - ax) * (dy - ay) - (cy - ay) * (dx - ax); if (Math.abs(ar) < 1e-3) continue;
      const i0 = Math.max(bx[0], Math.floor(Math.min(ax, cx, dx) / kb)), i1 = Math.min(bx[1], Math.floor(Math.max(ax, cx, dx) / kb)), j0 = Math.max(by[0], Math.floor(Math.min(ay, cy, dy) / kb)), j1 = Math.min(by[1], Math.floor(Math.max(ay, cy, dy) / kb));
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const k of B.get(key(i, j)) || []) {
        const q = pts[k], u = ((q[0] - ax) * (dy - ay) - (q[1] - ay) * (dx - ax)) / ar, w = ((cx - ax) * (q[1] - ay) - (cy - ay) * (q[0] - ax)) / ar;
        // matoma iš viršaus – tik jei trikampis žiūri aukštyn (Three.js: ar < 0 plane x/z)
        if (u > 0 && w > 0 && u + w < 1 && ar < 0) hit[k]++;
      }
    }
  });
  const o = { out: 0, miss: 0, in: 0, grass: 0, dup: 0, ex: '', low: low.length, flat };
  pts.forEach((q, k) => {
    if (hit[k] > 1) { o.dup++; o.ex = o.ex || 'dvigubai ' + q.map(Math.round); }
    if (inLow(q)) { if (near(q) < 2.5) return; o.in++; if (hit[k]) { o.grass++; o.ex = o.ex || 'žolė ' + q.map(Math.round); } } else { o.out++; if (!hit[k]) { o.miss++; o.ex = o.ex || 'nėra žemės ' + q.map(Math.round); } }
  });
  return o;
};
(async () => {
  const t0 = Date.now(), R = L.checker('p-zeme-rusys' + (process.env.DALIS ? '-' + process.env.DALIS.replace('/', '-') : ''));
  const A = await L.open({ viewport: { width: 640, height: 400 } }), pg = A.pg;
  const ids = await pg.evaluate(() => N.TEMPLATES.concat(N.TplPlus.all()).filter((t) => { const p = t._p || (t._p = N.normalize(t.build())); return p.levels.some((l) => l.idx < 0 && N.levelPolys(p, l.idx).length); }).map((t) => t.id));
  const dir = path.join(L.ROOT, 'docs', 'aruodas', 'projektai'), prj = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
  const [di, dn] = (process.env.DALIS || '0/1').split('/').map(Number), list = ids.concat(prj).filter((_, i) => i % dn === di);
  const S = { miss: [], grass: [], dup: [], err: [] }; let nt = 0, np = 0, out = 0, inn = 0;
  for (const id of list) {
    const j = /json$/.test(id) ? JSON.parse(fs.readFileSync(path.join(dir, id), 'utf8')) : null;
    const o = await pg.evaluate(PROBE, [id, j]).catch((e) => { S.err.push(`${id}: ${e.message.slice(0, 80)}`); return null; }); if (!o || !o.low) continue;
    if (j) np++; else nt++; out += o.out; inn += o.in;
    if (o.miss) S.miss.push(`${id}: ${o.miss}/${o.out} (${o.ex})`);
    if (o.grass) S.grass.push(`${id}: ${o.grass}/${o.in} (${o.ex})`);
    if (o.dup) S.dup.push(`${id}: ${o.dup} (${o.ex})`);
  }
  const n = nt + np; console.log(`šablonų su rūsiu ${nt} (iš viso ${ids.length}), projektų ${np}; taškų lauke ${out}, viduje ${inn}; ${Math.round((Date.now() - t0) / 1000)} s`);
  R.chk(n > 0 && !S.err.length, 'visi tinkleliai pastatyti', 'P', S.err.join(', '));
  R.chk(!S.miss.length, `(1) žemė už rūsio kontūro – 100 % taškų: blogai ${S.miss.length} / ${n}`, 'P', S.miss.slice(0, 6).join(' | '));
  R.chk(!S.grass.length, `(2) patalpose žemiau žemės žolės nėra: blogai ${S.grass.length} / ${n}`, 'P', S.grass.slice(0, 6).join(' | '));
  R.chk(!S.dup.length, `(3) žemė nedubliuojama: blogai ${S.dup.length} / ${n}`, 'P', S.dup.slice(0, 6).join(' | '));
  await A.close(); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
