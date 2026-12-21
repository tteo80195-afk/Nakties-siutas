/* Namo konfigūratorius — K: pirkinių sąrašas (BOM) vienu paspaudimu.
   Sujungia visų sričių (interjeras, apdaila, išorė, aplinka, statybinės medžiagos) PIRKINIUS į vieną lentelę:
   kiekis, vnt., kaina už vnt., suma, parduotuvė, nuoroda. Eksportas: CSV, XLSX, PDF.

   Kiekiai ir kainos – tik iš sąmatos (N.estimate; medžiagų dalis m), nieko neperskaičiuojama; darbai (d) – ne pirkiniai,
   rodomi atskira eilute „Darbai ir paslaugos (rangovui)“, todėl Σ pirkinių + darbai = sąmatos suma.
   Eilutės:
   1) „Pasirinktos prekės“ – padėti daiktai (baldai, įranga, šviestuvai, lauko daiktai): pavadinimas, gamintojas, artikulas, parduotuvė,
      nuoroda į prekę (kai katalogo eilutė turi šaltinį ir adresą);
   2) „Medžiagos ir gaminiai“ – likusios sąmatos medžiagų eilutės (sąmatos eilutė − daiktų dalis). Jei projekte pasirinkta tikra
      apdailos / langų prekė su adresu (N.MAT src.url, N.WIN_FRAMES src.url) – nurodoma kaip pasirinkta prekė; kitaip nuoroda – kainos
      šaltinio adresas arba parduotuvės paieška (nuorodos tipas „paieška“, ne „prekė“).
   Nuorodos tipas: 'prekė' (konkreti prekės nuoroda) | 'paieška' (parduotuvės paieškos adresas) | 'šaltinis' (kainos šaltinio svetainė) | ''.
   API: N.Shopping.build(p, est?) → { rows, sections, total, labour, estTotal, shops };
        N.Shopping.csv(app) · .xlsx(app) → Blob · .pdf(app) → Promise<Blob> · .open(app) – dialogas su lentele ir mygtukais.
   Be bendrinių išorinių šaltinių: nuorodos – tik iš projekto duomenų (katalogų, kainų lentelės šaltinių). */
(function () {
  const N = (window.N = window.N || {});
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const esc = (s) => (N.esc ? N.esc(String(s)) : String(s));
  const r2 = (v) => Math.round(v * 100) / 100;
  const ELE = { 'ELE-02': 1, 'ELE-03': 1, 'ELE-04': 1 };
  const HTTP = /https?:\/\/[^\s;,)"']+/i;
  const SEC_ITEMS = 'Pasirinktos prekės', SEC_MATS = 'Medžiagos ir gaminiai';
  // žinomų parduotuvių paieška – iš to paties sąrašo, kuriuo naudojasi katalogo kortelė (catalog-variants.js N.shopLinks)
  const shopSearch = (src, q) => (N.shopLinks ? N.shopLinks(src, q) : []);
  const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  const DOM = /\b(?:[a-z0-9-]+\.)+(?:lt|com|eu|lv|ee|pl|de|si)\b(?:\/[^\s;,)]*)?/i;
  /** Parduotuvės paieškos nuoroda pagal pavadinimą (tik N.shopLinks žinomos parduotuvės): baldams – IKEA, statybinėms prekėms – Senukai. */
  const searchFor = (name, furniture) => {
    const q = String(name || '').replace(/\([^)]*\)/g, '').replace(/\s+\d+([,.]\d+)?\s*(×|x)\s*\d+.*$/i, '').trim().slice(0, 60);
    const L = shopSearch(furniture ? 'ikea.com/lt' : 'senukai.lt', q);
    return L[0] || null;
  };
  const groupName = (code) => { try { return N.Orders && N.Orders.groupOf ? N.Orders.groupOf(code).name : ''; } catch (e) { return ''; } };
  const stageName = (s) => ((N.STAGES || []).find((x) => x.key === s) || {}).name || (N.GROUP_NAMES && N.GROUP_NAMES[s]) || s;

  const kat0 = (c, it) => { const v = c.kat && c.kat.vars ? (c.kat.vars.find((x) => it.color && x.hex === it.color) || c.kat.vars[0]) : null; return v ? v.id : undefined; };
  /* ---------- 1. Padėti daiktai ---------- */
  function itemRow(p, it) {
    const c = N.ITEMS && N.ITEMS[it.cat];
    if (!c || c.stairs || !c.price) return null;
    let code = c.price, qty = 1, m = 0, unit = 'vnt', lines = [];
    if (ELE[code]) {
      const u = N.Core.PriceBook.unit(code, code === 'ELE-04' ? c.mult || 1 : 1);
      m = u.m; lines = [{ id: code, qty: 1, m }];
    } else {
      lines = N.Core.itemLines(p, it);
      if (!lines.length) return null;
      code = lines[0].id; qty = lines[0].qty; unit = lines[0].unit; m = lines.reduce((s, l) => s + l.m, 0);
    }
    const ps = N.priceSource ? N.priceSource(c, kat0(c, it)) : { links: [], kind: "none" };
    const kat = c.kat && c.kat.vars ? (c.kat.vars.find((v) => it.color && v.hex === it.color) || c.kat.vars[0]) : null;
    const kr = kat && N.KAT && N.KAT.byId ? N.KAT.byId[kat.id] : null;
    const real = ps.kind === 'shop';
    const exact = real && kr && kr.url ? kr.url : '';
    let link = exact || (ps.links && ps.links[0] && ps.links[0].url) || '', shop = real ? ps.label : '', kind = link ? (exact ? 'prekė' : 'paieška') : '';
    if (!link) { const sr = searchFor(N.itemName ? N.itemName(it) : c.name, /^(BAL|VIR|LAI|KAT)/.test(code)); if (sr) { link = sr.url; shop = sr.label; kind = 'paieška'; } }
    return {
      sec: SEC_ITEMS, code, name: (N.itemName ? N.itemName(it) : c.name) || c.name, brand: (c.ik && c.ik.brand) || (kr && kr.brand) || '', sku: (kr && kr.sku) || '',
      qty, unit, sum: m, lines, cat: it.cat, level: it.level || 0,
      shop, url: link, kind, src: real ? ps.text : (ps.text || ''),
      note: real ? '' : 'bendrinis daiktas – tikrą prekę pasirinkite katalogo kortelėje (Keisti)',
    };
  }

  /* ---------- 2. Pasirinktos apdailos / langų prekės pagal sąmatos kodą ---------- */
  function pickedProducts(p) {
    const by = {}; // code → Map(key → {name, shop, url, n})
    const add = (code, key, o) => {
      if (!code || !o.url) return;
      const m = (by[code] = by[code] || new Map());
      const cur = m.get(key) || Object.assign({ n: 0 }, o);
      cur.n++; m.set(key, cur);
    };
    const mat = (id) => (id && N.MAT ? N.MAT[id] : null);
    const useMat = (id) => { const m = mat(id); if (m && m.price && m.src && m.src.url) add(m.price, id, { name: m.name, shop: m.src.shop || hostOf(m.src.url), url: m.src.url, eur: m.src.eur }); };
    (p.rooms || []).forEach((r) => { useMat(r.floor); useMat(r.wall); useMat(r.ceil); });
    const ex = p.exterior || {};
    useMat(ex.facade); useMat(ex.accent); if (p.roof) useMat(p.roof.cover);
    (p.openings || []).forEach((o) => {
      const f = o.frame && N.WIN_FRAMES && N.WIN_FRAMES[o.frame];
      if (f && f.price && f.src && f.src.url) add(f.price, o.frame, { name: f.name, shop: f.src.shop || hostOf(f.src.url), url: String(f.src.url).split(/\s*;\s*/)[0], eur: f.src.eur });
    });
    // IŠORĖ: turėklų stilius (p.exterior.railing, N.Isore.railings) – stogo terasos / balkono turėklai STO-07: gaminys, kurio €/m arčiausiai stiliaus medianos
    try {
      const R = N.Isore && N.Isore.railings, rows = R && R.rows ? R.rows() : [];
      const style = (p.exterior && p.exterior.railing) || 'glass', med = R && R.medianPerM ? R.medianPerM(style) : null;
      if (rows.length && med) {
        const KINDS = { glass: ['rail-glass'], steel: ['rail-steel', 'rail-inox'], wood: ['rail-wood', 'rail-composite'], cable: ['rail-inox'] }[style] || [];
        const cand = rows.filter((r) => KINDS.includes(r.kind) && r.price && /€\/m(?!²)/.test(r.price.unit || '') && (r.price.installed || r.price.material) && /^https?:/.test(String(r.price.source || '')));
        cand.sort((a, b) => Math.abs((a.price.installed || a.price.material) - med) - Math.abs((b.price.installed || b.price.material) - med));
        const r = cand[0];
        if (r) add('STO-07', r.id, { name: [r.maker, r.name].filter(Boolean).join(' – '), shop: hostOf(r.price.source), url: String(r.price.source).split(/\s+/)[0] });
      }
    } catch (e) { /* IŠORĖ duomenys kraunami tingiai */ }
    // APDAILA: grindjuostės, palangės, plytelių zonos – tikri gaminiai su šaltiniu (N.Apdaila.finishLines) → tos pačios sąmatos eilutės (GRI-09, LAN-07 / 08)
    try {
      const FL = N.Apdaila && N.Apdaila.finishLines ? N.Apdaila.finishLines(p) : [];
      FL.forEach((l) => {
        if (!l.src || !l.src.url) return;
        if (l.kind === 'tile-zone') { useMat(l.id); return; }
        const code = /^skirting/.test(l.kind) ? 'GRI-09' : l.kind === 'sill-in' ? 'LAN-07' : l.kind === 'sill-out' ? 'LAN-08' : null;
        if (code) add(code, l.id, { name: l.name, shop: l.src.maker || hostOf(l.src.url), url: String(l.src.url).split(/\s*;\s*/)[0] });
      });
    } catch (e) { /* apdailos papildinys neprivalomas */ }
    return by;
  }

  /* ---------- Sąrašo sudarymas ---------- */
  function build(p, est) {
    est = est || (N.App && N.App.p === p && N.App.est ? N.App.est() : N.estimate(p));
    const rows = [];
    const used = {}; // kodas → { m, qty } jau paimta iš daiktų
    (p.items || []).forEach((it) => {
      let r = null;
      try { r = itemRow(p, it); } catch (e) { r = null; }
      if (!r) return;
      r.lines.forEach((l) => { const u = (used[l.id] = used[l.id] || { m: 0, qty: 0 }); u.m += l.m; if (!ELE[l.id]) u.qty += l.qty; else u.qty += 1; });
      rows.push(r);
    });
    // daiktai, kurių kaina sąmatoje jau įtraukta kitur (pvz. šilumos siurblys inžinerinių sistemų eilutėje) – į pirkinių sąrašą nededami dukart
    const estM = {};
    est.lines.forEach((l) => { estM[l.id] = (estM[l.id] || 0) + l.m; });
    const over = {};
    Object.keys(used).forEach((c) => { if (used[c].m > (estM[c] || 0) + 0.5) over[c] = 1; });
    for (let i = rows.length - 1; i >= 0; i--) if (over[rows[i].code]) { rows[i].lines.forEach((l) => { used[l.id].m -= l.m; used[l.id].qty -= ELE[l.id] ? 1 : l.qty; }); rows.splice(i, 1); }
    // identiškas prekes (kodas + pavadinimas + parduotuvė) sujungiame į vieną eilutę
    const merged = new Map();
    rows.forEach((r) => {
      const k = [r.code, r.name, r.shop, r.url, r.sku].join('|');
      const cur = merged.get(k);
      if (cur) { cur.qty += r.qty; cur.sum += r.sum; } else merged.set(k, Object.assign({}, r));
    });
    const out = [...merged.values()];
    out.forEach((r) => { r.unitPrice = r.qty > 0 ? r.sum / r.qty : 0; delete r.lines; });
    // sąmatos medžiagų eilutės (sąmata − daiktai)
    const byCode = new Map();
    est.lines.forEach((l) => {
      if (!(l.m > 0.005)) return;
      const cur = byCode.get(l.id) || { id: l.id, name: l.name, stage: l.stage, unit: l.unit, qty: 0, m: 0 };
      cur.qty += l.qty; cur.m += l.m; byCode.set(l.id, cur);
    });
    const picked = pickedProducts(p);
    byCode.forEach((l) => {
      const u = used[l.id] || { m: 0, qty: 0 };
      const m = l.m - u.m, qty = l.qty - u.qty;
      if (!(m > 0.005)) return;
      const P = (N.PRICES && N.PRICES[l.id]) || {};
      const row = { sec: SEC_MATS, code: l.id, name: l.name, brand: '', sku: '', qty: Math.max(0, qty), unit: l.unit || P.u || '', sum: m, unitPrice: qty > 0.0001 ? m / qty : 0, shop: '', url: '', kind: '', src: '', note: '', group: groupName(l.id), stage: l.stage, prelim: !!(N.PriceUnc && N.PriceUnc.isPrelim(l)) };
      const pk = picked[l.id] && [...picked[l.id].values()].sort((a, b) => b.n - a.n);
      if (pk && pk.length) {
        row.product = pk[0].name; row.shop = pk[0].shop; row.url = pk[0].url; row.kind = 'prekė';
        row.note = 'pasirinkta jūsų projekte' + (pk.length > 1 ? ' (+' + (pk.length - 1) + ' kitos, žr. apdailos pasirinkimą)' : '') + '; kaina sąmatoje – ši eilutė su montavimu pagal lentelę';
      } else {
        const srcTxt = String(P.source || '');
        const hit = HTTP.exec(srcTxt);
        const links = shopSearch(srcTxt, l.name);
        if (links.length) { row.shop = links[0].label; row.url = links[0].url; row.kind = 'paieška'; row.src = srcTxt; }
        else if (hit) { row.shop = hostOf(hit[0]); row.url = hit[0]; row.kind = 'šaltinis'; row.src = srcTxt; }
        else if (DOM.exec(srcTxt)) { const d = DOM.exec(srcTxt)[0].toLowerCase(); row.shop = d.replace(/\/.*$/, ''); row.url = 'https://' + d; row.kind = 'šaltinis'; row.src = srcTxt; }
        else {
          row.src = srcTxt; row.note = srcTxt ? 'kainos šaltinis be adreso' : P.src === 'sheet' ? 'kainų lentelė (rinkos kaina)' : 'įvertinimas – prielaida, tikslinama';
          const sr = searchFor(row.name, false);
          if (sr) { row.shop = sr.label; row.url = sr.url; row.kind = 'paieška'; }
        }
      }
      out.push(row);
    });
    const secOrder = [SEC_ITEMS, SEC_MATS];
    out.sort((a, b) => secOrder.indexOf(a.sec) - secOrder.indexOf(b.sec) || String(a.group || a.name).localeCompare(String(b.group || b.name), 'lt') || String(a.name).localeCompare(String(b.name), 'lt'));
    const total = out.reduce((s, r) => s + r.sum, 0);
    const labour = est.lines.reduce((s, l) => s + (l.d || 0), 0);
    const sections = secOrder.map((s) => ({ name: s, rows: out.filter((r) => r.sec === s), sum: out.filter((r) => r.sec === s).reduce((a, r) => a + r.sum, 0) }));
    const shops = {};
    out.forEach((r) => { const k = r.shop || ''; (shops[k] = shops[k] || { shop: k, n: 0, sum: 0 }); shops[k].n++; shops[k].sum += r.sum; });
    return { rows: out, sections, total, labour, estTotal: est.total, shops: Object.values(shops).sort((a, b) => b.sum - a.sum), withLink: out.filter((r) => r.url).length, exact: out.filter((r) => r.kind === 'prekė').length };
  }

  /* ---------- Eksportas ---------- */
  const HEAD = ['Skyrius', 'Kodas', 'Pavadinimas', 'Gamintojas', 'Artikulas', 'Kiekis', 'Vnt.', 'Kaina už vnt., €', 'Suma, €', 'Parduotuvė', 'Nuoroda', 'Nuorodos tipas', 'Pasirinkta prekė', 'Kainos šaltinis / pastaba'];
  const cells = (r) => [r.sec, r.code, r.name, r.brand, r.sku, r2(r.qty), r.unit, r2(r.unitPrice), r2(r.sum), r.shop, r.url, r.kind, r.product || '', [r.src, r.note].filter(Boolean).join(' · ')];
  const csvCell = (v) => {
    if (typeof v === 'number') return String(v).replace('.', ',');
    const s = String(v == null ? '' : v);
    return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const meta = (app, B) => [[t('Pirkinių sąrašas'), app.p.name || ''], [t('Data'), new Date().toLocaleDateString(N.LOCALE)], [t('Kainos su PVM, eurais; visos kainos – rinka +10 %.')],
    [t('Pirkiniai (medžiagos ir prekės)'), r2(B.total)], [t('Darbai ir paslaugos (rangovui)'), r2(B.labour)], [t('Sąmata iš viso'), r2(B.estTotal)]];
  function csv(app) {
    const B = build(app.p), L = [];
    meta(app, B).forEach((r) => L.push(r.map(csvCell).join(';')));
    L.push('');
    L.push(HEAD.map((h) => csvCell(t(h))).join(';'));
    B.rows.forEach((r) => L.push(cells(r).map((c, i) => csvCell(i === 0 || i === 6 || i === 11 ? t(c) : c)).join(';')));
    L.push('');
    L.push(['', '', t('Pirkiniai iš viso'), '', '', '', '', '', r2(B.total)].map(csvCell).join(';'));
    return '﻿' + L.join('\r\n');
  }
  const xe = (s) => String(s == null ? '' : s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const col = (i) => String.fromCharCode(65 + i);
  function xlsx(app) {
    const B = build(app.p);
    const rows = [];
    meta(app, B).forEach((r) => rows.push(r.map((v, i) => ({ v, s: i === 0 ? 1 : 0 }))));
    rows.push([]);
    rows.push(HEAD.map((h) => ({ v: t(h), s: 1 })));
    const first = rows.length + 1;
    B.rows.forEach((r) => rows.push(cells(r).map((v, i) => (i === 10 && v ? { f: `HYPERLINK("${String(v).replace(/"/g, '""')}","${r.kind === 'prekė' ? t('Prekė') : t('Atidaryti')}")`, v: '', s: 2 } : { v: i === 0 || i === 6 || i === 11 ? t(v) : v, s: i === 7 || i === 8 ? 3 : 0 }))));
    const last = rows.length;
    rows.push(['', '', { v: t('Pirkiniai iš viso'), s: 1 }, '', '', '', '', '', { f: `SUM(I${first}:I${last})`, v: r2(B.total), s: 4 }]);
    const sheet = rows.map((r, ri) => `<row r="${ri + 1}">${r.map((c, ci) => {
      if (c == null || c === '') return '';
      const o = typeof c === 'object' ? c : { v: c };
      const ref = col(ci) + (ri + 1), s = o.s ? ` s="${o.s}"` : '';
      if (o.f) return `<c r="${ref}"${s}><f>${xe(o.f)}</f>${typeof o.v === 'number' ? `<v>${o.v}</v>` : ''}</c>`;
      if (typeof o.v === 'number' && isFinite(o.v)) return `<c r="${ref}"${s}><v>${o.v}</v></c>`;
      return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${xe(o.v)}</t></is></c>`;
    }).join('')}</row>`).join('');
    const widths = [20, 12, 46, 14, 14, 9, 7, 13, 12, 18, 14, 12, 30, 50];
    const x = (b) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n${b}`;
    const files = [
      ['[Content_Types].xml', x('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>')],
      ['_rels/.rels', x('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')],
      ['xl/workbook.xml', x(`<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${xe(t('Pirkinių sąrašas'))}" sheetId="1" r:id="rId1"/></sheets></workbook>`)],
      ['xl/_rels/workbook.xml.rels', x('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>')],
      // stiliai: 0 – paprastas, 1 – pastorintas, 2 – nuoroda (mėlyna, pabraukta), 3 – pinigai 0,00, 4 – pinigai pastorinti
      ['xl/styles.xml', x('<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><u/><sz val="11"/><color rgb="FF1F5FA8"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs></styleSheet>')],
      ['xl/worksheets/sheet1.xml', x(`<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="${first - 1}" topLeftCell="A${first}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${sheet}</sheetData></worksheet>`)],
    ];
    return new Blob([N.XLSX.zip(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  async function pdf(app) {
    const L = N._pdfLib;
    await L.loadPdf();
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true });
    let FN = 'helvetica', lt = L.ascii;
    try { const f = await L.loadFont(); doc.addFileToVFS('WorkSans-Regular.ttf', f.reg); doc.addFont('WorkSans-Regular.ttf', 'WorkSans', 'normal'); doc.addFileToVFS('WorkSans-Bold.ttf', f.bold); doc.addFont('WorkSans-Bold.ttf', 'WorkSans', 'bold'); FN = 'WorkSans'; lt = (s) => s; } catch (e) { /* be šrifto – ASCII */ }
    const setF = (sz, b, c) => { doc.setFont(FN, b ? 'bold' : 'normal'); doc.setFontSize(sz); doc.setTextColor(...(c || [17, 19, 23])); };
    const tx = (s, x, y, o) => doc.text(lt(String(s == null ? '' : s)), x, y, o);
    const B = build(app.p), W = 297, M = 12, mu = [93, 101, 115];
    const money = (v) => (N.Core && N.Core.num2 ? N.Core.num2(v) : r2(v).toFixed(2).replace('.', ','));
    const cols = [M, M + 92, M + 108, M + 118, M + 136, M + 154, M + 190];
    let y = 0;
    const head = () => {
      y = 16; setF(14, true); tx(t('Pirkinių sąrašas'), M, y);
      setF(9, false, mu); tx((app.p.name || '') + ' · ' + new Date().toLocaleDateString(N.LOCALE) + ' · ' + t('Kainos su PVM, eurais; visos kainos – rinka +10 %.'), M, y + 6);
      y += 14; setF(8.5, true);
      [t('Pavadinimas'), t('Kiekis'), t('Vnt.'), t('Kaina už vnt., €'), t('Suma, €'), t('Parduotuvė'), t('Nuoroda')].forEach((h, i) => tx(h, cols[i], y));
      doc.setDrawColor(200); doc.line(M, y + 1.8, W - M, y + 1.8); y += 6;
    };
    head();
    let sec = '';
    B.rows.forEach((r) => {
      if (y > 192) { doc.addPage(); head(); sec = ''; }
      if (r.sec !== sec) { sec = r.sec; setF(9.5, true); tx(t(sec), M, y); y += 5.5; }
      setF(8.3, false);
      const nm = String(r.name + (r.brand ? ' · ' + r.brand : '') + (r.sku ? ' · ' + r.sku : '')).slice(0, 62);
      tx(nm, cols[0], y); tx(N.fmtN ? N.fmtN(r.qty, 2) : r2(r.qty), cols[1], y); tx(r.unit, cols[2], y); tx(money(r.unitPrice), cols[3], y); tx(money(r.sum), cols[4], y);
      tx(String(r.shop || '–').slice(0, 24), cols[5], y);
      if (r.url) { setF(7.2, false, [31, 95, 168]); const lab = (r.kind === 'prekė' ? '' : t('paieška') + ': ') + hostOf(r.url); tx(lab.slice(0, 40), cols[6], y); try { doc.link(cols[6], y - 3, 70, 4, { url: r.url }); } catch (e) { /* be nuorodos */ } }
      y += 5;
    });
    if (y > 180) { doc.addPage(); head(); }
    y += 2; doc.line(M, y - 3, W - M, y - 3); setF(10, true);
    tx(t('Pirkiniai iš viso') + ': ' + money(B.total) + ' €', M, y + 2);
    setF(9, false, mu);
    tx(t('Darbai ir paslaugos (rangovui)') + ': ' + money(B.labour) + ' €   ·   ' + t('Sąmata iš viso') + ': ' + money(B.estTotal) + ' €', M, y + 8);
    tx(t('Nuoroda „paieška“ – parduotuvės paieškos adresas, ne konkreti prekė; tikslią prekę ir kainą patikrinkite parduotuvėje. Programa pirkimo nevykdo.'), M, y + 14);
    return doc.output('blob');
  }

  /* ---------- Dialogas ---------- */
  const money = (v) => N.fmtMoney(v);
  function open(app) {
    app = app || N.App;
    const B = build(app.p);
    const kindLab = (r) => (r.kind === 'prekė' ? t('Prekė') : r.kind === 'paieška' ? t('Paieška') : r.kind === 'šaltinis' ? t('Šaltinis') : '');
    const body = B.sections.map((s) => s.rows.length ? `<tr class="sh-sec"><td colspan="6"><b>${esc(t(s.name))}</b> · ${s.rows.length} ${t('eil.')} · ${money(s.sum)}</td></tr>` + s.rows.map((r) => `<tr>
      <td>${esc(r.name)}${r.prelim && N.PriceUnc ? N.PriceUnc.badge({ id: r.code, src: 'est' }, r.sum) : ''}${r.brand ? `<br><small class="mu">${esc(r.brand)}${r.sku ? ' · ' + esc(r.sku) : ''}</small>` : ''}${r.product ? `<br><small class="mu">${esc(r.product)}</small>` : ''}</td>
      <td class="num">${esc(N.fmtN ? N.fmtN(r.qty, 2) : r2(r.qty))} ${esc(r.unit)}</td><td class="num">${money(r.unitPrice)}</td><td class="num">${money(r.sum)}</td>
      <td>${esc(r.shop || '–')}</td><td>${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${kindLab(r)} ↗</a>` : '<span class="mu">–</span>'}</td></tr>`).join('') : '').join('');
    const html = `<div class="sh-dlg"><h2>${t('Pirkinių sąrašas')}</h2>
      <p class="mu">${t('Visų sričių prekės ir medžiagos vienoje lentelėje: kiekis, kaina, parduotuvė, nuoroda. „Paieška“ – parduotuvės paieškos adresas, ne konkreti prekė. Darbai (rangovui) čia neįtraukti.')}</p>
      <p><b>${t('Pirkiniai iš viso')}: ${money(B.total)}</b> · ${t('darbai ir paslaugos')} ${money(B.labour)} · ${t('sąmata')} ${money(B.estTotal)} · ${t('nuorodų')}: ${B.withLink} / ${B.rows.length} (${t('konkrečių prekių')}: ${B.exact})</p>
      <div class="sh-tw"><table class="sh-t"><thead><tr><th>${t('Pavadinimas')}</th><th>${t('Kiekis')}</th><th>${t('Kaina už vnt., €')}</th><th>${t('Suma, €')}</th><th>${t('Parduotuvė')}</th><th>${t('Nuoroda')}</th></tr></thead><tbody>${body}</tbody></table></div>
      <div class="row"><button class="btn" type="button" data-shop="csv">CSV</button><button class="btn" type="button" data-shop="xlsx">XLSX</button><button class="btn" type="button" data-shop="pdf">PDF</button><button class="btn pri" value="no">${t('Uždaryti')}</button></div></div>`;
    const d = document.getElementById('dlg');
    if (d && d.open) document.getElementById('dlgf').innerHTML = html; else app.dialog(html);
  }
  async function act(app, k) {
    const name = app.fileBase() + ' – ' + t('pirkinių sąrašas');
    if (k === 'csv') return app.saveBlob(new Blob([csv(app)], { type: 'text/csv;charset=utf-8' }), name + '.csv');
    if (k === 'xlsx') return app.saveBlob(xlsx(app), name + '.xlsx');
    if (k === 'pdf') return app.saveBlob(await pdf(app), name + '.pdf');
  }
  function bind() {
    const f = document.getElementById('dlgf');
    if (f) f.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-shop]'); if (!b) return; e.preventDefault(); e.stopPropagation(); act(N.App, b.dataset.shop); }, true);
    const pb = document.getElementById('pb');
    if (pb) pb.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-shopopen]'); if (!b) return; e.stopPropagation(); open(N.App); }, true);
    const css = document.createElement('style');
    css.textContent = '.sh-tw{max-height:52vh;overflow:auto;margin:8px 0}.sh-t{width:100%;border-collapse:collapse;font-size:12.5px}.sh-t th,.sh-t td{text-align:left;padding:5px 6px;border-bottom:1px solid var(--line);vertical-align:top}.sh-t .num{text-align:right;white-space:nowrap}.sh-t .sh-sec td{background:var(--bg2,#f3f1ec);border-bottom:1px solid var(--line)}.sh-t a{white-space:nowrap}';
    document.head.appendChild(css);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();

  N.Shopping = { build, csv, xlsx, pdf, open, act: (k) => act(N.App, k) };
})();
