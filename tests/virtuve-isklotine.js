/* Virtuvės išklotinės (drawings.js wallElev / drawFront) su virtuvės planuotojo moduliais (kitchen.js km-…):
   1) viršutinės spintelės ir gartraukiai turi atskirą matmenų liniją virš lubų (apatinėje – tik grindų moduliai);
   2) moduliai piešiami fasadais: durys / stalčiai / prietaisai (orkaitė tamsi, indaplovė ir šaldytuvas pažymėti), ne tušti stačiakampiai.
   Paleidimas: node tests/virtuve-isklotine.js (laisvas prievadas). Ekrano nuotrauka – docs/reports/virtuve-isklotine.png. */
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
  const CASES = [['seimos-100', 'L'], ['seimos-100', 'line'], ['su-garazu-120', 'line']];
  const R = [];
  let shot = null;
  for (const [tpl, shape] of CASES) {
    const r = await pg.evaluate(({ tpl, shape }) => {
      const tp = N.TEMPLATES.find((x) => x.id === tpl); N.App.setProject(N.normalize(tp.build()), true); N.App.showStart(false);
      const p = N.App.p, G = N.G, room = p.rooms.find((q) => N.Kitchen.eligible(p, q));
      if (!room) return { skip: 'nėra virtuvės' };
      p.items = p.items.filter((it) => !(N.ITEMS[it.cat] && /^kitchen/.test(N.ITEMS[it.cat].model || '') && G.inPoly([it.x, it.y], room.pts)));
      N.Kitchen.generate(p, room, { auto: true, shape }); p._rev = (p._rev || 0) + 1;
      const km = p.items.filter((it) => it.kg === room.id && N.ITEMS[it.cat]);
      if (!km.length) return { skip: 'planuotojas nesudėjo modulių' };
            const prims = N.Drawings.primsFor(p, 'int', room.id, 50).a;
      const txt = prims.filter((e) => e.t !== 'pl').map((e) => e.s);
      // matmenų tekstai virš lubų (y > Hroom + slab) – viršutinių spintelių linija; jų turi būti tiek, kiek viršutinių intervalų
      const ups = km.filter((it) => ['upper', 'hood'].includes(N.ITEMS[it.cat].km));
      const info = N.Drawings.contentSVG(p, 'int', room.id, { S: 50 }).info || {};
      const topDims = (info.upDims || []).reduce((a, b) => a + b, 0); // intervalų viršutinėse linijose
      const dark = prims.filter((e) => e.t === 'pl' && e.f === '#2f3236').length; // orkaitė / mikrobangė
      const sheet = N.Drawings.sheetSVG(p, 'int', room.id, {});
      return { mods: km.map((it) => it.cat).join(' '), ups: ups.length, topDims, dish: txt.includes('indaplovė'), fridge: txt.includes('šaldytuvas'), dark, hasDish: km.some((it) => N.ITEMS[it.cat].km === 'dish'), hasFridge: km.some((it) => N.ITEMS[it.cat].sub === 'fridge'), hasOven: km.some((it) => N.ITEMS[it.cat].sub === 'oven'), svg: sheet.svg };
    }, { tpl, shape });
    if (r.skip) { R.push({ tpl, shape, skip: r.skip }); console.log(`--   ${tpl}/${shape}: ${r.skip}`); continue; }
    const ok = (!r.ups || r.topDims >= 2) && (!r.hasDish || r.dish) && (!r.hasFridge || r.fridge) && (!r.hasOven || r.dark >= 1);
    R.push(Object.assign({ tpl, shape, ok }, r, { svg: undefined }));
    if (!shot) shot = r.svg;
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${tpl}/${shape}: viršutinių ${r.ups}, jų matmenų virš lubų ${r.topDims}, indaplovė ${r.hasDish ? r.dish : '—'}, šaldytuvas ${r.hasFridge ? r.fridge : '—'}, prietaisų fasadų ${r.dark}`);
  }
  if (shot) {
    const p2 = await b.newPage({ viewport: { width: 1680, height: 1188 } });
    await p2.setContent(`<body style="margin:0">${shot.replace('width="420mm" height="297mm"', 'width="1680" height="1188"')}</body>`);
    await p2.screenshot({ path: path.join(REP, 'virtuve-isklotine.png') });
  }
  await b.close(); srv.close();
  const run = R.filter((x) => !x.skip), pass = run.filter((x) => x.ok).length;
  const fine = run.length > 0 && pass === run.length && !errs.length;
  if (errs.length) console.log('KLAIDOS:', errs.slice(0, 5).join(' | '));
  console.log(`VIRTUVĖS IŠKLOTINĖ: ${fine ? 'OK' : 'KLAIDA'} ${pass}/${run.length}`);
  process.exit(fine ? 0 : 1);
})();
