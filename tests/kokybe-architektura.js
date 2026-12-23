/* KOKYBĖ 17: architektūros bruožai (BAIGTA „Architektūra“; savininkas 2026-12-21).
   (+ Aruodo testo: L / U laiptai su pasukamomis pakopomis, sublokuotas namas.)
   Kiekvienam bruožui: (a) ar yra programoje – ieškoma registruose (N.ROOM_TYPES, N.ITEMS, N.DOOR_TYPES, N.WIN_TYPES / N.WIN_STYLES,
   N.ROOF_TYPES, plano įrankiai N.PlanExt, skydelių dalys N.ItemPanel.list()) ir docs/VISKAS-NAMUOSE.md;
   (b) jei tai kambario tipas ar daiktas – sukuriamas plane (dviaukstis-180), tikrinama, ar matosi 3D (tinklelis su jo id) ir ar įeina į kainą
   (N.Shell.price().total pasikeičia). Kiti (įrankiai, stogo / angų tipai) – „yra“, kūrimas automatiškai netikrinamas.
   Riba: visi 20 – yra, sukuriami, matosi 3D, įeina į kainą. Trukmė ~1 min. */
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const R = L.checker('kokybe-architektura');
const F = [
  ['erkeriai', 'erker|bay.?window'], ['stogo langai', 'stogo lang|roofwin|mansardin.*lang|velux'], ['balkonai', 'balkon'], ['stogo terasa', 'stogo teras|roof.?terr|terasa ant stogo'],
  ['antresolė', 'antresol|mezzanin'], ['dvigubas aukštis', 'dvigub.*aukšt|double.?height|tuštuma'], ['kolonos / arkos', '(^|[\\s(„])(kolonad|arka\\b|arkos\\b|arkin|architektūrin.*kolon)'], ['kampiniai / panoraminiai langai', 'kampin.*lang|panoram|corner.?win'],
  ['stoglangiai', 'stoglang|skylight|šviesos šulin'], ['prieangis', 'prieang|porch'], ['pergolė', 'pergol'], ['stoginė', 'stogin|carport'], ['mansardos nuolydžiai', 'mansard'],
  ['split-level', 'split.?level|pusaukšt|pusiau aukšt|pakopin.*aukšt'], ['atriumas', 'atrium'], ['žiemos sodas', 'žiemos sod|winter.?garden|oranžer'], ['liftas', 'lift|elevator|keltuv'], ['L / U laiptai su pasukamomis pakopomis (kompaktiški ~2,4 × 2,1 m, užlipami)', 'pasukam|winder|kampinės pakopos|įstrižos pakopos'], ['sublokuotas namas (bendra siena, antra pusė)', 'sublokuot|dvibut|semi.?detach'],
  ['apvalios / įstrižos sienos', 'apval.*sien|įstriž.*sien|lenkt.*sien|curved.?wall|arc.?wall|sienos lank'],
];

(async () => {
  const t0 = Date.now();
  const vn = fs.readFileSync(path.join(L.ROOT, 'docs', 'VISKAS-NAMUOSE.md'), 'utf8');
  const A = await L.open();
  await L.openTpl(A.pg, 'dviaukstis-180');
  await A.pg.evaluate(async () => { if (N.Isore && N.Isore.load) await N.Isore.load(); }); // stogo langų presetai (N.ROOF_WIN) – X / Išorė, kraunami tingiai
  const res = await A.pg.evaluate(async (F) => {
    const out = [], G = N.G;
    const regs = [['kambario tipas', N.ROOM_TYPES], ['daiktas', N.ITEMS], ['durys', N.DOOR_TYPES], ['langas', N.WIN_TYPES || N.WIN_STYLES || N.WINDOW_TYPES], ['stogas', N.ROOF_TYPES], ['stogo langas', N.ROOF_WIN]];
    const tools = []; try { (N.PlanExt && N.PlanExt.tools ? N.PlanExt.tools() : []).forEach((t) => tools.push(t.name || t.title || t.id)); } catch (e) { /* nėra */ }
    try { (N.ItemPanel && N.ItemPanel.list ? N.ItemPanel.list() : []).forEach((t) => tools.push(t.title || t.id)); } catch (e) { /* nėra */ }
    // tik plano / 3D įrankių mygtukai, ne šablonų kortelės („Tikras projektas …“, „… m² · …“)
    const btns = [...document.querySelectorAll('[data-tool], #tools button, .tools button, [data-ptool]')].map((b) => (b.textContent || '') + ' ' + (b.title || '')).filter((x) => x.trim() && !/Tikras projektas|m² ·/.test(x));
    for (const [name, re0] of F) {
      const re = new RegExp(re0, 'i'); const hits = []; let splitMade = null;
      for (const [kind, reg] of regs) if (reg) for (const [k, d] of Object.entries(reg)) { const t = k + ' ' + ((d && (d.name || d.label)) || ''); if (re.test(t) && !/rož|veidrod|toršer|skalb|kondicion|rankšluost|paveiksl|plakat|tapet/i.test(t) && !(/^L \/ U laiptai/.test(name) && !(d && d.stairs))) hits.push({ kind, k, n: (d && (d.name || d.label)) || k }); }
      // papildomi įrodymai: konstrukcinė kolona (tarpatramis), vedlio forma „Su atriumu“
      if (name === 'kolonos / arkos' && N.STRUCT_RULES && N.STRUCT_RULES.column) hits.push({ kind: 'konstrukcija', k: 'column', n: 'kolona (tarpatramio atrama)' });
      if (/^sublokuotas/.test(name)) { const t = N.TEMPLATES.find((x) => /dvibut|sublok/i.test(x.id + ' ' + x.name)); if (t) hits.push({ kind: 'šablonas', k: t.id, n: t.name }); }
      if (/^L \/ U laiptai/.test(name)) { const w = Object.entries(N.ITEMS).filter(([k, d]) => d.stairs && re.test(k + ' ' + (d.name || ''))); w.forEach(([k, d]) => { const dm = { w: d.w, d: d.d }; hits.push({ kind: 'laiptai', k, n: `${d.name} ${dm.w}×${dm.d}` }); }); }
      if (name === 'atriumas') { try { const w = N.TplPlus.wizard({ form: 'atrium', fl: '1', bas: 0, bed: 3 }); if (w && w.p && w.p.rooms.length) hits.push({ kind: 'vedlys', k: 'atrium', n: 'forma „Su atriumu“' }); } catch (e) { /* nėra */ } }
      /* split-level (P 17:50): laukas „Grindų lygis, cm“ patalpos skydelyje ([data-arch="split"]); kūrimas – r.floorOff = 60 cm kambariui su durimis */
      if (name === 'split-level') {
        const p = N.App.p, doors = (p.openings || []).filter((o) => o.kind === 'door' && (o.level || 0) === 0);
        const cand = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r) && !(N.ROOM_TYPES[r.type] || {}).garage && !r.floorOff && doors.some((o) => G.inPoly([o.x, o.y], r.pts) || r.pts.some((q, j) => { const b = r.pts[(j + 1) % r.pts.length]; return G.proj(q, b, [o.x, o.y]).d < 20; }))).sort((a, b) => G.absArea(b.pts) - G.absArea(a.pts));
        const r = cand[0];
        if (r) {
          N.App.select({ kind: 'room', id: r.id }); if (N.App.renderPanel) N.App.renderPanel(); await new Promise((r2) => setTimeout(r2, 300));
          if (document.querySelector('[data-arch="split"] input, #f-flooroff')) hits.push({ kind: 'patalpos skydelis', k: 'split', n: 'Grindų lygis, cm' });
          const pr0 = N.Shell.price().total; r.floorOff = 60; N.App.commit(); await new Promise((r2) => setTimeout(r2, 2500));
          const rr = N.App.p.rooms.find((x) => x.id === r.id), kept = !!rr && +rr.floorOff === 60 && !!(N.Arch && N.Arch.hasSplit && N.Arch.hasSplit(N.App.p));
          let in3d = false; N.App.v3.root.traverse((m) => { const u = m.userData || {}; if (/^(podium|steps|splitband)$/.test(u.part || '') && u.pick && u.pick.id === r.id) in3d = true; });
          splitMade = { kept, in3d, price: N.Shell.price().total !== pr0, eur: Math.round(N.Shell.price().total - pr0) };
          N.App.undo && N.App.undo(); await new Promise((r2) => setTimeout(r2, 500));
        }
      }
      /* apvalios sienos: daiktai („apvalus laikrodis“) neįskaitomi; tikra funkcija – N.ArchShapes (apvalus kambarys / pusapvalis erkeris), kuriama prie namo */
      if (/^apvalios/.test(name)) {
        for (let j = hits.length - 1; j >= 0; j--) if (hits[j].kind === 'daiktas') hits.splice(j, 1);
        if (N.ArchShapes && N.ArchShapes.pts) {
          const p = N.App.p, bb = N.houseBBox(p), S = N.ArchShapes.SHAPES || {};
          hits.push({ kind: 'forma', k: 'bay', n: [S.round, S.bay].filter(Boolean).join(' / ') });
          const pts = N.ArchShapes.pts('bay', bb.x1 - 20, bb.y0 + 100, bb.x1 + 280, bb.y0 + 500, p, 0), id = N.uid('r'), pr0 = N.Shell.price().total;
          p.rooms.push({ id, level: 0, type: 'living', name: 'Pusapvalis erkeris', pts }); N.App.commit(); await new Promise((r2) => setTimeout(r2, 2500));
          const rr = N.App.p.rooms.find((x) => x.id === id);
          let in3d = false; N.App.v3.root.traverse((m) => { const pk = m.userData && m.userData.pick; if (pk && pk.id === id) in3d = true; });
          splitMade = { kept: !!rr && rr.pts.length >= 8, in3d, price: N.Shell.price().total !== pr0, eur: Math.round(N.Shell.price().total - pr0) };
          N.App.undo && N.App.undo(); await new Promise((r2) => setTimeout(r2, 500));
        }
      }
      const tl = tools.concat(btns).filter((x) => re.test(x) && !/Tikras projektas|m² ·|PDF|IFC|BIM|panorama ir virtuali/i.test(x)).slice(0, 2);
      const o = { name, hits: hits.slice(0, 3).map((h) => h.kind + ': ' + h.n), tools: tl.map((x) => x.trim().slice(0, 40)) };
      // kūrimas: kambario tipas – kambarys šalia namo; daiktas – svetainėje
      const room = hits.find((h) => h.kind === 'kambario tipas'), item = hits.find((h) => h.kind === 'daiktas' && (name !== 'kolonos / arkos' || (N.ITEMS[h.k] && N.ITEMS[h.k].arch))); // kolonoms / arkoms – tik fasado priestatai (N.ITEMS.arch: kolonada, arka, prieangis su kolonomis)
      const rw = !room && !item ? hits.find((h) => h.kind === 'stogo langas') : null; // stoglangiai / frontonėliai – plano įrankis „Stoglangis“ (N.Isore.windows.add)
      if (rw) {
        const p = N.App.p, pr0 = N.Shell.price().total, r = N.Isore.windows.add(p, rw.k), id = r && r.win && r.win.id;
        N.App.commit(); await new Promise((r2) => setTimeout(r2, 2500));
        const kept = !!id && (N.App.p.roof.windows || []).some((w) => w.id === id);
        let in3d = false; N.App.v3.root.traverse((m) => { const pk = m.userData && m.userData.pick; if (pk && pk.id === id) in3d = true; });
        o.made = { kept, in3d, price: N.Shell.price().total !== pr0, eur: Math.round(N.Shell.price().total - pr0) };
        N.App.undo && N.App.undo(); await new Promise((r2) => setTimeout(r2, 500));
      }
      const mans = name === 'mansardos nuolydžiai' && !room && !item && !rw ? hits.find((h) => h.kind === 'stogas' && /mansard/i.test(h.k)) : null; // laužtas stogas: nuolydžių variantas + langas (frontonėlis) jame
      if (mans) {
        const p = N.App.p, pr0 = N.Shell.price().total, v = N.Isore.roofs.mansardVariants[0], r = N.Isore.roofs.setMansard(p, v.id);
        const w = N.Isore.windows.add(N.App.p, 'dormer-gable');
        N.App.commit(); await new Promise((r2) => setTimeout(r2, 2500));
        const q = N.App.p, kept = !!(r && r.ok) && q.roof.type === 'mansard' && !!(q.roof.mansard && q.roof.mansard.variant) && !!(w && w.ok);
        let in3d = false; N.App.v3.root.traverse((m) => { const pk = m.userData && m.userData.pick; if (pk && pk.kind === 'roof') in3d = true; });
        o.made = { kept, in3d, price: N.Shell.price().total !== pr0, eur: Math.round(N.Shell.price().total - pr0) };
        N.App.undo && N.App.undo(); await new Promise((r2) => setTimeout(r2, 500));
      }
      if (room || item) {
        const p = N.App.p, pr0 = N.Shell.price().total, bb = N.houseBBox(p);
        let id;
        if (room) { id = N.uid('r'); const big = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)).sort((a, b) => G.absArea(b.pts) - G.absArea(a.pts))[0]; const c = G.centroid(big.pts); p.rooms.push({ id, level: 0, type: room.k, name: room.n, pts: N.isOutdoor({ type: room.k }) ? [[bb.x1 + 50, bb.y0], [bb.x1 + 450, bb.y0], [bb.x1 + 450, bb.y0 + 400], [bb.x1 + 50, bb.y0 + 400]] : [[c[0] - 150, c[1] - 150], [c[0] + 150, c[1] - 150], [c[0] + 150, c[1] + 150], [c[0] - 150, c[1] + 150]] }); }
        else { id = N.uid('i'); const big = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)).sort((a, b) => G.absArea(b.pts) - G.absArea(a.pts))[0]; const c = G.centroid(big.pts); p.items.push({ id, level: 0, cat: item.k, x: Math.round(c[0]), y: Math.round(c[1]), rot: 0 }); }
        N.App.commit();
        await new Promise((r) => setTimeout(r, 2500));
        const kept = room ? N.App.p.rooms.some((r) => r.id === id) : N.App.p.items.some((i) => i.id === id);
        let in3d = false; N.App.v3.root.traverse((m) => { const pk = m.userData && m.userData.pick; if (pk && pk.id === id) in3d = true; if (m.isInstancedMesh && m.userData.instIds && m.userData.instIds.includes(id)) in3d = true; });
        o.made = { kept, in3d, price: N.Shell.price().total !== pr0, eur: Math.round(N.Shell.price().total - pr0) };
        N.App.undo && N.App.undo(); await new Promise((r) => setTimeout(r, 500));
      }
      if (/^sublokuotas/.test(name) && hits.length) { const t = hits.find((h) => h.kind === 'šablonas'); if (t) { const p0 = N.App.p; N.App.newFromTemplate(t.k); await new Promise((r) => setTimeout(r, 3000)); let in3d = false; N.App.v3.root.traverse((m) => { if (m.userData && m.userData.stage && /^shell/.test(m.userData.stage)) in3d = true; }); const units = N.App.p.rooms.filter((r) => /entry|hall/.test(r.type) && r.level === 0).length; o.made = { kept: units >= 2, in3d, price: N.Shell.price().total > 0, eur: Math.round(N.Shell.price().total) }; N.App.setProject(p0, true); await new Promise((r) => setTimeout(r, 2500)); } }
      if (splitMade) o.made = splitMade;
      out.push(o);
    }
    return out;
  }, F);
  let yra = 0, pilnai = 0;
  for (const [i, o] of res.entries()) {
    const re = new RegExp(F[i][1], 'i'), inDoc = vn.split('\n').filter((l) => l.startsWith('|') && re.test(l));
    const docSt = inDoc.length ? (/\| yra \|/.test(inDoc.join('\n')) ? 'yra' : /\| nėra \|/.test(inDoc.join('\n')) ? 'nėra' : 'iš dalies') : '–';
    const has = o.hits.length > 0 || o.tools.length > 0 || docSt === 'yra';
    if (has) yra++;
    const full = o.made && o.made.kept && o.made.in3d && o.made.price;
    if (full) pilnai++;
    console.log(`${has ? (full ? '✅' : '◐') : '❌'} ${o.name}: programoje ${o.hits.concat(o.tools).join('; ') || '–'}; VISKAS-NAMUOSE ${docSt}${o.made ? `; plane ${o.made.kept ? 'liko' : 'ATMESTA'}, 3D ${o.made.in3d ? 'taip' : 'NE'}, kaina ${o.made.price ? (o.made.eur > 0 ? '+' : '') + o.made.eur + ' €' : 'NESIKEIČIA'}` : ''}`);
  }
  R.chk(yra === F.length, `architektūros bruožų programoje yra ${yra} iš ${F.length}`, 'P');
  R.chk(pilnai === F.length, `kuriama plane + matosi 3D + įeina į kainą: ${pilnai} iš ${F.length}`, 'P');
  console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-ARCHITEKTURA: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
