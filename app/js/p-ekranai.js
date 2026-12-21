/* P – ekranų išdėstymas (kritika D1, D6, B7, U4).
   Telefonas (≤ 700 px): 3D per visą ekraną po antrašte, kiti skydeliai – iš apačios ištraukiami lapai,
   atidaromi apatinės juostos #mbar mygtukais („2D planas“, „Įrankiai“, „Aukštai“, „Informacija“, „Kaina“).
   Vienu metu atidarytas vienas lapas: <body data-ms="plan|tools|floors|info">; uždaroma mygtuku ×,
   braukiant lapo galvutę žemyn arba dar kartą paspaudus tą patį juostos mygtuką. Išdėstymas – css/p-ekranai.css.
   Visuose ekranuose: atidarius stalčių (Sąmata / Statyba / Dokumentai) ar pakeitus įrankių rinkinį skydelis
   slenkamas į pradžią (D6, B7); „Kur esu“ mygtukas turi visą tekstą užuominoje (U4).
   API: N.Screens.sheet(k|null), N.Screens.phone() */
(function () {
  'use strict';
  const N = (window.N = window.N || {});
  const $ = (s) => document.querySelector(s);
  const t = (s, o) => (N.t ? N.t(s, o) : s);
  const MQ = window.matchMedia ? window.matchMedia('(max-width:700px)') : { matches: false, addEventListener() {} };
  const NAMES = { plan: '2D planas', tools: 'Įrankiai', floors: 'Aukštai', info: 'Informacija' };

  const S = (N.Screens = {
    phone() { return !!MQ.matches; },
    cur() { return document.body.dataset.ms || ''; },
    /** Atidaro lapą k (arba uždaro, jei k tuščias / jau atidarytas ir toggle). */
    sheet(k, toggle) {
      const b = document.body;
      if (toggle && b.dataset.ms === k) k = null;
      if (!k || !NAMES[k]) { delete b.dataset.ms; k = null; } else b.dataset.ms = k;
      document.querySelectorAll('#mbar [data-ms]').forEach((x) => { const on = x.dataset.ms === k; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
      const h = $('#mshead');
      if (h) { h.hidden = !k; const tt = $('#mstitle'); if (tt) { const dr = k === 'info' && document.body.dataset.drawer && $('#dtitle'); tt.textContent = k ? (dr ? dr.textContent : t(NAMES[k])) : ''; } }
      if (k === 'plan') setTimeout(() => { const A = N.App; if (A && A.plan && A.p) { try { A.plan.fit(); } catch (e) { /* planas dar nepasiruošęs */ } } }, 60);
      if (k === 'info') { const pb = $('#pb'); if (pb) pb.scrollTop = 0; }
      if (!k && S.phone() && N.Shell && N.Shell.drawer && N.Shell.drawer()) N.Shell.closeDrawer(); // uždarius informacijos lapą – ir stalčius
    },
    /** Kainos mygtuko tekstas juostoje = kainos juostelės suma. */
    price() {
      const s = $('#psum'), o = $('#mbPrice');
      if (s && o) o.textContent = s.textContent && s.textContent !== '–' ? s.textContent : t('Kaina');
    },
    /** U4: visas „Kur esu“ tekstas užuominoje (kai siaurame ekrane kelias nukirptas ar paslėptas). */
    whereTitle() {
      const b = $('#whereBtn');
      if (!b) return;
      const io = ($('#whereIO') || {}).textContent || '', c = $('#whereCrumb');
      const full = io + (c && c.textContent ? ' · ' + c.textContent : '');
      const tip = full + ' – ' + t('spustelėkite: aukštas ir kambarys');
      if (b.title !== tip) b.title = tip;
    },
  });

  function scrollTopAll() {
    const pb = $('#pb');
    if (!pb) return;
    pb.scrollTop = 0;
    pb.querySelectorAll('*').forEach((e) => { if (e.scrollTop) e.scrollTop = 0; });
  }

  function init() {
    const bar = $('#mbar');
    if (!bar) return;
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.ms) return S.sheet(b.dataset.ms, true);
      if (b.id === 'mbCost') { // „Kaina“ – sąmatos stalčius informacijos lape
        const A = N.App;
        if (A && A.p) { A.setStep('cost'); S.sheet('info'); }
      }
    });
    const cl = $('#msclose');
    if (cl) cl.addEventListener('click', () => S.sheet(null));
    // braukimas žemyn per lapo galvutę – uždaryti
    const h = $('#mshead');
    if (h) {
      let y0 = null;
      h.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; y0 = e.clientY; try { h.setPointerCapture(e.pointerId); } catch (er) { /* nepalaikoma */ } });
      h.addEventListener('pointerup', (e) => { if (y0 != null && e.clientY - y0 > 40) S.sheet(null); y0 = null; });
      h.addEventListener('pointercancel', () => { y0 = null; });
      h.addEventListener('touchstart', (e) => { if (!e.target.closest('button')) y0 = e.touches[0].clientY; }, { passive: true });
      h.addEventListener('touchend', (e) => { const c = e.changedTouches[0]; if (y0 != null && c && c.clientY - y0 > 40) S.sheet(null); y0 = null; });
    }
    // telefone: pasirinkus piešimo įrankį – atidaromas 2D planas (kur juo piešiama)
    const dock = $('#dock');
    if (dock) dock.addEventListener('click', (e) => {
      const b = e.target.closest('[data-tool]');
      if (b && S.phone() && b.dataset.tool !== 'select') setTimeout(() => S.sheet('plan'), 0);
    });
    // stalčius (Sąmata / Statyba / Dokumentai) telefone – informacijos lape; atidarant – į pradžią
    let lastDr = document.body.dataset.drawer || '', lastStep = '';
    new MutationObserver(() => {
      const d = document.body.dataset.drawer || '';
      if (d !== lastDr) {
        lastDr = d;
        if (d) { scrollTopAll(); setTimeout(scrollTopAll, 0); setTimeout(scrollTopAll, 120); if (S.phone()) S.sheet('info'); }
      }
    }).observe(document.body, { attributes: true, attributeFilter: ['data-drawer'] });
    const steps = $('#steps');
    if (steps) new MutationObserver(() => {
      const on = steps.querySelector('li.on'), k = on ? on.dataset.step : '';
      if (k !== lastStep) { lastStep = k; if (k) { scrollTopAll(); setTimeout(scrollTopAll, 0); } }
    }).observe(steps, { attributes: true, subtree: true, attributeFilter: ['class'] });
    const ps = $('#psum');
    if (ps) new MutationObserver(S.price).observe(ps, { childList: true, characterData: true, subtree: true });
    const wb = $('#whereBtn');
    if (wb) new MutationObserver(S.whereTitle).observe(wb, { childList: true, characterData: true, subtree: true });
    S.price(); S.whereTitle();
    const onMq = () => { if (!S.phone()) S.sheet(null); };
    if (MQ.addEventListener) MQ.addEventListener('change', onMq);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
