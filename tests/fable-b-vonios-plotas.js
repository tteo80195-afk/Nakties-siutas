// FABLE-B, kritikas 31 (BAIGTA D): pakeitus vonios plotį / ilgį skydelyje gretimas kambarys nesideformuoja (negauna įkirtimo – 6–8 kampų).
// Anksčiau visada stumta dešinė / apatinė siena: kai ji – tik dalis ilgesnės kaimyno sienos, kaimynas tapdavo L formos (4 išdėstymuose 4 / 8).
// Dabar: dešinė / apatinė → kairė / viršutinė → visa bendra siena; tik jei niekas netinka – įkirtimas su paaiškinimu.
// Paleidimas: node tests/fable-b-vonios-plotas.js
require('./fable-b/_narsykle')(async ({ pg, chk }) => {
  const R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const cases = {
    'vonia 2 m prie 4 m miegamojo sienos': [['living', R(0, 0, 600, 500)], ['bath', R(0, 500, 200, 200)], ['bedroom', R(200, 500, 400, 400)]],
    'vonia tarp svetainės ir koridoriaus': [['living', R(0, 0, 600, 400)], ['bath', R(0, 400, 200, 250)], ['bedroom', R(200, 400, 400, 250)], ['corridor', R(0, 650, 600, 150)]],
    'vonia tarp dviejų miegamųjų': [['bedroom', R(0, 0, 300, 300)], ['bath', R(300, 0, 200, 300)], ['kids', R(500, 0, 300, 300)], ['living', R(0, 300, 800, 400)]],
    'vonia trumpesnė už kaimyno sieną abiem galais': [['bath', R(0, 100, 200, 200)], ['bedroom', R(200, 0, 400, 400)]],
  };
  const run = ([rooms, ax, d]) => {
    const A = N.App, G = N.G; A.setProject(N.newProject(), true); A.showStart(false); Object.assign(A.p.site, { x: -1500, y: -1500, w: 6000, d: 6000 }); delete A.p.site.poly; A.setLevel(0); A.commit();
    rooms.forEach(([t, pts]) => { A.roomType = t; A.addRoom(pts, false); });
    const p = A.p, b = p.rooms.find((q) => q.type === 'bath'), bb = G.bbox(b.pts), want = (ax === 'w' ? bb.w : bb.h) + d, n0 = p.rooms.length, a0 = p.rooms.reduce((s, q) => s + G.absArea(q.pts), 0);
    A.select({ kind: 'room', id: b.id }); A.setRoomSize(b, ax, want);
    const nb = G.bbox(b.pts), isRect = (q) => q.pts.length === 4 && Math.abs(G.absArea(q.pts) - G.bbox(q.pts).w * G.bbox(q.pts).h) < 4;
    let over = 0; // persidengimas (atrankos tinkleliu)
    p.rooms.forEach((x, i) => p.rooms.forEach((y, j) => { if (j <= i) return; const xb = G.bbox(x.pts), yb = G.bbox(y.pts); for (let px = Math.max(xb.x0, yb.x0) + 5; px < Math.min(xb.x1, yb.x1); px += 10) for (let py = Math.max(xb.y0, yb.y0) + 5; py < Math.min(xb.y1, yb.y1); py += 10) if (G.inPoly([px, py], x.pts) && G.inPoly([px, py], y.pts)) over++; }));
    const res = { size: ax === 'w' ? nb.w : nb.h, want, bent: p.rooms.filter((q) => !isRect(q)).map((q) => q.type + ':' + q.pts.length), over, n: p.rooms.length === n0, toast: (document.querySelector('#toast, .toast') || {}).textContent || '' };
    A.undo(); const q = A.p.rooms.find((x) => x.type === 'bath'), ub = G.bbox(q.pts);
    res.undo = ub.w === bb.w && ub.h === bb.h && Math.abs(A.p.rooms.reduce((s, x) => s + G.absArea(x.pts), 0) - a0) < 1;
    return res;
  };
  for (const [name, rooms] of Object.entries(cases)) for (const ax of ['w', 'h']) for (const d of [50, -40]) {
    const r = await pg.evaluate(run, [rooms, ax, d]);
    chk(r.size === r.want && !r.bent.length && !r.over && r.n && r.undo, `${name}: ${ax === 'w' ? 'plotis' : 'ilgis'} ${d > 0 ? '+' : ''}${d} cm – vonia ${r.size} cm, kaimynai lieka stačiakampiai, be persidengimų, atšaukiama vienu žingsniu`, r);
  }
  // šablonai: kiekvienos stačiakampės vonios / WC plotis ir ilgis +50 cm – nė vienas buvęs stačiakampis kaimynas negauna įkirtimo
  const tp = await pg.evaluate(() => {
    const G = N.G, isRect = (q) => q.pts.length === 4 && Math.abs(G.absArea(q.pts) - G.bbox(q.pts).w * G.bbox(q.pts).h) < 4, bad = []; let n = 0;
    for (const t of N.TEMPLATES || []) {
      N.App.newFromTemplate(t.id);
      const ids = N.App.p.rooms.filter((r) => (r.type === 'bath' || r.type === 'wc') && isRect(r)).map((r) => r.id);
      for (const id of ids) for (const ax of ['w', 'h']) {
        const p = N.App.p, r = p.rooms.find((x) => x.id === id); if (!r) continue;
        const rects = new Set(p.rooms.filter((q) => q !== r && q.level === r.level && isRect(q)).map((q) => q.id)), bb = G.bbox(r.pts), h0 = N.App.hist ? JSON.stringify(p.rooms.map((q) => q.pts)) : '';
        N.App.setLevel(r.level); N.App.setRoomSize(r, ax, (ax === 'w' ? bb.w : bb.h) + 50); n++;
        const now = N.App.p.rooms.filter((q) => rects.has(q.id) && !isRect(q)).map((q) => q.name || q.type);
        if (now.length) bad.push(`${t.id} ${r.name || r.type} ${ax}: ${now.join(', ')}`);
        if (JSON.stringify(N.App.p.rooms.map((q) => q.pts)) !== h0) N.App.undo();
      }
    }
    return { n, bad };
  });
  chk(tp.n >= 40 && !tp.bad.length, `šablonai: ${tp.n} vonios / WC dydžio pakeitimų – kaimynų su įkirtimu ${tp.bad.length}`, tp.bad.slice(0, 8).join(' | '));
}, 'FABLE-B VONIOS PLOTAS');
