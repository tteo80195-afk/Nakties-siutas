// GRK-12 užsakymai tiekėjams iš kiekių (agentas F): sugrupuota pagal tiekėjo / prekių grupę, suma = sąmatos medžiagų eilutės (0 €),
// apvalinimas iki pakuočių – atskirai, pristatymas = etapo pradžia − 3 d. d. (keičiama), CSV ir PDF, būsena matoma „Statybos“ grafike.
// Naudojimas: node tests/uzsakymai.js   (serveris listen(0); pdftotext – PDF tekstui)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), APP = path.join(ROOT, 'app');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let p = path.join(APP, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); });
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };

(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`, { timeout: 90000 });
  await pg.waitForSelector('[data-tpl]', { state: 'attached', timeout: 90000 });
  await pg.evaluate(() => { try { localStorage.clear(); } catch (e) {} });

  console.log('1. Sumos: 3 šablonai');
  const sums = [];
  for (const tpl of ['seimos-100', 'kubas-160', 'mansarda-130']) {
    await pg.evaluate((t) => { N.App.showStart(true); document.querySelector(`[data-tpl="${t}"]`).click(); }, tpl);
    await pg.waitForFunction((t) => N.App.p && document.getElementById('start').hidden && N.App.p.name, tpl, { timeout: 60000 });
    await pg.waitForTimeout(300);
    sums.push(await pg.evaluate((tpl) => {
      const O = N.Orders.orders(N.App), e = N.App.est();
      const lines = O.list.reduce((a, o) => a + o.lines.length, 0), mlines = e.lines.filter((l) => l.m > 0.005).length;
      const sum = O.list.reduce((a, o) => a + o.sum, 0), rnd = O.list.reduce((a, o) => a + o.rounding, 0);
      const groups = [...new Set(O.list.map((o) => o.group))];
      return { tpl, orders: O.list.length, groups: groups.length, lines, mlines, sum, mat: O.materials, est: e.lines.reduce((a, l) => a + (l.m > 0.005 ? l.m : 0), 0), rnd, kita: O.list.filter((o) => o.group === 'kita').reduce((a, o) => a + o.sum, 0) };
    }, tpl));
  }
  sums.forEach((x) => console.log(`    ${x.tpl}: ${x.orders} užsakymai, ${x.groups} grupės, ${x.lines} eil.; suma ${x.sum.toFixed(2)} € = sąmatos medžiagos ${x.est.toFixed(2)} €; apvalinimas +${x.rnd.toFixed(2)} €; „kitos“ ${x.kita.toFixed(0)} €`));
  chk(sums.every((x) => Math.abs(x.sum - x.est) < 0.01 && x.lines === x.mlines), 'užsakymų suma = sąmatos medžiagų eilučių suma (skirtumas 0,00 €), visos eilutės užsakymuose');
  chk(sums.every((x) => x.rnd > 0), 'apvalinimas iki pakuočių rodomas atskirai (> 0 €, į sumą neįtrauktas)');

  console.log('2. Pristatymo data');
  const dd = await pg.evaluate(() => {
    const A = N.App, S = N.Schedule, M = A.simModel(A.simStartDate()), byKey = {}; M.plan.stages.forEach((s) => { byKey[s.key] = s; });
    const chkLead = (lead) => N.Orders.orders(A).list.filter((o) => o.stage).every((o) => o.delivery === S.wdDate(M.plan.startDate, Math.max(0, Math.round(byKey[o.stage].start - lead))).getTime());
    const o0 = N.Orders.orders(A).list.find((o) => o.group === 'grindys' && o.stage);
    const a = chkLead(3);
    A.p.orders = A.p.orders || { status: {} }; A.p.orders.lead = 5;
    const b = chkLead(5);
    const o1 = N.Orders.orders(A).list.find((o) => o.id === o0.id);
    A.p.orders.lead = null;
    return { a, b, d3: new Date(o0.delivery).toISOString().slice(0, 10), d5: new Date(o1.delivery).toISOString().slice(0, 10), start: new Date(o0.stageStart).toISOString().slice(0, 10), stage: o0.stage };
  });
  chk(dd.a && dd.b && dd.d5 < dd.d3, `pristatymas = etapo pradžia − 3 d. d. (grindys, ${dd.stage}: pradžia ${dd.start}, pristatyti ${dd.d3}); pakeitus į 5 d. d. – ${dd.d5}`);

  console.log('3. CSV ir PDF');
  const ex = await pg.evaluate(async () => {
    const A = N.App; A.p.client = { name: 'Petras Petraitis', address: 'Vilnius, Pavyzdžio g. 1' };
    const csv = N.Orders.csv(A), O = N.Orders.orders(A);
    const bl = await N.Orders.pdf(A), buf = new Uint8Array(await bl.arrayBuffer());
    let s = ''; for (let i = 0; i < buf.length; i += 65536) s += String.fromCharCode.apply(null, buf.subarray(i, i + 65536));
    return { csvLines: csv.split('\n').length, csvHead: csv.split('\n')[4], lines: O.list.reduce((a, o) => a + o.lines.length, 0), orders: O.list.length, b64: btoa(s), pages: (s.match(/\/Type \/Page[^s]/g) || []).length };
  });
  const f = path.join(os.tmpdir(), 'uzsakymai.pdf');
  fs.writeFileSync(f, Buffer.from(ex.b64, 'base64'));
  let txt = '';
  try { txt = execSync(`pdftotext -layout "${f}" -`).toString(); execSync(`pdftoppm -png -r 50 -f 1 -l 1 "${f}" "${path.join(ROOT, 'docs/reports/uzsakymas-tiekejui')}"`); } catch (e) { txt = ''; }
  chk(/Kodas;Pavadinimas;Kiekis/.test(ex.csvHead) && ex.csvLines >= ex.lines + 7, `CSV: ${ex.csvLines} eilutės (${ex.lines} prekių), stulpeliai: ${ex.csvHead.split(';').slice(0, 6).join(', ')}…`);
  chk(ex.pages >= ex.orders && /Užsakymas tiekėjui/.test(txt) && /Statytojas: Petras Petraitis/.test(txt) && /Pristatyti iki/.test(txt) && /Apvalinimas iki pakuočių/.test(txt) && /nesiunčia/.test(txt), `PDF: ${ex.pages} psl. (${ex.orders} užsakymai), statytojo rekvizitai, pristatymo data, apvalinimas, „programa nesiunčia“`);

  console.log('4. Būsena „Statybos“ grafike');
  await pg.click('#steps li[data-step="cost"]'); await pg.waitForTimeout(800);
  await pg.click('#pb [data-grk="ord"]'); await pg.waitForSelector('#dlgf [data-grkst]');
  const ids = await pg.evaluate(() => [...document.querySelectorAll('#dlgf [data-grkst]')].slice(0, 2).map((x) => x.dataset.grkst));
  await pg.selectOption(`#dlgf [data-grkst="${ids[0]}"]`, 'uzsakyta');
  await pg.selectOption(`#dlgf [data-grkst="${ids[1]}"]`, 'pristatyta');
  await pg.waitForTimeout(300);
  const st = await pg.evaluate((ids) => ids.map((id) => N.App.p.orders.status[id] && N.App.p.orders.status[id].st), ids);
  await pg.click('#dlgf [value="no"]');
  await pg.click('#steps li[data-step="build"]'); await pg.waitForTimeout(900);
  const g = await pg.evaluate(() => ({ u: document.querySelectorAll('#pb svg.gantt .gord-uzsakyta').length, p: document.querySelectorAll('#pb svg.gantt .gord-pristatyta').length, l: document.querySelectorAll('#pb svg.gantt .gord-laukia').length, legend: (document.querySelector('#pb .ordlg') || {}).textContent || '' }));
  await pg.screenshot({ path: path.join(ROOT, 'docs/reports/uzsakymai-grafikas.png') });
  chk(st[0] === 'uzsakyta' && st[1] === 'pristatyta' && g.u >= 1 && g.p >= 1 && g.l >= 1 && /užsakyta: 1/.test(g.legend) && /pristatyta: 1/.test(g.legend), `grafike: ◆ užsakyta ${g.u}, pristatyta ${g.p}, laukia ${g.l}; „${g.legend.slice(0, 70)}…“`);
  chk(!errs.length, 'konsolėje klaidų nėra ' + errs.slice(0, 3).join(' | '));
  fs.writeFileSync(path.join(ROOT, 'docs/reports/uzsakymai.json'), JSON.stringify({ sums, dd, g }, null, 1));
  await b.close(); srv.close();
  console.log(`UŽSAKYMAI: ${ok}/${ok + bad} patikrų OK${bad ? ' – YRA KLAIDŲ' : ''}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(2); });
