/* TIKSLUMAS: TK-264 – baseino tipas (cfg.type) turi įtakos sąmatai (core/site.js).
   Kainų lapo „Aplinka“ BAS-01 – kompozitinis baseinas 15 000 + 5 000 = 20 000 €; betoninio kodo lape nėra, todėl betoninis =
   BAS-01 × 1,25 (senoji programos logika: kompozitinis = 0,8 × betoninio; prielaida – tikslinama).
   Rankiniai atsakymai (projektas tests/golden/projects/sklypas.json, baseinas 8 × 4 m):
     cfg.type = 'concrete'  → „Baseinas (betoninis)“, 1 kompl. × 20 000 × 1,25 = 25 000 €;
     cfg.type = 'composite' → „Baseinas (kompozitinis)“, 20 000 €;
     cfg.type nenurodytas   → numatytasis tipas (DEF.pool.type = 'concrete') → 25 000 €;
     vonia / kraštas / įranga – kiekiai nepakitę (68 m², 24 m, 1 kompl.), kaina įskaičiuota (0 €).
   Paleidimas: node tests/tikslumas-baseinas.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
const json = JSON.parse(fs.readFileSync(path.join(__dirname, 'golden', 'projects', 'sklypas.json'), 'utf8'));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage();
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES, null, { timeout: 60000 });
  const res = await pg.evaluate((json) => ['concrete', 'composite', null].map((type) => {
    const j = JSON.parse(JSON.stringify(json));
    const pool = j.site.objects.find((o) => o.kind === 'pool');
    if (type) pool.cfg.type = type; else delete pool.cfg.type;
    const E = N.estimate(N.normalize(j));
    const L = E.lines.filter((l) => /^(BAS|APL-BAS)-/.test(l.id));
    const bas = L.find((l) => l.id === 'BAS-01') || {};
    return { type, name: bas.name, t: bas.t, shell: (L.find((l) => l.id === 'APL-BAS-01') || {}).qty, edge: (L.find((l) => l.id === 'APL-BAS-02') || {}).qty, inc: L.filter((l) => l.id !== 'BAS-01').reduce((s, l) => s + l.t, 0) };
  }), json);
  await b.close(); srv.close();
  const out = [];
  const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: JSON.stringify(info) });
  const [c, k, d] = res;
  // 2026-12-20: kainos = lapo kaina × rinka +10 % (PriceBook.market)
  chk(Math.abs(c.t - 25000 * 1.1) < 0.01 && /betonin/.test(c.name), 'betoninis: 25 000 €, pavadinime „betoninis“', c);
  chk(Math.abs(k.t - 20000 * 1.1) < 0.01 && /kompozit/.test(k.name), 'kompozitinis: 20 000 €', k);
  chk(Math.abs(d.t - 25000 * 1.1) < 0.01, 'tipas nenurodytas → numatytasis betoninis 25 000 €', d);
  chk(res.every((r) => r.shell === 68 && r.edge === 24 && r.inc === 0), 'vonia 68 m², kraštas 24 m, įskaičiuotos eilutės 0 €', res.map((r) => [r.shell, r.edge, r.inc]));
  out.forEach((r) => console.log((r.ok ? 'OK   ' : 'KLAIDA ') + r.name + (r.ok ? '' : ' ' + r.info)));
  const bad = out.filter((r) => !r.ok).length;
  console.log(`TIKSLUMAS baseinas: ${out.length - bad}/${out.length}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
