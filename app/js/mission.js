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

  /* Žingsniai. snap(p) – būsena žingsnio pradžioje; done(p, snap, st) – ar atlikta; hi() – ką paryškinti. ok – mygtukas „Tinka taip“. */
  const STEPS = [
    { id: 'site', title: 'Sklypo dydis', text: 'Atidarykite „Išorė ir aplinka“ ir įrašykite sklypo plotį ir gylį metrais. Nežinote tiksliai – palikite, kaip yra, ir spauskite „Tinka taip“.',
      snap: (p) => ({ w: p.site && p.site.w, d: p.site && p.site.d }), done: (p, s) => !!p.site && (p.site.w !== s.w || p.site.d !== s.d),
      hi: () => (inStep('ext') ? '#f-sw' : tab('ext')), ok: true },
    { id: 'rooms', title: 'Kambariai', text: 'Pasirinkite paruoštą namą arba nupieškite kambarius patys: plane spauskite „Kambarys“ ir tempkite pelę. Reikia bent 3 kambarių.',
      done: (p) => indoor(p).length >= 3 && area(p) >= 30,
      hi: () => (inStep('plan') ? '[data-tool="room"]' : tab('plan')), btn: ['Rinktis paruoštą namą', () => A().showStart(true)] },
    { id: 'doors', title: 'Durys', text: 'Įstatykite lauko duris: įrankis „Durys“, tada spustelėkite ant išorinės sienos. Vidaus durys – tarp kambarių.',
      done: (p) => p.openings.some((o) => o.kind === 'door' && (N.DOOR_TYPES[o.type] || {}).ext) && p.openings.filter((o) => o.kind === 'door').length >= 2,
      hi: () => (inStep('plan') ? '[data-tool="door"]' : tab('plan')) },
    { id: 'windows', title: 'Langai', text: 'Sudėkite langus: įrankis „Langas“, spustelėkite ant išorinės sienos. Kiekvienam kambariui – bent po vieną.',
      done: (p) => p.openings.filter((o) => o.kind === 'window').length >= 3,
      hi: () => (inStep('plan') ? '[data-tool="window"]' : tab('plan')) },
    { id: 'roof', title: 'Stogas', text: 'Skiltyje „Išorė ir aplinka“ pasirinkite stogo formą ir dangą. Patinka dabartinis – spauskite „Tinka taip“.',
      snap: (p) => ({ s: roofSig(p) }), done: (p, s) => roofSig(p) !== s.s,
      hi: () => (inStep('ext') ? '#pb .rt' : tab('ext')), ok: true },
    { id: 'finish', title: 'Apdaila', text: 'Išsirinkite fasado apdailą („Išorė ir aplinka“) arba grindis ir sienas kambariams („Apdaila“). Užtenka vieno pakeitimo.',
      snap: (p) => ({ s: finishSig(p) }), done: (p, s) => finishSig(p) !== s.s,
      hi: () => (inStep('ext') ? '#pb [data-facade]' : inStep('finish') ? '#pb' : tab('ext')), ok: true },
    { id: 'price', title: 'Kaina', text: 'Pažiūrėkite, kiek kainuotų statyba: atidarykite „Sąmata“. Kaina keičiasi iš karto, kai ką nors pakeičiate.',
      done: () => inStep('cost'), hi: () => tab('cost') },
    { id: 'walk', title: 'Pasivaikščiokite', text: 'Spauskite „Vaikščioti“ 3D lange ir apeikite namą iš vidaus (klavišai W A S D arba pelė).',
      done: () => !!(A() && A().v3 && A().v3.mode === 'walk'), hi: () => '#v3walk' },
    { id: 'pdf', title: 'PDF', text: 'Atsisiųskite namo pristatymą: „Projektas“ → „Atsisiųsti PDF“ → „Pristatymas klientui“.',
      done: (p, s, st) => !!st.pdf, hi: () => ($('#menu') && !$('#menu').hidden ? '[data-m="pdf"]' : '#mbtn') },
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
  function stopUi() { clearInterval(timer); timer = null; if (el) el.remove(); el = null; hi(null); }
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
    if (!p || !$('#start').hidden) { hi(st.i === 1 && !$('#start').hidden ? '#start .tc' : null); return; }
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
  }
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
      });
    }
    const n = STEPS.length;
    const dots = STEPS.map((s, i) => `<i class="${st.done.includes(s.id) ? 'd' : i === st.i ? 'c' : ''}" title="${t(s.title)}"></i>`).join('');
    if (st.i >= n) {
      const min = Math.max(1, Math.round((st.finished - st.t0) / 60000));
      el.innerHTML = `<div class="ms-top"><span>${t('Pastatyk savo pirmą namą')}</span><button class="ms-x" data-ms="close" aria-label="${t('Uždaryti')}">×</button></div><div class="ms-dots">${dots}</div>
        <h3>${t('Jūsų pirmasis namas paruoštas!')}</h3><p>${t('Per {m} min. nupiešėte namą, pamatėte jo kainą, pasivaikščiojote 3D ir atsisiuntėte pristatymą. Viską galite keisti toliau – kaina ir brėžiniai atsinaujins patys.', { m: min })}</p>
        <div class="row"><button class="btn sm pri" data-ms="close">${t('Baigti')}</button></div>`;
      return;
    }
    const s = STEPS[st.i];
    el.innerHTML = `<div class="ms-top"><span>${t('Pastatyk savo pirmą namą')} · ${t('{i} iš {n}', { i: st.i + 1, n })}</span><button class="ms-x" data-ms="pause" title="${t('Tęsti vėliau')}" aria-label="${t('Tęsti vėliau')}">×</button></div>
      <div class="ms-dots">${dots}</div>
      ${Date.now() < msgUntil && st.i > 0 ? `<p class="ms-ok">✓ ${t('Puiku! Kitas žingsnis:')}</p>` : ''}
      <h3>${t(s.title)}</h3><p>${t(s.text)}</p>
      <div class="row">${s.btn ? `<button class="btn sm pri" data-ms="btn">${t(s.btn[0])}</button>` : ''}${s.ok ? `<button class="btn sm${s.btn ? '' : ' pri'}" data-ms="ok">${t('Tinka taip')}</button>` : ''}<button class="btn sm ms-g" data-ms="skip">${t('Praleisti')}</button>${st.i > 0 ? `<button class="btn sm ms-g" data-ms="back">${t('Atgal')}</button>` : ''}</div>`;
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
