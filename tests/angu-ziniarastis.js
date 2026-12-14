/* P2D-08: angų žymėjimas plane (L1, D1… + „1200×1500, h=900“) ir langų bei durų žiniaraštis (tipas, kiekis, Uw, kaina).
   Tikrinama 3 šablonuose: kiekvienas modelio langas ir durys (išskyrus „angą be durų“) turi žymenį; žiniaraščio kiekių suma =
   modelio angų skaičius; kiekvieno tipo kiekis = modelio angų su tuo pačiu tipu, rėmu, dydžiu ir palange skaičius;
   žiniaraščio suma € = sąmatos langų ir durų eilučių suma; plano lape kiekvienai angai yra žymuo ir dydžio užrašas;
   pakeitus lango dydį keičiasi ir žiniaraštis, ir užrašas plane. Paleidimas: node tests/angu-ziniarastis.js
   Ataskaita: docs/reports/angu-ziniarastis.md, ekrano nuotraukos angu-zymes-planas.png, angu-ziniarastis.png. */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const REP = path.join(__dirname, '..', 'docs', 'reports');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.html': 'text/html', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const TPLS = ['seimos-100', 'dviaukstis-180', 'su-garazu-120'];

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => { if (live) errs.push(e.message); });
  let live = true; // po setContent (ekrano nuotraukos) programos puslapio nebėra – klaidos nebeskaičiuojamos
  pg.on('console', (m) => { if (live && m.type() === 'error') errs.push(m.text() + ' ' + JSON.stringify(m.location())); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.waitForTimeout(2000);
  const R = [];
  for (const id of TPLS) {
    await pg.evaluate((t) => { const tp = N.TEMPLATES.find((x) => x.id === t); N.App.setProject(N.normalize(tp.build()), true); N.App.showStart(false); }, id);
    await pg.waitForTimeout(600);
    const r = await pg.evaluate(() => {
      const p = N.App.p, OS = N.OpenSched, D = N.Drawings;
      const t0 = performance.now();
      const M = OS.marks(p);
      const ms = performance.now() - t0;
      // modelis: angos aukštuose su patalpomis (kaip sąmatoje), be „angos be durų“
      const lv = new Set([...N.groundLevels(p), ...p.levels.map((l) => l.idx).filter((i) => i < 0 && N.levelPolys(p, i).length)]);
      const model = p.openings.filter((o) => lv.has(o.level) && (o.kind === 'window' || (N.DOOR_TYPES[o.type] || {}).price));
      const key = (o) => o.kind === 'window' ? ['L', o.style || 'single', o.frame || 'pvc', Math.round(o.w), Math.round(o.h), Math.round(o.sill || 0)].join('|') : ['D', o.type || 'int-flat', Math.round(o.w), Math.round(o.h), o.handle || 'lever'].join('|');
      const cnt = {}; model.forEach((o) => { cnt[key(o)] = (cnt[key(o)] || 0) + 1; });
      const perType = M.types.every((ty) => cnt[ty.key] === ty.qty) && Object.keys(cnt).length === M.types.length;
      const allMarked = model.every((o) => M.of(o));
      const sumQty = M.types.reduce((s, x) => s + x.qty, 0);
      // sąmata: langų ir durų eilutės (estimate.js „Langai ir durys“)
      const est = N.estimate(p);
      const katIds = new Set(model.filter((o) => o.kind === 'window' && N.katWindow && N.katWindow(o)).map((o) => N.katWindow(o).id));
      const estSum = est.lines.filter((l) => ['openings', 'interior', 'facade'].includes(l.stage) && (/^(LAN|DUR)-/.test(l.id) || katIds.has(l.id))).reduce((s, l) => s + l.t, 0);
      // plano lapai: žymenys ir dydžio užrašai
      const levels = N.groundLevels(p);
      let tags = 0, svgTags = 0, overlap = 0, sample = null, missing = [];
      levels.forEach((li) => {
        const sh = D.sheetSVG(p, 'plan', li);
        const tg = sh.info.opTags || [];
        tags += tg.length;
        tg.forEach((x) => { if (sh.svg.includes('>' + x.mark + '<') && sh.svg.includes('>' + x.txt + '<')) svgTags++; else missing.push(x.mark + ' ' + x.txt); });
        tg.forEach((a, i) => tg.slice(i + 1).forEach((c) => { if (a.box[0] < c.box[2] && a.box[2] > c.box[0] && a.box[1] < c.box[3] && a.box[3] > c.box[1]) overlap++; }));
        if (!sample && tg.length) sample = tg.find((x) => /h=/.test(x.txt)) || tg[0];
      });
      const onLevels = model.filter((o) => levels.includes(o.level)).length;
      // žiniaraščio lapas
      const ws = D.sheetList(p).filter((s) => s.kind === 'wsched');
      const wsSvg = ws.map((s) => D.sheetSVG(p, 'wsched', s.arg).svg).join('');
      const rowsInSheet = M.types.filter((ty) => wsSvg.includes('>' + ty.mark + '<')).length;
      const fmt = /^\d+×\d+, h=\d+$/.test((sample || {}).txt || '');
      return {
        win: M.win, door: M.door, types: M.types.length, model: model.length, sumQty, perType, allMarked, ms: Math.round(ms * 10) / 10,
        overlap, total: Math.round(M.total), estSum: Math.round(estSum), tags, svgTags, onLevels, missing: missing.slice(0, 5), sample, fmt,
        sheets: ws.length, rowsInSheet, uw: M.types.filter((x) => x.kind === 'window').every((x) => x.U > 0.5 && x.U < 1.5),
        rows: N.OpenSched.rows(p).slice(0, 40),
      };
    });
    // pakeitus lango dydį (pirmas L tipo langas: plotis +30 cm) – keičiasi žiniaraštis ir užrašas plane
    const ch = await pg.evaluate(() => {
      const p = N.App.p, OS = N.OpenSched;
      const M0 = OS.marks(p);
      const o = M0.list.find((x) => x.o.kind === 'window' && x.li >= 0).o;
      const ty0 = M0.of(o), q0 = ty0.qty, txt0 = OS.sizeTxt(o);
      const sh0 = N.Drawings.sheetSVG(p, 'plan', o.level);
      o.w += 30; N.App.commit();
      const M1 = OS.marks(p), ty1 = M1.of(o), txt1 = OS.sizeTxt(o);
      const sh1 = N.Drawings.sheetSVG(p, 'plan', o.level);
      const ws = N.Drawings.sheetSVG(p, 'wsched', 0).svg;
      const res = { txt0, txt1, newType: ty1 !== ty0 && ty1.qty === 1 && (q0 === 1 || M1.types.find((x) => x.key === ty0.key).qty === q0 - 1), planOld: sh0.svg.includes('>' + txt0 + '<'), planNew: sh1.svg.includes('>' + txt1 + '<'), schedNew: ws.includes((o.w * 10) + ' × ' + (o.h * 10)) };
      N.App.undo && N.App.undo();
      return res;
    });
    const ok = r.allMarked && r.perType && r.sumQty === r.model && Math.abs(r.total - r.estSum) <= 1 && r.tags === r.onLevels && r.svgTags === r.tags && r.fmt && r.sheets >= 1 && r.rowsInSheet === r.types && r.uw && ch.newType && ch.planOld && ch.planNew && ch.schedNew && r.ms < 300 && r.overlap === 0;
    R.push({ id, ok, r, ch });
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${id}: langai ${r.win}, durys ${r.door}, tipų ${r.types}; modelis ${r.model} = žiniaraštis ${r.sumQty}; suma ${r.total} € = sąmata ${r.estSum} €; plane žymių ${r.svgTags}/${r.onLevels}, persidengia ${r.overlap}; pavyzdys ${r.sample && r.sample.mark + ' „' + r.sample.txt + '“'}; pakeitimas ${ch.txt0} → ${ch.txt1} ${ch.planNew && ch.schedNew ? '✓' : '✗'}${ok ? '' : ' ' + JSON.stringify({ r: Object.assign({}, r, { rows: undefined }), ch })}`);
  }
  // ekrano nuotraukos: plano fragmentas su žymenimis ir žiniaraščio lapas (pirmas šablonas)
  await pg.evaluate((t) => { const tp = N.TEMPLATES.find((x) => x.id === t); N.App.setProject(N.normalize(tp.build()), true); N.App.showStart(false); }, TPLS[0]);
  await pg.waitForTimeout(500);
  const shots = await pg.evaluate(() => ({ plan: N.Drawings.sheetSVG(N.App.p, 'plan', 0).svg, ws: N.Drawings.sheetSVG(N.App.p, 'wsched', 0).svg }));
  live = false;
  for (const [k, f] of [['plan', 'angu-zymes-planas.png'], ['ws', 'angu-ziniarastis.png']]) {
    await pg.setContent(`<html><body style="margin:0;background:#fff"><img id="i" style="width:1600px" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(shots[k])}"></body></html>`);
    await pg.waitForTimeout(400);
    await (await pg.$('#i')).screenshot({ path: path.join(REP, f) });
  }
  await b.close(); srv.close();
  const pass = R.filter((x) => x.ok).length, fine = pass === R.length && !errs.length;
  const md = ['# Angų žymėjimas ir langų bei durų žiniaraštis – P2D-08', '', `Sugeneruota: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · \`node tests/angu-ziniarastis.js\`.`, '',
    `**Rezultatas: ${pass}/${R.length}, konsolės klaidų ${errs.length}.**`, '',
    'Kiekvienas langas ir durys gauna tipo žymenį (L1, L2… – langai, D1, D2… – durys; vienodi gaminiai – tas pats žymuo). Plane prie angos – žymuo ir „plotis×aukštis, h=palangė“ mm (langai patalpos pusėje, durys – priešingoje varčiai pusėje, lygiagrečiai sienai; DXF sluoksnis ANGU_ZYMES). Lapas B-50 „Langų ir durų žiniaraštis“ (Brėžiniai → Planai): eskizas, žymuo, tipas, rėmas, dydis, palangė, kiekis, plotas, Uw, vnt. kaina, suma, aukštai. Kodas – `app/js/opening-sched.js`, žymenys plane – `drawings.js` `openingTags`.', '',
    'Patikros kiekvienam šablonui: visi modelio langai ir durys pažymėti; kiekvieno tipo kiekis = modelio angų su tuo pačiu tipu, rėmu, dydžiu ir palange skaičius; kiekių suma = modelio angų skaičius; žiniaraščio suma = sąmatos langų ir durų eilučių suma (langas, montavimas LAN-06, palangės LAN-07/08, durys su rankena); kiekvienam žymeniui plano SVG yra ir žymuo, ir dydžio užrašas; pakeitus lango plotį (+300 mm) atsiranda naujas tipas, keičiasi plano užrašas ir žiniaraščio eilutė.', '',
    '| Šablonas | Langai | Durys | Tipai | Modelis = žiniaraštis | Suma € = sąmata € | Žymės plane | Persidengia | Pakeitimas | Rezultatas |', '|---|---|---|---|---|---|---|---|---|---|',
    ...R.map((x) => `| ${x.id} | ${x.r.win} | ${x.r.door} | ${x.r.types} | ${x.r.model} = ${x.r.sumQty} | ${x.r.total} = ${x.r.estSum} | ${x.r.svgTags}/${x.r.onLevels} | ${x.r.overlap} | ${x.ch.txt0} → ${x.ch.txt1} | ${x.ok ? '✓' : '✗'} |`), '',
    `## Žiniaraštis – ${R[0].id}`, '', '| Žymuo | Tipas | Rėmas | Dydis, mm | Palangė, mm | Kiekis | Plotas, m² | Uw | Vnt. €| Suma € | Aukštai |', '|---|---|---|---|---|---|---|---|---|---|---|',
    ...R[0].r.rows.map((row) => '| ' + row.join(' | ') + ' |'), '',
    '![Plano fragmentas su angų žymenimis](angu-zymes-planas.png)', '', '![Langų ir durų žiniaraštis](angu-ziniarastis.png)', '',
    errs.length ? '## Konsolės klaidos\n\n' + errs.map((e) => '- ' + e).join('\n') : ''];
  fs.writeFileSync(path.join(REP, 'angu-ziniarastis.md'), md.join('\n') + '\n');
  if (errs.length) console.log('KLAIDOS:', errs.slice(0, 5).join(' | '));
  console.log(`ANGŲ ŽINIARAŠTIS: ${fine ? 'OK' : 'KLAIDA'} ${pass}/${R.length}`);
  process.exit(fine ? 0 : 1);
})();
