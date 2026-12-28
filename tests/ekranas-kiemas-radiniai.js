/* R17, R18 (VIDUS): „Kiemas“ lange nėra vidinių užrašų (sričių pavadinimų, „netrukus“), o nauja terasa glaudžiama prie namo
   ir neuždengia įėjimo (ruožo nuo lauko durų) nei kambarių. Šeimos namas ir kas 8-as šablonas. node tests/ekranas-kiemas-radiniai.js */
const L = require('./kokybe/lib.js');
const R = L.checker('ekranas-kiemas-radiniai');
(async () => {
  const A = await L.open();
  const r = await A.pg.evaluate(() => {
    if (N.App.v3) N.App.v3._kokPause = true;
    const all = N.TplPlus.all(), ids = [...new Set([(all.find((t) => t.name === 'Šeimos namas') || all[0]).id].concat(all.filter((t, i) => i % 8 === 0).map((t) => t.id)))];
    const out = { n: 0, words: [], none: [], path: [], rooms: [], far: [], err: [] };
    const bad = /Aplink(os|a )|ruošia|netrukus|FABLE|Variant|modelis|duomenų ir kainos/;
    N.App.newFromTemplate(ids[0]);
    N.Kiemas.open('pools');
    for (const tab of ['pools', 'paving', 'rest', 'lights']) {
      const b = document.querySelector(`#ekKiemas [data-ktab="${tab}"]`);
      if (b) b.click();
      const cards = [...document.querySelectorAll('#ekKiemas .ek-kc:not(.ek-kcat)')];
      cards.forEach((c) => { const m = c.innerText.match(bad); if (m) out.words.push(tab + ': ' + c.innerText.replace(/\s+/g, ' ').slice(0, 90)); });
    }
    N.Kiemas.close();
    const P = (x, y, poly) => N.G.inPoly([x, y], poly);
    for (const id of ids) {
      try {
        N.App.newFromTemplate(id);
        const p = N.App.p, G = N.levelGeom(p, 0), inside = p.rooms.filter((q) => (q.level || 0) === 0 && !N.isOutdoor(q) && q.pts.length > 2);
        const doors = G.openings.filter((o) => o.o.kind === 'door' && o.wall.ext).map((o) => {
          const a = o.wall.a, b = o.wall.b, len = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
          const c = [a[0] + u[0] * o.along, a[1] + u[1] * o.along];
          let n = [-u[1], u[0]];
          if (inside.some((q) => P(c[0] + n[0] * 40, c[1] + n[1] * 40, q.pts))) n = [-n[0], -n[1]];
          const room = inside.find((q) => P(c[0] - n[0] * 40, c[1] - n[1] * 40, q.pts));
          return { c, u, n, w: o.o.w || 90, type: room && room.type };
        });
        if (!doors.length) continue;
        const entr = doors.length === 1 ? doors : doors.filter((d) => /hall|corridor|entry/.test(d.type || ''));
        const before = new Set((p.site.objects || []).map((o) => o.id));
        N.Kiemas.open('paving');
        N.Kiemas.add('dk-out-deck');
        N.Kiemas.close();
        const ob = (N.App.p.site.objects || []).find((o) => !before.has(o.id) && o.kind === 'deck');
        out.n++;
        if (!ob) { out.none.push(id); continue; }
        const xs = ob.geom.pts.map((q) => q[0]), ys = ob.geom.pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        const cells = [];
        for (let x = x0 + 10; x < x1; x += 20) for (let y = y0 + 10; y < y1; y += 20) cells.push([x, y]);
        // įėjimo ruožas: durų plotis, 4 m į lauką
        if (entr.some((d) => cells.some(([x, y]) => { const t = (x - d.c[0]) * d.n[0] + (y - d.c[1]) * d.n[1], s = (x - d.c[0]) * d.u[0] + (y - d.c[1]) * d.u[1]; return t > 0 && t < 400 && Math.abs(s) < d.w / 2; }))) out.path.push(id);
        if (cells.some(([x, y]) => inside.some((q) => P(x, y, q.pts)))) out.rooms.push(id);
        const gap = Math.min(...G.walls.filter((w) => w.ext).map((w) => Math.min(...cells.map((c) => N.G.proj(w.a, w.b, c).d - (w.t || 30) / 2))));
        if (gap > 40) out.far.push(id + ' ' + Math.round(gap));
      } catch (e) { out.err.push(id + ': ' + e.message); }
    }
    return out;
  });
  R.chk(!r.words.length, `R17: kortelėse nėra vidinių užrašų (${r.words.length})`, 'EKRANAS', r.words.slice(0, 5).join(' | '));
  R.chk(r.n >= 20 && !r.err.length, `terasa pridėta ${r.n} šablonuose be klaidų`, 'EKRANAS', r.err.slice(0, 4).join(' | '));
  R.chk(!r.none.length, `terasa atsiranda sklype (${r.none.length} be jos)`, 'EKRANAS', r.none.slice(0, 6).join(', '));
  R.chk(!r.path.length, `R18: terasa neuždengia įėjimo nuo lauko durų (${r.path.length} iš ${r.n})`, 'EKRANAS', r.path.slice(0, 8).join(', '));
  R.chk(!r.rooms.length, `R18: terasa nelipa ant kambarių (${r.rooms.length})`, 'EKRANAS', r.rooms.slice(0, 6).join(', '));
  R.chk(!r.far.length, `R18: terasa priglausta prie namo (atskirai: ${r.far.length} iš ${r.n})`, 'EKRANAS', r.far.slice(0, 8).join(', '));
  R.summary();
  await A.close();
})().catch((e) => { console.log('EKRANAS-KIEMAS-RADINIAI: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
