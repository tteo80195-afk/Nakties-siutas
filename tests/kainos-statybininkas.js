/* K: statybininko versija – kiekiai ir darbai (N.Builder, Statybos skydelyje, tik p.ui.version = 'builder'): medžiagų žiniaraštis pagal etapus, darbo valandos ir brigados,
   Ganto grafikas su priklausomybėmis, pirkimų sąrašas pagal etapus ir datas, savikaina vs kaina klientui. Perjungus versiją projektas ir kaina tie patys. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : p.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); s.end(d); }); }).listen(0);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x)); } };
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Builder, null, { timeout: 60000 });
  await pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); N.App.p.ui = Object.assign({}, N.App.p.ui, { version: 'simple' }); });
  await pg.waitForTimeout(800);
  const snap = () => pg.evaluate(() => { const p = JSON.parse(JSON.stringify(N.App.p)); const ui = p.ui; delete p.ui; delete p._rev; return { json: JSON.stringify(p).length, total: Math.round(N.App.est().total), ver: ui && ui.version, sched: JSON.stringify(p.schedule) }; });
  await pg.click('#steps li[data-step="build"]'); await pg.waitForTimeout(700);
  const simple = await pg.evaluate(() => ({ pack: !!document.querySelector('#panel .bpack'), vis: [...document.querySelectorAll('#panel .bpack')].some((e) => e.offsetParent) }));
  const s1 = await snap();
  chk(!simple.vis, 'paprastoje versijoje statybininko kiekių bloko nėra (kaip buvo)', simple);
  await pg.evaluate(() => { N.App.p.ui = Object.assign({}, N.App.p.ui, { version: 'builder' }); document.body.classList.remove('v-simple'); N.App.renderPanel(); }); await pg.waitForTimeout(600);
  const s2 = await snap();
  const have = await pg.evaluate(() => [...document.querySelectorAll('#panel details[data-bp]')].map((d) => d.dataset.bp));
  chk(['mat', 'lab', 'gantt', 'buy', 'cost', 'cash', 'rates'].every((k) => have.includes(k)), 'statybininko versijoje matomos 7 skiltys (žiniaraštis, valandos, Ganto, pirkimai, savikaina, pinigų srautas, įkainiai)', have);
  chk(s1.total === s2.total && s1.json === s2.json && s1.sched === s2.sched, 'perjungus versiją projektas ir kaina tie patys', { s1, s2 });
  const out = {};
  for (const k of ['mat', 'lab', 'gantt', 'buy', 'cost', 'cash', 'rates']) {
    await pg.evaluate((k) => { const d = document.querySelector(`#panel details[data-bp="${k}"]`); d.open = true; d.dispatchEvent(new Event('toggle')); }, k); await pg.waitForTimeout(500);
    out[k] = await pg.evaluate((k) => { const b = document.querySelector(`#panel [data-bpb="${k}"]`); return { len: b.innerHTML.length, rows: b.querySelectorAll('tbody tr').length, svg: !!b.querySelector('svg'), bars: b.querySelectorAll('svg rect').length, hist: !!b.querySelector('svg polyline'), paths: b.querySelectorAll('svg path[marker-end]').length, txt: b.textContent.replace(/\s+/g, ' ').slice(0, 160) }; }, k);
  }
  chk(out.mat.rows > 30 && /m²|m³/.test(out.mat.txt + '') , 'medžiagų žiniaraštis: eilučių ' + out.mat.rows, out.mat);
  chk(out.lab.rows >= 10 && /Darbo val/.test(out.lab.txt), 'darbo valandos ir brigados: ' + out.lab.rows + ' etapų', out.lab);
  chk(out.gantt.svg && out.gantt.bars >= 10 && out.gantt.paths >= 8, 'Ganto juosta: ' + out.gantt.bars + ' stačiakampių, ' + out.gantt.paths + ' priklausomybių rodyklių', out.gantt);
  chk(out.buy.rows > 20, 'pirkimų sąrašas pagal etapus ir datas: ' + out.buy.rows + ' eilučių', out.buy);
  const cost = await pg.evaluate(() => { const b = document.querySelector('#panel [data-bpb="cost"]'); const nums = [...b.querySelectorAll('tfoot td')].map((x) => +x.textContent.replace(/[^\d]/g, '')); return { nums, mk: N.Pro.s.markup, total: Math.round(N.App.est().total) }; });
  chk(cost.nums.length >= 6 && Math.abs(cost.nums[3] - cost.total) <= 1 && cost.nums[4] > cost.nums[3] && Math.abs(cost.nums[4] - cost.nums[3] * (1 + cost.mk / 100)) <= 2, 'savikaina = sąmata, kaina klientui = savikaina × (1 + antkainis)', cost);
  const csv = await pg.evaluate(() => { const c = N.Builder.csv(N.App, 'buy'), m = N.Builder.csv(N.App, 'mat'); return { buy: c.split('\r\n').length, mat: m.split('\r\n').length, head: c.slice(1, 40), btn: document.querySelectorAll('#panel [data-bpcsv]').length }; });
  chk(csv.buy > 20 && csv.mat > 30 && csv.btn === 2, 'CSV: pirkimų ' + csv.buy + ' ir žiniaraščio ' + csv.mat + ' eilučių, 2 mygtukai', csv);
  chk(out.gantt.svg && out.gantt.hist !== false, 'Ganto juosta turi brigadų lygiagretumo grafiką ir žiemos foną', out.gantt);
  chk(out.cash.rows >= 8 && out.cash.len > 3000, 'pinigų srautas pagal mėnesius: ' + out.cash.rows + ' mėn.', out.cash);
  const rt = await pg.evaluate(async () => { const tb = () => +document.querySelector('[data-bpb="rates"] tfoot td:last-child b').textContent.replace(/\D/g, ''); const inp = document.querySelector('[data-bpb="rates"] input[data-bprate]'); const before = tb(); inp.value = '60'; inp.dispatchEvent(new Event('change', { bubbles: true })); await new Promise((r) => setTimeout(r, 400)); const after = tb(); const est = Math.round(N.App.est().total); delete N.Pro.s.rates; return { n: document.querySelectorAll('[data-bpb="rates"] input[data-bprate]').length, before, after, est }; });
  chk(rt.n >= 6 && rt.after > rt.before, 'darbo įkainių lentelė: ' + rt.n + ' specialybių, pakeitus €/val. darbo savikaina keičiasi (' + rt.before + ' → ' + rt.after + ')', rt);
  const pdf = await Promise.all([pg.waitForEvent('download', { timeout: 20000 }).catch(() => null), pg.evaluate(() => N.Builder.offerPdf(N.App).then((r) => r))]);
  chk(pdf[0] && /pasiulymas/.test(pdf[0].suggestedFilename()) && pdf[1].rows >= 8, 'pasiūlymo PDF su etapais sugeneruotas (' + (pdf[1] && pdf[1].rows) + ' etapų)', pdf[1]);
  const tf = await pg.evaluate(() => { const b = document.querySelector('[data-bpb="rates"]'); const txt = b.textContent.replace(/\s+/g, ' '); const m = /Valandos: sąmata ([\d  ]+) val\. = grafikas ([\d  ]+) val\./.exec(txt); return { cells: [...b.querySelectorAll('tbody tr')].filter((r) => /\d+–\d+ [✓↑↓]/.test(r.cells[3].textContent)).length, rows: b.querySelectorAll('tbody tr').length, hE: m && +m[1].replace(/\D/g, ''), hG: m && +m[2].replace(/\D/g, ''), tariffs: Object.keys(N.Builder.tariff).length }; });
  chk(tf.cells >= 8 && tf.cells === tf.rows && tf.hE > 0 && Math.abs(tf.hE - tf.hG) <= Math.max(2, tf.hE * 0.03), 'darbo įkainių lentelė: rinkos tarifų intervalai (LT) prie kiekvienos specialybės ir valandos sąmatoje = grafike (' + tf.hE + ' ≈ ' + tf.hG + ')', tf);
  const s3 = await snap();
  chk(s3.total === s1.total, 'atidarius skiltis kaina nepasikeitė', { s1, s3 });
  chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(bad ? `STATYBININKAS: KLAIDA ${bad}` : `STATYBININKAS: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
})();
