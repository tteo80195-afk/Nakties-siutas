/* GRK-13. Kiekių pagrindimas (agentas B2): iš kur atsirado kiekvienos sąmatos eilutės kiekis.
   Duomenys – N.estimate eilučių laukas b = {f: formulė, el: [elementai]} (estimate.js), elementai:
     {k: 'room', id} · {k: 'opening', id} · {k: 'item', id} · {k: 'walls', li, ext: true|false} | {k: 'walls', li, bear: true}
     {k: 'level', li} (aukšto išorinis kontūras) · {k: 'roof'} · {k: 'site'}.
   Sąmatoje paspaudus eilutę – susiję elementai paryškinami plane (oranžiškai) ir 3D (N.App.v3.select({kind: 'many'})), rodoma formulė.
   Eksportas: PDF „Kiekių pagrindimas“ (N.QBasis.pdf) ir XLSX lapas „Pagrindimas“ (N.QBasis.sheetRows – xlsx.js).
   Kryžminė patikra: N.QBasis.crossCheck(p) – plano, sąmatos ir PDF patalpų plotai iš vieno šaltinio (N.Norms.netArea). */
(function () {
  const N = (window.N = window.N || {});
  const G = N.G;
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nf = (v, d = 2) => N.fmtN(v, d);
  const Q = (N.QBasis = {});

  /** Eilutės pagrindimas; eilutėms be b (fiksuoti kiekiai) – paaiškinimas pagal vienetą. */
  Q.basis = (p, l) => {
    if (l.b && l.b.f) return l.b;
    const u = l.unit || '';
    if (/kompl|vnt/.test(u) && l.qty <= 1) return { f: t('fiksuotas kiekis: 1 {u} visam namui (įkainis už komplektą)', { u }), el: [] };
    return { f: t('kiekis {q} {u} – tipinis visam namui (be atskiro skaičiavimo iš plano)', { q: nf(l.qty), u }), el: [] };
  };
  /** Elementų sąrašas → ką paryškinti: {rooms, openings, items, walls: [{li, a, b, t}], levels, roof, site, levelsUsed, sel3d}. */
  Q.resolve = (p, els) => {
    const R = { rooms: new Set(), openings: new Set(), items: new Set(), walls: [], pts: [], levels: new Set(), roof: false, site: false, levelsUsed: new Set(), sel3d: [] };
    const seenW = new Set();
    (els || []).forEach((e) => {
      if (!e) return;
      if (e.k === 'room') { const r = p.rooms.find((x) => x.id === e.id); if (r) { R.rooms.add(r.id); R.levelsUsed.add(r.level); } }
      else if (e.k === 'opening') { const o = p.openings.find((x) => x.id === e.id); if (o) { R.openings.add(o.id); R.levelsUsed.add(o.level); } }
      else if (e.k === 'item') { const it = p.items.find((x) => x.id === e.id); if (it) { R.items.add(it.id); R.levelsUsed.add(it.level); } }
      else if (e.k === 'walls') {
        N.levelGeom(p, e.li).walls.forEach((w) => {
          if (w.kind === 'fence' || seenW.has(w.id)) return;
          const ok = e.bear ? !w.ext && N.isBearingWall && N.isBearingWall(w) : e.ext ? w.ext : !w.ext && w.derived !== false;
          if (!ok) return;
          seenW.add(w.id); R.walls.push({ li: e.li, id: w.id, a: w.a, b: w.b, t: w.t });
        });
        R.levelsUsed.add(e.li);
      } else if (e.k === 'level') { R.levels.add(e.li); R.levelsUsed.add(e.li); }
      else if (e.k === 'seg') { R.walls.push({ li: e.li, id: e.wallId || null, a: e.a, b: e.b, t: e.t }); R.levelsUsed.add(e.li); } // GRK-14: sienos atkarpa
      else if (e.k === 'pt') { R.pts.push({ li: e.li, x: e.x, y: e.y }); R.levelsUsed.add(e.li); }
      else if (e.k === 'roof') R.roof = true;
      else if (e.k === 'site') R.site = true;
      else if (e.k === 'facade') R.facade = true; // fasado zonos (core/facade.js): be atskiro plano objekto, bet su formule
    });
    R.rooms.forEach((id) => R.sel3d.push({ kind: 'room', id }));
    R.openings.forEach((id) => R.sel3d.push({ kind: 'opening', id }));
    R.items.forEach((id) => R.sel3d.push({ kind: 'item', id }));
    R.walls.forEach((w) => { if (w.id && !R.sel3d.some((x) => x.id === w.id)) R.sel3d.push({ kind: 'wall', id: w.id }); });
    R.levels.forEach((li) => p.rooms.filter((r) => r.level === li && !N.isOutdoor(r)).forEach((r) => R.sel3d.push({ kind: 'room', id: r.id })));
    return R;
  };
  Q.count = (R) => R.rooms.size + R.openings.size + R.items.size + R.walls.length + R.pts.length + R.levels.size + (R.roof ? 1 : 0) + (R.site ? 1 : 0) + (R.facade ? 1 : 0);

  /* ---------- Plano sluoksnis ---------- */
  const COL = '#e8590c';
  Q.planOverlay = (p, li, s, app) => {
    const H = app && app._qbHi;
    if (!H || H.p !== p) return '';
    const R = H.R, px = (v) => (v / s).toFixed(2);
    let h = `<g class="qbhi" pointer-events="none">`;
    const poly = (pts, cls, extra) => `<polygon points="${pts.map((v) => v[0].toFixed(1) + ',' + v[1].toFixed(1)).join(' ')}" fill="${COL}" fill-opacity="${cls === 'f' ? 0.22 : 0}" stroke="${COL}" stroke-width="${px(cls === 'f' ? 2.5 : 3)}"${extra || ''}/>`;
    R.levels.forEach((l) => { if (l === li) N.levelPolys(p, l).forEach((q) => { h += poly(q, 'f'); }); });
    p.rooms.forEach((r) => { if (R.rooms.has(r.id) && r.level === li) h += poly(r.pts, 'f'); });
    R.walls.forEach((w) => { if (w.li === li) h += `<line x1="${w.a[0]}" y1="${w.a[1]}" x2="${w.b[0]}" y2="${w.b[1]}" stroke="${COL}" stroke-opacity="0.75" stroke-width="${Math.max(+px(6), (w.t || 20) * 1.1).toFixed(1)}" stroke-linecap="butt"/>`; });
    N.levelGeom(p, li).openings.forEach((x) => {
      if (!R.openings.has(x.o.id) || !x.wall) return;
      const L = G.dist(x.wall.a, x.wall.b) || 1, u = [(x.wall.b[0] - x.wall.a[0]) / L, (x.wall.b[1] - x.wall.a[1]) / L];
      const c = [x.wall.a[0] + u[0] * x.along, x.wall.a[1] + u[1] * x.along], hw = x.o.w / 2;
      h += `<line x1="${(c[0] - u[0] * hw).toFixed(1)}" y1="${(c[1] - u[1] * hw).toFixed(1)}" x2="${(c[0] + u[0] * hw).toFixed(1)}" y2="${(c[1] + u[1] * hw).toFixed(1)}" stroke="${COL}" stroke-width="${Math.max(+px(8), (x.wall.t || 20) + 16).toFixed(1)}" stroke-opacity="0.8"/>`;
    });
    p.items.forEach((it) => {
      if (!R.items.has(it.id) || it.level !== li) return;
      const d = N.itemDims(it), pts = G.itemPts ? G.itemPts(it, d.w, d.d) : null;
      if (pts) h += poly(pts, 'f');
    });
    if (R.roof && li === N.topLevel(p)) {
      const polys = N.RoofGeo && N.RoofGeo.mainPolys ? N.RoofGeo.mainPolys(p) : N.levelPolys(p, li);
      polys.forEach((q) => { h += poly(q, 'o', ` stroke-dasharray="${px(8)} ${px(5)}"`); });
    }
    if (R.site && N.sitePolygon) h += poly(N.sitePolygon(p), 'o', ` stroke-dasharray="${px(10)} ${px(6)}"`);
    R.pts.forEach((q) => { if (q.li === li) h += `<circle cx="${q.x}" cy="${q.y}" r="${px(14)}" fill="${COL}" fill-opacity="0.25" stroke="${COL}" stroke-width="${px(3)}"/><circle cx="${q.x}" cy="${q.y}" r="${px(3)}" fill="${COL}"/>`; });
    return h + '</g>';
  };

  /* ---------- Sąmatos skydelis ---------- */
  /** Eilučių grupės (kaip sąmatos skydelyje): raktas – etapas § kodas | pavadinimo pradžia. */
  Q.groupKey = (l) => l.stage + '§' + l.id + '|' + l.name.split(' – ')[0];
  Q.linesOf = (est, key) => est.lines.filter((l) => Q.groupKey(l) === key);
  Q.detailHTML = (app, key) => {
    const p = app.p, est = app.est ? app.est() : N.estimate(p), ls = Q.linesOf(est, key);
    if (!ls.length) return '';
    const els = [];
    ls.forEach((l) => els.push(...(Q.basis(p, l).el || [])));
    const R = Q.resolve(p, els), n = Q.count(R);
    const rows = ls.slice(0, 40).map((l) => `<li><b>${nf(l.qty)} ${esc(l.unit || '')}</b> ${esc(l.name.includes(' – ') ? l.name.split(' – ').slice(1).join(' – ') : '')}<br><span>${esc(Q.basis(p, l).f)}</span></li>`).join('');
    return `<section class="qbd" role="region" aria-label="${esc(t('Kiekių pagrindimas'))}"><p><b>${esc(t('Kiekio pagrindimas'))}</b> · ${esc(t('iš viso {q} {u}', { q: nf(ls.reduce((s, l) => s + l.qty, 0)), u: ls[0].unit || '' }))}${n ? ' · ' + esc(t('plane ir 3D paryškinta elementų: {n}', { n })) : ''}</p><ol>${rows}</ol>${ls.length > 40 ? `<p>… +${ls.length - 40}</p>` : ''}<div class="row"><button class="btn sm builder-only" data-qbx="pdf">${esc(t('Kiekių pagrindimas (PDF)'))}</button><button class="btn sm builder-only" data-act="xlsx">${esc(t('Excel su lapu „Pagrindimas“'))}</button><button class="btn sm" data-qb="">${esc(t('Užverti'))}</button></div></section>`;
  };
  /** Paryškinti elementus plane ir 3D (null – nuimti). */
  Q.highlight = (app, key) => {
    const p = app.p;
    if (!key) {
      app._qbHi = null;
      if (app.v3) app.v3.select(app.sel && app.sel.id ? app.sel : null);
      if (app.plan) app.plan.render();
      return null;
    }
    const est = app.est ? app.est() : N.estimate(p), els = [];
    Q.linesOf(est, key).forEach((l) => els.push(...(Q.basis(p, l).el || [])));
    const R = Q.resolve(p, els);
    app._qbHi = { p, key, R };
    // kitame aukšte esantys elementai – rodomas pirmas jų aukštas
    if (R.levelsUsed.size && !R.levelsUsed.has(app.level) && app.setLevel) app.setLevel([...R.levelsUsed].sort((a, b) => a - b)[0]);
    if (app.v3) app.v3.select(R.sel3d.length ? { kind: 'many', list: R.sel3d, color: COL } : null);
    if (app.plan) app.plan.render();
    return R;
  };
  /** Paryškinti bet kokius elementus (GRK-14 konstrukcijų radiniai ir pan.). */
  Q.highlightEls = (app, els, key) => {
    const p = app.p, R = Q.resolve(p, els);
    app._qbHi = { p, key: key || 'els', R };
    if (R.levelsUsed.size && !R.levelsUsed.has(app.level) && app.setLevel) app.setLevel([...R.levelsUsed].sort((a, b) => a - b)[0]);
    if (app.v3) app.v3.select(R.sel3d.length ? { kind: 'many', list: R.sel3d, color: COL } : null);
    if (app.plan) app.plan.render();
    return R;
  };
  Q.click = (app, b) => {
    const d = b.dataset;
    if (d.qb != null) {
      const key = d.qb && app.qbOpen !== d.qb ? d.qb : null;
      app.qbOpen = key;
      Q.highlight(app, key);
      app.renderPanel();
      return true;
    }
    if (d.qbx === 'pdf') { Q.exportPDF(app); return true; }
    return false;
  };

  /* ---------- Eksportas ---------- */
  const stageName = (s) => ((N.STAGES || []).find((x) => x.key === s) || {}).name || (N.GROUP_NAMES && N.GROUP_NAMES[s]) || s;
  /** Elementų aprašas tekstu (XLSX, PDF): patalpų pavadinimai, angų matmenys, sienos. */
  Q.describe = (p, els) => {
    const R = Q.resolve(p, els), out = [];
    if (R.rooms.size) out.push([...R.rooms].map((id) => { const r = p.rooms.find((x) => x.id === id); return r ? r.name || (N.ROOM_TYPES[r.type] || {}).name : id; }).join(', '));
    if (R.openings.size) { const os = p.openings.filter((o) => R.openings.has(o.id)); out.push(os.length === 1 ? `${os[0].kind === 'window' ? t('langas') : t('durys')} ${os[0].w}×${os[0].h}` : t('angos: {n}', { n: os.length })); }
    if (R.items.size) out.push(t('baldai, įranga: {n}', { n: R.items.size }));
    if (R.walls.length) { const by = {}; R.walls.forEach((w) => { by[w.li] = (by[w.li] || 0) + G.dist(w.a, w.b) / 100; }); out.push(Object.entries(by).map(([li, L]) => `${N.levelName(+li)}: ${t('sienos')} ${nf(L, 1)} m`).join('; ')); }
    if (R.levels.size) out.push([...R.levels].map((li) => N.levelName(li) + ' ' + t('kontūras')).join(', '));
    if (R.roof) out.push(t('stogas'));
    if (R.site) out.push(t('sklypas'));
    return out.join(' · ');
  };
  /** XLSX lapo eilutės: [antraštė, ...eilutės] (xlsx.js formatas: reikšmė arba {v, s}). */
  Q.sheetRows = (p, est) => {
    est = est || N.estimate(p);
    const rows = [[{ v: 'Etapas', s: 1 }, { v: 'Kodas', s: 1 }, { v: 'Darbas / medžiaga', s: 1 }, { v: 'Kiekis', s: 1 }, { v: 'Vnt.', s: 1 }, { v: 'Formulė (iš ko apskaičiuota)', s: 1 }, { v: 'Elementai plane', s: 1 }]];
    est.lines.forEach((l) => { const b = Q.basis(p, l); rows.push([stageName(l.stage), l.id, l.name, { v: l.qty, s: 4 }, l.unit, b.f, Q.describe(p, b.el)]); });
    rows.push([]);
    rows.push(['', '', 'Plotai – iš vieno šaltinio (N.Norms.netArea): plano užrašai, sąmata ir PDF sutampa. Medžiagų kiekiai su atraižomis – lape „Kiekiai“.']);
    return rows;
  };
  /** PDF „Kiekių pagrindimas“ (A4 gulsčias): kiekviena eilutė – kiekis, formulė, elementai. Grąžina Blob. */
  Q.pdfBlob = async (p) => {
    const L = N._pdfLib;
    await L.loadPdf();
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true });
    let FN = 'helvetica', lt = L.ascii;
    try { const f = await L.loadFont(); doc.addFileToVFS('WorkSans-Regular.ttf', f.reg); doc.addFont('WorkSans-Regular.ttf', 'WorkSans', 'normal'); doc.addFileToVFS('WorkSans-Bold.ttf', f.bold); doc.addFont('WorkSans-Bold.ttf', 'WorkSans', 'bold'); FN = 'WorkSans'; lt = L.uni; } catch (e) { console.warn('PDF šriftas', e); }
    const est = N.estimate(p), W = 297, M = 12;
    const setF = (sz, bold, col) => { doc.setFont(FN, bold ? 'bold' : 'normal'); doc.setFontSize(sz); doc.setTextColor(...(col || [17, 19, 23])); };
    const X = [M, M + 34, M + 104, M + 124, M + 136, M + 216], WD = [32, 68, 18, 10, 78, W - M - (M + 216)];
    let y = 0, pg = 0;
    const head = () => {
      if (pg) doc.addPage('a4', 'landscape');
      pg++;
      setF(15, true); doc.text(lt(t('Kiekių pagrindimas')), M, 16);
      setF(8.5, false, [93, 101, 115]); doc.text(lt(`${p.name || 'Mano namas'} · ${new Date().toLocaleDateString(N.LOCALE || 'lt-LT')} · ${t('naudingasis plotas')} ${nf(est.net, 2)} m² · ${t('lapas')} ${pg}`), M, 22);
      setF(7.5, true); ['Etapas, kodas', 'Darbas / medžiaga', 'Kiekis', 'Vnt.', 'Formulė (iš ko apskaičiuota)', 'Elementai plane'].forEach((h, i) => doc.text(lt(t(h)), X[i], 30));
      doc.setDrawColor(200, 204, 210); doc.line(M, 31.5, W - M, 31.5);
      y = 36;
    };
    head();
    est.lines.forEach((l) => {
      const b = Q.basis(p, l);
      setF(7, false);
      const cells = [[stageName(l.stage), l.id].join(' · '), l.name, nf(l.qty), l.unit || '', b.f, Q.describe(p, b.el)].map((c, i) => doc.splitTextToSize(lt(String(c)), WD[i]).slice(0, 4));
      const hh = Math.max(...cells.map((c) => c.length)) * 3 + 1.6;
      if (y + hh > 200) head();
      setF(7, false);
      cells.forEach((c, i) => doc.text(c, X[i], y));
      doc.setDrawColor(232, 234, 238); doc.line(M, y + hh - 2.6, W - M, y + hh - 2.6);
      y += hh;
    });
    if (y > 185) head();
    setF(7.5, false, [93, 101, 115]);
    doc.text(doc.splitTextToSize(lt(t('Plotai skaičiuojami iš vieno šaltinio – grynasis patalpų plotas (N.Norms.netArea): plano užrašai, sąmata ir šis dokumentas sutampa. Kiekiai – iš modelio, be atraižų; medžiagų kiekiai su atraižomis – Excel lape „Kiekiai“. Tai ne darbo projekto žiniaraštis – tikslinama rengiant techninį projektą.')), W - 2 * M), M, y + 4);
    return doc.output('blob');
  };
  Q.exportPDF = async (app) => {
    try {
      const blob = await Q.pdfBlob(app.p);
      const ok = await app.saveBlob(blob, app.fileBase() + ' – kiekių pagrindimas.pdf');
      app.toast(ok ? t('Kiekių pagrindimas atsisiųstas (PDF).') : t('Jei atsisiuntimas neprasidėjo, ši naršyklės vieta jo neleidžia.'));
    } catch (e) { console.error(e); app.toast(t('Kiekių pagrindimo PDF sukurti nepavyko.')); }
  };

  /* ---------- Kryžminė patikra: plano, sąmatos ir PDF plotai ---------- */
  /** Patalpų plotai trijose vietose: plano užrašas (N.Norms.roomArea, 0,1 m²), PDF patalpų žiniaraštis (tas pats, 0,01 m²) ir sąmatos
      grindų eilutė GRI-01 (grindų plotas = patalpos plotas + mansardos dalis žemiau 1,6 m, kuri įrengiama, bet neįskaičiuojama).
      Grąžina {rows: [{id, name, label, pdf, est, low, ok}], mism}. */
  Q.crossCheck = (p) => {
    const est = N.estimate(p), out = [], A = N.Norms.areas(p);
    p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3).forEach((r) => {
      const lv = A.levels.find((l) => l.li === r.level), ar = lv && lv.rooms.find((x) => x.id === r.id);
      const cnt = ar ? ar.area : N.roomNetArea(p, r), low = ar ? ar.low : 0;
      const l = est.lines.find((x) => x.id === 'GRI-01' && x.b && x.b.el.some((e) => e.k === 'room' && e.id === r.id));
      const label = Math.round(cnt * 10) / 10, pdf = Math.round(cnt * 100) / 100, e = l ? l.qty : null;
      const ok = e != null && Math.abs(e - (cnt + low)) < 0.051 && Math.abs(label - pdf) < 0.051;
      out.push({ id: r.id, name: r.name, label, pdf, est: e, low: Math.round(low * 100) / 100, ok });
    });
    return { rows: out, mism: out.filter((x) => !x.ok).length };
  };
})();
