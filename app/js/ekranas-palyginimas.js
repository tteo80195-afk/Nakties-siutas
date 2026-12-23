/* EKRANAS – variantų palyginimas A / B / C (sritis EKRANAS – tik sąsaja).
   Duomenys – P N.Pro variantai (pro.js): p.variants = [{ name, at, p: snapshot, sum, slot }] (iki 3; tas pats formatas, kurį rodo
   statybininko „Variantai“ ir komercinis PDF). Čia pridedamas tik `slot` ('A' | 'B' | 'C'), kad „Išsaugoti kaip B“ perrašytų B.
   Rodikliai – ne savi skaičiavimai: kaina N.Core.derive(p).cost.total (kaip kainos juostoje), plotas D.areas.bendr (STR bendrasis),
   energinė klasė ir šildymo + karšto vandens išlaidos D.energy (N.Norms), trukmė N.buildForecast(p).m50 (kaip juostoje, P50).
   3D: vienu paspaudimu rodomas kitas variantas (projektas pakeičiamas varianto kopija, kamera lieka ta pati; „Atšaukti“ grąžina);
   pirmą kartą perjungus išsaugoma darbinė būsena – „Dabar“ ją grąžina.
   API: N.EkPalyginimas.open(), close(), save(slot), show(slot | 'now'), remove(slot), metrics(slot | 'now'), rows(), pdf() → Promise<Blob>. */
(function () {
  'use strict';
  const N = (window.N = window.N || {});
  const $ = (s) => document.querySelector(s);
  const t = (s, v) => (N.t ? N.t(s, v) : v ? s.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m)) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const A = () => N.App;
  const money = (v) => (v == null ? '–' : N.Core && N.Core.money ? N.Core.money(v) : Math.round(v).toLocaleString('lt-LT') + ' €');
  const num = (v, d) => (v == null ? '–' : N.fmtN ? N.fmtN(v, d) : (+v).toFixed(d).replace('.', ','));
  const SLOTS = ['A', 'B', 'C'];
  const CLS = ['A++', 'A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
  const P = (N.EkPalyginimas = {});
  let dlg = null, bar = null, stash = null, viewing = null, onlyDiff = false;

  /* ---------- variantai (P N.Pro formatas) ---------- */
  const Pro = () => N.Pro || null;
  const list = (p) => (p && Array.isArray(p.variants) ? p.variants : []);
  const slotOf = (v, i) => v.slot || (/^([ABC])\b/.exec(v.name || '') || [])[1] || SLOTS[i] || null;
  const find = (p, s) => { const l = list(p); for (let i = 0; i < l.length; i++) if (slotOf(l[i], i) === s) return l[i]; return null; };
  const snap = (p) => (Pro() && Pro().snapshot ? Pro().snapshot(p) : (() => { const o = {}; for (const k in p) if (!['variants', 'sim', '_rev', 'updated', 'id', 'client'].includes(k) && k[0] !== '_') o[k] = p[k]; return JSON.parse(JSON.stringify(o)); })());
  const keepOf = (p) => ({ id: p.id, variants: p.variants, client: p.client, name: p.name, sim: p.sim });
  const projOf = (v, p) => { const q = N.normalize(Object.assign(JSON.parse(JSON.stringify(v.p)), keepOf(p))); return q; };

  P.save = function (slot) {
    const a = A(), p = a && a.p; if (!p || !SLOTS.includes(slot)) return false;
    const s = snap(p);
    let sum = null; try { sum = Pro() && Pro().summary ? Pro().summary(s) : null; } catch (e) { sum = null; }
    const e = { slot, name: t('{s} variantas', { s: slot }), at: new Date().toISOString().slice(0, 10), p: s, sum };
    const l = list(p).map((v, i) => Object.assign({}, v, { slot: slotOf(v, i) })).filter((v) => v.slot !== slot);
    l.push(e); l.sort((x, y) => SLOTS.indexOf(x.slot) - SLOTS.indexOf(y.slot));
    p.variants = l.slice(0, 3);
    viewing = { slot, rev: (p._rev || 0) + 1 };
    a.commit();
    a.toast(t('Išsaugota kaip {s}. Pakeiskite namą ir išsaugokite kitą variantą – palyginimas lentelėje ir 3D.', { s: slot }));
    sync(); if (dlg && !dlg.hidden) render();
    return true;
  };
  P.remove = function (slot) {
    const a = A(), p = a && a.p; if (!p) return;
    p.variants = list(p).map((v, i) => Object.assign({}, v, { slot: slotOf(v, i) })).filter((v) => v.slot !== slot);
    if (viewing && viewing.slot === slot) viewing = null;
    a.commit(); sync(); if (dlg && !dlg.hidden) render();
  };

  /* ---------- 3D: perjungimas, kamera lieka ---------- */
  function camGet() { const v = A() && A().v3; if (!v || !v.orbit) return null; const o = v.orbit; return { mode: v.mode, t: o.target.clone(), r: o.radius, th: o.theta, ph: o.phi }; }
  function camSet(c) { const v = A() && A().v3; if (!c || !v || !v.orbit || v.mode !== c.mode || c.mode === 'walk') return; const o = v.orbit; o.target.copy(c.t); o.radius = c.r; o.theta = c.th; o.phi = c.ph; if (v._applyOrbit) v._applyOrbit(); v.dirty = true; }
  P.show = function (slot) {
    const a = A(), p = a && a.p; if (!p) return false;
    let np;
    if (slot === 'now') { if (!stash) return false; np = N.normalize(Object.assign(JSON.parse(JSON.stringify(stash)), keepOf(p))); stash = null; viewing = null; }
    else {
      const v = find(p, slot); if (!v) return false;
      if (!stash && !(viewing && viewing.rev === p._rev)) stash = Object.assign(snap(p), {}); // darbinė būsena – „Dabar“
      np = projOf(v, p); viewing = { slot };
    }
    const cam = camGet();
    np._rev = (p._rev || 0) + 1;
    a.p = np; a.sel = null;
    a.commit();
    a.renderAll();
    if (viewing) viewing.rev = a.p._rev;
    camSet(cam);
    // perstačius sceną kamera dar kartą grąžinama (jei kas nors ją pakeitė)
    let k = 0; const back = () => { const v = a.v3; if (v && v._busy && k++ < 120) return requestAnimationFrame(back); camSet(cam); };
    requestAnimationFrame(back);
    sync(); if (dlg && !dlg.hidden) render();
    // be pranešimo: jis uždengtų A / B juostą (kitas perjungimas – vienu paspaudimu); aktyvus variantas matyti juostoje
    return true;
  };
  P.state = () => ({ viewing: viewing && A() && A().p && viewing.rev === A().p._rev ? viewing.slot : null, stash: !!stash, slots: SLOTS.filter((s) => !!find(A() && A().p, s)) });

  /* ---------- rodikliai (D – N.Core.derive; trukmė – N.buildForecast) ---------- */
  const MC = new WeakMap();
  P.metrics = function (slot) {
    const a = A(), p = a && a.p; if (!p) return null;
    const v = slot === 'now' ? null : find(p, slot);
    if (slot !== 'now' && !v) return null;
    const key = (slot === 'now' ? p._rev : 'v') + '|' + (N.PRICES_REV || 0) + '|' + (N.LANG || '');
    const obj = slot === 'now' ? p : v;
    const c = MC.get(obj); if (c && c.key === key) return c.m;
    const q = slot === 'now' ? p : projOf(v, p);
    let D = null; try { D = N.Core.derive(q); } catch (e) { D = null; }
    const g = (f) => { try { return f(); } catch (e) { return null; } };
    const total = g(() => (slot === 'now' && a.est ? a.est().total : D.cost.total));
    const area = g(() => D.areas.bendr), en = g(() => D.energy);
    // trukmė – visiems stulpeliams tas pats kelias (projekto kopija): N.buildForecast(A.p) eina per A.simForecast ir tam pačiam namui gali skirtis ~0,3 mėn. (→ P)
    const fq = slot === 'now' ? g(() => N.normalize(Object.assign(snap(p), keepOf(p)))) : q;
    const fc = g(() => (N.buildForecast && fq ? N.buildForecast(fq, N.Core.derive(fq).cost) : null)); // tas pats sąmatos objektas kaip A.est() (Sąmata, Statyba, juosta) – KRITIKA S34
    const pk = g(() => (Pro() && Pro().pkg ? Pro().pkg(q) : null)) || {};
    const m = { total, area, eur: total && area ? total / area : null, cls: en ? en.cls : null, heat: en ? en.costYear : null, months: fc ? fc.m50 : null, wall: pk.wall, roof: pk.roof, heatSys: pk.heat, win: pk.win, at: v ? v.at : null };
    MC.set(obj, { key, m });
    return m;
  };
  // eilutės: [raktas, pavadinimas, formatas, kryptis (−1 mažiau geriau, +1 daugiau geriau, 0 neutralu, 'c' klasė, 't' tekstas)]
  const ROWS = [
    ['total', 'Kaina', (v) => money(v), -1],
    ['eur', 'Kaina už m²', (v) => (v == null ? '–' : money(v) + '/m²'), -1],
    ['area', 'Bendrasis plotas', (v) => (v == null ? '–' : num(v, 1) + ' m²'), 0],
    ['cls', 'Energinė klasė', (v) => v || '–', 'c'],
    ['heat', 'Šildymas ir karštas vanduo per metus', (v) => (v == null ? '–' : money(v)), -1],
    ['months', 'Statybos trukmė (P50)', (v) => (v == null ? '–' : t('≈ {a} mėn.', { a: N.fmtMonths ? N.fmtMonths(v) : num(v, 1) })), -1],
    ['wall', 'Sienos', (v) => v || '–', 't'],
    ['roof', 'Stogas', (v) => v || '–', 't'],
    ['heatSys', 'Šildymas, vėdinimas', (v) => v || '–', 't'],
    ['win', 'Langai', (v) => v || '–', 't'],
  ];
  /** Lentelė: { cols: [{ id, label, m }], rows: [{ key, name, cells: [{ txt, diff, d, better }], same }] } – ta pati ir PDF. */
  P.rows = function () {
    const p = A() && A().p; if (!p) return null;
    const cols = [{ id: 'now', label: t('Dabar'), m: P.metrics('now') }].concat(SLOTS.filter((s) => find(p, s)).map((s) => ({ id: s, label: s, m: P.metrics(s) })));
    const ref = cols[0].m || {};
    const rows = ROWS.map(([key, name, f, dir]) => {
      const cells = cols.map((c, i) => {
        const v = c.m ? c.m[key] : null, r = ref[key], txt = f(v);
        if (i === 0 || v == null || r == null) return { txt, diff: false };
        if (dir === 't') return { txt, diff: String(v) !== String(r) };
        if (dir === 'c') { const dv = CLS.indexOf(v) - CLS.indexOf(r); return { txt, diff: v !== r, better: dv < 0 ? 1 : dv > 0 ? -1 : 0 }; }
        const q = key === 'months' || key === 'area' ? 10 : 1, d = Math.round(v * q) / q - Math.round(r * q) / q; // lyginamos rodomos (suapvalintos) reikšmės
        if (Math.abs(d) < 0.5 / q) return { txt, diff: false };
        const ds = key === 'area' ? num(Math.abs(d), 1) + ' m²' : key === 'months' ? num(Math.abs(d), 1) + ' ' + t('mėn.') : money(Math.abs(d));
        return { txt, diff: true, d: (d > 0 ? '+' : '−') + ds, better: dir === 0 ? 0 : (d < 0 ? 1 : -1) * (dir < 0 ? 1 : -1) };
      });
      return { key, name: t(name), cells, same: !cells.some((c) => c.diff) };
    });
    return { cols, rows };
  };

  /* ---------- langas ---------- */
  function shell() {
    if (dlg) return dlg;
    dlg = document.createElement('div');
    dlg.id = 'ekCmp'; dlg.className = 'ek-kdlg'; dlg.hidden = true; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-label', t('Variantų palyginimas'));
    dlg.innerHTML = `<div class="ek-kbox ek-cbox"><div class="ek-khead"><h2>${esc(t('Variantų palyginimas'))}</h2><button type="button" class="btn ek-kx" aria-label="${esc(t('Uždaryti'))}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg><span>${esc(t('Uždaryti'))}</span></button></div><div id="ekCBody"></div></div>`;
    document.body.appendChild(dlg);
    dlg.addEventListener('click', onClick);
    dlg.addEventListener('change', (e) => { if (e.target.matches('[data-conly]')) { onlyDiff = e.target.checked; render(); } });
    dlg.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); P.close(); } });
    return dlg;
  }
  function onClick(e) {
    if (e.target === dlg || e.target.closest('.ek-kx')) return P.close();
    const b = e.target.closest('[data-cact]'); if (!b) return;
    const s = b.dataset.slot, act = b.dataset.cact;
    if ((act === 'over' || act === 'del') && !b.classList.contains('arm')) { b.classList.add('arm'); b.textContent = act === 'over' ? t('Tikrai perrašyti {s}?', { s }) : t('Tikrai pašalinti?'); return; }
    if (act === 'save' || act === 'over') P.save(s);
    else if (act === 'del') P.remove(s);
    else if (act === 'show') { P.close(); P.show(s); }
    else if (act === 'now') { P.close(); P.show('now'); }
    else if (act === 'pdf') pdfClick(b);
  }
  function render() {
    const d = shell(), p = A() && A().p; if (!p) return;
    const st = P.state(), R = P.rows();
    const card = (s) => {
      const v = find(p, s), m = v ? P.metrics(s) : null, on = st.viewing === s;
      return `<div class="ek-cslot${v ? ' has' : ''}${on ? ' on' : ''}" data-cslot="${s}"><div class="ek-cl">${s}</div><div class="ek-cinfo">${v
        ? `<b>${esc(money(m && m.total))}</b><small>${esc([m && m.cls ? t('klasė {c}', { c: m.cls }) : '', m && m.wall].filter(Boolean).join(' · '))}</small><small class="mu">${esc(t('išsaugota {d}', { d: v.at || '' }))}${on ? ' · ' + esc(t('rodomas 3D')) : ''}</small>`
        : `<small class="mu">${esc(t('tuščias – išsaugokite dabartinį namą'))}</small>`}</div>
        <div class="ek-cbtn">${v
          ? `<button type="button" class="btn pri" data-cact="show" data-slot="${s}"${on ? ' disabled' : ''}>${esc(t('Rodyti 3D'))}</button><button type="button" class="btn" data-cact="over" data-slot="${s}">${esc(t('Perrašyti dabartiniu'))}</button><button type="button" class="btn ek-cdel" data-cact="del" data-slot="${s}" aria-label="${esc(t('Pašalinti {s}', { s }))}">${esc(t('Pašalinti'))}</button>`
          : `<button type="button" class="btn pri" data-cact="save" data-slot="${s}">${esc(t('Išsaugoti kaip {s}', { s }))}</button>`}</div></div>`;
    };
    const nCols = R ? R.cols.length : 1;
    const table = R && nCols > 1
      ? `<div class="ek-ctw"><table class="ek-ct"><thead><tr><th></th>${R.cols.map((c) => `<th data-ccol="${c.id}"${st.viewing === c.id ? ' class="on"' : ''}>${esc(c.label)}${c.id === 'now' && st.viewing ? ` <small>= ${st.viewing}</small>` : ''}</th>`).join('')}</tr></thead><tbody style="--ek-cn:${nCols}">${R.rows.filter((r) => !onlyDiff || !r.same).map((r) => `<tr data-crow="${r.key}"${r.same ? ' class="same"' : ''}><th scope="row">${esc(r.name)}</th>${r.cells.map((c, ci) => `<td data-cl="${esc(R.cols[ci].label)}" class="${c.diff ? 'diff' + (c.better > 0 ? ' good' : c.better < 0 ? ' bad' : '') : ''}">${esc(c.txt)}${c.d ? `<small>${esc(c.d)}</small>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <div class="ek-cfoot"><label class="chip ek-conly${onlyDiff ? ' on' : ''}"><input type="checkbox" data-conly${onlyDiff ? ' checked' : ''}> ${esc(t('Tik skirtumai'))}</label><button type="button" class="btn" data-cact="pdf">${esc(t('Atsisiųsti PDF'))}</button>${st.stash ? `<button type="button" class="btn" data-cact="now">${esc(t('Grąžinti darbinę būseną'))}</button>` : ''}</div>
        <p class="mu ek-cnote">${esc(t('Skirtumai – lyginant su stulpeliu „Dabar“: žalia – geriau, raudona – brangiau ar ilgiau. Kainos perskaičiuojamos dabartiniais įkainiais; trukmė – P50 (pusė scenarijų baigiasi anksčiau); šildymo išlaidos – apytikslės (STR 2.01.02:2016).'))}</p>`
      : `<p class="mu ek-cnote">${esc(t('Išsaugokite bent vieną variantą – tada lentelėje matysite kainą, €/m², plotą, energinę klasę, šildymo išlaidas ir statybos trukmę šalia dabartinio namo.'))}</p>`;
    d.querySelector('#ekCBody').innerHTML = `<div class="ek-cslots">${SLOTS.map(card).join('')}</div>${table}`;
  }
  P.open = function () { if (!A() || !A().p) return; const d = shell(); render(); d.hidden = false; d.style.display = ''; const f = d.querySelector('.ek-kx'); if (f) f.focus({ preventScroll: true }); };
  P.close = function () { if (dlg) { dlg.hidden = true; dlg.style.display = 'none'; } };

  /* ---------- PDF ---------- */
  P.pdf = async function () {
    const L = N._pdfLib, p = A() && A().p, R = P.rows();
    if (!L || !L.loadPdf || !p || !R) return null;
    await L.loadPdf();
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true });
    let FN = 'helvetica', lt = L.ascii || ((x) => x);
    try { const f = await L.loadFont(); doc.addFileToVFS('WorkSans-Regular.ttf', f.reg); doc.addFont('WorkSans-Regular.ttf', 'WorkSans', 'normal'); doc.addFileToVFS('WorkSans-Bold.ttf', f.bold); doc.addFont('WorkSans-Bold.ttf', 'WorkSans', 'bold'); FN = 'WorkSans'; lt = (x) => String(x); } catch (e) { /* be šrifto – ASCII */ }
    const W = 297, M = 14, F = (sz, b, c) => { doc.setFont(FN, b ? 'bold' : 'normal'); doc.setFontSize(sz); doc.setTextColor(...(c || [22, 27, 34])); };
    F(18, true); doc.text(lt(t('Variantų palyginimas')), M, 20);
    F(10, false, [93, 101, 115]); doc.text(lt((p.name || t('Mano namas')) + ' · ' + new Date().toLocaleDateString(N.LOCALE || 'lt-LT')), M, 27);
    const n = R.cols.length, c0 = 70, cw = (W - 2 * M - c0) / n;
    let y = 40;
    F(10, true, [93, 101, 115]); R.cols.forEach((c, i) => doc.text(lt(c.label), M + c0 + cw * (i + 1) - 3, y, { align: 'right' }));
    doc.setDrawColor(22, 27, 34); doc.setLineWidth(0.3); doc.line(M, y + 2.5, W - M, y + 2.5); y += 9;
    R.rows.forEach((r, ri) => {
      const lines = r.cells.map((c) => doc.splitTextToSize(lt(c.txt), cw - 6).slice(0, 2)), h = Math.max(7, 4.6 * Math.max(...lines.map((l) => l.length)) + (r.cells.some((c) => c.d) ? 4 : 0) + 2.5);
      if (ri % 2 === 0) { doc.setFillColor(246, 247, 249); doc.rect(M, y - 5, W - 2 * M, h, 'F'); }
      F(9.5, true, r.same ? [93, 101, 115] : [22, 27, 34]); doc.text(doc.splitTextToSize(lt(r.name), c0 - 4).slice(0, 2), M + 2, y);
      r.cells.forEach((c, i) => {
        const x = M + c0 + cw * (i + 1) - 3;
        if (c.diff) { doc.setFillColor(...(c.better > 0 ? [223, 242, 230] : c.better < 0 ? [252, 228, 226] : [232, 238, 250])); doc.rect(x - cw + 4, y - 5, cw - 2, h, 'F'); }
        F(9.5, c.diff, c.diff ? (c.better > 0 ? [10, 122, 61] : c.better < 0 ? [179, 38, 30] : [37, 70, 160]) : [22, 27, 34]);
        doc.text(lines[i], x, y, { align: 'right' });
        if (c.d) { F(8, false, c.better > 0 ? [10, 122, 61] : c.better < 0 ? [179, 38, 30] : [93, 101, 115]); doc.text(lt(c.d), x, y + 4.6 * lines[i].length, { align: 'right' }); }
      });
      y += h + 1;
    });
    y += 6; F(8.5, false, [93, 101, 115]);
    doc.text(doc.splitTextToSize(lt(t('Skirtumai – lyginant su stulpeliu „Dabar“: žalia – geriau, raudona – brangiau ar ilgiau. Kainos perskaičiuojamos dabartiniais įkainiais; trukmė – P50 (pusė scenarijų baigiasi anksčiau); šildymo išlaidos – apytikslės (STR 2.01.02:2016).')), W - 2 * M), M, y);
    P.pdf.last = { rows: R.rows.length, cols: R.cols.length, pages: doc.getNumberOfPages() };
    return doc.output('blob');
  };
  function pdfClick(b) {
    const a = A(); b.disabled = true; const tx = b.textContent; b.textContent = t('Kuriamas PDF…');
    P.pdf().then((blob) => { if (blob) a.saveBlob(blob, (a.fileBase ? a.fileBase() : 'namas') + ' – ' + t('variantų palyginimas') + '.pdf'); })
      .catch((e) => { a.toast(t('PDF sukurti nepavyko.')); if (N.reportError) N.reportError('ekranas.cmp.pdf', e); })
      .then(() => { b.disabled = false; b.textContent = tx; });
  }

  /* ---------- 3D juosta A / B / C ---------- */
  function sync() {
    const v3 = $('#v3'), a = A(), p = a && a.p;
    if (!v3) return;
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'ekVarBar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', t('Variantai 3D'));
      bar.addEventListener('click', (e) => { const b = e.target.closest('[data-vb]'); if (!b) return; const s = b.dataset.vb; if (s === 'cmp') P.open(); else if (!b.classList.contains('on')) P.show(s); });
      v3.appendChild(bar);
    }
    const st = P.state(), start = document.body.classList.contains('start') || !!document.querySelector('#start:not([hidden])');
    const eiga = N.Statyb && N.Statyb.eiga && N.Statyb.eiga.state && N.Statyb.eiga.state().open;
    const show = !!p && st.slots.length > 0 && !start && !eiga;
    bar.hidden = !show;
    if (!show) return;
    const now = st.stash ? `<button type="button" data-vb="now" title="${esc(t('Grąžinti darbinę būseną'))}">${esc(t('Dabar'))}</button>` : !st.viewing ? `<button type="button" data-vb="now" class="on" disabled>${esc(t('Dabar'))}</button>` : '';
    const html = now + st.slots.map((s) => `<button type="button" data-vb="${s}" title="${esc(t('Rodomas {s} variantas – kamera ta pati. „Atšaukti“ grąžina ankstesnį.', { s }))}"${st.viewing === s ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"'}>${s}</button>`).join('') + `<button type="button" data-vb="cmp" class="ek-vbc" title="${esc(t('Variantų palyginimas'))}">${esc(t('Palyginti'))}</button>`;
    if (bar.dataset.h !== html) { bar.innerHTML = html; bar.dataset.h = html; }
    place();
  }
  /** Kompiuteryje – apačioje laisvos dalies viduryje (tarp 2D langelio ir paros laiko slankiklio); telefone – po 3D juosta dešinėje (kairėje – „Orai“). */
  function place() {
    const v3 = $('#v3'); if (!bar || bar.hidden || !v3) return;
    const V = v3.getBoundingClientRect(), r = (q) => { const e = $(q); return e && !e.hidden && e.offsetParent ? e.getBoundingClientRect() : null; };
    const ph = N.Screens && N.Screens.phone ? N.Screens.phone() : innerWidth <= 700;
    if (ph) { const B = r('#v3 .v3bar'); Object.assign(bar.style, { left: 'auto', right: '8px', bottom: 'auto', transform: 'none', top: Math.round((B && B.height ? B.bottom - V.top : 48) + 6) + 'px' }); return; }
    const cv = r('#cv'), clk = r('#v3clock'), wx = r('#ekWx');
    let L = V.left + 10, R = V.right - 10;
    if (cv && cv.bottom > V.bottom - 70 && cv.right < V.right - 100 && cv.left <= V.left + 40) L = Math.max(L, cv.right + 10);
    if (clk && clk.bottom > V.bottom - 70) R = Math.min(R, clk.left - 10);
    const w = bar.offsetWidth || 160;
    if (R - L < w) { R = V.right - 10; L = Math.max(V.left + 10, R - w); } // siaura vieta – virš laikrodžio dešinėje
    const top = clk && R === V.right - 10 && clk.bottom > V.bottom - 70 ? Math.min(clk.top, wx ? wx.top : clk.top) - 8 : V.bottom - 14;
    Object.assign(bar.style, { top: 'auto', right: 'auto', transform: 'translateX(-50%)', left: Math.round((L + R) / 2 - V.left) + 'px', bottom: Math.round(V.bottom - top) + 'px' });
  }
  P.sync = sync;

  /* ---------- įėjimai: meniu, Dokumentai ---------- */
  function menu() {
    const m = $('#menu');
    if (!m || m.querySelector('[data-ekm="cmp"]')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.ekm = 'cmp'; b.textContent = t('Variantų palyginimas (A / B / C)');
    b.addEventListener('click', (e) => { e.stopPropagation(); m.hidden = true; const mb = $('#mbtn'); if (mb) mb.setAttribute('aria-expanded', 'false'); P.open(); });
    const after = m.querySelector('[data-ekm="energy"]') || m.querySelector('[data-m="versions"]');
    if (after && after.nextSibling) m.insertBefore(b, after.nextSibling); else m.appendChild(b);
  }
  function docs() {
    const pb = $('#pb');
    if (!pb || document.body.dataset.zone !== 'docs' || pb.querySelector('.ek-cent')) return;
    const top = pb.querySelector('.ek-sum') || pb.firstElementChild; if (!top) return;
    const el = document.createElement('div');
    el.className = 'ek-kent ek-cent';
    el.innerHTML = `<button type="button" class="ek-kbtn" data-copen="1"><span class="ek-kic ek-cic" aria-hidden="true">A|B</span><span><b>${esc(t('Variantų palyginimas'))}</b><small>${esc(t('Išsaugokite iki 3 namo variantų ir palyginkite kainą, €/m², plotą, energinę klasę ir trukmę'))}</small></span></button>`;
    el.addEventListener('click', (e) => { if (e.target.closest('[data-copen]')) P.open(); });
    top.after(el);
  }
  function init() {
    menu();
    const pb = $('#pb');
    if (pb) { let q = false; new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; docs(); }); }).observe(pb, { childList: true }); }
    new MutationObserver(() => { docs(); sync(); }).observe(document.body, { attributes: true, attributeFilter: ['data-zone', 'class'] });
    // projekto pakeitimai (kitas projektas, šablonas) – juosta ir darbinė būsena
    let pid = null;
    setInterval(() => { const p = A() && A().p; if (p && p.id !== pid) { pid = p.id; stash = null; viewing = null; } sync(); }, 700);
    addEventListener('resize', place);
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0)); else setTimeout(init, 0);
})();
