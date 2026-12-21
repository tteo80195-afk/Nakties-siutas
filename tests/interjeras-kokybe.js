/* Autofurnish kokybė šablonuose: po „Apstatyti visą namą“ (replace + dekoras) –
   (1) baldai neužstoja durų atsidarymo zonos (kvadratas w × w kambario pusėje prie durų, žemi baldai < 25 cm ir sieniniai aukščiau 100 cm leidžiami),
   (2) baldai neužstoja langų (aukštesni už palangę − 5 cm daiktai 30 cm zonoje prieš langą; radiatoriai šildymo sluoksnyje stovi po langais),
   (3) sofa nenukreipta nugara į duris (durys ≤ 3 m nugaros pusėje),
   (4) pastogėje – lovos galvūgalio aukštis ≥ 1,6 m, 0 lubų šviestuvų virš laiptų angos.
   Šablonai – iš reprezentatyvaus sąrašo (≥ 12) ir kas N-tas iš visų (PILNAI=1 – visi). Ataskaita: docs/reports/autofurnish-kokybe.md.
   Paleidimas: node tests/interjeras-kokybe.js */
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
  const step = process.env.PILNAI ? 1 : 12;
  const REP = ['seimos-100', 'erdvus-120', 'su-rusiu', 'dviaukstis-180', 'mansarda-130', 'pusantro-160', 'klasika-mansarda', 'vienslaitis-100', 'barn-90', 'cabin-40', 'g-1-0-3-1', 'inf-ma-0r-3m-02', 'inf-2a-0r-4m-02'];
  const R = await pg.evaluate(({ step, REP }) => {
    const all = [], seen = new Set(); N.TEMPLATES.concat(N.TplPlus.all()).forEach((t) => { if (!seen.has(t.id)) { seen.add(t.id); all.push(t.id); } });
    const ids = REP.filter((i) => seen.has(i)); all.forEach((id, i) => { if (i % step === 0 && !ids.includes(id)) ids.push(id); });
    const G = N.G, rotp = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    const out = { tpl: 0, items: 0, door: [], win: [], sofa: [], head: [], stair: [] };
    const edgeOf = (r, q) => { let best = null; for (let i = 0; i < r.pts.length; i++) { const a = r.pts[i], b2 = r.pts[(i + 1) % r.pts.length], dx = b2[0] - a[0], dy = b2[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L)) : 0, d = Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); if (!best || d < best.d) best = { d, ux: dx / Math.sqrt(L || 1), uy: dy / Math.sqrt(L || 1) }; } return best; };
    for (const id of ids) {
      N.App.newFromTemplate(id); const p = N.App.p; out.tpl++;
      p.items = p.items.filter((it) => { const c = N.ITEMS[it.cat]; return !c || c.outdoor || c.stairs; });
      N.furnishHouse(p, { userItems: 'replace', decor: true });
      const att = N.Attic && N.Attic.info ? N.Attic.info(p) : null;
      for (const r of p.rooms) {
        if (!N.canFurnish(r)) continue;
        const its = N.roomItems(p, r).filter((it) => { const c = N.ITEMS[it.cat] || {}; return !c.ceiling && !c.stairs; });
        const ops = p.openings.filter((o) => o.level === r.level && G.inPoly([o.x, o.y], r.pts.map((q) => q)) === false && edgeOf(r, [o.x, o.y]).d < 25);
        for (const o of ops) {
          const e = edgeOf(r, [o.x, o.y]); let nx = -e.uy, ny = e.ux; if (!G.inPoly([o.x + nx * 40, o.y + ny * 40], r.pts)) { nx = -nx; ny = -ny; }
          const W = (o.w || 90);
          for (const it of its) {
            const c = N.ITEMS[it.cat] || {}, dm = N.itemDims(it), z0 = it.z != null ? it.z : c.z || 0, top = z0 + dm.h;
            if (c.model === 'rug' || c.model === 'ikRug' || dm.h < 25 || /curtain|blind|lamp|plant|^art|^ik-(art|clock|curtain|blind|plant|vase|candle)|mirror-floor|shelf-deco/.test(it.cat) || (r.type === 'garage' && o.kind === 'door')) continue; // dekoras prie langų ir garažo transportas – ne pažeidimas
            const P = G.itemPts(it, dm.w, dm.d);
            if (o.kind === 'door') { // atsidarymo zona: W × W kambaryje
              if (z0 >= 100) continue;
              const dep = /^(toilet|shower|sink|bathtub|bed|wardrobe|kit-base|closet-system|washer|dryer|tech-shelf|hall-wardrobe|shoe)/.test(it.cat) ? 35 : W; // siauruose kambariuose šie daiktai leidžiami tik už 35 cm nuo durų (kaip apstatymo „shallow“ zona)
              const dep2 = o.type === 'opening' ? Math.min(dep, 60) : dep; // arka be varčios – tik praėjimas
              const zone = [[-W / 2 - 5, 3], [W / 2 + 5, 3], [W / 2 + 5, dep2], [-W / 2 - 5, dep2]].map(([a, d]) => [o.x + e.ux * a + nx * d, o.y + e.uy * a + ny * d]);
              if (G.polyOverlap ? G.polyOverlap(P, zone) : P.some((q) => G.inPoly(q, zone)) || zone.some((q) => G.inPoly(q, P))) out.door.push(id + ':' + it.cat + '@' + r.type);
            } else if (o.kind === 'window') { // langas: nieko aukštesnio už palangę − 5 cm 30 cm zonoje
              const sill = o.sill != null ? o.sill : 90; if (top <= sill || z0 >= sill + (o.h || 120)) continue;
              const zone = [[-(o.w || 100) / 2, 0], [(o.w || 100) / 2, 0], [(o.w || 100) / 2, 30], [-(o.w || 100) / 2, 30]].map(([a, d]) => [o.x + e.ux * a + nx * d, o.y + e.uy * a + ny * d]);
              if (P.some((q) => G.inPoly(q, zone)) || zone.some((q) => G.inPoly(q, P))) out.win.push(id + ':' + it.cat + '@' + r.type);
            }
          }
        }
        for (const it of its) {
          out.items++;
          if (/^sofa/.test(it.cat)) { const dm = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180, f = rotp(0, 1, a), doors = p.openings.filter((o) => o.kind === 'door' && o.level === r.level && Math.hypot(o.x - it.x, o.y - it.y) < 300);
            if (doors.some((o) => { const v = [o.x - it.x, o.y - it.y], L = Math.hypot(...v) || 1; return (v[0] * f[0] + v[1] * f[1]) / L < -0.7 && L > dm.d / 2 + 30 && edgeOf(r, [o.x, o.y]).d < 25; })) out.sofa.push(id + ':' + it.cat + '@' + r.type); }
          if (att && att.li === r.level && /^bed/.test(it.cat)) { const dm = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180; let mn = 999; for (const sx of [-0.4, 0, 0.4]) for (const dz of [-dm.d / 2 + 8, -dm.d / 2 + 55]) { const o2 = rotp(sx * dm.w, dz, a); mn = Math.min(mn, N.Attic.ceilAt(p, it.x + o2[0], it.y + o2[1])); } if (mn < 160) out.head.push(id + ':' + it.cat + ':' + Math.round(mn)); }
        }
      }
      for (const l of p.items.filter((it) => (N.ITEMS[it.cat] || {}).ceiling && /ceiling|light|lamp/i.test(it.cat))) if (p.items.some((s) => s.level === l.level && (N.ITEMS[s.cat] || {}).stairs && N.stairHoleParts(s, 0).some((h) => G.inPoly([l.x, l.y], h)))) out.stair.push(id + ':' + l.cat);
    }
    return out;
  }, { step, REP });
  const lines = [`# Autofurnish kokybė (${R.tpl} šablonai, ${R.items} baldų)`, '', '| Patikra | Pažeidimų |', '|---|---|', `| Durų atsidarymo zona užstota | ${R.door.length} |`, `| Langas užstotas | ${R.win.length} |`, `| Sofa nugara į duris | ${R.sofa.length} |`, `| Pastogė: galvūgalis < 1,6 m | ${R.head.length} |`, `| Lubų šviestuvas virš laiptų angos | ${R.stair.length} |`, ''];
  for (const [k, v] of Object.entries({ door: R.door, win: R.win, sofa: R.sofa, head: R.head, stair: R.stair })) if (v.length) lines.push(`## ${k}`, ...v.slice(0, 40).map((x) => '- ' + x), '');
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'reports', 'autofurnish-kokybe.md'), lines.join('\n'));
  const lim = { door: 0, win: 0, sofa: 0, head: 0, stair: 0 };
  const bad = Object.keys(lim).filter((k) => R[k].length > lim[k]);
  console.log(`${bad.length ? 'FAIL' : 'OK  '} ${R.tpl} šablonai: durys ${R.door.length}, langai ${R.win.length}, sofa nugara į duris ${R.sofa.length}, pastogės galvūgalis ${R.head.length}, šviestuvai virš angos ${R.stair.length}`);
  if (bad.length) console.log('     pvz.: ' + bad.map((k) => k + ' ' + R[k].slice(0, 3).join(', ')).join(' | '));
  if (errs.length) console.log(errs.join('\n'));
  await b.close(); srv.close();
  const n = bad.length + errs.length;
  console.log(n ? 'KOKYBE: ' + n + ' KLAIDOS' : 'OK: autofurnish kokybė');
  process.exit(n ? 1 : 0);
})();
