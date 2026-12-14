(() => {
  // Nepriklausomas „rankinis“ skaičiavimas: patalpos stačiakampis (a − t1/2 − t2/2)(b − t3/2 − t4/2) arba 2 cm tinklelis;
  // sienos tipas (išorinė/vidinė) nustatomas savarankiškai: ar už kraštinės yra kita patalpa. Žema dalis – tiesiogiai pagal ceilAt kas 2 cm.
  const p = N.App.p, G = N.G, S = p.settings;
  const indoor = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3);
  const cls = (r) => N.Norms.classOf(r);
  const tot = { gyv: 0, pag: 0, neg: 0, low: 0 };
  const I = N.Attic && N.Attic.info(p);
  let rect = 0, ras = 0;
  indoor.forEach((r) => {
    const n = r.pts.length;
    const th = r.pts.map((A, i) => {
      const B = r.pts[(i + 1) % n], m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], L = G.dist(A, B) || 1;
      let nx = -(B[1] - A[1]) / L, ny = (B[0] - A[0]) / L;
      if (G.inPoly([m[0] + nx, m[1] + ny], r.pts)) { nx = -nx; ny = -ny; }
      const out = [m[0] + nx * 30, m[1] + ny * 30];
      const other = p.rooms.some((q) => q !== r && q.level === r.level && !N.isOutdoor(q) && G.inPoly(out, q.pts));
      return other ? S.intWall : S.extWall;
    });
    const b = G.bbox(r.pts);
    const isRect = n === 4 && Math.abs(G.absArea(r.pts) - b.w * b.h) < 1;
    let net;
    const inside = (x, y) => {
      if (!G.inPoly([x, y], r.pts)) return false;
      for (let i = 0; i < n; i++) if (G.proj(r.pts[i], r.pts[(i + 1) % n], [x, y]).d < th[i] / 2) return false;
      return true;
    };
    if (isRect) {
      const tx = th.filter((t, i) => { const A = r.pts[i], B = r.pts[(i + 1) % n]; return Math.abs(A[0] - B[0]) < 0.5; }); // vertikalios kraštinės
      const ty = th.filter((t, i) => { const A = r.pts[i], B = r.pts[(i + 1) % n]; return Math.abs(A[1] - B[1]) < 0.5; });
      net = (b.w - tx[0] / 2 - tx[1] / 2) * (b.h - ty[0] / 2 - ty[1] / 2) / 1e4; rect++;
    } else {
      let c = 0; for (let x = b.x0 + 1; x < b.x1; x += 2) for (let y = b.y0 + 1; y < b.y1; y += 2) if (inside(x, y)) c++;
      net = (c * 4) / 1e4; ras++;
    }
    // laiptų anga perdangoje (laiptai iš žemesnio aukšto) į plotą neįskaičiuojama (SCN-04)
    (p.items || []).forEach((it) => { if ((it.level || 0) === r.level - 1 && (N.ITEMS[it.cat] || {}).stairs && G.inPoly([it.x, it.y], r.pts)) { const dm = N.itemDims(it); net -= (dm.w * dm.d) / 1e4; } });
    let low = 0, nr = null;
    if (isRect) {
      // grynasis stačiakampis: kiekviena kraštinė pastumta per pusę savo sienos
      let X0 = b.x0, X1 = b.x1, Y0 = b.y0, Y1 = b.y1;
      r.pts.forEach((A, i) => { const B = r.pts[(i + 1) % n], t = th[i] / 2;
        if (Math.abs(A[0] - B[0]) < 0.5) { if (Math.abs(A[0] - b.x0) < 0.5) X0 = b.x0 + t; else X1 = b.x1 - t; }
        else { if (Math.abs(A[1] - b.y0) < 0.5) Y0 = b.y0 + t; else Y1 = b.y1 - t; } });
      nr = { X0, X1, Y0, Y1 };
    }
    const gableX = I && I.rects.length === 1 && I.rects[0].axis === 'x';
    if (I && I.li === r.level && nr && gableX) {
      // ranka: stogas iš plokštumų, todėl aukštoji dalis (h ≥ 1,6 m) – stačiakampis, kurio kraštines randame dalijimu pusiau
      // išilgai namo ašių; žema dalis = grynasis kambario plotas − jo sankirta su aukštuoju stačiakampiu
      const A0 = I.rects[0].A, xc = (A0.al0 + A0.al1) / 2, yc = (A0.ac0 + A0.ac1) / 2;
      const hy = (y) => N.Attic.ceilAt(p, xc, y) - 160, hx = (x) => N.Attic.ceilAt(p, x, yc) - 160;
      const cross = (h, a, c) => { if (h(a) >= 0) return a; for (let k = 0; k < 60; k++) { const m = (a + c) / 2; if (h(m) < 0) a = m; else c = m; } return (a + c) / 2; };
      const e = S.extWall / 2;
      const ya0 = cross(hy, A0.ac0 + e + 0.01, yc), ya1 = cross((y) => hy(y), A0.ac1 - e - 0.01, yc);
      const xa0 = cross(hx, A0.al0 + e + 0.01, xc), xa1 = cross(hx, A0.al1 - e - 0.01, xc);
      const ix = Math.max(0, Math.min(nr.X1, xa1) - Math.max(nr.X0, xa0)), iy = Math.max(0, Math.min(nr.Y1, ya1) - Math.max(nr.Y0, ya0));
      low = ((nr.X1 - nr.X0) * (nr.Y1 - nr.Y0) - ix * iy) / 1e4;
    } else if (I && I.li === r.level) {
      let c = 0;
      for (let x = b.x0 + 1; x < b.x1; x += 2) for (let y = b.y0 + 1; y < b.y1; y += 2) if (inside(x, y) && N.Attic.ceilAt(p, x, y) < 160) c++;
      low = (c * 4) / 1e4;
    }
    tot[cls(r)] += net - low; tot.low += low;
  });
  const A = N.Norms.areas(p);
  const pct = (a, b) => (b ? ((a - b) / b) * 100 : 0);
  const row = (k, our, hand) => ({ k, our: +our.toFixed(2), hand: +hand.toFixed(2), d: +pct(our, hand).toFixed(3) });
  return JSON.stringify({ rect, ras, rows: [
    row('gyvenamasis', A.gyv, tot.gyv), row('pagalbinis', A.pag, tot.pag), row('naudingasis', A.naud, tot.gyv + tot.pag),
    row('bendrasis', A.bend, tot.gyv + tot.pag + tot.neg), row('neiskaiciuota', A.excluded, tot.low)] });
})()
