/* Namo konfigūratorius — CED-32 „Pastatyk savo pirmą namą“: vedlys pirmam projektui.
   9 žingsniai paprasta kalba: sklypas → kambariai → durys → langai → stogas → apdaila → kaina → 3D → PDF.
   Kiekvieno žingsnio atlikimas atpažįstamas iš projekto būsenos; paryškinamas reikiamas mygtukas.
   Galima praleisti, užverti ir tęsti vėliau – būsena localStorage („nk-mission“). Taškų ir lygių nėra. */
(function () {
  const N = (window.N = window.N || {});
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const KEY = 'nk-mission';
  const $ = (s) => document.querySelector(s);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  const save = (st) => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

  const A = () => N.App;
  const P = () => (N.App && N.App.p) || null;
  const indoor = (p) => p.rooms.filter((r) => !N.isOutdoor(r) && r.pts && r.pts.length >= 3);
  const area = (p) => indoor(p).reduce((s, r) => s + Math.abs(N.G.area(r.pts)) / 1e4, 0);
  const tab = (s) => `#steps [data-step="${s}"]`;
  const inStep = (s) => A() && A().step === s;
  const finishSig = (p) => JSON.stringify([p.exterior && p.exterior.facade, p.exterior && p.exterior.upper, p.exterior && p.exterior.frame, p.rooms.map((r) => [r.floor, r.wall, r.ceil, r.tile && r.tile.mat])]);
  const roofSig = (p) => JSON.stringify([p.roof.type, p.roof.pitch, p.roof.cover, p.roof.overhang]);
  // „Atidaryti“: perjungia skiltį / įrankį ir parodo reikiamą valdiklį (paryškina tick → hi)
  const go = (s) => { if (A() && A().step !== s) A().setStep(s); };
  const show = (sel, focus) => setTimeout(() => { const e = $(sel); if (!e) return; e.scrollIntoView({ block: 'center' }); if (focus && e.focus) { e.focus({ preventScroll: true }); if (e.select) e.select(); } tick(); place(); }, 80);
  const tool = (t) => { if (A().p && $('#start') && !$('#start').hidden) A().showStart(false); go('plan'); if (A().plan && A().plan.tool !== t) A().setTool(t); setTimeout(tick, 50); };

  const OFF = 'nk-mission-off'; // „Nebeberodyti“ – pasiūlymas pradžios ekrane nebe rodomas (gidą galima paleisti iš „Pagalba“)
  const isOff = () => { try { return localStorage.getItem(OFF) === '1'; } catch (e) { return false; } };
  const setOff = (v) => { try { if (v) localStorage.setItem(OFF, '1'); else localStorage.removeItem(OFF); } catch (e) {} };
  const startVisible = () => !!($('#start') && !$('#start').hidden);
  const extTab = (k) => { const a = A(); if (!a) return; a.extTab = k; if (a.step !== 'ext') a.setStep('ext'); else a.renderPanel(); };
  const wallSig = (p) => indoor(p).length + (p.walls || []).filter((w) => w.kind !== 'fence' && w.kind !== 'rail').length;
  const firstRoom = () => { const p = P(); if (!p) return null; const L = indoor(p).filter((r) => r.level === A().level); return L.sort((a, b) => Math.abs(N.G.area(b.pts)) - Math.abs(N.G.area(a.pts)))[0] || null; };
  const roomEl = () => { const r = firstRoom(); return r ? `#svg [data-k="r"][data-id="${r.id}"]` : null; };
  const vat = () => Math.round((N.VAT_RATE != null ? N.VAT_RATE : 0.21) * 100);

  /* Žingsniai (10, pirmo paleidimo gidas). snap(p) – būsena žingsnio pradžioje; done(p, snap, st) – ar atlikta;
     wait – „Toliau“ aktyvus tik atlikus veiksmą (yra „Parodyk už mane“); kiti žingsniai, kai done, pereina patys.
     hi() – ką paryškinti; open – pats atidaro minimą skiltį (T8), auto – kas daroma įėjus į žingsnį (be fokuso perkėlimo). */
  const STEPS = [
    { id: 'welcome', title: 'Sveiki!', text: 'Čia per pusvalandį susikursite namą ir gausite paketą statybininkui. Viskas nemokama, o darbas išsaugomas automatiškai.',
      hi: () => null, ok: true, off: true },
    { id: 'start', title: 'Nuo ko pradėti?', text: 'Rinkitės paruoštą namą (šabloną) arba tuščią lapą. Šabloną vėliau galėsite keisti kaip norite.',
      done: (p, s, st) => !!st.chosen, choice: true,
      hi: () => (startVisible() ? '#st-tpl' : tab('plan')),
      btn: ['Tuščias lapas', () => { A().setProject(N.newProject(), true); A().showStart(false); if (st) { st.chosen = true; save(st); } setTimeout(tick, 50); }],
      open: ['Rinktis paruoštą namą', () => A().showStart(true, 'templates')] },
    { id: 'site', title: 'Jūsų sklypas', text: 'Įrašykite sklypo plotį ir gylį arba įklijuokite ribų taškų koordinates (LKS-94). Programa parodys, kurioje sklypo dalyje galima statyti.',
      snap: (p) => ({ w: p.site && p.site.w, d: p.site && p.site.d, poly: !!(p.site && p.site.poly) }), done: (p, s) => !!p.site && (p.site.w !== s.w || p.site.d !== s.d || !!p.site.poly !== s.poly),
      hi: () => (inStep('ext') ? ($('#f-sw') ? '#f-sw' : '#pb') : tab('ext')), ok: true,
      auto: () => { extTab('site'); show('#f-sw'); },
      open: ['Atidaryti sklypą', () => { extTab('site'); show('#f-sw', true); }] },
    { id: 'walls', title: 'Sienos', text: 'Įrankiu „Kambarys“ tempkite pelę – iš karto nubrėšite keturias sienas. Pavienę sieną brėžkite įrankiu „Pertvara“: spustelėkite pradžią ir pabaigą, Esc baigia.',
      snap: (p) => ({ n: wallSig(p) }), done: (p, s) => wallSig(p) > s.n, wait: true, demo: () => demoWalls(),
      hi: () => (inStep('plan') ? '#dock [data-tool="room"]' : tab('plan')),
      open: ['Atidaryti įrankį „Kambarys“', () => tool('room')] },
    { id: 'rooms', title: 'Kambariai', text: 'Kambarys atsiranda iš karto ir rodo savo plotą. Spustelėkite jį ir dešinėje pasirinkite, koks tai kambarys.',
      snap: (p) => ({ t: JSON.stringify(indoor(p).map((r) => r.type + r.name)) }),
      done: (p, s) => !!(A().sel && A().sel.kind === 'room') || JSON.stringify(indoor(p).map((r) => r.type + r.name)) !== s.t, wait: true, demo: () => demoRooms(),
      hi: () => (inStep('plan') ? (A().sel && A().sel.kind === 'room' ? '#pb .types' : roomEl() || '#svg') : tab('plan')),
      open: ['Rodyti kambarius', () => tool('select')] },
    { id: 'openings', title: 'Langai ir durys', text: 'Įrankiu „Langas“ arba „Durys“ spustelėkite ant sienos. Programa patikrins, ar kambariui pakanka šviesos, o durims – praėjimo.',
      snap: (p) => ({ n: p.openings.length }), done: (p, s) => p.openings.length > s.n, wait: true, demo: () => demoOpening(),
      hi: () => (inStep('plan') ? '#dock [data-tool="window"]' : tab('plan')),
      open: ['Atidaryti įrankį „Langas“', () => tool('window')] },
    { id: 'roof', title: 'Stogas ir 3D', text: 'Pasirinkite stogo formą – 3D vaizdas pasikeičia iš karto. Namą apžiūrėsite iš visų pusių, o „Vaikščioti“ leidžia pereiti per kambarius.',
      snap: (p) => ({ s: roofSig(p) }), done: (p, s) => roofSig(p) !== s.s,
      hi: () => (inStep('ext') ? '#pb .rt' : tab('ext')), ok: true,
      auto: () => { extTab('roof'); show('#pb .rt'); },
      open: ['Atidaryti stogą', () => { extTab('roof'); show('#pb .rt'); }] },
    { id: 'warnings', title: 'Perspėjimai', text: 'Geltona žymė yra patarimas, raudona – normos pažeidimas. Paspaudus perspėjimą, programa parodo vietą plane ir pasiūlo sprendimą.',
      hi: () => (inStep('cost') && A().normsOpen ? ($('#pb .nlist') ? '#pb .nlist' : '#pb') : tab('cost')), ok: true,
      open: ['Atidaryti perspėjimus', () => { const a = A(); a.normsOpen = true; if (a.step !== 'cost') a.setStep('cost'); else a.renderPanel(); show('#pb .nlist'); }] },
    { id: 'price', title: 'Kaina ir statyba', text: 'Sąmata skaičiuojama iš jūsų namo, kainos jau su {vat} % PVM. Skiltyje „Statyba“ matysite grafiką, mokėjimus ir galimas rizikas.',
      hi: () => (inStep('cost') ? tab('build') : tab('cost')), ok: true,
      open: ['Atidaryti sąmatą', () => { const a = A(); a.normsOpen = false; if (a.step !== 'cost') a.setStep('cost'); else a.renderPanel(); setTimeout(tick, 50); }] },
    { id: 'pdf', title: 'Paketas statybininkui', text: 'Kai būsite pasiruošę, atsisiųskite PDF ir brėžinius: meniu „Projektas“ → „Atsisiųsti PDF“. Nepatiko pakeitimas? Ctrl+Z jį atšaukia.',
      done: (p, s, st) => !!st.pdf, hi: () => ($('#menu') && !$('#menu').hidden ? '[data-m="pdf"]' : '#mbtn'), ok: true,
      // po šio paspaudimo dokumento „click“ uždaro meniu – atidarome kitame cikle
      open: ['Atidaryti PDF meniu', () => setTimeout(() => { const m = $('#menu'); if (!m || m.hidden) { const b = $('#mbtn'); if (b) b.click(); } setTimeout(tick, 50); }, 0)] },
  ];
  const M = (N.Mission = { STEPS, KEY });
  let st = null, el = null, timer = null, hiEl = null, msgUntil = 0;

  function css() {
    if ($('#ms-css')) return;
    const s = document.createElement('style'); s.id = 'ms-css';
    s.textContent = `.ms-card{position:fixed;left:196px;top:66px;z-index:200;width:330px;padding:14px 16px 12px;font-size:14px;line-height:1.4}
.ms-card h3{margin:2px 0 6px;font-size:17px}.ms-card p{margin:0 0 10px;color:var(--ink2)}.ms-card .ms-top{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--mut)}
.ms-card .ms-dots{display:flex;gap:4px;margin:6px 0 2px}.ms-card .ms-dots i{width:22px;height:5px;border-radius:3px;background:var(--line)}.ms-card .ms-dots i.d{background:var(--good)}.ms-card .ms-dots i.c{background:var(--acc)}
.ms-card .row{display:flex;flex-wrap:wrap;gap:6px}.ms-card .ms-g{background:none;border-color:transparent;color:var(--ink2)}.ms-card .ms-x{border:0;background:none;font-size:18px;line-height:1;cursor:pointer;color:var(--mut);padding:2px 4px}
.ms-card .ms-ok{color:var(--good);font-weight:600;margin:0 0 8px}
.ms-hi{outline:3px solid var(--acc)!important;outline-offset:2px;border-radius:10px;animation:mspulse 1.2s ease-in-out infinite}
@keyframes mspulse{50%{outline-color:rgba(255,90,31,.25)}}
.ms-offer{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 16px;padding:12px 16px;border-radius:14px;background:light-dark(#fff3ec,#2a1d17);border:1px solid var(--acc)}
.ms-offer b{font-size:16px}.ms-offer span{color:var(--ink2);flex:1;min-width:200px}
.ms-card.ms-dock{left:50%;top:auto;bottom:10px;transform:translateX(-50%);width:min(760px,calc(100vw - 20px));box-shadow:0 -6px 30px rgba(0,0,0,.18)}
body.ms-docked .start{padding-bottom:var(--msh,0px)}
@media (max-width:900px){.ms-card{left:8px;right:8px;top:auto;bottom:8px;width:auto}}`;
    document.head.appendChild(s);
  }

  function snapCur() {
    const s = STEPS[st.i], p = P();
    st.snap = s && s.snap && p ? s.snap(p) : {};
  }
  M.start = (fresh = true) => {
    css();
    if (fresh || !st) st = { on: true, i: 0, done: [], skipped: [], snap: {}, t0: Date.now(), pdf: false };
    st.on = true;
    // pradedant iš pradžios ekrano – tuščias projektas (šabloną galima pasirinkti 2 žingsnyje)
    if (A() && !$('#start').hidden && (st.i !== 1 || A().p)) { if (!A().p || fresh) A().setProject(N.newProject(), true); A().showStart(false); }
    st.pid = A() && A().p ? A().p.id : null;
    snapCur(); save(st); render(); tick();
    clearInterval(timer); timer = setInterval(tick, 600);
  };
  M.resume = () => { st = load(); if (!st) return M.start(true); M.start(false); };
  M.pause = () => { if (!st) return; st.on = false; save(st); stopUi(); if (A()) A().toast(t('Gidas sustabdytas. Tęsti galite meniu „Projektas“ → „Pastatyk savo pirmą namą“.')); };
  M.stop = () => { st = null; try { localStorage.removeItem(KEY); } catch (e) {} stopUi(); };
  M.state = () => st;
  function stopUi() { clearInterval(timer); timer = null; if (el) el.remove(); el = null; hi(null); document.body.classList.remove('ms-docked'); }
  function next(how) {
    const s = STEPS[st.i];
    if (s.id === 'site' && P() && P().site) st.site = { w: P().site.w, d: P().site.d }; // perkeliama, jei vėliau renkamasi šabloną
    if (how === 'skip') st.skipped.push(s.id); else st.done.push(s.id);
    st.i++;
    if (st.i >= STEPS.length) { st.on = false; st.finished = Date.now(); save(st); render(); hi(null); clearInterval(timer); return; }
    snapCur(); msgUntil = Date.now() + 1500; save(st); render();
  }
  function tick() {
    if (!st || !st.on) return;
    const p = P();
    if (!p || !$('#start').hidden) { hi(st.i === 1 && !$('#start').hidden ? '#start .tc' : null); place(); return; }
    // pasirinktas kitas projektas (pvz., šablonas) – išsaugomas sklypo dydis iš 1 žingsnio
    if (st.pid !== p.id) {
      const had = st.pid != null; st.pid = p.id;
      if (had && st.site && p.site && (p.site.w !== st.site.w || p.site.d !== st.site.d)) { p.site.w = st.site.w; p.site.d = st.site.d; A().commit(); A().toast(t('Sklypo dydis perkeltas į pasirinktą namą.')); }
      snapCur(); save(st);
    }
    const s = STEPS[st.i];
    if (!s) return;
    if (s.done(p, st.snap || {}, st)) { const last = s.title; next('done'); if (A()) A().toast('✓ ' + t(last)); }
    else hi(s.hi());
    place();
  }
  /* Kortelės vieta: neuždengia paryškinto valdiklio, tuščio plano kortelės, įrankių ir mygtukų.
     Pradžios ekrane – apačioje kaip juosta, o ekranas gauna tiek pat vietos apačioje (niekas neuždengiama). */
  const RECT = (e) => { if (!e || e.hidden || e.closest('[hidden]')) return null; const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1 ? b : null; };
  function place() {
    if (!el) return;
    const start = !!($('#start') && !$('#start').hidden);
    el.classList.toggle('ms-dock', start);
    document.body.classList.toggle('ms-docked', start);
    if (start) { document.body.style.setProperty('--msh', el.offsetHeight + 24 + 'px'); el.style.left = el.style.top = ''; return; }
    if (innerWidth <= 900) { el.style.left = el.style.top = ''; return; }
    const W = el.offsetWidth, H = el.offsetHeight, m = 10;
    const q = (s) => RECT($(s));
    const cv = q('#cv'), v3 = q('#v3'), pan = q('#panel'), lc = q('#dock') || q('#floors'), bar = q('.v3bar');
    const C = [];
    if (v3) C.push([v3.left + m, v3.bottom - m - H], [v3.right - m - W, v3.bottom - m - H]);
    if (cv) { const bot = q('#bottom'); const yb = (bot ? bot.top : cv.bottom) - m - H; C.push([(lc ? lc.right : cv.left) + m, yb], [cv.right - m - W, yb], [cv.right - m - W, cv.top + m]); }
    if (v3 && bar) C.push([v3.right - m - W, bar.bottom + m]);
    if (pan) C.push([pan.left - m - W, pan.bottom - m - H]);
    C.push([196, 66]);
    const av = [[hiEl && RECT(hiEl), 100], [q('#empty'), 60], [q('#mini'), 20], [bar, 20], [q('#floors'), 15], [q('#dock'), 15], [q('.zoomw'), 10], [q('#bottom'), 6], [pan, 8], [q('#menu'), 40], [q('header'), 30], [q('#v3hint'), 10], [$('#main.walk') ? cv : null, 40]]; // pasivaikščiojant planas – minižemėlapis
    const cost = ([x, y]) => {
      if (x < 4 || y < 4 || x + W > innerWidth - 4 || y + H > innerHeight - 4) return 1e12;
      return av.reduce((s, [b, w]) => (b ? s + w * Math.max(0, Math.min(x + W, b.right) - Math.max(x, b.left)) * Math.max(0, Math.min(y + H, b.bottom) - Math.max(y, b.top)) : s), 0);
    };
    let best = null, bc = Infinity;
    C.forEach((c) => { const k = cost(c); if (k < bc - 1) { bc = k; best = c; } });
    if (best) { el.style.left = Math.round(best[0]) + 'px'; el.style.top = Math.round(best[1]) + 'px'; }
  }
  M.place = place;
  function hi(sel) {
    const e = sel ? $(sel) : null;
    if (e === hiEl) return;
    if (hiEl) hiEl.classList.remove('ms-hi');
    hiEl = e; if (e) e.classList.add('ms-hi');
  }
  function render() {
    css();
    if (!el) {
      el = document.createElement('div'); el.className = 'ms-card card'; el.id = 'mission'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', t('Pastatyk savo pirmą namą'));
      document.body.appendChild(el);
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-ms]'); if (!b) return;
        const a = b.dataset.ms;
        if (a === 'ok') next('done');
        else if (a === 'skip') next('skip');
        else if (a === 'back' && st.i > 0) { st.i--; st.done = st.done.filter((x) => x !== STEPS[st.i].id); st.skipped = st.skipped.filter((x) => x !== STEPS[st.i].id); snapCur(); save(st); render(); }
        else if (a === 'pause') M.pause();
        else if (a === 'close') M.stop();
        else if (a === 'btn' && STEPS[st.i].btn) STEPS[st.i].btn[1]();
        else if (a === 'open' && STEPS[st.i].open) { STEPS[st.i].open[1](); setTimeout(place, 120); setTimeout(place, 500); }
      });
    }
    const n = STEPS.length;
    const dots = STEPS.map((s, i) => `<i class="${st.done.includes(s.id) ? 'd' : i === st.i ? 'c' : ''}" title="${t(s.title)}"></i>`).join('');
    if (st.i >= n) {
      const min = Math.max(1, Math.round((st.finished - st.t0) / 60000));
      el.innerHTML = `<div class="ms-top"><span>${t('Pastatyk savo pirmą namą')}</span><button class="ms-x" data-ms="close" aria-label="${t('Uždaryti')}">×</button></div><div class="ms-dots">${dots}</div>
        <h3>${t('Jūsų pirmasis namas paruoštas!')}</h3><p>${t('Per {m} min. nupiešėte namą, pamatėte jo kainą, pasivaikščiojote 3D ir atsisiuntėte pristatymą. Viską galite keisti toliau – kaina ir brėžiniai atsinaujins patys.', { m: min })}</p>
        <div class="row"><button class="btn sm pri" data-ms="close">${t('Baigti')}</button></div>`;
      place();
      return;
    }
    const s = STEPS[st.i];
    el.innerHTML = `<div class="ms-top"><span>${t('Pastatyk savo pirmą namą')} · ${t('{i} iš {n}', { i: st.i + 1, n })}</span><button class="ms-x" data-ms="pause" title="${t('Tęsti vėliau')}" aria-label="${t('Tęsti vėliau')}">×</button></div>
      <div class="ms-dots">${dots}</div>
      ${Date.now() < msgUntil && st.i > 0 ? `<p class="ms-ok">✓ ${t('Puiku! Kitas žingsnis:')}</p>` : ''}
      <h3>${t(s.title)}</h3><p>${t(s.text)}</p>
      <div class="row">${s.open ? `<button class="btn sm pri" data-ms="open">${t(s.open[0])}</button>` : ''}${s.btn ? `<button class="btn sm" data-ms="btn">${t(s.btn[0])}</button>` : ''}${s.ok ? `<button class="btn sm" data-ms="ok">${t('Tinka taip')}</button>` : ''}<button class="btn sm ms-g" data-ms="skip">${t('Praleisti')}</button>${st.i > 0 ? `<button class="btn sm ms-g" data-ms="back">${t('Atgal')}</button>` : ''}</div>`;
    place();
  }

  // PDF atsisiuntimas pažymimas, kai sukuriamas bet kuris PDF
  function wrapPdf() {
    if (!N.exportPDF || N.exportPDF._ms) return;
    const orig = N.exportPDF;
    N.exportPDF = async function (...a) { const r = await orig.apply(this, a); if (st && st.on) { st.pdf = true; save(st); setTimeout(tick, 50); } return r; };
    N.exportPDF._ms = true;
  }
  // pasiūlymas pradžios ekrane ir meniu punktas
  function offer() {
    const s = $('#start');
    if (!s || s.hidden || s.querySelector('.ms-offer')) return;
    const host = s.querySelector('.tg, .tpls, .grid') || s.firstElementChild;
    if (!host) return;
    const cur = load();
    const d = document.createElement('div'); d.className = 'ms-offer';
    d.innerHTML = cur && !cur.finished && cur.i > 0
      ? `<b>${t('Tęskite savo pirmą namą')}</b><span>${t('Liko {k} žingsniai iš {n}.', { k: STEPS.length - cur.i, n: STEPS.length })}</span><button class="btn acc" data-msgo="resume">${t('Tęsti')}</button>`
      : `<b>${t('Pirmą kartą? Pastatyk savo pirmą namą')}</b><span>${t('9 trumpi žingsniai: nuo sklypo iki kainos, 3D pasivaikščiojimo ir PDF. Galima praleisti bet kurį.')}</span><button class="btn acc" data-msgo="start">${t('Pradėti')}</button>`;
    host.parentNode.insertBefore(d, host);
  }
  function menuItem() {
    const m = $('#menu');
    if (!m || m.querySelector('[data-m="mission"]')) return;
    const b = document.createElement('button'); b.dataset.m = 'mission'; b.textContent = t('Pastatyk savo pirmą namą (gidas)');
    m.insertBefore(b, m.firstChild);
  }
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-msgo]');
    if (g) { e.stopPropagation(); if (g.dataset.msgo === 'resume') M.resume(); else M.start(true); return; }
    const m = e.target.closest('#menu [data-m="mission"]');
    if (m) { const cur = load(); if (cur && !cur.finished && cur.i > 0) M.resume(); else M.start(true); }
  }, true);
  function boot() {
    if (!N.App || !N.App.init) return setTimeout(boot, 200);
    css(); wrapPdf(); menuItem();
    // pradžios ekrano pasiūlymas: stebime, kada jis rodomas
    const s = $('#start');
    if (s) new MutationObserver(() => offer()).observe(s, { childList: true, attributes: true, attributeFilter: ['hidden'] });
    offer();
    const cur = load();
    if (cur && cur.on && !cur.finished) { st = cur; setTimeout(() => M.start(false), 800); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
