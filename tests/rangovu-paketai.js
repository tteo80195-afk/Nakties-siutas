/* GRK-03: paketai rangovams pagal darbų rūšį. Meniu „Paketai rangovams pagal darbų rūšį“ → „Elektra“ atsisiunčia ZIP
   (PDF + CSV); testas jį išpakuoja (Python zipfile), PDF tikrina pdfinfo/pdftotext: yra elektros planai, taškų žiniaraštis,
   skydo grupės ir kabelių kiekiai, NĖRA stogo plano ir stogo mazgų; CSV – tik elektros (ELE-) eilutės.
   Kitos 6 rūšys – per N.Trades.build: kiekviena turi savo lapus (pamatai – pamatų planas ir mazgas M-1, stogas – stogo planas
   ir stogo mazgai, langai – žiniaraštis, apdaila – išklotinės, santechnika – inžinerijos planai) ir neturi svetimų;
   CSV suma = sąmatos eilučių tos rūšies suma. 2 šablonai. Paleidimas: node tests/rangovu-paketai.js
   Ataskaita: docs/reports/rangovu-paketai.md (+ PNG). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', 'app');
const REP = path.join(__dirname, '..', 'docs', 'reports');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'grk03-'));
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.html': 'text/html', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const PY = String.raw`
import sys, zipfile, json
z = zipfile.ZipFile(sys.argv[1])
out = {'bad': z.testzip(), 'files': []}
for i in z.infolist():
    d = z.read(i.filename)
    fn = sys.argv[2] + '/' + str(len(out['files'])) + ('.pdf' if i.filename.endswith('.pdf') else '.csv')
    open(fn, 'wb').write(d)
    out['files'].append({'name': i.filename, 'size': i.file_size, 'path': fn})
print(json.dumps(out))
`;
// ko neturi būti kiekvienos rūšies lapuose (lapų tipai)
const FORBID = { found: ['roof', 'eng', 'det:eave', 'det:roofceil', 'wsched', 'int'], shell: ['eng', 'wsched', 'int', 'det:roofceil'], roof: ['found', 'plan', 'eng', 'wsched', 'int', 'det:found', 'det:window', 'det:door'], openings: ['found', 'roof', 'eng', 'int', 'det:eave', 'det:roofceil', 'det:found'], elec: ['roof', 'found', 'elev', 'sect', 'det:eave', 'det:roofceil', 'det:found', 'wsched'], plumb: ['roof', 'found', 'det:eave', 'det:roofceil', 'wsched'], finish: ['roof', 'found', 'eng', 'det:eave', 'det:roofceil', 'wsched'] };
const NEED = { found: ['found', 'det:found'], shell: ['plan', 'sect'], roof: ['roof', 'det:eave'], openings: ['wsched', 'det:window', 'elev'], elec: ['eng'], plumb: ['eng'], finish: ['int', 'plan'] };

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
  const R = [];
  for (const tpl of ['seimos-100', 'dviaukstis-180']) {
    await pg.evaluate((t) => { const tp = N.TEMPLATES.find((x) => x.id === t); N.App.setProject(N.normalize(tp.build()), true); N.App.showStart(false); }, tpl);
    await pg.waitForTimeout(800);
    // elektra – per meniu ir dialogą
    const t0 = Date.now();
    const dlP = pg.waitForEvent('download', { timeout: 180000 });
    await pg.evaluate(() => document.querySelector('#menu [data-m="trades"]').click());
    await pg.waitForSelector('#dlgf button[value="elec"]', { timeout: 5000 });
    if (tpl === 'seimos-100') await (await pg.$('#dlg')).screenshot({ path: path.join(REP, 'rangovu-paketai-dialogas.png') });
    await pg.click('#dlgf button[value="elec"]');
    const dl = await dlP;
    const zf = path.join(TMP, tpl + '-elec.zip'); await dl.saveAs(zf);
    const xd = path.join(TMP, tpl); fs.mkdirSync(xd, { recursive: true });
    const z = JSON.parse(execFileSync('python3', ['-I', '-c', PY, zf, xd], { encoding: 'utf8' }));
    const pdf = z.files.find((f) => f.name.endsWith('.pdf')), csvF = z.files.find((f) => f.name.endsWith('.csv'));
    const txt = pdf ? execFileSync('pdftotext', ['-layout', pdf.path, '-'], { encoding: 'utf8', maxBuffer: 64 << 20 }) : '';
    const pages = pdf ? +execFileSync('pdfinfo', [pdf.path], { encoding: 'utf8' }).match(/Pages:\s+(\d+)/)[1] : 0;
    const csv = csvF ? fs.readFileSync(csvF.path, 'utf8') : '';
    const elInfo = await pg.evaluate(() => {
      const I = N.Trades.last, e = N.estimate(N.App.p), st = {}; e.lines.forEach((l) => (st[l.id] = l.stage));
      return { sheets: I.sheets, tables: I.tables, ids: I.lines, roofIds: I.lines.filter((id) => st[id] === 'roof').length, total: Math.round(I.total), estEle: Math.round(e.lines.filter((l) => /^ELE-/.test(l.id)).reduce((s, l) => s + l.t, 0)) };
    });
    if (tpl === 'seimos-100' && pdf) { try { const engPg = elInfo.sheets.findIndex((s) => s.kind === 'eng') + 2; execFileSync('pdftoppm', ['-png', '-r', '40', '-f', String(engPg), '-l', String(engPg), pdf.path, path.join(REP, 'rangovu-paketas-elektra')]); const f1 = fs.readdirSync(REP).find((f) => /^rangovu-paketas-elektra-\d+\.png$/.test(f)); if (f1) fs.renameSync(path.join(REP, f1), path.join(REP, 'rangovu-paketas-elektra.png')); } catch (e) { /* be pdftoppm */ } }
    const el = {
      zip: z.bad === null && z.files.length === 2,
      pdf: pages === elInfo.sheets.length + 1 && pages >= 4,
      plans: /Elektros planas/.test(txt) && elInfo.sheets.filter((s) => s.kind === 'eng').length >= 1,
      points: /Elektros tašk/.test(txt) && elInfo.tables.some((x) => /taškų/.test(x.title) && x.rows > 5),
      groups: /Skydo grup/.test(txt) && elInfo.tables.some((x) => /Skydo/.test(x.title) && x.rows > 3),
      cables: /Kabeli/.test(txt) && /3x2,5|3x1,5/.test(txt),
      noRoof: !/Stogo planas|Siena.stogas|Stogas.lubos/.test(txt) && elInfo.roofIds === 0 && !elInfo.sheets.some((s) => /^(roof|det)/.test(s.kind)),
      csv: /ELE-/.test(csv) && elInfo.ids.every((id) => /^ELE-/.test(id)) && /Elektros taškų žiniaraštis/.test(csv) && /Kabelių kiekiai/.test(csv),
      sum: Math.abs(elInfo.total - elInfo.estEle) <= 1,
    };
    const ms = Date.now() - t0;
    // kitos rūšys
    const other = await pg.evaluate(async ([FORBID, NEED]) => {
      const res = {};
      const e = N.estimate(N.App.p);
      const covered = new Set();
      for (const tr of N.Trades.LIST) {
        const t1 = performance.now();
        const r = await N.Trades.build(N.App, tr.id, { pxPerMm: 1.6 });
        const kinds = r.info.sheets.map((s) => s.kind);
        const lines = e.lines.filter(tr.filter || ((l) => tr.stages.includes(l.stage)));
        lines.forEach((l) => covered.add(l));
        res[tr.id] = { pages: r.info.pages, kinds: [...new Set(kinds)], forbidden: kinds.filter((k) => FORBID[tr.id].some((f) => k === f || k.startsWith(f + ':') && f.includes(':') === false || k === f)), missing: NEED[tr.id].filter((n) => !kinds.some((k) => k === n)), lines: r.info.lines.length, total: Math.round(r.info.total), estSum: Math.round(lines.reduce((s, l) => s + l.t, 0)), csvRows: r.info.csv.split('\r\n').length, ms: Math.round(performance.now() - t1) };
      }
      const all = e.lines.reduce((s, l) => s + l.t, 0), cov = [...covered].reduce((s, l) => s + l.t, 0);
      const rest = {}; e.lines.filter((l) => !covered.has(l)).forEach((l) => (rest[l.stage] = (rest[l.stage] || 0) + Math.round(l.t)));
      return { res, cover: Math.round((cov / all) * 1000) / 10, rest };
    }, [FORBID, NEED]);
    const oth = Object.entries(other.res).every(([, x]) => !x.forbidden.length && !x.missing.length && Math.abs(x.total - x.estSum) <= 1 && x.pages >= 2);
    const ok = Object.values(el).every(Boolean) && oth;
    R.push({ tpl, ok, el, pages, ms, other, elInfo: { sheets: elInfo.sheets.length, tables: elInfo.tables, total: elInfo.total } });
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${tpl}: elektra ${pages} psl. (${elInfo.tables.map((x) => x.title.split(' ')[0] + ' ' + x.rows).join(', ')}), ${elInfo.total} € = sąmata ${elInfo.estEle} €, ${(ms / 1000).toFixed(1)} s; ` + Object.entries(other.res).map(([k, x]) => `${k} ${x.pages} psl. ${x.lines} eil.${x.forbidden.length ? ' DRAUDŽ.' + x.forbidden : ''}${x.missing.length ? ' TRŪKSTA ' + x.missing : ''}`).join('; ') + `; aprėptis ${other.cover} %` + (ok ? '' : ' ' + JSON.stringify(el)));
  }
  live = false;
  await b.close(); srv.close();
  const pass = R.filter((x) => x.ok).length, fine = pass === R.length && !errs.length;
  const NAMES = { found: 'Pamatų darbai', shell: 'Mūras ir karkasas', roof: 'Stogas', openings: 'Langai ir durys', elec: 'Elektra', plumb: 'Santechnika ir šildymas', finish: 'Apdaila' };
  const md = ['# Paketai rangovams pagal darbų rūšį – GRK-03', '', `Sugeneruota: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · \`node tests/rangovu-paketai.js\`.`, '',
    `**Rezultatas: ${pass}/${R.length} šablonai, konsolės klaidų ${errs.length}.**`, '',
    'Meniu → „Paketai rangovams pagal darbų rūšį“ → viena rūšis = vienas ZIP: PDF (A3: viršelis su sudėtimi, kiekių santrauka, pastabomis ir prielaidomis; tik susiję brėžinių lapai ir mazgai; inžinerijos planai; lentelės; kiekiai iš sąmatos) + CSV (kiekiai, rūšies lentelės, pastabos). Kodas – `app/js/trades.js`. Kiekiai – tos pačios `N.estimate` eilutės, filtruotos pagal rūšį (paketo suma = sąmatos tos rūšies suma).', '',
    'Elektros paketas tikrinamas per sąsają (atsisiuntimas → Python zipfile → pdfinfo / pdftotext): elektros planai kiekvienam aukštui, taškų žiniaraštis, skydo grupės (relės, automatiniai jungikliai, fazės), kabelių kiekiai pagal skerspjūvį; stogo plano, stogo mazgų ir stogo sąmatos eilučių nėra; CSV – tik ELE- eilutės.', '',
    ...R.flatMap((x) => [`## ${x.tpl}`, '', `Elektra: ${x.pages} psl., lentelės: ${x.elInfo.tables.map((q) => q.title + ' (' + q.rows + ' eil.)').join(', ')}; suma ${x.elInfo.total} €; patikros: ${Object.entries(x.el).map(([k, v]) => k + ' ' + (v ? '✓' : '✗')).join(', ')}.`, '',
      '| Rūšis | PDF psl. | Lapų tipai | Sąmatos eil. | Suma € (= sąmata) | Draudžiamų lapų | Trūksta | Laikas |', '|---|---|---|---|---|---|---|---|',
      ...Object.entries(x.other.res).map(([k, q]) => `| ${NAMES[k]} | ${q.pages} | ${q.kinds.join(', ')} | ${q.lines} | ${q.total} (${q.estSum}) | ${q.forbidden.length} | ${q.missing.join(', ') || '–'} | ${q.ms} ms |`), '',
      `Sąmatos aprėptis paketais: ${x.other.cover} % (likusios eilutės pagal etapą, €: ${Object.entries(x.other.rest).map(([k, v]) => k + ' ' + v).join(', ') || '–'}).`, '']),
    '![Paketų dialogas](rangovu-paketai-dialogas.png)', '', '![Elektros paketas – elektros planas](rangovu-paketas-elektra.png)', '',
    'Neįtraukta į paketus: baldai ir įranga, aplinka (sklypo darbai), paruošiamųjų darbų dalis, kuri nėra pamatų etapas – jie neturi atskiro rangovo paketo.', '',
    errs.length ? '## Konsolės klaidos\n\n' + errs.map((e) => '- ' + e).join('\n') : ''];
  fs.writeFileSync(path.join(REP, 'rangovu-paketai.md'), md.join('\n') + '\n');
  if (errs.length) console.log('KLAIDOS:', errs.slice(0, 5).join(' | '));
  console.log(`RANGOVŲ PAKETAI: ${fine ? 'OK' : 'KLAIDA'} ${pass}/${R.length}`);
  process.exit(fine ? 0 : 1);
})();
