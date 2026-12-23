/* Autofurnish nestandartiniuose kambariuose: įstrižos sienos (trapecija, lygiagretainis, pasuktas kambarys), L forma, nukirstas kampas, erkeris,
   mansarda (nuožulnios lubos), rūsys. Sintetiniai projektai (vienas kambarys, išorinės sienos 30 cm) + pasukimai ir durų / langų variantai.
   Tikrinama po „Apstatyti“ (replace + dekoras): (1) baldai neperkerta sienų (kampai ≥ 14 cm nuo kraštų, viduje), (2) durų atsidarymo zona ir langai neužstoti,
   (3) baldai nesutampa, (4) pagrindiniai baldai (svetainė – sofa, miegamasis – lova), (5) FurnCheck be kietų pažeidimų.
   Paleidimas: node tests/interjeras-nestandartiniai.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); s.end(d); });
}).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [];
  pg.on('pageerror', (e) => { if (!/hidden/.test(e.message)) errs.push('PAGEERR: ' + e.message); });
  await pg.goto('http://localhost:' + srv.address().port + '/', { timeout: 90000 }); await pg.waitForTimeout(1500);
  const R = await pg.evaluate(() => {
    const A = N.App, G = N.G, out = { cases: 0, wall: [], door: [], win: [], over: [], basic: [], hard: [], items: 0 };
    const rot = (pts, deg, cx, cy) => { const a = (deg * Math.PI) / 180; return pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]); };
    const SH = {
      trapezoid: { type: 'living', pts: [[0, 0], [700, 0], [560, 450], [140, 450]], door: [2, 0.5], wins: [[0, 0.5], [1, 0.5]] },
      lygiagretainis: { type: 'living', pts: [[0, 0], [650, 0], [800, 420], [150, 420]], door: [3, 0.5], wins: [[0, 0.5], [1, 0.5]] },
      L: { type: 'living', pts: [[0, 0], [800, 0], [800, 300], [400, 300], [400, 600], [0, 600]], door: [4, 0.5], wins: [[0, 0.3], [1, 0.5], [3, 0.5]] },
      nukirstas: { type: 'bedroom', pts: [[0, 0], [400, 0], [500, 100], [500, 420], [0, 420]], door: [4, 0.25], wins: [[0, 0.5], [2, 0.5]] },
      erkeris: { type: 'living', pts: [[0, 0], [250, 0], [250, -70], [450, -70], [450, 0], [700, 0], [700, 500], [0, 500]], door: [6, 0.8], wins: [[2, 0.5], [4, 0.5], [5, 0.5]] },
      erkerisMiegamasis: { type: 'bedroom', pts: [[0, 0], [150, 0], [150, -60], [330, -60], [330, 0], [480, 0], [480, 420], [0, 420]], door: [6, 0.7], wins: [[2, 0.5], [4, 0.5]] },
      pasuktas: { type: 'living', pts: rot([[0, 0], [600, 0], [600, 450], [0, 450]], 30, 300, 225), door: [3, 0.5], wins: [[0, 0.5], [1, 0.5]] },
      pasuktasMiegamasis: { type: 'bedroom', pts: rot([[0, 0], [420, 0], [420, 380], [0, 380]], 52, 210, 190), door: [2, 0.3], wins: [[0, 0.5]] },
      istrizasMiegamasis: { type: 'bedroom', pts: [[0, 0], [420, 60], [420, 400], [0, 330]], door: [3, 0.3], wins: [[0, 0.5]] },
    };
    const edgeOf = (pts, q) => { let best = null; for (let i = 0; i < pts.length; i++) { const a = pts[i], b2 = pts[(i + 1) % pts.length], dx = b2[0] - a[0], dy = b2[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L)) : 0, d = Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); if (!best || d < best.d) best = { d, ux: dx / Math.sqrt(L || 1), uy: dy / Math.sqrt(L || 1) }; } return best; };
    const distEdges = (pts, q) => Math.min(...pts.map((a, i) => { const b2 = pts[(i + 1) % pts.length], dx = b2[0] - a[0], dy = b2[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L)) : 0; return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); }));
    for (const [name, S0] of Object.entries(SH)) for (const variant of [0, 1, 2]) {
      A.newFromTemplate('seimos-100'); const p = A.p; p.items = []; p.walls = []; p.openings = []; p.rooms = [];
      const S = JSON.parse(JSON.stringify(S0));
      if (variant === 1) { S.door[0] = (S.door[0] + 2) % S.pts.length; } // durys kitoje sienoje
      if (variant === 2) S.pts = rot(S.pts, 17, 300, 250); // papildomas pasukimas
      const pts = S.pts.map((q) => [Math.round(q[0] + 1500), Math.round(q[1] + 1500)]);
            p.rooms.push({ id: 'r1', type: S.type, name, level: 0, pts, floor: 'floor-wood', wall: '#f2f2ef', ceil: '#ffffff' });
      const at = (e, t) => { const a = pts[e], b2 = pts[(e + 1) % pts.length]; return [a[0] + (b2[0] - a[0]) * t, a[1] + (b2[1] - a[1]) * t]; };
      const dp = at(S.door[0], S.door[1]); p.openings.push({ id: 'd1', level: 0, kind: 'door', type: 'int-groove', x: dp[0], y: dp[1], w: 90, h: 210, sill: 0 });
      S.wins.forEach(([e, t], i) => { if (e === S.door[0]) return; const q = at(e, t); p.openings.push({ id: 'win' + i, level: 0, kind: 'window', x: q[0], y: q[1], w: 120, h: 120, sill: 90, style: 'single', frame: 'pvc', color: '#2f3338' }); });
      p._rev = (p._rev || 0) + 1; // geometrijos talpykla pagal _rev
      try { N.furnishHouse(p, { userItems: 'replace', decor: true }); } catch (e) { out.hard.push(name + '/' + variant + ': ' + e.message); continue; }
      out.cases++; const r = p.rooms[0], its = N.roomItems(p, r).filter((it) => { const c = N.ITEMS[it.cat] || {}; return !c.ceiling; }); const tag = name + '/' + variant;
      const floor = its.filter((it) => { const c = N.ITEMS[it.cat] || {}; return !/curtain|blind|lamp/.test(it.cat) && !(c.z >= 100 || it.z >= 100) && c.model !== 'rug' && c.model !== 'ikRug' && N.itemDims(it).h >= 25; });
      for (const it of its) { out.items++; const dm = N.itemDims(it), P = G.itemPts(it, dm.w, dm.d), c = N.ITEMS[it.cat] || {};
        if (P.some((q) => !G.inPoly(q, pts) || distEdges(pts, q) < 14)) out.wall.push(tag + ':' + it.cat); }
      for (const o of p.openings) { const e = edgeOf(pts, [o.x, o.y]); let nx = -e.uy, ny = e.ux; if (!G.inPoly([o.x + nx * 40, o.y + ny * 40], pts)) { nx = -nx; ny = -ny; } const W = o.w;
        for (const it of floor) { const c = N.ITEMS[it.cat] || {}, dm = N.itemDims(it), z0 = it.z != null ? it.z : c.z || 0, top = z0 + dm.h; if (/curtain|blind|lamp|plant|^art|ik-(art|clock|curtain|blind|plant|vase|candle)|mirror-floor|shelf-deco/.test(it.cat)) continue; const P = G.itemPts(it, dm.w, dm.d);
          if (o.kind === 'door') { const zone = [[-W / 2 - 5, 3], [W / 2 + 5, 3], [W / 2 + 5, 60], [-W / 2 - 5, 60]].map(([a, d]) => [o.x + e.ux * a + nx * d, o.y + e.uy * a + ny * d]); if (P.some((q) => G.inPoly(q, zone)) || zone.some((q) => G.inPoly(q, P))) out.door.push(tag + ':' + it.cat); }
          else { if (top <= o.sill) continue; const zone = [[-W / 2 + 6, 0], [W / 2 - 6, 0], [W / 2 - 6, 30], [-W / 2 + 6, 30]].map(([a, d]) => [o.x + e.ux * a + nx * d, o.y + e.uy * a + ny * d]); if (P.some((q) => G.inPoly(q, zone)) || zone.some((q) => G.inPoly(q, P))) out.win.push(tag + ':' + it.cat + '@' + Math.round(it.x) + ',' + Math.round(it.y) + ' win ' + Math.round(o.x) + ',' + Math.round(o.y) + ' dm ' + JSON.stringify(N.itemDims(it)) + ' rot' + it.rot); } } }
      for (let i = 0; i < floor.length; i++) for (let j = i + 1; j < floor.length; j++) { const a = floor[i], bb = floor[j], da = N.itemDims(a), db = N.itemDims(bb); if (a.parent === bb.id || bb.parent === a.id) continue; const Pa = G.itemPts(a, da.w, da.d), Pb = G.itemPts(bb, db.w, db.d); if (G.clipConvex) { const c2 = G.clipConvex(Pa, Pb); if (c2 && c2.length >= 3 && G.absArea(c2) > 40) out.over.push(tag + ':' + a.cat + '×' + bb.cat); } }
      if (/^erkeris/.test(name) && !its.some((it) => it.cat === 'armchair' || it.cat === 'dining-round')) out.basic.push(tag + ' (erkeryje nieko)');
      const need = S.type === 'living' ? /^sofa/ : /^bed/; if (!its.some((it) => need.test(it.cat))) out.basic.push(tag);
      const iss = N.FurnCheck ? N.FurnCheck.compute(p, 0).filter((x) => x.room === 'r1' && (x.kind === 'wall' || x.kind === 'item' || x.kind === 'door')) : []; if (iss.length) out.hard.push(tag + ': ' + iss.map((x) => x.kind).join(','));
    }
    // mansarda (nuožulnios lubos) ir rūsys – esami šablonai: baldai po šlaitu telpa, nekerta sienų, durų zona laisva, miegamajame – lova
    out.roof = []; out.tplCases = 0; out.tplBasic = [];
    for (const id of ['mansarda-130', 'klasika-mansarda', 'pusantro-160', 'inf-ma-0r-3m-02', 'inf-ma-0r-4m-06', 'su-rusiu', 'g-1-1-2-1']) {
      A.newFromTemplate(id); const p = A.p; p.items = p.items.filter((it) => { const c = N.ITEMS[it.cat]; return !c || c.outdoor || c.stairs; });
      N.furnishHouse(p, { userItems: 'replace', decor: true }); out.tplCases++;
      const att = N.Attic && N.Attic.info ? N.Attic.info(p) : null;
      for (const r of p.rooms) { if (!N.canFurnish(r)) continue; const its = N.roomItems(p, r).filter((it) => !(N.ITEMS[it.cat] || {}).ceiling);
        if (r.type === 'bedroom' && N.roomArea(r) >= 8 && !its.some((it) => /^bed/.test(it.cat))) out.tplBasic.push(id + ':' + r.type);
        for (const it of its) { const c = N.ITEMS[it.cat] || {}, dm = N.itemDims(it), P = G.itemPts(it, dm.w, dm.d);
          if (P.some((q) => !G.inPoly(q, r.pts) || distEdges(r.pts, q) < 5)) out.wall.push(id + ':' + it.cat); // pertvarų storis 12 cm → ≥ 5 cm nuo ašies
          if (att && att.li === r.level && c.model !== 'rug' && !(c.z >= 100 || it.z >= 100)) { const top = (it.z != null ? it.z : c.z || 0) + dm.h; if (P.some((q) => N.Attic.ceilAt(p, q[0], q[1]) < top + 1)) out.roof.push(id + ':' + it.cat); } } }
    }
    // antra šviesa: viršutinio aukšto holas paverčiamas tuštuma – joje baldų nėra, apatiniame aukšte lubų šviestuvai nekabo ore (virš tuštumos lubų nėra)
    out.voidBad = [];
    { A.newFromTemplate('dviaukstis-180'); const p = A.p, hall = p.rooms.filter((r) => r.level === 1 && /hall|corridor/.test(r.type)).sort((a, b) => N.roomArea(b) - N.roomArea(a))[0];
      if (!hall) out.voidBad.push('šablone nėra holo'); else { hall.type = 'void'; p._rev = (p._rev || 0) + 1; N.furnishHouse(p, { userItems: 'replace', decor: true });
        if (N.roomItems(p, hall).length) out.voidBad.push('tuštumoje yra baldų');
        for (const it of p.items) if (it.level === 0 && (N.ITEMS[it.cat] || {}).ceiling && G.inPoly([it.x, it.y], hall.pts)) out.voidBad.push('lubų šviestuvas virš tuštumos: ' + it.cat);
        for (const r of p.rooms.filter((q) => q.level === 1 && q !== hall)) for (const it of N.roomItems(p, r)) { const dm = N.itemDims(it); if (G.itemPts(it, dm.w, dm.d).some((q) => G.inPoly(q, hall.pts) && distEdges(hall.pts, q) > 3)) out.voidBad.push('baldas tuštumoje: ' + it.cat); } } }
    return out;
  });
  const bad =  ['wall', 'door', 'win', 'over', 'basic', 'hard'].filter((k) => R[k].length);
  console.log(`${bad.length ? 'FAIL' : 'OK  '} ${R.cases} nestandartinių atvejų (${R.items} baldų): perkerta sienas ${R.wall.length}, durų zona ${R.door.length}, langai ${R.win.length}, sutampa ${R.over.length}, be pagrindinių ${R.basic.length}, FurnCheck ${R.hard.length}; pastogė / rūsys (${R.tplCases} šablonai): baldai aukščiau už šlaitą ${R.roof.length}, miegamasis be lovos ${R.tplBasic.length}; antra šviesa (tuštuma): ${R.voidBad.length}` + bad.map((k) => `\n     ${k}: ${R[k].slice(0, 5).join('; ')}`).join(''));
  if (errs.length) console.log(errs.join('\n'));
  await b.close(); srv.close();
  const n = bad.length + errs.length; console.log(n ? 'NESTANDARTINIAI: ' + n + ' KLAIDOS' : 'OK: nestandartiniai kambariai'); process.exit(n ? 1 : 0);
})();
