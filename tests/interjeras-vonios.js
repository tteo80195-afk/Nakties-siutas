/* VIDUS e1230 (1 užd.): vonios ir WC visuose 323 šablonuose (N.TEMPLATES ∪ N.TplPlus.all()).
   Kiekvienas namas turi unitazą, praustuvą ir dušą ar vonią. Kiekvienoje WC – unitazas ir praustuvas; kiekvienoje vonioje – praustuvas ir
   dušas ar vonia (unitazas vonioje privalomas, jei name nėra atskiro WC). Prietaisai netelpa į sienas ir nelipa vienas ant kito, durų varčia
   (ketvirtis apskritimo) atsidaro, nuo kiekvienų durų iki kiekvieno prietaiso – laisvas takas ≥ 60 cm (žmogus – 30 cm spindulio skritulys).
   Matuoklis savas (ne autofurnish reachRoom). Paleidimas: node tests/interjeras-vonios.js   (IDS=a,b – tik šie; JSON=failas – visos detalės) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.APP_ROOT || path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); s.end(d); });
}).listen(0);

/* Naršyklės pusė: vieno atidaryto projekto vonių ir WC patikra */
function measure() {
  const N = window.N, G = N.G, p = N.App.p;
  const isToilet = (c) => /^toilet/.test(c), isSink = (c) => /^(sink|laundry-sink)/.test(c), isWash = (c) => /^(shower|bathtub|bath-free)/.test(c);
  const FIX = (c) => isToilet(c) || isSink(c) || isWash(c);
  const box = (it) => { const dm = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180; return { c: [it.x, it.y], u: [Math.cos(a), Math.sin(a)], hw: dm.w / 2, hd: dm.d / 2, h: dm.h, it }; };
  const local = (b, x, y) => { const dx = x - b.c[0], dy = y - b.c[1]; return [dx * b.u[0] + dy * b.u[1], -dx * b.u[1] + dy * b.u[0]]; };
  const boxDist = (b, x, y) => { const [lx, ly] = local(b, x, y); return Math.hypot(Math.max(0, Math.abs(lx) - b.hw), Math.max(0, Math.abs(ly) - b.hd)); };
  const obstacle = (it) => {
    const d = N.ITEMS[it.cat];
    if (!d || d.stairs || d.ceiling || d.outdoor || /rug|kilim|mirror|curtain|art\b|lamp-wall/.test(it.cat) || /^(rug|ikRug|mirror|ikMirror|art|ikArt|curtain|ikCurtain)/.test(d.model || '')) return false;
    if ((it.z != null ? it.z : d.z || 0) >= 60) return false;
    const dm = N.itemDims(it);
    return dm.h >= 25 && dm.w >= 15 && dm.d >= 15;
  };
  const rooms = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3);
  const inRoom = (r) => p.items.filter((it) => it.level === r.level && G.inPoly([it.x, it.y], r.pts));
  const houseWc = rooms.some((r) => r.type === 'wc' && inRoom(r).some((it) => isToilet(it.cat)));
  const out = { rooms: [], house: [] };
  const all = rooms.flatMap(inRoom).map((it) => it.cat);
  if (!all.some(isToilet)) out.house.push('name nėra unitazo');
  if (!all.some(isSink)) out.house.push('name nėra praustuvo');
  if (!all.some(isWash)) out.house.push('name nėra dušo ar vonios');

  for (const r of rooms) {
    if (r.type !== 'bath' && r.type !== 'wc') continue;
    const g = N.levelGeom(p, r.level), its = inRoom(r), bad = [];
    const fix = its.filter((it) => FIX(it.cat)).map(box);
    if (!fix.some((b) => isSink(b.it.cat))) bad.push('nėra praustuvo');
    if (r.type === 'wc' && !fix.some((b) => isToilet(b.it.cat))) bad.push('nėra unitazo');
    if (r.type === 'bath') {
      if (!fix.some((b) => isWash(b.it.cat))) bad.push('nėra dušo ar vonios');
      if (!houseWc && !fix.some((b) => isToilet(b.it.cat))) bad.push('nėra unitazo (name nėra WC)');
    }
    // durys
    const doors = [];
    for (const at of g.openings) {
      if (!at.wall || at.o.kind === 'window' || (at.o.kind !== 'door' && (at.o.sill || 0) >= 40)) continue;
      const fr = N.openingFrame(at), o = at.o;
      const k = (at.wall.t || 10) / 2 + 30;
      for (const sg of [1, -1]) {
        const q = [fr.c[0] + fr.n[0] * sg * k, fr.c[1] + fr.n[1] * sg * k];
        if (!G.inPoly(q, r.pts)) continue;
        const dt = (N.DOOR_TYPES && N.DOOR_TYPES[o.type]) || {};
        doors.push({ at, o, fr, sg, q, style: dt.style || '', t: at.wall.t || 10 });
      }
    }
    // 1) durų varčia atsidaro (tik kai atsidaro į šį kambarį)
    const obst = its.filter(obstacle).map(box);
    for (const d of doors) {
      if (d.o.kind !== 'door' || d.o.type === 'opening' || /sliding|garage|hst|opening/.test(d.style)) continue;
      const s = d.o.flip ? -1 : 1;
      if (s !== d.sg) continue;
      const sv = [d.fr.n[0] * s, d.fr.n[1] * s], f = [-sv[0], -sv[1]];
      const right = [-f[1], f[0]], left = [f[1], -f[0]];
      const leaves = /double/.test(d.style) ? [[right, d.o.w / 2], [left, d.o.w / 2]] : [[d.o.hinge === 'r' ? right : left, d.o.w]];
      for (const [hv, L] of leaves) {
        const H = [d.fr.c[0] + hv[0] * (d.o.w / 2) + sv[0] * (d.t / 2), d.fr.c[1] + hv[1] * (d.o.w / 2) + sv[1] * (d.t / 2)];
        const hit = new Set();
        for (let a = 0; a <= 90; a += 5) for (let rr = 8; rr <= L - 2; rr += 6) {
          const ca = Math.cos((a * Math.PI) / 180), sa = Math.sin((a * Math.PI) / 180);
          const x = H[0] - hv[0] * rr * ca + sv[0] * rr * sa, y = H[1] - hv[1] * rr * ca + sv[1] * rr * sa;
          for (const b of obst) if (boxDist(b, x, y) <= 0) hit.add(b.it.cat);
        }
        if (hit.size) bad.push('durys neatsidaro: ' + [...hit].join('+'));
      }
    }
    // 2) prietaisai telpa: ne sienoje, ne vienas ant kito
    const wallRects = g.walls.filter((w) => w.kind !== 'fence' && w.kind !== 'rail').map((w) => ({ a: w.a, b: w.b, t: w.t || 10 }));
    for (const b of fix) {
      const pts = G.itemPts(b.it, b.hw * 2 - 4, b.hd * 2 - 4);
      if (pts.some((q) => !G.inPoly(q, r.pts) || wallRects.some((w) => { const pr = G.proj(w.a, w.b, q); return pr.t > 0.001 && pr.t < 0.999 && pr.d < w.t / 2 - 1; }))) bad.push('sienoje: ' + b.it.cat);
    }
    const tall = its.filter(obstacle).map(box);
    for (let i = 0; i < tall.length; i++) for (let j = i + 1; j < tall.length; j++) {
      const A = tall[i], B = tall[j];
      if (!FIX(A.it.cat) && !FIX(B.it.cat)) continue;
      const P = G.itemPts(A.it, A.hw * 2 - 3, A.hd * 2 - 3);
      const Q = G.itemPts(B.it, B.hw * 2 - 3, B.hd * 2 - 3);
      const sep = [P, Q].some((S) => S.some((a, k) => { const c = S[(k + 1) % S.length], ax = [-(c[1] - a[1]), c[0] - a[0]]; const pr = (T) => T.map((v) => v[0] * ax[0] + v[1] * ax[1]); const x = pr(P), y = pr(Q); return Math.max(...x) <= Math.min(...y) || Math.max(...y) <= Math.min(...x); }));
      if (!sep) bad.push('persidengia: ' + A.it.cat + '+' + B.it.cat);
    }
    // 3) 60 cm takas nuo durų iki kiekvieno prietaiso (tinklelis 4 cm, žmogus r = 29,5 cm)
    if (doors.length && fix.length) {
      const R = 29.5, CELL = 4, bb = G.bbox(r.pts), M = 70, x0 = bb.x0 - M, y0 = bb.y0 - M, nx = Math.ceil((bb.w + 2 * M) / CELL), ny = Math.ceil((bb.h + 2 * M) / CELL);
      const segs = [];
      for (const w of g.walls) {
        if (w.kind === 'fence' || w.kind === 'rail') continue;
        const Lw = G.dist(w.a, w.b); if (Lw < 1) continue;
        const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw];
        const gaps = g.openings.filter((at) => at.wall === w && (at.o.kind !== 'window' || (at.o.sill || 0) < 40)).map((at) => [at.along - at.o.w / 2, at.along + at.o.w / 2]).sort((a, b) => a[0] - b[0]);
        let s0 = 0;
        const push = (a, b) => { if (b - a > 1) segs.push({ a: [w.a[0] + u[0] * a, w.a[1] + u[1] * a], b: [w.a[0] + u[0] * b, w.a[1] + u[1] * b], t: w.t || 10 }); };
        for (const gp of gaps) { push(s0, gp[0]); s0 = Math.max(s0, gp[1]); }
        push(s0, Lw);
      }
      const free = new Uint8Array(nx * ny);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const x = x0 + (i + 0.5) * CELL, y = y0 + (j + 0.5) * CELL;
        const inDoor = doors.some((d) => { const dx = x - d.fr.c[0], dy = y - d.fr.c[1]; return Math.abs(dx * d.fr.u[0] + dy * d.fr.u[1]) <= Math.max(4, d.o.w / 2 - R) && Math.abs(dx * d.fr.n[0] + dy * d.fr.n[1]) <= d.t / 2 + R + 6; });
        if (!inDoor && !G.inPoly([x, y], r.pts)) continue;
        if (!inDoor && segs.some((s) => { const pr = G.proj(s.a, s.b, [x, y]); return pr.d < s.t / 2 + R; })) continue;
        if (tall.some((b) => boxDist(b, x, y) < R)) continue;
        free[j * nx + i] = 1;
      }
      for (const [di, d] of doors.entries()) {
        const seen = new Uint8Array(nx * ny), st = [];
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const k = j * nx + i, x = x0 + (i + 0.5) * CELL, y = y0 + (j + 0.5) * CELL;
          if (free[k] && Math.hypot(x - d.q[0], y - d.q[1]) < 30) { seen[k] = 1; st.push(k); }
        }
        const cells = [];
        while (st.length) {
          const c = st.pop(), ci = c % nx, cj = (c - ci) / nx; cells.push([x0 + (ci + 0.5) * CELL, y0 + (cj + 0.5) * CELL]);
          for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = ci + a, jj = cj + b; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; const kk = jj * nx + ii; if (free[kk] && !seen[kk]) { seen[kk] = 1; st.push(kk); } }
        }
        if (!cells.length) { bad.push(`durys ${di + 1}: neįeiti (60 cm)`); continue; }
        for (const b of fix) {
          // unitazas ir praustuvas – priėjimas iš priekio; dušas ir vonia – iš bet kurios pusės
          const front = isToilet(b.it.cat) || isSink(b.it.cat);
          const ok = cells.some(([x, y]) => { const [lx, ly] = local(b, x, y); return front ? ly > b.hd && ly <= b.hd + R + 10 && Math.abs(lx) <= b.hw + 6 : boxDist(b, x, y) <= R + 10; });
          if (!ok) bad.push(`durys ${di + 1}: iki ${b.it.cat} nėra 60 cm tako`);
        }
      }
    }
    const rb = G.bbox(r.pts);
    out.rooms.push({ type: r.type, name: r.name || '', level: r.level, w: Math.round(rb.w), d: Math.round(rb.h), area: Math.round(N.roomArea(r) * 10) / 10, doors: doors.length, items: its.map((it) => { const dm = N.itemDims(it); return `${it.cat} ${dm.w}×${dm.d}`; }), bad: [...new Set(bad)] });
  }
  return out;
}

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [];
  pg.on('pageerror', (e) => { if (!/hidden/.test(e.message)) errs.push('PAGEERR: ' + e.message); });
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU|WebGL|favicon/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/', { timeout: 120000 });
  await pg.waitForFunction(() => window.N && N.App && N.TplPlus && N.TplPlus.all, null, { timeout: 120000 });
  let ids = await pg.evaluate(() => [...new Set(N.TEMPLATES.concat(N.TplPlus.all()).map((t) => t.id))]);
  if (process.env.IDS) ids = process.env.IDS.split(',');
  await pg.evaluate('window.__measure = ' + measure.toString());
  const all = {};
  for (let i = 0; i < ids.length; i += 10) {
    Object.assign(all, await pg.evaluate((chunk) => {
      const o = {};
      for (const id of chunk) { try { N.App.newFromTemplate(id); o[id] = window.__measure(); } catch (e) { o[id] = { rooms: [], house: ['KLAIDA ' + e.message] }; } }
      return o;
    }, ids.slice(i, i + 10)));
    if (process.env.V) console.error(Math.min(i + 10, ids.length) + '/' + ids.length);
  }
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(all));
  const kinds = {}, badT = [];
  let rooms = 0, badR = 0, total = 0;
  for (const [id, v] of Object.entries(all)) {
    let n = v.house.length;
    v.house.forEach((s) => { kinds[s] = (kinds[s] || 0) + 1; });
    for (const r of v.rooms) {
      rooms++;
      if (r.bad.length) badR++;
      n += r.bad.length;
      r.bad.forEach((s) => { const k = r.type + ': ' + s.replace(/durys \d+: /, ''); kinds[k] = (kinds[k] || 0) + 1; });
    }
    total += n;
    if (n) badT.push(id);
  }
  const fails = [];
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
  Object.entries(kinds).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log('  ' + v + ' × ' + k));
  ok(total === 0, `vonių ir WC trūkumų 0 (yra ${total}: ${badT.length} šablonų iš ${ids.length}, ${badR} patalpų iš ${rooms})` + (badT.length ? ' – pvz. ' + badT.slice(0, 8).join(', ') : ''));
  ok(errs.length === 0, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); srv.close();
  if (fails.length) process.exit(1);
  console.log('OK: vonios');
})();
