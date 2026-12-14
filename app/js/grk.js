/* Namo konfigūratorius — GRK-11 kliento pasirinkimai ir GRK-12 užsakymai tiekėjams (agentas F).
   Duomenys: data/selections/lt-pasirinkimai.json, data/orders/lt-uzsakymai.json (app/js/grk-data.js).
   Terminai ir pristatymo datos imami iš statybų simuliacijos (N.App.simModel – tas pats grafikas kaip „Statybos“ skiltyje),
   todėl grafikui pasikeitus (pradžios mėnuo, priemonės, darbų tvarka, projektas) jie atsinaujina.
   Programa nieko nesiunčia: CSV ir PDF atsisiunčiami. Būsena saugoma projekte: p.selections, p.orders. */
(function () {
  const N = (window.N = window.N || {});
  const A = N.App, S = N.Schedule;
  if (!A || !S || !S.prepare) return;
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const esc = (s) => (N.esc ? N.esc(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const T = (v) => N.fmtT(v);
  const fmtD = (d) => new Date(d).toLocaleDateString(N.LOCALE);
  const DAY = 864e5;
  const today = () => new Date(new Date().setHours(0, 0, 0, 0)).getTime();
  // dialogas: jei jau atidarytas – tik pakeičiamas turinys (antras showModal mestų klaidą)
  const openDlg = (app, html) => { html = `<div class="grk-dlg">${html}</div>`; const d = document.getElementById('dlg'); if (d && d.open) document.getElementById('dlgf').innerHTML = html; else app.dialog(html); };

  /** Grafiko etapų pradžios (deterministinis planas su projekto nustatymais). */
  function planInfo(app) {
    const M = app.simModel(app.simStartDate());
    const byKey = {};
    M.plan.stages.forEach((s) => { byKey[s.key] = s; });
    return { M, start: M.plan.startDate, byKey, stages: M.plan.stages, system: M.ctx.system };
  }
  const dateAt = (pi, wd) => S.wdDate(pi.start, Math.max(0, Math.round(wd))).getTime();

  /* =====================================================================
     GRK-11. Kliento pasirinkimai
     ===================================================================== */
  const catOf = (id) => (N.SELECTIONS_DATA.categories || []).find((c) => c.id === id);
  /** Dabartiniai pasirinkimai iš projekto ir sąmatos: {key, cat, choice, label, where, code, qty, unit, total, color, thumb}. */
  function slots(app) {
    const p = app.p, est = app.est(), L = est.lines;
    const out = [];
    const SD = N.SELECTIONS_DATA;
    const rooms = p.rooms.filter((r) => !N.isOutdoor(r));
    rooms.forEach((r) => {
      const T0 = N.ROOM_TYPES[r.type] || N.ROOM_TYPES.room;
      const nm = r.name || T0.name;
      const fid = r.floor || T0.floor, fm = N.MAT[fid];
      if (fm && fm.price) {
        const l = L.find((x) => x.id === fm.price && x.name === fm.name + ' – ' + nm && x.level === r.level);
        out.push({ key: 'grindys|' + r.id, cat: 'grindys', choice: fid, label: fm.name, where: nm, code: fm.price, qty: l ? l.qty : 0, unit: 'm²', total: l ? l.t : 0, color: fm.color });
      }
      if (T0.wet) {
        const tile = r.tile || { mat: 'tile-white-big', h: 'full' }, tm = N.MAT[tile.mat] || N.MAT['tile-white-big'];
        const l = L.find((x) => x.name === 'Sienų plytelės: ' + tm.short.toLowerCase() + ' – ' + nm && x.level === r.level);
        out.push({ key: 'plyteles|' + r.id, cat: 'plyteles', choice: tile.mat + '|' + tile.h, label: tm.name + (tile.h === 'full' ? '' : ' (' + tile.h + ' cm)'), where: nm, code: tm.price, qty: l ? l.qty : 0, unit: 'm²', total: l ? l.t : 0, color: tm.color });
      }
    });
    const san = new Set(SD.sanitaryItems || []);
    p.items.filter((it) => san.has(it.cat)).forEach((it) => {
      const c = N.ITEMS[it.cat];
      if (!c) return;
      const name = N.itemName ? N.itemName(it) : c.name;
      const l = L.find((x) => x.id === c.price && x.name === name && x.level === it.level);
      const room = p.rooms.find((r) => r.level === it.level && N.G.inPoly([it.x, it.y], r.pts));
      out.push({ key: 'santechnika|' + it.id, cat: 'santechnika', choice: [it.cat, it.color || '', it.size || '', it.variant || '', it.kat || ''].join('|'), label: name, where: room ? room.name || (N.ROOM_TYPES[room.type] || {}).name : '', code: c.price, qty: 1, unit: 'vnt', total: l ? l.t : 0, item: { cat: it.cat, color: it.color } });
    });
    // langai – vienas pasirinkimas: rėmas ir stilius (visi langai)
    const wins = p.openings.filter((o) => o.kind === 'window');
    if (wins.length) {
      const kinds = [...new Set(wins.map((o) => (o.frame || 'pvc') + '/' + (o.style || 'single')))].sort();
      const lbl = [...new Set(wins.map((o) => ((N.WIN_FRAMES[o.frame || 'pvc'] || {}).name || o.frame || 'PVC')))].join(', ');
      const ls = L.filter((x) => x.stage === 'openings' && x.id !== 'LAN-06' && (/ langas, /.test(x.name) || x.unit === 'vnt' && /^KAT/.test(x.id)));
      out.push({ key: 'langai', cat: 'langai', choice: kinds.join(','), label: t('Langai: {f}', { f: lbl }), where: t('{n} vnt.', { n: wins.length }), code: [...new Set(ls.map((x) => x.id))].join(', '), qty: wins.length, unit: 'vnt', total: ls.reduce((a, x) => a + x.t, 0) });
    }
    // vidaus durys – vienas pasirinkimas: tipai
    const doors = p.openings.filter((o) => o.kind === 'door' && !(N.DOOR_TYPES[o.type] || {}).ext);
    if (doors.length) {
      const types = doors.map((o) => o.type || 'int-flat');
      const names = [...new Set(types.map((k) => (N.DOOR_TYPES[k] || N.DOOR_TYPES['int-flat']).name))];
      const ls = L.filter((x) => x.stage === 'interior' && names.some((n) => x.name.startsWith(n + ' ')));
      out.push({ key: 'durys', cat: 'durys', choice: [...types].sort().join(','), label: names.join(', '), where: t('{n} vnt.', { n: doors.length }), code: [...new Set(ls.map((x) => x.id))].join(', '), qty: doors.length, unit: 'vnt', total: ls.reduce((a, x) => a + x.t, 0) });
    }
    // fasadas
    const ex = p.exterior || {}, fmat = N.MAT[ex.facade];
    if (fmat) {
      const ls = L.filter((x) => /^Fasadas: /.test(x.name));
      out.push({ key: 'fasadas', cat: 'fasadas', choice: ex.facade + '|' + (ex.upper || ''), label: fmat.name + (ex.upper && N.MAT[ex.upper] ? ' + ' + N.MAT[ex.upper].name : ''), where: '', code: fmat.price, qty: ls.reduce((a, x) => a + x.qty, 0), unit: 'm²', total: ls.reduce((a, x) => a + x.t, 0), color: fmat.color });
    }
    // terminai: kategorijos etapo pradžia − tiekimo laikas
    let pi = null;
    try { pi = planInfo(app); } catch (e) { pi = null; }
    out.forEach((s) => {
      const c = catOf(s.cat);
      s.catName = c ? c.name : s.cat;
      if (!pi || !c) return;
      const st = pi.byKey[c.stages[pi.system]];
      if (!st) return;
      s.stageStart = dateAt(pi, st.start);
      s.deadline = dateAt(pi, st.start - c.leadWorkdays);
      s.lead = c.leadWorkdays;
    });
    return out;
  }
  const selState = (p) => (p.selections = p.selections || { items: {}, changes: [], seq: 0 });

  /** Patvirtinimas: vardas ir data, užrakinama, sukuriama versija. */
  async function confirm(app, keys, name) {
    name = String(name || '').trim();
    if (!name || !keys.length) return 0;
    const st = selState(app.p), cur = slots(app), at = Date.now();
    let n = 0;
    keys.forEach((k) => {
      const s = cur.find((x) => x.key === k);
      if (!s || (st.items[k] && st.items[k].by)) return;
      st.items[k] = { cat: s.cat, choice: s.choice, label: s.label, where: s.where, code: s.code, total: Math.round(s.total), by: name, at, cur: s.choice, curLabel: s.label, curTotal: Math.round(s.total) };
      n++;
    });
    if (!n) return 0;
    app.p._rev = (app.p._rev || 0) + 1;
    app.save();
    try { await N.Store.saveVersion(app.p, t('Pasirinkimai patvirtinti ({n}) – {who}', { n, who: name }), false); } catch (e) { console.warn(e); }
    return n;
  }
  /** Po patvirtinimo pasikeitęs pasirinkimas → pakeitimų nurodymas su kainos skirtumu. */
  function detect(app) {
    const p = app.p;
    if (!p || !p.selections || !Object.keys(p.selections.items || {}).length) return [];
    const st = p.selections, cur = slots(app), made = [];
    Object.entries(st.items).forEach(([k, it]) => {
      if (!it.by) return;
      const s = cur.find((x) => x.key === k);
      const choice = s ? s.choice : '(pašalinta)';
      if (choice === it.cur) return;
      const toTotal = s ? Math.round(s.total) : 0;
      const co = { n: ++st.seq, key: k, cat: it.cat, where: it.where, fromLabel: it.curLabel, toLabel: s ? s.label : t('pašalinta'), fromTotal: it.curTotal, toTotal, diff: toTotal - it.curTotal, at: Date.now() };
      st.changes.push(co);
      made.push(co);
      it.cur = choice; it.curLabel = co.toLabel; it.curTotal = toTotal;
    });
    return made;
  }
  // kiekvienas projekto pakeitimas tikrinamas (išsaugoma kartu su projektu – išsaugojimas atidėtas 0,9 s)
  const commit0 = A.commit;
  A.commit = function (...a) {
    const r = commit0.apply(this, a);
    try {
      const made = detect(this);
      if (made.length) this.toast(t('Patvirtintas pasirinkimas pakeistas – pakeitimų nurodymas Nr. {n} ({d}).', { n: made.map((c) => c.n).join(', '), d: made.map((c) => (c.diff >= 0 ? '+' : '−') + T(Math.abs(c.diff))).join(', ') }));
    } catch (e) { console.warn(e); }
    return r;
  };

  function selDialog(app) {
    const st = selState(app.p), cur = slots(app), now = today();
    const rows = cur.map((s) => {
      const it = st.items[s.key];
      const late = s.deadline && s.deadline < now && !(it && it.by);
      const sw = s.color ? `<i class="grk-sw" style="background:${esc(s.color)}"></i>` : '';
      const stTxt = it && it.by ? `<span class="grk-lock" title="${esc(t('Patvirtinta – užrakinta'))}">🔒 ${esc(it.by)}, ${fmtD(it.at)}</span>` : `<label><input type="checkbox" data-grksel="${esc(s.key)}"> ${t('patvirtinti')}</label>`;
      return `<tr data-key="${esc(s.key)}"><td>${esc(t(s.catName))}</td><td>${sw}${esc(s.label)}${s.where ? `<br><small class="mu">${esc(s.where)}</small>` : ''}</td><td><small>${esc(s.code || '')}</small></td><td>${N.fmtN(s.qty, 1)} ${esc(s.unit)}</td><td>${T(s.total)}</td><td class="${late ? 'grk-late' : ''}">${s.deadline ? fmtD(s.deadline) : '–'}${s.lead ? `<br><small class="mu">${t('{d} d. d. iki etapo', { d: s.lead })}</small>` : ''}</td><td>${stTxt}</td></tr>`;
    }).join('');
    const ch = (st.changes || []).slice().reverse().map((c) => `<tr><td>Nr. ${c.n}</td><td>${esc(t((catOf(c.cat) || {}).name || c.cat))}${c.where ? ' – ' + esc(c.where) : ''}</td><td>${esc(c.fromLabel)} → ${esc(c.toLabel)}</td><td class="${c.diff > 0 ? 'grk-neg' : 'grk-pos'}">${c.diff >= 0 ? '+' : '−'}${T(Math.abs(c.diff))}</td><td>${fmtD(c.at)}</td></tr>`).join('');
    openDlg(app, `<h2>${t('Kliento pasirinkimai')}</h2><p class="mu">${t('„Pasirinkti iki“ = etapo pradžia pagal statybų grafiką (skiltis „Statybos“) minus tiekimo laikas. Patvirtintas pasirinkimas užrakinamas; jį pakeitus sukuriamas pakeitimų nurodymas su kainos skirtumu.')}</p>
      <div class="grk-tw"><table class="grk-t"><thead><tr><th>${t('Kategorija')}</th><th>${t('Pasirinkimas')}</th><th>${t('Kodas')}</th><th>${t('Kiekis')}</th><th>${t('Kaina')}</th><th>${t('Pasirinkti iki')}</th><th>${t('Patvirtinimas')}</th></tr></thead><tbody>${rows || `<tr><td colspan="7" class="mu">${t('Pasirinkimų nėra.')}</td></tr>`}</tbody></table></div>
      <div class="row" style="align-items:center"><input id="grk-who" type="text" placeholder="${esc(t('Kliento vardas ir pavardė'))}" style="flex:1"><button class="btn pri" type="button" data-grk="confirm">${t('Patvirtinti pažymėtus')}</button></div>
      ${ch ? `<h3>${t('Pakeitimų nurodymai')}</h3><div class="grk-tw"><table class="grk-t"><thead><tr><th>Nr.</th><th>${t('Pasirinkimas')}</th><th>${t('Buvo → dabar')}</th><th>${t('Skirtumas')}</th><th>${t('Data')}</th></tr></thead><tbody>${ch}</tbody></table></div>` : ''}
      <div class="row"><button class="btn" type="button" data-grk="selpdf">${t('Pasirinkimų aktas (PDF)')}</button><button class="btn" value="no">${t('Uždaryti')}</button></div>`);
  }

  /* ---------- PDF ---------- */
  async function pdfDoc() {
    const L = N._pdfLib;
    await L.loadPdf();
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true });
    let FN = 'helvetica', lt = L.ascii;
    try { const f = await L.loadFont(); doc.addFileToVFS('WorkSans-Regular.ttf', f.reg); doc.addFont('WorkSans-Regular.ttf', 'WorkSans', 'normal'); doc.addFileToVFS('WorkSans-Bold.ttf', f.bold); doc.addFont('WorkSans-Bold.ttf', 'WorkSans', 'bold'); FN = 'WorkSans'; lt = L.uni; } catch (e) { console.warn(e); }
    const setF = (sz, b, col) => { doc.setFont(FN, b ? 'bold' : 'normal'); doc.setFontSize(sz); doc.setTextColor(...(col || [17, 19, 23])); };
    const tx = (s, x, y, o) => doc.text(lt(String(s == null ? '' : s)), x, y, o);
    return { doc, setF, tx, lt };
  }
  const rgb = (hex) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return [200, 200, 200]; const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  function partyLines(app) {
    const c = app.p.client || {}, pro = N.Pro && N.Pro.on ? N.Pro.s : null;
    return { client: [c.name, c.address, c.contact].filter(Boolean).join(', '), builder: pro ? [pro.company, pro.code ? 'įm. k. ' + pro.code : '', pro.contacts].filter(Boolean).join(', ') : '' };
  }
  async function selPDF(app) {
    const { doc, setF, tx } = await pdfDoc();
    const st = selState(app.p), cur = slots(app), W = 297, M = 14;
    const pr = partyLines(app);
    setF(18, true); tx(t('Pasirinkimų aktas'), M, 18);
    setF(10, false, [93, 101, 115]); tx((app.p.name || '') + ' · ' + fmtD(Date.now()) + ' · ' + t('Statybų pradžia {d}', { d: fmtD(app.simStartDate()) }), M, 25);
    if (pr.client) tx(t('Užsakovas: {c}', { c: pr.client }), M, 31);
    let y = 40;
    const cols = [M, M + 16, M + 36, M + 120, M + 150, M + 178, M + 204, M + 228];
    const head = () => { setF(8.5, true); [t('Foto'), t('Kategorija'), t('Pasirinkimas'), t('Kodas'), t('Kiekis'), t('Kaina'), t('Pasirinkti iki'), t('Patvirtinta')].forEach((h, i) => tx(h, cols[i], y)); y += 3; doc.setDrawColor(200); doc.line(M, y, W - M, y); y += 5; };
    head();
    for (const s of cur) {
      if (y > 180) { doc.addPage(); y = 20; head(); }
      const it = st.items[s.key];
      // „nuotrauka“: santechnikai – 3D miniatiūra, medžiagoms – spalvos pavyzdys
      let img = null;
      if (s.item && N.itemThumb) { try { img = N.itemThumb(s.item.cat, s.item.color, 96); } catch (e) { img = null; } }
      if (img) { try { doc.addImage(img, 'PNG', cols[0], y - 5, 11, 11); } catch (e) { img = null; } }
      if (!img) { doc.setFillColor(...rgb(s.color)); doc.setDrawColor(180); doc.rect(cols[0], y - 4.5, 11, 8, 'FD'); }
      setF(8.5, false);
      tx(t(s.catName), cols[1], y);
      tx(String(s.label).slice(0, 58), cols[2], y); if (s.where) { setF(7.5, false, [93, 101, 115]); tx(String(s.where).slice(0, 60), cols[2], y + 3.6); setF(8.5, false); }
      tx(String(s.code || '').slice(0, 18), cols[3], y);
      tx(N.fmtN(s.qty, 1) + ' ' + s.unit, cols[4], y);
      tx(N.fmtE ? N.fmtE(s.total) : Math.round(s.total) + ' €', cols[5], y);
      tx(s.deadline ? fmtD(s.deadline) : '–', cols[6], y);
      tx(it && it.by ? it.by + ', ' + fmtD(it.at) : '________________', cols[7], y);
      y += 11;
    }
    if ((st.changes || []).length) {
      if (y > 160) { doc.addPage(); y = 20; }
      y += 4; setF(11, true); tx(t('Pakeitimų nurodymai'), M, y); y += 7;
      st.changes.forEach((c) => {
        if (y > 185) { doc.addPage(); y = 20; }
        setF(8.5, false);
        tx('Nr. ' + c.n, M, y); tx(t((catOf(c.cat) || {}).name || c.cat) + (c.where ? ' – ' + c.where : ''), M + 16, y);
        tx(String(c.fromLabel + ' → ' + c.toLabel).slice(0, 80), M + 76, y);
        tx((c.diff >= 0 ? '+' : '−') + (N.fmtE ? N.fmtE(Math.abs(c.diff)) : Math.abs(c.diff) + ' €'), M + 205, y); tx(fmtD(c.at), M + 235, y);
        y += 6;
      });
    }
    if (y > 170) { doc.addPage(); y = 20; }
    y = Math.max(y + 12, 175);
    setF(9, false);
    tx(t('Užsakovas (vardas, pavardė, parašas, data)'), M, y); doc.line(M, y + 8, M + 110, y + 8);
    tx(t('Rangovas (vardas, pavardė, parašas, data)'), W / 2 + 10, y); doc.line(W / 2 + 10, y + 8, W - M, y + 8);
    if (pr.builder) { setF(8, false, [93, 101, 115]); tx(pr.builder, W / 2 + 10, y + 13); }
    return doc.output('blob');
  }

  /* =====================================================================
     GRK-12. Užsakymai tiekėjams
     ===================================================================== */
  function groupOf(id) {
    const G = N.ORDERS_DATA.groups;
    let best = null, len = -1;
    G.forEach((g) => (g.prefixes || []).forEach((px) => { if (String(id).startsWith(px) && px.length > len) { best = g; len = px.length; } }));
    return best || G.find((g) => g.id === 'kita');
  }
  const ordState = (p) => (p.orders = p.orders || { status: {}, lead: null });
  /** Užsakymai: tiekėjo grupė × sąmatos etapas; eilutės – sąmatos eilučių medžiagų dalis; pakuotės – atskirai. */
  function orders(app) {
    const p = app.p, est = app.est(), OD = N.ORDERS_DATA, os = ordState(p);
    const lead = os.lead != null ? +os.lead : OD.deliveryBeforeWorkdays.value;
    let pi = null;
    try { pi = planInfo(app); } catch (e) { pi = null; }
    // grafiko etapas, kuriame medžiaga naudojama: estLines atitikmuo (pvz. GRI-01 – lyginamasis sluoksnis), kitaip grupės stagePick
    const dstages = pi ? pi.M.ctx.stages : [];
    const stageFor = (key, id, pick) => {
      if (!pi) return null;
      const byLine = dstages.find((d) => (d.src.estLines || []).some((x) => id === x) && (d.est || []).includes(key));
      if (byLine && pi.byKey[byLine.id]) return pi.byKey[byLine.id];
      const c = pi.stages.filter((s) => (s.est || []).includes(key) && !(dstages.find((d) => d.id === s.key) || { src: {} }).src.estLinesOnly).sort((a, b) => a.start - b.start);
      return (pick === 'last' ? c[c.length - 1] : c[0]) || pi.stages[0];
    };
    const map = new Map();
    // S5 (E4): kiekiai – N.BOM_LINES (konstrukcinės eilutės iš N.Core.takeoff / D.takeoff, kitos – jų core moduliai), ne perskaičiuojami
    N.BOM_LINES(p, est).forEach((l) => {
      if (!(l.m > 0.005)) return;
      const g = groupOf(l.id), st = stageFor(l.stage, l.id, g.stagePick), id = g.id + '|' + l.stage + (st ? '|' + st.key : '');
      let o = map.get(id);
      if (!o) {
        o = { id, group: g.id, groupName: g.name, estStage: l.stage, stageName: ((N.STAGES || []).find((x) => x.key === l.stage) || {}).name || l.stage, stage: st ? st.key : null, stageStart: st && pi ? dateAt(pi, st.start) : null, delivery: st && pi ? dateAt(pi, st.start - lead) : null, deliveryWd: st ? st.start - lead : null, lines: [], sum: 0, rounding: 0 };
        map.set(id, o);
      }
      const unitPrice = l.qty > 0 ? l.m / l.qty : 0;
      // S5: pakuotės – viena lentelė ir funkcija su medžiagų žiniaraščiu (N.Packs, quantities.js); skaičiuojama užsakymo medžiagai, žr. žemiau
      const pk = N.Packs ? N.Packs.line(l) : null;
      o.lines.push({ code: l.id, name: l.name, qty: l.qty, unit: l.unit || (N.PRICES[l.id] || {}).u || '', unitPrice, sum: l.m, packs: null, packName: pk ? N.Packs.label(pk.pack) : '', material: pk ? pk.material : null, roundedQty: l.qty, roundingSum: 0, _pk: pk });
      o.sum += l.m;
    });
    // S5: pakuočių skaičius – vienam užsakymui ir medžiagai (ne kiekvienai sąmatos eilutei atskirai, kaip ir medžiagų žiniaraštyje);
    // pakuotės ir apvalinimas rodomi pirmoje tos medžiagos eilutėje, apvalinimas paskirstomas pagal eilučių vieneto kainą
    map.forEach((o) => {
      o.rounding = 0;
      const byM = new Map();
      o.lines.forEach((x) => { if (x._pk) { const k = x._pk.material + '|' + x._pk.unit; (byM.get(k) || byM.set(k, []).get(k)).push(x); } });
      byM.forEach((ls) => {
        const pack = ls[0]._pk.pack, need = ls.reduce((a, x) => a + x._pk.need, 0), packs = N.Packs.count(need, pack);
        const k = need > 1e-9 ? (packs * pack.size) / need : 1; // pakuočių kiekis ÷ reikalingas kiekis (≥ 1)
        let rsum = 0;
        ls.forEach((x) => { x.roundedQty = Math.round(x.qty * k * 100) / 100; rsum += Math.max(0, (x.qty * k - x.qty) * x.unitPrice); });
        ls[0].packs = packs; ls[0].roundingSum = rsum;
        if (ls.length > 1) ls[0].packName += ' – ' + t('{n} eil. kartu', { n: ls.length });
        o.rounding += rsum;
      });
      o.lines.forEach((x) => { delete x._pk; });
    });
    const arr = [...map.values()].sort((a, b) => (a.deliveryWd == null ? 1e9 : a.deliveryWd) - (b.deliveryWd == null ? 1e9 : b.deliveryWd) || a.groupName.localeCompare(b.groupName, 'lt'));
    arr.forEach((o) => { const s = os.status[o.id]; o.status = s ? s.st : ''; o.statusAt = s ? s.at : null; });
    return { list: arr, lead, materials: est.lines.reduce((a, l) => a + (l.m > 0.005 ? l.m : 0), 0) };
  }
  function setStatus(app, id, st) {
    const os = ordState(app.p);
    if (!st) delete os.status[id]; else os.status[id] = { st, at: Date.now() };
    app.p._rev = (app.p._rev || 0) + 1;
    app.save();
  }
  /** Žymės „Statybos“ grafikui: pristatymo data ant etapo eilutės (užsakyta / pristatyta / laukia). */
  function marks(app) {
    try {
      const O = orders(app);
      return O.list.filter((o) => o.stage && o.deliveryWd != null).map((o) => ({ key: o.stage, wd: Math.max(0, o.deliveryWd), st: o.status || 'laukia', title: o.groupName + ' – ' + (o.status ? statusName(o.status) : t('neužsakyta')) }));
    } catch (e) { return []; }
  }
  const statusName = (s) => (s === 'uzsakyta' ? t('užsakyta') : s === 'pristatyta' ? t('pristatyta') : t('neužsakyta'));

  function ordDialog(app) {
    const O = orders(app);
    const rows = O.list.map((o) => `<tr><td><b>${esc(t(o.groupName))}</b><br><small class="mu">${esc(t(o.stageName))} · ${o.lines.length} ${t('eil.')}</small></td><td>${o.delivery ? fmtD(o.delivery) : '–'}</td><td>${T(o.sum)}</td><td>${o.rounding > 0.5 ? '+' + T(o.rounding) : '–'}</td><td><select data-grkst="${esc(o.id)}"><option value="">${t('neužsakyta')}</option><option value="uzsakyta"${o.status === 'uzsakyta' ? ' selected' : ''}>${t('užsakyta')}</option><option value="pristatyta"${o.status === 'pristatyta' ? ' selected' : ''}>${t('pristatyta')}</option></select></td></tr>`).join('');
    const sum = O.list.reduce((a, o) => a + o.sum, 0), rnd = O.list.reduce((a, o) => a + o.rounding, 0);
    openDlg(app, `<h2>${t('Užsakymai tiekėjams')}</h2><p class="mu">${t('Iš sąmatos medžiagų, sugrupuota pagal prekių grupę ir statybos etapą. Pristatymo data = etapo pradžia (skiltis „Statybos“) minus nurodytos darbo dienos. Programa nieko nesiunčia – atsisiųskite CSV arba PDF.')}</p>
      <label class="f" style="max-width:280px">${t('Pristatyti likus darbo dienų iki etapo')}<input id="grk-lead" type="number" min="0" max="30" step="1" value="${O.lead}"></label>
      <div class="grk-tw"><table class="grk-t"><thead><tr><th>${t('Užsakymas')}</th><th>${t('Pristatyti iki')}</th><th>${t('Suma (medžiagos)')}</th><th>${t('Apvalinimas iki pakuočių')}</th><th>${t('Būsena')}</th></tr></thead><tbody>${rows}</tbody>
      <tfoot><tr><td><b>${t('Iš viso')}</b></td><td></td><td><b class="grk-sum">${T(sum)}</b><br><small class="mu">${t('sąmatos medžiagos {v}', { v: T(O.materials) })}</small></td><td><b>${rnd > 0.5 ? '+' + T(rnd) : '–'}</b></td><td></td></tr></tfoot></table></div>
      <div class="row"><button class="btn" type="button" data-grk="ordcsv">CSV</button><button class="btn" type="button" data-grk="ordpdf">${t('Užsakymas tiekėjui (PDF)')}</button><button class="btn" value="no">${t('Uždaryti')}</button></div>`);
  }
  const csvCell = (v) => { if (typeof v === 'number') return String(Math.round(v * 100) / 100).replace('.', ','); const s = String(v == null ? '' : v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  function ordCSV(app) {
    const O = orders(app), pr = partyLines(app), L = [];
    const row = (a) => L.push(a.map(csvCell).join(';'));
    row([t('Užsakymai tiekėjams'), app.p.name || '', t('Kainos su PVM, eurais.')]); row([t('Statytojas'), pr.client || '']); row([t('Data'), fmtD(Date.now())]); L.push('');
    row([t('Užsakymas'), t('Etapas'), t('Pristatyti iki'), t('Kodas'), t('Pavadinimas'), t('Kiekis'), t('Vnt.'), t('Kaina už vnt., €'), t('Suma, €'), t('Pakuotės'), t('Kiekis su pakuotėmis'), t('Apvalinimas, €'), t('Būsena')]);
    O.list.forEach((o) => o.lines.forEach((l) => row([o.groupName, o.stageName, o.delivery ? fmtD(o.delivery) : '', l.code, l.name, l.qty, l.unit, l.unitPrice, l.sum, l.packs ? l.packs + ' × ' + l.packName : '', l.roundedQty, l.roundingSum, statusName(o.status)])));
    L.push('');
    row([t('Iš viso (sąmatos medžiagos)'), '', '', '', '', '', '', '', O.list.reduce((a, o) => a + o.sum, 0)]);
    row([t('Apvalinimas iki pakuočių'), '', '', '', '', '', '', '', O.list.reduce((a, o) => a + o.rounding, 0)]);
    return '﻿' + L.join('\n');
  }
  // TK-403: pinigai užsakyme – visada 2 skaitmenys po kablelio (12,50, ne 12,5)
  const m2 = (v) => (N.Core && N.Core.num2 ? N.Core.num2(v) : N.fmtN(v, 2));
  async function ordPDF(app) {
    const { doc, setF, tx } = await pdfDoc();
    const O = orders(app), pr = partyLines(app), W = 297, M = 14;
    O.list.forEach((o, oi) => {
      if (oi) doc.addPage();
      setF(16, true); tx(t('Užsakymas tiekėjui'), M, 18);
      setF(10, false, [93, 101, 115]); tx(o.groupName + ' · ' + o.stageName + ' · ' + (app.p.name || '') + ' · ' + fmtD(Date.now()), M, 25);
      setF(9.5, false); tx(t('Statytojas: {c}', { c: pr.client || '__________________________________________' }), M, 33);
      tx(t('Pristatyti iki: {d}', { d: o.delivery ? fmtD(o.delivery) : '–' }) + '   ' + t('Tiekėjas: ______________________'), M, 39);
      let y = 49;
      const cols = [M, M + 22, M + 130, M + 152, M + 168, M + 190, M + 214, M + 246];
      const head = () => { setF(8.5, true); [t('Kodas'), t('Pavadinimas'), t('Kiekis'), t('Vnt.'), t('Kaina'), t('Suma'), t('Pakuotės'), t('Apvalinimas')].forEach((h, i) => tx(h, cols[i], y)); y += 2.5; doc.setDrawColor(200); doc.line(M, y, W - M, y); y += 5; };
      head();
      o.lines.forEach((l) => {
        if (y > 188) { doc.addPage(); y = 20; head(); }
        setF(8.5, false);
        tx(l.code, cols[0], y); tx(String(l.name).slice(0, 62), cols[1], y); tx(N.fmtN(l.qty, 2), cols[2], y); tx(l.unit, cols[3], y);
        tx(m2(l.unitPrice), cols[4], y); tx(m2(l.sum), cols[5], y); tx(l.packs ? l.packs + ' × ' + l.packName : '', cols[6], y); tx(l.roundingSum > 0.005 ? '+' + m2(l.roundingSum) : '', cols[7], y);
        y += 5.4;
      });
      y += 2; doc.line(M, y - 3, W - M, y - 3);
      setF(9.5, true); tx(t('Iš viso: {v} € (sąmatos medžiagos)', { v: m2(o.sum) }), M, y + 2);
      setF(9, false); tx(t('Apvalinimas iki pakuočių: +{v} €', { v: m2(o.rounding) }), M + 120, y + 2);
      setF(8, false, [93, 101, 115]); tx(t('Kainos su PVM, eurais.') + ' ' + t('Programa užsakymo nesiunčia – perduokite tiekėjui patys.'), M, 200);
    });
    return doc.output('blob');
  }

  /* ---------- Sąmatos skydelis: mygtukai ---------- */
  const panelCost0 = A.panelCost;
  A.panelCost = function (...a) {
    let h = panelCost0.apply(this, a);
    try {
      const sl = slots(this), st = selState(this.p), ok = sl.filter((s) => st.items[s.key] && st.items[s.key].by).length;
      const next = sl.filter((s) => s.deadline && !(st.items[s.key] && st.items[s.key].by)).sort((x, y) => x.deadline - y.deadline)[0];
      h += `<div class="grk-box"><h2>${t('Pasirinkimai ir užsakymai')}</h2><p class="mu">${t('Kliento pasirinkimai: {n}, patvirtinta {k}.', { n: sl.length, k: ok })}${next ? ' ' + t('Artimiausias terminas – {d} ({w}).', { d: fmtD(next.deadline), w: t(next.catName) }) : ''}</p>
        <div class="row"><button class="btn w" data-grk="sel">${t('Kliento pasirinkimai')}</button><button class="btn w" data-grk="ord">${t('Užsakymai tiekėjams')}</button></div></div>`;
    } catch (e) { console.warn(e); }
    return h;
  };

  /* ---------- Įvykiai ---------- */
  async function act(app, k) {
    if (k === 'sel') return selDialog(app);
    if (k === 'ord') return ordDialog(app);
    if (k === 'confirm') {
      const keys = [...document.querySelectorAll('#dlgf [data-grksel]:checked')].map((x) => x.dataset.grksel);
      const who = (document.getElementById('grk-who') || {}).value || '';
      if (!who.trim()) { app.toast(t('Įrašykite kliento vardą ir pavardę.')); return; }
      if (!keys.length) { app.toast(t('Pažymėkite, ką patvirtinti.')); return; }
      const n = await confirm(app, keys, who);
      app.toast(t('Patvirtinta: {n}. Sukurta versija.', { n }));
      return selDialog(app);
    }
    if (k === 'selpdf') { const b = await selPDF(app); return app.saveBlob(b, app.fileBase() + ' – ' + t('pasirinkimų aktas') + '.pdf'); }
    if (k === 'ordcsv') return app.saveBlob(new Blob([ordCSV(app)], { type: 'text/csv;charset=utf-8' }), app.fileBase() + ' – ' + t('užsakymai') + '.csv');
    if (k === 'ordpdf') { const b = await ordPDF(app); return app.saveBlob(b, app.fileBase() + ' – ' + t('užsakymai tiekėjams') + '.pdf'); }
  }
  function bind() {
    const on = (el, ev, fn) => el && el.addEventListener(ev, fn, true);
    on(document.getElementById('pb'), 'click', (e) => { const b = e.target.closest && e.target.closest('[data-grk]'); if (!b) return; e.stopPropagation(); act(A, b.dataset.grk); });
    const f = document.getElementById('dlgf');
    on(f, 'click', (e) => { const b = e.target.closest && e.target.closest('[data-grk]'); if (!b) return; e.preventDefault(); e.stopPropagation(); act(A, b.dataset.grk); });
    on(f, 'change', (e) => {
      const s = e.target.closest && e.target.closest('[data-grkst]');
      if (s) { setStatus(A, s.dataset.grkst, s.value); return; }
      if (e.target.id === 'grk-lead') { ordState(A.p).lead = Math.max(0, Math.min(30, +e.target.value || 0)); A.p._rev = (A.p._rev || 0) + 1; A.save(); ordDialog(A); }
    });
    const css = document.createElement('style');
    css.textContent = `.grk-tw{max-height:52vh;overflow:auto;margin:8px 0}.grk-t{width:100%;border-collapse:collapse;font-size:12.5px}.grk-t th,.grk-t td{text-align:left;padding:5px 6px;border-bottom:1px solid var(--line);vertical-align:top}.grk-t th{font-weight:600;color:var(--mut);position:sticky;top:0;background:var(--card,#fff)}.grk-sw{display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid rgba(0,0,0,.15);margin-right:6px;vertical-align:-2px}.grk-late{color:#c0392b;font-weight:600}.grk-neg{color:light-dark(#8a3b00,#ffb08f);font-weight:600}.grk-pos{color:var(--good);font-weight:600}.grk-lock{font-size:12px}.grk-dlg{width:min(1000px,88vw)}.grk-t td:nth-child(4),.grk-t td:nth-child(5),.grk-t td:nth-child(6){white-space:nowrap}`;
    document.head.appendChild(css);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();

  N.Selections = { slots, confirm, detect, pdf: selPDF };
  N.Orders = { orders, setStatus, marks, csv: ordCSV, pdf: ordPDF, groupOf };
})();
