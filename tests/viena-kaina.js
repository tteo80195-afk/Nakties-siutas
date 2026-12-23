/* ARCHITEKTURA-v2 E1 – viena daikto kaina (agentas S2).
   Kiekvienam katalogo daiktui su kaina × kiekvienam dydžiui × su stalviršiu ir be (kai daiktas jį turi):
   katalogo kortelė (N.catalogQuote) = N.Core.itemQuote = Σ sąmatos eilučių su to daikto b.el (±0,01 €);
   virtuvės planuotojo moduliams – ir virtuvės eilutė (N.Kitchen.summary). Taip pat: grep -c "N.itemMult =" = 1,
   N.unitPrice = N.Core.PriceBook.unit, PriceBook.get šaltiniai (PRICES / SHEET / KAT), core/*.js kraunami prieš model.js.
   Elektros taškai (ELE-02/03/04) sąmatoje sumuojami bendroje eilutėje – tikrinama tik kortelė = itemQuote. Lauko daiktams core/site.js
   prideda atskirus aplinkos darbus (mulčias, sodinimo duobė, kabelis su tranšėja) – jie į kortelės kainą neįeina ir lyginami be jų.
   Paleidimas: node tests/viena-kaina.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const out = [];
const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : typeof info === 'string' ? info : JSON.stringify(info) });
(async () => {
  // statinės patikros
  const js = path.join(root, 'js');
  const defs = fs.readdirSync(js).filter((f) => f.endsWith('.js')).reduce((a, f) => a + (fs.readFileSync(path.join(js, f), 'utf8').match(/N\.itemMult =/g) || []).length, 0);
  chk(defs === 1 && /N\.itemMult =/.test(fs.readFileSync(path.join(js, 'catalog-plus.js'), 'utf8')), 'N.itemMult apibrėžtas vieną kartą (catalog-plus.js), kiti moduliai – N.itemMultRules', defs);
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), at = (s) => html.indexOf('js/' + s + '"');
  chk(['core/format.js', 'core/pricebook.js', 'core/takeoff-items.js'].every((s) => at(s) > 0 && at(s) < at('model.js')), 'core/format.js, pricebook.js, takeoff-items.js kraunami prieš model.js');

  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1000);
  await pg.waitForFunction(() => window.N && N.App && N.Core && N.Core.itemQuote && N.catalogQuote && N.Kitchen, null, { timeout: 30000 });
  const r = await pg.evaluate(() => {
    const C = N.Core, PB = C.PriceBook;
    // kainynas
    const codes = Object.keys(N.PRICES);
    const from = {}; codes.forEach((k) => { const g = PB.get(k); from[g.from] = (from[g.from] || 0) + 1; });
    const unitOk = codes.every((k) => { const a = PB.unit(k, 1.3), u = N.unitPrice(k, 1.3), pr = N.PRICES[k]; return a.t === u.t && Math.abs(a.t - (pr.m + pr.d) * 1.3 * (pr.src === 'own' ? 1 : PB.market.price)) < 1e-9; }); // 2026-12-20: rinka +10 %
    const getOk = codes.every((k) => { const g = PB.get(k), pr = N.PRICES[k]; return Math.abs(g.m - (pr.m || 0) * (pr.src === 'own' ? 1 : PB.market.price)) < 1e-9 && Math.abs(g.d - (pr.d || 0) * (pr.src === 'own' ? 1 : PB.market.price)) < 1e-9 && g.src === (pr.src || 'est') && (/^KAT-/.test(k) ? g.from === 'KAT' || g.from === 'OWN' : true); });
    // daiktai
    const p = N.normalize(N.TEMPLATES.find((t) => t.id === 'seimos-100').build());
    p.utilities = Object.assign({}, p.utilities, { recup: false, heat: 'INZ-04x' }); // kad rekuperatorius / šilumos siurblys nebūtų „jau inžinerijoje“
    const room = p.rooms.find((x) => !N.isOutdoor(x) && x.pts.length >= 3);
    const cx = room.pts.reduce((a, q) => a + q[0], 0) / room.pts.length, cy = room.pts.reduce((a, q) => a + q[1], 0) / room.pts.length;
    const top = (N.matsOf('worktop') || [])[0];
    const ELE = { 'ELE-02': 1, 'ELE-03': 1, 'ELE-04': 1 };
    const res = { n: 0, kitchen: 0, ele: 0, bad: [], maxD: 0 };
    const items0 = p.items.slice();
    Object.keys(N.ITEMS).forEach((cat) => {
      const c = N.ITEMS[cat];
      if (!c.price || c.stairs) return;
      if (cat === 'recup' || cat === 'heatpump-in') return; // 2026-12-21: sistemos dalis – kaina tik inžinerijos eilutėse (estimate.js), kortelė rodo prietaiso kainą
      const sizes = c.sizes && c.sizes.length ? c.sizes : [null];
      const tops = c.worktop && top ? [null, top.id] : [null];
      sizes.forEach((s) => tops.forEach((tp) => {
        const opt = Object.assign({}, s ? { size: s.k, w: s.w, d: s.d } : {}, s && s.h ? { h: s.h } : {}, tp ? { top: tp } : {});
        const it = Object.assign({ id: 'vk-it', cat, level: room.level, x: cx, y: cy, rot: 0 }, opt, c.km ? { kg: 'vk-kg' } : {}, c.km === 'top' && top ? { tmat: top.id, len: (c.w || 100) * 1.2 } : {});
        const card = N.catalogQuote(cat, Object.assign({}, opt, c.km === 'top' && top ? { tmat: top.id, len: it.len } : {}));
        const quote = C.itemQuote(p, it);
        p.items = items0.concat([it]);
        let est = null;
        if (!ELE[c.price]) {
          const e = N.estimate(p);
          // daikto kainos eilutės (jo kodai); aplinkos darbai prie lauko daiktų (mulčias, kabelis su tranšėja – core/site.js) – atskiri darbai
          const codes = new Set(C.itemLines(p, it).map((l) => l.id));
          const mine = e.lines.filter((l) => l.b && (l.b.el || []).some((x) => x.k === 'item' && x.id === 'vk-it'));
          est = mine.filter((l) => codes.has(l.id)).reduce((a, l) => a + l.t, 0);
          if (mine.some((l) => !codes.has(l.id) && l.t > 0)) res.siteExtra = (res.siteExtra || 0) + 1;
        } else res.ele++;
        let kit = null;
        if (c.km) { const row = N.Kitchen.summary(p, { id: 'vk-kg' }).rows.find((x) => x.it.id === 'vk-it'); kit = row ? row.v : 0; res.kitchen++; }
        const vals = [card, quote].concat(est == null ? [] : [est]).concat(kit == null ? [] : [kit]);
        const d = Math.max(...vals) - Math.min(...vals);
        res.maxD = Math.max(res.maxD, d);
        res.n++;
        if (!(d <= 0.01) || !(quote > 0)) res.bad.push({ cat, size: s && s.k, top: tp, card: +card.toFixed(2), quote: +quote.toFixed(2), est: est == null ? null : +est.toFixed(2), kit: kit == null ? null : +kit.toFixed(2) });
      }));
    });
    p.items = items0;
    return { from, unitOk, getOk, codes: codes.length, res };
  });
  chk(r.unitOk && r.getOk && r.from.PRICES > 0 && r.from.SHEET > 0 && r.from.KAT > 0, `N.Core.PriceBook: ${r.codes} kodų (PRICES ${r.from.PRICES}, SHEET ${r.from.SHEET}, KAT ${r.from.KAT}); N.unitPrice = PriceBook.unit`, r.from);
  const R = r.res;
  chk(R.n > 300 && !R.bad.length, `kortelė = itemQuote = Σ sąmatos eilučių${R.kitchen ? ' = virtuvės eilutė' : ''}: ${R.n} derinių (daiktas × dydis × stalviršis), virtuvės modulių ${R.kitchen}, elektros taškų ${R.ele}, lauko daiktų su atskirais aplinkos darbais ${R.siteExtra || 0}; didžiausias skirtumas ${R.maxD.toFixed(4)} €`, R.bad.slice(0, 5));
  chk(!errs.length, 'be konsolės klaidų', errs.slice(0, 3).join(' | '));
  out.forEach((c) => console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.info ? ' – ' + c.info : '')));
  const ok = out.every((c) => c.ok);
  console.log(ok ? `VIENA KAINA (E1): OK ${out.length}/${out.length}` : `VIENA KAINA (E1): KLAIDA ${out.filter((c) => !c.ok).length}/${out.length}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
