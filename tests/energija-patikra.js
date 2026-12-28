// Energijos skaičiavimo rankinis patikrinimas (agentas B): programos N.Norms.energy() vs nepriklausomas skaičiavimas iš kambarių stačiakampių.
// Naudojimas: node tests/energija-patikra.js [šablonai]; OUT=katalogas (numatyta /tmp/energija). Ataskaita: docs/reports/energija-patikra.md
const OUT = process.env.OUT || '/tmp/energija'; require('fs').mkdirSync(OUT, { recursive: true });
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = require('path').join(__dirname, '../app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); s.end(d); }); }).listen(0);
const T = (process.argv[2] || 'seimos-100,kompaktiskas-110').split(',');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage();
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1000);
  const out = await pg.evaluate((T) => T.map((id) => {
    const p = N.normalize(N.TEMPLATES.find((t) => t.id === id).build());
    const e = N.Norms.energy(p);
    const strip = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k === 'solW' || k === 'sol' ? undefined : v)));
    return {
      id, settings: p.settings, exterior: p.exterior, utilities: p.utilities || {}, north: (p.site && p.site.north) || 0, roof: p.roof,
      /* grindų sluoksniai rankiniam U (ISO 13370) – tik kai programa U skaičiuoja iš sluoksnių (nuo 4aa4a425) */
      floorLayers: N.Statyb && N.Statyb.uEnv ? N.Core.derive(p).constructions.floor.layers.map((l) => ({ name: l.name, t: l.t, lam: l.lam, frac: l.frac })) : null,
      levels: p.levels, rooms: p.rooms.filter((r) => !N.isOutdoor(r)).map((r) => ({ id: r.id, type: r.type, level: r.level, pts: r.pts })),
      openings: p.openings.map((o) => ({ id: o.id, kind: o.kind, type: o.type, level: o.level, x: o.x, y: o.y, w: o.w, h: o.h, frame: o.frame, style: o.style })),
      roofWindows: (p.roof.windows || []).length,
      stairs: p.items.filter((it) => (N.ITEMS[it.cat] || {}).stairs).map((it) => { const dm = N.itemDims(it); return { level: it.level || 0, x: it.x, y: it.y, w: dm.w, d: dm.d }; }),
      winStyles: Object.fromEntries(Object.entries(N.WIN_STYLES).map(([k, v]) => [k, { price: v.price, opens: v.opens }])),
      app: strip(e),
    };
  }), T);
  fs.writeFileSync(OUT + '/inputs.json', JSON.stringify(out, null, 1));
  out.forEach((o) => console.log(o.id, o.app.cls, o.app.C1.toFixed(3), 'Ah', o.app.Ah.toFixed(2), 'rooms', o.rooms.length, 'ops', o.openings.length, 'north', o.north, 'roofwin', o.roofWindows, JSON.stringify(o.utilities), JSON.stringify(o.settings)));
  await b.close(); srv.close(); require('./energija-rankinis.js');
})();
