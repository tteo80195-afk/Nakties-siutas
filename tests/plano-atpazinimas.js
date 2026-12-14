// CED-30 plano atpažinimas iš paveikslėlio – įrodymų rinkinys.
// 20 šablonų 1 aukšto planų nupiešiama nespalvotai (be užrašų ir baldų: sienos užpildytos, durys – lankai,
// langai – trigubos linijos; dalis pasukti ir su triukšmu) + 3 kitokio stiliaus planai (CAD kontūras su štrichuote,
// „ranka pieštas“, „skenuotas“). Kiekvienas atpažįstamas N.PlanRec ir lyginamas su tikrais duomenimis (N.levelGeom).
// Tikslai: sienos ≥ 90 % (ilgiu svertinė, ašis ≤ 10 cm), angos ≥ 85 % (tipas teisingas, centras ≤ 25 cm).
// Paleidimas: node tests/plano-atpazinimas.js [OUT katalogas paveikslėliams]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const root = path.join(__dirname, '..', 'app');
const OUT = process.argv[2] || process.env.OUT || path.join(os.tmpdir(), 'plano-atpazinimas');
fs.mkdirSync(OUT, { recursive: true });
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
}).listen(0);

const VARIANTS = [
  { name: 'švarus', rot: 0 },
  { name: 'pasuktas 4°', rot: 4 },
  { name: 'triukšmas + JPEG', rot: 0, noise: 1 },
  { name: 'pasuktas −2,5° + triukšmas', rot: -2.5, noise: 1 },
  { name: 'pasuktas 30°', rot: 30 },
];
const STYLED = [
  { tpl: 'skandinaviskas-120', name: 'CAD kontūras su štrichuote', style: 'outline', rot: 0 },
  { tpl: 'pusantro-160', name: '„Ranka pieštas“', style: 'hand', rot: 1.5, noise: 1 },
  { tpl: 'zalias-130', name: '„Skenuotas“ su užrašais ir matmenimis (pilkas fonas, 3 cm/px, JPEG)', style: 'scan', rot: -1, noise: 2, cmPerPx: 3 },
];

(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1200, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForTimeout(1200);
  await pg.evaluate(() => {
    // ---------- piešimas ----------
    let seed = 1;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    window.__render = async (p, opt) => {
      seed = 7 + Math.abs(Math.round((opt.rot || 0) * 10)) + (opt.noise || 0) * 3;
      const G = N.G, g = N.levelGeom(p, 0), K = opt.cmPerPx || 2;
      const pts = []; g.walls.forEach((w) => pts.push(w.a, w.b));
      const bb = G.bbox(pts), cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
      const diag = Math.hypot(bb.x1 - bb.x0, bb.y1 - bb.y0) / K + 160;
      const W = Math.round(opt.rot ? diag : (bb.x1 - bb.x0) / K + 160), H = Math.round(opt.rot ? diag : (bb.y1 - bb.y0) / K + 160);
      const a = ((opt.rot || 0) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
      const M = (q) => { const x = (q[0] - cx) / K, y = (q[1] - cy) / K; return [W / 2 + x * ca - y * sa, H / 2 + x * sa + y * ca]; };
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d');
      x.fillStyle = opt.style === 'scan' ? '#e9e4d8' : '#fff'; x.fillRect(0, 0, W, H);
      const ink = opt.style === 'scan' ? '#2b2b30' : '#111';
      const J = opt.style === 'hand' ? (v) => v + (rnd() - 0.5) * 2.4 : (v) => v;
      const quad = (w, ext0, ext1, tt) => {
        const L = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]], h = tt / 2;
        const A = [w.a[0] - u[0] * ext0, w.a[1] - u[1] * ext0], B = [w.b[0] + u[0] * ext1, w.b[1] + u[1] * ext1];
        return [[A[0] + n[0] * h, A[1] + n[1] * h], [B[0] + n[0] * h, B[1] + n[1] * h], [B[0] - n[0] * h, B[1] - n[1] * h], [A[0] - n[0] * h, A[1] - n[1] * h]].map(M);
      };
      const path = (P) => { x.beginPath(); P.forEach((q, i) => (i ? x.lineTo(J(q[0]), J(q[1])) : x.moveTo(J(q[0]), J(q[1])))); x.closePath(); };
      // sienos
      x.fillStyle = ink; x.strokeStyle = ink;
      g.walls.forEach((w) => {
        const tt = opt.style === 'hand' ? w.t * (0.9 + rnd() * 0.25) : w.t;
        const P = quad(w, w.t / 2, w.t / 2, tt);
        if (opt.style === 'outline') {
          x.save(); path(P); x.clip();
          x.lineWidth = 1; x.beginPath();
          for (let k = -2 * (W + H); k < 2 * (W + H); k += 4) { x.moveTo(k, 0); x.lineTo(k + H, H); }
          x.stroke(); x.restore();
          x.lineWidth = 1.6; path(P); x.stroke();
        } else { path(P); x.fill(); }
      });
      // „skenuotas“: patalpų pavadinimai, plotai ir išorės matmenų linijos (tikrame plane jie būna)
      if (opt.style === 'scan') {
        x.fillStyle = ink; x.font = '13px sans-serif'; x.textAlign = 'center';
        g.rooms.forEach((r) => { const c = G.centroid ? G.centroid(r.pts) : r.pts.reduce((a, q) => [a[0] + q[0] / r.pts.length, a[1] + q[1] / r.pts.length], [0, 0]); const P = M(c); x.fillText(r.name || 'Kambarys', P[0], P[1]); x.fillText((G.area(r.pts) / 1e4).toFixed(1).replace('.', ',') + ' m²', P[0], P[1] + 15); });
        x.strokeStyle = ink; x.lineWidth = 1;
        const yD = bb.y1 + 90, xD = bb.x0 - 90;
        const dl = (a1, b1) => { const A2 = M(a1), B2 = M(b1); x.beginPath(); x.moveTo(A2[0], A2[1]); x.lineTo(B2[0], B2[1]); x.stroke(); };
        dl([bb.x0, yD], [bb.x1, yD]); dl([xD, bb.y0], [xD, bb.y1]);
        [bb.x0, (bb.x0 + bb.x1) / 2, bb.x1].forEach((v) => dl([v - 12, yD + 12], [v + 12, yD - 12]));
        [bb.y0, bb.y1].forEach((v) => dl([xD - 12, v + 12], [xD + 12, v - 12]));
        const P2 = M([(bb.x0 + bb.x1) / 2 - 150, yD - 14]); x.fillText(String(Math.round(bb.x1 - bb.x0)), P2[0], P2[1]);
      }
      // angos
      const thin = opt.style === 'hand' ? 1.6 : 1.2;
      g.openings.forEach((at) => {
        if (!at.wall) return;
        const w = at.wall, o = at.o, L = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]];
        const c0 = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along], hw = o.w / 2, ht = w.t / 2 + 1.5 * K;
        const g0 = [c0[0] - u[0] * hw, c0[1] - u[1] * hw], g1 = [c0[0] + u[0] * hw, c0[1] + u[1] * hw];
        x.fillStyle = opt.style === 'scan' ? '#e9e4d8' : '#fff';
        path([[g0[0] + n[0] * ht, g0[1] + n[1] * ht], [g1[0] + n[0] * ht, g1[1] + n[1] * ht], [g1[0] - n[0] * ht, g1[1] - n[1] * ht], [g0[0] - n[0] * ht, g0[1] - n[1] * ht]].map(M)); x.fill();
        x.strokeStyle = ink; x.lineWidth = thin;
        const line = (p1, p2) => { const A = M(p1), B = M(p2); x.beginPath(); x.moveTo(J(A[0]), J(A[1])); x.lineTo(J(B[0]), J(B[1])); x.stroke(); };
        if (o.kind === 'window') {
          for (const f of [-0.5, 0, 0.5]) line([g0[0] + n[0] * w.t * f, g0[1] + n[1] * w.t * f], [g1[0] + n[0] * w.t * f, g1[1] + n[1] * w.t * f]);
          line([g0[0] + n[0] * w.t / 2, g0[1] + n[1] * w.t / 2], [g0[0] - n[0] * w.t / 2, g0[1] - n[1] * w.t / 2]);
          line([g1[0] + n[0] * w.t / 2, g1[1] + n[1] * w.t / 2], [g1[0] - n[0] * w.t / 2, g1[1] - n[1] * w.t / 2]);
        } else {
          const sd = o.flip ? -1 : 1, hg = o.hinge === 'r' ? g1 : g0, oth = o.hinge === 'r' ? g0 : g1;
          const base = [hg[0] + n[0] * sd * w.t / 2, hg[1] + n[1] * sd * w.t / 2], leaf = [base[0] + n[0] * sd * o.w, base[1] + n[1] * sd * o.w];
          line(base, leaf);
          x.lineWidth = 1; x.beginPath();
          for (let k = 0; k <= 24; k++) {
            const t = (k / 24) * Math.PI / 2, d1 = [Math.cos(t), Math.sin(t)];
            const ux = [oth[0] - hg[0], oth[1] - hg[1]], ul = Math.hypot(ux[0], ux[1]);
            const q = [base[0] + (ux[0] / ul) * o.w * d1[0] + n[0] * sd * o.w * d1[1], base[1] + (ux[1] / ul) * o.w * d1[0] + n[1] * sd * o.w * d1[1]];
            const P2 = M(q); k ? x.lineTo(P2[0], P2[1]) : x.moveTo(P2[0], P2[1]);
          }
          x.stroke();
        }
      });
      // triukšmas
      if (opt.noise) {
        const id = x.getImageData(0, 0, W, H), d = id.data, k = opt.noise;
        for (let i = 0; i < d.length; i += 4) {
          const r = rnd();
          if (r < 0.004 * k) { d[i] = d[i + 1] = d[i + 2] = 20; } else if (r < 0.012 * k) { d[i] = d[i + 1] = d[i + 2] = 250; }
          const gn = (rnd() - 0.5) * 30 * k; d[i] = Math.max(0, Math.min(255, d[i] + gn)); d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + gn)); d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + gn));
        }
        x.putImageData(id, 0, 0);
        const c2 = document.createElement('canvas'); c2.width = W; c2.height = H;
        const x2 = c2.getContext('2d'); x2.filter = 'blur(0.6px)'; x2.drawImage(c, 0, 0);
        const url = c2.toDataURL('image/jpeg', 0.6);
        const img = new Image(); await new Promise((r) => { img.onload = r; img.src = url; });
        x.filter = 'none'; x.drawImage(img, 0, 0);
      }
      return { c, M, K, W, H };
    };
    // ---------- palyginimas ----------
    window.__evalOne = async (id, opt) => {
      const A = N.App; A.newFromTemplate(id);
      const p = A.p, G = N.G, g = N.levelGeom(p, 0);
      const R0 = await window.__render(p, opt);
      const img = R0.c.getContext('2d').getImageData(0, 0, R0.W, R0.H);
      const rec = N.PlanRec.recognize(img, { cmPerPx: R0.K });
      const recAuto = N.PlanRec.recognize(img, {});
      const th = rec.theta, cx0 = R0.W / 2, cy0 = R0.H / 2;
      const F = (q) => { const P = R0.M(q), x0 = P[0] - cx0, y0 = P[1] - cy0, c = Math.cos(-th), s = Math.sin(-th); return [(cx0 + x0 * c - y0 * s) * rec.cmPerPx, (cy0 + x0 * s + y0 * c) * rec.cmPerPx]; };
      const segD = (q, W) => { const pr = G.proj(W.a, W.b, q); return pr.t >= -0.02 && pr.t <= 1.02 ? pr.d : Infinity; };
      const angOk = (a1, b1, W) => { const u1 = Math.atan2(b1[1] - a1[1], b1[0] - a1[0]), u2 = Math.atan2(W.b[1] - W.a[1], W.b[0] - W.a[0]); let d = Math.abs(u1 - u2) % Math.PI; d = Math.min(d, Math.PI - d); return d < (10 * Math.PI) / 180; };
      // sienos: tikros → atpažintos (atgaminimas) ir atpažintos → tikros (tikslumas)
      let tot = 0, hit = 0;
      g.walls.forEach((w) => {
        const a1 = F(w.a), b1 = F(w.b), L = G.dist(w.a, w.b), n = Math.max(1, Math.round(L / 5));
        for (let k = 0; k < n; k++) {
          const q = [a1[0] + ((b1[0] - a1[0]) * (k + 0.5)) / n, a1[1] + ((b1[1] - a1[1]) * (k + 0.5)) / n];
          tot += L / n;
          if (rec.walls.some((W) => angOk(a1, b1, W) && segD(q, W) <= 10)) hit += L / n;
        }
      });
      const gtW = g.walls.map((w) => ({ a: F(w.a), b: F(w.b) }));
      let tot2 = 0, hit2 = 0;
      rec.walls.forEach((W) => {
        const L = G.dist(W.a, W.b), n = Math.max(1, Math.round(L / 5));
        for (let k = 0; k < n; k++) {
          const q = [W.a[0] + ((W.b[0] - W.a[0]) * (k + 0.5)) / n, W.a[1] + ((W.b[1] - W.a[1]) * (k + 0.5)) / n];
          tot2 += L / n;
          if (gtW.some((V) => angOk(W.a, W.b, V) && segD(q, V) <= 10)) hit2 += L / n;
        }
      });
      // angos
      const gtO = g.openings.filter((at) => at.wall).map((at) => { const w = at.wall, L = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L]; return { kind: at.o.kind, c: F([w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along]), w: at.o.w }; });
      const used = new Set();
      let oHit = 0, oKind = 0; const miss = [];
      gtO.forEach((q) => {
        let best = null;
        rec.openings.forEach((r, i) => { if (used.has(i)) return; const d = Math.hypot(r.x - q.c[0], r.y - q.c[1]); if (d <= Math.max(25, q.w * 0.25) && (!best || d < best.d)) best = { i, d, r }; });
        if (best) { used.add(best.i); oHit++; if (best.r.kind === q.kind) oKind++; else miss.push(q.kind + ' ' + q.w + ' → ' + best.r.kind); }
        else miss.push(q.kind + ' ' + q.w + ' @' + q.c.map(Math.round) + ' px ' + rec.toPx(q.c).map(Math.round));
      });
      rec.openings.forEach((r, i) => { if (!used.has(i)) miss.push('PERTEKLINĖ ' + r.kind + ' ' + Math.round(r.w) + ' px ' + rec.toPx([r.x, r.y]).map(Math.round)); });
      // peržiūros paveikslėlis: originalas + atpažinimas spalvomis
      const ov = document.createElement('canvas'); ov.width = R0.W; ov.height = R0.H;
      const o2 = ov.getContext('2d'); o2.globalAlpha = 0.45; o2.drawImage(R0.c, 0, 0); o2.globalAlpha = 1;
      const P = (q) => rec.toPx(q);
      rec.rooms.forEach((r) => { o2.fillStyle = 'rgba(80,160,255,.18)'; o2.beginPath(); r.pts.forEach((q, i) => { const v = P(q); i ? o2.lineTo(v[0], v[1]) : o2.moveTo(v[0], v[1]); }); o2.closePath(); o2.fill(); });
      rec.walls.forEach((W) => { const a = P(W.a), b2 = P(W.b); o2.strokeStyle = W.ext ? 'rgba(220,40,40,.9)' : 'rgba(240,130,0,.9)'; o2.lineWidth = Math.max(2, W.t / rec.cmPerPx * 0.5); o2.beginPath(); o2.moveTo(a[0], a[1]); o2.lineTo(b2[0], b2[1]); o2.stroke(); });
      rec.openings.forEach((q) => { const v = P([q.x, q.y]); o2.fillStyle = q.kind === 'window' ? '#1f7ae0' : '#1a9e4b'; o2.beginPath(); o2.arc(v[0], v[1], 6, 0, 7); o2.fill(); });
      return {
        id, walls: { gt: g.walls.length, rec: rec.walls.length, recall: hit / tot, precision: hit2 / Math.max(1, tot2), lenM: tot / 100 },
        open: { gt: gtO.length, rec: rec.openings.length, found: oHit, kindOk: oKind, doors: gtO.filter((q) => q.kind === 'door').length, windows: gtO.filter((q) => q.kind === 'window').length },
        rooms: { gt: g.rooms.length, rec: rec.rooms.length }, miss, theta: (rec.theta * 180) / Math.PI, ms: rec.ms,
        scaleAuto: recAuto.cmPerPx / R0.K, png: R0.c.toDataURL('image/png'), ov: ov.toDataURL('image/png'),
      };
    };
  });
  const rows = [];
  const tpl = await pg.evaluate(() => N.TEMPLATES.map((t) => t.id).slice(0, 20));
  const save = (name, url) => fs.writeFileSync(path.join(OUT, name), Buffer.from(url.split(',')[1], 'base64'));
  for (let i = 0; i < tpl.length; i++) {
    const v = VARIANTS[i % VARIANTS.length];
    const r = await pg.evaluate(([id, v]) => window.__evalOne(id, v), [tpl[i], v]);
    r.variant = v.name; rows.push(r);
    if (i < 7) { save(`${tpl[i]}.png`, r.png); save(`${tpl[i]}-atpazinta.png`, r.ov); }
  }
  for (const s of STYLED) {
    const r = await pg.evaluate(([id, v]) => window.__evalOne(id, v), [s.tpl, s]);
    r.variant = s.name; r.styled = true; rows.push(r);
    save(`stilius-${s.style}.png`, r.png); save(`stilius-${s.style}-atpazinta.png`, r.ov);
  }
  // perkėlimas į projektą: atpažintas planas → N.PlanRec.apply → levelGeom (angos turi prisirišti prie sienų)
  const ap = await pg.evaluate(async () => {
    const out = [];
    for (const id of ['seimos-100', 'l-150', 'dvibutis']) {
      const A = N.App; A.newFromTemplate(id);
      const p = A.p, g0 = N.levelGeom(p, 0);
      const area0 = g0.rooms.reduce((s, r) => s + N.G.area(r.pts), 0) / 1e4;
      const R0 = await window.__render(p, { rot: 0 });
      const R = N.PlanRec.recognize(R0.c.getContext('2d').getImageData(0, 0, R0.W, R0.H), {});
      N.PlanRec.apply(p, 0, R, { x: 0, y: 0 });
      const g = N.levelGeom(p, 0);
      const area = g.rooms.reduce((s, r) => s + N.G.area(r.pts), 0) / 1e4;
      out.push({ id, rooms: g.rooms.length, gtRooms: g0.rooms.length, op: g.openings.length, attached: g.openings.filter((q) => q.wall).length, area, area0, ext: p.settings.extWall, int: p.settings.intWall });
    }
    return out;
  });
  console.log('\nPerkėlimas į projektą (mastelis – iš sienos storio):');
  ap.forEach((q) => console.log(`  ${q.id}: patalpų ${q.rooms} (šablone ${q.gtRooms}), angų ${q.op}, prisirišo prie sienų ${q.attached}, plotas ${q.area.toFixed(1)} m² (šablone ${q.area0.toFixed(1)} m²), sienos ${q.ext}/${q.int} cm`));
  const apOk = ap.every((q) => q.attached === q.op && Math.abs(q.area - q.area0) / q.area0 < 0.06);
  const pc = (v) => (100 * v).toFixed(1) + ' %';
  console.log('| Šablonas | Variantas | Sienos (GT/atp.) | Sienų atgaminimas | Sienų tikslumas | Angos (GT) | Atpažinta angų | Rasta | Tipas teisingas | Kambariai (GT/atp.) | Posūkis | Mastelis iš sienos | ms |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  let wT = 0, wH = 0, oT = 0, oK = 0, wT2 = 0, wH2 = 0, oR = 0, oF = 0;
  rows.forEach((r) => {
    console.log(`| ${r.id} | ${r.variant} | ${r.walls.gt}/${r.walls.rec} | ${pc(r.walls.recall)} | ${pc(r.walls.precision)} | ${r.open.gt} (${r.open.doors} d., ${r.open.windows} l.) | ${r.open.rec} | ${r.open.found} | ${r.open.kindOk} | ${r.rooms.gt}/${r.rooms.rec} | ${r.theta.toFixed(1)}° | ×${r.scaleAuto.toFixed(2)} | ${r.ms} |`);
    if (process.env.DBG && r.miss.length) console.log('   praleista: ' + r.miss.join('; '));
    if (!r.styled) { wT += r.walls.lenM; wH += r.walls.lenM * r.walls.recall; oT += r.open.gt; oK += r.open.kindOk; oR += r.open.rec; oF += r.open.found; }
    else { wT2 += r.walls.lenM; wH2 += r.walls.lenM * r.walls.recall; }
  });
  const wallP = wH / wT, openP = oK / Math.max(1, oT);
  console.log(`\n20 šablonų: sienos ${pc(wallP)} (ilgiu svertinė), angos ${pc(openP)} (${oK}/${oT}, tipas teisingas), angų tikslumas ${pc(oF / Math.max(1, oR))} (${oF}/${oR} atpažintų yra tikros). Stilizuoti: sienos ${pc(wH2 / Math.max(1e-9, wT2))}.`);
  const ok = wallP >= 0.9 && openP >= 0.85 && apOk && !errs.length;
  console.log(errs.length ? 'KLAIDOS:\n' + errs.join('\n') : '');
  console.log(ok ? 'PLANO ATPAŽINIMAS: OK' : 'PLANO ATPAŽINIMAS: NEPASIEKTA');
  console.log('Paveikslėliai: ' + OUT);
  await b.close(); srv.close();
  process.exit(ok ? 0 : 1);
})();
