/* STATYB e1230: normos pagal datą – tas pats namas su 2026-12 ir 2027-02 data. Tikrinama: kuri redakcija taikoma (tekstas lange, ataskaitoje, CSV),
   ribos ir šaltiniai abiem redakcijoms, senosios normos nauja redakcija nerodo kaip privalomų, plotai ir kaina nesikeičia; data įvedama lange. listen(0). */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.APP_ROOT || path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, x) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' }[path.extname(p)] || 'application/octet-stream' }); s.end(x); }); });
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) ok++; else { bad++; console.log('  ✗ ' + m + (x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 500))); } };
srv.listen(0, async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1440, height: 900 } }), errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.norms && N.UIStart && N.Norms, null, { timeout: 60000 });
  const run = (id, date) => pg.evaluate(([id, date]) => {
    N.App.newFromTemplate(id); const p = JSON.parse(JSON.stringify(N.App.p)); delete p.statyb; if (date) p.statyb = { normDate: date }; p._rev = 1;
    const C = N.Norms, cl = C.checklist(p), tr = C.check(p).trace || [], by = (c) => cl.find((r) => r.codes.includes(c)), r = C.siteReg(p), A = C.areas(p);
    return { ed: C.edition ? C.edition(p) : null, refs: Object.fromEntries(['height', 'attic', 'area', 'width', 'light', 'sun', 'stairw', 'cover', 'boundary', 'winguard', 'doorw', 'lux', 'reg-green'].map((c) => [c, by(c).ref])),
      light: tr.filter((t) => t.code === 'light').map((t) => [t.who, t.calc, t.lim, t.ok]), stair: tr.filter((t) => t.code === 'stairw').map((t) => t.lim), aux: tr.filter((t) => t.code === 'height').map((t) => t.lim), area: tr.filter((t) => t.code === 'area').map((t) => t.lim),
      cover: r.lim.cover, plot: r.plot, sev: C.check(p).filter((f) => ['light', 'steep'].includes(f.code)).map((f) => [f.severity, f.code, f.text]), bend: A.bend, est: N.estimate(p, { extras: false }).total, html: C.reportHTML(p), csv: C.reportCSV(p), allRef: cl.map((x) => x.ref) };
  }, [id, date]);
  for (const id of ['kompaktiskas-110', 'seimos-100']) {
    const o = await run(id, '2026-12-15'), n = await run(id, '2027-02-15'), z = await run(id, null), e1 = await run(id, '2026-12-31'), e2 = await run(id, '2027-01-01'), sp = await run(id, '2027-99-99');
    if (!o.ed) { chk(false, id + ': programa redakcijos pagal datą neturi'); continue; }
    chk(o.ed.id === 'old' && n.ed.id === 'new' && z.ed.id === 'new' && e1.ed.id === 'old' && e2.ed.id === 'new' && sp.ed.id === 'new' && !sp.ed.date, `${id}: riba 2026-12-31 | 2027-01-01, be datos ir su bloga data – nauja`, [o.ed.id, n.ed.id, z.ed.id, e1.ed.id, e2.ed.id]);
    chk(/STR 2\.02\.09:2005/.test(o.ed.text) && /2026-12-15/.test(o.ed.text) && /STR 2\.02\.12:2026/.test(n.ed.text) && /nenurodyta/.test(z.ed.text), `${id}: tekstas, kuri redakcija taikoma`);
    [o, n].forEach((x) => chk(x.html.includes(x.ed.text) && x.csv.includes(x.ed.text), `${id} ${x.ed.id}: redakcija ataskaitoje ir CSV`));
    const room = (x) => x.light.filter((t) => !/^Virtuvė$/.test(t[0])), kit = (x) => x.light.filter((t) => /^Virtuvė$/.test(t[0]));
    chk(room(o).length && room(o).every((t) => /1:6|1:10/.test(t[2]) && !/rekomend/.test(t[2])) && kit(o).every((t) => /1:8|1:10/.test(t[2])), `${id} 2026-12: kambariai 1:6, virtuvė 1:8 – norma`, o.light);
    chk(n.light.length === o.light.length && n.light.every((t) => /1:(8|10), rekomendacija/.test(t[2])), `${id} 2027-02: langų santykis – tik rekomendacija`, n.light);
    chk(o.light.concat(n.light).every((t) => { const v = +/= ([\d,]+)(?: \(1:|$)/.exec(t[1])[1].replace(',', '.'), k = +/≥ ([\d,]+)/.exec(t[2])[1].replace(',', '.'); return Math.abs(v - k) < 0.0006 || (v >= k) === t[3]; }), `${id}: šviesos rezultatas = santykis ≥ riba`);
    chk(!n.sev.some((f) => f[0] === 'klaida' && /grindų ploto/.test(f[2])), `${id} 2027-02: santykis nėra klaida`, n.sev);
    const cov = (m, old) => { const t = old ? [40, 35, 30, 25, 20, 15] : [45, 40, 35, 30, 25, 20]; const i = [400, 600, 900, 1500, 2500].findIndex((q) => m <= q); return t[i < 0 ? 5 : i]; };
    chk(o.cover.v === cov(o.plot, true) && n.cover.v === cov(n.plot, false) && o.cover.v === n.cover.v - 5, `${id}: tankis ${o.plot} m² – ${o.cover.v} % ir ${n.cover.v} %`);
    chk(o.area.every((t) => /rekomendacija/.test(t)) && n.area.some((t) => !/rekomendacija/.test(t)), `${id}: kambarių plotai – norma tik nuo 2027`, [o.area, n.area]);
    chk(o.aux.filter((t) => /2,5 m/.test(t)).length > n.aux.filter((t) => /2,5 m/.test(t)).length && !/2,1 m/.test(n.aux.join()) && n.aux.some((t) => /2,2 m/.test(t)), `${id}: pagalbinių patalpų aukštis – vonia ir koridorius 2,5 m tik iki 2026`, [o.aux, n.aux]);
    if (id === 'kompaktiskas-110') chk(o.stair.some((t) => t === '≤ 20 cm') && n.stair.some((t) => /≤ 20 cm \(rekomendacija\)/.test(t)) && n.stair.some((t) => /25 cm \(rekomendacija\)/.test(t)), `${id}: laiptų pakopa – norma iki 2026, rekomendacija nuo 2027`, [o.stair, n.stair]);
    Object.keys(o.refs).forEach((c) => { chk(/STR 2\.02\.(09:2005|01:2004)|D1-694/.test(o.refs[c]) && /^(Detalusis planas[^;]*; (kai nenustatyta – )?)?STR 2\.02\.0/.test(o.refs[c]), `${id} ${c}: 2026-12 šaltinis – senoji redakcija`, o.refs[c]); if (c !== 'lux') chk(/STR 2\.02\.12:2026/.test(n.refs[c]), `${id} ${c}: 2027-02 šaltinis – nauja redakcija`, n.refs[c]); });
    chk(o.allRef.every((r) => !/^STR 2\.02\.12/.test(r) || /tikslinama/.test(r)), `${id}: kur senosios redakcijos punkto nėra – „tikslinama“`, o.allRef.filter((r) => /^STR 2\.02\.12/.test(r)));
    chk(o.bend === n.bend && o.est === n.est && o.est === z.est, `${id}: plotai ir kaina nuo normų datos nepriklauso`, [o.est, n.est, z.est]);
  }
  // langas: data įvedama, tekstas ir ribos pasikeičia, išvaloma, atšaukiama
  await pg.evaluate(() => { N.UIStart.setVersion('builder', true); N.App.newFromTemplate('kompaktiskas-110'); N.Statyb.open(N.App, 'norms'); }); await pg.waitForTimeout(400);
  const st = () => pg.evaluate(() => { const e = document.querySelector('#dlg [data-edition]'); return e && { id: e.dataset.edition, t: e.innerText, d: (N.App.p.statyb || {}).normDate || null, light: [...document.querySelectorAll('#dlg [data-ref]')].map((x) => x.textContent).find((x) => /1:6/.test(x)) }; });
  const s0 = await st(); chk(s0 && s0.id === 'new' && /nenurodyta/.test(s0.t), 'langas: be datos – nauja redakcija ir parašyta kodėl', s0);
  if (s0) {
    await pg.fill('#dlg input[data-sx="normDate"]', '2026-12-10'); await pg.dispatchEvent('#dlg input[data-sx="normDate"]', 'change'); await pg.waitForTimeout(500);
    const s1 = await st(); chk(s1.id === 'old' && s1.d === '2026-12-10' && /iki 2026-12-31/.test(s1.t) && /^STR 2\.02\.09/.test(s1.light), 'langas: 2026-12-10 – senoji redakcija', s1);
    await pg.click('#dlg [data-sx="normDateX"]'); await pg.waitForTimeout(500); const s2 = await st(); chk(s2.id === 'new' && s2.d === null, 'langas: data išvalyta – vėl nauja', s2);
    const u = await pg.evaluate(() => { N.App.undo(); return (N.App.p.statyb || {}).normDate || null; }); chk(u === '2026-12-10', 'Atšaukti grąžina datą', u);
  }
  chk(!errs.length, 'konsolės klaidos', errs.slice(0, 3));
  console.log(`STATYB NORMOS 2027: ${bad ? 'KLAIDA' : 'OK'} ${ok}/${ok + bad}`); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
});
