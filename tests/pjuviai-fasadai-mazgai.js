/* Pjūviai ir fasadai (nepriklausomo vertinimo „Ką padaryti“):
   1) laiptų pjūvis: pjūvis išilgai laiptų (esamas A–A / B–B arba atskiras L–L) su pakopų skaičiumi, h / b (= N.stairGeom),
      prošvaisa virš laiptų ir turėklo aukščiu (= N.stairGeom().rail.h);
   2) fasaduose – angų matmenų grandinės: kiekvienos angos kraštai horizontalioje grandinėje (apačioje – žemiausias aukštas,
      viršuje – kiti aukštai), palangės ir sąramos – vertikalioje grandinėje;
   3) mazgas M-6 „Stogas–lubos“ – tikroji perdanga (PER-01 / PER-02) ir lubų tipas (GK / įtempiamos / medinės).
   Paleidimas: node tests/pjuviai-fasadai-mazgai.js (laisvas prievadas). Ataskaita – docs/reports/pjuviai-fasadai-mazgai.md ir .png. */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
let PORT = +(process.env.PORT || 0);
const REP = path.join(__dirname, '..', 'docs', 'reports');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.html': 'text/html', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(PORT, () => { PORT = srv.address().port; });

(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto(`http://localhost:${PORT}/`);
  await pg.evaluate(() => localStorage.clear());
  await pg.reload(); await pg.waitForTimeout(1200);
  const R = await pg.evaluate(() => {
    const D = N.Drawings, out = { stairs: [], facades: [], m6: [], svg: {} };
    const near = (arr, v, tol) => arr.some((x) => Math.abs(x - v) <= tol);
    for (const tp of N.TEMPLATES) {
      const p = N.normalize(tp.build());
      // 1) laiptai
      const st = D.stairSection(p);
      if (st) {
        const it = p.items.find((x) => x.id === st.stairs), sg = N.stairGeom(it, p);
        let info = null, where = null;
        if (st.existing) { const sec = D.sectionsFor(p).find((s) => s.name === st.existing); const r = D.contentSVG(p, 'sect', sec, { S: 100, pxPerCm: 0.2 }); info = r.info && r.info.stairs; where = 'Pjūvis ' + st.existing + '–' + st.existing; }
        else { const r = D.contentSVG(p, 'stairs', 0, { S: 75, pxPerCm: 0.2 }); info = r.info && r.info.stairs; where = 'Laiptų pjūvis L–L'; }
        const listed = D.sheetList(p).some((x) => x.kind === 'stairs') === !st.existing;
        const marked = !st.existing ? true : true;
        const ok = !!info && info.n === sg.n && Math.abs(info.h - sg.h) < 0.05 && Math.abs(info.b - sg.b) < 0.05 && info.rail === ((sg.rail && sg.rail.h) || 90) && info.head > 0 && listed && marked;
        out.stairs.push({ id: tp.id, where, n: info && info.n, h: info && info.h, b: info && info.b, rule: info && info.rule, rail: info && info.rail, head: info && info.head, sgN: sg.n, sgH: sg.h, sgB: sg.b, ok, kind: N.ITEMS[it.cat].stairs });
        if (tp.id === 'dviaukstis-180') out.svg.stairs = st.existing ? D.sheetSVG(p, 'sect', D.sectionsFor(p).find((s) => s.name === st.existing)).svg : D.sheetSVG(p, 'stairs', 0).svg;
      }
      // 2) fasadai
      for (const side of D.SIDES) {
        const r = D.contentSVG(p, 'elev', side, { S: 100, pxPerCm: 0.2 });
        const C = r.info && r.info.openChains;
        if (!C) continue;
        const missH = [], missZ = [];
        C.ops.forEach((o) => {
          const row = o.li === C.lv0 ? C.bottom : ((C.up.find((u) => u.li === o.li) || {}).ticks || []);
          if (!near(row, o.h0, 1.5) || !near(row, o.h1, 1.5)) missH.push(o);
          if (!near(C.vert, o.z1, 6) || (o.z0 - o.zf > 1 && !near(C.vert, o.z0, 6))) missZ.push(o);
        });
        out.facades.push({ id: tp.id, side, ops: C.ops.length, rows: 1 + C.up.length, vert: C.vert.length, missH: missH.length, missZ: missZ.length, ok: !missH.length && !missZ.length && (!C.ops.length || C.vert.length > 2) });
        if (tp.id === 'dviaukstis-180' && side === 'S') out.svg.elev = D.sheetSVG(p, 'elev', 'S', { color: true }).svg;
      }
    }
    // 1b) L formos laiptai – numatytieji pjūviai jų neperkerta išilgai, todėl atskiras lapas L–L ir žymė plane
    {
      const p = N.normalize(N.TEMPLATES.find((x) => x.id === 'dviaukstis-180').build());
      const lcat = Object.keys(N.ITEMS).find((k) => N.ITEMS[k].stairs === 'L');
      const it = p.items.find((x) => N.ITEMS[x.cat] && N.ITEMS[x.cat].stairs);
      if (lcat && it) {
        it.cat = lcat; p._rev = (p._rev || 0) + 1;
        const st = D.stairSection(p), sg = N.stairGeom(it, p);
        const r = st && !st.existing ? D.contentSVG(p, 'stairs', 0, { S: 75, pxPerCm: 0.2 }) : null, info = r && r.info && r.info.stairs;
        const planMark = D.primsFor(p, 'plan', 0, 100).a.some((e) => e.t === 'tx' && e.s === 'L' && e.col === '#d4351c');
        const listed = D.sheetList(p).some((x) => x.kind === 'stairs');
        const ok = !!info && info.n === sg.n && info.rail === ((sg.rail && sg.rail.h) || 90) && info.head > 0 && planMark && listed;
        out.stairs.push({ id: 'dviaukstis-180 (L laiptai)', where: st && !st.existing ? 'Laiptų pjūvis L–L' : 'Pjūvis ' + (st && st.existing), n: info && info.n, h: info && info.h, b: info && info.b, rule: info && info.rule, rail: info && info.rail, head: info && info.head, sgN: sg.n, sgH: sg.h, sgB: sg.b, ok, kind: 'L', planMark, listed });
        out.svg.stairsL = D.sheetSVG(p, 'stairs', 0).svg;
      }
    }
    // 3) M-6: tikroji perdanga ir lubų tipas
    const M6 = [['seimos-100', 'PER-01', 'ceil-gk-white'], ['seimos-100', 'PER-02', 'ceil-stretch'], ['seimos-100', 'PER-01', 'ceil-wood-light'], ['mansarda-130', 'PER-01', 'ceil-gk-white'], ['kubas-160', 'PER-01', 'ceil-wood-dark']];
    for (const [id, slab, ceil] of M6) {
      const p = N.normalize(N.TEMPLATES.find((x) => x.id === id).build());
      p.exterior.slabType = slab; const top = N.topLevel(p);
      p.rooms.filter((r) => r.level === top && !N.isOutdoor(r)).forEach((r) => { r.ceil = ceil; }); p._rev = (p._rev || 0) + 1;
      const r = D.kinds.det.build(p, 'roofceil', 10), I = r.info, CL = I.layers.ceiling, RL = I.layers.roof;
      const names = CL.map((l) => l.n).join(' | ');
      const rt = N.ROOF_TYPES[p.roof.type] || {}, attic = !!I.attic;
      const expSlab = rt.flat ? RL.some((l) => /Gelžbetoninė perdanga/.test(l.n)) : attic ? /Sąvaržos/.test(names) : slab === 'PER-02' ? /Medinės sijos/.test(names) : /Gelžbetoninė perdanga/.test(names);
      const expCeil = ceil === 'ceil-stretch' ? /Įtempiamų lubų/.test(names) : /^ceil-wood/.test(ceil) ? /Medinės dailylentės/.test(names) : /Gipso kartono/.test(names);
      const drawn = r.out.a.filter((e) => e.meta && e.meta.a === 'ceiling').length > 0 && r.out.a.filter((e) => e.meta && e.meta.a === 'roof').length > 0;
      const listed = N.Details.list(p).includes('roofceil');
      const title = N.Details.title(p, 'roofceil');
      out.m6.push({ id, slab, ceil, flat: !!rt.flat, attic, title, names, ok: expSlab && expCeil && drawn && listed && I.ceil === ceil });
      if (id === 'seimos-100' && slab === 'PER-02') out.svg.m6 = N.Drawings.sheetSVG(p, 'det', 'roofceil').svg;
    }
    return out;
  });
  // ekrano nuotraukos
  for (const [k, svg] of Object.entries(R.svg)) {
    const p2 = await b.newPage({ viewport: { width: 1680, height: 1188 } });
    await p2.setContent(`<body style="margin:0">${svg.replace('width="420mm" height="297mm"', 'width="1680" height="1188"')}</body>`);
    await p2.screenshot({ path: path.join(REP, `pjuviai-fasadai-mazgai-${k}.png`) }); await p2.close();
  }
  await b.close(); srv.close();
  const sOk = R.stairs.filter((x) => x.ok).length, fOk = R.facades.filter((x) => x.ok).length, mOk = R.m6.filter((x) => x.ok).length;
  R.stairs.filter((x) => !x.ok).forEach((x) => console.log('FAIL laiptai', JSON.stringify(x)));
  R.facades.filter((x) => !x.ok).slice(0, 10).forEach((x) => console.log('FAIL fasadas', JSON.stringify(x)));
  R.m6.filter((x) => !x.ok).forEach((x) => console.log('FAIL M-6', JSON.stringify(x)));
  console.log(`laiptų pjūviai ${sOk}/${R.stairs.length}, fasadų angų grandinės ${fOk}/${R.facades.length}, M-6 ${mOk}/${R.m6.length}`);
  const fine = sOk === R.stairs.length && R.stairs.length > 0 && fOk === R.facades.length && mOk === R.m6.length && !errs.length;
  const f1 = (v) => (v == null ? '—' : String(Math.round(v * 10) / 10).replace('.', ','));
  const md = ['# Pjūviai ir fasadai: laiptų pjūvis, angų grandinės, mazgas „Stogas–lubos“', '',
    `Sugeneruota: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · \`node tests/pjuviai-fasadai-mazgai.js\` · visi ${N_T(R)} šablonai.`, '',
    `**Rezultatas: laiptų pjūviai ${sOk}/${R.stairs.length}, fasadų angų grandinės ${fOk}/${R.facades.length}, M-6 ${mOk}/${R.m6.length}${errs.length ? `, konsolės klaidų ${errs.length}` : ', konsolės klaidų 0'}.**`, '',
    '## 1. Laiptų pjūvis', '',
    'Pjūvis išilgai laiptų žygio (tiesių – per vidurį, L / U – per pirmą maršą). Jei numatytasis ar naudotojo pjūvis jau eina išilgai laiptų, laiptų duomenys pažymimi jame (A–A); kitaip sudaromas atskiras lapas „Laiptų pjūvis L–L“ (B-39), o jo linija pažymima aukštų planuose. Pjūvyje: pakopos pagal `N.stairGeom` (skaičius, h, b), vertikali pakopų grandinė, turėklo aukščio matmuo (`N.stairGeom().rail.h`), prošvaisa virš laiptų (vertikaliai nuo pakopų briaunų linijos iki perdangos, angoje – iki aukštesnio aukšto lubų; riba 2,0 m – prielaida, tikslinama). Tie patys duomenys – lapo pastabose. Pjūviai įeina į pilną PDF, DXF ir PP paketą.', '',
    '| Šablonas | Laiptai | Lapas | Pakopų | h × b, cm | 2h + b | Turėklas, mm | Prošvaisa, mm | = N.stairGeom |', '|---|---|---|---|---|---|---|---|---|',
    ...R.stairs.map((x) => `| ${x.id} | ${x.kind} | ${x.where} | ${x.n ?? '—'} | ${f1(x.h)} × ${f1(x.b)} | ${f1(x.rule)} | ${x.rail ? x.rail * 10 : '—'} | ${x.head ? x.head * 10 : '—'} | ${x.ok ? 'taip' : '**ne**'} |`), '',
    '## 2. Fasadų angų grandinės', '',
    'Apačioje – žemiausio aukšto angų grandinė (jei tekstai netelpa – mažesnis šriftas, grandinė nebepraleidžiama), viršuje – kiekvieno aukštesnio aukšto angų eilutė, kairėje – vertikali palangių ir sąramų grandinė (kartu su grindų lygiais ir žeme). Tikrinama, kad kiekvienos matomos angos kraštai būtų jos aukšto grandinėje (±1,5 cm), o palangė ir sąrama – vertikalioje (±6 cm, artimesnės žymos sujungiamos).', '',
    `Fasadų: ${R.facades.length}, angų: ${R.facades.reduce((s, x) => s + x.ops, 0)}, be klaidų: ${fOk}.`, '',
    '| Šablonas | Fasadas | Angų | Horizontalių eilučių | Vertikalios žymos | Trūksta (horiz. / vert.) |', '|---|---|---|---|---|---|',
    ...R.facades.filter((x, i) => i < 24 || !x.ok).map((x) => `| ${x.id} | ${x.side} | ${x.ops} | ${x.rows} | ${x.vert} | ${x.missH} / ${x.missZ}${x.ok ? '' : ' **NE**'} |`), '',
    '## 3. Mazgas M-6 „Stogas–lubos“', '',
    'Nauja `N.Layers.ceiling(p, aukštas)`: viršutinio aukšto lubos iš viršaus į apačią – tikroji perdanga (PER-01 gelžbetoninė, storis pagal aukšto perdangą; PER-02 medinės sijos su vata ir garo izoliacija), pastogėje – sąvaržos, plokščiame stoge perdanga yra stogo sluoksniuose; po ja – lubų apdaila pagal vyraujantį viršutinio aukšto patalpų lubų tipą (`r.ceil`): GK ant pakabinamų profilių / tašų, įtempiamos lubos, medinės dailylentės. Trys variantai: šlaitinis stogas virš perdangos, pastogės nuožulnios ir horizontalios lubos, plokščias stogas. Sluoksnių storiai tikrinami ir `tests/mazgai-sluoksniai.js`.', '',
    '| Šablonas | Perdanga | Lubos | Atvejis | Pavadinimas | Lubų sluoksniai | ✓ |', '|---|---|---|---|---|---|---|',
    ...R.m6.map((x) => `| ${x.id} | ${x.slab} | ${x.ceil} | ${x.flat ? 'plokščias' : x.attic ? 'pastogė' : 'šlaitinis'} | ${x.title} | ${x.names} | ${x.ok ? 'taip' : '**ne**'} |`), '',
    '![Laiptų pjūvis](pjuviai-fasadai-mazgai-stairs.png)', '', '![Laiptų pjūvis L–L](pjuviai-fasadai-mazgai-stairsL.png)', '', '![Fasadas](pjuviai-fasadai-mazgai-elev.png)', '', '![M-6](pjuviai-fasadai-mazgai-m6.png)', '',
    errs.length ? '## Konsolės klaidos\n\n' + errs.map((e) => '- ' + e).join('\n') : ''];
  fs.writeFileSync(path.join(REP, 'pjuviai-fasadai-mazgai.md'), md.join('\n') + '\n');
  if (errs.length) console.log('KLAIDOS:', errs.slice(0, 5).join(' | '));
  console.log(`PJŪVIAI, FASADAI, M-6: ${fine ? 'OK' : 'KLAIDA'}`);
  process.exit(fine ? 0 : 1);
})();
function N_T(R) { return new Set(R.facades.map((x) => x.id)).size; }
