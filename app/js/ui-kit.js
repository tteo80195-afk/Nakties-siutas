/* UI rinkinys (N1, 2026-12-14): bendri sąsajos komponentai ir dizaino žetonai (CSS kintamieji – app.css :root).
   N.UI.badge(kind, text?, cls?) – vienas ženkliukas visoje programoje:
     'noprice'   – raudonas „Trūksta kainos“ (sąmatos eilutė be kainos, medžiaga ar baldas be kainos);
     'assume'    – pilkas „prielaida – tikslinama“ (įvertinta kaina, nepatikrintas šaltinis);
     'unchecked' – geltonas „Nepatikrinta“ (normų taisyklė be duomenų, nepatikrinta kaina);
     'shop'      – šaltinis „parduotuvė“ (tikra prekė su parduotuvės kaina).
   text – neprivalomas savas tekstas (verčiamas per N.t); cls – papildoma klasė (suderinamumui, pvz., 'est' sąmatoje).
   N.UI.ZONES – viršutinės navigacijos zonos (Planas, Vidus, Išorė, Aplinka, Sąmata, Statyba, Dokumentai); app.js jas naudoja. */
(function () {
  const N = (window.N = window.N || {});
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const BADGES = {
    noprice: { text: 'Trūksta kainos', title: 'Kainos nėra – į sumą įtraukta 0 €, kainą būtina nurodyti' },
    assume: { text: 'prielaida – tikslinama', title: 'Reikšmė ar šaltinis – prielaida, tikslinama' },
    unchecked: { text: 'Nepatikrinta', title: 'Nepatikrinta – trūksta duomenų arba šaltinis nepatvirtintas' },
    shop: { text: 'parduotuvė', title: 'Kaina iš parduotuvės (tikra prekė)' },
  };
  /** Ženkliuko HTML: <span class="bdg bdg-{kind}" data-bdg="{kind}">tekstas</span>. Nežinoma rūšis – kaip „assume“. */
  function badge(kind, text, cls) {
    const k = BADGES[kind] ? kind : 'assume', B = BADGES[k];
    const tx = text == null || text === '' ? B.text : text;
    return `<span class="bdg bdg-${k}${cls ? ' ' + esc(cls) : ''}" data-bdg="${k}" title="${esc(t(B.title))}">${esc(t(tx))}</span>`;
  }
  // Zonos: id – zona, step – programos žingsnis (app.step), tab – „Išorė ir aplinka“ skirtukai (extnav.js) zonai
  const ZONES = [
    { id: 'plan', name: 'Planas', step: 'plan' },
    { id: 'in', name: 'Vidus', step: 'finish', title: 'Vidus: apdaila, baldai, durys, inžinerija' },
    { id: 'out', name: 'Išorė', step: 'ext', tabs: ['roof', 'fac', 'eng'], title: 'Išorė: stogas, fasadas, konstrukcija, inžinerija, energija' },
    { id: 'site', name: 'Aplinka', step: 'ext', tabs: ['site', 'relief'], title: 'Aplinka: sklypas, reljefas, tvora, takai, augalai' },
    { id: 'cost', name: 'Sąmata', step: 'cost' },
    { id: 'build', name: 'Statyba', step: 'build' },
    { id: 'docs', name: 'Dokumentai', step: 'docs', title: 'Dokumentai: PDF, brėžiniai, statybos leidimo paketas, BIM' },
  ];
  /** Zona pagal žingsnį ir „Išorė ir aplinka“ skirtuką. */
  function zoneOf(step, tab) {
    if (step !== 'ext') { const z = ZONES.find((x) => x.step === step); return z ? z.id : step; }
    return ZONES.find((x) => x.id === 'out').tabs.includes(tab) ? 'out' : 'site';
  }
  /* E1.1: kiekvienas mygtukas ir laukas turi aiškų pavadinimą – kad programą galėtų valdyti ir vartotojo AI per Chrome.
     Mygtukas be matomo teksto (tik piktograma) gauna aria-label iš „title“; laukas be <label> – iš placeholder, title arba
     šalia esančio teksto (.lab). Esami pavadinimai nekeičiami. Grąžina pataisytų elementų skaičių. */
  const txt = (e) => (e ? (e.textContent || '').replace(/\s+/g, ' ').trim() : '');
  function a11y(root) {
    let n = 0;
    (root || document).querySelectorAll('button,[role=button],a[href]').forEach((b) => {
      if (b.hasAttribute('aria-label') || b.hasAttribute('aria-labelledby')) return;
      const vis = b.isConnected && b.innerText != null ? b.innerText.replace(/\s+/g, ' ').trim() : txt(b); // matomas tekstas (paslėptas CSS – nesiskaito)
      if (vis && /[\p{L}\p{N}]/u.test(vis)) return;
      const tt = b.getAttribute('title') || (b.querySelector('svg title') ? txt(b.querySelector('svg title')) : '') || (b.querySelector('img[alt]') ? b.querySelector('img[alt]').alt : '');
      if (tt) { b.setAttribute('aria-label', tt.trim()); n++; }
    });
    (root || document).querySelectorAll('input:not([type=hidden]),select,textarea').forEach((e) => {
      if (e.hasAttribute('aria-label') || e.hasAttribute('aria-labelledby') || (e.labels && [...e.labels].some((l) => txt(l)))) return;
      let s = e.getAttribute('placeholder') || e.getAttribute('title') || '';
      if (!s) { const pv = e.previousElementSibling; if (pv && /^(SPAN|B|EM|SMALL|STRONG)$/.test(pv.tagName)) s = txt(pv); }
      if (!s) { // E1: kitų sričių skydeliai – artimiausio konteinerio užrašas (pvz. <div><b>Durų tipas</b> … <select>), kitaip – pasirinkta reikšmė
        const box = e.parentElement, lab = box && [...box.children].find((c) => c !== e && /^(SPAN|B|EM|SMALL|STRONG|LABEL|H3|H4|DIV)$/.test(c.tagName) && !c.querySelector('input,select,textarea') && txt(c));
        if (lab) s = txt(lab).slice(0, 60);
        else if (e.tagName === 'SELECT' && e.selectedOptions && e.selectedOptions[0]) s = 'Pasirinkimas: ' + txt(e.selectedOptions[0]).slice(0, 50);
      }
      if (s) { e.setAttribute('aria-label', s.trim()); n++; }
    });
    return n;
  }
  N.UI = Object.assign(N.UI || {}, { badge, BADGES, ZONES, zoneOf, a11y });
})();
