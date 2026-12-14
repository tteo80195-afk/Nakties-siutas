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
  N.UI = Object.assign(N.UI || {}, { badge, BADGES, ZONES, zoneOf });
})();
