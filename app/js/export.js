/* PDF eksportas: 3D vaizdas, aukštų planai, sąmata. jsPDF kraunamas tik prireikus. */
(function () {
  const N = (window.N = window.N || {});
  let loading = null;
  function loadPdf() {
    if (window.jspdf) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'vendor/jspdf.umd.min.js';
      s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
    return loading;
  }
  // jsPDF standartiniai šriftai nepalaiko lietuviškų raidžių – paverčiame lotyniškomis.
  const lt = (s) => String(s).replace(/[ąčęėįšųūžĄČĘĖĮŠŲŪŽ²×–—„“…]/g, (c) => ({ ą: 'a', č: 'c', ę: 'e', ė: 'e', į: 'i', š: 's', ų: 'u', ū: 'u', ž: 'z', Ą: 'A', Č: 'C', Ę: 'E', Ė: 'E', Į: 'I', Š: 'S', Ų: 'U', Ū: 'U', Ž: 'Z', '²': '2', '×': 'x', '–': '-', '—': '-', '„': '"', '“': '"', '…': '...' }[c]));

  function svgToPng(svgStr, w, h) {
    return new Promise((res) => {
      const img = new Image();
      const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const x = c.getContext('2d');
        x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
        x.drawImage(img, 0, 0, w, h);
        res(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => res(null);
      img.src = url;
    });
  }
  function toJpeg(src) {
    return new Promise((res) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        const x = c.getContext('2d');
        x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        x.drawImage(img, 0, 0);
        res(c.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => res(src);
      img.src = src;
    });
  }
  const CSS = `.room{stroke:none}.zone{opacity:.8}.we{fill:#1b1d22}.wi{fill:#4b505a}.cut{fill:#fff}.ol{fill:none;stroke:#424955;stroke-width:1.2}.lf{stroke-width:2.2}.oa{fill:none;stroke:#424955;stroke-width:1;stroke-dasharray:4 3}.og2{stroke:#4f9de0;stroke-width:1.4}.fs{fill:#fff;stroke:#424955;stroke-width:1}.fl2{fill:none;stroke:#424955;stroke-width:.8}.gl2{stroke:#4f9de0;stroke-width:2}.rug{fill:rgba(0,0,0,.04);stroke:#424955;stroke-width:.6;stroke-dasharray:3 2}.tree{fill:rgba(79,138,58,.3);stroke:#4f8a3a}.tree2{fill:rgba(79,138,58,.2)}.tl{stroke:#4f8a3a;stroke-width:.6}.roofs{fill:rgba(90,90,90,.1);stroke:#424955}.el{fill:#fff;stroke:#ff5a1f}.elw{stroke:#ff5a1f}.lt{fill:rgba(255,200,60,.25);stroke:#c99a1c}.arr{fill:none;stroke:#111;stroke-width:1.2}.void rect{fill:none;stroke:#424955;stroke-dasharray:6 4}.void line{stroke:#424955;stroke-dasharray:6 4}.lb{text-anchor:middle;font-family:Helvetica,Arial,sans-serif;fill:#111317}.mu2{fill:#5d6573}.ghost{display:none}.orph{fill:#d4351c}`;

  N.exportPDF = async (p, view3d) => {
    await loadPdf();
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
    const W = 297, H = 210;
    const est = N.estimate(p);
    // 1 psl.
    doc.setFillColor(35, 64, 255); doc.rect(0, 0, W, 26, 'F');
    doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(20);
    doc.text(lt(p.name || 'Mano namas'), 14, 17);
    doc.setFontSize(10); doc.setFont('helvetica', 'normal');
    doc.text(lt('Namo konfigūratorius · ' + new Date().toLocaleDateString(N.LOCALE)), W - 14, 17, { align: 'right' });
    let shot = null;
    // fotorealistinė vizualizacija (jei sukurta) – viršelyje, kitaip 3D momentinė nuotrauka
    const renders = (N.App && N.App.p === p && N.App.renders) || [];
    const cover = renders[0];
    if (cover && cover.w && cover.h) {
      const ch = Math.min(105, (168 * cover.h) / cover.w), cw = (ch * cover.w) / cover.h;
      doc.addImage(cover.url, 'JPEG', 14 + (168 - cw) / 2, 34 + (105 - ch) / 2, cw, ch, undefined, 'FAST');
    } else {
      try { shot = view3d && view3d.snapshot(1600, 1000); } catch (e) {}
      if (shot) shot = await toJpeg(shot);
      if (shot) doc.addImage(shot, 'JPEG', 14, 34, 168, 105, undefined, 'FAST');
    }
    doc.setTextColor(17, 19, 23);
    const kx = 192;
    const kpi = [
      ['Bendras plotas', N.fmtN(est.gross, 1) + ' m2'],
      ['Naudingas plotas', N.fmtN(est.net, 1) + ' m2'],
      ['Aukštai', String(N.groundLevels(p).length) + (p.levels.some((l) => l.idx < 0) ? ' + rūsys' : '')],
      ['Statybų kaina', N.fmtT(est.total)],
      ['1 m2 kaina', N.fmtT(est.total / Math.max(1, est.net))],
      ['Statybos trukmė', est.stages.reduce((s, x) => s + x.days, 0) + ' d. d.'],
    ];
    kpi.forEach(([a, b], i) => {
      const y = 40 + i * 17;
      doc.setFontSize(9); doc.setTextColor(93, 101, 115); doc.text(lt(a), kx, y);
      doc.setFontSize(16); doc.setTextColor(17, 19, 23); doc.setFont('helvetica', 'bold'); doc.text(lt(b), kx, y + 7); doc.setFont('helvetica', 'normal');
    });
    doc.setFontSize(9); doc.setTextColor(93, 101, 115);
    doc.text(lt('1 tereris (T) atitinka 1 € rinkos kainos. ' + (est.estShare > 0.05 ? 'Dalis kainų preliminarios.' : '')), 14, 150);
    const R = N.ROOF_TYPES[p.roof.type];
    const fac = N.MAT[p.exterior.facade];
    doc.text(lt(`Stogas: ${R ? R.name : ''}, ${p.roof.pitch}°. Fasadas: ${fac ? fac.name : ''}.`), 14, 156);
    // vizualizacijos (photo.js: N.App.renders) – po vieną per puslapį
    renders.forEach((rd, i) => {
      if (!rd.w || !rd.h) return;
      doc.addPage();
      doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23);
      doc.text(lt('Vizualizacija' + (renders.length > 1 ? ' ' + (i + 1) : '') + (rd.label && rd.label !== 'Vizualizacija' ? ' – ' + rd.label : '')), 14, 16);
      const bw = W - 28, bh = H - 34;
      const k = Math.min(bw / rd.w, bh / rd.h);
      doc.addImage(rd.url, 'JPEG', 14 + (bw - rd.w * k) / 2, 24 + (bh - rd.h * k) / 2, rd.w * k, rd.h * k, undefined, 'FAST');
    });
    // planai
    const levels = p.levels.map((l) => l.idx).filter((i) => p.rooms.some((r) => r.level === i)).sort((a, b) => a - b);
    for (const li of levels) {
      doc.addPage();
      doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23);
      doc.text(lt(N.levelName(li)), 14, 16);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(93, 101, 115);
      const rooms = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r));
      const area = rooms.reduce((s, r) => s + N.roomNetArea(p, r), 0);
      doc.text(lt(`Naudingas plotas ${N.fmtN(area, 1)} m², lubų aukštis ${N.getLevel(p, li).height} cm`), 14, 22);
      const pts = [];
      (rooms.length ? rooms : p.rooms.filter((r) => r.level === li)).forEach((r) => r.pts.forEach((v) => pts.push(v)));
      const bb = N.G.bbox(pts);
      const pad = 260;
      const vbW = bb.w + 2 * pad, vbH = bb.h + 2 * pad;
      const boxW = 200, boxH = 175;
      const k = Math.min(boxW / vbW, boxH / vbH);
      const pxW = Math.round(vbW * k * 6), pxH = Math.round(vbH * k * 6);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bb.x0 - pad} ${bb.y0 - pad} ${vbW} ${vbH}" width="${pxW}" height="${pxH}"><style>${CSS}</style>${N.drawLevel(p, li, { scale: (pxW / vbW) * 0.9 })}</svg>`;
      const png = await svgToPng(svg, pxW, pxH);
      if (png) doc.addImage(png, 'JPEG', 14, 28, vbW * k, vbH * k, undefined, 'FAST');
      // kambarių sąrašas
      let y = 34;
      doc.setFontSize(10); doc.setTextColor(17, 19, 23);
      rooms.forEach((r) => {
        if (y > 196) return;
        const T = N.ROOM_TYPES[r.type] || {};
        doc.text(lt(r.name || T.name || ''), 222, y);
        doc.text(lt(N.fmtN(N.roomNetArea(p, r), 1) + ' m²'), W - 14, y, { align: 'right' });
        y += 6;
      });
    }
    // fasadai ir pjūviai (drawings.js)
    if (N.Drawings && levels.some((li) => N.levelPolys(p, li).length)) {
      const D = N.Drawings, PXMM = 5.5;
      const fitS = (kind, arg, bw, bh) => {
        for (const S of [50, 100, 150, 200, 250, 300, 400]) {
          const r = D.contentSVG(p, kind, arg, { S, pxPerCm: 1, padMm: 1 });
          if ((r.w * 10) / S <= bw && (r.h * 10) / S <= bh) return S;
        }
        return 400;
      };
      const place = async (kind, arg, S, x, y, bw, bh, title) => {
        const r = D.contentSVG(p, kind, arg, { S, pxPerCm: (10 / S) * PXMM, padMm: 1 });
        const iw = r.w / PXMM, ih = r.h / PXMM;
        const png = await svgToPng(r.svg, r.w, r.h);
        doc.setFontSize(11); doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23);
        doc.text(lt(title), x, y + 4);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(93, 101, 115);
        doc.text(lt('M 1:' + S), x + bw, y + 4, { align: 'right' });
        if (png) doc.addImage(png, 'JPEG', x + (bw - iw) / 2, y + 7 + (bh - ih) / 2, iw, ih, undefined, 'FAST');
      };
      const head = (t) => {
        doc.addPage();
        doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23);
        doc.text(lt(t), 14, 16);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(93, 101, 115);
        doc.text(lt('Matmenys milimetrais, aukščiai metrais nuo ±0,000 (1 aukšto grindų).'), 14, 22);
      };
      try {
        const bw = W - 28, bh = 81;
        for (const pair of [['S', 'N'], ['E', 'W']]) {
          const S = Math.max(...pair.map((sd) => fitS('elev', sd, bw, bh)));
          head('Fasadai');
          await place('elev', pair[0], S, 14, 25, bw, bh, D.sideName(pair[0]));
          await place('elev', pair[1], S, 14, 25 + bh + 9, bw, bh, D.sideName(pair[1]));
        }
        for (const sec of D.sectionsFor(p)) {
          const sh = H - 40;
          const S = fitS('sect', sec, bw, sh);
          head('Pjūvis ' + sec.name + '–' + sec.name);
          await place('sect', sec, S, 14, 26, bw, sh, 'Pjūvis ' + sec.name + '–' + sec.name + (sec.axis === 'x' ? ' (žiūrima į šiaurę)' : ' (žiūrima į vakarus)'));
        }
      } catch (e) { console.error('Brėžiniai PDF', e); }
    }
    // sąmata
    doc.addPage();
    doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23);
    doc.text(lt('Sąmata'), 14, 16);
    doc.setFont('helvetica', 'normal');
    let y = 26;
    const row = (a, b, c, bold) => {
      if (y > 200) { doc.addPage(); y = 16; }
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.text(lt(a), 14, y); if (c) doc.text(lt(c), 200, y, { align: 'right' }); doc.text(lt(b), W - 14, y, { align: 'right' });
      y += bold ? 7 : 5;
    };
    doc.setFontSize(9);
    est.stages.forEach((st) => {
      doc.setFontSize(11); row(st.name, N.fmtT(st.cost), st.days + ' d. d.', true); doc.setFontSize(8.5);
      const agg = {};
      st.lines.forEach((l) => { const k2 = l.id + '|' + l.name.split(' – ')[0]; if (!agg[k2]) agg[k2] = { name: l.name.split(' – ')[0], q: 0, u: l.unit, t: 0 }; agg[k2].q += l.qty; agg[k2].t += l.t; });
      Object.values(agg).sort((a, b) => b.t - a.t).forEach((a) => row('   ' + a.name, N.fmtT(a.t), N.fmtN(a.q, 1) + ' ' + (a.u || '')));
      y += 2;
    });
    doc.setFontSize(12); row('Iš viso', N.fmtT(est.total), '', true);
    // plotai, energija ir normos
    if (N.Norms) { try { N.Norms.pdfPage(doc, p, lt); } catch (e) { console.warn('normų puslapis', e); } }
    // inžinerinių sistemų planai ir kiekiai
    if (N.Eng && N.Eng.pdfPages) { try { await N.Eng.pdfPages(doc, p, lt); } catch (e) { console.warn('inžinerijos lapai', e); } }
    return doc.output('blob');
  };
})();
