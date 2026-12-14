// V2-E7 medžiagų sistema (agentas MM) – naršyklės testas (programa index.html, listen(0)).
//  1. core/materials-data.js ir core/materials.js įkeliami prieš model.js; N.Core.materials yra, be klaidų.
//  2. Visas programos N.MAT (po visų skriptų) – kiekvienas id turi medžiagos įrašą (0 trūkstamų).
//  3. Kiekvieno įrašo €/m² = N.Core.PriceBook (m + d) × mult programoje; kodai yra kainyne.
//  4. 3D: skenuotas rinkinys ir pakartojimas imami iš medžiagos įrašo (pavyzdinės medžiagos): userData.scan = pbr.set, worldMM = repeatMM.
//  5. 15 stilių per paletes: N.applyStyle su styleOf(paletė) duoda tą patį projektą kaip N.applyStyle(stilius) – 3 šablonai.
//  6. R-MAT-COMPLEX-INSUL programoje: šablono išorės rinkinys + FAS-01 apdaila → block; API fasadui ir produktams.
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
    const samples = M.all().filter((r) => r.sample && r.legacyId);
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
    return { fails, n: M.count, mat: Object.keys(N.MAT).length, priced, scanOk, samples: samples.length, styleRuns, tpls: tpls.length, zones };
  });
  const fails = res.fails.concat(errs.slice(0, 5));
  console.log(fails.length ? 'MEDŽIAGOS (naršyklė) NEPAVYKO: ' + fails.slice(0, 15).join('; ') :
    `MEDŽIAGOS (naršyklė) OK – ${res.n} įrašai, programos N.MAT ${res.mat}/${res.mat} su atitikmeniu; €/m² = PriceBook ${res.priced}/${res.priced}; ` +
    `3D rinkinys ir pakartojimas iš įrašo ${res.scanOk}/${res.samples} pavyzdinių; 15 stilių per paletes = N.applyStyle ${res.styleRuns} (${res.tpls} šablonai × 15); ` +
    `R-MAT-COMPLEX-INSUL block; fasado zonos ${res.zones.map(([z, n]) => z + ' ' + n).join(', ')}`);
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
})();
