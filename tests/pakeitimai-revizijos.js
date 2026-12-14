/* GRK-10 + GRK-02: pakeitimų žurnalas, brėžinių revizijos ir pakeitimo įtaka sąmatai.
   1) GRK-02 savybių testas: A→B→A grąžina Δ = 0 (8 skirtingi pakeitimai), Δ(A→B) = −Δ(B→A); langas +300 mm – Δ lentelė
      per < 300 ms rodo lango, sąramų, palangių, fasado apdailos eilutes ir šilumos nuostolių pokytį.
   2) GRK-10 per sąsają (meniu „Pakeitimų žurnalas ir revizijos“): Pakeitimas Nr. 1 pasiūlyta → (langas platesnis) → patvirtinta
      (elementų ID iš skirtumo, Δ €) → įtraukta (Rev A); kiekviename lape – revizijų lentelė, pakeistas langas pažymėtas debesėliu
      plane ir fasade; DXF – sluoksnis REVIZIJOS; „Prieš / po“ dialogas; PDF „Pakeitimų nurodymas“ (pdftotext: Δ kiekiai ir €).
      Pakeitimas Nr. 2 (patalpos tipas + naujas daiktas) → Rev B: debesėliai tik Rev B elementams, lentelėje Rev A ir B.
   Paleidimas: node tests/pakeitimai-revizijos.js · Ataskaita: docs/reports/pakeitimai-revizijos.md (+ PNG). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', 'app');
const REP = path.join(__dirname, '..', 'docs', 'reports');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'grk10-'));
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.html': 'text/html', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1500, height: 950 }, deviceScaleFactor: 1, acceptDownloads: true });
  const pg = await ctx.newPage();
  const errs = [];
  let live = true;
  pg.on('pageerror', (e) => { if (live) errs.push(e.message); });
  pg.on('console', (m) => { if (live && m.type() === 'error') errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => localStorage.clear());
  await pg.reload(); await pg.waitForTimeout(2000);
  await pg.evaluate(() => { const tp = N.TEMPLATES.find((x) => x.id === 'seimos-100'); N.App.setProject(N.normalize(tp.build()), true); N.App.showStart(false); });
  await pg.waitForTimeout(800);
  const C = {};

  /* ---------- 1. GRK-02 ---------- */
  const g2 = await pg.evaluate(() => {
    const A = N.normalize(JSON.parse(JSON.stringify(N.App.p)));
    const muts = [
      ['langas +300 mm', (q) => { const o = q.openings.find((x) => x.kind === 'window'); o.w += 30; }],
      ['durų tipas', (q) => { const o = q.openings.find((x) => x.kind === 'door'); o.type = 'int-oak'; }],
      ['stogo nuolydis', (q) => { q.roof.pitch = (q.roof.pitch || 30) + 5; }],
      ['fasadas (klinkeris)', (q) => { q.exterior.facade = 'fac-brick-red'; }],
      ['patalpos tipas', (q) => { const r = q.rooms.find((x) => x.type === 'bedroom' || x.type === 'kids'); if (r) r.type = 'office'; }],
      ['daiktas pašalintas', (q) => { q.items.splice(0, 1); }],
      ['šiltinimas', (q) => { q.exterior.insWall = 30; }],
      ['šildymas', (q) => { q.utilities = Object.assign({}, q.utilities, { heat: 'INZ-01' }); }],
    ];
    const res = [];
    muts.forEach(([name, f]) => {
      const B = N.normalize(JSON.parse(JSON.stringify(A))); f(B); B._rev++;
      const back = N.normalize(JSON.parse(JSON.stringify(B))); // A→B→A: atstatoma iš A kopijos per JSON (kaip „Atšaukti“)
      const A2 = N.normalize(JSON.parse(JSON.stringify(A)));
      const ab = N.estimateDiff(A, B), ba = N.estimateDiff(back, A2), aba = N.estimateDiff(A, A2);
      res.push({ name, rows: ab.rows.length, dt: Math.round(ab.dt), anti: Math.abs(ab.dt + ba.dt) < 0.01 && ab.rows.length === ba.rows.length, zero: aba.rows.length === 0 && Math.abs(aba.dt) < 1e-6 });
    });
    // langas 1200 → 1500 (plotis), kaip priėmimo kriterijuje
    const B = N.normalize(JSON.parse(JSON.stringify(A)));
    const o = B.openings.find((x) => x.kind === 'window' && x.sill > 0); const w0 = o.w; o.w = 120; const A1 = N.normalize(JSON.parse(JSON.stringify(B))); o.w = 150; B._rev += 5;
    const D = N.estimateDiff(A1, B);
    const ids = D.rows.map((r) => r.id);
    return { props: res, win: { w0, ms: Math.round(D.ms), rows: D.rows.map((r) => ({ id: r.id, name: r.name, dq: Math.round(r.dq * 100) / 100, unit: r.unit, dt: Math.round(r.dt) })), dt: Math.round(D.dt), dH: D.energy ? Math.round(D.energy.dH * 100) / 100 : null,
      has: { window: ids.some((x) => /^LAN-(0[1-5]|1[0-3])$/.test(x)), mont: ids.includes('LAN-06'), lintel: ids.includes('SIE-07'), sill: ids.includes('LAN-07') && ids.includes('LAN-08'), facade: D.rows.some((r) => r.stage === 'facade' && /^FAS-/.test(r.id)), heat: !!D.energy && Math.abs(D.energy.dH) > 0.01 } } };
  });
  C.g2props = g2.props.every((x) => x.zero && x.anti) && g2.props.filter((x) => x.rows > 0).length >= 7;
  C.g2win = Object.values(g2.win.has).every(Boolean) && g2.win.ms < 300;

  /* ---------- 2. GRK-10 per sąsają ---------- */
  const openLog = async () => { await pg.evaluate(() => document.querySelector('#menu [data-m="changes"]').click()); await pg.waitForSelector('#ch-title', { timeout: 5000 }); };
  const clickVal = async (v) => { await pg.click(`#dlgf button[value="${v}"]`); await pg.waitForTimeout(300); };
  await openLog();
  await pg.fill('#ch-title', 'Svetainės langas platesnis');
  await pg.fill('#ch-note', 'Užsakovo prašymas objekte');
  await clickVal('new');
  const st1 = await pg.evaluate(() => { const c = N.Changes.list(N.App.p)[0]; return { n: c.n, state: c.state, ver: c.ver.base, hasBefore: !!c.before }; });
  // modelio pakeitimas: langas +300 mm
  const winId = await pg.evaluate(() => { const o = N.App.p.openings.find((x) => x.kind === 'window' && x.level === 0 && x.w >= 120); o.w += 30; N.App.commit(); return o.id; });
  await pg.waitForSelector('#ch-title', { timeout: 5000 }).catch(() => {});
  if (!(await pg.$('#dlg[open] #ch-title'))) await openLog();
  await clickVal('a:1');
  const st2 = await pg.evaluate((wid) => { const c = N.Changes.list(N.App.p)[0]; return { state: c.state, ids: c.ids.map((e) => e.kind + ':' + e.id), hasWin: c.ids.some((e) => e.id === wid && e.op === 'mod'), delta: c.delta }; }, winId);
  // „Prieš / po“
  if (!(await pg.$('#dlg[open] #ch-title'))) await openLog();
  await clickVal('v:1');
  await pg.waitForTimeout(400);
  const view = await pg.evaluate(() => ({ svgs: document.querySelectorAll('#dlgf .ch-pair img').length, rects: [...document.querySelectorAll('#dlgf .ch-pair img[data-hl]')].reduce((s, x) => s + +x.dataset.hl, 0), rows: document.querySelectorAll('#dlgf table.cmp tbody tr').length, txt: document.getElementById('dlgf').textContent }));
  await (await pg.$('#dlg')).screenshot({ path: path.join(REP, 'pakeitimai-pries-po.png') });
  await clickVal('back');
  await clickVal('inc');
  const st3 = await pg.evaluate(() => { const p = N.App.p, c = N.Changes.list(p)[0]; return { state: c.state, rev: c.rev, revs: N.Changes.revisions(p).map((r) => r.rev + ':' + r.changes.join(',')) }; });
  // lapai: revizijų lentelė visuose, debesėliai – plane ir fasade, kur yra langas
  const sheets = await pg.evaluate((wid) => {
    const p = N.App.p, D = N.Drawings;
    const o = p.openings.find((x) => x.id === wid);
    const L = D.sheetList(p).filter((s) => !(D.kinds[s.kind] && s.kind === 'det'));
    const res = L.map((s) => { const r = D.sheetSVG(p, s.kind, s.arg); return { kind: s.kind, arg: typeof s.arg === 'object' ? s.arg.name : s.arg, rev: r.rev, table: r.svg.includes('rev-table') && r.svg.includes('>A<'), clouds: (r.info && r.info.clouds) || 0 }; });
    const plan = res.find((x) => x.kind === 'plan' && x.arg === o.level);
    const elevC = res.filter((x) => x.kind === 'elev' && x.clouds > 0).map((x) => x.arg);
    const otherPlans = res.filter((x) => x.kind === 'plan' && x.arg !== o.level && x.clouds > 0).length;
    const dxf = N.DXF.fromProject(p);
    const txt = typeof dxf === 'string' ? dxf : dxf.text || '';
    return { n: res.length, allTable: res.every((x) => x.table), planClouds: plan ? plan.clouds : 0, elevC, otherPlans, dxfRev: (txt.match(/\nREVIZIJOS\r?\n/g) || []).length, svg: D.sheetSVG(p, 'plan', o.level).svg };
  }, winId);
  fs.writeFileSync(path.join(TMP, 'planas.svg'), sheets.svg);
  // PDF „Pakeitimų nurodymas“ (Rev A)
  if (!(await pg.$('#dlg[open] #ch-title'))) await openLog();
  const dlP = pg.waitForEvent('download', { timeout: 60000 });
  await clickVal('pdfrev');
  const dl = await dlP;
  const pdfF = path.join(TMP, 'nurodymas.pdf'); await dl.saveAs(pdfF);
  let pdfTxt = '', pdfPages = 0;
  try { pdfTxt = execFileSync('pdftotext', ['-layout', pdfF, '-'], { encoding: 'utf8' }); pdfPages = +execFileSync('pdfinfo', [pdfF], { encoding: 'utf8' }).match(/Pages:\s+(\d+)/)[1]; } catch (e) { pdfTxt = ''; }
  const lastPdf = await pg.evaluate(() => N.Changes.lastPdf);
  try { execFileSync('pdftoppm', ['-png', '-r', '70', '-f', '1', '-l', '1', pdfF, path.join(REP, 'pakeitimu-nurodymas')]); const f1 = fs.readdirSync(REP).find((f) => /^pakeitimu-nurodymas-0*1\.png$/.test(f)); if (f1) fs.renameSync(path.join(REP, f1), path.join(REP, 'pakeitimu-nurodymas.png')); } catch (e) { /* be pdftoppm */ }
  await pg.keyboard.press('Escape').catch(() => {});
  // Pakeitimas Nr. 2 → Rev B (tiesiogiai per API)
  const rB = await pg.evaluate((wid) => {
    const p = N.App.p, CH = N.Changes;
    CH.propose(p, { title: 'Kabinetas vietoj vaikų kambario, spinta' });
    const r = p.rooms.find((x) => x.type === 'kids' || x.type === 'bedroom'); r.type = 'office';
    const it = JSON.parse(JSON.stringify(p.items.find((x) => x.level === r.level) || p.items[0])); it.id = N.uid('i'); it.x += 20; p.items.push(it);
    N.App.commit();
    const c = CH.approve(p, 2), rev = CH.include(p);
    N.App.commit();
    const sh = N.Drawings.sheetSVG(p, 'plan', r.level);
    return { rev: rev && rev.rev, ids: c.ids.map((e) => e.kind + ':' + e.op), clouds: sh.info.clouds, tableAB: sh.svg.includes('>A<') && sh.svg.includes('>B<'), winCloud: (() => { const o = p.openings.find((x) => x.id === wid); return N.Drawings.sheetSVG(p, 'plan', o.level).info.clouds; })(), delta: c.delta };
  }, winId);
  // ekrano nuotrauka: plano lapas su Rev A
  live = false;
  await pg.setContent(`<html><body style="margin:0;background:#fff"><img id="i" style="width:1500px" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(sheets.svg)}"></body></html>`);
  await pg.waitForTimeout(400);
  await (await pg.$('#i')).screenshot({ path: path.join(REP, 'revizija-debeseliai.png') });
  await b.close(); srv.close();

  C.propose = st1.state === 'pasiūlyta' && st1.hasBefore && st1.n === 1;
  C.approve = st2.state === 'patvirtinta' && st2.hasWin && st2.delta && st2.delta.t > 0;
  C.view = view.svgs === 2 && view.rects >= 2 && view.rows >= 3;
  C.include = st3.state === 'įtraukta' && st3.rev === 'A' && st3.revs[0] === 'A:1';
  C.sheets = sheets.allTable && sheets.planClouds >= 1 && sheets.elevC.length >= 1 && sheets.otherPlans === 0;
  C.dxf = sheets.dxfRev >= 2;
  C.pdf = /PAKEITIM/.test(pdfTxt) && /Pakeitimas Nr\. 1/.test(pdfTxt) && /Kainos pokytis/.test(pdfTxt) && /Projektuotojas/.test(pdfTxt) && pdfPages >= 1 && lastPdf && lastPdf.rows > 0;
  C.revB = rB.rev === 'B' && rB.tableAB && rB.clouds >= 1 && rB.ids.includes('rooms:mod') && rB.ids.includes('items:add');
  const pass = Object.values(C).every(Boolean) && !errs.length;
  console.log('GRK-02 savybės:', g2.props.map((x) => `${x.name} ${x.rows} eil. Δ ${x.dt} € ${x.zero && x.anti ? '✓' : '✗'}`).join('; '));
  console.log(`GRK-02 langas 1200→1500: ${g2.win.rows.length} eil., Δ ${g2.win.dt} €, ΔH ${g2.win.dH} W/K, ${g2.win.ms} ms ${JSON.stringify(g2.win.has)}`);
  console.log(`GRK-10: Nr.1 ${st1.state} → ${st2.state} (${st2.ids.length} el., Δ ${st2.delta && st2.delta.t} €) → ${st3.state} Rev ${st3.rev}; lapų ${sheets.n}, su lentele ${sheets.allTable}, debesėliai plane ${sheets.planClouds}, fasaduose ${sheets.elevC.join(',')}; DXF REVIZIJOS ${sheets.dxfRev}; PDF ${pdfPages} psl. ${lastPdf && lastPdf.rows} eil.; Rev B ${rB.rev} debesėliai ${rB.clouds}, Rev A lango debesėlis po B: ${rB.winCloud}`);
  console.log(JSON.stringify(C));
  if (errs.length) console.log('KLAIDOS:', errs.slice(0, 5).join(' | '));
  const md = ['# Pakeitimų žurnalas, revizijos ir Δ sąmata – GRK-10, GRK-02', '', `Sugeneruota: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · \`node tests/pakeitimai-revizijos.js\` (šablonas seimos-100).`, '',
    `**Rezultatas: ${pass ? 'OK' : 'KLAIDA'} – ${Object.values(C).filter(Boolean).length}/${Object.keys(C).length} patikrų, konsolės klaidų ${errs.length}.**`, '',
    'Kodas: `app/js/changes.js` (žurnalas, revizijos, debesėliai, PDF, `N.estimateDiff`), kabliukai `drawings.js` (build → debesėliai, sheetSVG → revizijų lentelė virš spaudo), `dxf.js` (sluoksnis REVIZIJOS, revizijos po kiekvienu brėžiniu). Meniu → „Pakeitimų žurnalas ir revizijos“.', '',
    '## GRK-02: pakeitimo įtaka (Δ kiekiai ir Δ €)', '',
    'Savybių testas A→B→A (kiekvienam pakeitimui: Δ(A→A) = 0 eilučių ir 0 €; Δ(A→B) = −Δ(B→A)):', '',
    '| Pakeitimas | Δ eilučių | Δ € | A→B→A = 0 |', '|---|---|---|---|', ...g2.props.map((x) => `| ${x.name} | ${x.rows} | ${x.dt} | ${x.zero && x.anti ? '✓' : '✗'} |`), '',
    `Langas 1200 → 1500 mm: ${g2.win.rows.length} eilutės per ${g2.win.ms} ms (< 300 ms), Δ ${g2.win.dt} €, šilumos nuostolių ΔH ${g2.win.dH} W/K.`, '',
    '| Eilutė | Δ kiekis | Δ € |', '|---|---|---|', ...g2.win.rows.map((r) => `| ${r.id} ${r.name} | ${r.dq} ${r.unit || ''} | ${r.dt} |`), '',
    '## GRK-10: pakeitimas Nr. 1 per sąsają', '',
    `- pasiūlyta: įrašyta būsena „prieš“, versija ${st1.ver};`,
    `- modelyje langas +300 mm → patvirtinta: elementai ${st2.ids.join(', ')}; Δ ${st2.delta && st2.delta.t} €, ${st2.delta && st2.delta.h} darbo val.;`,
    `- „Prieš / po“: ${view.svgs} planai, pažymėta ${view.rects} vietos, Δ lentelėje ${view.rows} eilutės;`,
    `- įtraukta → Rev ${st3.rev}; ${sheets.n} lapai – visuose revizijų lentelė virš spaudo; debesėlis plane: ${sheets.planClouds}, fasaduose: ${sheets.elevC.join(', ')}; kituose aukštuose debesėlių nėra; DXF REVIZIJOS objektų: ${sheets.dxfRev};`,
    `- PDF „Pakeitimų nurodymas“: ${pdfPages} psl., ${lastPdf && lastPdf.rows} Δ eilučių, vietos parašams (užsakovas, rangovas, projektuotojas);`,
    `- pakeitimas Nr. 2 (patalpos tipas + naujas daiktas) → Rev ${rB.rev}: elementai ${rB.ids.join(', ')}; debesėlių plane ${rB.clouds}; lentelėje Rev A ir B: ${rB.tableAB ? 'taip' : 'ne'}.`, '',
    'Patikros: ' + Object.entries(C).map(([k, v]) => `${k} ${v ? '✓' : '✗'}`).join(', '), '',
    'Neįgyvendinta: žymėjimas telefone / 3D ir sinchronizacija neprisijungus (programa – tik kompiuteriui; žurnalas saugomas projekte ir sinchronizuojamas kartu su juo, pakeitimai turi unikalų uid).', '',
    '![Plano lapas: revizijų lentelė ir debesėlis](revizija-debeseliai.png)', '', '![Prieš / po](pakeitimai-pries-po.png)', '', '![Pakeitimų nurodymas, 1 psl.](pakeitimu-nurodymas.png)', '',
    errs.length ? '## Konsolės klaidos\n\n' + errs.map((e) => '- ' + e).join('\n') : ''];
  fs.writeFileSync(path.join(REP, 'pakeitimai-revizijos.md'), md.join('\n') + '\n');
  console.log(`PAKEITIMAI IR REVIZIJOS: ${pass ? 'OK' : 'KLAIDA'}`);
  process.exit(pass ? 0 : 1);
})();
