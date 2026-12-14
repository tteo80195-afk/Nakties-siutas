/* T7: „Projektiniai pasiūlymai“ (PP) statybos leidimui – paketo patikra 5 šablonuose.
   Tikrinama: (1) puslapių skaičius = lapų sąrašas ir sudėtis (titulinis, žiniaraštis, rodikliai, aiškinamasis raštas,
   sklypo planas, kiekvieno aukšto planas, stogas, 4 fasadai, pjūviai, pjūvio perspektyva, 2–3 vizualizacijos);
   (2) TEP reikšmės = N.Norms reikšmės (perskaičiuotos iš naujo), 0 skirtumų, ir tos pačios reikšmės yra PDF tekste;
   (3) aiškinamajame rašte yra kiekvienas reglamento / atstumų radinys (pavadinimas ir tekstas, iš PDF teksto);
   (4) kiekviename puslapyje yra spaudas: „Stadija“ „PP“, lapo žymuo, „Projekto vadovas (PV)“, mastelis.
   Ekrano nuotraukos: docs/reports/pp-paketas-*.png. Ataskaita: docs/reports/pp-paketas.md.
   Paleidimas: node tests/pp-paketas.js (laisvas prievadas; reikia pdftotext, pdfinfo, pdftoppm). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', 'app');
let PORT = +(process.env.PORT || 0); // 0 – laisvas prievadas (lygiagretūs testai nesusiduria)
const REP = path.join(__dirname, '..', 'docs', 'reports');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pp-'));
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(PORT, () => { PORT = srv.address().port; });

// reglamentas: dalis šablonų su ribomis, kurias namas pažeidžia (kad radinių būtų ką tikrinti)
const CASES = [
  ['seimos-100', { cover: 10, hRidge: 5 }],
  ['su-garazu-120', { dist: 12, green: 85, line: 20 }, { consent: true }], // „Bus kaimyno sutikimas“ → A7 kontroliniame sąraše
  ['kubas-160', { floors: 1, intens: 0.1, pitchMin: 30 }, { far: 3000, lks: true }], // namas > 25 m nuo gatvės (gaisrinių privažiavimas) + LKS-94 ribų taškai
  ['mansarda-130', null, { slope: 'slope10', z0: 112.4 }], // nuolaidus sklypas su žinomu ±0,000 (LAS-07): vertikalusis planas ir fasadų žemės profilis
  ['su-rusiu', { hEave: 2.5 }, { slope: 'street' }],
];
const pdftext = (f, a, b) => execFileSync('pdftotext', ['-f', String(a), '-l', String(b), '-enc', 'UTF-8', f, '-'], { encoding: 'utf8', maxBuffer: 64 << 20 });
// tas pats keitimas kaip pdf-pp.js clean() ir _pdfLib.uni (simboliai, kurių šrifte nėra)
const norm = (s) => String(s).replace(/≈/g, '~').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/−/g, '-').replace(/–/g, '-').replace(/„|“/g, '"').replace(/³/g, '3').replace(/[✓✔]/g, '+').replace(/[  ]/g, ' ').replace(/\s+/g, '');

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push('ERR ' + m.text()); });
  await pg.goto(`http://localhost:${PORT}/`);
  await pg.evaluate(() => localStorage.clear());
  await pg.reload(); await pg.waitForTimeout(1500);
  // meniu „Statybos leidimo paketas (PP)“ ir PDF lango mygtukas
  const menuOk = await pg.evaluate(() => { const m = document.querySelector('#menu [data-m="pp"]'); return !!m && /Statybos leidimo paketas \(PP\)/.test(m.textContent); });
  console.log((menuOk ? 'OK  ' : 'FAIL') + ' meniu punktas „Statybos leidimo paketas (PP)“');
  // LKS-94 ribų taškų importas per sąsają (survey.js) → p.site.lks → situacijos plano koordinatės
  await pg.evaluate(() => { const tp = N.TEMPLATES.find((x) => x.id === 'seimos-100'); N.App.setProject(N.normalize(tp.build()), true); N.App.showStart(false); N.Survey.coords(N.App); });
  await pg.waitForSelector('#lks-t');
  await pg.fill('#lks-t', '1  6061234.56  581234.12\n2  6061260.10  581240.55\n3  6061252.33  581275.90\n4  6061226.80  581269.40');
  await pg.locator('button[value="ok"]').first().click(); await pg.waitForTimeout(400);
  await pg.locator('button[value="ok"]').first().click(); await pg.waitForTimeout(600);
  const lksImp = await pg.evaluate(() => { const m = N.PP.lksOf(N.App.p); return m ? m.map((q) => [q.X, q.Y]) : null; });
  const lksOk = !!lksImp && lksImp.length === 4 && lksImp[0][0] === 6061234.56 && lksImp[2][1] === 581275.9;
  console.log((lksOk ? 'OK  ' : 'FAIL') + ' LKS-94 importas → situacijos planas: ' + JSON.stringify(lksImp));
  const R = [];
  let shotsDone = false;
  for (const [id, reg, siteCfg] of CASES) {
    await pg.evaluate((t) => { const tp = N.TEMPLATES.find((x) => x.id === t); N.App.setProject(N.normalize(tp.build()), true); N.App.showStart(false); }, id);
    await pg.waitForTimeout(1200);
    const t0 = Date.now();
    const r = await pg.evaluate(async ([cfg, sc]) => {
      const p = N.App.p;
      if (cfg) { p.site.reg = Object.assign({}, p.site.reg || {}, cfg); p._rev = (p._rev || 0) + 1; }
      if (sc && sc.far) { // sklypas pailginamas gatvės link – namas toliau nuo gatvės
        const side = N.Norms.siteReg(p).street.side; p.site.poly = null; const s = p.site, k = sc.far; s.street = side; // gatvės pusė užfiksuojama (kitaip spėjama pagal įvažiavimą)
        if (side === 'S') s.d += k; else if (side === 'N') { s.y -= k; s.d += k; } else if (side === 'E') s.w += k; else { s.x -= k; s.w += k; }
        p._rev = (p._rev || 0) + 1;
      }
      if (sc && sc.consent) { p.site.consent = true; p._rev = (p._rev || 0) + 1; }
      if (sc && sc.lks) { const sp = N.sitePolygon(p); p.site.lks = { pts: sp.map((v) => ({ x: v[0], y: v[1], X: +(6061200 - v[1] / 100).toFixed(2), Y: +(581200 + v[0] / 100).toFixed(2) })) }; p._rev = (p._rev || 0) + 1; }
      if (sc) { if (sc.slope) { p.site.slope = sc.slope; p.site.points = N.Terrain.presetPoints(p, sc.slope); } if (sc.z0 != null) p.site.z0 = sc.z0; p._rev = (p._rev || 0) + 1; }
      const blob = await N.exportPDF(p, N.App.v3, { kind: 'pp', frames: 2, renderW: 1100 });
      const last = N.PP.last;
      // N.Norms iš naujo (nauja revizija – be talpyklos)
      p._rev = (p._rev || 0) + 1;
      const SR = N.Norms.siteReg(p), A = N.Norms.areas(p), E = N.Norms.energy(p);
      const src = { siteReg: SR, areas: A, energy: E };
      const val = (s) => { if (s === 'siteReg.cover*100') return SR.cover * 100; const [o, k] = s.split('.'); return src[o] ? src[o][k] : undefined; };
      const tep = last.tep.map((x) => ({ key: x.key, label: x.label, src: x.src, txt: x.txt, pdf: x.value, norms: x.src === 'calc' ? null : val(x.src) }));
      const reg = N.Norms.check(p).filter((f) => N.PP.REG_CODES.includes(f.code)).map((f) => ({ code: f.code, sev: f.severity, title: f.title, text: f.text }));
      const levels = A.levels.filter((l) => l.all > 0).length;
      const secs = N.Drawings.sectionsFor(p).length;
      const FT = N.PP.fireText(p), sv = N.Drawings.sheetSVG(p, 'situ', 0, {}).svg, lk = N.PP.lksOf(p);
      const situ = { label: sv.includes('Be topografinio pagrindo – papildyti iš REGIA / Geoportal'), north: />Š</.test(sv), street: sv.includes('>Gatvė<'), scale: sv.includes('1:2000'), lks: lk ? lk.length : 0, lksTxt: lk ? sv.includes(lk[0].X.toFixed(2)) : null };
      return { bytes: Array.from(new Uint8Array(await blob.arrayBuffer())), last, tep, reg, levels, secs, stairsN: N.Drawings.kinds.stairs ? N.Drawings.kinds.stairs.list(p).length : 0, v3: !!N.App.v3, fire: { lines: FT.lines, bad: FT.bad, d: FT.F.dBuild, e: FT.F.dEntr }, situ };
    }, [reg, siteCfg || null]);
    const ms = Date.now() - t0;
    const f = path.join(TMP, id + '.pdf');
    fs.writeFileSync(f, Buffer.from(r.bytes));
    const L = r.last;
    const pages = +execFileSync('pdfinfo', [f], { encoding: 'utf8' }).match(/Pages:\s+(\d+)/)[1];
    const size = execFileSync('pdfinfo', [f], { encoding: 'utf8' }).match(/Page size:\s+([^\n]+)/)[1];
    const kinds = L.pages.map((x) => x.kind);
    const cnt = (k) => kinds.filter((x) => x === k).length;
    const arPages = cnt('text');
    const expect = 3 + arPages + 4 + r.levels + 1 + 4 + r.secs + r.stairsN + (r.v3 ? 1 : 0) + Math.min(3, L.shots);
    const compOk = pages === L.n && L.pages.length === pages && pages === expect && cnt('title') === 1 && cnt('list') === 1 && cnt('tep') === 1 && cnt('site') === 1 && cnt('situ') === 1 && cnt('vert') === 1 && cnt('land') === 1 && cnt('plan') === r.levels && cnt('roof') === 1 && cnt('elev') === 4 && cnt('sect') === r.secs && cnt('stairs') === r.stairsN && cnt('vis') >= 2;
    // TEP: skaičiai ir tekstas
    const tepTxt = norm(pdftext(f, L.pages.find((x) => x.kind === 'tep').page, L.pages.find((x) => x.kind === 'tep').page));
    const tepDiff = r.tep.filter((x) => x.norms !== null && !(typeof x.pdf === 'string' ? x.pdf === x.norms : Math.abs(x.pdf - x.norms) < 1e-9));
    const tepMissing = r.tep.filter((x) => !tepTxt.includes(norm(x.txt)));
    // radiniai aiškinamajame rašte
    const ar = L.pages.filter((x) => x.kind === 'text').map((x) => x.page);
    // pdftotext eilutės gale esantį „-“ laiko kėlimo ženklu ir jį išmeta – todėl brūkšniai lyginant nepaisomi
    const nd = (s) => norm(s).replace(/-/g, '');
    const arTxt = nd(pdftext(f, Math.min(...ar), Math.max(...ar)));
    const regMissing = r.reg.filter((x) => !arTxt.includes(nd(x.title)) || !arTxt.includes(nd(x.text)));
    const noneOk = r.reg.length || arTxt.includes(nd('Reglamento ir atstumų pažeidimų nenustatyta.'));
    // spaudas kiekviename puslapyje
    const noStamp = [];
    for (let i = 1; i <= pages; i++) {
      const tx = pdftext(f, i, i), pgInfo = L.pages.find((x) => x.page === i);
      const ok = pgInfo && /Stadija/.test(tx) && /\bPP\b/.test(tx) && tx.includes(pgInfo.num) && /Projekto vadovas \(PV\)/.test(tx) && /Mastelis/.test(tx) && /Laida 0/.test(tx);
      if (!ok) noStamp.push(i);
    }
    // 8 priedo kontrolinis sąrašas: visi punktai su būsena, nuorodos – į esamus lapus, sąrašas žiniaraštyje
    const nums = new Set(L.pages.map((x) => x.num));
    const listTxt = nd(pdftext(f, L.pages.find((x) => x.kind === 'list').page, L.pages.find((x) => x.kind === 'list').page));
    const annexBad = (L.annex || []).filter((a) => !['yra', 'dalinai', 'trūksta'].includes(a.st) || (a.st !== 'trūksta' && !a.ref.length) || a.ref.some((n) => !nums.has(n)) || !listTxt.includes(nd(a.name).slice(0, 24)));
    const annexOk = (L.annex || []).length >= 14 && !annexBad.length && listTxt.includes(nd('8 priedo kontrolinis sąrašas'));
    // PP spragos: ašys planuose, vertikaliojo plano žymės, želdinimo planas, fasadų žemės profilis / vid. altitudė
    const P = (k) => L.pages.filter((x) => x.kind === k);
    const sloped = !!(siteCfg && siteCfg.slope);
    const drawn = {
      axes: P('plan').every((x) => x.info && x.info.axes && x.info.axes.x >= 2 && x.info.axes.y >= 2),
      vert: P('vert').every((x) => x.info && x.info.spots >= 4 && (!sloped || x.info.contours > 0)),
      land: P('land').length === 1,
      elev: P('elev').every((x) => x.info && x.info.gMean != null),
      annex: (L.annex || []).filter((a) => /^Aukštų planai/.test(a.name) || /^Sklypo sutvarkymo/.test(a.name)).every((a) => a.st === 'yra') && (!(siteCfg && siteCfg.z0 != null && sloped) || (L.annex || []).filter((a) => /^Vertikalusis|^Fasadai/.test(a.name)).every((a) => a.st === 'yra')),
    };
    // 8 priedo 2.1.3 numeracija (patikrinta e-seimas, D1-231 redakcija), situacijos planas, gaisrinių privažiavimas
    drawn.numbering = ['(2.1.3.1)', '(2.1.3.2, 2.1.3.13, 2.1.3.14)', '(2.1.3.5)', '(2.1.3.6, 2.2.6)', '(2.1.3.7)', '(2.1.3.8)', '(2.1.3.9)', '(2.1.3.12)'].every((h) => arTxt.includes(nd(h))) && !arTxt.includes(nd('punktų numeracija – patikrinti'));
    drawn.situ = r.situ.label && r.situ.north && r.situ.street && r.situ.scale && P('situ').every((x) => x.scale === 2000) && (!(siteCfg && siteCfg.lks) || (r.situ.lks >= 3 && r.situ.lksTxt)) && (L.annex || []).some((a) => a.pt === '2.2.1' && a.st === 'dalinai');
    drawn.fire = r.fire.lines.slice(0, 2).every((l) => arTxt.includes(nd(l))) && (!(siteCfg && siteCfg.far) || (r.fire.bad && r.fire.d > 25 && (L.annex || []).some((a) => a.pt === '2.2.6' && /NEATITINKA/.test(a.why)))) && (siteCfg && siteCfg.far ? true : !r.fire.bad);
    drawn.a7 = (siteCfg && siteCfg.consent) ? (L.annex || []).some((a) => a.pt === 'A7' && a.st === 'trūksta') && listTxt.includes(nd('Kaimyno sutikimas arba servitutas')) : !(L.annex || []).some((a) => a.pt === 'A7');
    const drawnOk = Object.values(drawn).every(Boolean);
    const all = pdftext(f, 1, pages);
    const check = (all.match(/patikrinti/g) || []).length;
    const pass = compOk && !tepDiff.length && !tepMissing.length && !regMissing.length && noneOk && !noStamp.length && annexOk && menuOk && drawnOk;
    R.push({ id, regCfg: reg, pages, size, expect, kinds: L.pages.map((x) => x.num + ' ' + x.title + (x.scale ? ' (1:' + x.scale + ')' : '')), compOk, tep: r.tep, tepDiff, tepMissing, regN: r.reg.length, reg: r.reg, regMissing, noStamp, check, ms, pass, shots: L.shots, annex: L.annex || [], annexOk, annexBad, drawn, drawnOk, siteCfg, fire: r.fire, situ: r.situ, axes: P('plan').map((x) => x.info && x.info.axes ? x.info.axes.x + '×' + x.info.axes.y : '—').join(', '), vert: P('vert').map((x) => x.info ? x.info.spots + ' žymių, ' + x.info.contours + ' horiz. atkarpų' : '—').join(''), gMean: P('elev').map((x) => x.info ? x.info.gMean : '—').join(' / ') });
    console.log(`${pass ? 'OK  ' : 'FAIL'} ${id}: ${pages} psl. (laukta ${expect}), TEP skirtumų ${tepDiff.length}, TEP nėra tekste ${tepMissing.length}, radinių ${r.reg.length} (trūksta ${regMissing.length}), be spaudo ${noStamp.length}, 8 priedas ${annexOk ? 'OK' : 'NE (' + annexBad.map((a) => a.name).join('; ') + ')'}, brėžiniai ${drawnOk ? 'OK' : 'NE ' + JSON.stringify(drawn)}, „patikrinti“ ×${check}, ${(ms / 1000).toFixed(1)} s`);
    if (!shotsDone && id === 'mansarda-130') { // nuolaidus sklypas su LAS-07 – rodo vertikalųjį planą ir žemės profilį
      shotsDone = true;
      // visų lapų miniatiūros ir pagrindiniai lapai
      execFileSync('pdftoppm', ['-r', '28', '-png', f, path.join(TMP, 'm')]);
      const want = { title: 'titulinis', list: 'ziniarastis-8-priedas', situ: 'situacijos-planas', vert: 'vertikalusis-planas', land: 'sutvarkymo-planas', tep: 'rodikliai', text: 'aiskinamasis', site: 'sklypo-planas', plan: 'planas', elev: 'fasadas', persp: 'pjuvio-perspektyva' };
      const used = new Set();
      for (const x of L.pages) {
        const k = want[x.kind]; if (!k || used.has(k)) continue; used.add(k);
        execFileSync('pdftoppm', ['-r', '60', '-png', '-singlefile', '-f', String(x.page), '-l', String(x.page), f, path.join(REP, 'pp-paketas-' + k)]);
      }
      R.thumbs = fs.readdirSync(TMP).filter((n) => /^m-\d+\.png$/.test(n)).sort().map((n) => path.join(TMP, n));
    }
  }
  // miniatiūrų lapas (Playwright – be papildomų bibliotekų)
  if (R.thumbs && R.thumbs.length) {
    const imgs = R.thumbs.map((p) => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64'));
    const tp = await b.newPage({ viewport: { width: 1200, height: 800 } });
    await tp.setContent(`<body style="margin:0;background:#e9ebef;display:grid;grid-template-columns:repeat(5,1fr);gap:8px;padding:8px">${imgs.map((u) => `<img src="${u}" style="width:100%;box-shadow:0 1px 3px rgba(0,0,0,.25)">`).join('')}</body>`);
    await tp.waitForTimeout(300);
    await tp.screenshot({ path: path.join(REP, 'pp-paketas-visi-lapai.png'), fullPage: true });
  }
  await b.close(); srv.close();

  const pass = R.filter((x) => x.pass).length;
  const r0 = R.find((x) => x.id === 'mansarda-130') || R[0];
  const md = [`# „Projektiniai pasiūlymai“ (PP) statybos leidimui – paketo patikra`, '',
    `Sugeneruota: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · \`node tests/pp-paketas.js\` · 5 šablonai, programinis WebGL (2 kadrai vizualizacijai).`, '',
    `**Rezultatas: ${pass}/${R.length} šablonų be klaidų${lksOk ? '' : ', LKS importas NEPAVYKO'}${errs.length ? `, konsolės klaidų ${errs.length}` : ', konsolės klaidų 0'}.**`, '',
    'PP paketas – atskiras PDF (meniu → „Statybos leidimo paketas (PP)“ arba „Atsisiųsti PDF“ → „Statybos leidimo paketas (PP)“). Visi lapai A3 gulsti; kiekviename – tas pats spaudas kaip brėžiniuose su stadija **PP**, laida 0, lapo žymeniu (PP-BD, PP-AR, PP-SP, PP-A) ir **tuščiu projekto vadovo langeliu** – programa už architektą nepasirašo. Tituliniame lape PV ir architekto laukai tušti, o didelis įspėjimas sako: „Tai projektinių pasiūlymų juodraštis. Jį turi peržiūrėti ir pasirašyti atestuotas projekto vadovas.“', '',
    '## Rezultatai', '',
    '| Šablonas | Reglamentas (bandymui) | Psl. | Sudėtis | TEP = N.Norms | TEP PDF tekste | Reglamento radiniai rašte | Spaudas visuose lapuose | 8 priedo sąrašas | „patikrinti“ | Laikas |', '|---|---|---|---|---|---|---|---|---|---|---|',
    ...R.map((x) => `| ${x.id} | ${x.regCfg ? Object.entries(x.regCfg).map(([k, v]) => k + ' ' + v).join(', ') : '—'} | ${x.pages} (laukta ${x.expect}) | ${x.compOk ? 'OK' : '**NE**'} | ${x.tepDiff.length ? '**' + x.tepDiff.length + ' skirt.**' : '0 skirtumų'} | ${x.tepMissing.length ? '**trūksta ' + x.tepMissing.length + '**' : 'visi ' + x.tep.length} | ${x.regN ? x.regN - x.regMissing.length + '/' + x.regN : '0 (įrašyta „pažeidimų nenustatyta“)'} | ${x.noStamp.length ? '**be spaudo: ' + x.noStamp.join(', ') + '**' : x.pages + '/' + x.pages} | ${x.annexOk ? x.annex.length + ' punktų OK' : '**NE**'} | ${x.check} | ${(x.ms / 1000).toFixed(0)} s |`), '',
    `## Lapų sudėtis (${r0.id})`, '', ...r0.kinds.map((k) => '- ' + k), '',
    `## Bendrieji statinio rodikliai (${r0.id}): PDF vs N.Norms`, '',
    '| Rodiklis | PDF | N.Norms (perskaičiuota) | Šaltinis |', '|---|---|---|---|',
    ...r0.tep.map((x) => `| ${x.label} | ${x.txt} | ${x.norms === null ? '— (PP įvertis)' : typeof x.norms === 'number' ? +x.norms.toFixed(4) : x.norms} | ${x.src} |`), '',
    'Eilutės „calc“ (išorinis tūris, požeminiai aukštai, butų skaičius) – PP modulio įverčiai, N.Norms jų neskaičiuoja; tūris pažymėtas „apytiksliai … (patikrinti)“.', '',
    '## Reglamento radiniai aiškinamajame rašte', '',
    ...R.flatMap((x) => [`**${x.id}**: ` + (x.regN ? '' : 'radinių nėra – rašte „Reglamento ir atstumų pažeidimų nenustatyta.“'), ...x.reg.map((f) => `- ${f.sev}: ${f.title} – ${f.text}${x.regMissing.includes(f) ? ' **(NĖRA PDF)**' : ''}`), '']),
    `## 8 priedo kontrolinis sąrašas (${r0.id}; toks pat lapuose PP-BD-02)`, '',
    'Būsena: **yra** – sugeneruota iš modelio; **dalinai** – sugeneruota, bet reikia architekto duomenų; **trūksta** – pridedama atskirai. Punktų redakcija – patikrinti.', '',
    '| Punktas | Sudėtis | Būsena | Lapai | Pastaba |', '|---|---|---|---|---|',
    ...r0.annex.map((a) => `| ${a.pt} | ${a.name} | ${a.st === 'yra' ? a.st : '**' + a.st + '**'} | ${a.ref.join(', ') || '—'} | ${a.why || ''} |`), '',
    '## PP spragų uždarymas: ašys, vertikalusis ir sutvarkymo planai, žemė fasaduose', '',
    '| Šablonas | Sklypas (bandymui) | Ašys planuose (x×y) | Vertikalusis planas | Vid. žemė fasaduose, cm nuo ±0,000 | Patikra |', '|---|---|---|---|---|---|',
    ...R.map((x) => `| ${x.id} | ${x.siteCfg ? Object.entries(x.siteCfg).map(([k, v]) => k + ' ' + v).join(', ') : 'lygus'} | ${x.axes} | ${x.vert} | ${x.gMean} | ${x.drawnOk ? 'OK' : '**NE** ' + JSON.stringify(x.drawn)} |`), '',
    'Ašys – išorinių ir ilgesnių nei 3 m vidaus sienų ašys (burbulai 1, 2… / A, B… abiejose pusėse, tarpašiai – grandine). Vertikaliajame plane – projektinės (juoda) ir esamos (pilka) žemės žymės, esamo reljefo horizontalės, nuolydžiai nuo pastato, atraminės sienutės, ±0,000 = absoliutinis aukštis (kai įvestas `p.site.z0`). Fasaduose – projektinis (ištisinė) ir esamas (punktyras) žemės paviršius prie fasado, vidutinė statinio zonos žemės žymė su LAS-07 altitudė.', '',
    '## 8 priedo 2.1.3 numeracija, situacijos planas, gaisrinių privažiavimas', '',
    'Aiškinamojo rašto skyriai sunumeruoti pagal STR 1.04.04:2017 8 priedo 2.1.3.1–2.1.3.14 punktus, sutikrintus su oficialiu tekstu e-seimas (aplinkos ministro 2024-07-10 įsak. Nr. D1-231 redakcija, galioja nuo 2024-11-01): 2.1.3.1 vieta, rūšis, paskirtis, kategorija; 2.1.3.2 sklypo aprašymas; 2.1.3.5 energinis aprūpinimas, vanduo, AEI; 2.1.3.6 susisiekimas; 2.1.3.7 architektūra (7.2–7.6); 2.1.3.8 gaisrinė, aplinkos, paveldo apsauga; 2.1.3.9 universalus dizainas; 2.1.3.12 visuomenės sveikata; 2.1.3.13–14 atitiktis TPD ir TPD registracija. Netaikomi vienbučiui naujam namui: 2.1.3.3, 2.1.3.4, 2.1.3.10, 2.1.3.11 – įvardyti rašte. Žymės „patikrinti“ prie numeracijos pašalintos; paliktos – kategorijos pagrindimui, 5 priedo lentelės formai, TPD duomenims ir kitiems PV duomenims.', '',
    `LKS-94 importas per sąsają (Sklypas → Ribų taškai LKS-94, 4 taškai) → p.site.lks → situacijos plano koordinatės: ${lksOk ? 'OK' : '**NE**'}.`, '',
    'Situacijos planas (8 priedo 2.2.1, M 1:1000–1:20 000) – lapas PP-SP-01, schema M 1:2000 be topografinio pagrindo: sklypo riba su taškų numeriais, projektuojamas pastatas, gatvė, gretimų sklypų ribų tęsiniai ir kaimyniniai pastatai (sąlyginai, kai įjungti), šiaurės rodyklė, mastelio liniuotė, užrašas „Be topografinio pagrindo – papildyti iš REGIA / Geoportal“, LKS-94 ribų taškų koordinatės (kai importuotos: Sklypas → Ribų taškai LKS-94 arba geodezijos DXF; saugoma `p.site.lks`). Kontrolinio sąrašo būsena – „dalinai“.', '',
    'Gaisrų gesinimo automobilių privažiavimas (8 priedo 2.2.6): atstumas nuo gatvės sklypo ribos iki pastato ir iki įėjimo (artimiausios gatvei lauko durys). Riba – Gaisrinės saugos pagrindiniai reikalavimai (PAGD 2010-12-07 įsak. Nr. 1-338) 148.2 p.: pastatams, kurių aukščiausio aukšto grindų altitudė ≤ 15 m, kelias gali būti ne toliau kaip 25 m nuo pastato; viršijus – reikia privažiavimo sklype ≥ 3,5 m pločio, ≥ 4,5 m aukščio (148.6 p.) ir aklakelio gale ≥ 12×12 m aikštelės (148.7 p.). Tekstas patikrintas 2011–2014 m. suvestinėje redakcijoje; galiojanti redakcija – TODO-patikrinti (rašte pažymėta).', '',
    '| Šablonas | Iki pastato, m | Iki įėjimo, m | Vertinimas | Situacijos planas | LKS-94 taškų |', '|---|---|---|---|---|---|',
    ...R.map((x) => `| ${x.id} | ${x.fire && x.fire.d != null ? x.fire.d.toFixed(1) : '—'} | ${x.fire && x.fire.e != null ? x.fire.e.toFixed(1) : '—'} | ${x.fire ? (x.fire.bad ? '**> 25 m – NEATITINKA**' : 'atitinka (≤ 25 m)') : '—'} | ${x.situ && x.situ.label ? 'OK (1:2000, užrašas, šiaurė, gatvė)' : '**NE**'} | ${x.situ ? x.situ.lks || '—' : '—'} |`), '',
    '## Sudėtis pagal STR 1.04.04:2017 8 priedą (patikrinti)', '',
    '- 2.1 Bendroji dalis: titulinis lapas (PP-BD-01), dokumentų sudėties žiniaraštis (PP-BD-02), bendrieji statinio rodikliai pagal 5 priedą (PP-BD-03), aiškinamasis raštas (PP-AR-xx; skyriai: bendrieji duomenys, sklypas ir reglamentas, architektūra, konstrukcijos, inžinerija, energinis naudingumas, gaisrinė sauga, prieinamumas, visuomenės sveikata, sklypo sutvarkymas, ką dar turi atlikti architektas). Punktų 2.1.3.1–14 numeracija – **patikrinti**.',
    '- 2.2 Sklypas: sklypo planas M 1:500 (didesniam – 1:1000) su ribomis ir taškų numeriais, šiaurės rodykle, atstumais nuo labiausiai išsikišusių sienų iki kiekvienos ribos, statybos linija, dangomis, želdiniais, automobilių vietomis (P), žemės paviršiaus žymėmis ir ±0,000, gatvės puse, užstatymo rodiklių lentele. Vertikalusis planas (PP-SP-02, M 1:200–1:1000) ir sklypo sutvarkymo planas (PP-SP-03, M 1:200–1:500) – atskiri lapai. Situacijos schema (M 1:1000–1:20 000) **negeneruojama** – žiniaraštyje „trūksta“.',
    '- 2.3 Architektūra: aukštų planai M 1:100 (netelpa – 1:200) su ašimis, matmenimis, pjūvių žymomis ir vektorine patalpų eksplikacija (Nr., pavadinimas, paskirtis, plotas); stogo planas; 4 spalvoti fasadai su apdailos medžiagomis ir spalvomis (spalvų pavyzdžiai, kodai), ±0,000, esamu (punktyras) ir projektiniu žemės paviršiumi bei vidutine statinio zonos žemės altitude; pjūviai; pjūvio perspektyva; 3 vizualizacijos (gatvės pusė, kiemas, iš viršaus).',
    '- Absoliutūs aukščiai LAS-07: modelis jų neturi, kol nėra įvesto ±0,000 aukščio (`p.site.z0`); tada rašoma „±0,000 = … m LAS-07“, kitaip – santykinės žymės ir „pagal topografinę nuotrauką (patikrinti)“.', '',
    '## Ką dar turi atlikti architektas (to programa nedaro)', '',
    '1. **Parašas ir atsakomybė:** peržiūrėti visus sprendinius, pataisyti, pasirašyti kaip projekto vadovas (kvalifikacinis atestatas, civilinės atsakomybės draudimas) ir įkelti į IS „Infostatyba“. Spaude ir tituliniame lape PV / architekto laukai palikti tušti.',
    '2. **Topografinė nuotrauka** (geodezininkas, LKS-94 / LAS-07): sklypo ribų koordinatės, esamas reljefas, ±0,000 absoliutinis aukštis, esami tinklai ir medžiai. Be jos sklypo plano atstumai ir žemės žymės – iš modelio, ne iš matavimų.',
    '3. **Situacijos schema** (REGIA / Geoportal) ir **sklypo dokumentai**: NTR išrašas, kadastro duomenys, detalusis planas ar PP rengimo užduotis, specialiosios žemės naudojimo sąlygos, paveldo apribojimai.',
    '4. **Reglamento patikra:** programos reglamento ribos – tai, ką įvedė naudotojas; architektas sutikrina su galiojančiu detaliuoju planu.',
    '5. **Sutikimai:** gretimo sklypo savininko (jei atstumas mažesnis už normatyvinį), bendraturčių (jei sklypas bendrosios nuosavybės).',
    '6. **Prisijungimo sąlygos:** ESO, vandens tiekėjas arba gręžinys ir vietiniai valymo įrenginiai.',
    '7. **Tyrimai ir TDP:** geologiniai tyrimai, konstrukcijų skaičiavimai, gaisrinės saugos, energinio naudingumo ir inžinerinių sistemų dalys – techninio darbo projekto etape; **ekspertizė** – kai privaloma pagal statinio kategoriją.',
    '8. **Visi punktai „patikrinti“** (STR 1.04.04:2017 8 priedo redakcija ir punktų numeracija, statinio kategorija, automobilių vietų norma, hidrantai, lietaus vanduo ir kt.) – sutikrinti pateikimo dieną.', '',
    '## Ekrano nuotraukos', '',
    '- `pp-paketas-visi-lapai.png` – visi mansarda-130 lapai; `pp-paketas-situacijos-planas.png` – situacijos planas;',
    '- `pp-paketas-titulinis.png`, `pp-paketas-rodikliai.png`, `pp-paketas-aiskinamasis.png`, `pp-paketas-sklypo-planas.png`, `pp-paketas-planas.png`, `pp-paketas-fasadas.png`, `pp-paketas-pjuvio-perspektyva.png`.', '',
    '## Šaltiniai', '',
    '- STR 1.04.04:2017 „Statinio projektavimas, projekto ekspertizė“ su 2024 m. pakeitimu (įsakymas D1-231, 2024-07-10): https://e-seimas.lrs.lt/rs/legalact/TAD/25ec49c2a58311e68987e8320e9a5185/ ir https://e-seimas.lrs.lt/rs/legalact/TAD/5ab4fb403ef311efb121d2fe3a0eff27/',
    '- 8 priedo tekstas (2.1.3.1–2.1.3.14, 2.2.1–2.2.8, 2.3.1.1–2.3.1.14, 3–4 p.) – sutikrintas su D1-231 įsakymo tekstu e-seimas (aukščiau antra nuoroda), 2026-12-14; 5 priedas – bendrųjų rodiklių lentelė (forma – patikrinti).',
    '- Gaisrinės saugos pagrindiniai reikalavimai (PAGD 2010-12-07 įsak. Nr. 1-338), 148.2, 148.6, 148.7 p. – suvestinė redakcija 2011-06-22–2014-01-31: https://e-seimas.lrs.lt/rs/actualedition/TAIS.388658/VVoPUfJcQY/ (galiojanti redakcija – TODO-patikrinti; 2020 m. pakeitimas Nr. 1-127 keitė 148.10 p.).',
    '- Statybos įstatymo 27 str. 5 d. (SLD dokumentai) – per kainų dokumentą.', '',
    errs.length ? '## Konsolės klaidos\n\n' + errs.map((e) => '- ' + e).join('\n') : ''];
  fs.writeFileSync(path.join(REP, 'pp-paketas.md'), md.join('\n') + '\n');
  console.log(`\n${pass}/${R.length}${lksOk ? '' : ' (LKS importas NEPAVYKO)'}` + (errs.length ? '\n' + errs.join('\n') : ''));
  process.exit(pass === R.length && lksOk && !errs.length ? 0 : 1);
})();
