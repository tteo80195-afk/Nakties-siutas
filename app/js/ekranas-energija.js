/* EKRANAS – langas „Energija“: vienas aiškus vaizdas, ką namas suvartoja ir pasigamina (sritis EKRANAS – tik sąsaja, skaičiavimai kitų):
   – saulės elektrinė: stogo moduliai – IŠORĖ (N.Core.facade.solarModel, p.exterior.solar), galia inžinerijoje – p.utilities.solar (kWp);
   – poreikis, gamyba, energinė klasė, metinės sąnaudos – P / STATYB normos (N.Norms.energy: Qh, Qdhw, elec, pv, pvUsed, cls, costYear);
     metinė gamyba – programos prielaida 950 kWh/kWp per metus (norms.js), rodoma su šaltiniu ir intervalu;
   – šildymo galia – inžinerijos modelis (N.Eng.view: heat.loss.src.size, kW);
   – investicija – K sąmata (N.estimate su PV ir be jo), šildymo šaltinių palyginimas – K N.Levels.compare (investicija ir sąnaudos atskirai).
   Jokių pažadų: ženklelis „skaičiavimas apytikslis“, be atsipirkimo metų. PV galios keitimas – tik esami laukai (A.commit, atšaukiama).
   Įėjimai: Išorės skydelyje „Energija“, meniu „Projektas“ – „Energija ir saulės elektrinė“. API: N.EkEnergija.open(), .close(), .data(p). */
(function () {
  'use strict';
  const N = (window.N = window.N || {});
  const $ = (s) => document.querySelector(s);
  const t = (s, v) => (N.t ? N.t(s, v) : v ? s.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m)) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = (v) => (v == null ? '–' : N.fmtMoney ? N.fmtMoney(v) : Math.round(v) + ' €');
  const kwh = (v) => (v == null ? '–' : Math.round(v / 10) * 10 >= 10000 ? (Math.round(v / 100) * 100).toLocaleString('lt-LT') : Math.round(v).toLocaleString('lt-LT'));
  const f1 = (v) => (v == null ? '–' : N.fmtN ? N.fmtN(v, 1) : (+v).toFixed(1));
  const A = () => N.App;
  const YIELD = 950; // kWh / kWp per metus – programos prielaida (norms.js: pv = solar × 950)
  const KWP = [0, 3, 5, 8, 10];
  const clone = (p) => JSON.parse(JSON.stringify(p));
  const E = (N.EkEnergija = {});

  function en(p) { try { return N.Norms && N.Norms.energy ? N.Norms.energy(p) : null; } catch (e) { return null; } }
  function heatKW(p) { try { const d = N.Eng && N.Eng.view ? N.Eng.view(p) : null, s = d && d.sum && d.sum.heat && d.sum.heat.loss && d.sum.heat.loss.src; return s && s.size > 0 ? +s.size : null; } catch (e) { return null; } }
  function total(p) { try { return N.estimate(p).total; } catch (e) { return null; } }
  /** Visi lango skaičiai: dabartinis projektas ir tas pats be saulės elektrinės. */
  E.data = function (p) {
    p = p || (A() && A().p);
    if (!p) return null;
    const U = p.utilities || {}, kW = +U.solar || 0;
    let roof = null; try { roof = N.Core && N.Core.facade && N.Core.facade.solarModel ? N.Core.facade.solarModel(p) : null; if (roof && roof.implied) roof = null; } catch (e) { roof = null; }
    const q = clone(p); q.utilities = Object.assign({}, q.utilities, { solar: 0 }); if (q.exterior) delete q.exterior.solar; q._rev = (q._rev || 0) + 1;
    const now = en(p), base = en(q);
    const inv = kW > 0 || (roof && roof.on) ? (() => { const a = total(p), b = total(q); return a != null && b != null ? a - b : null; })() : 0;
    // KAINOS: saulės elektrinės eilutės (NAM-SAE-02 už kWp, ELE-06, NAM-KAU) – „preliminari“ ir paramos pastaba (N.PriceUnc.pvNote; tik informacija)
    let est = null; try { est = N.estimate(p); } catch (e) { est = null; }
    const PU = N.PriceUnc, pvL = est && est.lines ? est.lines.filter((l) => /^(NAM-SAE|ELE-06|NAM-KAU)/.test(l.id) && l.t > 0) : [];
    const prelim = !!(PU && PU.isPrelim && pvL.some((l) => { try { return PU.isPrelim(l); } catch (e) { return false; } }));
    const invR = inv > 0 && prelim && PU.rangeOf ? PU.rangeOf(inv, 'est') : null;
    const pvNote = PU && PU.pvNote && est ? (() => { try { return PU.pvNote(est); } catch (e) { return ''; } })() : '';
    return { kW, roofKW: roof && roof.on ? roof.kW : 0, roofN: roof && roof.on ? roof.n : 0, now, base, inv, invR, prelim, pvNote, heatKW: heatKW(p), yieldKWh: kW * YIELD };
  };

  /* ---------- langas ---------- */
  let dlg = null;
  function shell() {
    if (dlg) return dlg;
    dlg = document.createElement('div');
    dlg.id = 'ekEnergy'; dlg.className = 'ek-kdlg'; dlg.hidden = true;
    dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-label', t('Energija'));
    dlg.innerHTML = `<div class="ek-kbox ek-ebox"><div class="ek-khead"><h2>${esc(t('Energija'))}</h2><span class="ek-eapx" title="${esc(t('Supaprastintas skaičiavimas pagal STR 2.01.02:2016 iš projekto duomenų – ne energinio naudingumo sertifikatas ir ne pažadas.'))}">${esc(t('skaičiavimas apytikslis'))}</span><button type="button" class="btn ek-kx" aria-label="${esc(t('Uždaryti'))}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg><span>${esc(t('Uždaryti'))}</span></button></div><div id="ekEBody"></div></div>`;
    document.body.appendChild(dlg);
    dlg.addEventListener('mousedown', (e) => { if (e.target === dlg) E.close(); });
    dlg.querySelector('.ek-kx').addEventListener('click', () => E.close());
    dlg.addEventListener('click', (e) => { const b = e.target.closest('[data-ekw]'); if (b) setKW(+b.dataset.ekw); if (e.target.closest('[data-estat]')) { E.close(); N.Statyb.open(A(), 'energy'); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dlg && !dlg.hidden) { e.stopPropagation(); E.close(); } }, true);
    return dlg;
  }
  const cls = (e) => (e ? `<span class="ek-ecls" style="background:${esc(e.color || '#555')}">${esc(e.cls)}</span>` : '–');
  function render() {
    const d = shell(), D = E.data();
    if (!D) return;
    const n = D.now || {}, b = D.base || {};
    const cmpRows = (() => { try { const C = N.Levels && N.Levels.compare ? N.Levels.compare(A().p) : null; return C ? C.rows.filter((r) => r.kind === 'heat').sort((x, y) => (x.ann || 0) - (y.ann || 0)) : []; } catch (e) { return []; } })();
    const cur = (A().p.utilities || {}).heat || 'INZ-02';
    const sgn = (v) => (v == null ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + money(Math.abs(v)));
    d.querySelector('#ekEBody').innerHTML =
      `<section class="ek-esec"><h3>☀ ${esc(t('Saulės elektrinė'))}</h3>
        <div class="ek-erow" role="group" aria-label="${esc(t('Saulės elektrinės galia'))}">${KWP.map((k) => `<button type="button" class="chip${Math.abs(D.kW - k) < 0.01 ? ' on' : ''}" data-ekw="${k}" aria-pressed="${Math.abs(D.kW - k) < 0.01}">${k ? esc(t('{k} kWp', { k })) : esc(t('Nėra'))}</button>`).join('')}</div>
        <div class="ek-ekpi"><div><span>${esc(t('Galia'))}</span><b>${f1(D.kW)} kWp</b><small>${D.roofN ? esc(t('stogo moduliai (Išorė): {n} vnt., {k} kWp', { n: D.roofN, k: f1(D.roofKW) })) : esc(t('moduliai ant stogo – Išorė → Stogas → Saulės elektrinė'))}</small></div>
          <div><span>${esc(t('Metinė gamyba'))}</span><b>≈ ${kwh(D.yieldKWh)} kWh</b><small>${esc(t('prielaida {y} kWh/kWp per metus; Lietuvoje orientacinis intervalas ~900–1 050 (PVGIS, EK JRC), priklauso nuo krypties ir šešėlių', { y: YIELD }))}</small></div>
          <div><span>${esc(t('Investicija'))}${D.prelim ? ` <em class="ek-kpre">${esc(t('preliminari'))}</em>` : ''}</span><b>${D.inv ? money(D.inv) : '–'}</b><small>${D.invR ? esc(t('intervalas {a}–{b}', { a: money(D.invR.lo), b: money(D.invR.hi) })) + '; ' : ''}${esc(t('sąmatos skirtumas su elektrine ir be jos'))}</small></div></div>${D.inv ? D.pvNote || '' : ''}</section>` +
      `<section class="ek-esec"><h3>🔥 ${esc(t('Poreikis per metus'))}</h3>
        <table class="ek-etbl"><tbody>
          <tr><td>${esc(t('Šildymas'))}</td><td class="n">${kwh(n.Qh)} kWh</td></tr>
          <tr><td>${esc(t('Karštas vanduo'))}</td><td class="n">${kwh(n.Qdhw)} kWh</td></tr>
          <tr><td>${esc(t('Elektra (šilumos siurblys, ventiliatoriai)'))}</td><td class="n">${kwh(n.elec)} kWh</td></tr>
          <tr><td>${esc(t('Iš saulės elektrinės panaudojama'))}</td><td class="n">${kwh(n.pvUsedM != null && typeof n.pvUsedM === 'number' ? n.pvUsedM : Math.min(n.pv || 0, n.elec || 0))} kWh</td></tr>
          <tr><td>${esc(t('Šildymo galia (projektinė)'))}</td><td class="n">${D.heatKW ? '≈ ' + f1(D.heatKW) + ' kW' : '–'}</td></tr>
          <tr><td>${esc(t('Šilumos šaltinis'))}</td><td class="n">${esc(n.heatName || (N.HEATING && N.HEATING[cur || 'INZ-02'] && N.HEATING[cur || 'INZ-02'].name) || '–')}</td></tr>
        </tbody></table></section>` +
      `<section class="ek-esec"><h3>🏷 ${esc(t('Energinė klasė ir metinės sąnaudos'))}</h3>
        <table class="ek-etbl ek-ecmp"><thead><tr><th></th><th>${esc(t('Be saulės elektrinės'))}</th><th>${esc(t('Dabar'))}</th></tr></thead><tbody>
          <tr><td>${esc(t('Energinė klasė'))}</td><td>${cls(b)}</td><td>${cls(n)}</td></tr>
          <tr><td>${esc(t('Energijos sąnaudos per metus'))}</td><td class="n">${money(b.costYear)}</td><td class="n">${money(n.costYear)}</td></tr>
        </tbody></table>
        ${gapHtml()}
        ${cmpRows.length ? `<details class="ek-edet"><summary>${esc(t('Šildymo šaltiniai: investicija ir metinės sąnaudos atskirai'))}</summary><table class="ek-etbl"><thead><tr><th>${esc(t('Šaltinis'))}</th><th class="n">${esc(t('Investicija'))}</th><th class="n">${esc(t('Sąnaudos / m.'))}</th></tr></thead><tbody>${cmpRows.map((r) => `<tr${r.id === cur ? ' class="on"' : ''}><td>${esc(t(r.name))}${r.id === cur ? ' ✓' : ''}</td><td class="n">${sgn(r.dInv)}</td><td class="n">${r.ann != null ? money(r.ann) : '–'}</td></tr>`).join('')}</tbody></table><p class="mu">${esc(t('Investicijos skirtumas – palyginti su dabartiniu šaltiniu (Kainų sąmata); sąnaudos – normų skaičiavimas.'))}</p></details>` : ''}</section>` +
      `<p class="ek-enote">${esc(t('Skaičiavimas apytikslis: supaprastintai pagal STR 2.01.02:2016 iš projekto duomenų. Tai ne energinio naudingumo sertifikatas ir ne pažadas – tikrosios sąnaudos priklauso nuo gyventojų įpročių, kainų, orų ir įrengimo kokybės.'))}</p>`;
  }
  // STATYB: N.Statyb.energy(p) – tas pats N.Norms.energy, tik reikalavimai po vieną (C1, C2, n50, AEI, Henv…); čia rodoma, ko trūksta iki A++
  function gapHtml() {
    let S = null;
    try { S = N.Statyb && N.Statyb.energy ? N.Statyb.energy(A().p) : null; } catch (e) { S = null; }
    if (!S || !S.rows) return '';
    const miss = S.rows.filter((r) => r.ok && r.ok['A++'] === false).map((r) => t(r.name));
    const btn = N.Statyb.open ? ` <button type="button" class="btn ek-egap-b" data-estat="1">${esc(t('Išsamiai – Statybininkas'))}</button>` : '';
    return `<p class="ek-egap">${miss.length ? esc(t('Iki A++ dar netenkina: {l}', { l: miss.join('; ') })) : esc(t('A++ reikalavimai pagal projekto duomenis tenkinami'))}${btn}</p>`;
  }
  function setKW(k) {
    const a = A(), p = a && a.p; if (!p) return;
    p.utilities = Object.assign({}, p.utilities, { solar: k });
    // stogo moduliai (IŠORĖ p.exterior.solar) dengia visus tinkamus šlaitus ir neturi galios ribos – jų čia nejungiame (įjungiami Išorės skydelyje)
    a.commit();
    a.toast(k ? t('Saulės elektrinė: {k} kWp (apytiksliai).', { k }) : t('Saulės elektrinė pašalinta.'));
    render();
  }
  E.open = function () { if (!A() || !A().p) return; const d = shell(); render(); d.hidden = false; d.style.display = ''; const f = d.querySelector('.ek-kx'); if (f) f.focus({ preventScroll: true }); };
  E.close = function () { if (dlg) { dlg.hidden = true; dlg.style.display = 'none'; } };

  /* ---------- įėjimai ---------- */
  function entry() {
    const pb = $('#pb'), a = A();
    if (!pb || !a || !a.p || document.body.dataset.drawer) return;
    const want = document.body.dataset.zone === 'out';
    const cur = pb.querySelector(':scope > .ek-eent');
    if (!want) { if (cur) cur.remove(); return; }
    if (cur) return;
    const el = document.createElement('div');
    el.className = 'ek-kent ek-eent';
    el.innerHTML = `<button type="button" class="ek-kbtn" data-eopen="1"><span class="ek-kic ek-eic" aria-hidden="true">☀</span><span><b>${esc(t('Energija'))}</b><small>${esc(t('Saulės elektrinė, poreikis, energinė klasė ir metinės sąnaudos – apytiksliai'))}</small></span></button>`;
    el.addEventListener('click', (e) => { if (e.target.closest('[data-eopen]')) E.open(); });
    const arch = pb.querySelector(':scope > .ek-aent');
    if (arch) arch.after(el); else pb.prepend(el);
  }
  function menu() {
    const m = $('#menu');
    if (!m || m.querySelector('[data-ekm="energy"]')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.ekm = 'energy'; b.textContent = t('Energija ir saulės elektrinė');
    b.addEventListener('click', (e) => { e.stopPropagation(); m.hidden = true; const mb = $('#mbtn'); if (mb) mb.setAttribute('aria-expanded', 'false'); E.open(); });
    const after = m.querySelector('[data-m="versions"]');
    if (after && after.nextSibling) m.insertBefore(b, after.nextSibling); else m.appendChild(b);
  }
  function init() {
    const pb = $('#pb');
    if (!pb) return;
    let q = false;
    new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; entry(); }); }).observe(pb, { childList: true });
    new MutationObserver(entry).observe(document.body, { attributes: true, attributeFilter: ['data-zone', 'data-drawer'] });
    entry(); menu();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
