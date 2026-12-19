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
  /** T76: bendras klaidų registras – klaida nedingsta be pėdsakų (failas įkeliamas pirmas, todėl pasiekiamas visiems moduliams).
   *  N.reportError('modulis.vieta', e) – console.error ir įrašas į N.errors [{where, msg, at}] (testai tikrina, kad tuščias).
   *  Naudoti ten, kur klaida paveiktų skaičius, sąmatą, normas ar dokumentą; sąmoningai tylūs catch turi komentarą kodėl. */
  N.errors = N.errors || [];
  N.reportError = (where, e) => {
    N.errors.push({ where: String(where), msg: String((e && e.message) || e), at: Date.now() });
    if (N.errors.length > 200) N.errors.shift();
    console.error('[' + where + ']', e);
  };
  const LOCALES = { lt: 'lt-LT', en: 'en-GB', lv: 'lv-LV', pl: 'pl-PL', de: 'de-DE' };
  let lang = 'lt';
  try { lang = localStorage.getItem('nk-lang') || 'lt'; } catch (e) { /* localStorage nepasiekiamas ar pilnas – nuostata neprivaloma, programa dirba su numatytąja */ }
  if (!LOCALES[lang]) lang = 'lt';
  N.LANG = lang;
  N.LOCALE = LOCALES[lang];
  N.I18N = N.I18N || {};
  N.I18N.lt = N.I18N.lt || {};
  // Kitos kalbos žodynas įkeliamas tik tada, kai jos reikia (lietuviškai – nieko papildomai).
  // Srities vertimai (docs/KOMANDA.md 3 sk.): bendras i18n-<kalba>.js (P) + i18n-<kalba>-<sritis>.js (kiekviena sesija tik savo failą).
  const I18N_AREAS = { en: ['interjeras', 'apdaila', 'isore', 'aplinka', 'kainos'] };
  if (lang !== 'lt' && document.readyState === 'loading') {
    document.write('<script src="js/i18n-' + lang + '.js"><\/script>');
    (I18N_AREAS[lang] || []).forEach((a) => document.write('<script src="js/i18n-' + lang + '-' + a + '.js"><\/script>'));
  }

  const dict = () => N.I18N[N.LANG] || {};
  const fill = (s, v) => (v ? s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m)) : s);

  /** Išverčia tekstą; jei vertimo nėra – grąžina lietuvišką. */
  N.t = (s, vars) => fill((N.LANG !== 'lt' && dict()[s]) || s, vars);

  /** Lietuviška daugiskaita pagal skaičių (vienas pagalbininkas visai programai):
   *  1, 21, 31, 101 → one (taisyklė); 2–9, 22–29 → few (taisyklės); 0, 10–20, 30, 111–119 → many (taisyklių).
   *  Trupmenoms (1,5) – kilmininkas, kaip „1,5 metro“ (grąžinama many). */
  N.plural = (n, one, few, many) => {
    n = Math.abs(+n || 0);
    if (Math.abs(n - Math.round(n)) > 1e-9) return many;
    n = Math.round(n);
    const a = n % 10, b = n % 100;
    return a === 1 && b !== 11 ? one : a >= 2 && (b < 10 || b >= 20) ? few : many;
  };
  N.ltPlural = N.plural;
  /** „21 taisyklė“, „12 taisyklių“ – skaičius ir teisinga daiktavardžio forma. */
  N.nplural = (n, one, few, many) => n + ' ' + N.plural(n, one, few, many);
  /** Vertimas su daugiskaita: N.tp(k, ['Liko {k} žingsnis', 'Liko {k} žingsniai', 'Liko {k} žingsnių'], { k }) –
   *  kiekviena forma – atskiras žodyno raktas (kitose kalbose verčiama kiekviena forma). */
  N.tp = (n, forms, vars) => N.t(N.plural(n, forms[0], forms[1], forms[2]), vars);

  /** Kalbos perjungimas (įsigalioja perkrovus puslapį). */
  N.setLang = (l) => { try { localStorage.setItem('nk-lang', l); } catch (e) { /* localStorage nepasiekiamas ar pilnas – nuostata neprivaloma, programa dirba su numatytąja */ } location.reload(); };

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
