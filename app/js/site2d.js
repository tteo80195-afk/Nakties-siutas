/* V2-E8 / Modulis B (agentas S4): laisvi aplinkos objektai (core/site.js, p.site.objects be ref) plane – tas pats šaltinis kaip sąmata, 3D ir PP sklypo planas;
   skydelis „Sklypo sodas ir vanduo“ (laiko slankiklis 0–20 m., sezonas, kiekiai, vandens nubėgimas su „Pataisyti“) ir vandens sluoksnis plane.
   Susieti v1 objektai (tvora, lauko zonos, lauko daiktai) plane jau piešiami įprastai – čia nedubliuojami.
   N.Site2D.svg(p, s) → SVG fragmentas (plano cm); planas jį prideda po kiekvieno perpiešimo pirmame antžeminiame aukšte. */
(function () {
  const N = window.N, P2 = N.Plan2D && N.Plan2D.prototype;
  if (!N.Core || !N.Core.site) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const FILL = { lawn: '#cfe8bf', bed: '#e7d3b5', paving: '#dcd7cd', deck: '#e9d4b2', pool: '#bfe3f5', pond: '#7fc4e8' };
  const pts = (a) => a.map((v) => v[0] + ',' + v[1]).join(' ');
  /** Aplinkos kiekiai – iš bendro D (core/derive.js D.site), jei jis yra; kitaip tiesiai iš core/site.js. */
  const siteD = (p) => { try { const D = N.Core.derive ? N.Core.derive(p) : null; if (D && D.site) return D.site; } catch (e) { /* be derive */ } return N.Core.site.derive(p); };
  function svg(p, s) {
    const D = siteD(p), w = 1.2 / (s || 1);
    let h = '';
    D.objs.filter((o) => !o.linked).forEach((o) => {
      const P = o.geom.pts, q = o.q || {}, t = esc((N.Core.site.KINDS[o.kind] || {}).name || o.kind);
      if (o.geom.t === 'polygon') h += `<polygon data-site="${esc(o.id)}" points="${pts(P)}" fill="${FILL[o.kind] || '#eee'}" fill-opacity=".75" stroke="#6b7280" stroke-width="${w}"><title>${t} ${N.fmtN ? N.fmtN(q.area || 0, 1) : q.area} m²</title></polygon>`;
      else if (o.geom.t === 'line') {
        if (o.kind === 'path') { // L (sodas): takas – juosta, kurios plotis = cfg.w, spalva – dangos
          const pc = ((N.MAT || {})[o.cfg.mat] || {}).color || '#cfc9bd';
          h += `<polyline data-site="${esc(o.id)}" points="${pts(P)}" fill="none" stroke="#8d877b" stroke-opacity=".55" stroke-width="${(o.cfg.w || 100) + 8}" stroke-linecap="round" stroke-linejoin="round"/><polyline data-site="${esc(o.id)}" points="${pts(P)}" fill="none" stroke="${pc}" stroke-width="${o.cfg.w || 100}" stroke-linecap="round" stroke-linejoin="round"><title>${t} ${N.fmtN ? N.fmtN(q.len || 0, 1) : q.len} m × ${N.fmtN ? N.fmtN(q.width || 0, 1) : q.width} m</title></polyline>`;
          return;
        }
        const col = o.kind === 'hedge' ? '#4f7a3a' : o.kind === 'wall' ? '#5d4037' : '#37474f', sw = o.kind === 'hedge' ? 50 : o.kind === 'wall' ? 20 : 4;
        h += `<polyline data-site="${esc(o.id)}" points="${pts(o.geom.closed ? P.concat([P[0]]) : P)}" fill="none" stroke="${col}" stroke-opacity="${o.kind === 'hedge' ? 0.6 : 1}" stroke-width="${sw}"${o.kind === 'fence' ? ` stroke-dasharray="${30} ${12}"` : ''}><title>${t}</title></polyline>`;
        if (o.kind === 'fence') (q.postsAt || []).forEach((v) => (h += `<circle cx="${v[0]}" cy="${v[1]}" r="${Math.max(6, 3 / (s || 1))}" fill="#37474f"/>`));
      } else {
        const v = P[0], c = (N.ITEMS || {})[o.cfg.cat] || {}, r = o.kind === 'plant' ? Math.max(30, N.Core.site.plantDims(p, o).w / 2) : 20; // laja pagal rodomus metus
        h += `<circle data-site="${esc(o.id)}" cx="${v[0]}" cy="${v[1]}" r="${r}" fill="${o.kind === 'plant' ? '#9fcf8a' : o.kind === 'light' ? '#ffd54f' : '#cfd8dc'}" fill-opacity=".8" stroke="#4b5563" stroke-width="${w}"><title>${esc(c.name || t)}</title></circle>`;
      }
    });
    // pažymėtas laisvas objektas: kontūras ir viršūnių rankenėlės (redagavimas – tempti, Delete – trinti)
    const sel = N.App && N.App.sel && N.App.sel.kind === 'siteobj' && N.App.p === p ? D.objs.find((o) => o.id === N.App.sel.id && !o.linked) : null;
    if (sel) {
      const P = sel.geom.pts, sc = s || 1;
      if (sel.geom.t === 'point') h += `<circle cx="${P[0][0]}" cy="${P[0][1]}" r="${Math.max(30, sel.kind === 'plant' ? N.Core.site.plantDims(p, sel).w / 2 : 20) + 6 / sc}" fill="none" stroke="#2d7ff9" stroke-width="${2.5 / sc}"/>`;
      else h += `<polyline points="${pts(sel.geom.t === 'polygon' || sel.geom.closed ? P.concat([P[0]]) : P)}" fill="none" stroke="#2d7ff9" stroke-width="${2.5 / sc}"/>` + P.map((v) => `<rect x="${v[0] - 5 / sc}" y="${v[1] - 5 / sc}" width="${10 / sc}" height="${10 / sc}" fill="#fff" stroke="#2d7ff9" stroke-width="${2 / sc}"/>`).join('');
    }
    return h ? `<g class="site-objs" pointer-events="none">${h}</g>` : '';
  }
  /* ---------- Vanduo plane (Modulis B): nubėgimo rodyklės, balos, srautas į pamatą ---------- */
  const W = { key: null, res: null };
  const waterOf = (p) => {
    const k = (p._rev || 0) + '|' + JSON.stringify((p.site && p.site.time) || {}) + '|' + (p.rooms || []).length;
    if (W.key !== k || W.p !== p) { W.key = k; W.p = p; W.res = N.Core.site.water(p); }
    return W.res;
  };
  function waterSvg(p, s) {
    const R = waterOf(p), w = 1 / (s || 1);
    let h = '';
    R.arrows.forEach((a) => { h += `<line x1="${a.a[0]}" y1="${a.a[1]}" x2="${a.b[0]}" y2="${a.b[1]}" stroke="#1565c0" stroke-width="${1.4 * w}" marker-end="url(#site-arr)" opacity=".75"/>`; });
    R.ponds.forEach((pd) => { h += `<circle cx="${pd.x}" cy="${pd.y}" r="${Math.max(40, Math.sqrt(pd.area) * 60)}" fill="#42a5f5" fill-opacity=".35" stroke="#0d47a1" stroke-width="${2 * w}"><title>${esc(N.t ? N.t('Galima bala') : 'Galima bala')}</title></circle>`; });
    R.findings.filter((f) => f.code === 'foundation').forEach((f) => { h += `<circle cx="${f.at[0]}" cy="${f.at[1]}" r="${12 * w}" fill="#c62828"><title>${esc(f.text)}</title></circle>`; });
    R.downpipes.forEach((d) => { h += `<rect x="${d.x - 6 * w}" y="${d.y - 6 * w}" width="${12 * w}" height="${12 * w}" fill="#455a64"><title>lietvamzdis</title></rect>`; });
    return `<g class="site-water" pointer-events="none"><defs><marker id="site-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1565c0"/></marker></defs>${h}</g>`;
  }

  /* ---------- Skydelis „Sklypo sodas ir vanduo“ (Išorė ir aplinka → Sklypas) ---------- */
  const nf = (v, d = 1) => (N.fmtN ? N.fmtN(v, d) : (+v).toFixed(d));
  const YEARS = [[null, 'Kaip nubraižyta'], [0, 'Sodinimas'], [3, '3 m.'], [5, '5 m.'], [10, '10 m.'], [20, '20 m.']];
  const SEASONS = [['spring', 'Pavasaris'], ['summer', 'Vasara'], ['autumn', 'Ruduo'], ['winter', 'Žiema']];
  function panel(app) {
    const p = app.p, S = N.Core.site, y = S.yearOf(p), se = S.seasonOf(p);
    let h = `<div class="site-garden"><h2>Sklypo sodas ir vanduo</h2><p class="mu">Augalai auga per 0–20 metų (3D, planas, šešėliai ir saulės valandos), vanduo teka pagal reljefą.</p>`;
    h += `<div class="chips">${YEARS.map(([v, t]) => `<button class="chip${y === v ? ' on' : ''}" data-sitey="${v == null ? '' : v}">${esc(t)}</button>`).join('')}</div>`;
    h += `<div class="chips">${SEASONS.map(([v, t]) => `<button class="chip${se === v ? ' on' : ''}" data-sites="${v}">${esc(t)}</button>`).join('')}</div>`;
    const D = siteD(p), Q = {};
    D.objs.forEach((o) => { const q = o.q || {}; if (o.kind === 'fence') { Q.fence = (Q.fence || 0) + (q.fence || 0); Q.posts = (Q.posts || 0) + (q.posts || 0); } if (o.kind === 'paving') { Q.pav = (Q.pav || 0) + (q.area || 0); Q.base = (Q.base || 0) + (q.gravel || 0) + (q.sand || 0); } if (o.kind === 'lawn') Q.lawn = (Q.lawn || 0) + (q.area || 0); if (o.kind === 'plant') Q.plants = (Q.plants || 0) + 1; });
    const cost = D.lines.reduce((t, l) => { const pr = N.PRICES[l.code]; return t + (pr ? (pr.m + pr.d) * (l.mult || 1) * l.qty : 0); }, 0);
    h += `<p class="mu">Kiekiai: tvora ${nf(Q.fence || 0)} m (${Q.posts || 0} stulpų), dangos ${nf(Q.pav || 0)} m² (pagrindas ${nf(Q.base || 0)} m³), veja ${nf(Q.lawn || 0, 0)} m², augalų ${Q.plants || 0}. Aplinka sąmatoje ≈ ${N.fmtT ? N.fmtT(cost) : Math.round(cost)}.</p>`;
    // GRK-27: augalų įspėjimai (brandi laja prie namo / ribos, šaknys prie pamato)
    const PF = S.plantFindings ? S.plantFindings(p) : [];
    if (PF.length) h += `<ul class="site-wf site-pf">${PF.slice(0, 6).map((f, i) => `<li><b>${esc(f.text)}</b> <button class="btn sm" data-siteplant="${i}">Pataisyti: perkelti toliau</button></li>`).join('')}</ul>${PF.length > 6 ? `<p class="mu">Ir dar ${PF.length - 6}.</p>` : ''}`;
    { const SL = N.Core.site.shopping(p, D); h += `<p class="mu site-shop-sum">Pirkinių sąrašas: medžiagos ${money(SL.materials)}, su darbu ${money(SL.total)}${SL.missing.length ? ` · <b class="site-miss">trūksta kainos: ${SL.missing.length}</b>` : ''}.</p>`; }
    h += `<div class="row"><button class="btn sm" data-siteshop="1">${app.siteShop ? 'Slėpti pirkinių sąrašą' : 'Pirkinių sąrašas'}</button></div>`;
    if (app.siteShop) h += shopHTML(app);
    h += `<label class="f"><span><input type="checkbox" id="f-sitewater" ${app.siteWater ? 'checked' : ''}> Rodyti vandens nubėgimą ir balas</span></label>`;
    if (app.siteWater) {
      const R = waterOf(p);
      h += R.findings.length ? `<ul class="site-wf">${R.findings.slice(0, 6).map((f, i) => `<li><b>${esc(f.text)}</b><br><span class="mu">Galima: ${esc(f.fixes.join(', '))}</span> <button class="btn sm" data-sitefix="${i}">Pataisyti: lietaus talpa</button></li>`).join('')}</ul>` : `<p class="mu">Balų ir srauto į pamatą nerasta.</p>`;
      h += `<table class="atab sm"><thead><tr><th>Paviršius</th><th>A, m²</th><th>C</th><th>Q, l/s</th></tr></thead><tbody>${R.catchments.slice(0, 10).map((c) => `<tr><td>${esc(c.name || c.kind)}</td><td>${nf(c.A)}</td><td>${nf(c.C, 2)}</td><td>${nf(c.Q, 2)}</td></tr>`).join('')}</tbody></table>`;
      h += `<p class="mu">Q = C × i × A, i = ${R.i} l/(s·ha) (projektinis lietus – prielaida, tikslinama); iš viso ${nf(R.Qtotal, 2)} l/s. Lietvamzdžiai: ${R.downpipes.length} (${R.downpipesFrom === 'facade' ? 'iš fasado modulio' : 'namo kampuose – prielaida'}).</p>`;
    }
    return h + '</div>';
  }
  /* ---------- GRK-27: aplinkos pirkinių sąrašas (kiekiai – N.Core.site.derive, kainos – lapai „Aplinka“ ir „Augalų augimas“) ---------- */
  const money = (v) => (N.fmtT ? N.fmtT(v) : Math.round(v) + ' €');
  const shopOf = (app) => N.Core.site.shopping(app.p, siteD(app.p));
  function shopHTML(app) {
    const L = shopOf(app);
    let h = `<div class="site-shop"><p class="mu">Kiekiai – tie patys kaip sąmatoje; pirkimo vienetai – prielaida, tikslinama. Medžiagos ${money(L.materials)}, su darbu ${money(L.total)}.${L.missing.length ? ` <b class="site-miss">Trūksta kainos: ${L.missing.length}</b>` : ''}</p>`;
    L.groups.forEach((g) => {
      h += `<table class="atab sm site-shop-t"><thead><tr><th>${esc(g.cat)}</th><th>Pirkti</th><th>Šaltinis</th><th>€</th></tr></thead><tbody>${g.rows.map((r) => `<tr${r.missing ? ' class="miss"' : ''}><td>${esc(r.name)}${r.note ? `<br><span class="mu">${esc(r.note)}</span>` : ''}</td><td>${esc(String(N.fmtN ? N.fmtN(r.buy, r.buy % 1 ? 1 : 0) : r.buy))} ${esc(r.buyUnit)}</td><td>${esc(r.shop)}</td><td>${r.missing ? `<b class="site-miss">Trūksta kainos</b>${r.cost ? `<br><span class="mu">≈ ${money(r.cost)}</span>` : ''}` : r.incl ? '—' : money(r.cost)}</td></tr>`).join('')}</tbody></table>`;
    });
    h += `<div class="row"><button class="btn sm" data-siteexp="csv">CSV</button><button class="btn sm" data-siteexp="xlsx">Excel</button><button class="btn sm" data-siteexp="pdf">PDF</button></div></div>`;
    return h;
  }
  const HEAD = ['Grupė', 'Kodas', 'Prekė', 'Kiekis sąmatoje', 'Vnt.', 'Pirkti', 'Pirkimo vnt.', 'Šaltinis', 'Data', 'Medžiagos €', 'Darbas €', 'Iš viso €', 'Pastaba'];
  const rowsOf = (L) => L.groups.flatMap((g) => g.rows.map((r) => [g.cat, r.code, r.name, r.qty, r.unit, r.buy, r.buyUnit, r.shop, r.date, r.incl ? 0 : Math.round(r.m * 100) / 100, r.incl ? 0 : Math.round(r.d * 100) / 100, r.incl ? 0 : Math.round(r.cost * 100) / 100, r.missing ? 'Trūksta kainos' + (r.note ? '; ' + r.note : '') : r.note]));
  function shopCSV(L) {
    const q = (v) => { const t = typeof v === 'number' ? String(v).replace('.', ',') : String(v == null ? '' : v); return /[;"\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
    return '﻿' + [HEAD].concat(rowsOf(L), [[], ['Iš viso', '', '', '', '', '', '', '', '', Math.round(L.materials * 100) / 100, Math.round((L.total - L.materials) * 100) / 100, Math.round(L.total * 100) / 100, L.missing.length ? 'Trūksta kainos: ' + L.missing.length : '']]).map((r) => r.map(q).join(';')).join('\r\n');
  }
  function shopXLSX(L) {
    const xe = (v) => String(v == null ? '' : v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const col = (i) => String.fromCharCode(65 + i);
    const cell = (v, r, c) => (typeof v === 'number' ? `<c r="${col(c)}${r}"><v>${v}</v></c>` : `<c r="${col(c)}${r}" t="inlineStr"><is><t xml:space="preserve">${xe(v)}</t></is></c>`);
    const all = [HEAD].concat(rowsOf(L), [['Iš viso', '', '', '', '', '', '', '', '', Math.round(L.materials * 100) / 100, Math.round((L.total - L.materials) * 100) / 100, Math.round(L.total * 100) / 100, L.missing.length ? 'Trūksta kainos: ' + L.missing.length : '']]);
    const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${all.map((r, i) => `<row r="${i + 1}">${r.map((v, c) => cell(v, i + 1, c)).join('')}</row>`).join('')}</sheetData></worksheet>`;
    const files = [
      ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
      ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Pirkiniai" sheetId="1" r:id="rId1"/></sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
      ['xl/worksheets/sheet1.xml', sheet],
    ];
    return N.XLSX.zip(files);
  }
  async function shopPDF(app, L) {
    const lib = N._pdfLib;
    await lib.loadPdf();
    const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    let FN = 'helvetica', lt = lib.ascii;
    try { const f = await lib.loadFont(); doc.addFileToVFS('WorkSans-Regular.ttf', f.reg); doc.addFont('WorkSans-Regular.ttf', 'WorkSans', 'normal'); doc.addFileToVFS('WorkSans-Bold.ttf', f.bold); doc.addFont('WorkSans-Bold.ttf', 'WorkSans', 'bold'); FN = 'WorkSans'; lt = lib.uni; } catch (e) { /* be šrifto */ }
    const T = (t, x, y, o) => doc.text(lt(String(t).replace(/≈/g, '~')), x, y, o);
    let y = 16;
    doc.setFont(FN, 'bold'); doc.setFontSize(14); T('Aplinkos pirkinių sąrašas – ' + (app.p.name || 'projektas'), 14, y); y += 6;
    doc.setFont(FN, 'normal'); doc.setFontSize(8.5); T(`Kiekiai – kaip sąmatoje (etapas „Aplinka“); kainos – lentelės lapai „Aplinka“ ir „Augalų augimas“; pirkimo vienetai – prielaida, tikslinama.`, 14, y); y += 7;
    const fit = (t, w) => { let s = lt(String(t)); while (s.length > 3 && doc.getTextWidth(s) > w) s = s.slice(0, -2); return s; };
    L.groups.forEach((g) => {
      if (y > 270) { doc.addPage(); y = 16; }
      doc.setFont(FN, 'bold'); doc.setFontSize(10); T(g.cat, 14, y); T(money(g.cost), 196, y, { align: 'right' }); y += 5;
      doc.setFont(FN, 'normal'); doc.setFontSize(8.5);
      g.rows.forEach((r) => {
        if (y > 282) { doc.addPage(); y = 16; }
        doc.text(fit(r.name, 88), 16, y); doc.text(fit(`${N.fmtN ? N.fmtN(r.buy, r.buy % 1 ? 1 : 0) : r.buy} ${r.buyUnit}`, 40), 106, y); doc.text(fit(r.shop, 30), 148, y);
        doc.text(lt(r.missing ? 'Trūksta kainos' : r.incl ? '—' : money(r.cost)), 196, y, { align: 'right' }); y += 4.4;
      });
      y += 2;
    });
    doc.setFont(FN, 'bold'); doc.setFontSize(10); T(`Iš viso: medžiagos ${money(L.materials)}, su darbu ${money(L.total)}${L.missing.length ? ` · Trūksta kainos: ${L.missing.length}` : ''}`, 14, Math.min(y + 4, 290));
    return doc.output('arraybuffer');
  }
  async function exportShop(app, kind) {
    const L = shopOf(app), base = (app.fileBase ? app.fileBase() : 'namas') + ' – aplinkos pirkiniai';
    try {
      let blob;
      if (kind === 'csv') blob = new Blob([shopCSV(L)], { type: 'text/csv;charset=utf-8' });
      else if (kind === 'xlsx') blob = new Blob([shopXLSX(L)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      else blob = new Blob([await shopPDF(app, L)], { type: 'application/pdf' });
      N.Site2D.lastExport = { kind, size: blob.size, rows: L.rows.length };
      const ok = app.saveBlob ? await app.saveBlob(blob, base + '.' + (kind === 'xlsx' ? 'xlsx' : kind)) : true;
      app.toast && app.toast(ok ? `Pirkinių sąrašas atsisiųstas (${kind.toUpperCase()}).` : 'Jei atsisiuntimas neprasidėjo, ši naršyklės vieta jo neleidžia.');
    } catch (e) { console.error('Pirkinių sąrašas', e); app.toast && app.toast('Pirkinių sąrašo sukurti nepavyko.'); }
  }

  /* ---------- Laisvų aplinkos objektų redagavimas: pažymėti, tempti viršūnes / visą objektą, trinti, keisti rūšį / dangą / augalą ---------- */
  const TYPES = { polygon: ['paving', 'deck', 'bed', 'lawn', 'pool', 'pond'], line: ['hedge', 'fence', 'wall', 'path'], point: ['plant', 'light', 'furniture'] };
  const recOf = (p, id) => ((p.site && p.site.objects) || []).find((o) => o.id === id && !o.ref);
  function editPanel(app) {
    const p = app.p, rec = recOf(p, app.sel.id);
    if (!rec) return null;
    const S = N.Core.site, D = siteD(p), o = D.objs.find((x) => x.id === rec.id) || {}, q = o.q || {};
    const cost = (o.lines || []).reduce((t, l) => { const pr = N.PRICES[l.code]; return t + (pr ? (pr.m + pr.d) * (l.mult || 1) * l.qty : 0); }, 0);
    const K = S.KINDS[rec.kind] || {};
    let h = `<div class="site-edit"><h2>Aplinkos objektas</h2><h3>${esc(K.name || rec.kind)}${q.species ? ' – ' + esc(q.species) : ''}</h3>`;
    const qs = [q.area != null ? `${N.fmtN(q.area, 1)} m²` : '', q.len != null ? `${N.fmtN(q.len, 1)} m` : '', q.posts ? `${q.posts} stulpų` : '', q.plants ? `${q.plants} augalų` : ''].filter(Boolean).join(', ');
    h += `<p class="mu">${esc(qs || '1 vnt.')} · sąmatoje ${money(cost)}. Tempkite viršūnes arba visą objektą plane; Delete – ištrinti; atšaukti – Ctrl+Z.</p>`;
    const types = TYPES[rec.geom.t] || [];
    if (types.length > 1) h += `<div class="chips">${types.map((k) => `<button class="chip${rec.kind === k ? ' on' : ''}" data-sitekind="${k}">${esc(S.KINDS[k].name)}</button>`).join('')}</div>`;
    if (rec.kind === 'paving' || rec.kind === 'deck' || rec.kind === 'path') {
      const mats = (N.matsOf ? N.matsOf('out') : []).filter((m) => m.price && (rec.kind === 'deck' ? /deck|TER-/.test(m.id + m.price) : !/water|grass|deck/.test(m.id) && !/^TER-/.test(m.price)));
      const cur = (rec.cfg && rec.cfg.mat) || S.DEF[rec.kind].mat;
      h += `<label class="f">Danga<select id="f-siteemat">${mats.map((m) => `<option value="${esc(m.id)}" ${cur === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>`;
    }
    if (rec.kind === 'path') {
      const lamps = pathLamps(p, rec.id).length;
      h += `<label class="f">Tako plotis, cm<input type="number" id="f-sitepw" min="40" max="400" step="10" value="${(rec.cfg && rec.cfg.w) || 100}"></label>`;
      h += `<div class="row"><button class="btn" data-sitelamp="${lamps ? 'off' : 'on'}">${lamps ? `Pašalinti apšvietimą (${lamps} šviestuvai)` : 'Apšviesti taką (šviestuvas kas 4 m)'}</button></div>`;
    }
    if (rec.kind === 'pond') h += `<label class="f">Gylis, cm<input type="number" id="f-sitepd" min="30" max="200" step="10" value="${(rec.cfg && rec.cfg.depth) || 80}"></label>`;
    if (rec.kind === 'plant' || rec.kind === 'hedge') {
      const cur = (rec.cfg && rec.cfg.species) || '';
      const list = sheetPlants().filter((r) => rec.kind === 'plant' || /gyvatvor|bordiūr/i.test((r.group || '') + ' ' + (r.spacing || '')));
      h += `<label class="f">Augalas (lapas „Augalų augimas“)<select id="f-siteesp">${rec.kind === 'hedge' ? `<option value="" ${!cur ? 'selected' : ''}>Gyvatvorė (AUG-03, už m)</option>` : ''}${list.map((r) => `<option value="${esc(r.id)}" ${cur === r.id ? 'selected' : ''}>${esc(r.name)} – ${esc(r.id)}</option>`).join('')}</select></label>`;
    }
    h += `<div class="row"><button class="btn danger" data-sitedel="1">Ištrinti</button></div></div>`;
    return h;
  }
  /** Tako šviestuvai: light objektai su cfg.pathId = tako id. */
  const pathLamps = (p, id) => (p.site && Array.isArray(p.site.objects) ? p.site.objects : []).filter((o) => o.kind === 'light' && o.cfg && o.cfg.pathId === id);
  /** Šviestuvai kas `step` cm tako dešiniajame krašte (pirmas – po 1,5 m), 1 atšaukimas. on=false – pašalina. */
  function placeLights(p, rec, on, step) {
    const S = N.Core.site;
    p.site.objects = p.site.objects.filter((o) => !(o.kind === 'light' && o.cfg && o.cfg.pathId === rec.id));
    if (!on) return;
    const pts = rec.geom.pts, L = S.lineLen(pts, false), off = ((rec.cfg && rec.cfg.w) || 100) / 2 + 30, st = step || 400;
    for (let s0 = Math.min(150, L / 2); s0 <= L + 0.1; s0 += st) {
      const a = S.pointAt(pts, false, Math.max(0, s0 - 5)), b = S.pointAt(pts, false, Math.min(L, s0 + 5)), c = S.pointAt(pts, false, s0);
      const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
      S.add(p, { kind: 'light', geom: { t: 'point', pts: [[Math.round(c[0] - (dy / d) * off), Math.round(c[1] + (dx / d) * off)]] }, cfg: { cat: 'lamp-out', pathId: rec.id } });
    }
  }
  function pathLights(app, id, on, step) {
    const p = app.p, rec = recOf(p, id);
    if (!rec || rec.kind !== 'path' || app.locked) return false;
    placeLights(p, rec, on, step);
    p._rev = (p._rev || 0) + 1;
    app.commit();
    return true;
  }
  const editCommit = (app, fn) => {
    if (app.locked) { app.lockedToast && app.lockedToast(); return; }
    const rec = recOf(app.p, app.sel && app.sel.id);
    if (!rec) return;
    fn(rec);
    app.p._rev = (app.p._rev || 0) + 1;
    app.commit();
  };
  function deleteSel(app) {
    const id = app.sel && app.sel.id;
    if (!recOf(app.p, id)) return false;
    if (app.locked) { app.lockedToast && app.lockedToast(); return true; }
    N.Core.site.remove(app.p, id);
    app.sel = null;
    app.toast && app.toast('Aplinkos objektas ištrintas. Atšaukti – Ctrl+Z.');
    app.commit();
    return true;
  }
  /** Laisvo objekto paieška plane (taškas w, mastelis s): pirma taškiniai, tada linijos, tada poligonai (mažiausias). */
  function hitSite(p, w, s) {
    const D = siteD(p), tol = 8 / (s || 1);
    const free = D.objs.filter((o) => !o.linked);
    let best = null;
    free.forEach((o) => {
      const P = o.geom.pts;
      let d = Infinity;
      if (o.geom.t === 'point') { const r = o.kind === 'plant' ? Math.max(30, N.Core.site.plantDims(p, o).w / 2) : 25; d = N.G.dist(P[0], w) <= r ? 0 : Infinity; }
      else if (o.geom.t === 'line') { for (let i = 0; i < P.length - (o.geom.closed ? 0 : 1); i++) d = Math.min(d, N.G.proj(P[i], P[(i + 1) % P.length], w).d); d = d <= tol + (o.kind === 'hedge' ? 35 : o.kind === 'path' ? ((o.cfg && o.cfg.w) || 100) / 2 : 10) ? d : Infinity; }
      else d = N.G.inPoly(w, P) ? 1 + N.G.absArea(P) / 1e8 : Infinity;
      const rank = o.geom.t === 'point' ? 0 : o.geom.t === 'line' ? 1 : 2;
      if (isFinite(d) && (!best || rank < best.rank || (rank === best.rank && d < best.d))) best = { o, d, rank };
    });
    return best ? best.o : null;
  }

  /* ---------- Sodo objektų braižymas (įrankis „Sodo objektai“): takas / danga, terasa, gyvatvorė, gėlynas, augalų grupė ----------
     Spustelėjimai – taškai; Enter, dvigubas spustelėjimas arba pirmasis taškas – baigti; vienas objektas = vienas atšaukimas (commit). */
  const DRAW = {
    paving: { name: 'Takas / danga', geom: 'polygon', cfg: (d) => ({ mat: d.mat || 'out-paving', base: 'foot' }) },
    deck: { name: 'Terasa', geom: 'polygon', cfg: () => ({ mat: 'out-deck' }) },
    hedge: { name: 'Gyvatvorė', geom: 'line', cfg: (d) => (d.species ? { species: d.species } : {}) },
    bed: { name: 'Gėlynas', geom: 'polygon', cfg: () => ({ mulch: true }) },
    plants: { name: 'Augalų grupė', geom: 'polygon', cfg: () => ({}) },
    path: { name: 'Takas (linija + plotis)', geom: 'line', cfg: (d) => ({ mat: d.mat || 'out-paving', w: d.pathW || 100, base: 'foot' }) },
    pond: { name: 'Tvenkinys', geom: 'polygon', cfg: () => ({ depth: 80 }) },
  };
  const DRAW_DEF = { kind: 'paving', species: 'AUG-K01', hedgeSpecies: 'AUG-S07', mat: 'out-paving', pathW: 100 };
  const sheetPlants = () => (Array.isArray(window.SHEET_PLANTS) ? window.SHEET_PLANTS : []);
  /** Sodinimo žingsnis (cm) iš lapo „Sodinimo atstumas“: „1,5 m“, „2–3 m“, „≥ 8 m“, „gyvatvorei 50–70 cm“; nėra – 150 cm. */
  const spacingOf = (id) => {
    const r = sheetPlants().find((x) => x.id === id), t = String((r && r.spacing) || '');
    let m = /([\d,.]+)\s*(?:[–-]\s*[\d,.]+)?\s*cm/.exec(t);
    if (m) return parseFloat(m[1].replace(',', '.'));
    m = /([\d,.]+)\s*(?:[–-]\s*[\d,.]+)?\s*m\b/.exec(t);
    if (m) return parseFloat(m[1].replace(',', '.')) * 100;
    return 150;
  };
  /** Augalų taškai poligone kas žingsnį (tinklelis nuo poligono centro), ne daugiau 300. */
  function plantGrid(poly, step) {
    const bb = N.G.bbox(poly), c = N.G.centroid(poly), out = [];
    const x0 = c[0] - Math.ceil((c[0] - bb.x0) / step) * step, y0 = c[1] - Math.ceil((c[1] - bb.y0) / step) * step;
    for (let x = x0; x <= bb.x1; x += step) for (let y = y0; y <= bb.y1; y += step) if (N.G.inPoly([x, y], poly) && out.length < 300) out.push([Math.round(x), Math.round(y)]);
    if (!out.length) out.push([Math.round(c[0]), Math.round(c[1])]);
    return out;
  }
  function drawPanel(app) {
    const d = (app.siteDraw = Object.assign({}, DRAW_DEF, app.siteDraw || {}));
    let h = `<div class="site-draw"><h2>Sklypo sodo objektai</h2><p class="mu">Spustelėkite taškus plane. Enter, dvigubas spustelėjimas arba pirmasis taškas – baigti; Backspace – atšaukti tašką, Esc – nutraukti. Kiekis ir kaina sąmatoje atsinaujina iškart, atšaukti – Ctrl+Z.</p>`;
    h += `<div class="chips">${Object.entries(DRAW).map(([k, v]) => `<button class="chip${d.kind === k ? ' on' : ''}" data-sitedraw="${k}">${esc(v.name)}</button>`).join('')}</div>`;
    if (d.kind === 'path') h += `<label class="f">Tako plotis, cm<input type="number" id="f-sitepw0" min="40" max="400" step="10" value="${d.pathW || 100}"></label>`;
    if (d.kind === 'paving' || d.kind === 'path') h += `<label class="f">Danga<select id="f-sitemat">${(N.matsOf ? N.matsOf('out') : []).filter((m) => m.price && !/water|grass/.test(m.id)).map((m) => `<option value="${esc(m.id)}" ${d.mat === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>`;
    if (d.kind === 'plants' || d.kind === 'hedge') {
      // GRK-26: filtrai pagal lapo „Augalų augimas“ duomenis
      const PF = (app.plantF = app.plantF || {});
      const sel = (id, opts, v) => `<select id="${id}">${opts.map(([k, t]) => `<option value="${k}" ${String(v == null ? '' : v) === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
      h += `<div class="site-pf-f"><p class="mu" style="margin:6px 0 2px"><b>Augalų filtrai</b> (lapas „Augalų augimas“)</p>`;
      h += `<div class="g3"><label class="f">Aukštis suaugus${sel('f-pf-h', [['', 'bet koks'], ['0-1', 'iki 1 m'], ['1-3', '1–3 m'], ['3-8', '3–8 m'], ['8-', 'virš 8 m']], PF.h)}</label>`;
      h += `<label class="f">Šviesa${sel('f-pf-light', [['', 'bet kokia'], ['sun', 'saulė'], ['half', 'pusiau pavėsis'], ['shade', 'pavėsis']], PF.light)}</label>`;
      h += `<label class="f">Dirvožemis${sel('f-pf-soil', [['', 'bet koks'], ['normal', 'įprastas'], ['acid', 'rūgštus']], PF.soil)}</label>`;
      h += `<label class="f">Atšiaurumo zona${sel('f-pf-zone', [['', 'bet kokia'], ['3', 'iki 3 (šalčiausios vietos)'], ['4', 'iki 4'], ['5', 'iki 5 (Lietuva)']], PF.zone)}</label>`;
      h += `<label class="f">Lapija${sel('f-pf-leaf', [['', 'visi'], ['evergreen', 'visžaliai'], ['deciduous', 'lapuočiai']], PF.leaf)}</label>`;
      h += `<label class="f">Kaina iki${sel('f-pf-price', [['', 'bet kokia'], ['10', '10 €'], ['20', '20 €'], ['50', '50 €'], ['100', '100 €']], PF.price)}</label></div>`;
      h += `<label class="f"><span><input type="checkbox" id="f-pf-flow" ${PF.flow ? 'checked' : ''}> Tik žydintys (žydėjimo mėnesių lape nėra)</span></label></div>`;
      const [hMin, hMax] = (PF.h || '').split('-').map((x) => (x === '' || x == null ? null : +x));
      const allowed = new Set(N.Core.site.plantFilter({ hMin, hMax: PF.h ? hMax : null, light: PF.light || null, soil: PF.soil || null, zoneMax: PF.zone ? +PF.zone : null, leaf: PF.leaf || null, flowering: !!PF.flow, priceMax: PF.price ? +PF.price : null }).map((r) => r.id));
      const list = sheetPlants().filter((r) => allowed.has(r.id) && (d.kind === 'plants' || /gyvatvor|bordiūr/i.test((r.group || '') + ' ' + (r.spacing || ''))));
      h += `<p class="mu site-pf-n">Tinka ${list.length} iš ${sheetPlants().length} rūšių.</p>`;
      if (list.length && !list.some((r) => r.id === (d.kind === 'hedge' ? d.hedgeSpecies : d.species))) { if (d.kind === 'hedge') d.hedgeSpecies = list[0].id; else d.species = list[0].id; }
      const cur = d.kind === 'hedge' ? d.hedgeSpecies : d.species;
      h += `<label class="f">Rūšis (lapas „Augalų augimas“)<select id="f-sitesp">${list.map((r) => `<option value="${esc(r.id)}" ${cur === r.id ? 'selected' : ''}>${esc(r.name)} – ${esc(r.id)}</option>`).join('')}</select></label>`;
      if (d.kind === 'plants') h += `<p class="mu">Augalai sodinami kas ${N.fmtN ? N.fmtN(spacingOf(cur) / 100, 2) : spacingOf(cur) / 100} m (lapo „Sodinimo atstumas“).</p>`;
    }
    const dr = app.plan && app.plan.siteDraft;
    if (dr && dr.pts.length) h += `<p class="mu">Taškų: ${dr.pts.length}.</p>`;
    return h + '</div>';
  }
  /** Baigti brėžinį: sukuria objektą (ar augalų grupę) ir vienu commit įrašo istorijoje. */
  function finishDraw(app) {
    const pl = app.plan, dr = pl && pl.siteDraft, d = Object.assign({}, DRAW_DEF, app.siteDraw || {}), D = DRAW[d.kind];
    if (!dr || !D) return false;
    const pts = dr.pts.slice();
    pl.siteDraft = null;
    if (D.geom === 'polygon' ? pts.length < 3 : pts.length < 2) { pl.render(); return false; }
    if (app.locked) { app.lockedToast && app.lockedToast(); return false; }
    const p = app.p, S = N.Core.site;
    let made = 0;
    if (d.kind === 'plants') { plantGrid(pts, spacingOf(d.species)).forEach((q) => { S.add(p, { kind: 'plant', geom: { t: 'point', pts: [q] }, cfg: { species: d.species } }); made++; }); }
    else { S.add(p, { kind: d.kind, geom: { t: D.geom, pts }, cfg: d.kind === 'hedge' ? { species: d.hedgeSpecies } : D.cfg(d) }); made = 1; }
    app.toast && app.toast(`${D.name}: pridėta ${made === 1 ? '1 objektas' : made + ' augalų'} – sąmata atnaujinta. Atšaukti – Ctrl+Z.`);
    app.commit();
    return true;
  }
  const wrap = (obj, name, fn) => { const o = obj[name]; obj[name] = function (...a) { return fn.call(this, o, ...a); }; };
  const A = N.App;
  const setTime = (app, patch) => {
    const p = app.p;
    p.site = p.site || {};
    p.site.time = Object.assign({}, p.site.time || {}, patch);
    if (app.v3 && N.Site3D) N.Site3D.setTime(app.v3);
    if (app.save) app.save();
    app.renderPanel(); app.plan.render();
  };
  if (A) {
    wrap(A, 'panelExt', function (orig) { if (this.plan && this.plan.tool === 'siteobj') return drawPanel(this); const h = orig.call(this); if (this.plan && this.plan.tool === 'road') return h; return h + panel(this); });
    wrap(A, 'panelSel', function (orig) { if (this.sel && this.sel.kind === 'siteobj') { const h = editPanel(this); if (h) return h; this.sel = null; } return orig.call(this); });
    wrap(A, 'keydown', function (orig, e) {
      const tag = ((e.target && e.target.tagName) || '').toLowerCase();
      if (this.sel && this.sel.kind === 'siteobj' && (e.key === 'Delete' || e.key === 'Backspace') && tag !== 'input' && tag !== 'select' && tag !== 'textarea') { e.preventDefault(); deleteSel(this); return; }
      if (this.sel && this.sel.kind === 'siteobj' && e.key === 'Escape' && tag !== 'input') { this.select(null); return; }
      return orig.call(this, e);
    });
    wrap(A, 'panelInput', function (orig, e, live) {
      if ((e.target.id === 'f-siteemat' || e.target.id === 'f-siteesp') && !live) {
        const v = e.target.value, isMat = e.target.id === 'f-siteemat';
        return editCommit(this, (rec) => { rec.cfg = Object.assign({}, rec.cfg || {}); if (isMat) rec.cfg.mat = v; else if (v) { rec.cfg.species = v; if (rec.kind === 'plant') rec.cfg.cat = v; } else { delete rec.cfg.species; } });
      }
      if ((e.target.id === 'f-sitepw' || e.target.id === 'f-sitepd') && !live) {
        const v = Math.max(e.target.id === 'f-sitepw' ? 40 : 30, Math.min(e.target.id === 'f-sitepw' ? 400 : 200, Math.round(+e.target.value) || 0)), isW = e.target.id === 'f-sitepw', id0 = this.sel && this.sel.id;
        return editCommit(this, (rec) => {
          rec.cfg = Object.assign({}, rec.cfg || {}); rec.cfg[isW ? 'w' : 'depth'] = v;
          if (isW && pathLamps(this.p, id0).length) placeLights(this.p, rec, true); // šviestuvai laikosi nuo tako krašto
        });
      }
      if (e.target.id === 'f-sitepw0') { this.siteDraw = Object.assign({}, DRAW_DEF, this.siteDraw || {}, { pathW: Math.max(40, Math.min(400, Math.round(+e.target.value) || 100)) }); return; }
      if (e.target.id === 'f-sitepw' || e.target.id === 'f-sitepd' || e.target.id === 'f-siteemat' || e.target.id === 'f-siteesp') return;
      if (/^f-pf-/.test(e.target.id || '')) { const k = e.target.id.slice(5); this.plantF = Object.assign({}, this.plantF || {}, { [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }); if (!live || e.target.type === 'checkbox') this.renderPanel(); return; }
      if (e.target.id === 'f-sitesp' || e.target.id === 'f-sitemat') { const cur = Object.assign({}, DRAW_DEF, this.siteDraw || {}); this.siteDraw = Object.assign(cur, e.target.id === 'f-sitemat' ? { mat: e.target.value } : cur.kind === 'hedge' ? { hedgeSpecies: e.target.value } : { species: e.target.value }); this.renderPanel(); return; }
      if (e.target.id !== 'f-sitewater') return orig.call(this, e, live);
      this.siteWater = e.target.checked; this.renderPanel(); this.plan.render();
    });
    wrap(A, 'panelClick', function (orig, e) {
      const b = e.target.closest && e.target.closest('button');
      const d = b ? b.dataset : {};
      if (b && d.sitedel) { deleteSel(this); return; }
      if (b && d.sitelamp) { pathLights(this, this.sel && this.sel.id, d.sitelamp === 'on'); return; }
      if (b && d.sitekind) {
        const k = d.sitekind;
        return editCommit(this, (rec) => {
          rec.kind = k;
          const c = Object.assign({}, rec.cfg || {});
          if (k === 'paving' && !/^out-/.test(c.mat || '')) c.mat = 'out-paving';
          if (k === 'paving' && /deck/.test(c.mat || '')) c.mat = 'out-paving';
          if (k === 'deck') c.mat = /deck/.test(c.mat || '') ? c.mat : 'out-deck';
          if (k === 'bed') c.mulch = true;
          rec.cfg = c;
        });
      }
      if (b && d.siteshop) { this.siteShop = !this.siteShop; this.renderPanel(); return; }
      if (b && d.siteexp) return exportShop(this, d.siteexp);
      if (b && d.sitedraw) { this.siteDraw = Object.assign({}, DRAW_DEF, this.siteDraw || {}, { kind: d.sitedraw }); if (this.plan) this.plan.siteDraft = null; this.renderPanel(); this.plan.render(); return; }
      if (b && 'sitey' in d) return setTime(this, { year: d.sitey === '' ? null : +d.sitey });
      if (b && d.sites) return setTime(this, { season: d.sites });
      if (b && d.siteplant != null) {
        if (this.locked) return this.lockedToast && this.lockedToast();
        const f = N.Core.site.plantFindings(this.p)[+d.siteplant];
        if (!f) return;
        const p = this.p, q = f.at;
        let to = null;
        if (f.code === 'crown-boundary') {
          const c = N.G.centroid(N.sitePolygon(p)), dd = Math.hypot(c[0] - q[0], c[1] - q[1]) || 1, k = (f.need - f.dist + 30) / dd;
          to = [q[0] + (c[0] - q[0]) * k, q[1] + (c[1] - q[1]) * k];
        } else {
          let best = null;
          p.rooms.filter((r) => (r.level || 0) === 0 && !N.isOutdoor(r) && r.pts && r.pts.length >= 3).forEach((r) => r.pts.forEach((a, i) => { const pr = N.G.proj(a, r.pts[(i + 1) % r.pts.length], q); if (!best || pr.d < best.d) best = { d: pr.d, pt: [a[0] + (r.pts[(i + 1) % r.pts.length][0] - a[0]) * pr.tc, a[1] + (r.pts[(i + 1) % r.pts.length][1] - a[1]) * pr.tc] }; }));
          if (best) { const dx = q[0] - best.pt[0], dy = q[1] - best.pt[1], L = Math.hypot(dx, dy) || 1; to = [best.pt[0] + (dx / L) * (f.need + 30), best.pt[1] + (dy / L) * (f.need + 30)]; }
        }
        if (!to) return;
        if (f.item) { const it = p.items.find((x) => x.id === f.item); if (it) { it.x = Math.round(to[0]); it.y = Math.round(to[1]); } }
        else { const o = (p.site.objects || []).find((x) => x.id === f.id); if (o && o.geom) o.geom.pts[0] = [Math.round(to[0]), Math.round(to[1])]; }
        this.toast && this.toast('Augalas perkeltas: ' + f.text.split(':')[0] + '.');
        return this.commit();
      }
      if (b && d.sitefix != null) {
        if (this.locked) return this.lockedToast && this.lockedToast();
        const f = waterOf(this.p).findings[+d.sitefix];
        if (!f) return;
        const hb = N.houseBBox(this.p), at = f.code === 'foundation' ? [f.at[0] + Math.sign(f.at[0] - (hb.x0 + hb.x1) / 2 || 1) * 300, f.at[1] + Math.sign(f.at[1] - (hb.y0 + hb.y1) / 2 || 1) * 300] : f.at;
        this.p.items.push({ id: N.uid('i'), level: 0, cat: 'rain-tank', x: Math.round(at[0]), y: Math.round(at[1]), rot: 0 });
        this.toast && this.toast('Pridėta požeminė lietaus vandens talpa (APL-50) – sąmatoje etape „Aplinka“.');
        return this.commit();
      }
      return orig.call(this, e);
    });
  }
  N.Site2D = { svg, waterSvg, water: waterOf, panel, shopCSV, shopXLSX, shopPDF, exportShop };
  if (typeof document !== 'undefined' && document.head) { const st = document.createElement('style'); st.textContent = '.site-miss{color:#c62828}.site-shop-t tr.miss td{background:#fff4f4}.site-shop-t td:last-child,.site-shop-t th:last-child{text-align:right;white-space:nowrap}'; document.head.appendChild(st); }
  if (!P2) return;
  const o0 = P2.render;
  P2.render = function (...a) {
    const r = o0.apply(this, a);
    try {
      const p = this.p, g = this.svg && this.svg.querySelector(':scope > g');
      const g0 = N.groundLevels ? N.groundLevels(p)[0] : 0;
      if (p && g && (this.li == null || this.li === (g0 == null ? 0 : g0))) {
        const h = svg(p, this.view && this.view.s); if (h) g.insertAdjacentHTML('afterbegin', h);
        if (this.app && this.app.siteWater && this.app.step === 'ext') g.insertAdjacentHTML('beforeend', waterSvg(p, this.view && this.view.s));
        const dr = this.tool === 'siteobj' && this.siteDraft;
        if (dr && dr.pts.length) {
          const sc = this.view && this.view.s || 1, Q = dr.pts.concat(this.cursor ? [this.cursor] : []);
          g.insertAdjacentHTML('beforeend', `<g class="site-draft" pointer-events="none"><polyline points="${pts(Q)}" fill="${(DRAW[(this.app.siteDraw || {}).kind] || {}).geom === 'polygon' ? 'rgba(45,127,249,.12)' : 'none'}" stroke="#2d7ff9" stroke-width="${2 / sc}" stroke-dasharray="${6 / sc} ${4 / sc}"/>${dr.pts.map((v) => `<circle cx="${v[0]}" cy="${v[1]}" r="${4 / sc}" fill="#2d7ff9"/>`).join('')}</g>`);
        }
      }
    } catch (e) { console.error('Plano aplinkos objektai', e); }
    return r;
  };
  const wrapP = (name, fn) => { const o = P2[name]; P2[name] = function (...a) { return fn.call(this, o, ...a); }; };
  wrapP('down', function (orig, e) {
    if (this.tool !== 'siteobj' || e.button === 1 || e.button === 2 || this.spaceDown) return orig.call(this, e);
    if (this.app && this.app.locked) { this.app.lockedToast && this.app.lockedToast(); return; }
    const w = this.toWorld(e), q = e.altKey ? [Math.round(w[0]), Math.round(w[1])] : [Math.round(w[0] / 10) * 10, Math.round(w[1] / 10) * 10];
    const dr = (this.siteDraft = this.siteDraft || { pts: [] });
    const kind = DRAW[((this.app && this.app.siteDraw) || DRAW_DEF).kind] || DRAW.paving;
    if (kind.geom === 'polygon' && dr.pts.length >= 3 && N.G.dist(dr.pts[0], q) < 12 / ((this.view && this.view.s) || 1)) { finishDraw(this.app); return; }
    const last = dr.pts[dr.pts.length - 1];
    if (!last || N.G.dist(last, q) > 5) dr.pts.push(q);
    this.render();
    if (this.app) this.app.renderPanel();
  });
  wrapP('move', function (orig, e) {
    const r = orig.call(this, e);
    if (this.tool === 'siteobj' && this.siteDraft) { this.cursor = this.toWorld(e); this.renderSoon ? this.renderSoon() : this.render(); }
    return r;
  });
  wrapP('dbl', function (orig, e) { if (this.tool === 'siteobj') { if (this.siteDraft) finishDraw(this.app); return; } return orig.call(this, e); });
  wrapP('key', function (orig, e) {
    if (this.tool === 'siteobj' && this.siteDraft) {
      if (e.key === 'Enter') { finishDraw(this.app); return true; }
      if (e.key === 'Escape') { this.siteDraft = null; this.render(); return true; }
      if (e.key === 'Backspace') { this.siteDraft.pts.pop(); if (!this.siteDraft.pts.length) this.siteDraft = null; this.render(); return true; }
    }
    return orig.call(this, e);
  });
  N.Site2D.pathLights = pathLights; N.Site2D.pathLamps = pathLamps;
  N.Site2D.draw = { DRAW, finish: finishDraw, spacingOf, plantGrid };
  // pasirinkimas ir tempimas (įrankis „Žymėti“, aplinkos žingsnis): viena operacija = vienas commit (vienas atšaukimas)
  wrapP('down', function (orig, e) {
    const app = this.app;
    if (this.tool !== 'select' || !app || app.step !== 'ext' || e.button === 1 || e.button === 2 || this.spaceDown) return orig.call(this, e);
    const g0 = N.groundLevels ? N.groundLevels(this.p)[0] : 0;
    if (this.li != null && this.li !== (g0 == null ? 0 : g0)) return orig.call(this, e);
    const w = this.toWorld(e), sc = (this.view && this.view.s) || 1;
    const cur = app.sel && app.sel.kind === 'siteobj' ? recOf(this.p, app.sel.id) : null;
    // viršūnės rankenėlė
    if (cur && cur.geom.t !== 'point') {
      const vi = cur.geom.pts.findIndex((v) => N.G.dist(v, w) <= 9 / sc);
      if (vi >= 0 && !app.locked) { this.svg.setPointerCapture && this.svg.setPointerCapture(e.pointerId); this.siteDrag = { id: cur.id, vi, start: w, orig: cur.geom.pts.map((v) => v.slice()), moved: false }; return; }
    }
    const hit = hitSite(this.p, w, sc);
    if (!hit) { if (cur) app.sel = null; return orig.call(this, e); }
    if (!app.sel || app.sel.kind !== 'siteobj' || app.sel.id !== hit.id) app.select({ kind: 'siteobj', id: hit.id });
    if (!app.locked) { this.svg.setPointerCapture && this.svg.setPointerCapture(e.pointerId); this.siteDrag = { id: hit.id, vi: -1, start: w, orig: recOf(this.p, hit.id).geom.pts.map((v) => v.slice()), moved: false }; }
  });
  wrapP('move', function (orig, e) {
    const dg = this.siteDrag;
    if (!dg) return orig.call(this, e);
    const rec = recOf(this.p, dg.id);
    if (!rec) { this.siteDrag = null; return; }
    const w = this.toWorld(e);
    let dx = w[0] - dg.start[0], dy = w[1] - dg.start[1];
    if (!e.altKey) { dx = Math.round(dx / 10) * 10; dy = Math.round(dy / 10) * 10; }
    if (!dg.moved && Math.hypot(dx, dy) < 5) return;
    dg.moved = true;
    rec.geom.pts = dg.orig.map((v, i) => (dg.vi < 0 || dg.vi === i ? [Math.round(v[0] + dx), Math.round(v[1] + dy)] : v.slice()));
    this.p._rev = (this.p._rev || 0) + 1;
    this.render();
  });
  wrapP('up', function (orig, e) {
    const dg = this.siteDrag;
    if (!dg) return orig.call(this, e);
    this.siteDrag = null;
    if (dg.moved) this.app.commit(); else { this.app.renderPanel(); this.render(); }
  });
  N.Site2D.edit = { hit: hitSite, remove: deleteSel, panel: editPanel };
})();
