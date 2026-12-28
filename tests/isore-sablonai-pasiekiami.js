/* IŠORĖ: „inf-“ šablonuose į kiekvieną kambarį galima nueiti (3D vaikščiojimas), ir nėra normų klaidų.
   Matavimas kaip tests/kokybe-pasiekiamumas.js, tik kliūties pastumti taškai saugomi 4 cm tikslumu (15 cm tinklelis atmeta 80 cm
   duris – PAGRINDINIO radinys). Numatyta – 38 šablonai, kuriuose 12-28 buvo nepasiekiamų kambarių; VISI=1 – visi „inf-“.
   node tests/isore-sablonai-pasiekiami.js [id,id…] */
const L = require('./kokybe/lib');
const R = L.checker('isore-sablonai-pasiekiami');

const BUVO = ['1a-1r-5m-01', '2a-0r-2m-03', '2a-0r-3m-03', '2a-0r-3m-07', '2a-0r-4m-02', '2a-0r-4m-04', '2a-0r-4m-06', '2a-0r-4m-09', '2a-0r-4m-11',
  '2a-0r-5m-01', '2a-0r-5m-03', '2a-1r-2m-01', '2a-1r-4m-01', '2a-1r-4m-02', '2a-1r-5m-01', '2a-2r-4m-01', '3a-0r-3m-01', '3a-0r-3m-02', '3a-0r-3m-03',
  '3a-0r-3m-04', '3a-0r-4m-01', 'ma-0r-1m-02', 'ma-0r-1m-04', 'ma-0r-2m-01', 'ma-0r-2m-02', 'ma-0r-3m-03', 'ma-0r-3m-05', 'ma-0r-3m-10', 'ma-0r-3m-11',
  'ma-0r-4m-01', 'ma-0r-4m-03', 'ma-0r-4m-04', 'ma-0r-4m-10', 'ma-0r-4m-11', 'ma-0r-5m-02', 'ma-0r-5m-03', 'ma-1r-4m-01', 'ma-1r-4m-02', 'ma-1r-5m-01'].map((s) => 'inf-' + s);

/* naršyklėje: nepasiekiami kambariai („aukštas:pavadinimas“) */
const REACH = () => {
  const v = N.App.v3, p = N.App.p, G = N.G;
  v.rebuild(); // vaikščiojimo duomenys – iš dabartinio projekto, ne iš ankstesnio kadro
  const starts = [];
  for (const at of N.levelGeom(p, 0).openings) {
    if (at.o.kind !== 'door' || !at.wall.ext) continue;
    const w = at.wall, Lw = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]], c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
    for (const sg of [1, -1]) { const q = [c[0] + n[0] * sg * (w.t / 2 + 70), c[1] + n[1] * sg * (w.t / 2 + 70)]; if (!p.rooms.some((r) => r.level === 0 && !N.isOutdoor(r) && G.inPoly(q, r.pts))) starts.push(q); }
  }
  const all = p.rooms.filter((r) => r.pts.length >= 3), bb = G.bbox(all.filter((r) => !N.isOutdoor(r)).flatMap((r) => r.pts));
  const X0 = bb.x0 - 300, X1 = bb.x1 + 300, Y0 = bb.y0 - 300, Y1 = bb.y1 + 300, S = 15;
  const seen = new Set(), Q = [], D = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, 0.7071], [-0.7071, -0.7071]];
  const key = (x, y, l, h) => Math.round(x / S) + ',' + Math.round(y / S) + ',' + l + ',' + Math.round(h);
  for (const q of starts) { const f = v._floorAt(q[0], q[1], 0); Q.push([q[0], q[1], 0, f.y]); seen.add(key(q[0], q[1], 0, f.y)); }
  const left = new Set(all.filter((r) => !N.isOutdoor(r) && !N.isSpace(r) && !r.secret));
  for (let i = 0; i < Q.length && i < 600000 && left.size; i++) {
    const [x, y, l, fy] = Q[i];
    for (const d of D) {
      const tx = x + d[0] * S, ty = y + d[1] * S;
      if (tx < X0 || tx > X1 || ty < Y0 || ty > Y1) continue;
      const c = v._collide(tx, ty, l);
      if (Math.hypot(c[0] - x, c[1] - y) < 3) continue;
      const f = v._floorAt(c[0], c[1], l, fy);
      if (f.y - fy >= 0.6) continue;
      const k = Math.hypot(c[0] - tx, c[1] - ty) > 0.5 ? 'f' + Math.round(c[0] / 4) + ',' + Math.round(c[1] / 4) + ',' + f.level + ',' + Math.round(f.y / 0.6) : key(c[0], c[1], f.level, f.y);
      if (seen.has(k)) continue;
      seen.add(k); Q.push([c[0], c[1], f.level, f.y]);
      for (const r of left) if (r.level === f.level && G.inPoly([c[0], c[1]], r.pts)) left.delete(r);
    }
  }
  return { start: starts.length, bad: [...left].map((r) => r.level + ':' + (r.name || r.type)), err: N.Norms.check(p).filter((x) => x.severity === 'klaida').map((x) => x.code) };
};

(async () => {
  const A = await L.open({ viewport: { width: 800, height: 500 } }), pg = A.pg;
  pg.setDefaultTimeout(0);
  const ids = process.argv[2] ? process.argv[2].split(',') : process.env.VISI ? await pg.evaluate(() => N.TplPlus.all().map((t) => t.id).filter((id) => id.startsWith('inf-'))) : BUVO;
  let badT = 0, badR = 0;
  for (const id of ids) {
    await L.openTpl(pg, id, 300);
    const r = await pg.evaluate(REACH);
    if (r.bad.length) { badT++; badR += r.bad.length; }
    R.chk(r.start > 0 && !r.bad.length && !r.err.length, `${id}: nepasiekiami ${r.bad.length} [${r.bad.join(', ')}]${r.err.length ? '; klaidos ' + r.err.join(',') : ''}`, 'pasiekiama');
  }
  console.log(`šablonų ${ids.length}, su nepasiekiamais kambariais ${badT}, kambarių ${badR}`);
  await A.close(); R.summary();
})();
