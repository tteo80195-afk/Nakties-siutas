/* PRODUKTAS – trumpas įvadas „kas jūs?“ (docs/produktas/pirmos-5-min.md).
   Keturi keliai po 5 žingsnius; kiekvienas žingsnis – tikras programos mygtukas, kurį paryškiname ir kurį spaudžia pats žmogus.
   Įvadas pats neatsiveria: pradžios ekrane yra keturi mygtukai, meniu ☰ – „Trumpas įvadas“. Galima praleisti ir pakartoti.
   API: N.PagalbaIvadas.start(key), stop(), current() → {key,i,done} | null, ROLES. Priklauso tik nuo DOM ir N.App (p, showStart). */
(function () {
  const N = (window.N = window.N || {});
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const LS = 'nk-ivadas';
  const $ = (s, root) => (root || document).querySelector(s);
  const vis = (e) => {
    if (!e || e.closest('[hidden]')) return false;
    // uždaryto <details> turinys turi matmenis, bet nėra matomas
    if (e.checkVisibility && !e.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true })) return false;
    const r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const s = getComputedStyle(e);
    return s.visibility !== 'hidden' && s.display !== 'none';
  };
  // „pasiekiamas“: matomas ir neuždengtas kitu langu (uždengtas mygtukas nepaspaudžiamas)
  const reach = (e) => {
    if (!vis(e)) return false;
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return true; // už ekrano – pasislinksime
    const h = document.elementFromPoint(x, y);
    return !h || e.contains(h) || h.contains(e) || !!h.closest('.pgi-card');
  };
  const first = (list) => { for (const s of list || []) { const e = [...document.querySelectorAll(s)].find(reach); if (e) return e; } return null; };
  const proj = () => N.App && N.App.p;
  const startOpen = () => { const s = $('#start'); return !!(s && !s.hidden); };

  /* Žingsnis: title, text, goal (selektoriai, kurių paspaudimas baigia žingsnį), open (kas juos parodo, iš eilės),
     done(snap) – žingsnis baigiamas pagal būseną (tada paspaudimo neužtenka). */
  const DOCS = '#steps li[data-step="docs"]';
  const DOWNLOAD = ['#panel details.ek-dl > summary', DOCS];
  const STEP = {
    templates: { title: 'Pradėkite nuo paruošto namo', text: 'Šablonas – jau nubraižytas namas su kambariais, durimis, langais ir stogu. Jį vėliau keisite kaip norite.', goal: ['[data-act="templates"]'] },
    pick: { title: 'Išsirinkite namą', text: 'Spustelėkite bet kurią namo kortelę. Kortelėje matyti plotas, aukštai, miegamieji ir apytikslė kaina.', goal: ['#start .tc[data-tpl]'], done: () => !startOpen() && !!proj() && (proj().rooms || []).length > 0 },
    inside: { title: 'Pakeiskite kambarį', text: '„Vidus“ – grindys, sienos, lubos, baldai. Atidarę spustelėkite kambarį plane arba sąraše.', goal: ['#steps li[data-step="finish"]'] },
    cost: { title: 'Kiek kainuos', text: '„Sąmata“ rodo, iš ko susideda kaina ir kiek truks statyba. Skaičiai apytiksliai – ne rangovo pasiūlymas.', goal: ['#steps li[data-step="cost"]', '#mbCost'] },
    pdf: { title: 'Parsisiųskite PDF', text: '„Dokumentai“ → „Atsisiųsti PDF“: planas, vaizdai ir sąmata viename faile.', goal: ['[data-act="pdf"]'], open: [DOCS] },
    blank: { title: 'Pradėkite nuo tuščio lapo', text: 'Braižysite patys: kambariai, sienos, durys, langai.', goal: ['[data-act="newblank"]'] },
    room: {
      title: 'Nubraižykite kambarį', text: 'Įrankiu „Kambarys“ tempkite plane arba įrašykite „12x9“ ir spauskite Enter. Matmenys matuojami per sienų vidurį, todėl vidaus plotas bus kiek mažesnis.',
      goal: ['[data-tool="room"]'], open: ['#mbar [data-ms="tools"]'], after: ['[data-tool="room"].on', 'Dabar tempkite pirštu ar pele 2D plane – nuo vieno kampo iki kito.'], done: (s) => !!proj() && (proj().rooms || []).length > s.rooms,
    },
    floor: { title: 'Pridėkite antrą aukštą', text: 'Mygtukas „+ aukštas“ prideda aukštą virš esamo.', goal: ['#addUp'], open: ['#mbar [data-ms="floors"]'], dialog: ['#dlg[open] button[value="copy"]', 'Programa paklaus, ar kopijuoti apatinio aukšto kontūrą – rinkitės „Kopijuoti kontūrą“.'], done: (s) => !!proj() && (proj().levels || []).length > s.levels && !$('#dlg[open]') },
    builder: { title: 'Įjunkite versiją „Statybininkams“', text: 'Atsiranda DXF, IFC, leidimo paketas, savikaina ir antkainis. Projektas nesikeičia – perjungti galima bet kada.', goal: ['#start [data-usver="builder"]', '[data-usver="builder"]'], done: () => !!N.UIStart && N.UIStart.version(proj()) === 'builder' },
    dxf: { title: 'Brėžiniai ir DXF', text: '„Dokumentai“ → „Atsisiųsti“ → „Brėžiniai: fasadai, pjūviai, DXF“. BIM (IFC) failas – tame pačiame sąraše.', goal: ['[data-docm="drawings"]'], open: DOWNLOAD },
    bom: { title: 'Medžiagų kiekiai', text: '„Dokumentai“ → „Atsisiųsti“ → „Medžiagų kiekiai“: kiek ko reikės statybai.', goal: ['[data-act="bom"]'], open: DOWNLOAD },
    facade: { title: 'Pritaikykite išorę', text: '„Išorė“ – stogas, fasadas, apdaila. Parodykite klientui jūsų siūlomas medžiagas.', goal: ['#steps li[data-step="out"]'] },
    compare: { title: 'Palyginkite variantus', text: '„Dokumentai“ → „Variantų palyginimas“: iki 3 namo variantų šalia – kaina, plotas, energinė klasė, trukmė.', goal: ['#panel [data-copen]'], open: [DOCS] },
    send: { title: 'Perduokite klientui', text: '„Atsisiųsti“ → „Atsisiųsti 3D peržiūrą (HTML)“: vienas failas, kurį klientas atsidaro naršyklėje ir apžiūri namą.', goal: ['[data-docm="viewer3d"]'], open: ['.ek-kdlg:not([hidden]) .ek-kx'].concat(DOWNLOAD) },
  };
  const ROLES = {
    plan: { chip: 'Planuoju namą', intro: 'Penki žingsniai: šablonas, kambarys, kaina, PDF.', steps: ['templates', 'pick', 'inside', 'cost', 'pdf'] },
    arch: { chip: 'Architektas', intro: 'Penki žingsniai: tuščias lapas, kambariai, antras aukštas, DXF ir IFC.', steps: ['blank', 'room', 'floor', 'builder', 'dxf'] },
    build: { chip: 'Statybos įmonė', intro: 'Penki žingsniai: statybininkų versija, šablonas, sąmata, medžiagų kiekiai.', steps: ['builder', 'templates', 'pick', 'cost', 'bom'] },
    maker: { chip: 'Gamintojas', intro: 'Penki žingsniai: šablonas, fasadas, variantų palyginimas, peržiūra klientui.', steps: ['templates', 'pick', 'facade', 'compare', 'send'] },
  };

  let st = null, timer = null, card = null, ring = null;
  const save = (o) => { try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) { /* be saugyklos – tik neįsimename */ } };
  const load = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } };
  const snap = () => ({ rooms: proj() ? (proj().rooms || []).length : 0, levels: proj() ? (proj().levels || []).length : 0 });
  const cur = () => st && STEP[ROLES[st.key].steps[st.i]];

  function stop(quiet) {
    clearInterval(timer); timer = null; st = null;
    if (card) card.remove(); if (ring) ring.remove(); card = ring = null;
    if (!quiet && N.App && N.App.toast) N.App.toast(t('Įvadas uždarytas. Pakartoti galite: meniu ☰ → „Trumpas įvadas“.'));
  }
  function start(key) {
    if (!ROLES[key] || !N.App) return false;
    if (N.Mission && N.Mission.state && N.Mission.state() && N.Mission.state().on) N.Mission.pause();
    stop(true);
    st = { key, i: 0, done: false, clicked: false, snap: null };
    const menu = $('#menu'); if (menu) menu.hidden = true;
    // pirmas žingsnis, kuriam reikia pradžios ekrano
    const s = cur();
    if (s.goal.some((g) => /templates|newblank/.test(g))) { N.App.showStart(true); if (N.UIStart) N.UIStart.view('home'); }
    else if (ROLES[key].steps[0] === 'builder') { N.App.showStart(true); if (N.UIStart) N.UIStart.view('home'); }
    st.snap = snap();
    timer = setInterval(tick, 300);
    render(); tick();
    return true;
  }
  function advance() {
    if (!st) return;
    st.i++; st.clicked = false; st.snap = snap();
    if (st.i >= ROLES[st.key].steps.length) {
      st.done = true;
      const o = load(); o[st.key] = true; save(o);
    }
    render(); tick();
  }
  function back() { if (st && st.i > 0) { st.i--; st.clicked = false; st.done = false; st.snap = snap(); render(); tick(); } }

  /* Kortelė ir žiedas dedami į atvertą <dialog> (jis viršutiniame sluoksnyje), kitaip – į body. */
  const host = () => $('dialog[open]') || document.body;
  function render() {
    if (!st) return;
    if (!card) { card = document.createElement('div'); card.className = 'pgi-card'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', t('Trumpas įvadas')); }
    const r = ROLES[st.key], n = r.steps.length;
    card.dataset.role = st.key; card.dataset.step = st.done ? 'end' : String(st.i + 1);
    const x = `<button type="button" class="pgi-x" data-pgi="quit" aria-label="${t('Uždaryti įvadą')}">×</button>`;
    if (st.done) {
      card.innerHTML = `<div class="pgi-top"><span>${t(r.chip)}</span>${x}</div><h3>${t('Įvadas baigtas')}</h3><p>${t('Toliau dirbkite laisvai. Atsakymus rasite paspaudę „?“ viršuje.')}</p><div class="pgi-row"><button type="button" class="btn acc" data-pgi="quit">${t('Gerai')}</button><button type="button" class="btn ghost" data-pgi="again">${t('Pakartoti')}</button></div>`;
    } else {
      const s = cur();
      card.innerHTML = `<div class="pgi-top"><span>${t(r.chip)} · ${t('{i} iš {n}', { i: st.i + 1, n })}</span>${x}</div><h3>${t(s.title)}</h3><p>${t(s.text)}</p><p class="pgi-hint" data-pgi-hint></p><div class="pgi-row">${st.i ? `<button type="button" class="btn ghost" data-pgi="back">${t('Atgal')}</button>` : ''}<button type="button" class="btn ghost" data-pgi="next">${t('Praleisti žingsnį')}</button><button type="button" class="btn ghost" data-pgi="quit">${t('Praleisti įvadą')}</button></div>`;
    }
    if (card.parentNode !== host()) host().appendChild(card);
  }
  function tick() {
    if (!st) return;
    if (card && card.parentNode !== host()) host().appendChild(card);
    if (st.done) { if (ring) { ring.remove(); ring = null; } return; }
    const s = cur();
    if (s.done && st.clicked && s.done(st.snap)) return advance();
    // jau buvo padaryta (pvz. versija jau „Statybininkams“) – praleidžiame patys
    if (s === STEP.builder && s.done()) return advance();
    const busy = s.after && $(s.after[0]); // įrankis jau pasirinktas – laukiame veiksmo plane, ne mygtuko
    const ask = s.dialog && $(s.dialog[0]); // programa uždavė klausimą – paryškiname atsakymą
    const goal = busy || ask ? null : first(s.goal);
    const el = ask || (busy ? null : goal || first(s.open));
    const hint = card && $('[data-pgi-hint]', card);
    if (hint) {
      const txt = ask ? t(s.dialog[1]) : busy ? t(s.after[1]) : el ? (goal ? t('Spauskite paryškintą mygtuką.') : t('Pirmiausia spauskite paryškintą mygtuką.')) : t('Mygtuko dabar nematyti – uždarykite atvertą langą arba praleiskite žingsnį.');
      if (hint.textContent !== txt) hint.textContent = txt;
    }
    place(el);
  }
  function place(el) {
    if (!el) { if (ring) { ring.remove(); ring = null; } return; }
    if (!ring) { ring = document.createElement('div'); ring.className = 'pgi-ring'; ring.setAttribute('aria-hidden', 'true'); }
    if (ring.parentNode !== host()) host().appendChild(ring);
    let r = el.getBoundingClientRect();
    if (r.right > innerWidth || r.left < 0 || r.bottom > innerHeight || r.top < 0) { el.scrollIntoView({ block: 'center', inline: 'center' }); r = el.getBoundingClientRect(); }
    Object.assign(ring.style, { left: r.left - 4 + 'px', top: r.top - 4 + 'px', width: r.width + 8 + 'px', height: r.height + 8 + 'px' });
    if (!card) return;
    // kortelė nedengia paryškinto mygtuko: jei mygtukas apatinėje pusėje – kortelė viršuje
    card.classList.toggle('pgi-top-pos', r.top + r.height / 2 > innerHeight * 0.55);
    card.classList.toggle('pgi-left-pos', r.left + r.width / 2 > innerWidth * 0.55 && r.top > innerHeight * 0.1);
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-pgi],[data-pgirole]');
    if (b) {
      e.preventDefault(); e.stopPropagation();
      if (b.dataset.pgirole) return void start(b.dataset.pgirole);
      const a = b.dataset.pgi;
      if (a === 'quit') stop(st && st.done); else if (a === 'next') advance(); else if (a === 'back') back(); else if (a === 'again') start(st.key);
      return;
    }
    if (!st || st.done) return;
    const s = cur(), hit = s.goal.some((g) => e.target.closest && e.target.closest(g));
    if (!hit) return;
    st.clicked = true;
    const at = st.i, key = st.key;
    // be būsenos sąlygos žingsnis baigiamas po to, kai programa įvykdo paspaudimą
    if (!s.done) setTimeout(() => { if (st && st.key === key && st.i === at) advance(); }, 350);
  }, true);

  /* Įėjimai: pradžios ekranas ir meniu ☰ (be app.js pakeitimų). */
  function entries() {
    const host2 = $('#start .us-home .us-version');
    if (host2 && !$('#start .pgi-roles')) {
      const d = document.createElement('div');
      d.className = 'pgi-roles'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', t('Trumpas įvadas'));
      d.innerHTML = `<h2>${t('Trumpas įvadas: kas jūs?')}</h2><div class="pgi-chips">${Object.entries(ROLES).map(([k, r]) => `<button type="button" data-pgirole="${k}" title="${t(r.intro)}">${t(r.chip)}</button>`).join('')}</div>`;
      host2.before(d);
    }
    const menu = $('#menu');
    if (menu && !menu.querySelector('.pgi-menu')) {
      const g = document.createElement('div');
      g.className = 'pgi-menu';
      g.innerHTML = `<hr><span>${t('Trumpas įvadas')}</span>${Object.entries(ROLES).map(([k, r]) => `<button type="button" data-pgirole="${k}">${t(r.chip)}</button>`).join('')}`;
      menu.appendChild(g);
    }
  }
  const boot = () => {
    entries();
    const s = $('#start');
    if (s) new MutationObserver(entries).observe(s, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  N.PagalbaIvadas = { start, stop, ROLES, STEP, current: () => (st ? { key: st.key, i: st.i, done: st.done } : null), seen: load };
})();
