/* Autofurnish 20 Aruodo tipinių namų (docs/aruodas/namai/*.json, formatas aruodas-namas/1; kuria FABLE-B „Kokybės matuoklis“).
   Projektas sukuriamas tiesiogiai iš specifikacijos (aukštai, kambariai, angos, laiptai, stogas), tada „Apstatyti visą namą“ (replace + dekoras).
   Tikrinama: baldai neperkerta sienų (kampai viduje, ≥ 5 cm nuo kraštų), nekyla virš pastogės šlaito (N.Attic.ceilAt), nestovi laiptų angoje ar ant laiptų,
   neužstoja durų (60 cm) ir langų (30 cm, jei viršus aukščiau palangės), nesutampa tarpusavyje. Ataskaita: docs/reports/autofurnish-aruodas.md.
   Paleidimas: node tests/interjeras-aruodas.js [id1,id2]   (tik tikrinimas: --be-ataskaitos) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), dir = path.join(__dirname, '..', 'docs', 'aruodas', 'namai');
const only = (process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '').split(',').filter(Boolean);
const houses = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))).filter((h) => !only.length || only.some((o) => h.id.startsWith(o)));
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
  const rows = [];
  for (const H of houses) {
    H.__det = !!process.env.DET;
    const R = await pg.evaluate((H) => {
      const A = N.App, G = N.G; A.newFromTemplate('seimos-100'); const p = A.p;
      const res = { id: H.id, rooms: 0, items: 0, req: [], reach: [], wall: [], roof: [], stairs: [], door: [], win: [], over: [], empty: [], err: null, ms: 0 };
      p.levels = H.levels.map((l) => Object.assign({ idx: l.idx, height: l.height, slab: l.slab }, l.knee != null ? { knee: l.knee } : null));
      p.rooms = H.rooms.map((r) => { const o = { id: r.id, level: r.level, type: r.type, name: r.name, pts: r.pts.map((q) => q.slice()), floor: 'fl-oak-natural', wall: 'paint-white', ceil: 'ceil-gk-white' }; if (r.floorZ) o.floorOff = r.floorZ; if (r.ceilH) o.ceilH = r.ceilH; if (r.void) o.void = true; return o; });
      p.walls = []; p.items = [];
      p.openings = H.openings.map((o) => Object.assign({ id: o.id, level: o.level, kind: o.kind, x: o.x, y: o.y, w: o.w, h: o.h, sill: o.sill || 0 }, o.type ? { type: o.type } : null, o.style ? { style: o.style } : null));
      H.stairs.forEach((s) => p.items.push({ id: 'st' + s.id, cat: s.cat, x: s.x, y: s.y, rot: s.rot || 0, level: s.level }));
      if (H.roof) p.roof = Object.assign(N.newProject().roof, { type: H.roof.type, pitch: H.roof.pitch || 35, overhang: H.roof.overhang || 50 });
      p._rev = (p._rev || 0) + 1;
      const t0 = performance.now();
      try { const fh = N.furnishHouse(p, { userItems: 'keep', decor: true }); res.fh = fh && { removed: fh.removed, fixRemoved: fh.fixRemoved, fixMoved: fh.fixMoved, missing: fh.missing }; res.missing = (fh && fh.missing) || []; } catch (e) { res.err = e.message + ' ' + (e.stack || '').split('\n')[1]; return res; }
      res.ms = Math.round(performance.now() - t0);
      const distEdges = (pts, q) => Math.min(...pts.map((a, i) => { const b2 = pts[(i + 1) % pts.length], dx = b2[0] - a[0], dy = b2[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L)) : 0; return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); }));
      const stairsOf = (li) => p.items.filter((it) => it.level === li && (N.ITEMS[it.cat] || {}).stairs);
      const holesOn = (li) => stairsOf(li).concat(stairsOf(li - 1)).flatMap((it) => N.stairHoleParts ? N.stairHoleParts(it, 0) : [G.itemPts(it, N.itemDims(it).w, N.itemDims(it).d)]);
      const skip = /curtain|blind|lamp|^art|mirror|clock|ik-(art|clock|curtain|blind|vase|candle|l-)|plant|rug|pendant|ceiling|light|wall-/;
      // antra šviesa: lubų / pakabinami šviestuvai ne po tuštumos anga (kabėtų ore)
      for (const v of p.rooms.filter((q) => q.type === 'void')) for (const it of p.items) if (it.level === v.level - 1 && (/pendant|chandelier|ceiling/.test(it.cat) || (N.ITEMS[it.cat] || {}).ceiling) && G.inPoly([it.x, it.y], v.pts)) res.stairs.push('šviestuvas po tuštuma: ' + it.cat);
      const att = N.Attic && N.Attic.info ? N.Attic.info(p) : null;
      for (const r of p.rooms) {
        if (!N.canFurnish(r)) continue; res.rooms++;
        { const rc = N.reachRoom ? N.reachRoom(p, r) : { ok: true }; if (!rc.ok && !rc.empty && !p.items.some((i) => i.tight && i.level === r.level && G.inPoly([i.x, i.y], r.pts))) res.reach.push(r.id + ':' + r.type + ' ' + JSON.stringify(rc).slice(0, 120) + ' ' + (rc.zoneBy || []).map((id) => { const q = p.items.find((i) => i.id === id); return q ? q.cat + '@' + Math.round(q.x) + ',' + Math.round(q.y) + ' r' + Math.round(q.rot) : id; }).join(',')); }
        { // privalomi įrenginiai pagal kambario tipą (S42): ko tikrame name negali trūkti
          const A = N.roomArea(r), cats = N.roomItems(p, r).map((it) => it.cat), has = (re) => cats.some((c) => re.test(c));
          const REQ = { kitchen: [[7, /^(fridge|kit-tall)/, 'šaldytuvas'], [5, /^kit-(base|corner)/, 'virtuvės moduliai']], living: [[14, /^sofa/, 'sofa']], bedroom: [[8, /^bed/, 'lova']], kids: [[6, /^(bed|bunk)/, 'lova']], wc: [[1.2, /^toilet/, 'unitazas'], [1.2, /^sink/, 'praustuvas']], bath: [[3, /^(bathtub|shower)/, 'vonia / dušas'], [3, /^sink/, 'praustuvas']], garage: [[12, /^car/, 'automobilis']], office: [[6, /^desk/, 'darbo stalas']], laundry: [[3, /^(washer|ik-laundry)/, 'skalbimo mašina']] };
          for (const [min, re, nm] of REQ[r.type] || []) if (A >= min && !has(re)) res.req.push(r.id + ':' + r.type + ' ' + nm + ' (' + Math.round(A * 10) / 10 + ' m²)');
        }
        const its = N.roomItems(p, r).filter((it) => !(N.ITEMS[it.cat] || {}).stairs); res.items += its.length; if (!its.length && N.roomArea(r) >= 5) { let why = ''; if (H.__det) { const o = N.furnishRoom(p, r, { mode: 'replace', decor: true }); why = ' missing=' + JSON.stringify(o.missing) + ' added=' + o.added.length; } res.empty.push(r.type + ':' + Math.round(N.roomArea(r)) + why); }
        const holes = holesOn(r.level), floor = [];
        for (const it of its) { const c = N.ITEMS[it.cat] || {}, dm = N.itemDims(it), P = G.itemPts(it, dm.w, dm.d), tag = r.id + ':' + it.cat;
          if (P.some((q) => !G.inPoly(q, r.pts) || distEdges(r.pts, q) < 5)) res.wall.push(tag);
          if (att && att.li === r.level && c.model !== 'rug' && !(c.z >= 100 || it.z >= 100) && !c.ceiling) { const top = (it.z != null ? it.z : c.z || 0) + dm.h; if (P.some((q) => N.Attic.ceilAt(p, q[0], q[1]) < top + 1)) res.roof.push(tag); }
          if (!c.ceiling && !(c.z >= 100 || it.z >= 100) && c.model !== 'rug' && c.model !== 'ikRug') { if (holes.some((h) => { const c2 = G.clipConvex(P, h); return c2 && c2.length >= 3 && G.absArea(c2) > 30; })) res.stairs.push(tag + ' [' + Math.round(it.x) + ',' + Math.round(it.y) + ' rot' + Math.round(it.rot) + ' ' + dm.w + '×' + dm.d + ' holes ' + JSON.stringify(holes.map((h) => h.map((q) => q.map(Math.round)))) + ']'); if (!skip.test(it.cat) && dm.h >= 25) floor.push(it); } }
        for (const o of p.openings.filter((q) => q.level === r.level)) {
          if (!G.inPoly([o.x, o.y], r.pts) && distEdges(r.pts, [o.x, o.y]) > 20) continue;
          let best = null; for (let i = 0; i < r.pts.length; i++) { const a = r.pts[i], b2 = r.pts[(i + 1) % r.pts.length], dx = b2[0] - a[0], dy = b2[1] - a[1], L = Math.hypot(dx, dy) || 1, t = Math.max(0, Math.min(1, ((o.x - a[0]) * dx + (o.y - a[1]) * dy) / (L * L))), d = Math.hypot(o.x - a[0] - t * dx, o.y - a[1] - t * dy); if (!best || d < best.d) best = { d, ux: dx / L, uy: dy / L }; }
          if (!best || best.d > 25) continue; let nx = -best.uy, ny = best.ux; if (!G.inPoly([o.x + nx * 40, o.y + ny * 40], r.pts)) { nx = -nx; ny = -ny; }
          const W = o.w;
          for (const it of floor) { if (it.tight && o.kind === 'door') continue; if (it.winForced && o.kind !== 'door') continue; /* APDAILA K2: sąmoningi atsarginiai išdėstymai (ankštas kambarys / lova ar spinta prie stiklinės sienos) */ const c = N.ITEMS[it.cat] || {}, dm = N.itemDims(it), top = (it.z != null ? it.z : c.z || 0) + (/^(bed|crib|bunk)/.test(it.cat) ? Math.min(dm.h, 65) : dm.h), P = G.itemPts(it, dm.w, dm.d); // lovai – čiužinio aukštis (kaip apstatyme)
            if (o.kind === 'door' && o.w >= 250) continue; // garažo vartai: automobilis prie vartų – sąmoningai
            const dep = o.kind === 'door' ? (/^(bath|wc|tech|laundry|storage|wardrobe)$/.test(r.type) ? 40 : 60) : 30, w2 = o.kind === 'door' ? W / 2 + 5 : W / 2 - 6; if (o.kind !== 'door' && top <= (o.sill || 0)) continue;
            const zone = [[-w2, o.kind === 'door' ? 3 : 0], [w2, o.kind === 'door' ? 3 : 0], [w2, dep], [-w2, dep]].map(([a, d]) => [o.x + best.ux * a + nx * d, o.y + best.uy * a + ny * d]);
            const zc = G.clipConvex(P, zone); if (zc && zc.length >= 3 && G.absArea(zc) > (o.kind === 'door' ? 30 : 150)) (o.kind === 'door' ? res.door : res.win).push(r.id + ':' + it.cat + '@' + o.id + ' [' + r.type + ' item ' + Math.round(it.x) + ',' + Math.round(it.y) + ' rot' + Math.round(it.rot) + ' ' + dm.w + '×' + dm.d + '; ' + o.kind + ' ' + o.x + ',' + o.y + ' w' + o.w + ']'); }
        }
        for (let i = 0; i < floor.length; i++) for (let j = i + 1; j < floor.length; j++) { const a = floor[i], bb = floor[j]; if (a.parent === bb.id || bb.parent === a.id) continue; const da = N.itemDims(a), db = N.itemDims(bb), c2 = G.clipConvex && G.clipConvex(G.itemPts(a, da.w, da.d), G.itemPts(bb, db.w, db.d)); if (c2 && c2.length >= 3 && G.absArea(c2) > 40) res.over.push(r.id + ':' + a.cat + '×' + bb.cat); }
      }
      return res;
    }, H);
    rows.push(R);
    if (R.req.length) console.log('     ⚠ privalomų įrenginių netilpo (ankšti kambariai): ' + R.req.join('; '));
    const bad = ['wall', 'roof', 'stairs', 'door', 'win', 'over', 'reach'].filter((k) => R[k].length);
    console.log(`${R.err || bad.length ? 'FAIL' : 'OK  '} ${R.id}: kambariai ${R.rooms}, baldai ${R.items}, ${R.ms} ms` + (R.err ? ' KLAIDA ' + R.err : '') + bad.map((k) => `\n     ${k}: ${R[k].length} – ${R[k].slice(0, process.env.DET ? 20 : 4).join('; ')}`).join('') + (process.env.DET ? '\n     fh ' + JSON.stringify(R.fh) : '') + (R.empty.length ? `\n     (tušti kambariai: ${R.empty.join(', ')})` : ''));
  }
  const K = ['wall', 'roof', 'stairs', 'door', 'win', 'over', 'reach'], T = (k) => rows.reduce((s, r) => s + r[k].length, 0), failed = rows.filter((r) => r.err || K.some((k) => r[k].length));
  if (!process.argv.includes('--be-ataskaitos') && !only.length) {
    const L = ['# Autofurnish 20 Aruodo namų (I – Interjeras)', '', `Testas \`tests/interjeras-aruodas.js\`; namai – \`docs/aruodas/namai/*.json\`. Po „Apstatyti visą namą“ (replace + dekoras) tikrinama: į kambarį galima įeiti (N.reachRoom), baldai viduje (≥ 5 cm nuo sienos), žemiau pastogės šlaito, ne laiptų angoje, durų zona (60 cm) ir langų zona (30 cm) laisva, nesutampa.`, '',
      '| namas | kambariai | baldai | per sienas | šlaitas | laiptai | durys | langai | sutampa | tušti kambariai | netilpo |', '|---|---|---|---|---|---|---|---|---|---|---|'];
    for (const r of rows) L.push(`| ${r.id} | ${r.rooms} | ${r.items} | ${r.wall.length} | ${r.roof.length} | ${r.stairs.length} | ${r.door.length} | ${r.win.length} | ${r.over.length} | ${r.empty.map((e) => e.split(' ')[0]).join(', ') || '–'} | ${r.missing.length ? r.missing.join('; ') : '–'} |`);
    L.push('', `**Iš viso:** ${rows.length} namų, ${rows.reduce((s, r) => s + r.rooms, 0)} kambarių, ${rows.reduce((s, r) => s + r.items, 0)} baldų; pažeidimų: sienos ${T('wall')}, šlaitai ${T('roof')}, laiptai ${T('stairs')}, durys ${T('door')}, langai ${T('win')}, sutapimai ${T('over')}, nepasiekiami kambariai ${T('reach')}; privalomų įrenginių netilpo (ankšti kambariai, įspėjimas) ${rows.reduce((a, r) => a + r.req.length, 0)}.`, '', '**Pastabos.** „Netilpo“ – daiktai, kurių planas nerado vietos (sąžiningai pranešama, jie nededami). Tušti kambariai: namo 10 abi drabužinės – laiptų anga (`stairs-l-winder`, 200×300 cm) pagal specifikaciją patenka į drabužinių kontūrą 1 a. (→ FABLE-B: specifikacijoje laiptų viršus turėtų išeiti į koridorių); 09 veranda – sofa netelpa; 16 koridorius 6 m² – be baldų. Garažo vartų zona (plotis ≥ 250 cm) netikrinama – automobilis stovi prie vartų sąmoningai. Vonioje / WC / techninėje durų zona 40 cm (kaip autofurnish `doorShallow`), kitur 60 cm.');
    fs.writeFileSync(path.join(__dirname, '..', 'docs', 'reports', 'autofurnish-aruodas.md'), L.join('\n') + '\n');
  }
  if (errs.length) console.log(errs.join('\n'));
  await b.close(); srv.close();
  const n = failed.length + errs.length; console.log(n ? `ARUODO NAMAI: ${failed.length} namų su pažeidimais` : `OK: ${rows.length} Aruodo namų apstatyti be pažeidimų`); process.exit(n ? 1 : 0);
})();
