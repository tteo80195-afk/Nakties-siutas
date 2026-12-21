/* Namo konfigūratorius – STATYB 10 ratas: MOKĖJIMŲ GRAFIKAS (tik statybininko versijoje).
   Avansai ir mokėjimai pagal grafiko etapus, medžiagų užsakymo laikas ir grynųjų srautas per mėnesius.
   Šaltiniai – KAINOS, tik skaitoma (nedubliuojama): etapų vertės ir datos – N.Statyb.progress(p) (N.Schedule.simulate; etapų suma = sąmatos suma),
   medžiagų vertė – sąmatos eilučių medžiagų dalis pagal etapą (N.Statyb.progress: matCost), pristatymo terminai – KAINŲ pirkimų sąrašo taisyklė (N.Builder.buy), darbų vertė pagal mėnesį – N.Schedule.cash(plan),
   patikros – N.Statyb.qc(p) (9 ratas). N.App.simModel / N.Builder.model čia NEKVIEČIAMI – jie įrašo p.schedule.
   Mokėjimo taisyklės (siūlymas, keičiamas; sutartis turi pirmenybę):
     avansas medžiagoms = etapo medžiagų vertė × avanso dalis, mokamas „užsakyti iki“ dieną;
     mokėjimas už atliktus darbus = etapo vertė − avansas − sulaikoma dalis, etapui pasibaigus + terminas, TIK PO PATIKROS (visi etapo patikros punktai atlikti);
     sulaikyta suma = etapo vertė × sulaikoma dalis, išmokama statybų pabaigoje po baigiamųjų patikrų.
   Duomenys: p.statyb.pay = { adv: %, ret: %, term: d., paid: { mokėjimoId: 'YYYY-MM-DD' } } (saugomi tik nenumatytieji). Sąmatos ir energijos nekeičia.
   API: N.Statyb.payPlan(p), paySet(p, { adv, ret, term }), payMark(p, id, apmokėta, data?), payCSV(p), payPdfPages(doc, p, lt), payPdf(p). */
(function (root) {
  'use strict';
  const N = (root.N = root.N || {});
  const S = (N.Statyb = N.Statyb || {});
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fn = (v, d) => (v == null || !isFinite(v) ? '—' : (+v).toFixed(d == null ? 0 : d).replace('.', N.Statyb.dc || ','));
  const eur = (v) => (N.fmtMoney ? N.fmtMoney(v) : Math.round(v) + ' €');
  const eurN = (v) => String(Math.round(v)); // CSV – skaičius be valiutos ženklo
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dstr = (d) => { d = new Date(d); return isNaN(d) ? '' : d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const addDays = (ymd, n) => { const [y, m, d] = String(ymd).split('-').map(Number); return dstr(new Date(y, m - 1, d + n)); };
  const csv = (rows) => '\ufeff' + rows.map((r) => r.map((c) => '"' + String(c == null ? '' : typeof c === 'string' ? N.Statyb.tr(c) : c).replace(/"/g, '""') + '"').join(';')).join('\r\n') + '\r\n';
  const DEF = { adv: 100, ret: 5, term: 7 };
  const ADVICE = 'Siūlomas mokėjimų grafikas – ne sutarties sąlygos ir ne teisinė ar finansinė konsultacija: avansų dydį, sulaikomas sumas ir terminus nustato jūsų sutartis su rangovu. Prieš mokėdami pasitarkite su technine priežiūra.';
  const KIND = { adv: 'Avansas medžiagoms', work: 'Už atliktus darbus', ret: 'Sulaikytos sumos išmokėjimas' };

  const store = (p) => (p && p.statyb && p.statyb.pay) || {};
  function optsOf(p) {
    const s = store(p), num = (v, d, a, b) => (v == null || !isFinite(+v) ? d : clamp(+v, a, b));
    return { adv: num(s.adv, DEF.adv, 0, 100), ret: num(s.ret, DEF.ret, 0, 20), term: Math.round(num(s.term, DEF.term, 0, 60)) };
  }
  /** Pristatymo terminas (kalendorinės dienos) sąmatos etapo medžiagoms – iš KAINŲ pirkimų sąrašo taisyklės (N.Builder.buy), lentelė čia nedubliuojama. */
  const leadC = {};
  function leadOf(ek) {
    if (ek in leadC) return leadC[ek];
    let d = 7;
    try { const r = N.Builder.buy({ plan: { startDate: Date.UTC(2027, 0, 4), stages: [{ name: ek, start: 0, est: [ek] }] }, e: { lines: [{ stage: ek, id: 'X', unit: '', name: '', qty: 1, m: 1 }] } }); if (r && r[0] && isFinite(r[0].lead)) d = r[0].lead; } catch (e) { d = 7; }
    return (leadC[ek] = d);
  }
  /** Mokėjimų planas: etapai su mokėjimais, medžiagų pirkimas, mėnesių srautas. */
  function payPlan(p) {
    let P = null;
    try { P = S.progress ? S.progress(p) : null; } catch (e) { P = null; }
    if (!P || !P.sim || !P.est) return null;
    const o = optsOf(p), paid = store(p).paid || {};
    let Q = null;
    try { Q = S.qc ? S.qc(p) : null; } catch (e) { Q = null; }
    const qcOf = (key) => { const s = Q && Q.stages.find((x) => x.key === key); return s ? { done: s.done, n: s.n, ok: s.n > 0 && s.done === s.n } : { done: 0, n: 0, ok: true }; };
    const src = P.stages.slice().sort((a, b) => a.t0 - b.t0), last = src.reduce((a, s) => (s.t1 > a.t1 ? s : a), src[0]);
    const pays = [];
    let retSum = 0;
    const stages = src.map((s) => {
      const mat = s.matCost || 0, lead = mat > 0.5 ? Math.max(...s.matEst.map(leadOf)) : null, b = mat > 0.5 ? { order: addDays(s.d0, -lead), lead, start: s.d0 } : null, ret = s.cost * o.ret / 100, adv = Math.max(0, Math.min(mat * o.adv / 100, s.cost - ret)), work = Math.max(0, s.cost - ret - adv), q = qcOf(s.key);
      retSum += ret;
      const mk = (kind, date, amount, ready, cond) => ({ id: s.key + ':' + kind, stage: s.key, step: s.step, kind, label: KIND[kind], date, amount, ready, cond, paid: paid[s.key + ':' + kind] || '' });
      const list = [];
      if (adv > 0.5) list.push(mk('adv', b.order, adv, true, 'užsakant medžiagas'));
      if (work > 0.5) list.push(mk('work', addDays(s.d1, o.term), work, q.ok, q.n ? (q.ok ? 'patikros atliktos' : `po patikros (atlikta ${q.done} iš ${q.n})`) : 'etapui pasibaigus'));
      list.forEach((x) => pays.push(x));
      return { key: s.key, kind: s.kind, step: s.step, name: s.name, d0: s.d0, d1: s.d1, cost: s.cost, mat, adv, work, ret, qc: q, order: b ? b.order : '', lead: b ? b.lead : null, start: s.d0, rows: (s.mats || []).length, pays: list };
    });
    if (retSum > 0.5) {
      const q = qcOf(last.key), allOk = !Q || Q.done === Q.n;
      pays.push({ id: 'ret', stage: last.key, step: last.step, kind: 'ret', label: KIND.ret, date: addDays(P.end, o.term), amount: retSum, ready: q.ok && allOk, cond: allOk ? 'patikros atliktos' : `po baigiamųjų patikrų (atlikta ${Q.done} iš ${Q.n})`, paid: paid.ret || '' });
    }
    pays.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    // mėnesiai: mokėjimai pagal datą; šalia – atliktų darbų vertė pagal grafiką (K: N.Schedule.cash)
    const val = {};
    try { ((N.Schedule.cash(P.sim) || {}).months || []).forEach((m) => { val[m.year + '-' + String(m.month + 1).padStart(2, '0')] = m.cost; }); } catch (e) { /* be darbų vertės stulpelio */ }
    const by = {};
    pays.forEach((x) => { const k = x.date.slice(0, 7); (by[k] = by[k] || { ym: k, adv: 0, work: 0, ret: 0 })[x.kind] += x.amount; });
    const keys = [...new Set([...Object.keys(by), ...Object.keys(val)])].sort(), months = [];
    if (keys.length) {
      let [y, m] = keys[0].split('-').map(Number); const [y1, m1] = keys[keys.length - 1].split('-').map(Number);
      let cum = 0, vcum = 0;
      for (let i = 0; i < 240 && (y < y1 || (y === y1 && m <= m1)); i++) {
        const k = y + '-' + String(m).padStart(2, '0'), r = by[k] || { ym: k, adv: 0, work: 0, ret: 0 };
        r.total = r.adv + r.work + r.ret; cum += r.total; r.cum = cum; r.value = val[k] || 0; vcum += r.value; r.valueCum = vcum;
        months.push(r);
        if (++m > 12) { m = 1; y++; }
      }
    }
    const sum = (k) => pays.filter((x) => x.kind === k).reduce((a, x) => a + x.amount, 0), paidSum = pays.filter((x) => x.paid).reduce((a, x) => a + x.amount, 0);
    return { opts: o, def: DEF, stages, pays, months, buy: stages.filter((s) => s.mat > 0.5).map((s) => ({ key: s.key, step: s.step, name: s.name, order: s.order, lead: s.lead, start: s.start, mat: s.mat, rows: s.rows, adv: s.adv })),
      total: P.cost, adv: sum('adv'), work: sum('work'), ret: sum('ret'), mat: stages.reduce((a, s) => a + s.mat, 0), paid: paidSum, left: P.cost - paidSum, extra: P.extra, start: P.start, end: P.end, maxMonth: months.reduce((a, m) => Math.max(a, m.total), 0), advice: ADVICE };
  }
  function slot(p) { if (!p.statyb || typeof p.statyb !== 'object') p.statyb = {}; if (!p.statyb.pay || typeof p.statyb.pay !== 'object') p.statyb.pay = {}; return p.statyb.pay; }
  function clean(p) {
    const m = p.statyb && p.statyb.pay; if (!m) return;
    ['adv', 'ret', 'term'].forEach((k) => { if (m[k] == null || +m[k] === DEF[k]) delete m[k]; });
    if (m.paid && !Object.keys(m.paid).length) delete m.paid;
    if (!Object.keys(m).length) delete p.statyb.pay;
    if (!Object.keys(p.statyb).length) delete p.statyb;
  }
  /** Mokėjimo taisyklės: avanso dalis nuo medžiagų (0–100 %), sulaikoma dalis (0–20 %), apmokėjimo terminas (0–60 d.). */
  function paySet(p, v) {
    if (!p || !v) return false;
    const m = slot(p), num = (x) => { const n = parseFloat(String(x).replace(',', '.')); return isFinite(n) ? n : null; };
    if (v.adv != null) { const n = num(v.adv); if (n != null) m.adv = clamp(Math.round(n), 0, 100); }
    if (v.ret != null) { const n = num(v.ret); if (n != null) m.ret = clamp(Math.round(n * 10) / 10, 0, 20); }
    if (v.term != null) { const n = num(v.term); if (n != null) m.term = clamp(Math.round(n), 0, 60); }
    clean(p);
    return true;
  }
  /** Pažymi mokėjimą apmokėtu (data – šiandien, jei nenurodyta) arba atžymi. */
  function payMark(p, id, paid, date) {
    const P = payPlan(p);
    if (!P || !P.pays.some((x) => x.id === id)) return false;
    const m = slot(p); m.paid = m.paid || {};
    if (paid) m.paid[id] = /^\d{4}-\d\d-\d\d$/.test(String(date || '')) ? String(date) : dstr(new Date()); else delete m.paid[id];
    clean(p);
    return true;
  }
  const statusOf = (x) => (x.paid ? 'apmokėta ' + x.paid : x.kind === 'adv' ? 'užsakant medžiagas' : x.ready ? 'patikros atliktos – galima mokėti' : 'mokėti ' + x.cond);
  function payCSV(p) {
    const P = payPlan(p), rows = [['Data', 'Etapas', 'Mokėjimas', 'Suma, €', 'Sąlyga', 'Apmokėta']];
    if (!P) return csv(rows);
    P.pays.forEach((x) => rows.push([x.date, x.step, x.label, eurN(x.amount), x.kind === 'adv' ? x.cond : x.ready ? 'patikros atliktos – galima mokėti' : 'mokėti ' + x.cond, x.paid]));
    rows.push(['', '', 'IŠ VISO', eurN(P.total), '', eurN(P.paid)]);
    rows.push([]);
    rows.push(['Etapas', 'Užsakyti iki', 'Pristatymo terminas, d.', 'Darbų pradžia', 'Medžiagų vertė, €', 'Avansas, €']);
    P.buy.forEach((b) => rows.push([b.step, b.order, b.lead, b.start, eurN(b.mat), eurN(b.adv)]));
    rows.push([]);
    rows.push(['Mėnuo', 'Avansai medžiagoms, €', 'Už atliktus darbus, €', 'Sulaikytos sumos, €', 'Iš viso, €', 'Kaupiamai, €', 'Atliktų darbų vertė kaupiamai, €']);
    P.months.forEach((m) => rows.push([m.ym, eurN(m.adv), eurN(m.work), eurN(m.ret), eurN(m.total), eurN(m.cum), eurN(m.valueCum)]));
    rows.push([]);
    rows.push([`Taisyklės: avansas ${fn(P.opts.adv)} % etapo medžiagų vertės, sulaikoma ${fn(P.opts.ret, P.opts.ret % 1 ? 1 : 0)} %, apmokėjimo terminas ${P.opts.term} d. po etapo pabaigos.`]);
    rows.push([ADVICE]);
    return csv(rows);
  }
  /** PDF lapai (A4 gulsčias): mokėjimai, medžiagų pirkimas, mėnesių srautas. Grąžina lapų skaičių. */
  function payPdfPages(doc, p, lt0) {
    const P = payPlan(p); if (!P) return 0;
    const asc = (s) => String(s).replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/·/g, ' ').replace(/→/g, '->').replace(/–/g, '-').replace(/[„“”]/g, '"').replace(/×/g, 'x').replace(/[  ]/g, ' ');
    const lt = (s) => { s = String(s); let t = N.Statyb.tr(s); if (t === s) t = N.Statyb.tr(asc(s)); return (lt0 || ((x) => x))(asc(t)); };
    const W = 297, M = 14, ink = () => doc.setTextColor(17, 19, 23), mut = () => doc.setTextColor(93, 101, 115);
    let y = 0, pages = 0, cols = [], title = '', sub = '';
    const head = (t, s, c, cont) => {
      title = t; sub = s; cols = c; doc.addPage(); pages++;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(16); ink(); doc.text(lt(t + (cont ? ' (tęsinys)' : '')), M, 16);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8); mut(); doc.splitTextToSize(lt(s), W - 2 * M).slice(0, 2).forEach((ln, i) => doc.text(ln, M, 21.5 + i * 3.6));
      doc.setFont('helvetica', 'bold'); doc.setFontSize(7.6); ink(); c.forEach(([tx, x, r]) => doc.text(lt(tx), M + x, 32, r ? { align: 'right' } : undefined));
      doc.setDrawColor(200, 204, 210); doc.setLineWidth(0.2); doc.line(M, 33.5, W - M, 33.5); doc.setFont('helvetica', 'normal'); y = 38;
    };
    const row = (vals, bold) => {
      if (y > 194) head(title, sub, cols, true);
      doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(7.6); ink();
      vals.forEach((v, i) => { if (v == null || v === '' || !cols[i]) return; const w = (cols[i + 1] ? cols[i + 1][1] : W - 2 * M) - cols[i][1] - 2; if (cols[i][2]) doc.text(lt(v), M + cols[i][1], y, { align: 'right' }); else doc.text(doc.splitTextToSize(lt(v), Math.max(12, w))[0], M + cols[i][1], y); });
      y += 4.6;
    };
    const rule = `Avansas ${fn(P.opts.adv)} % etapo medžiagų vertės, sulaikoma ${fn(P.opts.ret, P.opts.ret % 1 ? 1 : 0)} %, apmokėjimo terminas ${P.opts.term} d.`;
    head('Mokėjimų grafikas', ADVICE, [['Data', 0], ['Etapas', 24], ['Mokėjimas', 70], ['Suma', 150, true], ['Sąlyga', 156], ['Apmokėta', 236], ['Parašas', 258]]);
    P.pays.forEach((x) => { row([x.date, x.step, x.label, eur(x.amount), x.kind === 'adv' ? x.cond : x.ready ? 'patikros atliktos – galima mokėti' : 'mokėti ' + x.cond, x.paid || '']); doc.setDrawColor(200, 204, 210); doc.setLineWidth(0.15); if (!x.paid) doc.line(M + 236, y - 3.6, M + 254, y - 3.6); doc.line(M + 258, y - 3.6, W - M, y - 3.6); });
    row(['', '', 'IŠ VISO', eur(P.total)], true);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.6); mut(); doc.text(lt(rule), M, y + 1.5); y += 6;
    head('Medžiagų pirkimas pagal pristatymo terminus', 'Užsakyti iki = darbų pradžia − pristatymo terminas (KAINŲ pirkimų sąrašas). ' + rule, [['Etapas', 0], ['Užsakyti iki', 70], ['Pristatymo terminas, d.', 104], ['Darbų pradžia', 146], ['Medžiagų vertė', 218, true], ['Avansas', 262, true]]);
    P.buy.forEach((b) => row([b.step, b.order, String(b.lead), b.start, eur(b.mat), eur(b.adv)]));
    row(['IŠ VISO', '', '', '', eur(P.mat), eur(P.adv)], true);
    head('Grynųjų srautas per mėnesius', 'Mokėjimai pagal datą; šalia – atliktų darbų vertė pagal grafiką (kaupiamai).', [['Mėnuo', 0], ['Avansai medžiagoms', 72, true], ['Už atliktus darbus', 118, true], ['Sulaikytos sumos', 162, true], ['Iš viso', 200, true], ['Kaupiamai', 234, true], ['Darbų vertė kaupiamai', 269, true]]);
    P.months.forEach((m) => row([m.ym, m.adv ? eur(m.adv) : '-', m.work ? eur(m.work) : '-', m.ret ? eur(m.ret) : '-', eur(m.total), eur(m.cum), eur(m.valueCum)]));
    row(['IŠ VISO', eur(P.adv), eur(P.work), eur(P.ret), eur(P.total)], true);
    return pages;
  }
  async function payPdf(p) {
    const L = N._pdfLib;
    if (!L || !L.loadPdf) return null;
    await L.loadPdf();
    const { jsPDF } = root.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true });
    let FN = 'helvetica', lt = L.ascii || ((x) => x);
    try { const f = await L.loadFont(); doc.addFileToVFS('WorkSans-Regular.ttf', f.reg); doc.addFont('WorkSans-Regular.ttf', 'WorkSans', 'normal'); doc.addFileToVFS('WorkSans-Bold.ttf', f.bold); doc.addFont('WorkSans-Bold.ttf', 'WorkSans', 'bold'); FN = 'WorkSans'; lt = L.uni || ((x) => x); } catch (e) { /* be šrifto – lotyniškos raidės */ }
    const setFont = doc.setFont.bind(doc), addPage = doc.addPage.bind(doc);
    doc.setFont = (f, st, w) => setFont(f === 'helvetica' ? FN : f, st, w);
    let first = true;
    doc.addPage = () => { if (first) { first = false; return doc; } return addPage('a4', 'landscape'); };
    const n = payPdfPages(doc, p, lt), total = doc.getNumberOfPages(), today = dstr(new Date());
    for (let i = 1; i <= total; i++) { doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(93, 101, 115); doc.text(lt((p.name || 'Mano namas') + ' · ' + N.Statyb.tr('mokėjimų grafikas') + ' · ' + today), 14, 204); doc.text(i + ' / ' + total, 283, 204, { align: 'right' }); }
    payPdf.last = { pages: total, sections: n };
    return doc.output('blob');
  }
  Object.assign(S, { payPlan, paySet, payMark, payCSV, payPdfPages, payPdf, PAY_DEFAULTS: DEF });

  /* ---------- skirtukas „Mokėjimai“ ---------- */
  function chart(P) {
    if (!P.months.length) return '';
    const n = P.months.length, W = 720, H = 150, L = 6, bw = Math.max(6, Math.min(34, (W - 2 * L) / n - 4)), top = 12, base = H - 22, mx = Math.max(1, P.maxMonth), cmx = Math.max(1, P.total);
    let o = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc('Mokėjimai pagal mėnesius')}" data-pay-chart style="max-width:${W}px">`;
    const ptsC = [], ptsV = [];
    P.months.forEach((m, i) => {
      const x = L + i * ((W - 2 * L) / n) + ((W - 2 * L) / n - bw) / 2;
      let yy = base;
      [['adv', '#d9a441'], ['work', '#3b6fb6'], ['ret', '#7fa7a0']].forEach(([k, c]) => { const h = (m[k] / mx) * (base - top); if (h > 0.3) { yy -= h; o += `<rect x="${x.toFixed(1)}" y="${yy.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" fill="${c}"><title>${esc(m.ym + ' · ' + S.tr(KIND[k]) + ': ' + eur(m[k]))}</title></rect>`; } });
      if (n <= 16 || i % 2 === 0) o += `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 8}" font-size="9" text-anchor="middle" fill="currentColor" opacity=".7">${esc(m.ym.slice(2))}</text>`;
      ptsC.push((x + bw / 2).toFixed(1) + ',' + (base - (m.cum / cmx) * (base - top)).toFixed(1)); ptsV.push((x + bw / 2).toFixed(1) + ',' + (base - (m.valueCum / cmx) * (base - top)).toFixed(1));
    });
    o += `<line x1="${L}" y1="${base}" x2="${W - L}" y2="${base}" stroke="currentColor" opacity=".25"/><polyline points="${ptsC.join(' ')}" fill="none" stroke="#e8590c" stroke-width="1.6"/><polyline points="${ptsV.join(' ')}" fill="none" stroke="#2b8a3e" stroke-width="1.4" stroke-dasharray="4 3"/></svg>`;
    return o + `<p class="mu" style="margin-top:2px"><span style="color:#d9a441">■</span> avansai medžiagoms <span style="color:#3b6fb6">■</span> už atliktus darbus <span style="color:#7fa7a0">■</span> sulaikytos sumos <span style="color:#e8590c">▬</span> sumokėta kaupiamai <span style="color:#2b8a3e">┅</span> atliktų darbų vertė kaupiamai</p>`;
  }
  if (S.tab) S.tab({ id: 'pay', name: 'Mokėjimai', html(p) {
    const P = payPlan(p);
    if (!P) return '<p class="mu">Mokėjimų grafiko sudaryti nepavyko – nėra statybų grafiko duomenų.</p>';
    const o = P.opts;
    let h = `<p class="mu">Avansai ir mokėjimai pagal statybos etapus: medžiagoms – užsakant, už darbus – etapui pasibaigus ir tik po patikros. Etapų vertės, medžiagų užsakymo datos ir pristatymo terminai – iš sąmatos ir statybų grafiko.</p>
      <div class="st-pre" data-pay-note><b>Siūlomas grafikas, ne sutarties sąlygos.</b> Avansų dydį, sulaikomas sumas ir terminus nustato jūsų sutartis su rangovu; tai ne teisinė ir ne finansinė konsultacija. Prieš mokėdami pasitarkite su technine priežiūra.</div>
      <div class="st-act"><button type="button" class="btn sm" data-sx="payPdf">Atsisiųsti PDF</button><button type="button" class="btn sm" data-sx="payCsv">Mokėjimų grafikas (CSV)</button></div>
      <div class="g2" style="max-width:780px;grid-template-columns:repeat(3,1fr)"><label class="f">Avansas medžiagoms, % jų vertės<input type="text" inputmode="decimal" data-sx="payAdv" value="${fn(o.adv)}"></label><label class="f">Sulaikoma iki statybų pabaigos, %<input type="text" inputmode="decimal" data-sx="payRet" value="${fn(o.ret, o.ret % 1 ? 1 : 0)}"></label><label class="f">Apmokėjimo terminas po etapo, d.<input type="text" inputmode="numeric" data-sx="payTerm" value="${o.term}"></label></div>
      <table data-pay-sum><thead><tr><th>Iš viso</th><th class="n">Avansai medžiagoms</th><th class="n">Už atliktus darbus</th><th class="n">Sulaikytos sumos</th><th class="n">Apmokėta</th><th class="n">Liko mokėti</th></tr></thead><tbody><tr><td><b>${esc(eur(P.total))}</b></td><td class="n">${esc(eur(P.adv))}</td><td class="n">${esc(eur(P.work))}</td><td class="n">${esc(eur(P.ret))}</td><td class="n" data-pay-paid>${esc(eur(P.paid))}</td><td class="n" data-pay-left>${esc(eur(P.left))}</td></tr></tbody></table>
      <p class="mu">Suma = sąmatos suma (etapų vertės pagal statybų grafiką)${P.extra > 0 ? '; žiemos darbų priedai (' + esc(eur(P.extra)) + ') neįskaičiuoti' : ''}. Numatyta: avansas ${DEF.adv} % etapo medžiagų vertės, sulaikoma ${DEF.ret} %, terminas ${DEF.term} d. – prielaida, tikslinama pagal sutartį.</p>
      <h3>1. Mokėjimai pagal etapus</h3>
      <table data-pay-t><thead><tr><th>Data</th><th>Etapas</th><th>Mokėjimas</th><th class="n">Suma</th><th>Sąlyga</th><th>Apmokėta</th></tr></thead><tbody>${P.pays.map((x) => `<tr data-pay="${esc(x.id)}"${x.paid ? ' class="qc-done"' : ''}><td>${esc(x.date)}</td><td>${esc(x.step)}</td><td>${esc(x.label)}</td><td class="n"><b>${esc(eur(x.amount))}</b></td><td>${x.kind === 'adv' ? `<span class="mu">${esc(x.cond)}</span>` : x.ready ? '<span class="st-flag ok">patikros atliktos – galima mokėti</span>' : `<span class="st-flag">mokėti ${esc(x.cond)}</span>`}</td><td><label style="display:flex;gap:6px;align-items:center;cursor:pointer;white-space:nowrap"><input type="checkbox" data-sx="payPaid" data-id="${esc(x.id)}"${x.paid ? ' checked' : ''}><span>${x.paid ? esc(x.paid) : '<span class="mu">—</span>'}</span></label>${x.paid && !x.ready && x.kind !== 'adv' ? ' <span class="st-flag bad" data-pay-warn>apmokėta be patikros</span>' : ''}</td></tr>`).join('')}</tbody></table>
      <p class="mu">„Mokėti po patikros“ – kol skirtuke „Kontrolė“ nepažymėti visi to etapo patikros punktai. Patikras galima žymėti <button type="button" class="lnk" data-st="tab" data-tab="qc" style="border:0;background:none;color:var(--acc);cursor:pointer;padding:0;font:inherit;text-decoration:underline">skirtuke „Kontrolė“</button>.</p>
      <h3>2. Medžiagų pirkimas pagal pristatymo terminus</h3>
      <table data-pay-buy><thead><tr><th>Etapas</th><th>Užsakyti iki</th><th class="n">Pristatymo terminas, d.</th><th>Darbų pradžia</th><th class="n">Medžiagų vertė</th><th class="n">Avansas</th></tr></thead><tbody>${P.buy.map((b) => `<tr><td>${esc(b.step)} <span class="mu">${b.rows} pozicijos</span></td><td><b>${esc(b.order)}</b></td><td class="n">${b.lead}</td><td>${esc(b.start)}</td><td class="n">${esc(eur(b.mat))}</td><td class="n">${esc(eur(b.adv))}</td></tr>`).join('')}</tbody><tfoot><tr><td><b>Iš viso</b></td><td></td><td></td><td></td><td class="n">${esc(eur(P.mat))}</td><td class="n">${esc(eur(P.adv))}</td></tr></tfoot></table>
      <p class="mu">Užsakyti iki = etapo pradžia − pristatymo terminas (kalendorinės dienos); terminai – iš pirkimų sąrašo taisyklių (skiltis „Statyti“), prielaida – tikslinama pagal tiekėjų pasiūlymus.</p>
      <h3>3. Grynųjų srautas per mėnesius</h3>${chart(P)}
      <table data-pay-m><thead><tr><th>Mėnuo</th><th class="n">Avansai medžiagoms</th><th class="n">Už atliktus darbus</th><th class="n">Sulaikytos sumos</th><th class="n">Iš viso</th><th class="n">Kaupiamai</th><th class="n">Darbų vertė kaupiamai</th></tr></thead><tbody>${P.months.map((m) => `<tr><td>${esc(m.ym)}</td><td class="n">${m.adv ? esc(eur(m.adv)) : '<span class="mu">—</span>'}</td><td class="n">${m.work ? esc(eur(m.work)) : '<span class="mu">—</span>'}</td><td class="n">${m.ret ? esc(eur(m.ret)) : '<span class="mu">—</span>'}</td><td class="n"><b>${esc(eur(m.total))}</b></td><td class="n">${esc(eur(m.cum))}</td><td class="n mu">${esc(eur(m.valueCum))}</td></tr>`).join('')}</tbody></table>
      <p class="mu">„Darbų vertė kaupiamai“ – atliktų darbų vertė pagal statybų grafiką; kai „Kaupiamai“ didesnė – sumokėta daugiau, nei padaryta (avansai).</p>`;
    return h;
  }, act(el, app, ev) {
    const a = el.dataset.sx, p = app.p, base = (app.fileBase ? app.fileBase() : (p.name || 'namas')).replace(/\s+/g, ' '), dl = S.download || (() => {});
    if (a === 'payAdv') { if (ev !== 'change') return null; paySet(p, { adv: el.value }); return true; }
    if (a === 'payRet') { if (ev !== 'change') return null; paySet(p, { ret: el.value }); return true; }
    if (a === 'payTerm') { if (ev !== 'change') return null; paySet(p, { term: el.value }); return true; }
    if (a === 'payPaid') { if (ev !== 'change') return null; payMark(p, el.dataset.id, el.checked); return true; }
    if (a === 'payCsv') dl(base + ' – ' + S.tr('mokėjimų grafikas.csv'), payCSV(p), 'text/csv;charset=utf-8');
    if (a === 'payPdf') { el.disabled = true; el.textContent = S.tr('Kuriamas PDF…'); payPdf(p).then((b) => { if (b) dl(base + ' – ' + S.tr('mokėjimų grafikas.pdf'), b, 'application/pdf'); }).catch((e) => { if (N.reportError) N.reportError('statyb.pay.pdf', e); }).then(() => { el.disabled = false; el.textContent = S.tr('Atsisiųsti PDF'); }); }
    return null;
  } });
})(typeof window !== 'undefined' ? window : globalThis);
