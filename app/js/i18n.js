/* Namo konfigūratorius — vertimo pagrindas.
   Programa rašyta lietuviškai; lietuviškas tekstas yra ir raktas (kaip gettext).
   Kitai kalbai užtenka žodyno N.I18N.<kalba> = { 'Lietuviškas tekstas': 'Translation' }.
   - N.t('Tekstas {n}', {n: 5}) – vertimas su kintamaisiais (kodui).
   - Kai kalba ne lietuvių, MutationObserver išverčia visą sąsają (tekstą, title,
     placeholder, aria-label) pagal tikslų teksto atitikmenį, todėl esamo kodo keisti nereikia.
   - N.LOCALE – skaičių ir datų formatas (visi toLocaleString naudoja jį).
   Žodynui sudaryti: node tools/i18n-extract.js > app/i18n/lt.json */
(function () {
  const N = (window.N = window.N || {});
  const LOCALES = { lt: 'lt-LT', en: 'en-GB', lv: 'lv-LV', pl: 'pl-PL', de: 'de-DE' };
  let lang = 'lt';
  try { lang = localStorage.getItem('nk-lang') || 'lt'; } catch (e) {}
  if (!LOCALES[lang]) lang = 'lt';
  N.LANG = lang;
  N.LOCALE = LOCALES[lang];
  N.I18N = N.I18N || {};
  N.I18N.lt = N.I18N.lt || {};
  // Kitos kalbos žodynas įkeliamas tik tada, kai jos reikia (lietuviškai – nieko papildomai).
  if (lang !== 'lt' && document.readyState === 'loading') document.write('<script src="js/i18n-' + lang + '.js"><\/script>');

  const dict = () => N.I18N[N.LANG] || {};
  const fill = (s, v) => (v ? s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m)) : s);

  /** Išverčia tekstą; jei vertimo nėra – grąžina lietuvišką. */
  N.t = (s, vars) => fill((N.LANG !== 'lt' && dict()[s]) || s, vars);

  /** Kalbos perjungimas (įsigalioja perkrovus puslapį). */
  N.setLang = (l) => { try { localStorage.setItem('nk-lang', l); } catch (e) {} location.reload(); };

  // --- Automatinis sąsajos vertimas, kai kalba ne lietuvių ---
  const ATTRS = ['title', 'placeholder', 'aria-label'];
  // Rašome tik tada, kai reikšmė keičiasi, ir atsimename, ką įrašėme: kitaip tapatus vertimas
  // („m²“ → „m²“) ar vertimas, kuriame yra raktas, sukelia naują mutaciją ir begalinį ciklą (EN užstrigdavo).
  const doneT = new WeakMap(), doneA = new WeakMap();
  function trText(node) {
    const raw = node.nodeValue;
    if (doneT.get(node) === raw) return;
    const s = raw.trim();
    if (!s) return;
    const tr = dict()[s];
    if (!tr || tr === s) return;
    const nv = raw.replace(s, tr);
    doneT.set(node, nv);
    if (nv !== raw) node.nodeValue = nv;
  }
  function trEl(el) {
    if (!el.getAttribute) return;
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (!v) continue;
      let m = doneA.get(el);
      if (m && m[a] === v) continue;
      const tr = dict()[v];
      if (!tr || tr === v) continue;
      if (!m) doneA.set(el, (m = {}));
      m[a] = tr;
      el.setAttribute(a, tr);
    }
  }
  function walk(root) {
    if (root.nodeType === 3) return trText(root);
    if (root.nodeType !== 1 || root.tagName === 'SCRIPT' || root.tagName === 'STYLE') return;
    trEl(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) trText(n);
      else if (n.tagName !== 'SCRIPT' && n.tagName !== 'STYLE') trEl(n);
    }
  }
  N.translateDOM = walk;

  if (N.LANG !== 'lt') {
    const start = () => {
      document.documentElement.lang = N.LANG;
      walk(document.body);
      new MutationObserver((ms) => {
        for (const m of ms) {
          if (m.type === 'characterData') trText(m.target);
          else if (m.type === 'attributes') trEl(m.target);
          else m.addedNodes.forEach(walk);
        }
      }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  }
})();
