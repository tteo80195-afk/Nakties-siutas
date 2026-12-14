// V2-E7 medžiagų sistema (agentas MM) – naršyklės testas (programa index.html, listen(0)).
//  1. core/materials-data.js ir core/materials.js įkeliami prieš model.js; N.Core.materials yra, be klaidų.
//  2. Visas programos N.MAT (po visų skriptų) – kiekvienas id turi medžiagos įrašą (0 trūkstamų).
//  3. Kiekvieno įrašo €/m² = N.Core.PriceBook (m + d) × mult programoje; kodai yra kainyne.
//  4. 3D: skenuotas rinkinys ir pakartojimas imami iš medžiagos įrašo (pavyzdinės medžiagos): userData.scan = pbr.set, worldMM = repeatMM.
//  5. 15 stilių per paletes: N.applyStyle su styleOf(paletė) duoda tą patį projektą kaip N.applyStyle(stilius) – 3 šablonai.
//  6. R-MAT-COMPLEX-INSUL programoje (N.Core.Rules): šablono išorės rinkinys + FAS-01 apdaila → block; API fasadui ir produktams.
//  7. UI: savybių skydelio medžiagų parinkiklis (app/js/mat-picker.js) – variantai pagal lizdą, tikras dydis, €/m² = PriceBook, licencija;
//     pasirinkimas atnaujina projektą, sąmatą ir 3D.
//  8. EN kalba: parinkiklio užrašai iš app/js/i18n-en.js (be lietuviškų likučių).
//  9. „Taikyti visiems“ (to paties tipo / visiems kambariams / šlapioms): sąmatos pokytis prieš patvirtinant = tikras, vienas atšaukimo žingsnis.
// 11. Akcentinė siena: viena kambario siena (pažymėta plane) kita medžiaga / spalva; sąmatoje tik tos sienos m²; 3D; vienas atšaukimas.
// 10. Dažų spalva: ~60 spalvų paletė (≈ NCS / RAL, apytiksliai), savas HEX, naudotos neseniai; sienos ir lubos, kaina nesikeičia; išlieka įkėlus.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
}).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('response', (r) => { if (r.status() === 404 && /materials|assets\/pbr/.test(r.url())) errs.push('404 ' + r.url()); }); // kitų agentų failai – ne šio testo
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Core && N.Core.materials, null, { timeout: 90000 });
  const res = await pg.evaluate(async () => {
    const M = N.Core.materials, PB = N.Core.PriceBook, fails = [];
    const chk = (ok, msg, x) => { if (!ok) fails.push(msg + (x !== undefined ? ' – ' + JSON.stringify(x).slice(0, 240) : '')); };
    // 1. įkėlimo tvarka
    const src = [...document.scripts].map((s) => s.getAttribute('src') || '');
    const at = (f) => src.indexOf(f);
    chk(at('js/core/materials-data.js') >= 0 && at('js/core/materials-data.js') < at('js/core/materials.js') && at('js/core/materials.js') < at('js/model.js'), 'materials-data.js → materials.js → model.js');
    // 2. aprėptis programoje
    const cov = M.coverage();
    chk(cov.missing.length === 0, 'N.MAT id be medžiagos įrašo: ' + cov.missing.length, cov.missing.slice(0, 10));
    chk(cov.extra.length === 0, 'įrašai be N.MAT', cov.extra.slice(0, 10));
    // 3. kainos
    let priced = 0;
    for (const r of M.all()) {
      if (!r.build.price) continue;
      const pr = PB.get(r.build.price.code);
      chk(!!pr, r.id + ': ' + r.build.price.code + ' kainyne');
      if (!pr) continue;
      const want = (pr.m + pr.d) * r.build.price.mult, got = M.pricePerM2(r.id);
      chk(Math.abs(got - want) < 1e-9, r.id + ': €/m² = PriceBook', [got, want]);
      if (r.legacyId && N.MAT[r.legacyId]) chk(N.MAT[r.legacyId].price === r.build.price.code && (N.MAT[r.legacyId].mult ?? 1) === r.build.price.mult, r.id + ': kodas = N.MAT ' + r.legacyId);
      priced++;
    }
    // 4. 3D – rinkinys ir pakartojimas iš įrašo
    const samples = M.all().filter((r) => (r.sample || r.shop) && r.legacyId); // pavyzdinės + parduotuvės apdaila (MAT-APD-*)
    const mats = samples.map((r) => [r, N._matOf(r.legacyId)]);
    await N.scanPBR();
    let scanOk = 0;
    for (const [r, m] of mats) {
      const tag = (m.map && m.map.userData.scan) || null, want = r.pbr.set;
      const p = M.pbr(r.id);
      const okSet = want ? !!tag && tag.split('|')[0] === want : !tag;
      chk(okSet, `${r.id} (${r.legacyId}): skenuotas rinkinys ${want || 'nėra'}`, tag);
      if (want && tag && p.repeatMM) {
        const w = m.map.userData.worldMM || [];
        chk(Math.abs(w[0] - p.repeatMM[0]) < 0.5 && Math.abs(w[1] - p.repeatMM[1]) < 0.5, `${r.id}: pakartojimas ${p.repeatMM.join('×')} mm`, w);
      }
      if (okSet) scanOk++;
    }
    // 4b. dokumento lentelės medžiagos: PBR žemėlapis (normalės / šiurkštumas – skenuotas arba procedūrinis) ir mastelis = įrašas
    N._pbrFlush();
    let docOk = 0, docN = 0;
    for (const r of M.all().filter((x) => x.sample && x.visual !== false)) {
      docN++;
      const m = r.legacyId ? N._matOf(r.legacyId) : N._matOf({ id: 'mm-' + r.id, tex: r.pbr.tex, color: r.color, name: r.name });
      const sp = N._pbrSpec(r.legacyId ? N.MAT[r.legacyId] : { tex: r.pbr.tex, color: r.color });
      const has = !!(m.normalMap || m.roughnessMap || m.bumpMap) && !!sp;
      const p = M.pbr(r.id), rs = !p.set && p.realSizeMM ? p.realSizeMM[0] : null;
      const scaleOk = rs ? Math.abs(sp.world * 1000 - rs) < 0.5 : !!(p.realSizeMM || (p.pattern && p.pattern.w));
      chk(has && scaleOk, `${r.id}: 3D PBR žemėlapis ir mastelis iš įrašo`, { has, world: sp && sp.world, rs, pattern: p.pattern });
      if (has && scaleOk) docOk++;
    }
    // 5. stiliai per paletes
    const tpls = N.TEMPLATES.slice(0, 3).map((t) => t.id);
    let styleRuns = 0;
    for (const tid of tpls) {
      N.App.newFromTemplate(tid);
      const base = JSON.stringify(N.App.p);
      for (const key of Object.keys(N.STYLES)) {
        const a = JSON.parse(base), bb = JSON.parse(base);
        N.applyStyle(a, key);
        N.STYLES.__pal = M.styleOf(M.paletteForStyle(key).id);
        try { N.applyStyle(bb, '__pal'); } finally { delete N.STYLES.__pal; }
        bb.style = key;
        chk(JSON.stringify(a) === JSON.stringify(bb), `${tid}: stilius ${key} per paletę = N.applyStyle`);
        styleRuns++;
      }
    }
    // paketų paletės: medžiagos ir baldų rinkinys
    for (const P of M.palettes('pack')) {
      const k = M.packOf(P.id);
      chk(N.MAT[k.walls] && N.MAT[k.floor] && N.MAT[k.kitchen.worktop], P.id + ': sienos, grindys, stalviršis – N.MAT medžiagos', k);
      chk(N.STYLE_DATA && N.STYLE_DATA.packs && N.STYLE_DATA.packs[P.pack], P.id + ': baldų rinkinys N.STYLE_DATA.packs.' + P.pack);
    }
    // 6. taisyklė ir API
    const asm = N.Core.ASSEMBLIES && N.Core.ASSEMBLIES['ASM-EXT-SIE01'];
    const c1 = asm && M.facade.check(asm, 'MAT-PLASTER-EPS'), c2 = asm && M.facade.check(asm, 'MAT-PLASTER-EXT-W');
    chk(c1 && c1.level === 'block' && c1.violations[0].rule === 'R-MAT-COMPLEX-INSUL', 'ASM-EXT-SIE01 + MAT-PLASTER-EPS → block', c1);
    chk(c2 && c2.ok, 'ASM-EXT-SIE01 + MAT-PLASTER-EXT-W → leidžiama', c2);
    const zones = M.facade.zones().map((z) => [z, M.facade.options(z).length]);
    chk(zones.every(([, n]) => n > 0), 'fasado zonos turi medžiagų', zones);
    const pd = M.product.defaults('PAL-japandi');
    chk(pd && pd.top && N.MAT[pd.top.legacyId] && pd.front && pd.front.color, 'product.defaults(PAL-japandi)', pd && Object.keys(pd));
    return { fails, n: M.count, mat: Object.keys(N.MAT).length, priced, scanOk, samples: samples.length, styleRuns, tpls: tpls.length, zones, docOk, docN };
  });
  // 7. UI: medžiagų parinkiklis savybių skydelyje (grindys, sienos, lubos, fasadas, stogas) – variantai pagal lizdą, dydis, €/m², licencija;
  //    paspaudus – projektas, sąmata ir 3D atnaujinami (tas pats N.App.commit kelias)
  const ui = { fails: [] };
  const U = (ok, msg, x) => { if (!ok) ui.fails.push(msg + (x !== undefined ? ' – ' + JSON.stringify(x).slice(0, 240) : '')); };
  await pg.evaluate(() => { N.App.newFromTemplate(N.TEMPLATES.find((t) => t.id === 'seimos-100') ? 'seimos-100' : N.TEMPLATES[0].id); });
  await pg.waitForTimeout(1500);
  await pg.click('[data-step="finish"]').catch(() => {});
  await pg.waitForTimeout(800);
  const pick = await pg.evaluate(() => {
    const A = N.App, M = N.Core.materials, r = A.p.rooms.find((q) => !N.isOutdoor(q) && (N.ROOM_TYPES[q.type] || {}).wet) || A.p.rooms.find((q) => !N.isOutdoor(q));
    A.select({ kind: 'room', id: r.id });
    const q = (sel) => [...document.querySelectorAll(sel)];
    const grp = {};
    for (const [attr, slot] of [['setfloor', 'floor'], ['setwall', 'wall.in'], ['setceil', 'ceiling'], ['settile', 'wall.in']]) {
      const B = q(`#panel .mp [data-${attr}]`);
      grp[attr] = { n: B.length, slotOk: B.every((b) => { const rec = M.ofLegacy(b.dataset[attr]); return rec && rec.slots.includes(slot) && b.dataset.mpId === rec.id; }) };
    }
    const b = q('#panel .mp [data-setfloor="fl-tile-light"]')[0];
    const card = b ? { text: b.innerText, title: b.title } : null;
    const priceOk = q('#panel .mp [data-setfloor]').every((x) => { const rec = M.ofLegacy(x.dataset.setfloor), v = M.pricePerM2(rec.id); return v == null || x.innerText.includes(N.fmtMoney(v)); });
    const ab = q('#panel .mp [data-setfloor="KAT-GRD-201"]')[0];
    const apdN = q('#panel .mp [data-setfloor]').filter((x) => x.querySelector('.mp-shop')).length;
    return { room: r.id, grp, card, priceOk, want: N.fmtMoney(M.pricePerM2('MAT-FLR-TILE-60')), apd: ab ? { text: ab.innerText, title: ab.title } : null, apdN };
  });
  for (const [k, g] of Object.entries(pick.grp)) if (k !== 'settile' || g.n) U(g.n > 0 && g.slotOk, `parinkiklis ${k}: variantai iš N.Core.materials pagal lizdą`, g);
  U(pick.card && /60×60 cm, siūlė 2 mm/.test(pick.card.text) && /CC0 · ambientCG/.test(pick.card.text) && pick.card.text.includes(pick.want), 'MAT-FLR-TILE-60 kortelė: 60×60 cm, siūlė 2 mm, CC0, €/m² = PriceBook', pick.card);
  U(pick.card && /GRI-07/.test(pick.card.title) && /Tiles107/.test(pick.card.title), 'kortelės paaiškinimas: kodas ir šaltinis', pick.card && pick.card.title);
  U(pick.priceOk, 'visų grindų kortelių €/m² = PriceBook');
  U(pick.apd && /parduotuvė/.test(pick.apd.text) && /senukai\.lt/.test(pick.apd.text) && /pak\. 1,44 m²/.test(pick.apd.text) && /60×60 cm, siūlė 2 mm/.test(pick.apd.text) && /Parduotuvėje: 14,89 €\/m²/.test(pick.apd.title) && pick.apdN >= 12,
    'parduotuvės apdaila (MAT-APD-*) parinkiklyje: ženkliukas „parduotuvė“, šaltinis, pakuotė, tikras dydis', pick.apd);
  // pasirinkimas: grindys → plytelės 60×60
  const before = await pg.evaluate((rid) => {
    const p = N.App.p, r = p.rooms.find((x) => x.id === rid), M = N.Core.materials, cur = r.floor || (N.ROOM_TYPES[r.type] || {}).floor;
    const pc = (id) => { const x = M.ofLegacy(id); return x ? M.pricePerM2(x.id) : null; };
    const target = ['fl-tile-light', 'fl-oak-1strip', 'fl-tile-xl-light'].find((id) => id !== cur && Math.abs((pc(id) || 0) - (pc(cur) || 0)) > 1); // kita kaina – suma turi keistis
    return { floor: cur, target, total: N.estimate(p).total };
  }, pick.room);
  const target = before.target;
  await pg.click(`#panel .mp [data-setfloor="${target}"]`);
  await pg.waitForTimeout(1200);
  const after = await pg.evaluate(([rid, target]) => {
    const A = N.App, p = A.p, r = p.rooms.find((x) => x.id === rid), e = N.estimate(p), code = N.Core.materials.ofLegacy(target).build.price.code;
    let in3d = false;
    if (A.v3) { A.v3.rebuild(); const tex = N._matOf(target).map; A.v3.root.traverse((o) => { if (o.isMesh && o.material && !Array.isArray(o.material) && o.material.map === tex) in3d = true; }); }
    return { floor: r.floor, total: e.total, line: e.lines.some((l) => l.id === code && l.qty > 0), v3: !!A.v3, in3d, on: !!document.querySelector(`#panel .mp [data-setfloor="${target}"].on`) };
  }, [pick.room, target]);
  U(after.floor === target && after.on, `paspaudus grindys = ${target} (pažymėta)`, after);
  U(after.line && Math.abs(after.total - before.total) > 0.5, 'sąmata atnaujinta: eilutė su medžiagos kodu, suma pasikeitė', [before.total, after.total, after.line]);
  U(!after.v3 || after.in3d, '3D: grindų paviršius su pasirinktos medžiagos tekstūra', after);
  // fasadas ir stogas (Išorė)
  await pg.click('[data-step="ext"]').catch(() => {});
  await pg.waitForTimeout(1000);
  const ext = await pg.evaluate(() => {
    const M = N.Core.materials, q = (sel) => [...document.querySelectorAll(sel)];
    const F = q('#panel .mp [data-facade]'), R = q('#panel .mp [data-cover]');
    const larch = F.find((b) => b.dataset.facade === 'fac-larch-grey');
    return { nf: F.length, nr: R.length, fOk: F.every((b) => M.ofLegacy(b.dataset.facade).slots.includes('facade')), rOk: R.every((b) => M.ofLegacy(b.dataset.cover).slots.includes('roof.cover')),
      larch: larch ? larch.innerText : null, cur: N.App.p.exterior.facade, total: N.estimate(N.App.p).total,
      det: ['facade', 'roof'].map((k) => { const d = document.getElementById('mp-' + k); return d ? { open: d.open, sum: d.querySelector('summary').innerText } : null; }),
      curShort: { facade: (N.MAT[N.App.p.exterior.facade] || {}).short, roof: (N.MAT[N.App.p.roof.cover] || {}).short } };
  });
  U(ext.nf > 0 && ext.fOk && ext.nr > 0 && ext.rOk, 'fasado ir stogo parinkikliai: lizdai facade / roof.cover', ext);
  U(ext.det.every((d) => d && !d.open) && ext.det[0].sum.includes(ext.curShort.facade) && ext.det[1].sum.includes(ext.curShort.roof), 'fasado ir dangos parinkikliai suskleisti (<details>), santraukoje – dabartinis pasirinkimas', ext.det);
  U(ext.larch && /dailylentė 12 cm/.test(ext.larch) && /CC0/.test(ext.larch), 'MAT-LARCH-GREY kortelė: dailylentė 12 cm, CC0', ext.larch);
  if (ext.cur !== 'fac-larch-grey' && ext.larch) {
    await pg.click('[data-extab="fac"]').catch(() => {}); // Išorės kortelė „Fasadai“
    await pg.waitForTimeout(800);
    await pg.click('#mp-facade summary', { timeout: 10000 });
    await pg.waitForTimeout(300);
    await pg.click('#panel .mp [data-facade="fac-larch-grey"]', { timeout: 10000 });
    await pg.waitForTimeout(1200);
    const fx = await pg.evaluate(() => ({ open: !!(document.getElementById('mp-facade') || {}).open, cur: N.App.p.exterior.facade, line: N.estimate(N.App.p).lines.some((l) => l.id === 'FAS-09' && l.qty > 0), total: N.estimate(N.App.p).total }));
    U(fx.open, 'po pasirinkimo fasado parinkiklis lieka atvertas (būsena prisimenama)', fx);
    U(fx.cur === 'fac-larch-grey' && fx.line && Math.abs(fx.total - ext.total) > 0.5, 'fasadas → maumedis: sąmatoje FAS-09, suma pasikeitė', fx);
  }
  ui.summary = `parduotuvės grindų ${pick.apdN}; grindys ${pick.grp.setfloor.n}, sienos ${pick.grp.setwall.n}, lubos ${pick.grp.setceil.n}, fasadas ${ext.nf}, stogas ${ext.nr} variantų; ${before.floor} → ${target}: sąmata ${Math.round(before.total)} → ${Math.round(after.total)} €, 3D ${after.in3d ? 'atnaujintas' : '–'}`;
  // 9. „Taikyti visiems“: visiems to paties tipo / visiems kambariams / šlapioms – sąmatos pokytis prieš patvirtinant = tikras, vienas atšaukimo žingsnis
  await pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); });
  await pg.waitForTimeout(1200);
  await pg.click('[data-step="finish"]').catch(() => {});
  await pg.waitForTimeout(600);
  const bk0 = await pg.evaluate(() => {
    const A = N.App, cnt = {};
    A.p.rooms.filter((q) => !N.isOutdoor(q)).forEach((q) => (cnt[q.type] = (cnt[q.type] || 0) + 1));
    const ty = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || (a === 'bedroom' ? -1 : 1))[0]; // tipas su daugiausia patalpų (pvz. miegamieji)
    const r = A.p.rooms.find((q) => q.type === ty);
    A.select({ kind: 'room', id: r.id });
    return { room: r.id, type: r.type, n: A.p.rooms.filter((q) => q.type === r.type).length, undo: A.hist.u.length };
  });
  await pg.waitForTimeout(600);
  // 1) miegamajam – kita grindų danga (vienas žingsnis), 2) „Visiems „Miegamasis““ – patvirtinimas su sąmatos pokyčiu
  await pg.click('#panel .mp [data-setfloor="fl-tile-light"]');
  await pg.waitForTimeout(900);
  const hasBulk = await pg.locator('#panel [data-mpbulk="setfloor|type"]').count();
  let bk = { skipped: !hasBulk };
  if (hasBulk) {
    const before = await pg.evaluate(() => ({ total: N.estimate(N.App.p).total, undo: N.App.hist.u.length }));
    await pg.click('#panel [data-mpbulk="setfloor|type"]');
    await pg.waitForTimeout(900);
    const conf = await pg.evaluate(() => { const c = document.querySelector('#panel [data-mp-confirm="setfloor"]'); return c ? { text: c.innerText, delta: N.MatPicker.pending && N.MatPicker.pending.delta, n: N.MatPicker.pending && N.MatPicker.pending.rooms.length } : null; });
    await pg.click('#panel [data-mpbulkok]');
    await pg.waitForTimeout(1200);
    const after = await pg.evaluate(([rid]) => { const A = N.App, r0 = A.p.rooms.find((r) => r.id === rid); return { total: N.estimate(A.p).total, undo: A.hist.u.length, same: A.p.rooms.filter((r) => r.type === r0.type).every((r) => r.floor === 'fl-tile-light') }; }, [bk0.room]);
    await pg.evaluate(() => N.App.undo());
    await pg.waitForTimeout(900);
    const und = await pg.evaluate(([rid]) => { const A = N.App, r0 = A.p.rooms.find((r) => r.id === rid); return { total: N.estimate(A.p).total, others: A.p.rooms.filter((r) => r.type === r0.type && r.id !== rid).every((r) => r.floor !== 'fl-tile-light'), self: r0.floor }; }, [bk0.room]);
    bk = { conf, before, after, und };
    U(conf && conf.n === bk0.n - 1 && /Sąmatos pokytis/.test(conf.text), `„Visiems „${bk0.type}““: patvirtinimas su sąmatos pokyčiu (${bk0.n - 1} patalpos)`, conf);
    U(conf && Math.abs(after.total - before.total - conf.delta) < 1, 'parodytas sąmatos pokytis = tikras pokytis po patvirtinimo', [conf && conf.delta, after.total - before.total]);
    U(after.same && after.undo === before.undo + 1, 'pritaikyta visiems to paties tipo – vienas atšaukimo žingsnis', after);
    U(und.others && und.self === 'fl-tile-light' && Math.abs(und.total - before.total) < 0.5, 'vienas Ctrl+Z atstato visas patalpas (lieka tik pirmasis pasirinkimas)', und);
  }
  // šlapioms patalpoms – plytelės (vonia): mygtukas yra, apimtis = šlapios
  const wet = await pg.evaluate(() => { const A = N.App, r = A.p.rooms.find((q) => (N.ROOM_TYPES[q.type] || {}).wet); if (!r) return null; A.select({ kind: 'room', id: r.id }); const p = N.MatPicker.preview(A.p, r, 'floor', 'wet', 'fl-tile-grey'); return { n: N.MatPicker.scopeRooms(A.p, r, 'floor', 'wet').every((q) => (N.ROOM_TYPES[q.type] || {}).wet), rooms: p.rooms.length }; });
  U(!wet || wet.n, 'apimtis „šlapioms patalpoms“ – tik šlapios', wet);
  // 10. dažų spalva: ~60 paletė, savas HEX, naudotos neseniai; lizdas wall.in / ceiling, kaina nesikeičia
  const pc0 = await pg.evaluate(() => {
    const A = N.App, r = A.p.rooms.find((q) => q.type === 'living') || A.p.rooms.find((q) => !N.isOutdoor(q));
    A.select({ kind: 'room', id: r.id });
    return { room: r.id, wall: r.wall || N.ROOM_TYPES[r.type].wall, total: N.estimate(A.p).total, n: N.Core.materials.paints().length };
  });
  await pg.waitForTimeout(700);
  const pal = await pg.evaluate(() => ({ wall: document.querySelectorAll('#panel [data-mppaint^="setwall|"]').length, ceil: document.querySelectorAll('#panel [data-mppaint^="setceil|"]').length, hex: !!document.querySelector('#panel [data-mphexin="setwall"]'), note: /apytiksliai/.test((document.querySelector('#panel .mp-paint') || {}).innerText || '') }));
  U(pc0.n >= 55 && pc0.n <= 65 && pal.wall === pc0.n && pal.ceil === pc0.n && pal.hex && pal.note, `dažų paletė ${pc0.n} spalvų sienoms ir luboms, HEX laukas, „apytiksliai“`, pal);
  const sage = await pg.evaluate(() => N.Core.materials.paints().find((c) => /šalavijas/i.test(c.name)) || N.Core.materials.paints()[10]);
  await pg.click(`#panel [data-mppaint="setwall|${sage.hex}"]`);
  await pg.waitForTimeout(1000);
  const pc1 = await pg.evaluate(([rid, hex]) => {
    const A = N.App, r = A.p.rooms.find((q) => q.id === rid), m = N.MAT[r.wall], M = N.Core.materials;
    let in3d = false;
    if (A.v3) { A.v3.rebuild(); A.v3.root.traverse((o) => { if (o.isMesh && o.material && !Array.isArray(o.material) && o.material.map && o.material.map === N._matOf(r.wall).map) in3d = true; }); }
    return { wall: r.wall, color: m && m.color, base: M.tintBase(r.wall), total: N.estimate(A.p).total, rec: !!M.ofLegacy(r.wall), price: m && m.price, in3d, v3: !!A.v3, recent: N.MatPicker.recent()[0] };
  }, [pc0.room, sage.hex]);
  U(pc1.color === sage.hex && pc1.base === pc0.wall && pc1.rec && Math.abs(pc1.total - pc0.total) < 0.01 && pc1.recent === sage.hex, `paletės spalva „${sage.name}“ → siena: ta pati medžiaga (${pc0.wall}), kaina nepasikeitė, naudotos neseniai`, pc1);
  U(!pc1.v3 || pc1.in3d, '3D: sienos su nauja spalva', pc1);
  // savas HEX lubos
  await pg.fill('#panel [data-mphexin="setceil"]', '#A1B2C3');
  await pg.click('#panel [data-mphex="setceil"]');
  await pg.waitForTimeout(1000);
  const pc2 = await pg.evaluate(([rid]) => { const A = N.App, r = A.p.rooms.find((q) => q.id === rid); return { ceil: r.ceil, color: (N.MAT[r.ceil] || {}).color, total: N.estimate(A.p).total }; }, [pc0.room]);
  U(pc2.color === '#a1b2c3' && /^ceil-gk-white~a1b2c3$|~a1b2c3$/.test(pc2.ceil) && Math.abs(pc2.total - pc0.total) < 0.01, 'savas HEX #A1B2C3 → lubos, kaina nepasikeitė', pc2);
  // atspalvis išlieka po išsaugojimo / įkėlimo ir atšaukimo
  const pc3 = await pg.evaluate(([rid]) => { const A = N.App, js = JSON.parse(JSON.stringify(A.p)); delete N.MAT[js.rooms.find((q) => q.id === rid).ceil]; A.setProject(js); const r = A.p.rooms.find((q) => q.id === rid); return { ceil: r.ceil, ok: !!N.MAT[r.ceil], color: (N.MAT[r.ceil] || {}).color, listed: N.matsOf('ceil').some((m) => m.dyn) }; }, [pc0.room]);
  U(pc3.ok && pc3.color === '#a1b2c3' && !pc3.listed, 'įkėlus projektą atspalvis atkuriamas (N.MAT), kataloge atskirai nerodomas', pc3);
  ui.summary += `; „Taikyti visiems“ ${bk.skipped ? '–' : `${bk0.n - 1} patalpos, pokytis ${Math.round(bk.conf ? bk.conf.delta : 0)} € = tikras, 1 atšaukimo žingsnis`}; dažų paletė ${pc0.n} spalvų + HEX, kaina nepasikeitė`;
  // 11. Akcentinė siena: viena kambario siena kita medžiaga (spustelėjus sieną plane → sienos skydelis); sąmatoje tik tos sienos m², 3D, vienas atšaukimas
  await pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); });
  await pg.waitForTimeout(1200);
  await pg.click('[data-step="finish"]').catch(() => {});
  await pg.waitForTimeout(600);
  const ac0 = await pg.evaluate(() => {
    const A = N.App, r = A.p.rooms.find((q) => q.type === 'living') || A.p.rooms.find((q) => !N.isOutdoor(q));
    A.select({ kind: 'room', id: r.id });
    const S = N.MatPicker.roomSides(A.p, r).filter((x) => x.wall).sort((a, b) => b.len - a.len);
    const e = N.estimate(A.p), wm = N.MAT[r.wall || N.ROOM_TYPES[r.type].wall];
    const baseQ = e.lines.filter((l) => l.id === wm.price && (l.name || '').endsWith(' – ' + r.name)).reduce((s2, l) => s2 + l.qty, 0);
    return { room: r.id, name: r.name, wall: r.wall || N.ROOM_TYPES[r.type].wall, side: S[0] && S[0].i, len: S[0] && S[0].len, total: e.total, baseQ, undo: A.hist.u.length, btns: document.querySelectorAll('#panel [data-mpgoside]').length };
  });
  await pg.waitForTimeout(400);
  // kambario skydelyje „Viena siena“ → pažymima siena plane (tas pats kaip spustelėti sieną plane)
  await pg.click(`#panel [data-mpgoside="${ac0.room}|${ac0.side}"]`);
  await pg.waitForTimeout(900);
  const acSel = await pg.evaluate(() => ({ kind: N.App.sel && N.App.sel.kind, box: document.querySelectorAll('#panel [data-mp-side]').length, mats: document.querySelectorAll('#panel [data-mp-side] [data-mpsidemat]').length, pal: document.querySelectorAll('#panel [data-mp-side] [data-mpsidepaint]').length }));
  U(ac0.btns > 0 && acSel.kind === 'wall' && acSel.box >= 1 && acSel.mats > 0 && acSel.pal >= 55, 'kambario skydelyje „Viena siena“ → plane pažymėta siena, sienos skydelyje – medžiagos ir spalvos', [ac0.btns, acSel]);
  await pg.click(`#panel [data-mp-side="${ac0.room}|${ac0.side}"] [data-mpsidemat="clinker-red"]`);
  await pg.waitForTimeout(1100);
  const ac1 = await pg.evaluate(([rid, i]) => {
    const A = N.App, r = A.p.rooms.find((q) => q.id === rid), e = N.estimate(A.p);
    const one = e.lines.filter((l) => l.id === 'SAP-07' && /viena siena/.test(l.name || ''));
    const wm = N.MAT[r.wall || N.ROOM_TYPES[r.type].wall];
    const baseQ = e.lines.filter((l) => l.id === wm.price && (l.name || '').endsWith(' – ' + r.name)).reduce((s2, l) => s2 + l.qty, 0);
    let in3d = false;
    if (A.v3) { A.v3.rebuild(); const tex = N._matOf('clinker-red').map; A.v3.root.traverse((o) => { if (o.isMesh && o.material && !Array.isArray(o.material) && o.material.map === tex) in3d = true; }); }
    return { side: r.sideMat && r.sideMat[i], wall: r.wall, total: e.total, qty: one.reduce((s, l) => s + l.qty, 0), baseQ, undo: A.hist.u.length, in3d, v3: !!A.v3 };
  }, [ac0.room, ac0.side]);
  const pr = await pg.evaluate(([w]) => ({ cl: N.Core.materials.pricePerM2(N.Core.materials.ofLegacy('clinker-red').id), base: N.Core.materials.pricePerM2(N.Core.materials.ofLegacy(w).id) }), [ac0.wall]);
  const expect = ac1.qty * (pr.cl - pr.base);
  U(ac1.side === 'clinker-red' && ac1.wall === ac0.wall, 'tik viena siena – klinkeris, kitos – kambario medžiaga', ac1);
  // kiekiai: kambario sienų dangos eilutė sumažėja lygiai tiek, kiek atsiranda „viena siena“ eilutėje (±0,1 m²); suma – tiesioginis pokytis + sąmatos priedai
  U(ac1.qty > 0.5 && Math.abs(ac0.baseQ - ac1.baseQ - ac1.qty) <= 0.15, `sąmatoje tik tos sienos ${ac1.qty} m² (kambario sienos ${ac0.baseQ} → ${ac1.baseQ} m²)`, [ac0.baseQ, ac1.baseQ, ac1.qty]);
  U(ac1.total - ac0.total >= expect - 1 && ac1.total - ac0.total <= expect * 1.15 + 1, `sąmatos pokytis ${Math.round(ac1.total - ac0.total)} € = ${Math.round(expect)} € tiesioginių + priedai`, [ac0.total, ac1.total, expect]);
  U(ac1.undo === ac0.undo + 1 && (!ac1.v3 || ac1.in3d), 'vienas atšaukimo žingsnis; 3D – akcentinė siena', ac1);
  // spalva tai pačiai sienai (atspalvis) – kaina nesikeičia
  const hex = await pg.evaluate(() => N.Core.materials.paints()[20].hex);
  await pg.click(`#panel [data-mp-side="${ac0.room}|${ac0.side}"] [data-mpsidepaint="${ac0.room}|${ac0.side}|${hex}"]`);
  await pg.waitForTimeout(1000);
  const ac2 = await pg.evaluate(([rid, i]) => { const A = N.App, r = A.p.rooms.find((q) => q.id === rid); return { side: r.sideMat && r.sideMat[i], total: N.estimate(A.p).total, color: (N.MAT[r.sideMat && r.sideMat[i]] || {}).color }; }, [ac0.room, ac0.side]);
  U(ac2.side === 'clinker-red~' + hex.slice(1) && ac2.color === hex && Math.abs(ac2.total - ac1.total) < 0.01, 'akcentinės sienos spalva – kaina nepasikeitė', ac2);
  await pg.evaluate(() => { N.App.undo(); N.App.undo(); });
  await pg.waitForTimeout(900);
  const ac3 = await pg.evaluate(([rid]) => { const A = N.App, r = A.p.rooms.find((q) => q.id === rid); return { sideMat: r.sideMat || null, total: N.estimate(A.p).total }; }, [ac0.room]);
  U(!ac3.sideMat && Math.abs(ac3.total - ac0.total) < 0.5, 'du atšaukimai – siena vėl kaip kitos, sąmata kaip pradžioje', ac3);
  ui.summary += `; akcentinė siena „${ac0.name}“ ${String(Math.round(ac0.len) / 100).replace('.', ',')} m: klinkeris ${ac1.qty} m², sąmata +${Math.round(ac1.total - ac0.total)} €, 3D ${ac1.in3d ? 'taip' : '–'}`;
  // 8. EN: parinkiklio užrašai išversti (app/js/i18n-en.js)
  const pe = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await pe.addInitScript(() => { try { localStorage.setItem('nk-lang', 'en'); } catch (e) {} });
  await pe.goto('http://localhost:' + srv.address().port + '/');
  await pe.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.MatPicker, null, { timeout: 90000 });
  const en = await pe.evaluate(() => {
    N.App.newFromTemplate('seimos-100');
    const r = N.App.p.rooms.find((q) => !N.isOutdoor(q));
    N.App.step = 'finish'; N.App.select({ kind: 'room', id: r.id });
    const h = N.MatPicker.html('floor', null, 'setfloor') + N.MatPicker.details('roof', 'Danga', 'roof', N.App.p.roof.cover, 'cover');
    return { lang: N.LANG, tile: /60×60 cm, 2 mm joint/.test(h), board: /board 18×180 cm/.test(h), own: /own pattern/.test(h), lic: /Licence: CC0/.test(h), lt: /siūlė|lenta |savas raštas|Licencija/.test(h), sum: /<b>Covering<\/b>/.test(h) };
  });
  ui.fails.push(...(en.lang === 'en' && en.tile && en.board && en.own && en.lic && en.sum && !en.lt ? [] : ['EN parinkiklis neišverstas – ' + JSON.stringify(en)]));
  await pe.close();
  ui.summary += en.lang === 'en' && !en.lt ? '; EN užrašai išversti' : '';
  const fails = res.fails.concat(ui.fails, errs.slice(0, 5));
  console.log(fails.length ? 'MEDŽIAGOS (naršyklė) NEPAVYKO: ' + fails.slice(0, 15).join('; ') :
    `MEDŽIAGOS (naršyklė) OK – ${res.n} įrašai, programos N.MAT ${res.mat}/${res.mat} su atitikmeniu; €/m² = PriceBook ${res.priced}/${res.priced}; ` +
    `3D rinkinys ir pakartojimas iš įrašo ${res.scanOk}/${res.samples} (pavyzdinės + APD); dokumento lentelė 3D PBR + mastelis ${res.docOk}/${res.docN}; 15 stilių per paletes = N.applyStyle ${res.styleRuns} (${res.tpls} šablonai × 15); ` +
    `R-MAT-COMPLEX-INSUL block; fasado zonos ${res.zones.map(([z, n]) => z + ' ' + n).join(', ')}; UI parinkiklis: ${ui.summary}`);
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
})();
