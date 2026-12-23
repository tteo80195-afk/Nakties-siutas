/* Techninė patalpa, skalbykla, radiatoriai, garažas po „Apstatyti visą namą“:
   (1) techninėje (≥ 4 m²) – šilumos šaltinis / boileris, elektros skydas ir vandens įvadas arba filtras; skalbykloje (≥ 3 m²) – skalbimo mašina (ar kolona);
   (2) aptarnavimo zona prieš įrangą ≥ 60 cm (plotis × 60 cm) laisva nuo kitų baldų;
   (3) Inžinerija emit = 'rad': po langais (palangė ≥ 40 cm) 25 cm zonoje baldų nėra; emit = 'ufh': apribojimo nėra (grindinis šildymas);
   (4) garaže automobilis arčiau garažo vartų nei asmeninių durų.
   Šablonai: ≥ 12 reprezentatyvių + kas N-tas (PILNAI=1 – visi). Paleidimas: node tests/interjeras-technine.js */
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
  const step = process.env.PILNAI ? 1 : 10;
  const REP = ['seimos-100', 'erdvus-120', 'su-rusiu', 'dviaukstis-180', 'pusantro-160', 'vienslaitis-100', 'barn-90', 'cabin-40', 'g-1-0-3-1', 'g-2-1-4-1', 'inf-2a-0r-4m-02', 'inf-1a-0r-3m-04', 'su-garazu-180', 'vila-220'];
  const R = await pg.evaluate(({ step, REP }) => {
    const all = [], seen = new Set(); N.TEMPLATES.concat(N.TplPlus.all()).forEach((t) => { if (!seen.has(t.id)) { seen.add(t.id); all.push(t.id); } });
    const ids = REP.filter((i) => seen.has(i)); all.forEach((id, i) => { if (i % step === 0 && !ids.includes(id)) ids.push(id); });
    const G = N.G, out = { tpl: 0, tech: 0, laundry: 0, noTech: [], noLaundry: [], svc: [], radIn: [], radWins: 0, ufhIn: 0, cars: 0, carBad: [] };
    const EQ = /^(heatpump-in|recup|water-heater|buffer-tank|boiler-gas|water-filter|elec-panel|net-rack|washer|dryer|ik-(laundry-(set|tower|pedestal)|waterin|recup|heat|filter|vacuum|smart))/;
    const edgeOf = (r, q) => { let best = null; for (let i = 0; i < r.pts.length; i++) { const a = r.pts[i], b2 = r.pts[(i + 1) % r.pts.length], dx = b2[0] - a[0], dy = b2[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L)) : 0, d = Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); if (!best || d < best.d) best = { d, ux: dx / Math.sqrt(L || 1), uy: dy / Math.sqrt(L || 1) }; } return best; };
    const run = (id, emit) => {
      N.App.newFromTemplate(id); const p = N.App.p; p.utilities = Object.assign({}, p.utilities || {}, { emit });
      p.items = p.items.filter((it) => { const c = N.ITEMS[it.cat]; return !c || c.outdoor || c.stairs; });
      N.furnishHouse(p, { userItems: 'replace', decor: true }); return p;
    };
    for (const id of ids) {
      const p = run(id, 'ufh'); out.tpl++;
      for (const r of p.rooms) {
        if (!N.canFurnish(r)) continue; const a = N.roomArea(r), its = N.roomItems(p, r), has = (re) => its.some((it) => re.test(it.cat));
        const nd = p.openings.filter((o) => o.kind === 'door' && o.level === r.level && edgeOf(r, [o.x, o.y]).d < 25).length; // 2+ durų < 6 m² techninė – plano geometrija (→ P), ne apstatymo kaltė
        if (r.type === 'tech' && a >= 4 && !(nd >= 2 && a < 6)) { out.tech++; if (!(has(/heatpump|boiler|water-heater|buffer|ik-heat/) && has(/elec-panel|ik-elpanel/))) out.noTech.push(id + ':' + a.toFixed(1)); }
        if (r.type === 'laundry' && a >= 3) { out.laundry++; if (!has(/^washer|ik-laundry-(set|tower|pedestal|combo)|ik-washer/)) out.noLaundry.push(id + ':' + a.toFixed(1)); }
        if (r.type === 'tech' || r.type === 'laundry') for (const it of its) { // aptarnavimo zona 60 cm
          if (!EQ.test(it.cat)) continue; const c = N.ITEMS[it.cat] || {}, dm = N.itemDims(it), a2 = ((it.rot || 0) * Math.PI) / 180;
          const rot = (x, y) => [x * Math.cos(a2) - y * Math.sin(a2) + it.x, x * Math.sin(a2) + y * Math.cos(a2) + it.y];
          const zone = [rot(-dm.w / 2 + 4, dm.d / 2 + 5), rot(dm.w / 2 - 4, dm.d / 2 + 5), rot(dm.w / 2 - 4, dm.d / 2 + 58), rot(-dm.w / 2 + 4, dm.d / 2 + 58)]; // 60 cm zona su 4–5 cm paklaida (apstatymo apvalinimas)
          const blk = its.find((o) => o !== it && !((N.ITEMS[o.cat] || {}).ceiling) && ((o.z || (N.ITEMS[o.cat] || {}).z || 0) < 120) && (N.ITEMS[o.cat] || {}).model !== 'rug' && !/rug|ik-rug/.test(o.cat) && (() => { const d2 = N.itemDims(o), P = G.itemPts(o, d2.w, d2.d); return P.some((q) => G.inPoly(q, zone)) || zone.some((q) => G.inPoly(q, P)); })());
          if (blk) out.svc.push(id + ':' + it.cat + ' ← ' + blk.cat);
        }
      }
      // garažas: automobilis arčiau vartų nei asmeninių durų (± 100 cm: 4,5 m automobilio centras nuo vartų ≥ 225 cm, todėl tikrinamas atstumas iki centro su atsarga)
      for (const r of p.rooms.filter((q) => q.type === 'garage')) {
        const ops = p.openings.filter((o) => o.kind === 'door' && o.level === r.level && edgeOf(r, [o.x, o.y]).d < 25), gates = ops.filter((o) => /garage/.test((N.DOOR_TYPES[o.type] || {}).style || '')), pers = ops.filter((o) => !gates.includes(o));
        if (!gates.length || !pers.length) continue;
        for (const car of N.roomItems(p, r).filter((it) => it.cat === 'car')) { out.cars++; const segD = (o) => { const e = edgeOf(r, [o.x, o.y]), W = (o.w || 100) / 2, t = Math.max(-W, Math.min(W, (car.x - o.x) * e.ux + (car.y - o.y) * e.uy)); return Math.hypot(car.x - o.x - e.ux * t, car.y - o.y - e.uy * t); }; // atstumas iki angos (ne centro)
          const dg = Math.min(...gates.map(segD)), dp = Math.min(...pers.map(segD)); if (dg > dp + 100) out.carBad.push(id + ': vartai ' + Math.round(dg) + ' > durys ' + Math.round(dp)); }
      }
    }
    // radiatoriai: emit = 'rad' – po langais tuščia; 'ufh' – kontrolinis (be apribojimo)
    const radIds = ids.slice(0, 10);
    for (const id of radIds) {
      const p = run(id, 'rad');
      for (const r of p.rooms) { if (!N.canFurnish(r)) continue;
        for (const o of p.openings.filter((q) => q.kind === 'window' && q.level === r.level && (q.sill || 0) >= 40 && edgeOf(r, [q.x, q.y]).d < 25)) {
          out.radWins++; const e = edgeOf(r, [o.x, o.y]); let nx = -e.uy, ny = e.ux; if (!G.inPoly([o.x + nx * 40, o.y + ny * 40], r.pts)) { nx = -nx; ny = -ny; }
          const W = o.w || 100, zone = [[-W / 2, 2], [W / 2, 2], [W / 2, 22], [-W / 2, 22]].map(([a, d]) => [o.x + e.ux * a + nx * d, o.y + e.uy * a + ny * d]);
          for (const it of N.roomItems(p, r)) { const c = N.ITEMS[it.cat] || {}, dm = N.itemDims(it), z0 = it.z != null ? it.z : c.z || 0; if (c.ceiling || c.model === 'rug' || c.model === 'ikRug' || z0 >= Math.min(o.sill, 100) || dm.h < 10 || /curtain|blind|plant|lamp/.test(it.cat)) continue; const P = G.itemPts(it, dm.w, dm.d); if (P.some((q) => G.inPoly(q, zone)) || zone.some((q) => G.inPoly(q, P))) out.radIn.push(id + ':' + it.cat + '@' + r.type); } } }
    }
    return out;
  }, { step, REP });
  const probs = { 'techninė be pagrindinės įrangos': R.noTech, 'skalbykla be skalbimo mašinos': R.noLaundry, 'aptarnavimo zona < 60 cm': R.svc, 'baldai po langu (radiatorių zona)': R.radIn, 'automobilis arčiau durų nei vartų': R.carBad };
  const bad = Object.entries(probs).filter(([, v]) => v.length);
  console.log(`${bad.length ? 'FAIL' : 'OK  '} ${R.tpl} šablonai: techninių ${R.tech}, skalbyklų ${R.laundry}, automobilių ${R.cars}, langų su radiatoriumi ${R.radWins}` + bad.map(([k, v]) => `\n     ${k}: ${v.length} (${v.slice(0, 4).join('; ')})`).join(''));
  const md = ['# Techninė patalpa, skalbykla, radiatoriai, garažas', '', `Šablonų: ${R.tpl}; techninių patalpų: ${R.tech}; skalbyklų: ${R.laundry}; automobilių garažuose: ${R.cars}; langų (emit = rad): ${R.radWins}`, '', '| Patikra | Pažeidimų |', '|---|---|', ...Object.entries(probs).map(([k, v]) => `| ${k} | ${v.length} |`), ''];
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'reports', 'technine-skalbykla.md'), md.join('\n'));
  if (errs.length) console.log(errs.join('\n'));
  await b.close(); srv.close();
  const n = bad.length + errs.length; console.log(n ? 'TECHNINE: ' + n + ' KLAIDOS' : 'OK: techninė patalpa'); process.exit(n ? 1 : 0);
})();
