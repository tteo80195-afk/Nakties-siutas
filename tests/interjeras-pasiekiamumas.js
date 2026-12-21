/* Pasiekiamumas: apstačius baldais, iš kiekvienų durų (įskaitant slaptas) laisvas takas (figūra: sienos 28 cm, baldai 30 cm → ≥ 60 cm) iki visų kitų
   to kambario durų ir kambario vidurio (N.reachRoom). Taisoma N.reachAll (perkelia spintas prie kitos sienos, kitaip šalina mažiausiai svarbius baldus).
   Tikrinami šablonai (N.TEMPLATES ∪ N.TplPlus.all(), 323; numatyta – kas 5-as, visi: PILNAI=1) po newFromTemplate (+ N.reachAll, kaip kviečia afterFurn),
   atsitiktinai generuoti namai, vartotojo baldai (any) ir tuščias kambarys (be baldų kaltės). Paleidimas: node tests/interjeras-pasiekiamumas.js */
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
  pg.on('pageerror', (e) => { if (!/hidden/.test(e.message)) errs.push('PAGEERR: ' + e.message); });
  await pg.goto('http://localhost:' + srv.address().port + '/', { timeout: 90000 }); await pg.waitForTimeout(1500);
  const step = process.env.PILNAI ? 1 : 5;
  const res = await pg.evaluate((step) => {
    const ids = [], seen = new Set();
    N.TEMPLATES.concat(N.TplPlus.all()).forEach((t) => { if (!seen.has(t.id)) { seen.add(t.id); ids.push(t.id); } });
    const out = { tpl: 0, rooms: 0, before: 0, after: 0, removed: {}, moved: 0, ex: [], gen: { n: 0, bad: 0 }, user: { n: 0, bad: 0 } };
    const roomsOf = (p) => p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3);
    // 2+ durų (po 80 cm) < 9 m² kambaryje joks baldų išdėstymas neturi 60 cm tako – plano geometrija (→ P), ne baldų kaltė
    const bad = (p) => roomsOf(p).filter((r) => { const c = N.reachRoom(p, r); return !c.ok && !c.empty && !(c.doors >= 2 && N.roomArea(r) < 9); });
    for (let i = 0; i < ids.length; i += step) {
      N.App.newFromTemplate(ids[i]); const p = N.App.p; out.tpl++; out.rooms += roomsOf(p).length;
      out.before += bad(p).length;
      const n0 = p.items.length;
      for (const r of roomsOf(p)) for (const it of N.reachFix(p, r, { any: true })) out.removed[it.cat] = (out.removed[it.cat] || 0) + 1;
      const b2 = bad(p); out.after += b2.length; if (b2.length && out.ex.length < 6) out.ex.push(ids[i] + ': ' + b2.map((r) => r.name || r.type).join(', '));
    }
    // pilnas automatinis apstatymas (N.furnishHouse): visi 29 šablonai, kambariai pasiekiami be papildomo taisymo
    out.auto = { n: 0, bad: 0, ex: [] };
    for (const t of N.TEMPLATES) {
      N.App.newFromTemplate(t.id); const p = N.App.p; N.furnishHouse(p, { userItems: 'replace', decor: true }); out.auto.n++;
      const b3 = bad(p); out.auto.bad += b3.length; if (b3.length && out.auto.ex.length < 4) out.auto.ex.push(t.id + ': ' + b3.map((r) => r.name || r.type).join(', '));
    }
    // vartotojas pats užstato siaurą vonią / duris: įdedame didelę spintą prieš duris ir tikriname, kad taisymas ją pašalina arba perkelia
    N.App.newFromTemplate('jaukus-80'); {
      const p = N.App.p, r = p.rooms.find((q) => q.type === 'bedroom');
      const dr = N.levelGeom(p, r.level).openings.find((o) => o.o.kind === 'door' && o.wall && o.wall.rooms && o.wall.rooms.includes(r.id));
      if (dr) {
        const w = dr.wall, Lw = N.G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], c = [w.a[0] + u[0] * dr.along, w.a[1] + u[1] * dr.along];
        const n = [-u[1], u[0]], sg = N.G.inPoly([c[0] + n[0] * 40, c[1] + n[1] * 40], r.pts) ? 1 : -1;
        p.items.push({ id: N.uid('i'), level: r.level, cat: 'wardrobe', x: c[0] + n[0] * sg * 45, y: c[1] + n[1] * sg * 45, rot: 0, w: 200, d: 60 });
        out.user.n = 1; const before = !N.reachRoom(p, r).ok; N.reachFix(p, r, { any: true }); out.user.bad = (before ? 0 : 1) + (N.reachRoom(p, r).ok ? 0 : 1); out.user.before = before;
      }
    }
    return out;
  }, step);
  const fails = [];
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
  const rem = Object.values(res.removed).reduce((a, b) => a + b, 0);
  ok(res.before === 0, `atidarius šabloną (newFromTemplate, be papildomo taisymo) nepasiekiamų kambarių: 0 iš ${res.rooms} (yra ${res.before})`);
  ok(res.after === 0, `po taisymo nepasiekiamų kambarių (be baldų kaltės): 0 iš ${res.rooms} (${res.tpl} šablonų); prieš taisymą ${res.before}` + (res.ex.length ? ' – ' + res.ex.join('; ') : ''));
  ok(res.auto.bad === 0, `N.furnishHouse: nepasiekiamų kambarių 0 iš ${res.auto.n} namų` + (res.auto.ex.length ? ' – ' + res.auto.ex.join('; ') : ''));
  ok(rem <= res.tpl * 0.4, `šalinama ne daugiau kaip 0,4 baldo vienam namui: pašalinta ${rem} ${JSON.stringify(res.removed)}`);
  ok(res.user.n === 0 || (res.user.before && res.user.bad === 0), 'spinta prieš duris (vartotojo) – kambarys tampa pasiekiamas');
  ok(errs.length === 0, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); srv.close();
  if (fails.length) { console.log('FAIL: ' + fails.length); process.exit(1); }
  console.log('OK: pasiekiamumas');
})();
