/* Šablonų laiptai: kiekvienas šablonas su laiptais atsidaro su patogiais ir praeinamais laiptais.
 * Tikrina (app/js/templates.js stairsAt / stairsOk, stairs.js N.stairGeom):
 *  – N.stairGeom(...).ok (2h + b = 60–65, h ≤ 18,5, b ≥ 25) ir laiptai nekerta sienų (N.stairClash);
 *  – viršuje prieš paskutinę pakopą laisva aikštelė ≥ 90 cm (anksčiau 4 šablonuose paskutinė pakopa atsiremdavo į sieną),
 *    apačioje ≥ 50 cm (kompaktiškame name holas 4,8 m – apačioje lieka 0,6 m, išlipama ir į šoną);
 *  – laiptai nestovi ant žemesnio aukšto laiptų angos (išskyrus U formos laiptinę – vieni virš kitų);
 *  – jokių durų (abiejuose aukštuose) laiptai neužstoja: prieš duris 45 cm zona be laiptų;
 *  – šablonų pataisos (js/tplfix-data.js) laiptų nestumdo – vieta teisinga jau šablone;
 *  – 0 normų klaidų ir 0 baldų pastabų atidarius (kaip iš pradžios ekrano).
 * Paleidimas: node tests/sablonu-laiptai.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
}).listen(0);
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|deprecated|GPU stall/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/', { timeout: 90000 });
  await pg.waitForTimeout(1500);

  const R = await pg.evaluate(() => {
    const G = N.G, out = [];
    const tplStairOps = [];
    Object.entries(N.TPLFIX_DATA || {}).forEach(([id, ops]) => ops.forEach((o) => { if (/^stairs/.test(o.cat || '') || (o.item && /^stairs/.test(o.item.cat))) tplStairOps.push(id + ':' + o.op); }));
    for (const t of N.TEMPLATES) {
      const p = N.normalize(t.build());
      if (N.furnCheckFix) N.furnCheckFix(p, { any: true });
      const st = p.items.filter((i) => (N.ITEMS[i.cat] || {}).stairs);
      if (!st.length) continue;
      const rows = [];
      st.forEach((s) => {
        const g = N.stairGeom(s, p), dm = N.itemDims(s), U = s.cat === 'stairs-u', roof = !N.getLevel(p, s.level + 1);
        const a = ((s.rot || 0) * Math.PI) / 180, up = [Math.sin(a), -Math.cos(a)]; // lipama vietine −y kryptimi
        // laisvas ilgis nuo laiptų galo išilgai jų ašies iki sienos (cm)
        const clr = (li, from, dir) => { let best = 999; N.levelGeom(p, li).walls.filter((w) => w.kind !== 'fence').forEach((w) => { for (let k = 0; k <= 400; k += 5) { const q = [from[0] + dir[0] * k, from[1] + dir[1] * k]; if (G.proj(w.a, w.b, q).d < (w.t || 20) / 2) { best = Math.min(best, k); break; } } }); return best; };
        const bot = [s.x - up[0] * dm.d / 2, s.y - up[1] * dm.d / 2];
        const top = U ? bot : [s.x + up[0] * dm.d / 2, s.y + up[1] * dm.d / 2];
        const back = [-up[0], -up[1]];
        const landBot = clr(s.level, bot, back), landTop = roof ? 999 : clr(s.level + 1, top, U ? back : up);
        // ant žemesnio aukšto laiptų angos
        const bb = G.bbox(G.itemPts(s, dm.w, dm.d));
        const onHole = st.some((o) => {
          if (o === s || (o.level || 0) !== s.level - 1) return false;
          const od = N.itemDims(o), ob = G.bbox(G.itemPts(o, od.w, od.d));
          const stacked = U && o.cat === 'stairs-u' && Math.abs(o.x - s.x) < 2 && Math.abs(o.y - s.y) < 2;
          return !stacked && Math.min(bb.x1, ob.x1) - Math.max(bb.x0, ob.x0) > 2 && Math.min(bb.y1, ob.y1) - Math.max(bb.y0, ob.y0) > 2;
        });
        // durys, prie kurių priėjimą (45 cm nuo sienos) užstoja laiptai – šiame aukšte (laiptai) ir viršutiniame (anga)
        const poly = G.itemPts(s, dm.w + 20, dm.d + 20), blocked = new Set();
        p.openings.filter((o) => o.kind === 'door' && (o.level === s.level || o.level === s.level + 1)).forEach((o) => {
          const at = N.levelGeom(p, o.level).openings.find((x) => x.o === o);
          if (!at || !at.wall) return;
          const w = at.wall, dx = (w.b[0] - w.a[0]) / at.L, dy = (w.b[1] - w.a[1]) / at.L, nx = -dy, ny = dx;
          let hit = false;
          for (const sg of [-1, 1]) for (const off of [-o.w / 3, 0, o.w / 3]) if (G.inPoly([o.x + dx * off + nx * sg * 45, o.y + dy * off + ny * sg * 45], poly)) hit = true;
          if (hit) blocked.add(N.levelName(o.level) + ': ' + p.rooms.filter((r) => r.level === o.level && [-1, 1].some((k) => G.inPoly([o.x + nx * k * 30, o.y + ny * k * 30], r.pts))).map((r) => r.name).join(' / '));
        });
        rows.push({ cat: s.cat.replace('stairs-', ''), lv: s.level, n: g.n, h: g.h, b: g.b, rule: g.rule, ok: g.ok, d: dm.d, clash: N.stairClash ? N.stairClash(p, s).bad : 0, landBot, landTop, onHole, blocked: [...blocked] });
      });
      const fc = p.levels.flatMap((L) => N.FurnCheck.compute(p, L.idx).map((x) => N.levelName(L.idx) + ': ' + x.msg));
      const err = N.Norms.check(p).filter((x) => x.severity === 'klaida').map((x) => x.title);
      out.push({ id: t.id, rows, fc, err });
    }
    return { out, tplStairOps };
  });
  const T = R.out;
  T.forEach((x) => console.log(`  ${x.id.padEnd(20)} ${x.rows.map((r) => `${r.cat} ${N_(r.lv)} ${r.n}×${r.h}/${r.b} (2h+b ${r.rule}) ${r.ok ? 'ok' : 'NETINKA'} ilgis ${r.d} · aikštelė apačioje ${r.landBot === 999 ? '>4 m' : r.landBot + ' cm'}, viršuje ${r.landTop === 999 ? '>4 m' : r.landTop + ' cm'}${r.clash ? ' · kerta ' + r.clash : ''}${r.onHole ? ' · ANT ANGOS' : ''}${r.blocked.length ? ' · užstoja: ' + r.blocked.join(', ') : ''}`).join(' | ')}`));
  function N_(lv) { return lv < 0 ? 'rūsys' : (lv + 1) + ' a.'; }
  const all = T.flatMap((x) => x.rows.map((r) => Object.assign({ id: x.id }, r)));
  ok(T.length >= 12, `šablonų su laiptais: ${T.length} (laiptų: ${all.length})`);
  const bad = all.filter((r) => !r.ok || r.clash);
  ok(!bad.length, `visi laiptai patogūs (N.stairGeom ok) ir nekerta sienų` + bad.map((r) => ` – ${r.id} ${r.h}/${r.b}`).join(''));
  const top = all.filter((r) => r.landTop < 90);
  ok(!top.length, `viršuje prieš paskutinę pakopą aikštelė ≥ 90 cm (mažiausia ${Math.min(...all.map((r) => r.landTop))} cm)` + top.map((r) => ` – ${r.id}: ${r.landTop} cm`).join(''));
  const bot = all.filter((r) => r.landBot < 50);
  ok(!bot.length, `apačioje prieš pirmą pakopą ≥ 50 cm (mažiausia ${Math.min(...all.map((r) => r.landBot))} cm; < 90 cm: ${all.filter((r) => r.landBot < 90).map((r) => r.id).join(', ') || 'nėra'})` + bot.map((r) => ` – ${r.id}: ${r.landBot} cm`).join(''));
  const hole = all.filter((r) => r.onHole);
  ok(!hole.length, `laiptai nestovi ant žemesnio aukšto laiptų angos (U laiptinė – vieni virš kitų: ${all.filter((r) => r.cat === 'u').map((r) => r.id + ' ' + N_(r.lv)).join(', ') || 'nėra'})` + hole.map((r) => ` – ${r.id} ${N_(r.lv)}`).join(''));
  const bl = all.filter((r) => r.blocked.length);
  ok(!bl.length, `laiptai neužstoja durų nė viename aukšte` + bl.map((r) => ` – ${r.id}: ${r.blocked.join(', ')}`).join(''));
  ok(!R.tplStairOps.length, `šablonų pataisos laiptų nestumdo (vieta teisinga šablone)` + (R.tplStairOps.length ? ': ' + R.tplStairOps.join(', ') : ''));
  const fe = T.filter((x) => x.fc.length || x.err.length);
  ok(!fe.length, `šablonuose su laiptais normų klaidų 0, baldų pastabų 0` + fe.map((x) => ` – ${x.id}: ${x.err.concat(x.fc).join('; ')}`).join(''));
  ok(!errs.length, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails.length ? `ŠABLONŲ LAIPTAI: ${fails.length} KLAIDOS` : `ŠABLONŲ LAIPTAI: OK (${T.length} šablonai, ${all.length} laiptai)`);
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
