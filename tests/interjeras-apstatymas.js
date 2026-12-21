/* Automatinis apstatymas (autofurnish.js): kiekviena apstatoma patalpa gauna šviestuvą, pakartotinis apstatymas nesudvigubina šviestuvų,
   vartotojo lubų šviestuvas paliekamas, staliniai šviestuvai stovi ant naktinių spintelių, virš stalų ir salos – pakabinami,
   baldų patikra (furncheck) po apstatymo – ne daugiau kaip 2 pastabos viename name (tankios patalpos – siauri šablonai).
   Paleidimas: node tests/interjeras-apstatymas.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); s.end(d); });
}).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|deprecated/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/', { timeout: 90000 }); await pg.waitForTimeout(1500);
  const fails = [];
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

  const R = await pg.evaluate(() => {
    const out = [];
    const isLight = (it) => { const c = N.ITEMS[it.cat] || {}; return c.ceiling && c.price === 'ELE-04'; };
    for (const t of N.TEMPLATES) {
      const p = N.normalize(t.build());
      N.furnishHouse(p, { userItems: 'replace', decor: true });
      const inRoom = (r) => p.items.filter((it) => it.level === r.level && N.G.inPoly([it.x, it.y], r.pts));
      const rooms = p.rooms.filter((r) => N.canFurnish(r));
      const noLight = rooms.filter((r) => !inRoom(r).some(isLight)).map((r) => r.name);
      const n1 = p.items.filter(isLight).length;
      // pakartotinis apstatymas – šviestuvų skaičius toks pat (nedubliuojama)
      N.furnishHouse(p, { userItems: 'replace', decor: true });
      const n2 = p.items.filter(isLight).length;
      let fc = 0; p.levels.forEach((L) => { fc += N.FurnCheck.compute(p, L.idx).length; });
      // staliniai šviestuvai ant spintelių
      const lamps = p.items.filter((it) => it.cat === 'lamp-table');
      const floating = lamps.filter((l) => { const ns = p.items.find((q) => q.cat === 'nightstand' && q.level === l.level && Math.hypot(q.x - l.x, q.y - l.y) < 2); const d = ns ? N.itemDims(ns) : null; return ns && Math.abs((l.z || 0) - d.h) > 1; }).length;
      out.push({ id: t.id, rooms: rooms.length, noLight, n1, n2, fc, lamps: lamps.length, floating });
    }
    return out;
  });
  ok(R.length === 29, `šablonų: ${R.length}`);
  const bad = R.filter((r) => r.noLight.length);
  ok(!bad.length, 'kiekviena apstatoma patalpa turi šviestuvą' + (bad.length ? ': ' + bad.slice(0, 3).map((r) => r.id + ' [' + r.noLight.join(', ') + ']').join('; ') : ` (${R.reduce((s, r) => s + r.rooms, 0)} patalpų)`));
  const dbl = R.filter((r) => r.n1 !== r.n2);
  ok(!dbl.length, 'pakartotinis apstatymas nesudvigubina šviestuvų' + (dbl.length ? ': ' + dbl.map((r) => `${r.id} ${r.n1}→${r.n2}`).join(', ') : ''));
  const many = R.filter((r) => r.fc > 2);
  ok(!many.length, 'baldų patikra po apstatymo: ≤ 2 pastabų name' + (many.length ? ': ' + many.map((r) => `${r.id} ${r.fc}`).join(', ') : ''));
  ok(R.reduce((s, r) => s + r.lamps, 0) > 20, `staliniai šviestuvai prie lovų ir stalų: ${R.reduce((s, r) => s + r.lamps, 0)}`);
  ok(R.every((r) => !r.floating), 'staliniai šviestuvai stovi ant spintelių (z = spintelės aukštis)');

  // vartotojo lubų šviestuvas paliekamas ir kambaryje nededamas antras; „Apstatyti iš naujo“ vis tiek keičia baldus
  const U = await pg.evaluate(() => {
    const t = N.TEMPLATES[0], p = N.normalize(t.build());
    const r = p.rooms.find((q) => q.type === 'bedroom') || p.rooms.find((q) => N.canFurnish(q));
    const c = N.G.centroid(r.pts);
    p.items.push({ id: 'usrlight', level: r.level, cat: 'chandelier', x: c[0], y: c[1], rot: 0 });
    N.furnishRoom(p, r, { mode: 'replace' });
    const inR = p.items.filter((it) => it.level === r.level && N.G.inPoly([it.x, it.y], r.pts) && (N.ITEMS[it.cat] || {}).ceiling && (N.ITEMS[it.cat] || {}).price === 'ELE-04');
    const none = (() => { const q = N.normalize(t.build()); const rr = q.rooms[p.rooms.indexOf(r)]; N.furnishRoom(q, rr, { mode: 'replace', lights: false }); return { all: q.items.filter((it) => it.level === rr.level && N.G.inPoly([it.x, it.y], rr.pts) && (N.ITEMS[it.cat] || {}).ceiling && (N.ITEMS[it.cat] || {}).price === 'ELE-04').length, auto: q.items.filter((it) => it.auto && (N.ITEMS[it.cat] || {}).price === 'ELE-04').length }; })();
    return { n: inR.length, keep: inR.some((it) => it.id === 'usrlight'), none };
  });
  ok(U.keep && U.n === U.none.all + 1, `vartotojo šviestuvas paliktas, savų nededama (lubų šviestuvų kambaryje: ${U.n}, šablone buvo ${U.none.all})`);
  ok(U.none.auto === 0, `lights:false – savų šviestuvų nededama (rasta ${U.none.auto})`);
  // P etaloniniai namai (data/etalonai-10): apstatomi iki galo – šviestuvai visur, bent vienas unitazas, lova, virtuvė, valgomojo stalas ar sala
  const dir = path.join(__dirname, '..', 'data', 'etalonai-10');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^\d\d-.*\.json$/.test(f)).sort() : [];
  if (files.length) {
    const E = await pg.evaluate((jsons) => jsons.map((j) => {
      const p = N.normalize(JSON.parse(j));
      N.furnishHouse(p, { userItems: 'replace', decor: true });
      const rooms = p.rooms.filter((r) => N.canFurnish(r));
      const inRoom = (r) => p.items.filter((it) => it.level === r.level && N.G.inPoly([it.x, it.y], r.pts));
      const noLight = rooms.filter((r) => !inRoom(r).some((it) => (N.ITEMS[it.cat] || {}).ceiling && (N.ITEMS[it.cat] || {}).price === 'ELE-04')).map((r) => r.name);
      const has = (re) => p.items.some((it) => re.test(it.cat));
      const typed = (ty) => p.rooms.filter((r) => r.type === ty).length;
      const emptyLiving = p.rooms.filter((r) => /^(living|room|bedroom|kids)$/.test(r.type) && N.canFurnish(r) && N.roomArea(r) >= 9 && inRoom(r).filter((it) => !(N.ITEMS[it.cat] || {}).ceiling).length < 2).map((r) => r.name);
      return { name: p.name, noLight, toilet: has(/^toilet/), bed: has(/^bed/), kitchen: typed('kitchen') + typed('living') > 0 ? has(/^(kit-|km-)/) : true, emptyLiving };
    }), files.map((f) => fs.readFileSync(path.join(dir, f), 'utf8')));
    ok(E.length === files.length && E.every((e) => !e.noLight.length), `etaloniniai namai (${E.length}): šviestuvai visose patalpose` + (E.some((e) => e.noLight.length) ? ': ' + E.filter((e) => e.noLight.length).map((e) => e.name + ' [' + e.noLight.join(', ') + ']').join('; ') : ''));
    ok(E.every((e) => e.toilet && e.bed && e.kitchen), 'etaloniniuose namuose yra unitazas, lova ir virtuvės baldai');
    ok(E.every((e) => !e.emptyLiving.length), 'etaloninių namų gyvenamosios patalpos ≥ 9 m² neliko tuščios' + (E.some((e) => e.emptyLiving.length) ? ': ' + E.map((e) => e.emptyLiving.join(',')).join(';') : ''));
  }
  { // automatiškai sudėti daiktai pastogės aukšte telpa po stogo nuolydžiu (neišlenda per stogą)
    const roof = await pg.evaluate(() => {
      const G = N.G, bad = []; let n = 0;
      for (const t of N.TEMPLATES) {
        N.App.newFromTemplate(t.id); N.furnishHouse(N.App.p, { userItems: 'replace', decor: true });
        const p = N.App.p, inf = N.Attic && N.Attic.info ? N.Attic.info(p) : null; if (!inf) continue;
        for (const it of p.items.filter((i) => i.auto && i.level === inf.li)) {
          const d = N.ITEMS[it.cat]; if (!d || d.ceiling || d.stairs || d.model === 'rug' || d.model === 'ikRug') continue;
          n++; const dm = N.itemDims(it), top = (it.z != null ? it.z : d.z || 0) + dm.h;
          const ce = G.itemPts(it, dm.w, dm.d).map((q) => N.Attic.ceilAt(p, q[0], q[1]));
          if (Math.min(...ce) < top - 1) bad.push(t.id + ':' + it.cat + ' ' + Math.round(top) + '>' + Math.round(Math.min(...ce)));
        }
      }
      return { n, bad };
    });
    ok(roof.bad.length === 0, `pastogės baldai ir lempos telpa po stogu (${roof.n} daiktų)` + (roof.bad.length ? ': ' + roof.bad.slice(0, 4).join('; ') : ''));
  }
  { // VISKAS NAMUOSE: kino, sporto salės ir techninės patalpos gauna naują įrangą (kino komplektas, sporto komplektai, filtras / siurblys / valdiklių spinta)
    const eq = await pg.evaluate(() => {
      const out = {};
      for (const ty of ['cinema', 'gym', 'tech']) {
        N.App.newFromTemplate('vila-220'); const p = N.App.p;
        const r = p.rooms.filter((q) => q.type === 'living').sort((a, b) => N.roomArea(b) - N.roomArea(a))[0]; r.type = ty;
        N.furnishRoom(p, r, { mode: 'replace' }); out[ty] = N.roomItems(p, r).map((i) => i.cat).filter((c) => /^ik-/.test(c));
      }
      return out;
    });
    ok(eq.cinema.some((c) => /^ik-cinema-/.test(c)) && eq.gym.some((c) => /^ik-gym-/.test(c)) && eq.tech.some((c) => /^ik-(filter|vacuum|smart)-/.test(c)), 'kino / sporto / techninė patalpa apstatoma nauja įranga: ' + JSON.stringify(eq));
  }
  ok(!errs.length, 'konsolės klaidų: ' + errs.length + (errs.length ? ' ' + errs[0] : ''));
  await b.close(); srv.close();
  if (fails.length) { console.log('KRITO: ' + fails.length); process.exit(1); }
  console.log('OK: apstatymas');
})();
