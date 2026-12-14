// Virtuvės moduliai → inžinerija (agentas E): kiekvienam šablonui su virtuve sugeneruojamas virtuvės planuotojo
// (kitchen.js, km-* moduliai) išdėstymas, po to inžinerijos planai. Tikrinama:
//  – plautuvei (km sink) – virtuvės plautuvės taškas prie modulio, prijungti šalto ir karšto vandens bei nuotekų vamzdžiai;
//  – indaplovei (km dish) – indaplovės vandens ir nuotekų taškas bei galios išvadas;
//  – kaitlentei (km hob) – galios išvadas; orkaitei (H60 apačioje arba TO60 aukštoje spintoje) – galios išvadas;
//  – šaldytuvui (TF60) ir gartraukiui – rozetė; virš stalviršio – rozetės 110 cm aukštyje;
//  – nelieka senų „tipinių“ virtuvės taškų toli nuo modulių; 0 inžinerijos klaidų ir 0 kolizijų 3D.
// Naudojimas: node tests/virtuve-inzinerija.js [šablonai]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(8186);
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('http://localhost:8186/'); await pg.waitForTimeout(1500);
  const only = process.argv[2] ? process.argv[2].split(',') : null;
  const rows = await pg.evaluate((only) => {
    const G = N.G, K = N.Kitchen, E = N.Eng, out = [];
    const near = (pts, q, d) => pts.some((x) => G.dist([x.x, x.y], q) <= d);
    const onLine = (lines, q, d) => lines.some((l) => l.pts.some((a, i) => i && G.proj(l.pts[i - 1], a, q).d <= d) || l.pts.some((a) => G.dist(a, q) <= d));
    const jobs = [];
    for (const t of N.TEMPLATES) {
      if (only && !only.includes(t.id)) continue;
      jobs.push({ id: t.id, t });
      // visos formos (tiesi, L, U, sala, dvieilė) – keliuose šablonuose
      if (['erdvus-120', 'su-rusiu', 'vila-220'].includes(t.id)) {
        const p0 = N.normalize(t.build()), r0 = p0.rooms.find((q) => K.eligible(p0, q));
        if (r0) K.SHAPES.forEach(([sh]) => { if (K.plan(p0, r0, { shape: sh }).items) jobs.push({ id: t.id + '/' + sh, t, shape: sh }); });
      }
    }
    for (const { id, t, shape } of jobs) {
      const p = N.normalize(t.build());
      const rooms = p.rooms.filter((q) => K.eligible(p, q));
      if (!rooms.length) continue;
      const o = { id, why: [], n: {} };
      rooms.forEach((r, i) => K.generate(p, r, shape && !i ? { shape } : { auto: true }));
      const km = p.items.filter((i) => /^km-/.test(i.cat) && i.km);
      if (!km.length) { o.why.push('virtuvės moduliai nesugeneruoti'); out.push(o); continue; }
      p._rev = 1;
      const t0 = performance.now();
      const d = (p.eng = E.generate(p));
      o.ms = Math.round(performance.now() - t0);
      const fx = d.plumb.filter((q) => q.t === 'fix'), ln = (k, li) => d.plumb.filter((q) => q.t === k && q.level === li && q.pts);
      const ded = (key) => d.elec.filter((q) => q.t === 'ded' && q.key === key);
      const sock = d.elec.filter((q) => q.t === 'socket');
      const sub = (it) => (N.ITEMS[it.cat] || {}).sub;
      const reach = (it, add = 45) => N.itemDims(it).w / 2 + N.itemDims(it).d / 2 + add; // nuo modulio centro iki taško prie sienos
      const cnt = (k) => (o.n[k] = (o.n[k] || 0) + 1);
      km.forEach((it) => {
        const c = [it.x, it.y], nm = it.cat + ' (' + Math.round(it.x) + ', ' + Math.round(it.y) + ')', li = it.level;
        if (it.km === 'sink' || it.km === 'dish') {
          const ft = it.km === 'sink' ? 'ksink' : 'dw';
          const f = fx.find((q) => q.ft === ft && q.level === li && G.dist([q.x, q.y], c) <= reach(it, 10));
          if (!f) { o.why.push(nm + ': nėra vandens taško ' + ft); return; }
          cnt(ft);
          const q = [f.x, f.y];
          if (!onLine(ln('sewer', li), q, 35)) o.why.push(nm + ': nuotekos neprijungtos');
          if (!onLine(ln('cold', li), q, 35)) o.why.push(nm + ': šaltas vanduo neprijungtas');
          if (ft === 'ksink' && !onLine(ln('hot', li), q, 35)) o.why.push(nm + ': karštas vanduo neprijungtas');
        }
        const need = [];
        if (it.km === 'hob') need.push('hob');
        if (it.km === 'dish') need.push('dw');
        if ((it.km === 'hob' || it.km === 'tall') && sub(it) === 'oven') need.push('oven');
        need.forEach((key) => { if (near(ded(key).filter((q) => q.level === li), c, reach(it))) cnt(key === 'dw' ? 'dwE' : key); else o.why.push(nm + ': nėra galios išvado ' + key); });
        if (it.km === 'tall' && sub(it) === 'fridge') { if (sock.some((q) => q.level === li && q.lab === 'ŠD' && G.dist([q.x, q.y], c) <= reach(it))) cnt('fridge'); else o.why.push(nm + ': nėra šaldytuvo rozetės'); }
        if (it.km === 'hood') { if (sock.some((q) => q.level === li && q.lab === 'GT' && G.dist([q.x, q.y], c) <= reach(it))) cnt('hood'); else o.why.push(nm + ': nėra gartraukio rozetės'); }
      });
      rooms.forEach((r) => {
        const its = km.filter((i) => i.kg === r.id), li = r.level;
        // seni „tipiniai“ virtuvės taškai (ne prie modulių) neturi likti
        fx.filter((q) => q.level === li && ['ksink', 'dw'].includes(q.ft) && G.inPoly([q.x, q.y], r.pts) && !its.some((it) => G.dist([q.x, q.y], [it.x, it.y]) <= reach(it, 10))).forEach((q) => o.why.push(r.name + ': perteklinis vandens taškas ' + q.ft));
        ['hob', 'dw', 'oven'].forEach((key) => ded(key).filter((q) => q.level === li && G.inPoly([q.x, q.y], r.pts) && !its.some((it) => G.dist([q.x, q.y], [it.x, it.y]) <= reach(it))).forEach(() => o.why.push(r.name + ': perteklinis galios išvadas ' + key)));
        if (its.some((it) => !it.kr || it.kr !== 'i') && its.some((it) => ['base', 'drawer', 'corner', 'dish'].includes(it.km) && it.kr !== 'i')) {
          const top = sock.filter((q) => q.room === r.id && q.z === 110 && q.grp === 'kitchen').reduce((s, q) => s + (q.n || 1), 0);
          o.n.top = (o.n.top || 0) + top;
          if (!top) o.why.push(r.name + ': virš stalviršio nėra rozečių');
        }
      });
      const errs = E.checks(p, d).filter((c) => c.lvl === 'err');
      if (errs.length) o.why.push(errs.length + ' inžinerijos klaidų: ' + errs.slice(0, 2).map((c) => c.msg).join(' | '));
      const R = E.clashes(p, d);
      o.clash = R.list.length;
      if (R.list.length) o.why.push(R.list.length + ' kolizijų: ' + R.list.slice(0, 3).map((c) => c.k + ' ' + c.msg).join(' | '));
      o.shape = rooms.map((r) => (r.kitchen && r.kitchen.shape) || '?').join('+');
      out.push(o);
    }
    return out;
  }, only);
  let bad = 0;
  rows.forEach((o) => {
    const n = o.n;
    console.log(`${o.why.length ? 'FAIL' : 'OK  '} ${o.id} [${o.shape || '–'}]: plautuvė ${n.ksink || 0}, indaplovė ${n.dw || 0}/${n.dwE || 0} (vanduo/išvadas), kaitlentė ${n.hob || 0}, orkaitė ${n.oven || 0}, šaldytuvas ${n.fridge || 0}, gartraukis ${n.hood || 0}, lizdų virš stalviršio ${n.top || 0}, kolizijų ${o.clash != null ? o.clash : '–'}, ${o.ms || 0} ms`);
    o.why.slice(0, 6).forEach((w) => console.log('     – ' + w));
    if (o.why.length) bad++;
  });
  if (errs.length) { console.log('KONSOLĖS KLAIDOS: ' + errs.slice(0, 5).join(' | ')); bad++; }
  if (!rows.length) bad++;
  console.log(bad ? `VIRTUVĖ → INŽINERIJA: KLAIDA (${bad} iš ${rows.length})` : `VIRTUVĖ → INŽINERIJA OK (${rows.length}/${rows.length} virtuvės išdėstymų ${new Set(rows.map((o) => o.id.split("/")[0])).size} šablonuose ir visose tinkamose formose: plautuvė, indaplovė, kaitlentė, orkaitė, šaldytuvas, gartraukis – taškai prie modulių, 0 klaidų, 0 kolizijų)`);
  await b.close(); srv.close();
  process.exit(bad ? 1 : 0);
})();
