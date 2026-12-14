/* GRK-06. Kainos neapibrėžtumas ir rezervas (agentas B2).
   Kiekviena sąmatos eilutė paveldi kainos būseną iš kainų katalogo (prices-sheet.js → N.PRICES[id].checked):
   patikrinta / nepatikrinta (katalogo eilutė „Reikia patikrinti“) / preliminarus įvertinimas (be katalogo eilutės) / savas įkainis.
   Intervalas min–tikėtina–max – pagal būsenos juostą (N.PRICE_UNC.bands, lentelė data/rules/prices/lt-kainu-neapibreztumas.json),
   siūlomas rezervas = max(bazinis, (max − tikėtina) ÷ tikėtina), suapvalinta iki 1 % – visos kainos patikrintos → rezervas = bazinis (5 %).
   API: N.PriceUnc.status(line), N.PriceUnc.summary(est) → {total, checkedShare, lo, hi, reserve, unchecked: [...]},
        N.PriceUnc.costHTML(app, est) – sąmatos viršus; N.PriceUnc.pdfPage(doc, p, lt) – „Prielaidų ir nepatikrintų kainų sąrašas“. */
(function () {
  const N = (window.N = window.N || {});
  N.PRICE_UNC = {
 "version": 1,
 "updated": "2026-12-14",
 "note": "GRK-06 kainos neapibrėžtumas ir rezervas. Eilutės būsena – iš kainų katalogo (app/js/prices-sheet.js, laukas status): „Užpildyta“ = patikrinta; „Reikia patikrinti“ ir įvertinimai be katalogo eilutės = nepatikrinta (TODO-patikrinti). Intervalų pločiai ir bazinis rezervas – prielaidos (TODO-patikrinti). Programoje – app/js/price-unc.js (N.PRICE_UNC, ta pati lentelė).",
 "bands": {
  "checked": {
   "name": "Patikrinta kaina",
   "lo": -0.05,
   "hi": 0.05
  },
  "own": {
   "name": "Savas įkainis",
   "lo": -0.05,
   "hi": 0.05
  },
  "sheet": {
   "name": "Katalogo kaina – reikia patikrinti",
   "lo": -0.1,
   "hi": 0.2
  },
  "est": {
   "name": "Preliminarus įvertinimas",
   "lo": -0.15,
   "hi": 0.3
  }
 },
 "baseReserve": 0.05,
 "src": "TODO-patikrinti: rinkos praktika – sąmatos rezervas 5–10 % (nenumatyti darbai), preliminarioms kainoms ±15–30 %; tikslinama su rangovu"
};
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const U = () => N.PRICE_UNC;
  /** Eilutės kainos būsena: 'checked' | 'own' | 'sheet' (katalogo, bet nepatikrinta) | 'est' (įvertinimas). */
  function status(l) {
    if (l.src === 'missing') return 'missing'; // E1: kainos nėra – eilutė su kiekiu ir 0 € (estimate.js / PriceBook.missing)
    if (l.src === 'own') return 'own';
    const pr = N.PRICES && N.PRICES[l.id];
    if (pr && pr.checked && l.src === 'sheet') return 'checked';
    return l.src === 'sheet' ? 'sheet' : 'est';
  }
  const verified = (st) => st === 'checked' || st === 'own';
  const MISSING = { name: 'Trūksta kainos', lo: 0, hi: 0 }; // kaina 0 € – intervalas nepritaikomas, eilutė rodoma perspėjimu
  const band = (st) => U().bands[st] || (st === 'missing' ? MISSING : U().bands.est);
  const qtyTxt = (l) => N.fmtN(l.qty, 2) + (l.unit ? ' ' + l.unit : '');
  /** Perspėjimų tekstai: „Trūksta kainos: X – kiekis Y“. */
  const missingText = (l) => t('Trūksta kainos: {n} – kiekis {q}', { n: l.name || l.id, q: qtyTxt(l) });
  function summary(est) {
    const B = U().bands;
    let total = 0, ok = 0, lo = 0, hi = 0;
    const unchecked = [];
    est.lines.forEach((l) => {
      const st = status(l), b = st === 'missing' ? MISSING : B[st] || B.est, v = l.t || 0;
      total += v; lo += v * (1 + b.lo); hi += v * (1 + b.hi);
      if (verified(st)) ok += v; else unchecked.push({ l, st });
    });
    const res = total > 0 ? Math.max(U().baseReserve, Math.ceil(((hi - total) / total) * 100 - 1e-9) / 100) : U().baseReserve;
    const missing = unchecked.filter((x) => x.st === 'missing').map((x) => x.l);
    return { total, checked: ok, checkedShare: total ? ok / total : 1, lo, hi, reserve: res, reserveSum: total * res, unchecked, missing };
  }
  /** Sąmatos viršaus blokas: patikrintų kainų dalis, intervalas, siūlomas rezervas. */
  function costHTML(app, est) {
    const S = summary(est), pc = Math.round(S.checkedShare * 100);
    const n = S.unchecked.length;
    const warn = S.missing.map((l) => `<div class="warn pmiss">${esc(missingText(l))}</div>`).join('');
    return warn + `<div class="punc"><p><b>${esc(t('Patikrintos kainos: {p} % sumos', { p: pc }))}</b>${n ? ` · ${esc(t('nepatikrintų eilučių: {n}', { n }))}` : ''}</p>` +
      `<div class="punc-r"><span>${esc(t('Intervalas'))}</span><b>${N.fmtT(S.lo)} – <u>${N.fmtT(S.total)}</u> – ${N.fmtT(S.hi)}</b></div>` +
      `<div class="punc-r"><span>${esc(t('Siūlomas rezervas'))}</span><b>${Math.round(S.reserve * 100)} % · ${N.fmtT(S.reserveSum)}</b></div>` +
      `<small>${esc(t('min – tikėtina – max: patikrintoms kainoms ±5 %, katalogo nepatikrintoms −10…+20 %, preliminarioms −15…+30 % (prielaida – tikslinama). Rezervas – ne mažiau kaip 5 %.'))}</small></div>`;
  }
  /** Statybininko PDF lapas „Prielaidų ir nepatikrintų kainų sąrašas“ (A4 gulsčias). */
  function pdfPage(doc, p, lt0, o) {
    const money = (o && o.money) || N.fmtMoney; // T33: kainų formatas (su antkainiu – export.js perduoda o.money)
    const lt = (s) => lt0(String(s).replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/[  ]/g, ' '));
    const est = N.estimate(p), S = summary(est), B = U().bands, W = 297, M = 14;
    const stageName = (s) => ((N.STAGES || []).find((x) => x.key === s) || {}).name || s;
    let y = 0;
    const head = (cont) => {
      doc.addPage();
      doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(17, 19, 23);
      doc.text(lt(t('Prielaidų ir nepatikrintų kainų sąrašas') + (cont ? ' ' + t('(tęsinys)') : '')), M, 16);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(93, 101, 115);
      doc.text(lt(t('Patikrintos kainos: {p} % sumos. Intervalas {a} – {b} – {c}. Siūlomas rezervas {r} % ({s}).', { p: Math.round(S.checkedShare * 100), a: money(S.lo), b: money(S.total), c: money(S.hi), r: Math.round(S.reserve * 100), s: money(S.reserveSum) })), M, 22);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(17, 19, 23);
      [[t('Etapas'), M], [t('Kodas'), M + 42], [t('Darbas / medžiaga'), M + 60], [t('Kiekis'), M + 170], [t('Suma'), M + 200], [t('Būsena'), M + 222]].forEach(([s, x]) => doc.text(lt(s), x, 31));
      doc.setDrawColor(200, 204, 210); doc.line(M, 32.5, W - M, 32.5);
      doc.setFont('helvetica', 'normal');
      y = 37;
    };
    head(false);
    // E1: trūkstamos kainos – pirmiausia, kad statybininkas jas matytų („Trūksta kainos: X – kiekis Y“)
    const rows = S.unchecked.slice().sort((a, b) => (b.st === 'missing') - (a.st === 'missing') || b.l.t - a.l.t);
    rows.forEach(({ l, st }) => {
      if (y > 192) head(true);
      doc.setFontSize(7.5); doc.setTextColor(17, 19, 23);
      doc.text(lt(stageName(l.stage)).slice(0, 34), M, y);
      doc.text(lt(l.id), M + 42, y);
      doc.text(doc.splitTextToSize(lt(l.name), 106)[0], M + 60, y);
      doc.text(lt(N.fmtN(l.qty, 2) + ' ' + (l.unit || '')), M + 170, y);
      doc.text(lt(money(l.t)), M + 218, y, { align: 'right' });
      doc.text(lt(st === 'missing' ? t('Trūksta kainos') + ' (0 €)' : t(band(st).name) + ` (${Math.round(band(st).lo * 100)}…+${Math.round(band(st).hi * 100)} %)`), M + 222, y);
      y += 4.6;
    });
    if (!rows.length) { doc.setFontSize(9); doc.text(lt(t('Visos sąmatos kainos patikrintos.')), M, y); y += 6; }
    if (y > 170) head(true);
    y += 4;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(17, 19, 23); doc.text(lt(t('Prielaidos')), M, y); y += 5;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(60, 66, 76);
    [
      t('Kainos su PVM, eurais; kiekiai – iš modelio (žr. „Kiekių pagrindimas“).'),
      t('Intervalai: patikrintoms kainoms ±5 %, katalogo nepatikrintoms −10…+20 %, preliminarioms −15…+30 % (prielaida – tikslinama).'),
      t('Rezervas nenumatytiems darbams – ne mažiau kaip 5 % (bazinis); nepatikrintų kainų daugiau – didesnis rezervas (max − tikėtina).'),
      t('Konstrukcijų sprendiniai (sąramos, perdangos, laikančios sienos) – su žyma „Patikrinti konstruktoriui“; jų pakeitimai gali keisti kainą.'),
      ...S.missing.map((l) => missingText(l) + ' – ' + t('į sumą įtraukta 0 €, kainą būtina nurodyti.')),
    ].forEach((s) => { doc.splitTextToSize(lt('• ' + s), W - 2 * M).forEach((ln) => { doc.text(ln, M, y); y += 4; }); });
  }
  N.PriceUnc = { status, verified, summary, costHTML, pdfPage, missingText };
})();
