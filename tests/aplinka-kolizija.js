/* Aplinka (L): ėjimo režimas – tvora, vartai (uždaryti; E atidaro), gyvatvorės ir atraminės sienelės yra kliūtys (parts3d/i-env.js addColliders → e-view.js wd.segs).
   Patikra: 0 % perėjimų per tvorą (visos pusės, ir gatvės), vartai uždaryti nepraleidžia, E atidaro, takas pro vartus iki durų pasiekiamas.
   Paleidimas: node tests/aplinka-kolizija.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const PROBE = () => {
  const A = N.App, v = A.v3, p = A.p, G = N.G, w = v.walk, out = { crossings: 0, tries: 0, bad: [], gate: null, gateClosedPass: null, gateOpenPass: null, route: null, segs: 0 };
  v.setMode('walk');
  const put = (x, y) => { w.x = x; w.y = y; w.level = 0; w.path = null; const f = v._floorAt(x, y, 0); w.fy = f.y; w.tfy = f.y; w.placed = true; w.vx = w.vy = 0; };
  const walk = (to, n) => { for (let i = 0; i < n; i++) { const dx = to[0] - w.x, dy = to[1] - w.y, d = Math.hypot(dx, dy); if (d < 2) break; const s = Math.min(5, d); v._walkTry(w.x + dx / d * s, w.y + dy / d * s); w.fy = w.tfy != null ? w.tfy : w.fy; } };
  const tick = (n) => { for (let i = 0; i < n; i++) v._doorsTick(0.05); };
  const wd = v.wd.get(0); out.segs = wd.envSegs || 0;
  const poly = N.sitePolygon(p), inP = (q) => G.inPoly(q, poly);
  const GE = (() => { const gp = N.Core.site.gatePoint(p); let b = null; for (let i = 0; i < poly.length; i++) { const a = poly[i], c = poly[(i + 1) % poly.length], L = G.dist(a, c); if (L < 5) continue; const pr = G.proj(a, c, gp); if (!b || pr.d < b.d) b = { i, a, c, L, d: pr.d, gc: pr.tc * L }; } return b; })();
  const c0 = G.centroid(poly);
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], L = G.dist(a, b); if (L < 300) continue;
    const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; let n = [-u[1], u[0]]; if (((a[0] + b[0]) / 2 - c0[0]) * n[0] + ((a[1] + b[1]) / 2 - c0[1]) * n[1] < 0) n = [-n[0], -n[1]];
    for (const k of [0.15, 0.3, 0.5, 0.7, 0.85]) {
      const t = L * k; if (GE && GE.i === i && Math.abs(t - GE.gc) < 300) continue;
      const e = [a[0] + u[0] * t, a[1] + u[1] * t], s0 = [e[0] - n[0] * 100, e[1] - n[1] * 100];
      if (!inP(s0)) continue;
      const c = v._collide(s0[0], s0[1], 0); if (Math.hypot(c[0] - s0[0], c[1] - s0[1]) > 1) continue; // pradžia kliūtyje – praleidžiama
      put(s0[0], s0[1]); out.tries++;
      walk([e[0] + n[0] * 300, e[1] + n[1] * 300], 140);
      if (!inP([w.x, w.y])) { out.crossings++; out.bad.push(i + ':' + Math.round(k * 100)); }
    }
  }
  const FN = (N.FENCES || {})[p.site.fence]; out.style = FN && FN.style; out.leaves = (v.env && v.env.gates) || 0;
  if (GE) {
    const u = [(GE.c[0] - GE.a[0]) / GE.L, (GE.c[1] - GE.a[1]) / GE.L]; let n = [-u[1], u[0]]; if (((GE.a[0] + GE.c[0]) / 2 - c0[0]) * n[0] + ((GE.a[1] + GE.c[1]) / 2 - c0[1]) * n[1] < 0) n = [-n[0], -n[1]];
    const at = (t, d) => [GE.a[0] + u[0] * t + n[0] * d, GE.a[1] + u[1] * t + n[1] * d];
    const probeGap = (t) => { const s0 = at(t, -120); put(s0[0], s0[1]); walk(at(t, 250), 120); return !inP([w.x, w.y]); };
    const tA = Math.max(0, GE.gc - 110), tB = Math.min(GE.L, GE.gc + 110);
    out.gateClosedPass = [probeGap(tA), probeGap(tB)];
    if (out.leaves) {
      // artimiausia varčia: atsistojama prie jos vidinėje pusėje, E
      const s1 = at(tA, -60); put(s1[0], s1[1]); tick(2);
      v._ejCand = null; out.toggled = v.doorToggle(); tick(60);
      out.open = [...(v._openDoors || [])];
      out.gateOpenPass = probeGap(tA);
      // takas pro vartus iki durų: iš lauko prie vartų per vartus ir pagal automatinį taką
      const R = v.env && v.env.route;
      if (R && R.length) {
        const g = at(tA, 0), outside = at(tA, 200); put(outside[0], outside[1]); walk(g, 60);
        const pts = R.slice().reverse(); pts[0] = at(tA, -80);
        walk(at(tA, -80), 60);
        for (let k = 1; k < pts.length; k++) walk(pts[k], 120);
        const dest = R[0]; out.route = { dist: Math.round(Math.hypot(w.x - dest[0], w.y - dest[1])), inside: inP([w.x, w.y]) };
      }
    }
  }
  return out;
};
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  const cases = [['seimos-100', null], ['su-garazu-120', null], ['dviaukstis-180', null], ['miesto-3', null], ['zalias-130', null], ['seimos-100', { dz: 300, dir: 180 }], ['kompaktiskas-110', { dz: 250, dir: 0 }], ['su-rusiu', { dz: 300, dir: 0, walkout: true }]];
  for (const [id, slope] of cases) {
    await pg.evaluate(async ([id, slope]) => { N.App.newFromTemplate(id); if (slope) { N.App.applySlope('slope', { dz: slope.dz, dir: slope.dir }); if (slope.walkout) N.App.p.site.walkout = true; N.App.commit(); } await new Promise((r) => setTimeout(r, 500)); }, [id, slope]);
    const r = await pg.evaluate(PROBE);
    const tag = id + (slope ? ' šlaitas' : '');
    ok(r.segs > 0 && r.tries >= 6, `${tag}: kliūčių atkarpų ${r.segs}, bandymų ${r.tries}`);
    ok(r.crossings === 0, `${tag}: 0 % perėjimų per tvorą (${r.crossings}/${r.tries}${r.bad.length ? ' – ' + r.bad.join(',') : ''})`);
    if (r.style) {
      ok(r.gateClosedPass && !r.gateClosedPass[0] && !r.gateClosedPass[1], `${tag}: uždaryti vartai nepraleidžia (${JSON.stringify(r.gateClosedPass)})`);
      ok(r.toggled && r.open.length >= 1 && r.gateOpenPass === true, `${tag}: E atidaro varčią (${JSON.stringify(r.open)}), pro atvirą tarpą praeinama`);
      ok(r.route && r.route.inside && r.route.dist < 80, `${tag}: takas pro vartus iki durų pasiekiamas (${JSON.stringify(r.route)})`);
    } else ok(r.gateClosedPass && r.gateClosedPass.every((x) => x === true), `${tag}: gyvatvorės tvoroje vartų tarpas atviras`);
  }
  // vidinės kliūtys: tvora su vareliu, sienutė, gyvatvorė, terasos kraštas su kritimu (šlaite)
  const I = await pg.evaluate(async () => {
    const A = N.App; A.newFromTemplate('seimos-100'); await new Promise((r) => setTimeout(r, 400));
    const p = A.p, S = N.Core.site, G = N.G, st = N.Terrain.siteOf(p), v = A.v3, w = v.walk;
    const x = st.x + 250, y = st.y + st.d - 700;
    S.add(p, { kind: 'fence', geom: { t: 'line', pts: [[x, y], [x + 800, y]], closed: false }, cfg: { family: p.site.fence, h: 150, gates: [{ at: 400, w: 100, kind: 'wicket' }] } });
    S.add(p, { kind: 'wall', geom: { t: 'line', pts: [[x, y + 200], [x + 800, y + 200]] }, cfg: { h: 80 } });
    S.add(p, { kind: 'hedge', geom: { t: 'line', pts: [[x, y + 400], [x + 800, y + 400]] }, cfg: {} });
    A.commit(); await new Promise((r) => setTimeout(r, 500));
    v.setMode('walk');
    const put = (q) => { w.x = q[0]; w.y = q[1]; w.level = 0; w.path = null; const f = v._floorAt(q[0], q[1], 0); w.fy = f.y; w.tfy = f.y; w.placed = true; };
    const walk = (to, n) => { for (let i = 0; i < n; i++) { const dx = to[0] - w.x, dy = to[1] - w.y, d = Math.hypot(dx, dy); if (d < 2) break; const s = Math.min(5, d); v._walkTry(w.x + dx / d * s, w.y + dy / d * s); } };
    const across = (px, py, dy) => { put([px, py - 80 * dy]); walk([px, py + 120 * dy], 80); return (w.y - py) * dy > 0; }; // true = perėjo
    const out = { fence: across(x + 150, y, 1), wall: across(x + 400, y + 200, 1), hedge: across(x + 400, y + 400, 1) };
    out.gap = across(x + 400, y, 1); // varteliai uždaryti
    put([x + 400, y - 70]); for (let i = 0; i < 2; i++) v._doorsTick(0.05); v._ejCand = null; out.toggled = v.doorToggle(); for (let i = 0; i < 60; i++) v._doorsTick(0.05); out.opened = [...(v._openDoors || [])].filter((k) => /^gate-/.test(k) && !/^gate-[AB]$/.test(k)).length;
    out.gapOpen = across(x + 400, y, 1);
    return out;
  });
  ok(I.fence === false && I.wall === false && I.hedge === false, 'vidinė tvora, sienutė ir gyvatvorė – kliūtys ' + JSON.stringify(I));
  ok(I.gap === false && I.toggled && I.opened >= 1 && I.gapOpen === true, 'vidinės tvoros vartelis: uždarytas nepraleidžia, E atidaro, pro atvirą praeinama');
  const T3 = await pg.evaluate(async () => {
    const A = N.App; A.newFromTemplate('su-rusiu'); A.applySlope('slope', { dz: 300, dir: 0 }); A.p.site.walkout = true; A.commit(); await new Promise((r) => setTimeout(r, 600));
    const v = A.v3, wd = v.wd.get(0); const cnt = {}; wd.segs.forEach((s) => { if (s.col) cnt[s.col] = (cnt[s.col] || 0) + 1; }); return cnt;
  });
  ok(T3.retaining > 0 && T3.fence > 0, 'šlaite: atraminės sienelės ir tvora – kliūtys ' + JSON.stringify(T3));
  ok(errs.length === 0, 'be klaidų: ' + errs.slice(0, 2).join(' | '));
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISI OK');
  await b.close(); srv.close(); process.exit(fails.length ? 1 : 0);
});
