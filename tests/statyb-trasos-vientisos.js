// Vandens, nuotekų ir ortakių trasos vientisos: kiekvienas prietaisas ir difuzorius nubraižytu vamzdžiu pasiekiamas nuo stovo, kolektoriaus ar įrenginio.
//  node tests/statyb-trasos-vientisos.js [id1,id2]   – numatyta: baziniai ir kas 4-as papildomas šablonas (~1 min.); PILNAI=1 – visi 323 (~3 min.)
// Tarpas tarp dviejų trasų – ne didesnis kaip 1 cm.
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = process.env.APP_ROOT || path.join(__dirname, '../app'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const inPage = (id) => {
  N.App.newFromTemplate(id); const p = N.App.p, d = N.Eng.view(p), P = d.plumb || [], V = d.vent || [], out = { n: 0, bad: [] };
  const sg = (a, b, x, y) => { const vx = b[0] - a[0], vy = b[1] - a[1], L = vx * vx + vy * vy || 1e-9, k = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / L)); return Math.hypot(a[0] + vx * k - x, a[1] + vy * k - y); };
  const pd = (l, x, y) => Math.min(...l.pts.slice(1).map((b, i) => sg(l.pts[i], b, x, y))), T3 = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const cr = (l, m) => l.pts.slice(1).some((b, i) => m.pts.slice(1).some((e, j) => { const a = l.pts[i], c = m.pts[j]; return T3(a, b, c) * T3(a, b, e) < 0 && T3(c, e, a) * T3(c, e, b) < 0; }));
  const touch = (l, m) => cr(l, m) || Math.min(...l.pts.map((v) => pd(m, v[0], v[1])), ...m.pts.map((v) => pd(l, v[0], v[1]))) <= 1;
  const net = (nm, li, L, src, T) => {
    const on = L.map((l) => src.some((s) => pd(l, s.x, s.y) <= 1)), Q = on.flatMap((v, i) => (v ? [i] : []));
    while (Q.length) { const k = Q.pop(); L.forEach((l, j) => { if (!on[j] && touch(L[k], l)) { on[j] = true; Q.push(j); } }); }
    T.forEach((q) => { out.n++; if (!src.some((s) => Math.hypot(s.x - q.x, s.y - q.y) <= 1) && !L.some((l, i) => on[i] && pd(l, q.x, q.y) <= 1)) out.bad.push(`${nm} ${li} a. ${q.ft || q.t}`); });
  };
  [...new Set(p.rooms.filter((r) => !N.isOutdoor(r)).map((r) => r.level))].forEach((li) => {
    const ln = (A, k) => A.filter((q) => q.level === li && q.k === 'ln' && q.t === k), pt = (A, k) => A.filter((q) => q.level === li && q.k !== 'ln' && k.includes(q.t)), fxA = pt(P, ['fix']), fx = fxA.filter((f) => f.ft !== 'tap');
    // įrenginio (kolektoriaus) aukšte šaltinis – jis pats, o šachta ir stovas čia irgi turi būti prijungti – per juos maitinami kiti aukštai
    const un = pt(V, ['unit']), wm = pt(P, ['wman']), sh = pt(V, ['vshaft']), ri = pt(P, ['riser']).filter((q) => !q.main);
    if (((d.sum || {}).vent || {}).recup) ['sup', 'ext'].forEach((k) => net(k === 'sup' ? 'tiekimas' : 'šalinimas', li, ln(V, k), un.length ? un : sh, pt(V, [k]).concat(un.length && sh.length === 1 && V.some((q) => q.t === k && q.k !== 'ln' && q.level !== li) ? sh : [])));
    net('šaltas vanduo', li, ln(P, 'cold'), wm.length ? wm : pt(P, ['riser']), fxA.concat(wm.length ? ri : [])); net('karštas vanduo', li, ln(P, 'hot'), wm.length ? wm.concat(pt(P, ['dhw'])) : pt(P, ['riser']), fx.filter((f) => f.hot)); net('nuotekos', li, ln(P, 'sewer'), pt(P, ['stack']), fx);
  });
  return out;
};
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f.endsWith(path.sep) ? f + 'index.html' : f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch(), errs = [];
  const open = async () => { const pg = await b.newPage({ viewport: { width: 600, height: 400 } }); pg.on('pageerror', (e) => errs.push(e.message)); await pg.goto(`http://localhost:${srv.address().port}/index.html`); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Eng && N.TplPlus); return pg; };
  const A = await open(), all = await A.evaluate(() => ({ b: N.TEMPLATES.map((x) => x.id), p: N.TplPlus.all().map((x) => x.id) }));
  const base = new Set(all.b), plus = all.p.filter((x) => !base.has(x)), ids = process.argv[2] ? process.argv[2].split(',') : all.b.concat(process.env.PILNAI ? plus : plus.filter((x, i) => i % 4 === 0));
  const pages = [A]; for (let i = 1; i < Math.min(4, ids.length); i++) pages.push(await open());
  const queue = ids.slice(); let n = 0, bad = 0, homes = 0;
  await Promise.all(pages.map(async (pg) => { while (queue.length) { const id = queue.shift(), r = await pg.evaluate(inPage, id); n += r.n; bad += r.bad.length; if (r.bad.length && homes++ < 25) console.log(`BLOGAI: ${id}: neprijungta – ${r.bad.slice(0, 6).join('; ')}${r.bad.length > 6 ? ' …' : ''}`); } }));
  await b.close(); srv.close(); if (errs.length) console.log('JS klaidos: ' + errs.slice(0, 3).join(' | '));
  const f = bad || errs.length || !n; console.log(`${f ? 'KLAIDA' : 'OK'}: statyb-trasos-vientisos – neprijungta ${bad} iš ${n} (${ids.length} šablonai, ${homes} su klaidomis)`); process.exit(f ? 1 : 0);
})();
