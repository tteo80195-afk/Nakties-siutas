/* Namo konfigūratorius – STATYB 10 ratas: MOKĖJIMŲ GRAFIKAS (tik statybininko versijoje).
   VIENAS ŠALTINIS – KAINOS: mokėjimų įvykius, sumas, datas ir mėnesių srautą skaičiuoja N.Schedule.payments(planas, { preset | advance, retention, payDelay, preorder })
   (app/js/schedule.js), tipinės praktikos konstantos ir šaltiniai – N.PAY_TERMS (data/orders/mokejimai.json). Čia jokios mokėjimo konstantos nenustatomos:
   numatytosios reikšmės = Kainų rinkinys „tipinis“, vartotojas gali pasirinkti kitą Kainų rinkinį arba įrašyti savo sutarties reikšmes.
   Šio modulio sluoksnis: (1) „mokėti tik po patikros“ – etapo mokėjimas siejamas su 9 rato patikros punktais (N.Statyb.qc); (2) žymėjimas „apmokėta“;
   (3) gaminių išankstiniai mokėjimai (Kainų materials.prepay dalis × etapo medžiagų vertė užsakymo dieną – informacinė eilutė, jau įskaityta į etapo kainą);
   (4) langas, CSV ir PDF. Planas – N.Statyb.progress(p) (tas pats N.Schedule.simulate; N.App.simModel / N.Builder.model nekviečiami – jie įrašo p.schedule).
   Duomenys: p.statyb.pay = { preset, a: avansas %, r: sulaikoma %, d: darbo d. po akto, paid: { mokėjimoId: 'YYYY-MM-DD' } } (saugoma tik tai, kas skiriasi nuo Kainų rinkinio).
   API: N.Statyb.payPlan(p), paySet(p, { preset, adv, ret, term }), payMark(p, id, apmokėta, data?), payCSV(p), payPdfPages(doc, p, lt), payPdf(p). */
(function (root) {
  'use strict';
  const N = (root.N = root.N || {});
  const S = (N.Statyb = N.Statyb || {});
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fn = (v, d) => (v == null || !isFinite(v) ? '—' : (+v).toFixed(d == null ? 0 : d).replace('.', N.Statyb.dc || ','));
  const pc = (v) => fn(v, Math.abs(v - Math.round(v)) > 1e-9 ? 1 : 0);
  const eur = (v) => (N.fmtMoney ? N.fmtMoney(v) : Math.round(v) + ' €');
  const eurN = (v) => String(Math.round(v)); // CSV – skaičius be valiutos ženklo
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dstr = (d) => { d = new Date(d); return isNaN(d) ? '' : d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const addDays = (ymd, n) => { const [y, m, d] = String(ymd).split('-').map(Number); return dstr(new Date(y, m - 1, d + n)); };
  const csv = (rows) => '\ufeff' + rows.map((r) => r.map((c) => '"' + String(c == null ? '' : typeof c === 'string' ? N.Statyb.tr(c) : c).replace(/"/g, '""') + '"').join(';')).join('\r\n') + '\r\n';
  const REVIEW = 'Neperžiūrėta specialisto – tik pagalbinė priemonė.';
  const NOTE = 'Tipinė praktika – keiskite pagal savo sutartį. Avansą, sulaikomą dalį ir terminus nustato sutartis su rangovu; prieš mokėdami pasitarkite su technine priežiūra.';
  const KIND = { advance: 'Avansas pasirašant sutartį', stage: 'Etapo mokėjimas po akto', retention: 'Sulaikytos dalies išmokėjimas', material: 'Išankstinis mokėjimas už gaminius' };

  const T = () => (N.PAY_TERMS && N.PAY_TERMS.terms) || null;
  const presets = () => (N.PAY_TERMS && N.PAY_TERMS.presets) || {};
  const store = (p) => (p && p.statyb && p.statyb.pay) || {};
  /** Pasirinktos sąlygos: Kainų rinkinys + vartotojo įrašytos reikšmės (procentais ir darbo dienomis). */
  function termsOf(p) {
    const s = store(p), PR = presets(), key = PR[s.preset] ? s.preset : 'tipinis', b = PR[key] || {};
    const base = { adv: (b.advance || 0) * 100, ret: (b.retention || 0) * 100, term: b.payDelay != null ? b.payDelay : 0 };
    const num = (v, d, lo, hi) => (v == null || !isFinite(+v) ? d : clamp(+v, lo, hi));
    const o = { preset: key, presetName: b.name || key, adv: num(s.a, base.adv, 0, 50), ret: num(s.r, base.ret, 0, 20), term: Math.round(num(s.d, base.term, 0, 30)), base };
    o.custom = Math.abs(o.adv - base.adv) > 1e-9 || Math.abs(o.ret - base.ret) > 1e-9 || o.term !== base.term;
    return o;
  }
  /** Pristatymo terminas (kalendorinės d.) sąmatos etapo medžiagoms – iš KAINŲ pirkimų sąrašo taisyklės (N.Builder.buy); lentelė čia nedubliuojama. */
  const leadC = {};
  function leadOf(ek) {
    if (ek in leadC) return leadC[ek];
    let d = 7;
    try { const r = N.Builder.buy({ plan: { startDate: Date.UTC(2027, 0, 4), stages: [{ name: ek, start: 0, est: [ek] }] }, e: { lines: [{ stage: ek, id: 'X', unit: '', name: '', qty: 1, m: 1 }] } }); if (r && r[0] && isFinite(r[0].lead)) d = r[0].lead; } catch (e) { d = 7; }
    return (leadC[ek] = d);
  }
  S.leadOf = leadOf;
  /** Mokėjimų planas: Kainų įvykiai + patikros + žymėjimas „apmokėta“. */
  function payPlan(p) {
    if (!N.Schedule || !N.Schedule.payments || !N.PAY_TERMS) return null;
    let P = null;
    try { P = S.progress ? S.progress(p) : null; } catch (e) { P = null; }
    if (!P || !P.sim) return null;
    const o = termsOf(p), paid = store(p).paid || {}, TT = T() || {};
    let Q = null;
    try { Q = S.qc ? S.qc(p) : null; } catch (e) { Q = null; }
    const qcOf = (key) => { const s = Q && Q.stages.find((x) => x.key === key); return s ? { done: s.done, n: s.n, ok: s.n > 0 && s.done === s.n } : { done: 0, n: 0, ok: true }; };
    const allOk = !Q || Q.done === Q.n;
    // gaminių išankstiniai mokėjimai: Kainų dalis (materials.prepay) × etapo medžiagų vertė, užsakymo dieną (etapo pradžia − pristatymo terminas)
    const PP = (TT.materials && TT.materials.prepay) || {}, share = (s) => Math.max(0, ...s.matEst.map((k) => (PP[k] != null ? PP[k] : PP.default || 0)));
    const src = P.stages.slice().sort((a, b) => a.t0 - b.t0);
    const buy = src.filter((s) => s.matCost > 0.5).map((s) => { const lead = Math.max(...s.matEst.map(leadOf)), sh = share(s); return { key: s.key, kind: s.kind, step: s.step, name: s.name, start: s.d0, t0: s.t0, lead, order: addDays(s.d0, -lead), mat: s.matCost, rows: (s.mats || []).length, share: sh, prepay: s.matCost * sh }; });
    const preorder = buy.filter((b) => b.prepay > 0.5).map((b) => ({ key: b.key, name: KIND.material, wd: Math.max(0, b.t0 - Math.round(b.lead * 5 / 7)), amount: b.prepay }));
    let K;
    try { K = N.Schedule.payments(P.sim, { preset: o.preset, advance: o.adv / 100, retention: o.ret / 100, payDelay: o.term, preorder }); } catch (e) { if (N.reportError) N.reportError('statyb.pay.payments', e); return null; }
    const byKey = {}; src.forEach((s) => { byKey[s.key] = s; });
    const pays = K.events.map((e) => {
      const st = e.key ? byKey[e.key] : null, q = st ? qcOf(st.key) : null;
      let id, ready, cond;
      if (e.kind === 'advance') { id = 'adv'; ready = true; cond = 'pasirašant sutartį'; }
      else if (e.kind === 'retention') { id = 'ret'; ready = allOk; cond = allOk ? 'patikros atliktos' : `po visų patikrų (atlikta ${Q.done} iš ${Q.n})`; }
      else if (e.kind === 'material') { id = e.key + ':mat'; ready = true; cond = 'užsakant gaminius'; }
      else { id = e.key + ':stage'; ready = q.ok; cond = q.n ? (q.ok ? 'patikros atliktos' : `po patikros (atlikta ${q.done} iš ${q.n})`) : 'po etapo akto'; }
      return { id, kind: e.kind, key: e.key || null, step: st ? st.step : '', label: KIND[e.kind] || e.short || e.label, date: dstr(e.date), amount: e.amount, info: e.kind === 'material', ready, cond, paid: paid[id] || '' };
    });
    const real = pays.filter((x) => !x.info);
    let cp = 0, cc = 0;
    const months = K.months.map((m) => { cp += m.pay; cc += m.cost; return { ym: m.year + '-' + String(m.month + 1).padStart(2, '0'), pay: m.pay, cost: m.cost, net: m.net, payCum: cp, costCum: cc, gap: m.cum }; });
    const sum = (k) => real.filter((x) => x.kind === k).reduce((a, x) => a + x.amount, 0), paidSum = real.filter((x) => x.paid).reduce((a, x) => a + x.amount, 0);
    const stages = src.map((s) => { const e = pays.find((x) => x.id === s.key + ':stage'); return { key: s.key, kind: s.kind, step: s.step, name: s.name, d0: s.d0, d1: s.d1, cost: s.costX, pay: e ? e.amount : 0, date: e ? e.date : '', qc: qcOf(s.key) }; });
    const srcs = ['advance', 'stagePayment', 'retention', 'loan'].map((k) => (TT[k] && TT[k].sources) || []).reduce((a, x) => a.concat(x), []);
    return { terms: o, kterms: K.terms, presets: Object.keys(presets()).map((k) => ({ id: k, name: presets()[k].name || k })), stages, pays, months, buy,
      total: K.total, advance: sum('advance'), stage: sum('stage'), retention: sum('retention'), prepay: pays.filter((x) => x.info).reduce((a, x) => a + x.amount, 0), paid: paidSum, left: K.total - paidSum, peakGap: K.peakGap,
      warnAdv: TT.advance && TT.advance.warn != null && o.adv / 100 > TT.advance.warn + 1e-9 ? TT.advance.warn * 100 : null, advRange: TT.advance ? [TT.advance.min * 100, TT.advance.max * 100] : null,
      extra: P.extra, start: P.start, end: P.end, maxMonth: months.reduce((a, m) => Math.max(a, m.pay, m.cost), 0), disclaimer: K.disclaimer, review: REVIEW, note: NOTE, reviewed: false, sources: srcs,
      notes: { advance: (TT.advance || {}).note || '', stage: (TT.stagePayment || {}).note || '', retention: (TT.retention || {}).note || '', materials: (TT.materials || {}).note || '' } };
  }
  function slot(p) { if (!p.statyb || typeof p.statyb !== 'object') p.statyb = {}; if (!p.statyb.pay || typeof p.statyb.pay !== 'object') p.statyb.pay = {}; return p.statyb.pay; }
  function clean(p) {
    const m = p.statyb && p.statyb.pay; if (!m) return;
    const PR = presets(), key = PR[m.preset] ? m.preset : 'tipinis', b = PR[key] || {};
    if (key === 'tipinis') delete m.preset;
    if (m.a != null && Math.abs(+m.a - (b.advance || 0) * 100) < 1e-9) delete m.a;
    if (m.r != null && Math.abs(+m.r - (b.retention || 0) * 100) < 1e-9) delete m.r;
    if (m.d != null && +m.d === (b.payDelay != null ? b.payDelay : 0)) delete m.d;
    if (m.paid && !Object.keys(m.paid).length) delete m.paid;
    if (!Object.keys(m).length) delete p.statyb.pay;
    if (!Object.keys(p.statyb).length) delete p.statyb;
  }
  /** Sąlygos: Kainų rinkinys (preset) arba savo reikšmės – avansas 0–50 % sutarties kainos, sulaikoma 0–20 %, mokėjimas 0–30 darbo d. po etapo akto. */
  function paySet(p, v) {
    if (!p || !v) return false;
    const m = slot(p), num = (x) => { const n = parseFloat(String(x).replace(',', '.')); return isFinite(n) ? n : null; };
    if (v.preset != null && presets()[v.preset]) { m.preset = v.preset; delete m.a; delete m.r; delete m.d; } // pasirinkus rinkinį – jo reikšmės
    if (v.adv != null) { const n = num(v.adv); if (n != null) m.a = clamp(Math.round(n * 10) / 10, 0, 50); }
    if (v.ret != null) { const n = num(v.ret); if (n != null) m.r = clamp(Math.round(n * 10) / 10, 0, 20); }
    if (v.term != null) { const n = num(v.term); if (n != null) m.d = clamp(Math.round(n), 0, 30); }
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
  const condOf = (x) => (x.kind === 'stage' || x.kind === 'retention' ? (x.ready ? 'patikros atliktos – galima mokėti' : 'mokėti ' + x.cond) : x.cond);
  const ruleOf = (P) => `Avansas ${pc(P.terms.adv)} % sutarties kainos, sulaikoma ${pc(P.terms.ret)} %, mokėjimas per ${P.terms.term} darbo d. po etapo akto.`;
  function payCSV(p) {
    const P = payPlan(p), rows = [['Data', 'Etapas', 'Mokėjimas', 'Suma, €', 'Sąlyga', 'Apmokėta']];
    if (!P) return csv(rows);
    P.pays.forEach((x) => rows.push([x.date, x.step, x.label + (x.info ? ' (informacinė eilutė – įskaityta į etapo kainą)' : ''), eurN(x.amount), condOf(x), x.paid]));
    rows.push(['', '', 'IŠ VISO', eurN(P.total), '', eurN(P.paid)]);
    rows.push([]);
    rows.push(['Mėnuo', 'Mokėjimai, €', 'Atliktų darbų vertė, €', 'Skirtumas, €', 'Mokėjimai kaupiamai, €', 'Darbų vertė kaupiamai, €']);
    P.months.forEach((m) => rows.push([m.ym, eurN(m.pay), eurN(m.cost), eurN(m.net), eurN(m.payCum), eurN(m.costCum)]));
    rows.push([]);
    rows.push([ruleOf(P)]);
    rows.push([REVIEW + ' ' + NOTE]);
    rows.push([P.disclaimer]);
    P.sources.forEach((s) => rows.push(['Šaltinis', s.t, s.url, s.date]));
    return csv(rows);
  }
  /** PDF lapai (A4 gulsčias): mokėjimai ir mėnesių srautas. Grąžina lapų skaičių. */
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
    const para = (t) => { doc.setFont('helvetica', 'normal'); doc.setFontSize(7.6); mut(); doc.splitTextToSize(lt(t), W - 2 * M).forEach((ln) => { if (y > 196) head(title, sub, cols, true); doc.text(ln, M, y); y += 3.8; }); y += 1.2; };
    head('Mokėjimų grafikas', REVIEW + ' ' + NOTE, [['Data', 0], ['Etapas', 24], ['Mokėjimas', 66], ['Suma', 150, true], ['Sąlyga', 156], ['Apmokėta', 236], ['Parašas', 258]]);
    P.pays.forEach((x) => { row([x.date, x.step, x.label + (x.info ? ' (informacinė)' : ''), eur(x.amount), condOf(x), x.paid || '']); doc.setDrawColor(200, 204, 210); doc.setLineWidth(0.15); if (!x.paid) doc.line(M + 236, y - 3.6, M + 254, y - 3.6); doc.line(M + 258, y - 3.6, W - M, y - 3.6); });
    row(['', '', 'IŠ VISO', eur(P.total)], true);
    y += 1.5; para(ruleOf(P)); para(P.disclaimer);
    if (P.sources.length) para('Šaltiniai (KAINOS, N.PAY_TERMS): ' + P.sources.map((s) => s.t + ' – ' + s.url).join('; '));
    head('Grynųjų srautas per mėnesius', 'Mokėjimai pagal datą ir atliktų darbų vertė pagal statybų grafiką; skirtumas rodo, kada sumokėta daugiau, nei padaryta (avansas), ir kada – mažiau.', [['Mėnuo', 0], ['Mokėjimai', 80, true], ['Atliktų darbų vertė', 130, true], ['Skirtumas', 172, true], ['Mokėjimai kaupiamai', 222, true], ['Darbų vertė kaupiamai', 269, true]]);
    P.months.forEach((m) => row([m.ym, m.pay ? eur(m.pay) : '-', m.cost ? eur(m.cost) : '-', eur(m.net), eur(m.payCum), eur(m.costCum)]));
    row(['IŠ VISO', eur(P.total), eur(P.total)], true);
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
  Object.assign(S, { payPlan, paySet, payMark, payCSV, payPdfPages, payPdf });

  /* ---------- skirtukas „Mokėjimai“ ---------- */
  function chart(P) {
    if (!P.months.length) return '';
    const n = P.months.length, W = 720, H = 150, L = 6, slotW = (W - 2 * L) / n, bw = Math.max(4, Math.min(16, slotW / 2 - 2)), top = 12, base = H - 22, mx = Math.max(1, P.maxMonth), cmx = Math.max(1, P.total);
    let o = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc('Mokėjimai pagal mėnesius')}" data-pay-chart style="max-width:${W}px">`;
    const ptsP = [], ptsC = [];
    P.months.forEach((m, i) => {
      const cx = L + i * slotW + slotW / 2;
      [[m.pay, '#3b6fb6', -bw - 1, 'Mokėjimai'], [m.cost, '#9aa3ad', 1, 'Atliktų darbų vertė']].forEach(([v, c, dx, nm]) => { const h = (v / mx) * (base - top); if (h > 0.3) o += `<rect x="${(cx + dx).toFixed(1)}" y="${(base - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" fill="${c}"><title>${esc(m.ym + ' · ' + S.tr(nm) + ': ' + eur(v))}</title></rect>`; });
      if (n <= 16 || i % 2 === 0) o += `<text x="${cx.toFixed(1)}" y="${H - 8}" font-size="9" text-anchor="middle" fill="currentColor" opacity=".7">${esc(m.ym.slice(2))}</text>`;
      ptsP.push(cx.toFixed(1) + ',' + (base - (m.payCum / cmx) * (base - top)).toFixed(1)); ptsC.push(cx.toFixed(1) + ',' + (base - (m.costCum / cmx) * (base - top)).toFixed(1));
    });
    o += `<line x1="${L}" y1="${base}" x2="${W - L}" y2="${base}" stroke="currentColor" opacity=".25"/><polyline points="${ptsP.join(' ')}" fill="none" stroke="#e8590c" stroke-width="1.6"/><polyline points="${ptsC.join(' ')}" fill="none" stroke="#2b8a3e" stroke-width="1.4" stroke-dasharray="4 3"/></svg>`;
    return o + `<p class="mu" style="margin-top:2px"><span style="color:#3b6fb6">■</span> mokėjimai <span style="color:#9aa3ad">■</span> atliktų darbų vertė <span style="color:#e8590c">▬</span> sumokėta kaupiamai <span style="color:#2b8a3e">┅</span> atliktų darbų vertė kaupiamai</p>`;
  }
  if (S.tab) S.tab({ id: 'pay', name: 'Mokėjimai', html(p) {
    const P = payPlan(p);
    if (!P) return '<p class="mu">Mokėjimų grafiko sudaryti nepavyko – nėra statybų grafiko duomenų.</p>';
    const o = P.terms;
    let h = `<p class="mu">Avansas pasirašant sutartį, etapų mokėjimai po akto – tik po patikros, sulaikyta dalis – statybų pabaigoje. Sumas, datas ir mėnesių srautą skaičiuoja tas pats mokėjimų grafikas kaip skiltyje „Statyti“ (tipinė praktika su šaltiniais).</p>
      <div class="st-pre" data-pay-note><span class="st-flag">neperžiūrėta specialisto – tik pagalbinė priemonė</span> <b>Tipinė praktika – keiskite pagal savo sutartį.</b> Avansą, sulaikomą dalį ir terminus nustato sutartis su rangovu; prieš mokėdami pasitarkite su technine priežiūra. <span data-pay-dis>${esc(P.disclaimer)}</span></div>
      <div class="st-act"><button type="button" class="btn sm" data-sx="payPdf">Atsisiųsti PDF</button><button type="button" class="btn sm" data-sx="payCsv">Mokėjimų grafikas (CSV)</button></div>
      <div class="g2" style="max-width:980px;grid-template-columns:1.3fr repeat(3,1fr)"><label class="f">Sąlygų rinkinys (tipinė praktika)<select data-sx="payPreset">${P.presets.map((x) => `<option value="${esc(x.id)}"${x.id === o.preset ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label><label class="f">Avansas pasirašant sutartį, %<input type="text" inputmode="decimal" data-sx="payAdv" value="${pc(o.adv)}"></label><label class="f">Sulaikoma dalis, %<input type="text" inputmode="decimal" data-sx="payRet" value="${pc(o.ret)}"></label><label class="f">Mokėjimas po etapo akto, darbo d.<input type="text" inputmode="numeric" data-sx="payTerm" value="${o.term}"></label></div>
      <p class="mu" data-pay-terms>${o.custom ? '<span class="st-flag">savo reikšmės</span> Rinkinio „' + esc(o.presetName) + '“ reikšmės: avansas ' + pc(o.base.adv) + ' %, sulaikoma ' + pc(o.base.ret) + ' %, ' + o.base.term + ' darbo d.' : 'Reikšmės – iš rinkinio „' + esc(o.presetName) + '“; įrašykite savo sutarties reikšmes, jei jos kitokios.'}${P.advRange ? ' Tipinis avansas ' + pc(P.advRange[0]) + '–' + pc(P.advRange[1]) + ' %.' : ''}${P.warnAdv != null ? ' <span class="st-flag bad" data-pay-advwarn>avansas didesnis nei tipinė praktika (iki ' + pc(P.warnAdv) + ' %)</span>' : ''}</p>
      <table data-pay-sum><thead><tr><th>Sutarties kaina</th><th class="n">Avansas</th><th class="n">Etapų mokėjimai</th><th class="n">Sulaikyta dalis</th><th class="n">Apmokėta</th><th class="n">Liko mokėti</th></tr></thead><tbody><tr><td><b>${esc(eur(P.total))}</b></td><td class="n">${esc(eur(P.advance))}</td><td class="n">${esc(eur(P.stage))}</td><td class="n">${esc(eur(P.retention))}</td><td class="n" data-pay-paid>${esc(eur(P.paid))}</td><td class="n" data-pay-left>${esc(eur(P.left))}</td></tr></tbody></table>
      <p class="mu">Sutarties kaina = sąmatos suma (etapų vertės pagal statybų grafiką)${P.extra > 0 ? '; žiemos darbų priedai (' + esc(eur(P.extra)) + ') neįskaičiuoti' : ''}.${(() => { const e = N.estimate(p).total, d = P.total - e; return Math.abs(d) >= 0.5 && Math.abs(d) < 10 ? ` <span data-pay-round>Etapų vertės grafike suapvalintos iki euro, todėl suma nuo sąmatos (${esc(eur(e))}) skiriasi ${fn(Math.abs(d), 2)} €.</span>` : ''; })()} Avansas įskaitomas proporcingai kiekvieno etapo mokėjimui.</p>
      <h3>1. Mokėjimai</h3>
      <table data-pay-t><thead><tr><th>Data</th><th>Etapas</th><th>Mokėjimas</th><th class="n">Suma</th><th>Sąlyga</th><th>Apmokėta</th></tr></thead><tbody>${P.pays.map((x) => `<tr data-pay="${esc(x.id)}" data-kind="${x.kind}"${x.paid ? ' class="qc-done"' : ''}><td>${esc(x.date)}</td><td>${esc(x.step)}</td><td>${esc(x.label)}${x.info ? ' <span class="mu">(informacinė eilutė – įskaityta į etapo kainą)</span>' : ''}</td><td class="n">${x.info ? `<span class="mu">${esc(eur(x.amount))}</span>` : `<b>${esc(eur(x.amount))}</b>`}</td><td>${x.kind === 'stage' || x.kind === 'retention' ? (x.ready ? '<span class="st-flag ok">patikros atliktos – galima mokėti</span>' : `<span class="st-flag">mokėti ${esc(x.cond)}</span>`) : `<span class="mu">${esc(x.cond)}</span>`}</td><td><label style="display:flex;gap:6px;align-items:center;cursor:pointer;white-space:nowrap"><input type="checkbox" data-sx="payPaid" data-id="${esc(x.id)}"${x.paid ? ' checked' : ''}><span>${x.paid ? esc(x.paid) : '<span class="mu">—</span>'}</span></label>${x.paid && !x.ready ? ' <span class="st-flag bad" data-pay-warn>apmokėta be patikros</span>' : ''}</td></tr>`).join('')}</tbody></table>
      <p class="mu">„Mokėti po patikros“ – kol skirtuke „Kontrolė“ nepažymėti visi to etapo patikros punktai. Patikras galima žymėti <button type="button" class="lnk" data-st="tab" data-tab="qc" style="border:0;background:none;color:var(--acc);cursor:pointer;padding:0;font:inherit;text-decoration:underline">skirtuke „Kontrolė“</button>. Išankstiniai mokėjimai už gaminius (langai, stogo danga, fasadas, baldai) – tipinė užsakymo dalis; jie jau įskaityti į etapo kainą ir bendros sumos nedidina.</p>
      <h3>2. Grynųjų srautas per mėnesius</h3>${chart(P)}
      <table data-pay-m><thead><tr><th>Mėnuo</th><th class="n">Mokėjimai</th><th class="n">Atliktų darbų vertė</th><th class="n">Skirtumas</th><th class="n">Mokėjimai kaupiamai</th><th class="n">Darbų vertė kaupiamai</th></tr></thead><tbody>${P.months.map((m) => `<tr><td>${esc(m.ym)}</td><td class="n">${m.pay ? '<b>' + esc(eur(m.pay)) + '</b>' : '<span class="mu">—</span>'}</td><td class="n">${m.cost ? esc(eur(m.cost)) : '<span class="mu">—</span>'}</td><td class="n mu">${esc(eur(m.net))}</td><td class="n">${esc(eur(m.payCum))}</td><td class="n mu">${esc(eur(m.costCum))}</td></tr>`).join('')}</tbody></table>
      <p class="mu">Kai „Mokėjimai kaupiamai“ didesni už „Darbų vertė kaupiamai“ – sumokėta daugiau, nei padaryta (avansas); kai mažesni – rangovas dirba savo lėšomis. Didžiausias toks skirtumas rangovo nenaudai: ${esc(eur(P.peakGap))}.</p>
      <details data-pay-src><summary>Tipinės praktikos šaltiniai (${P.sources.length})</summary><ul class="mu">${P.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.t)}</a> (${esc(s.date)})</li>`).join('')}</ul><p class="mu">${esc(P.notes.advance)} ${esc(P.notes.stage)} ${esc(P.notes.retention)} ${esc(P.notes.materials)}</p></details>`;
    return h;
  }, act(el, app, ev) {
    const a = el.dataset.sx, p = app.p, base = (app.fileBase ? app.fileBase() : (p.name || 'namas')).replace(/\s+/g, ' '), dl = S.download || (() => {});
    if (a === 'payPreset') { if (ev !== 'change') return null; paySet(p, { preset: el.value }); return true; }
    if (a === 'payAdv') { if (ev !== 'change') return null; paySet(p, { adv: el.value }); return true; }
    if (a === 'payRet') { if (ev !== 'change') return null; paySet(p, { ret: el.value }); return true; }
    if (a === 'payTerm') { if (ev !== 'change') return null; paySet(p, { term: el.value }); return true; }
    if (a === 'payPaid') { if (ev !== 'change') return null; payMark(p, el.dataset.id, el.checked); return true; }
    if (a === 'payCsv') dl(base + ' – ' + S.tr('mokėjimų grafikas.csv'), payCSV(p), 'text/csv;charset=utf-8');
    if (a === 'payPdf') { el.disabled = true; el.textContent = S.tr('Kuriamas PDF…'); payPdf(p).then((b) => { if (b) dl(base + ' – ' + S.tr('mokėjimų grafikas.pdf'), b, 'application/pdf'); }).catch((e) => { if (N.reportError) N.reportError('statyb.pay.pdf', e); }).then(() => { el.disabled = false; el.textContent = S.tr('Atsisiųsti PDF'); }); }
    return null;
  } });
})(typeof window !== 'undefined' ? window : globalThis);
