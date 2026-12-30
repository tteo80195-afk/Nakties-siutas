/* Programos valdiklis: būsena, žingsniai, skydeliai, simuliacija. */
(function () {
  const N = window.N, G = N.G, esc = N.esc;
  const $ = (s) => document.querySelector(s);
  const f1 = (v) => N.fmtN(v, 1);
  const FOCUSABLE = 'input:not([type=hidden]):not([disabled]),select:not([disabled]),textarea:not([disabled]),button:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])';

  const TOOLS = {
    select: { name: 'Žymėti', key: 'V', ic: '<path d="M6 3l13 7-6 1.5L10 18z"/>' },
    room: { name: 'Kambarys', key: 'K', ic: '<path d="M4 5h16v14H4z" stroke-width="3"/>' },
    poly: { name: 'Forma', key: 'P', ic: '<path d="M4 4h9v7h7v9H4z" stroke-width="3"/>' },
    wall: { name: 'Pertvara', key: 'W', ic: '<path d="M4 4h4v12h12v4H4z" fill="currentColor"/>' },
    door: { name: 'Durys', key: 'D', ic: '<path d="M3 20h18"/><path d="M6 20V6"/><path d="M6 6a14 14 0 0114 14" stroke-dasharray="3 3"/>' },
    window: { name: 'Langas', key: 'L', ic: '<path d="M3 9h18v6H3z"/><path d="M3 12h18"/>' },
    stairs: { name: 'Laiptai', key: 'S', ic: '<path d="M4 20h4v-4h4v-4h4V8h4"/>' },
    furniture: { name: 'Baldai', key: 'B', ic: '<path d="M5 11V8a2 2 0 012-2h10a2 2 0 012 2v3"/><path d="M3 11h18v6H3z"/><path d="M5 17v2M19 17v2"/>' },
    measure: { name: 'Matuoti', key: 'M', ic: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>' },
    zone: { name: 'Zona', key: 'Z', ic: '<path d="M4 6h16v12H4z" stroke-dasharray="3 2"/>' },
    zonepoly: { name: 'Laisva zona', key: '', ic: '<path d="M4 4h9v7h7v9H4z" stroke-dasharray="3 2"/>' },
    outdoor: { name: 'Augalai ir kt.', key: 'B', ic: '<circle cx="12" cy="9" r="6"/><path d="M12 15v6"/>' },
    roofwin: { name: 'Stoglangis', key: '', ic: '<path d="M3 14l9-9 9 9"/><path d="M9.5 9.5l5 0 1.5 4h-8z"/>' },
    epoint: { name: 'Aukščio taškas', key: '', ic: '<path d="M4 19c4-1 6-8 8-8s4 7 8 8"/><path d="M12 3v5M10 6l2 2 2-2"/>' },
    road: { name: 'Įvažiavimas', key: '', ic: '<path d="M7 21L10 3M17 21L14 3"/><path d="M12 6v2M12 11v2M12 16v2"/>' },
    siteobj: { name: 'Sodo objektai', key: '', ic: '<path d="M3 20h18"/><circle cx="8" cy="11" r="4"/><path d="M8 15v5"/><path d="M14 20l2-8 4 2-1 6"/>' }, // V2-E8 / Modulis B (site2d.js)
    beam: { name: 'Sija', key: '', ic: '<path d="M3 9h18M3 15h18" stroke-dasharray="3 2"/><path d="M3 7v10M21 7v10"/>' }, // V2-E5
    column: { name: 'Kolona', key: '', ic: '<path d="M9 4h6v16H9z" fill="currentColor"/><path d="M4 20h16"/>' }, // V2-E5
    secline: { name: 'Pjūvio linija', key: '', ic: '<path d="M4 12h16" stroke-dasharray="4 2 1 2"/><path d="M5 12V6M19 12V6"/><path d="M3 8l2-3 2 3M17 8l2-3 2 3"/>' },
    eng: { name: 'Inžinerija', key: 'I', ic: '<path d="M13 2L5 13h6l-1 9 8-11h-6z"/>' },
  };
  // kritikas 3 (6): įrankių grupių pavadinimai (pagal pirmą žinomą grupės įrankį)
  const DOCK_GROUPS = { room: 'Piešti', poly: 'Piešti', wall: 'Piešti', door: 'Įdėti', window: 'Įdėti', stairs: 'Įdėti', furniture: 'Įdėti', measure: 'Matuoti', secline: 'Matuoti', beam: 'Konstrukcija', column: 'Konstrukcija', secret: 'Ypatingi', ramp: 'Ypatingi', zone: 'Aplinka', zonepoly: 'Aplinka', road: 'Aplinka', outdoor: 'Aplinka', siteobj: 'Aplinka', roofwin: 'Stogas ir inžinerija', epoint: 'Stogas ir inžinerija', eng: 'Inžinerija' };
  const STEP_TOOLS = {
    plan: ['select', '|', 'room', 'poly', 'wall', '|', 'door', 'window', 'stairs', 'furniture', '|', 'measure', 'secline', '|', 'beam', 'column'],
    finish: ['select', '|', 'furniture', 'door', 'window', '|', 'eng'],
    ext: ['select', '|', 'zone', 'zonepoly', 'road', 'outdoor', 'siteobj', 'window', 'door', '|', 'roofwin', 'epoint', '|', 'eng'],
    cost: [],
    build: [],
    docs: [],
  };
  N.PlanExt = Object.assign(N.PlanExt || {}, { TOOLS, STEP_TOOLS }); // E3.3 / E3.4: papildomi plano įrankiai (plan-ext.js)
  // N1 zonos (ui-kit.js N.UI.ZONES): „Išorė ir aplinka“ žingsnyje kiekviena zona turi savo įrankius; kitos zonos įrankiai – po skyrikliu, pritemdyti
  const ZONE_TOOLS = { out: ['window', 'door', 'roofwin'], site: ['zone', 'zonepoly', 'road', 'outdoor', 'siteobj', 'epoint'] };
  const OUT_TABS = ['roof', 'fac', 'eng'], SITE_TABS = ['site', 'relief'];
  // N1: zonų skaitikliai – sąmatos etapai ir normų taisyklės (pirmas kodas) priskiriami zonoms
  const STAGE_ZONE = { prep: 'plan', found: 'plan', shell: 'plan', roof: 'out', openings: 'out', facade: 'out', mep: 'in', interior: 'in', furniture: 'in', landscape: 'site', extras: 'cost' };
  const NORM_ZONE = { height: 'plan', attic: 'plan', area: 'plan', width: 'plan', kitchen: 'plan', bath: 'plan', entrance: 'plan', stairs: 'plan', stairw: 'plan', door: 'plan', roofaccess: 'plan',
    vent: 'in', lux: 'in', smoke: 'in', doorw: 'in', garage: 'in', boiler: 'in', chimney: 'in', 'str-mep': 'in',
    light: 'out', sun: 'out', escape: 'out', winguard: 'out', doorh: 'out', energy: 'out', 'str-lintel': 'out', height8: 'out',
    site: 'site', boundary: 'site', fire: 'site', cover: 'site', 'reg-intens': 'site', 'reg-height': 'site', 'reg-floors': 'site', 'reg-dist': 'site', 'reg-line': 'site', 'reg-pitch': 'site', 'reg-green': 'site', access: 'site' };
  /** Kritikas 2 (13): kur eiti nepatikrintai taisyklei patikrinti – [zona, įrankis | laukas, mygtuko tekstas]. */
  const NORM_GO = {
    light: ['plan', 'window', 'Pridėti langą'], sun: ['plan', 'window', 'Pridėti langą'], escape: ['plan', 'window', 'Pridėti langą'], winguard: ['plan', 'window', 'Langai plane'],
    door: ['plan', 'door', 'Pridėti duris'], doorw: ['plan', 'door', 'Durys plane'], entrance: ['plan', 'door', 'Pridėti lauko duris'], doorh: ['plan', 'door', 'Durys plane'], access: ['plan', 'door', 'Lauko durys plane'],
    stairs: ['plan', 'stairs', 'Pridėti laiptus'], stairw: ['plan', 'stairs', 'Laiptai plane'], kitchen: ['plan', 'room', 'Pridėti kambarį'], bath: ['plan', 'room', 'Pridėti kambarį'],
    area: ['plan', 'select', 'Kambariai plane'], width: ['plan', 'select', 'Kambariai plane'], height: ['plan', 'select', 'Aukšto aukštis'], attic: ['plan', 'select', 'Mansarda plane'], roofaccess: ['plan', 'select', 'Planas'],
    vent: ['finish', 'eng', 'Atidaryti inžineriją'], lux: ['finish', 'eng', 'Atidaryti inžineriją'], smoke: ['finish', 'eng', 'Atidaryti inžineriją'], boiler: ['finish', 'eng', 'Atidaryti inžineriją'], chimney: ['finish', 'eng', 'Atidaryti inžineriją'], 'str-mep': ['finish', 'eng', 'Atidaryti inžineriją'], garage: ['plan', 'door', 'Garažo durys'],
    energy: ['out', 'eng', 'Šiltinimas ir energija'], 'str-lintel': ['plan', 'select', 'Sienos plane'], height8: ['out', 'roof', 'Stogas'],
  };
  /** Ženkliukas sąmatos eilutėje (N.UI.badge; klasė est – suderinamumui su ankstesniu žymėjimu). */
  const BDG = (k, tx) => (N.UI ? N.UI.badge(k, tx, 'est') : `<span class="est">${tx}</span>`);
  /** Bendros kraštinių atkarpos ilgis (cm) tarp daugiakampių a ir b (kolinearios kraštinės, ≤ 3 cm atstumu); open – a yra atkarpa, ne daugiakampis. */
  function sharedEdge(a, b, open) {
    let tot = 0;
    const ea = open ? [[a[0], a[1]]] : a.map((p, i) => [p, a[(i + 1) % a.length]]);
    ea.forEach(([p, q]) => {
      const L = G.dist(p, q); if (L < 1) return;
      const u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
      b.forEach((r, j) => {
        const s = b[(j + 1) % b.length];
        const d1 = Math.abs((r[0] - p[0]) * u[1] - (r[1] - p[1]) * u[0]), d2 = Math.abs((s[0] - p[0]) * u[1] - (s[1] - p[1]) * u[0]);
        if (d1 > 3 || d2 > 3) return;
        const t1 = (r[0] - p[0]) * u[0] + (r[1] - p[1]) * u[1], t2 = (s[0] - p[0]) * u[0] + (s[1] - p[1]) * u[1];
        tot += Math.max(0, Math.min(L, Math.max(t1, t2)) - Math.max(0, Math.min(t1, t2)));
      });
    });
    return tot;
  }
  const HINTS = {
    secline: 'Spustelėkite pjūvio linijos pradžią ir pabaigą. Rodyklės rodo žiūrėjimo kryptį.',
    beam: 'Spustelėkite patalpoje – sija statoma skersai perdangos tarpatramio, galai atsiremia į laikančias sienas. Shift – kita kryptimi.',
    column: 'Spustelėkite ant sijos – kolona po ja (virš aukštesnio aukšto – iki pamato), su padiniu pamatu.',
    select: 'Spustelėkite kambarį, sieną, duris ar baldą – atsidarys jo skydelis. Kad pajudintumėte, spustelėkite dukart ir tempkite.',
    room: 'Vilkite pele, kad nupieštumėte kambarį, arba įrašykite dydį metrais (pvz. 5x4 arba 4,5x3) ir Enter. Kraštai prilimpa prie kitų kambarių.',
    zone: 'Vilkite pele lauko zonai: terasai, trinkelėms, vejai.',
    poly: 'Spustelėkite kampus arba įrašykite ilgį (pvz. 4,5) ir Enter. Shift – kampas kas 15°. Uždarykite spustelėję pirmą tašką arba Enter.',
    zonepoly: 'Spustelėkite zonos kampus. Uždarykite spustelėję pirmą tašką.',
    wall: 'Spustelėkite pradžią ir pabaigą arba įrašykite ilgį ir Enter. Shift – kampas kas 15°. Esc – baigti.',
    door: 'Spustelėkite ant sienos. Durys atsidarys į tą pusę, kur spustelėjote.',
    window: 'Spustelėkite ant išorinės sienos.',
    place: 'Spustelėkite plane. Prie sienos baldas prilimpa pats. R – pasukti, Shift – dėti kelis.',
    measure: 'Vilkite atstumui išmatuoti.',
    calib: 'Spustelėkite du taškus, tarp kurių atstumą žinote, ir įveskite tikrąjį ilgį. DXF fone taškai prisitraukia prie linijų galų (Alt – be prisitraukimo).',
    roofwin: 'Spustelėkite ant stogo ten, kur norite stoglangio ar frontonėlio. Tipą pasirinkite dešinėje.',
    siteobj: 'Pasirinkite objektą dešinėje ir spustelėkite taškus plane. Enter arba dukart spustelėkite – baigti, Backspace – atšaukti tašką, Esc – nutraukti.',
    road: 'Spustelėkite kelio taškus nuo gatvės iki namo. Dukart spustelėkite arba Enter – baigti, Esc – atšaukti.',
    epoint: 'Spustelėkite sklype – taškas gaus esamą žemės aukštį, jį galėsite pakeisti dešinėje.',
    eng: 'Inžinerija: rozetės, jungikliai, vamzdynai ir ortakiai. Taškus galima tempti, Delete – ištrinti.',
    stairs: 'Pasirinkite laiptus dešinėje ir spustelėkite plane apatiniame aukšte – viršuje anga atsiras pati. R – pasukti.',
    furniture: 'Pasirinkite baldą dešinėje ir spustelėkite plane. Prie sienos baldas prilimpa pats. R – pasukti.',
    outdoor: 'Pasirinkite objektą dešinėje ir spustelėkite sklype.',
  };

  const App = (N.App = {
    p: null, level: 0, sel: null, step: 'plan', locked: false, showDims: true, cutaway: false,
    get insets() { if (N.Shell && N.Shell.app) return N.Shell.planInsets(); /* E1.2: planas – langelis */ return document.getElementById('main').classList.contains('big') ? { l: 10, t: 10, r: 10, b: 10 } : { l: 200, t: 40, r: 70, b: 70 }; }, wallet: { balance: N.TER.start, spent: 0 },
    catGroup: null, catQuery: '', roomType: 'auto', zoneType: 'terrace', doorType: 'auto', winPreset: 1, wallT: 12,

    init() {
      if (N.ITEMS) Object.keys(N.ITEMS).forEach((k) => { if (N.ITEMS[k] && !N.ITEMS[k].id) N.ITEMS[k].id = k; }); // aruodas 3–5: N.ITEMS[k] be id (pvz. stairs-spiral-roof) – kortelė „data-cat=undefined“, paieška krisdavo
      this.plan = new N.Plan2D($('#svg'), this);
      this.hist = new N.History();
      // e1228 (krovimas): pirma parodomas pradžios ekranas, 3D variklis (WebGL) kuriamas iškart po to (rest); iki tol this.v3 = null
      this.v3 = null;
      this.bindUI();
      this.showStart(true);
      let started = false;
      const rest = () => {
        if (started) return; started = true;
        this.initView3D();
        if (this.v3 && this.p) { this.v3.setProject(this.p); this.v3.setFocusLevel(this.level); this.v3.fitView(); this.v3Busy(); } // projektas atidarytas dar prieš 3D
        N.Store.init().then(async (mode) => {
          this.wallet = await N.Store.wallet();
          if (N.Pro) { try { await N.Pro.load(); } catch (e) { console.warn(e); } }
          if (N.UserModels) { try { await N.UserModels.init(); } catch (e) { console.warn(e); } }
          this.renderWallet();
          $('#saved').textContent = mode === 'cloud' ? 'Saugoma paskyroje' : 'Saugoma naršyklėje';
          // Kritikas 4 (1): paskutinis projektas atkuriamas po pradžios ekranu, bet pradžia NEuždaroma – ji lieka, kol vartotojas pats
          // pasirenka (šabloną, tuščią lapą, „Greitas namas“ ar „Tęsti projektą …“ – data-act="closestart"). Jei vartotojas jau spėjo pasirinkti – neliečiama.
          const last = N.Store.lastId();
          if (last && !this.p) {
            const p = await N.Store.load(last);
            if (p && !this.p) this.setProject(p);
          }
          if (!$('#start').hidden) this.renderStart();
        });
        setInterval(() => this.tick(), 100);
      };
      this.afterPaint(rest);
      setTimeout(() => { if (window.__pk) window.__pk.ready(); }, 0); // e1230: statinė pradžia (index.html) perduoda valdymą; anksčiau paspaustas pasirinkimas įvykdomas (po visų DOMContentLoaded)
    },
    /** Vykdo fn, kai pradžios ekranas jau parodytas (ne tik suplanuotas): du kadrai ir 150 ms.
     *  Vien requestAnimationFrame neužtenka – WebGL kūrimas užimdavo vaizdo procesą ir kadras pasirodydavo ~1,5 s vėliau. Fone (rAF neveikia) – laikmatis. */
    afterPaint(fn) {
      let done = false; const go = () => { if (!done) { done = true; fn(); } };
      if (window.requestAnimationFrame) requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(go, 150)));
      setTimeout(go, 700);
    },
    initView3D() {
      try {
        this.v3 = new N.View3D($('#v3c'), {
          onPick: (sel) => this.pick3d(sel),
          onWalk: (x, y, level, yaw) => this.onWalk(x, y, level, yaw),
          onNear: (k) => { const h = $('#v3hint'); if (!h || !this.walking) return; if (k === 'secret') { h.textContent = N.t('E (arba spustelėkite) – atidaryti slaptas duris'); h.hidden = false; } else if (h.textContent === N.t('E (arba spustelėkite) – atidaryti slaptas duris')) h.hidden = true; }, // N2
          onFreed: (auto) => this.toast(auto ? N.t('Įstrigote – perkėlėme į artimiausią laisvą vietą') : N.t('Perkelta į artimiausią laisvą vietą')), // J3
          // E2: kameros tipas pakeistas pačiame 3D (Esc, išsaugotas vaizdas) – sąsaja seka
          onCamType: (t) => { if (t === 'top') { if (this.walking) this.stopWalk(); } else if (!this.walking) this._walkUI(); if (N.Shell && N.Shell.renderCam) N.Shell.renderCam(); },
        });
        $('#v3load').classList.add('off');
        window.dispatchEvent(new Event('nk-v3')); // 3D mygtukai (photo.js, pano-ui.js) – kai variklis jau yra
      } catch (e) {
        console.error(e);
        this.v3 = null;
        $('#v3load').textContent = '3D vaizdas šioje naršyklėje neveikia (išjungtas WebGL). Planas, sąmata, brėžiniai ir PDF veikia. 3D įjungsite Chrome, Edge ar Firefox naršyklėje, nustatymuose įjungę aparatinį spartinimą.';
      }
    },

    /* ---------- Projektas ---------- */
    setProject(p, fresh) {
      if (this.viewOnly && N.RFI && p && p.id !== this._viewId) N.RFI.leaveView(this);
      if (this.p && p !== this.p) this.flushSave();
      this.p = N.normalize(p);
      if (N.MatPicker) N.MatPicker.ensure(this.p); // E7: dažų atspalviai (<medžiaga>~rrggbb) → N.MAT
      // L (aplinka.md 125, savininko sprendimas 2026-12-20): numatytoji šiaurė – įėjimas iš šiaurės. Atidarant projektą su namu be p.site.north
      // (šablonas, senas projektas) įrašoma N.Core.site.defaultNorth(p) ir northAuto. Ne normalize – atšaukimo būsenos turi likti tokios, kokios įrašytos.
      if (this.p.site && this.p.site.north == null && this.p.rooms.some((r) => !N.isOutdoor(r)) && N.Core.site && N.Core.site.defaultNorth) {
        try { const n = N.Core.site.defaultNorth(this.p); if (typeof n === 'number' && isFinite(n)) { this.p.site.north = n; this.p.site.northAuto = true; } } catch (e) { console.warn('numatytoji šiaurė', e); }
      }
      this.loadBg();
      const lv = N.groundLevels(this.p);
      this.level = lv.length ? lv[0] : 0;
      this.sel = null;
      if (this.simOpts && !this.viewOnly) this.simOpts(); // statybos pradžia („Dabar“ = šiandiena) – iškart, ne pirmą kartą atidarius „Sąmatą“: kaina ir trukmė visur nuo tos pačios datos
      this.hist.reset(this.p);
      if (N.Apsaugos) N.Apsaugos.remember(this.p);
      $('#pname').value = this.p.name;
      this.fitName();
      this.locked = !!(this.p.sim && this.p.sim.status === 'running') || !!this.viewOnly;
      if (this.v3) { this.v3.setProject(this.p); this.v3.setFocusLevel(this.level); setTimeout(() => this.v3 && this.v3.fitView(), 250); }
      this.v3Busy();
      this.setStep(this.p.sim && this.p.sim.status && this.p.sim.status !== 'idle' ? 'build' : 'plan');
      requestAnimationFrame(() => this.plan.fit());
      if (fresh) this.save();
    },
    /** Naujokas R26, e1230: atidarius projektą kelias sekundes matėsi tik tuščias dangus. Užrašas „Statomas namas…“ rodomas iškart (dar prieš statant sceną,
     *  nes statant langas nepersipiešia) ir nuimamas, kai nupieštas pirmas namo vaizdas – juodraštis arba tikras kadras (a-pbr.js). */
    v3Busy() {
      const el = $('#v3load'), v = this.v3, t0 = performance.now(); clearInterval(this._v3b);
      if (!el || (v && !v.renderer)) return;
      if (this.p && this.p.rooms.length) { el.innerHTML = `<span role="status" elementtiming="v3load">${N.t('Statomas namas…')}</span>`; el.classList.add('busy'); el.classList.remove('off'); }
      if (!v) return; // 3D variklis dar kuriamas – init() pakvies dar kartą
      const f0 = v.renderer.info.render.frame;
      this._v3b = setInterval(() => {
        const wait = v._draftAt > t0 ? false : v._compiling || v._busy || v.renderer.info.render.frame <= f0 + 1;
        if (!wait || performance.now() - t0 > 60000) { clearInterval(this._v3b); el.classList.add('off'); el.classList.remove('busy'); }
      }, 60);
    },
    changed(live) {
      this.p._rev = (this.p._rev || 0) + 1;
      this.plan.renderSoon();
      if (this.v3) this.v3.setProject(this.p);
      clearTimeout(this._pt);
      this._pt = setTimeout(() => this.renderPanel(), live ? 250 : 0);
      if (!live) this.commit();
    },
    commit() {
      if (this.viewOnly && N.RFI) { N.RFI.guard(this); return; } // GRK-16 peržiūros režimas: modelio pakeitimai atstatomi
      this.p._rev = (this.p._rev || 0) + 1;
      if (N.Apsaugos) N.Apsaugos.sanitize(this.p); // E12: saugiklis prieš istoriją ir išsaugojimą
      if (N.Apsaugos && N.Apsaugos.enforce) N.Apsaugos.enforce(this); // kritikas 4 (2): kambarys > 150 m² (garažas > 250) – sumažinamas iki ribos prieš istoriją
      if (this.hist.commit(this.p)) this.save();
      this.renderUndo();
      this.renderFloors();
      this.renderEmpty();
      this.plan.render(); // planas pirmas: normų ženklai matomi iškart (< 100 ms), skydelis – po jo
      this.renderPanel();
      if (this.v3) this.v3.setProject(this.p);
      if (N.Apsaugos) N.Apsaugos.afterCommit(this); // E12: nauja problema – švelnus pranešimas su „Pataisyti“
    },
    /** Projekto pavadinimo laukas – plotis pagal tekstą (ne nukirptas „Kubas su terasa ant st“), visas pavadinimas – užuominoje. */
    fitName() {
      const el = $('#pname');
      if (!el) return;
      el.title = el.value;
      el.style.width = Math.round(Math.min(Math.max(170, el.value.length * 8.6 + 26), Math.max(170, Math.min(340, innerWidth * 0.24)))) + 'px';
    },
    /** Neįrašyta (naršyklės saugykla pilna): sakoma tiesiai ir pasiūlomas failas; pranešimas – ne dažniau kaip kas minutę. */
    saveFailed() {
      $('#saved').textContent = N.t('Neišsaugota');
      if (Date.now() - (this._sfAt || 0) < 60000) return;
      this._sfAt = Date.now();
      this.toast(N.t('Projekto išsaugoti nepavyko: naršyklės saugykla pilna. Atsisiųskite projekto failą arba ištrinkite senus projektus.'), N.t('Atsisiųsti failą'), () => { const { _rev, ...clean } = this.p; this.saveBlob(new Blob([JSON.stringify(clean)], { type: 'application/json' }), this.fileBase() + '.json'); });
    },
    /** Dar neįrašytas (laukia 0,9 s) projektas įrašomas iškart – prieš atidarant kitą. */
    flushSave() {
      if (!this._st || !this.p || this.viewOnly) return;
      clearTimeout(this._st); this._st = 0;
      N.Store.save(this.p, { background: true }).catch((e) => { console.warn(e); this.saveFailed(); });
    },
    save() {
      if (this.viewOnly) return N.RFI && N.RFI.saveLocal(this); // peržiūros nuoroda: svečio naršyklėje saugomos tik jo pastabos
      clearTimeout(this._st);
      $('#saved').textContent = 'Saugoma…';
      this._st = setTimeout(async () => {
        this._st = 0;
        try {
          const where = await N.Store.save(this.p);
          $('#saved').textContent = where === 'cloud' ? 'Išsaugota paskyroje' : 'Išsaugota naršyklėje';
          if (N.Store.lastConflict) { N.Store.lastConflict = null; this.toast('Projektą tuo metu pakeitė kita kortelė ar įrenginys – jų variantas išsaugotas versijų istorijoje (Projektas → Versijos).'); }
          N.Store.maybeAutoVersion(this.p).catch((e) => console.warn(e));
        } catch (e) {
          console.warn(e);
          const local = !e.full && N.LS.get('nk-p-' + this.p.id); // paskyra nepasiekiama: vietinė kopija tikrai įrašyta?
          if (local && local.updated === this.p.updated) $('#saved').textContent = N.t('Išsaugota naršyklėje');
          else this.saveFailed();
        }
      }, 900);
    },
    undo() {
      const s = this.hist.undo();
      if (!s) return;
      this.restore(s);
    },
    redo() {
      const s = this.hist.redo();
      if (!s) return;
      this.restore(s);
    },
    restore(s) {
      const sim = this.p.sim, rfi = this.p.rfi, rev0 = this.p._rev || 0;
      this.p = N.normalize(Object.assign(s, { sim, rfi, id: this.p.id }));
      this.p._rev = Math.max(this.p._rev || 0, rev0) + 1; // versija tik didėja: po „Atšaukti“ ir „Grąžinti“ abi buvo 1, kainos talpyklos (raktas – id ir _rev) rodė seną kainą (naujokas R3)
      if (N.MatPicker) N.MatPicker.ensure(this.p); // E7: atspalviai po atšaukimo
      this.sel = null;
      // SCN-10: atšaukus aukšto pridėjimą (ar pakartojus jo trynimą) rodomas aukštas gali išnykti – pereinama į artimiausią esamą
      if (!this.p.levels.some((l) => l.idx === this.level)) {
        const ids = this.p.levels.map((l) => l.idx);
        this.level = ids.includes(0) ? 0 : ids.reduce((a, b) => (Math.abs(b - this.level) < Math.abs(a - this.level) ? b : a), ids[0]);
        this.plan.draft = null;
        if (this.v3) this.v3.setFocusLevel(this.level);
      }
      this.renderAll();
      if (this.v3) this.v3.setProject(this.p);
      // istorijos „dabartinė“ būsena = atkurta (po normalize ir piešimo papildytų laukų, pvz. sections: []), kitaip kitas commit įrašytų fantominį žingsnį
      { const { _rev, updated, sim: _s, rfi: _f, ...rest } = this.p; this.hist.last = JSON.stringify(rest); }
      if (N.Apsaugos) N.Apsaugos.remember(this.p);
      this.save();
    },

    /* ---------- Žingsniai ---------- */
    setStep(s) {
      if (this.walking) { this.stopWalk(); if (this.v3) this.v3.fitView(); } // e1228 6: iš vaikščiojimo į kitą žingsnį – visas namas, ne vaizdas prie figūrėlės (prie durų)
      this.zoneFilter = null;
      // N1 zonos: „Išorė“ ir „Aplinka“ – tas pats žingsnis ext, skiriasi skirtukas (extnav.js); paskutinis zonos skirtukas prisimenamas
      if (s === 'out') { this.extTab = OUT_TABS.includes(this._outTab) ? this._outTab : 'roof'; s = 'ext'; }
      else if (s === 'site') { this.extTab = SITE_TABS.includes(this._siteTab) ? this._siteTab : 'site'; s = 'ext'; }
      this.step = s;
      // U2: „Statyba“ – 2D plano langelis laikinai suskleidžiamas (namas neuždengtas), išėjus – grąžinamas (nustatymas neišsaugomas)
      if (N.Shell && N.Shell.ins && N.Shell.setInset) {
        if (s === 'build' && !N.Shell.ins.off) { N.Shell._autoFold = true; N.Shell.setInset({ off: true }, false); }
        else if (s !== 'build' && N.Shell._autoFold) { N.Shell._autoFold = false; N.Shell.setInset({ off: false }, false); }
      }
      this.renderSteps();
      const main = $('#main');
      main.classList.toggle('big', s === 'build' || this.big === true);
      if (s !== 'ext' && this.level < N.LEVEL_RANGE.min) this.level = 0;
      if (s === 'ext' && this.level !== 0 && !this.p.rooms.some((r) => r.level === this.level)) this.setLevel(0);
      this.setTool('select');
      this.sel = null;
      if (this.v3) {
        if (s === 'build') this.applyStage();
        else this.v3.setStage(null);
        if (s === 'ext' || s === 'build' || s === 'cost') { this.cutaway = false; this.v3.setCutaway(false); }
      }
      this.renderAll();
      setTimeout(() => { if (this.v3) this.v3.resize(); this.plan.fit(); }, 50);
    },
    /** Aktyvi zona: viršutinėje juostoje paryškinama zona (Planas, Vidus, Išorė, Aplinka, Sąmata, Statyba, Dokumentai). */
    zone() {
      if (this.step !== 'ext') return N.UI ? N.UI.zoneOf(this.step) : this.step;
      const b = document.querySelector('#pb .extnav button.on');
      const tab = b ? b.dataset.extab : this.extTab || 'site';
      return OUT_TABS.includes(tab) ? 'out' : 'site';
    },
    renderSteps() {
      const z = this.zone();
      document.querySelectorAll('#steps li').forEach((li) => {
        const on = li.dataset.zone ? li.dataset.zone === z : li.dataset.step === this.step;
        li.classList.toggle('on', on);
        if (on) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
      document.body.dataset.zone = z;
      this.renderZoneCounts();
      if (N.Shell) N.Shell.sync(this); // E1: stalčiai, „Lauke / Viduje“, kainos ir laiko juostelė (ui-shell.js)
      return z;
    },
    /** N1: kiekvienos zonos „Trūksta kainos“ (sąmatos eilutės be kainos) ir „Nepatikrinta“ (normų taisyklės) – iš D.cost ir normų būsenų. */
    zoneIssues() {
      const p = this.p;
      if (!p) return {};
      if (this._zi && this._zi.rev === p._rev && this._zi.p === p && this._zi.pr === N.PRICES_REV) return this._zi.v;
      const v = {};
      const z = (k) => (v[k] = v[k] || { price: [], norm: [] });
      if (!p.rooms.some((r) => !N.isOutdoor(r) && r.pts.length >= 3)) { this._zi = { rev: p._rev, p, pr: N.PRICES_REV, v }; return v; } // tuščias projektas – vietoj skaitiklių tuščios zonos kortelė
      try {
        const D = N.Core && N.Core.derive ? N.Core.derive(p) : null, cost = D ? D.cost : N.estimate ? N.estimate(p) : null;
        ((cost && cost.lines) || []).forEach((l) => { if (l.src === 'missing' || (N.PriceUnc && N.PriceUnc.status(l) === 'missing')) z(STAGE_ZONE[l.stage] || 'cost').price.push(l); });
      } catch (e) { /* be sąmatos */ }
      try { (N.Norms ? N.Norms.checklist(p) : []).filter((c) => c.state === 'nepatikrinta').forEach((c) => z(NORM_ZONE[c.codes[0]] || 'cost').norm.push(c)); } catch (e) { /* be normų */ }
      this._zi = { rev: p._rev, p, pr: N.PRICES_REV, v };
      return v;
    },
    renderZoneCounts() {
      const v = this.zoneIssues();
      document.querySelectorAll('#steps li[data-zone]').forEach((li) => {
        const k = li.dataset.zone, x = v[k] || { price: [], norm: [] };
        let b = li.querySelector('.zc');
        const n = x.price.length + x.norm.length;
        if (!n) { if (b) b.remove(); return; }
        if (!b) { b = document.createElement('b'); b.className = 'zc'; li.appendChild(b); }
        b.dataset.zc = k;
        b.className = 'zc' + (x.price.length ? ' zc-p' : ' zc-u');
        b.textContent = n;
        const T = (s, o) => (N.t ? N.t(s, o) : s.replace(/\{(\w+)\}/g, (m, q) => o[q]));
        b.title = [x.price.length ? T('Trūksta kainos: {n}', { n: x.price.length }) : '', x.norm.length ? T('Nepatikrinta: {n}', { n: x.norm.length }) : ''].filter(Boolean).join(' · ') + ' – ' + T('spustelėkite, kad matytumėte sąrašą');
      });
    },
    /** Zonos trūkumų sąrašas (filtras pagal zoną): eilutės be kainos ir nepatikrintos taisyklės. */
    panelZoneIssues() {
      const k = this.zoneFilter, x = this.zoneIssues()[k] || { price: [], norm: [] };
      const Z = (N.UI ? N.UI.ZONES : []).find((q) => q.id === k) || { name: k };
      const B = (kind, tx) => (N.UI ? N.UI.badge(kind, tx) : esc(tx || ''));
      const T = (q, o) => (N.t ? N.t(q, o) : q.replace(/\{(\w+)\}/g, (m, w) => o[w]));
      let h = `<div><button class="btn sm" data-zfilter="">← ${esc(T('Visi'))}</button><h2 style="margin-top:12px">${esc(T('{z}: trūkumai', { z: T(Z.name) }))}</h2><p class="mu" data-zfn="${x.price.length + x.norm.length}">${esc(T('Rodoma tik ši zona: {a} be kainos, {b} nepatikrintų taisyklių.', { a: x.price.length, b: x.norm.length }))}</p></div>`;
      if (x.price.length) h += `<div><h2>Trūksta kainos</h2><div class="nlist">${x.price.map((l) => `<div class="nf zi-p">${B('noprice')}<b>${esc(l.name || l.id)}</b><span>${esc(l.id)} · ${f1(l.qty)} ${esc(l.unit || '')} – į sumą įtraukta 0 €</span></div>`).join('')}</div></div>`;
      if (x.norm.length) h += `<div><h2>${esc(T('Ką patikrinti'))}</h2><p class="mu">${esc(T('Šių taisyklių dar negalime patikrinti – trūksta duomenų. Prie kiekvienos: kodėl ji svarbi, ko trūksta ir kur tai įvesti.'))}</p><div class="nlist">${x.norm.map((c) => this.zoneNormRow(c, T)).join('')}</div></div>`;
      if (!x.price.length && !x.norm.length) h += `<p class="mu">${esc(T('Šioje zonoje trūkumų nėra.'))}</p>`;
      h += `<div class="row"><button class="btn w" data-zgo="${esc(Z.id === 'out' ? 'out' : Z.id === 'site' ? 'site' : Z.step || k)}">${esc(T('Atidaryti zoną „{z}“', { z: T(Z.name) }))}</button>${x.price.length ? '<button class="btn w" data-zgo="cost">Sąmata</button>' : ''}</div>`;
      return h;
    },
    /** Kritikas 2 (13): viena „tikrinti“ eilutė – kodėl taisyklė svarbi (vienas sakinys), ko trūksta ir mygtukas ten, kur tai įvedama. */
    zoneNormRow(c, T) {
      const B = (kind, tx) => (N.UI ? N.UI.badge(kind, tx) : esc(tx || ''));
      const one = String(c.plain || '').split(/(?<=[.!?])\s+/)[0] || '';
      const miss = String(c.reason || '').replace(/^trūksta duomenų:\s*/i, '').replace(/^missing data:\s*/i, '');
      const code = (c.codes || [])[0], r = String(c.reason || '');
      let go;
      if (/šiaurės kryptis|north/i.test(r)) go = `<button class="btn sm" data-zfocus="f-north">${esc(T('Nurodyti šiaurę'))}</button>`;
      else if (/sklypo dydis|numatytasis 30/i.test(r) || NORM_ZONE[code] === 'site') go = `<button class="btn sm" data-zfocus="f-sw">${esc(T('Įvesti sklypo dydį'))}</button>`;
      else { const g = NORM_GO[code] || [NORM_ZONE[code] === 'out' ? 'out' : NORM_ZONE[code] === 'in' ? 'finish' : 'plan', 'select', 'Atidaryti']; go = `<button class="btn sm" data-zigo="${esc(g[0] + '|' + g[1])}">${esc(T(g[2]))} →</button>`; }
      return `<div class="nf nk-u zi-u" data-zirule="${esc(code || '')}">${B('unchecked')}<b>${esc(c.name)}</b>${one ? `<span class="zi-why">${esc(one)}</span>` : ''}${miss ? `<span class="zi-miss">${esc(T('Ko trūksta:'))} ${esc(miss)}</span>` : ''}<div class="row">${go}</div></div>`;
    },
    /** Kritikas 2 (13): „tikrinti“ eilutės mygtukas – zona ir įrankis (pvz. Planas → Langas, Vidus → Inžinerija, Išorė → energija). */
    zoneGo(v) {
      const [st, tool] = String(v || '').split('|');
      this.zoneFilter = null;
      if (st === 'out') { this._outTab = tool === 'roof' || tool === 'fac' ? tool : 'eng'; this.setStep('out'); return; }
      this.setStep(st || 'plan');
      if (tool && tool !== 'select' && (TOOLS[tool] || tool === 'eng')) this.setTool(tool);
    },
    /** N1: tuščia zona – ką daryti pirmiausia (1–2 mygtukai); rodoma virš skydelio, turinio nepakeičia. */
    zoneEmpty() {
      const p = this.p, z = this.zone(), hasRooms = p.rooms.some((r) => !N.isOutdoor(r) && r.pts.length >= 3);
      const card = (t, txt, bs) => `<div class="zempty" data-zempty="${z}"><b>${esc(t)}</b><p class="mu">${esc(txt)}</p><div class="row">${bs.join('')}</div></div>`;
      const go = (k, t, pri) => `<button class="btn${pri ? ' pri' : ''}" data-zgo="${k}">${esc(t)}</button>`;
      const tpl = '<button class="btn" data-docm="templates">Pasirinkti šabloną</button>';
      if (!hasRooms && z === 'in') return card('Vidus dar tuščias', 'Apdaila, baldai ir inžinerija atsiras, kai plane bus patalpos.', [go('plan', 'Braižyti patalpas', true), tpl]);
      if (!hasRooms && z === 'out') return card('Išorė dar tuščia', 'Stogas ir fasadas kuriami pagal namo kontūrą – pirmiausia nubraižykite patalpas.', [go('plan', 'Braižyti planą', true), tpl]);
      if (!hasRooms && z === 'cost') return card('Sąmata dar tuščia', 'Kaina skaičiuojama iš plano: nubraižykite patalpas arba pradėkite nuo šablono.', [go('plan', 'Braižyti planą', true), tpl]);
      if (!hasRooms && z === 'docs') return card('Dokumentų dar nėra', 'Brėžiniai, sąmata ir leidimo paketas sudaromi iš plano.', [go('plan', 'Braižyti planą', true), tpl]);
      // kritika 31 N6: įrašius sklypo plotį kortelė nedingsta, kol žymeklis sklypo laukuose (kitaip laukai pašoka ir gylis neįrašomas)
      const inSite = !!(document.activeElement && /^f-s[wd]$/.test(document.activeElement.id) && this._zSite === p.id);
      if (inSite && !this._zSiteOut) { this._zSiteOut = true; document.addEventListener('focusout', () => setTimeout(() => { // išėjus iš laukų – pasenusi kortelė nuimama (po 250 ms, kad spustelėjimas spėtų įvykti)
        if (!this._zSite || (document.activeElement && /^f-s[wd]$/.test(document.activeElement.id)) || !document.querySelector('#pb .zempty[data-zempty="site"]')) return;
        this._zSite = null;
        if (this.p && N.Norms && N.Norms.siteKnown && N.Norms.siteKnown(this.p)) this.renderPanel();
      }, 250)); }
      if (z === 'site' && ((!p.rooms.some((r) => N.isOutdoor(r)) && !(N.Norms && N.Norms.siteKnown && N.Norms.siteKnown(p))) || inSite) && ((this._zSite = p.id), true))
        return card('Aplinka dar neaprašyta', 'Įveskite tikrąjį sklypo dydį ar ribas, tada pieškite terasas, takus ir įvažiavimą.', ['<button class="btn pri" data-zfocus="f-sw">Įvesti sklypo dydį</button>', '<button class="btn" data-act="tool-zone">Piešti terasą ar taką</button>']);
      return '';
    },
    renderAll() {
      this.renderDock();
      this.renderOpts();
      this.renderFloors();
      this.renderEmpty();
      this.renderPanel();
      this.renderUndo();
      this.renderWallet();
      $('#v3cut').classList.toggle('on', this.cutaway);
      this.plan.render();
      this.renderMini(); // kopijavimo / trynimo juosta – tik kai kas nors pažymėta
    },

    /* ---------- Įrankiai ---------- */
    setTool(t, opt) {
      if (this.locked && t !== 'select' && t !== 'measure') { this.lockedToast(); return; }
      if (this.plan) { this.plan.calibA = null; this.plan.calibSnap = null; }
      this.engOn = t === 'eng' && !!N.Eng;
      this.engPlace = null;
      if (this.engOn) {
        this.engLayers = this.engLayers || N.Eng.layersDefault();
        this.catMode = null; this.sel = null; this.toolUi = 'eng';
        this.plan.tool = 'select'; this.plan.toolOpt = {}; this.plan.draft = null;
        this.renderDock(); this.renderOpts(); this.renderPanel(); this.plan.render();
        this.setHint(HINTS.eng, true);
        return;
      }
      if (t === 'furniture' || t === 'outdoor' || t === 'stairs') {
        this.catMode = t;
        this.catGroup = t === 'stairs' ? 'Laiptai' : t === 'outdoor' ? 'Aplinka' : this.catGroup && !['Laiptai', 'Aplinka'].includes(this.catGroup) ? this.catGroup : N.CatUI ? '__pop' : 'Svetainė';
        this.sel = null;
        this.plan.tool = 'select';
        this.plan.toolOpt = {};
        this.plan.draft = null;
        this.toolUi = t;
        this.renderDock(); this.renderOpts(); this.renderPanel(); this.plan.render();
        this.setHint((HINTS[t] || '') + (t === 'stairs' ? this.stairUpHint() : ''), false); // A17: užuomina pagal pasirinktą įrankį (ne ankstesnio)
        return;
      }
      this.catMode = null;
      // SCN-10/08: braižymo įrankio skydelyje – jo parinktys (patalpos, durų tipas, lango dydis), ne anksčiau pažymėto objekto
      if (t !== 'select' && t !== 'measure' && this.sel) { this.sel = null; if (this.renderMini) this.renderMini(); }
      this.toolUi = t;
      this.plan.tool = t;
      this.plan.draft = null;
      this.plan.measure = null;
      this.plan.toolOpt = Object.assign({}, opt || {});
      if (t === 'door') Object.assign(this.plan.toolOpt, this.doorOpt());
      if (t === 'window') Object.assign(this.plan.toolOpt, this.winOpt());
      if (t === 'wall') this.plan.toolOpt.wallKind = 'wall';
      this.renderDock(); this.renderOpts(); this.renderPanel(); this.plan.render();
      this.setHint(HINTS[t] || '', t === 'select');
    },
    doorOpt() {
      if (this.doorType === 'arka') return { w: this.doorW || 100, h: 230 }; // P: arka (p-architektura-formos.js)
      const t = this.doorType === 'auto' ? 'int-flat' : this.doorType;
      const dt = N.DOOR_TYPES[t];
      return { w: this.doorW || dt.w, h: dt.h };
    },
    winOpt() {
      const pr = N.WIN_PRESETS[this.winPreset] || N.WIN_PRESETS[1];
      return { w: pr.w, h: pr.h };
    },
    renderDock() {
      let tools = STEP_TOOLS[this.step] || [];
      let other = new Set();
      if (this.step === 'ext') { // N1: zonos įrankiai pirmi, kitos zonos – po skyrikliu, pritemdyti (lieka pasiekiami)
        const z = OUT_TABS.includes(this.extTab) ? 'out' : 'site', mine = ZONE_TOOLS[z], oth = ZONE_TOOLS[z === 'out' ? 'site' : 'out'];
        other = new Set(oth);
        tools = ['select', '|', ...mine, '|', 'eng', '|', ...oth].filter((t) => t === '|' || TOOLS[t]);
        this._dockZone = z;
      } else this._dockZone = null;
      $('#bottom').style.display = tools.length ? '' : 'none';
      $('#dock').dataset.zone = this._dockZone || this.step;
      // kritikas 3 (6): grupės (tarp „|“) suskleidžiamos – žemame ekrane apatiniai įrankiai (Siena, Kolona) nenukerpami
      const btn = (t) => {
        const T = TOOLS[t];
        const on = this.toolUi === t || (!this.toolUi && t === 'select');
        return `<button data-tool="${t}" class="${on ? 'on' : ''}${other.has(t) ? ' oz' : ''}" title="${T.name}${T.key ? ' (' + T.key + ')' : ''}${other.has(t) ? ' – ' + (this._dockZone === 'out' ? 'Aplinka' : 'Išorė') : ''}"><svg class="ic" viewBox="0 0 24 24">${T.ic}</svg>${T.name}</button>`;
      };
      const groups = [[]];
      tools.forEach((t) => { if (t === '|') groups.push([]); else groups[groups.length - 1].push(t); });
      const gname = (g) => DOCK_GROUPS[g.find((t) => DOCK_GROUPS[t])] || 'Kiti įrankiai';
      this._dockOpen = this._dockOpen || {};
      const cur = this.toolUi || 'select';
      $('#dock').innerHTML = groups.filter((g) => g.length).map((g, i) => {
        if (i === 0) return g.map(btn).join('');
        const key = (this._dockZone || this.step) + ':' + g[0], open = this._dockOpen[key] !== false || g.includes(cur); // zona rakte: Išorė / Aplinka – atskiros būsenos
        return `<button type="button" class="dgrp${open ? ' open' : ''}${i === 1 ? ' prim' : ''}" data-dgrp="${key}" aria-expanded="${open}" title="${open ? 'Suskleisti' : 'Išskleisti'}: ${gname(g)}">${gname(g)}<i aria-hidden="true">${open ? '▾' : '▸'}</i></button>` + (open ? g.map(btn).join('') : '');
      }).join('');
      this._fitDock();
    },
    /** Įrankių juosta netelpa į kairį stulpelį – suskleidžiamos grupės nuo galo (ne su aktyviu įrankiu ir ne tos, kurias vartotojas pats išskleidė). */
    _fitDock() {
      const d = $('#dock'), col = d && d.closest('.lcol');
      if (!d || !col || this._fitting || !this.dockAutoFold) return; // automatinis suskleidimas išjungtas: įrankiai lieka DOM'e (testai, klaviatūra); netelpant – matoma slinktis, grupes suskleidžia vartotojas
      const over = () => d.getBoundingClientRect().bottom > Math.min(window.innerHeight, col.getBoundingClientRect().bottom) + 1;
      if (!over()) return;
      const all = [...d.querySelectorAll('.dgrp.open')].reverse();
      const hs = all.filter((h) => !h.classList.contains('prim')).concat(all.filter((h) => h.classList.contains('prim'))); // pagrindinė grupė – paskutinė
      this._fitting = true;
      try {
        for (const h of hs) {
          if (!over()) break;
          const k = h.dataset.dgrp;
          if (this._dockUser && this._dockUser[k]) continue;
          const tools = []; for (let n = h.nextElementSibling; n && !n.classList.contains('dgrp'); n = n.nextElementSibling) tools.push(n);
          if (tools.some((n) => n.classList.contains('on'))) continue;
          this._dockOpen[k] = false;
          tools.forEach((n) => n.remove()); h.classList.remove('open'); h.setAttribute('aria-expanded', 'false'); h.querySelector('i').textContent = '▸';
        }
      } finally { this._fitting = false; }
    },
    renderOpts() {
      const t = this.plan.tool;
      let h = '';
      if (t === 'place') {
        const c = N.ITEMS[this.plan.toolOpt.cat];
        const vs = c && c.sizes && this.plan.toolOpt.size ? c.sizes.find((x) => x.k === this.plan.toolOpt.size) : null;
        h = `<span class="lab">Dedama:</span><b style="font-size:14px">${esc(c ? c.name : '')}${vs ? ' – ' + esc(vs.name) : ''}</b><button class="chip" data-act="rotplace">Pasukti 90° (R)</button><button class="chip" data-act="endplace">Baigti (Esc)</button>`;
      }
      $('#opts').innerHTML = h;
      this.renderEmpty();
    },
    panelTool() {
      const t = this.plan.tool;
      let h = '';
      const T = TOOLS[t] || { name: '' };
      h += `<div><h2>Įrankis</h2><h3>${esc(t === 'poly' ? 'Laisvos formos kambarys' : t === 'zonepoly' ? 'Laisvos formos zona' : T.name)}</h3><p class="mu">${esc(HINTS[t] || '')}</p></div>`;
      if (t === 'room' || t === 'poly') {
        h += `<div><h2>Kokia patalpa</h2><div class="types"><button class="ty${this.roomType === 'auto' ? ' on' : ''}" data-rt="auto" title="Tipas ir pavadinimas parenkami pagal patalpos dydį ir formą"><i style="background:linear-gradient(135deg,#ffe6b5,#c9e4ff)"></i>Pagal dydį</button>` + ['living', 'kitchen', 'bedroom', 'bath', 'wc', 'hall', 'corridor', 'office', 'kids', 'wardrobe', 'tech', 'garage', 'room']
          .map((k) => `<button class="ty${this.roomType === k ? ' on' : ''}" data-rt="${k}"><i style="background:${N.ROOM_TYPES[k].c}"></i>${N.ROOM_TYPES[k].name}</button>`).join('') + '</div></div>';
      }
      if (t === 'room' && N.ArchShapes) { // P: formos – apvalus kambarys, pusapvalis erkeris, aštuonkampis, nusklembtas kampas (p-architektura-formos.js)
        const cur = this.plan.toolOpt.shape || 'rect';
        h += `<div><h2>Forma</h2><div class="chips">` + Object.entries(N.ArchShapes.SHAPES).map(([k, v]) => `<button class="chip${cur === k ? ' on' : ''}" data-rsh="${k}">${esc(N.t ? N.t(v) : v)}</button>`).join('') + `</div><p class="mu">${esc(N.t ? N.t('Ištempkite stačiakampį – forma įbrėžiama į jį. Erkerio plokščia pusė – link namo.') : 'Ištempkite stačiakampį – forma įbrėžiama į jį. Erkerio plokščia pusė – link namo.')}</p></div>`;
      }
      if (t === 'zone' || t === 'zonepoly') {
        h += `<div><h2>Zonos tipas</h2><div class="types">` + N.OUT_ORDER.map((k) => `<button class="ty${this.zoneType === k ? ' on' : ''}" data-zt="${k}"><i style="background:${N.ROOM_TYPES[k].c}"></i>${N.ROOM_TYPES[k].name}</button>`).join('') + '</div></div>';
      }
      if (t === 'door') {
        const types = ['auto', 'int-flat', 'int-panel', 'int-glass', 'int-sliding', 'int-double', 'int-hidden', 'opening', 'arka', 'ext-classic', 'ext-glass', 'ext-alu-side', 'ext-pivot', 'garage'];
        h += `<div><h2>Durų tipas</h2><div class="chips">` + types.map((k) => `<button class="chip${this.doorType === k ? ' on' : ''}" data-dt="${k}">${k === 'auto' ? 'Automatiškai' : k === 'arka' ? 'Arka (be durų)' : N.DOOR_TYPES[k].name.replace('Vidaus durys – ', '').replace('Lauko durys – ', 'Lauko: ')}</button>`).join('') + '</div><p class="mu">„Automatiškai“: išorinėje sienoje – lauko durys, viduje – vidaus.</p></div>';
        h += `<div><h2>Vidaus durų plotis, cm</h2><div class="chips"><button class="chip${!this.doorW ? ' on' : ''}" data-dw="0">Standartinis</button>` + [70, 80, 90, 100, 120].map((w) => `<button class="chip${(this.doorW || 0) === w ? ' on' : ''}" data-dw="${w}">${w}</button>`).join('') + '</div></div>';
      }
      if (t === 'window') {
        h += `<div><h2>Lango dydis</h2><div class="list">` + N.WIN_PRESETS.map((pr, i) => `<button class="${this.winPreset === i ? 'on' : ''}" data-wp="${i}"><b style="font-weight:500">${pr.name}</b><span>${pr.w} × ${pr.h} cm</span></button>`).join('') + '</div><p class="mu">Dydį ir tipą galėsite keisti pažymėję langą. Didžiausias – ' + N.WIN_MAX.w / 100 + ' × ' + N.WIN_MAX.h / 100 + ' m.' + (this.winPicked ? '' : ' Kol dydžio nepasirinkote, langas padidinamas tiek, kad kambariui užtektų šviesos (1:8).') + '</p></div>';
      }
      if (t === 'wall') {
        h += `<div><h2>Storis</h2><div class="chips">` + [10, 12, 20, 25].map((w) => `<button class="chip${this.wallT === w ? ' on' : ''}" data-wt="${w}">${w} cm</button>`).join('') + '</div><p class="mu">Pertvara – laisvai statoma siena kambario viduje, pvz., dalinanti erdvę.</p></div>';
      }
      h += `<div class="row"><button class="btn" data-act="tool-select">Baigti (Esc)</button></div>`;
      return h;
    },

    /* ---------- Aukštai ---------- */
    renderFloors() {
      const p = this.p;
      if (!p) return;
      N.sortLevels(p);
      const lv = p.levels.slice().sort((a, b) => b.idx - a.idx);
      let h = '';
      lv.forEach((l) => {
        if (l.idx === -1 || (l.idx === -2 && !p.levels.some((q) => q.idx === -1))) h += '<div class="gl">Žemės lygis</div>';
        const la = N.Core.areas.levelArea(p, l.idx), area = la.naud || la.all || la.neg || 0; // kritika 31 L8: garažas, sandėlis (nenaudingasis plotas) – ne „tuščia“
        // kritikas 4 (9): pavadinimas ir plotas – vienoje eilutėje; netelpa (platesnis šriftas, siauras stulpelis) – trumpinys „R−2“ / „3 a.“, pilnas – title
        const nm = N.levelName(l.idx), ar = area ? f1(area) + ' m²' : 'tuščia';
        h += `<button class="flr${l.idx === this.level ? ' on' : ''}${l.idx < 0 ? ' bs' : ''}" data-lv="${l.idx}" title="${esc(nm + ' · ' + ar)}"><b class="fn" data-full="${esc(nm)}" data-short="${esc(l.idx < 0 ? 'R−' + -l.idx : l.idx + 1 + ' a.')}">${esc(nm)}</b><span>${ar}</span></button>`;
      });
      if (!p.levels.some((l) => l.idx < 0)) h += '<div class="gl">Žemės lygis</div>';
      const fl = $('#flist');
      fl.innerHTML = h;
      this.fitFloors();
      const on = fl.querySelector('.flr.on'); // aukštų sąrašas fiksuoto aukščio – aktyvus aukštas visada matomas
      const rel = on ? on.offsetTop - fl.offsetTop : 0;
      if (on && (rel < fl.scrollTop || rel + on.offsetHeight > fl.scrollTop + fl.clientHeight)) fl.scrollTop = rel - 4;
      const ids = p.levels.map((l) => l.idx);
      $('#addUp').disabled = Math.max(...ids) >= N.LEVEL_RANGE.max || this.locked;
      $('#addDn').disabled = Math.min(...ids) <= N.LEVEL_RANGE.min || this.locked;
    },
    /** Kritikas 4 (9): aukšto pavadinimas netelpa vienoje eilutėje su plotu – trumpinys (pilnas pavadinimas – title). */
    fitFloors() {
      const fl = $('#flist');
      if (!fl) return;
      fl.querySelectorAll('.flr .fn').forEach((b) => {
        b.textContent = b.dataset.full;
        if (b.scrollWidth > b.clientWidth + 0.5) b.textContent = b.dataset.short;
      });
    },
    setLevel(idx) {
      const prev = this.level;
      this.level = idx;
      if (this.sel) this.select(null); // A14: keičiant aukštą žymėjimas (ir jo mygtukai – sukti, trinti) nuimamas visur
      this.sel = null;
      this.plan.draft = null;
      if (this.v3) this.v3.setFocusLevel(idx);
      if (this.v3 && N.Shell && N.Shell.levelView && prev !== idx) N.Shell.levelView(this, idx, prev); // kritikas 4 (6): rūsys – 3D be žemės ir stogo, kamera į rūsį
      this.renderFloors(); this.renderEmpty(); this.renderPanel();
      this.plan.render();
      if (!this.p.rooms.some((r) => r.level === idx)) this.plan.render(); else this.plan.fit();
    },
    addLevel(up) {
      const p = this.p;
      const ids = p.levels.map((l) => l.idx);
      const idx = up ? Math.max(...ids) + 1 : Math.min(...ids) - 1;
      if (idx > N.LEVEL_RANGE.max || idx < N.LEVEL_RANGE.min) return;
      p.levels.push({ idx, height: idx < 0 ? 250 : 270, slab: 30 });
      N.sortLevels(p);
      const from = up ? idx - 1 : idx + 1;
      const g = N.levelGeom(p, from);
      if (g.loops.length) {
        this.dialog(`<h2>${N.levelName(idx)} pridėtas</h2><p class="mu">Ar nukopijuoti išorės kontūrą iš ${from < idx ? 'apatinio' : 'viršutinio'} aukšto? Tada belieka padalinti jį į kambarius.</p>
          <div class="row"><button class="btn pri" value="copy">Kopijuoti kontūrą</button><button class="btn" value="no">Pradėti tuščią</button></div>`, (v) => {
          if (v === 'copy') return this.busy('Kuriamas ' + N.levelName(idx).toLowerCase() + '…', () => { this.copyOutline(from, idx); this.setLevel(idx); this.commit(); }); // kritikas 3 (3)
          this.setLevel(idx);
          this.commit();
          this.offerStairs(idx);
        });
      } else { this.setLevel(idx); this.commit(); this.offerStairs(idx); }
    },
    /** Kritikas A6: tuščias naujas aukštas / rūsys – iškart pasiūlomi laiptai (viršutiniam – apatiniame aukšte), rūsiui – kaip juos įdėti. */
    offerStairs(idx) {
      const p = this.p, lower = idx > 0 ? idx - 1 : idx;
      if ((p.items || []).some((it) => (N.ITEMS[it.cat] || {}).stairs && (it.level || 0) === lower)) return;
      if (N.Apsaugos && N.Apsaugos.stairIssues(p).length) return; // jau parodyta po commit
      const name = N.levelName(idx);
      if (idx > 0 && N.autoStair && N.autoStair(p, lower)) return this.toast(N.t('{l} nepasiekiamas – nėra laiptų.', { l: name }), N.t('Pridėti laiptus'), () => { const q = N.autoStair(this.p, lower); if (q) { this.p.items.push(q); this.commit(); } });
      this.toast(N.t('{l} nepasiekiamas – nėra laiptų.', { l: name }) + ' ' + N.t('Nubraižykite holą ar koridorių ({l}) ir įdėkite laiptus: „Baldai“ → „Laiptai“.', { l: N.levelName(lower).toLowerCase() }));
    },
    /** Kritikas 3 (3): ilgas veiksmas (aukšto kopijavimas, šablonas) – „Kuriama…“ uždanga, kol perpiešiamas 2D ir 3D (ne pilkas ekranas). */
    busy(label, fn) {
      let ov = document.getElementById('busy');
      if (!ov) { ov = document.createElement('div'); ov.id = 'busy'; ov.className = 'busy-ov'; ov.setAttribute('role', 'status'); ov.setAttribute('aria-live', 'polite'); document.body.appendChild(ov); }
      ov.innerHTML = `<div class="busy-box"><span class="busy-spin" aria-hidden="true"></span>${esc(N.t ? N.t(label || 'Kuriama…') : label || 'Kuriama…')}</div>`;
      ov.hidden = false;
      const done = () => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => { ov.hidden = true; })), 350); // 3D perstatomas po ~120 ms – uždanga nuimama po jo
      return new Promise((res) => requestAnimationFrame(() => setTimeout(() => {
        let r = null;
        try { r = fn(); } catch (e) { console.error(e); this.toast('Nepavyko: ' + e.message); }
        done(); res(r);
      }, 30)));
    },
    copyOutline(from, to) {
      const g = N.levelGeom(this.p, from);
      g.loops.forEach((loop, i) => {
        if (i > 0 && G.area(loop) * G.area(g.loops[0]) < 0) return;
        // aruodas 3–5: kontūras > 150 m² (kambario riba, N.Apsaugos.enforce) – padalinamas į lygias dalis, o ne sumažinamas (kitaip 2 aukštas siauresnis už 1)
        const pts = G.ccw(loop).map((v) => [v[0], v[1]]), A = G.absArea(pts), L = N.Apsaugos && N.Apsaugos.LIM, n = L && N.Apsaugos.splitN ? Math.ceil(A / (L.roomMax * 0.98)) : 1;
        let parts = [pts];
        if (n > 1) { const q = N.Apsaugos.splitN(pts, n).map((x) => G.ccw(x)); if (q.length === n && q.every((x) => G.absArea(x) <= L.roomMax)) parts = q; }
        parts.forEach((q) => this.p.rooms.push({ id: N.uid('r'), level: to, type: to < 0 ? 'storage' : 'room', name: this.uniqueName(to < 0 ? 'Rūsys' : 'Patalpa', to), pts: q }));
      });
    },
    deleteLevel(idx) {
      const p = this.p;
      if (idx === 0) { this.toast('Pirmo aukšto ištrinti negalima.'); return; }
      { const nx = idx > 0 ? idx + 1 : idx - 1; if (p.levels.some((l) => l.idx === nx)) { this.toast(N.t('Pirma ištrinkite aukštą „{l}“ – kitaip jis liktų be atramos.', { l: N.levelName(nx) })); return; } } // kritika 31 L2
      const has = p.rooms.some((r) => r.level === idx);
      const go = () => {
        p.levels = p.levels.filter((l) => l.idx !== idx);
        ['rooms', 'walls', 'openings', 'items'].forEach((k) => (p[k] = p[k].filter((x) => x.level !== idx)));
        this.setLevel(0);
        this.commit();
      };
      if (!has) return go();
      this.dialog(`<h2>Ištrinti aukštą „${N.levelName(idx)}“?</h2><p class="mu">Bus ištrinti visi šio aukšto kambariai, durys, langai ir baldai. Veiksmą galėsite atšaukti.</p><div class="row"><button class="btn danger" value="del">Ištrinti</button><button class="btn" value="no">Atšaukti</button></div>`, (v) => v === 'del' && go());
    },

    /* ---------- Objektų kūrimas ---------- */
    addRoom(pts, outdoor) {
      if (this.locked) return this.lockedToast();
      { const big = N.roomSizeErr && N.roomSizeErr(pts); if (big) return this.toast(big); } // E1: nerealus dydis – pranešimas, ne užstrigimas
      { // kritika 31 L4: per mažas kambarys (0,05 × 0,05 m – „0 m²“ už 32 000 €) nesukuriamas
        // Aruodo testas (4): techninė patalpa, sandėliukas, drabužinė, WC, skalbykla – nuo 1 m²; „Auto“ tipas 1–2 m² plotui tampa sandėliuku
        const A = G.absArea(pts), L = (N.Apsaugos && N.Apsaugos.LIM) || { roomMin: 2e4, outMin: 0.25e4 };
        const tp = this.roomType === 'auto' || !N.ROOM_TYPES[this.roomType] ? 'storage' : this.roomType;
        const min = outdoor ? L.outMin : N.Apsaugos && N.Apsaugos.roomMinOf ? N.Apsaugos.roomMinOf(tp) : L.roomMin;
        if (!(A >= min - 1)) return this.toast(outdoor ? N.t('Lauko zona per maža – {a} m². Mažiausia – {m} m².', { a: N.fmtN(A / 1e4, 2), m: N.fmtN(min / 1e4, 2) }) : N.t('Kambarys per mažas – {a} m², todėl nesukurtas. Mažiausias kambarys – {m} m².', { a: N.fmtN(A / 1e4, 2), m: min / 1e4 }));
      }
      const type = outdoor ? this.zoneType : this.roomType === 'auto' || !N.ROOM_TYPES[this.roomType] ? this.guessRoomType(pts, this.level) : this.roomType;
      const T = N.ROOM_TYPES[type];
      const level = outdoor && !(this.level > 0 && /^(terrace|balcony)$/.test(type)) ? 0 : this.level; // Aruodas (06, 07): terasa ant garažo / 1 a. stogo – viršutiniame aukšte
      const r = { id: N.uid('r'), level, type, name: this.uniqueName(T.name, level), pts: pts.map((v) => [Math.round(v[0]), Math.round(v[1])]) };
      if (T.wet) r.tile = { mat: 'tile-white-big', h: type === 'wc' ? 120 : 'full' };
      if (pts.shape) r.shape = pts.shape; // P: forma (apvalus kambarys, erkeris… – p-architektura-formos.js; stogui – N.Apsaugos enforceRoof)
      this.p.rooms.push(r);
      this.commit();
      this.select({ kind: 'room', id: r.id });
    },
    /** T14: naujos patalpos tipas pagal dydį, formą, kaimynus ir tai, kas aukšte jau yra; neaišku – „Patalpa“. */
    guessRoomType(pts, level) {
      const A = Math.abs(G.area(pts)) / 1e4, bb = G.bbox(pts);
      const mn = Math.min(bb.w, bb.h) / 100, mx = Math.max(bb.w, bb.h) / 100;
      const fill = A / Math.max(0.01, (bb.w * bb.h) / 1e4);
      const has = (...ts) => this.p.rooms.some((r) => r.level === level && ts.includes(r.type));
      if (mn <= 1.6 && mx / Math.max(0.1, mn) >= 2.2 && fill > 0.8) return 'corridor';
      if (A < 2.5) return 'storage';
      if (level < 0) return A >= 6 ? 'tech' : 'storage';
      if (A < 4.5) return has('wc', 'bath') ? 'storage' : 'wc';
      // virtuvė: name jos dar nėra, ~7–13,5 m², ribojasi su svetaine arba turi išorinę sieną (7–8 m² – tik prie svetainės, kitaip tai vonia)
      if (A >= 7 && A <= 13.5 && level >= 0 && !this.p.rooms.some((r) => r.type === 'kitchen')) {
        const others = this.p.rooms.filter((r) => r.level === level && !N.isOutdoor(r) && r.pts && r.pts.length >= 3);
        const nextLiv = others.some((r) => r.type === 'living' && sharedEdge(pts, r.pts) >= 50);
        const P = pts.length, ext = pts.some((a, i) => { const b = pts[(i + 1) % P], L = G.dist(a, b); return L >= 100 && others.reduce((s, r) => s + sharedEdge([a, b], r.pts, true), 0) < L * 0.5; });
        if (nextLiv || (A >= 8 && ext && (level === 0 || has('living')))) return 'kitchen';
      }
      if (A < 8) return has('bath') ? 'room' : 'bath';
      if (A >= 25) return has('living') ? 'room' : 'living';
      if (A >= 9 && (has('living') || level > 0)) return 'bedroom';
      if (A >= 18 && !has('living')) return 'living';
      return 'room';
    },
    /** Aruodas 3–5: naujo kambario pavadinimas – be numerio, jei projekte (visuose aukštuose) tokio dar nėra; numeris (nuo 2) – tik kai
        toks pavadinimas jau yra. self – pervadinamas kambarys (jo paties pavadinimas nesiskaito: ne „Svetainė 2“ be „Svetainės“).
        Kopijuojant „Svetainė 2“ – „Svetainė 3“, ne „Svetainė 2 2“. level – suderinamumui, nebenaudojamas. */
    uniqueName(base, level, self) {
      const names = new Set(this.p.rooms.filter((r) => r && r !== self).map((r) => r.name));
      if (!names.has(base)) return base;
      const b0 = names.has(base.replace(/ \d+$/, '')) ? base.replace(/ \d+$/, '') : base;
      let i = 2;
      while (names.has(b0 + ' ' + i)) i++;
      return b0 + ' ' + i;
    },
    addWall(a, b, kind) {
      if (this.locked) return this.lockedToast();
      // T40: pertvara – tik namo viduje (kieme 2,8 m sienos nestatome)
      const out = N.partitionOutside ? N.partitionOutside(this.p, { level: this.level, a, b, kind }) : 0;
      if (out > 5) { this.toast(this.outsideMsg(out)); return false; }
      this.p.walls.push({ id: N.uid('w'), level: this.level, a, b, t: this.wallT, kind });
      this.commit();
    },
    /** T40: pranešimas, kai pertvara būtų už namo ribų. */
    outsideMsg(out) {
      return N.t('Pertvara už namo ribų nestatoma: {m} m jos būtų už išorinių sienų (kieme). Pertvaras brėžkite namo viduje; lauke – tvora ar terasa (Išorė ir aplinka).', { m: N.fmtN(out / 100, 1) });
    },
    addOpening(kind, c, wall) {
      if (this.locked) return this.lockedToast();
      const L = G.dist(wall.a, wall.b), u = [(wall.b[0] - wall.a[0]) / L, (wall.b[1] - wall.a[1]) / L], n = [-u[1], u[0]];
      const cur = this.plan.cursor;
      const side = (cur[0] - c[0]) * n[0] + (cur[1] - c[1]) * n[1];
      let o;
      if (kind === 'window') {
        const pr = N.WIN_PRESETS[this.winPreset] || N.WIN_PRESETS[1];
        o = { id: N.uid('o'), level: this.level, kind, x: c[0], y: c[1], w: pr.w, h: pr.h, sill: pr.sill, style: pr.style, frame: 'pvc' };
        // SCN-01 (agentas B2): numatytasis langas padidinamas iki kambario šviesos poreikio (1:8), kol naudotojas pats nepasirinko dydžio
        if (!this.winPicked && N.Norms && N.Norms.fitWindow) N.Norms.fitWindow(this.p, o, wall);
        { // Aruodas (veranda): langas neužlipa ant tos pačios sienos angų ir sienos galų – plotis sumažinamas iki laisvos vietos aplink spustelėtą tašką
          const t = (c[0] - wall.a[0]) * u[0] + (c[1] - wall.a[1]) * u[1];
          let lo = 0, hi = L;
          this.p.openings.forEach((q) => {
            if (q.level !== this.level) return;
            const qt = (q.x - wall.a[0]) * u[0] + (q.y - wall.a[1]) * u[1], qd = Math.abs((q.x - wall.a[0]) * n[0] + (q.y - wall.a[1]) * n[1]);
            if (qd > 3 || qt < -1 || qt > L + 1) return;
            const qw = (q.w || 90) / 2 + 5;
            if (qt < t) lo = Math.max(lo, qt + qw); else hi = Math.min(hi, qt - qw);
          });
          const maxW = Math.floor((2 * Math.min(t - lo, hi - t) - 10) / 5) * 5;
          if (maxW >= 30 && o.w > maxW) o.w = Math.max(maxW, Math.min(pr.w, maxW));
        }
        if (!wall.ext) this.toast('Langas įdėtas į vidinę sieną. Paprastai langai būna išorinėse sienose.');
      } else {
        let t = this.doorType;
        const arka = t === 'arka'; // P: arka – anga be durų su lenktu viršumi (o.arch, p-architektura-formos.js)
        if (arka) t = 'opening';
        if (t === 'auto') t = wall.ext ? 'ext-classic' : 'int-flat';
        const dt = N.DOOR_TYPES[t];
        const w = arka ? this.doorW || 100 : this.doorW && !dt.ext ? this.doorW : dt.w;
        o = { id: N.uid('o'), level: this.level, kind: 'door', type: t, x: c[0], y: c[1], w: Math.min(w, L - 10), h: arka ? Math.min(230, (N.getLevel(this.p, this.level) || { height: 280 }).height - 20) : dt.h, sill: 0, hinge: 'l', flip: side < 0, color: dt.ext ? '#2f3338' : '#f5f5f2', handle: 'lever' };
        if (arka) o.arch = true;
      }
      this.p.openings.push(o);
      this.commit();
      if (!this.p.openings.includes(o)) return; // A3: ant kitos angos ir vietos sienoje nėra – nepadėta (pranešimas – N.Apsaugos)
      this.select({ kind: 'opening', id: o.id });
      this.checkWindows();
    },
    checkWindows() {
      const sizes = new Set(this.p.openings.filter((o) => o.kind === 'window').map((o) => o.w + '×' + o.h));
      if (sizes.size > 5 && !this._warned5) {
        this._warned5 = true;
        this.toast(`Name ${sizes.size} skirtingų dydžių langai. Rekomenduojama ne daugiau kaip 5: pigiau ir tvarkingiau atrodo.`);
      }
    },
    addItem(it, single) {
      if (this.locked) return this.lockedToast();
      const c = N.ITEMS[it.cat];
      const o = { id: N.uid('i'), level: this.level, cat: it.cat, x: it.x, y: it.y, rot: it.rot || 0 };
      if (c.outdoor && this.level !== 0) o.level = 0;
      if (c.colors) o.color = c.colors[0][0];
      if (it.size) { o.size = it.size; o.w = it.w; o.d = it.d; if (it.h) o.h = it.h; } // katalogo variantas (dydis, spalva)
      if (it.color) o.color = it.color;
      const upLv = this.stairNewLevel(o); // aruodas 3–5: laiptai vieno aukšto name – aukštas virš jų sukuriamas (kontūras nukopijuojamas), anga atsiranda
      if (upLv != null) { this.p.levels.push({ idx: upLv, height: 270, slab: 30 }); N.sortLevels(this.p); this.copyOutline(o.level, upLv); }
      if (c.stairs && c.stairs !== 'spiral' && N.stairFit) o.d = it.d || N.stairFit(o, this.p).d; // ilgis pagal aukštį (stairs.js, 2h + b)
      if (N.CatUI) N.CatUI.onAdd(o, c);
      this.p.items.push(o);
      this.commit();
      if (single) { this.setTool('select'); this.select({ kind: 'item', id: o.id }); }
      if (upLv != null && this.p.levels.some((l) => l.idx === upLv)) {
        const nm = N.levelName(upLv), acc = nm.replace(/aukštas$/, 'aukštą'), gen = N.levelName(o.level).toLowerCase().replace(/aukštas$/, 'aukšto');
        this.toast(N.t('Laiptai į {l} – aukštas sukurtas: nukopijuotas {f} kontūras, virš laiptų – anga. Padalinkite jį į kambarius.', { l: acc, f: gen }), N.t('Rodyti {l}', { l: acc }), () => this.setLevel(upLv));
      }
    },
    /** Aruodas 3–5: vidaus laiptai dedami aukšte, virš kurio aukšto dar nėra (ir stogas ne terasa) – grąžina kuriamo aukšto indeksą, kitaip null.
        Tik kai laiptai name (kambaryje) – pievoje jie vis tiek nepadedami (N.Apsaugos). */
    stairNewLevel(o) {
      const c = N.ITEMS[o.cat] || {}, p = this.p, li = o.level || 0;
      if (!c.stairs || c.toRoof || c.outdoor || li < 0 || li + 1 > N.LEVEL_RANGE.max) return null;
      if (p.levels.some((l) => l.idx === li + 1) || (N.hasRoofTerrace && N.hasRoofTerrace(p))) return null;
      if (!p.rooms.some((r) => r.level === li && !N.isOutdoor(r) && Array.isArray(r.pts) && r.pts.length >= 3 && G.inPoly([o.x, o.y], r.pts))) return null;
      if (N.Arch && N.Arch.halfLevelStair && N.Arch.halfLevelStair(p, o)) return null; // FABLE-B (K20): pusaukščio laiptai (split-level) jungia to paties aukšto lygius – naujas aukštas nekuriamas
      return li + 1;
    },
    /** Aruodas 3–5: užuomina dedant laiptus aukšte, virš kurio aukšto nėra. */
    stairUpHint() {
      const li = this.level;
      if (li < 0 || li + 1 > N.LEVEL_RANGE.max || this.p.levels.some((l) => l.idx === li + 1) || (N.hasRoofTerrace && N.hasRoofTerrace(this.p))) return '';
      return ' ' + N.t('Laiptai į {l} – aukštas bus sukurtas.', { l: N.levelName(li + 1).replace(/aukštas$/, 'aukštą') });
    },
    startPlace(cat) {
      this.setTool('place', { cat, rot: 0 });
      const c = N.ITEMS[cat] || {};
      this.setHint(HINTS.place + (c.stairs && !c.toRoof && !c.outdoor ? this.stairUpHint() : ''), false);
    },

    /* ---------- Žymėjimas ---------- */
    select(sel) {
      if (this.fieldNote && !(sel && sel.id === this.fieldNote.room)) this.fieldNote = null;
      this.sel = sel;
      if (this.v3) this.v3.select(sel && sel.id ? sel : null);
      this.plan.render();
      this.renderPanel();
      this.renderMini();
    },
    pick3d(sel) {
      if (!sel) { this.select(null); return; }
      const lvOf = (arr) => { const o = this.p[arr].find((x) => x.id === sel.id); return o ? o.level : null; };
      const lv = sel.kind === 'room' ? lvOf('rooms') : sel.kind === 'item' ? lvOf('items') : sel.kind === 'opening' ? lvOf('openings') : sel.kind === 'support' ? ((this.p.supports || []).find((x) => x.id === sel.id) || {}).level : sel.level != null ? sel.level : null; // V2-E5: sija / kolona; E1: siena – savo aukšte
      if (lv != null && lv !== this.level) this.setLevel(lv);
      this.select(sel);
    },
    selObj() {
      const s = this.sel;
      if (!s) return null;
      if (s.kind === 'room') return this.p.rooms.find((r) => r.id === s.id);
      if (s.kind === 'item') return this.p.items.find((r) => r.id === s.id);
      if (s.kind === 'opening') return this.p.openings.find((r) => r.id === s.id);
      if (s.kind === 'fwall') return this.p.walls.find((r) => r.id === s.id);
      return null;
    },
    deleteSel() {
      if (this.locked) return this.lockedToast();
      const s = this.sel;
      if (!s) return;
      const map = { room: 'rooms', item: 'items', opening: 'openings', fwall: 'walls' };
      if (s.kind === 'eng' && N.Eng) { N.Eng.remove(this.p, s.id); this.sel = null; this.commit(); return; }
      if (s.kind === 'wall') { this.toast('Ši siena susidaro iš kambarių kraštų. Ištrinkite arba pakeiskite kambarį.'); return; }
      if (s.kind === 'support' && N.Span) { N.Span.removeSupport(this, s.id); return; } // V2-E5
      const k = map[s.kind];
      if (!k) return;
      // kritika 31 L2: ant ištrinamo kambario stovi viršutinio aukšto kambarys – klausiama, ar trinti abu (kitaip jis kabotų ore)
      if (s.kind === 'room' && N.Apsaugos && N.Apsaugos.dependents) {
        const r = this.p.rooms.find((x) => x.id === s.id), up = r ? N.Apsaugos.dependents(this.p, [r]) : [];
        if (up.length) {
          const nm = (q) => esc(q.name || (N.ROOM_TYPES[q.type] || {}).name || ''), names = up.slice(0, 4).map(nm).join('“, „');
          return this.dialog(`<h2>${esc(N.t('Ištrinti ir viršutinį?'))}</h2><p class="mu">${esc(N.t('Ant „{n}“ stovi {l} „{m}“. Be atramos jis kabotų ore.', { n: r.name || '', l: N.levelName(up[0].level).toLowerCase(), m: '\u0001' })).replace('\u0001', names)}</p><div class="row"><button class="btn danger" value="both">${esc(N.t('Ištrinti abu'))}</button><button class="btn" value="no">${esc(N.t('Atšaukti'))}</button></div>`, (v) => {
            if (v !== 'both') return;
            const kill = new Set([r.id].concat(up.map((q) => q.id)));
            this.p.rooms = this.p.rooms.filter((x) => !kill.has(x.id));
            this.sel = null; this.commit(); this.renderMini();
          });
        }
      }
      this.p[k] = this.p[k].filter((x) => x.id !== s.id);
      this.sel = null;
      this.commit();
      this.renderMini();
    },
    duplicateSel() {
      if (this.locked) return this.lockedToast();
      const o = this.selObj();
      if (!o) return;
      const c = N.clone(o);
      c.id = N.uid(this.sel.kind[0]);
      if (this.sel.kind === 'room') { c.pts = c.pts.map((v) => [v[0] + 50, v[1] + 50]); c.name = this.uniqueName(c.name, c.level); this.p.rooms.push(c); }
      else if (this.sel.kind === 'item') { c.x += 30; c.y += 30; this.p.items.push(c); }
      else if (this.sel.kind === 'opening') {
        const x = N.levelGeom(this.p, o.level).openings.find((q) => q.o.id === o.id);
        if (x && x.wall) { const fr = N.openingFrame(x); c.x += fr.u[0] * (o.w + 40); c.y += fr.u[1] * (o.w + 40); }
        this.p.openings.push(c);
      } else return;
      this.commit();
      this.select({ kind: this.sel.kind, id: c.id });
    },
    // Padalina kambarį į du tiesia siena (ax 'x' – vertikali linija x = c, 'y' – horizontali), pagal nutylėjimą per vidurį.
    splitRoom(r, ax, c) {
      if (!r || this.locked) return this.locked && this.lockedToast();
      const bb = G.bbox(r.pts);
      const i = ax === 'x' ? 0 : 1;
      if (c == null) c = N.round(ax === 'x' ? (bb.x0 + bb.x1) / 2 : (bb.y0 + bb.y1) / 2, 5);
      const pts = r.pts;
      let cross = 0;
      pts.forEach((a, k) => { const b = pts[(k + 1) % pts.length]; if ((a[i] - c) * (b[i] - c) < 0) cross++; });
      if (cross !== 2) { this.toast('Šio kambario per vidurį padalinti negalima – nupieškite pertvarą arba naują kambarį.'); return; }
      const clip = (keep) => {
        const out = [];
        pts.forEach((a, k) => {
          const b = pts[(k + 1) % pts.length];
          const ia = keep(a[i] - c), ib = keep(b[i] - c);
          if (ia) out.push(a.slice());
          if (ia !== ib && (a[i] - c) * (b[i] - c) < 0) { const t = (c - a[i]) / (b[i] - a[i]); out.push([Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t)]); }
        });
        return out.filter((v, k) => { const w = out[(k + 1) % out.length]; return v[0] !== w[0] || v[1] !== w[1]; });
      };
      const A = clip((d) => d <= 0), B = clip((d) => d >= 0);
      if (A.length < 3 || B.length < 3 || G.absArea(A) < 1e4 || G.absArea(B) < 1e4) { this.toast('Per mažas kambarys dalinti.'); return; }
      r.pts = G.ccw(A);
      const nr = { id: N.uid('r'), level: r.level, type: 'room', name: this.uniqueName('Patalpa', r.level), pts: G.ccw(B) };
      ['floor', 'wall', 'ceil'].forEach((k) => { if (r[k] != null) nr[k] = N.clone(r[k]); });
      this.p.rooms.push(nr);
      this.commit();
      this.select({ kind: 'room', id: nr.id });
      this.toast('Kambarys padalintas. Pasirinkite naujo kambario paskirtį ir pridėkite duris.');
    },
    // Ctrl+C / Ctrl+V: kopijuoja kambarį (su baldais), baldą ar pertvarą; galima įklijuoti kitame aukšte.
    copySel() {
      const o = this.selObj();
      if (!o || !['room', 'item', 'fwall'].includes(this.sel.kind)) return;
      const items = this.sel.kind === 'room' ? this.p.items.filter((it) => it.level === o.level && G.inPoly([it.x, it.y], o.pts)).map(N.clone) : [];
      this.clip = { kind: this.sel.kind, o: N.clone(o), items, level: o.level, n: 0 };
      this.toast(this.sel.kind === 'room' ? 'Nukopijuota: ' + (o.name || 'kambarys') + (items.length ? ' su baldais (' + items.length + ')' : '') + '. Ctrl+V – įklijuoti (galima kitame aukšte).' : 'Nukopijuota. Ctrl+V – įklijuoti.');
    },
    pasteClip() {
      if (this.locked) return this.lockedToast();
      const c = this.clip;
      if (!c) return;
      const same = c.level === this.level;
      c.n = same ? c.n + 1 : 0;
      const off = same ? 50 * c.n : 0;
      const o = N.clone(c.o);
      o.id = N.uid(c.kind[0]);
      o.level = this.level;
      if (c.kind === 'room') {
        o.pts = o.pts.map((v) => [v[0] + off, v[1] + off]);
        o.name = this.uniqueName(o.name, this.level);
        this.p.rooms.push(o);
        c.items.forEach((it) => { const q = N.clone(it); q.id = N.uid('i'); q.level = this.level; q.x += off; q.y += off; this.p.items.push(q); });
      } else if (c.kind === 'item') { o.x += off || 0; o.y += off || 0; this.p.items.push(o); }
      else if (c.kind === 'fwall') {
        o.a = [o.a[0] + off, o.a[1] + off]; o.b = [o.b[0] + off, o.b[1] + off];
        const out = N.partitionOutside ? N.partitionOutside(this.p, o) : 0; // T40
        if (out > 5) { this.toast(this.outsideMsg(out)); return; }
        this.p.walls.push(o);
      }
      this.commit();
      this.select({ kind: c.kind, id: o.id });
    },
    rotateSel(deg = 90) {
      const s = this.sel;
      if (!s) return;
      if (s.kind === 'item') { const o = this.selObj(); o.rot = (((o.rot || 0) + deg) % 360 + 360) % 360; this.commit(); }
      else if (s.kind === 'opening') { const o = this.selObj(); if (o.kind === 'door') { if (o.hinge === 'l' && !o.flip) o.hinge = 'r'; else if (o.hinge === 'r' && !o.flip) { o.flip = true; } else if (o.flip && o.hinge === 'r') o.hinge = 'l'; else { o.flip = false; } this.commit(); } }
      this.renderMini();
    },
    renderMini() {
      const m = $('#mini');
      const s = this.sel;
      // dedant duris, langus ar braižant – juosta neuždengia sienos, kurioje dedama kita anga (scenarijai SCN-01)
      if (!s || !['item', 'opening', 'room'].includes(s.kind) || this.step === 'cost' || this.step === 'build' || $('#main').classList.contains('big') || (this.plan && !['select', 'measure'].includes(this.plan.tool))) { m.hidden = true; return; }
      const o = this.selObj();
      if (!o) { m.hidden = true; return; }
      let pts;
      if (s.kind === 'room') pts = o.pts;
      else if (s.kind === 'item') { const d = N.itemDims(o); pts = G.itemPts(o, d.w, d.d); }
      else pts = [[o.x, o.y]];
      const bb = G.bbox(pts);
      const v = this.plan.view;
      const x = v.x + ((bb.x0 + bb.x1) / 2) * v.s, y = v.y + bb.y0 * v.s - 56;
      m.style.left = x + 'px';
      m.style.top = Math.max(8, y) + 'px';
      const rot = s.kind === 'room' ? '' : `<button data-mini="rot" title="${s.kind === 'opening' ? 'Keisti atsidarymo pusę' : 'Pasukti 90° (R)'}"><svg class="ic" viewBox="0 0 24 24"><path d="M20 12a8 8 0 11-3-6.2"/><path d="M20 4v5h-5"/></svg></button>`;
      m.innerHTML = rot + `<button data-mini="dup" title="Kopijuoti (Ctrl+D)"><svg class="ic" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/></svg></button><button data-mini="del" class="del" title="Ištrinti (Delete)"><svg class="ic" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button>`;
      m.hidden = false;
    },
    onRender(step) {
      const sc = $('#scale');
      const px = step * this.plan.view.s;
      sc.style.width = px + 'px';
      sc.firstElementChild.textContent = step >= 100 ? step / 100 + ' m' : step + ' cm';
      if (this.sel) this.renderMini();
    },
    onCursor() {},
    focusName() { const i = $('#f-name'); if (i) { i.focus(); i.select(); } },

    /* ---------- Tuščia būsena ---------- */
    renderEmpty() {
      const e = $('#empty');
      const p = this.p;
      // Kritikas 2 (9): kol nėra nė vieno kambario – 3D įrankiai (kameros tipai, Be stogo, Dažyti, Inžinerija, saulė, foto, video) paslėpti (app.css body.p-norooms)
      { const none = !!p && !p.rooms.some((r) => !N.isOutdoor(r) && r.pts && r.pts.length >= 3); if (document.body.classList.contains('p-norooms') !== none) { document.body.classList.toggle('p-norooms', none); if (none && N.Shell && N.Shell.setPop3) N.Shell.setPop3(false); } }
      if (!p || this.step === 'cost' || this.step === 'build' || $('#main').classList.contains('big')) { e.hidden = true; return; }
      const has = p.rooms.some((r) => r.level === this.level && !N.isOutdoor(r));
      if (has || this.plan.bg || this.plan.tool !== 'select' || this.catMode) { e.hidden = true; return; }
      // Aplinka (sklypas / reljefas) formuojama ir prieš namą – užrašas nedengia sklypo plano (aplinka.md, Kritikas 1)
      if (this.step === 'ext' && this.zone() === 'site') { e.hidden = true; return; }
      if (this.level === 0 && !p.rooms.length) {
        e.innerHTML = `<h2>Nubraižykite pirmą kambarį</h2><p>Pasirinkite „Kambarys“ ir vilkite pele. Arba pradėkite nuo paruošto šablono.</p>
          <div class="row"><button class="btn pri" data-act="tool-room">Piešti kambarį</button><button class="btn" data-act="templates">Šablonai</button><button class="btn" data-act="trace">Įkelti plano nuotrauką</button></div>`;
      } else {
        const from = this.level > 0 ? this.level - 1 : this.level + 1;
        e.innerHTML = `<h2>${N.levelName(this.level)} tuščias</h2><p>Nukopijuokite ${from < this.level ? 'apatinio' : 'viršutinio'} aukšto kontūrą ir padalinkite jį į kambarius arba nupieškite iš naujo.</p>
          <div class="row"><button class="btn pri" data-act="copyoutline">Kopijuoti kontūrą</button><button class="btn" data-act="tool-room">Piešti kambarį</button><button class="btn danger" data-act="dellevel">Ištrinti aukštą</button></div>`;
      }
      e.hidden = false;
    },

    /* ---------- Skydelis ---------- */
    renderPanel() {
      const pb = $('#pb');
      if (!this.p) return;
      // Tab / Shift+Tab: „change“ perpiešia skydelį anksčiau, nei naršyklė perkelia fokusą – kitas laukas būtų jau ištrintas.
      // Tikrinama prieš kuriant skydelio HTML (jo kūrimas gali užtrukti), laikas – nuo „change“ įvykio (žr. pb 'change').
      const tab = this._tabTo && performance.now() - this._tabTo.t < 800 ? this._tabTo : null;
      this._tabTo = null;
      let h = '';
      if (this.zoneFilter && !this.catMode) h = this.panelZoneIssues();
      else if (this.catMode) h = this.panelCatalog();
      else if (this.step === 'cost') h = this.normsOpen && N.Norms ? N.Norms.ui.panel(this) : this.panelCost();
      else if (this.step === 'build') h = this.panelBuild();
      else if (this.step === 'docs') h = this.panelDocs();
      else if (this.sel) h = this.panelSel();
      else if (this.engOn && N.Eng) h = N.Eng.panelHTML(this);
      else if (N.PlanExt && N.PlanExt.has && N.PlanExt.has(this.plan.tool)) h = N.PlanExt.panel(this); // E3.3 / E3.4 (plan-ext.js)
      else if (['room', 'poly', 'zone', 'zonepoly', 'door', 'window', 'wall', 'measure', 'calib'].includes(this.plan.tool)) h = this.panelTool();
      else if (this.step === 'finish') h = this.panelFinishOverview();
      else if (this.step === 'ext') h = this.panelExt();
      else h = this.panelLevel();
      if (!this.zoneFilter && !this.catMode && !this.sel && (this.step !== 'cost' || !this.normsOpen) && ['finish', 'ext', 'cost', 'docs'].includes(this.step)) h = this.zoneEmpty() + h; // N1 tuščios zonos
      const st = pb.scrollTop;
      let foc = document.activeElement && pb.contains(document.activeElement) ? document.activeElement.id : null;
      pb.innerHTML = h;
      pb.scrollTop = st;
      if (tab) {
        const all = [...pb.querySelectorAll(FOCUSABLE)].filter((x) => x.offsetParent);
        const el = (tab.id && document.getElementById(tab.id)) || all[tab.i];
        if (el && pb.contains(el)) { el.focus(); if (el.select && (el.type === 'number' || el.type === 'text')) { el.select(); this._selAll = el.id || null; } foc = null; }
      }
      if (foc) {
        const el = document.getElementById(foc);
        if (el) {
          el.focus();
          if (foc === this._selAll && el.select) el.select(); // po Tab – visas tekstas pažymėtas, kol naudotojas nepradėjo rašyti (kitaip vėlesnis perpiešimas pažymėjimą nuima)
          else if (el.setSelectionRange && el.type === 'text') { const L = el.value.length; el.setSelectionRange(L, L); }
        }
      }
      pb.querySelectorAll('canvas[data-sw]').forEach((c) => swatch(c, N.MAT[c.dataset.sw]));
      if (N.CatUI) N.CatUI.after(pb);
      if (N.Norms) N.Norms.ui.badge(this);
      this.zoneNav(pb);
    },
    /** N1 zonos: „Išorė ir aplinka“ skirtukai sugrupuojami į Aplinka / Išorė, aktyvi zona – juostoje ir įrankiuose. */
    zoneNav(pb) {
      if (this.step === 'ext') {
        const nav = pb.querySelector('.extnav');
        if (nav && !nav.dataset.zones) {
          nav.dataset.zones = '1';
          // grupė = zonos pavadinimas (viršuje) + jos skirtukai; mygtukai lieka .extnav viduje (extnav.js, testų selektoriai)
          const grp = (txt, z, tabs) => {
            const bs = [...nav.querySelectorAll('button[data-extab]')].filter((x) => tabs.includes(x.dataset.extab));
            if (!bs.length) return;
            const g = document.createElement('div'); g.className = 'zgrp'; g.dataset.zone = z; g.style.flexGrow = bs.length;
            const l = document.createElement('span'); l.className = 'zlab'; l.dataset.zlab = z; l.textContent = N.t ? N.t(txt) : txt;
            const row = document.createElement('div'); row.className = 'zrow';
            nav.insertBefore(g, bs[0]); bs.forEach((x) => { x.dataset.zone = z; row.appendChild(x); });
            g.append(l, row);
          };
          grp('Aplinka', 'site', SITE_TABS); grp('Išorė', 'out', OUT_TABS);
        }
        const cur = nav && nav.querySelector('button.on');
        if (cur) { if (OUT_TABS.includes(cur.dataset.extab)) this._outTab = cur.dataset.extab; else this._siteTab = cur.dataset.extab; this.extTab = cur.dataset.extab; }
      }
      const z = this.renderSteps(), nav = pb.querySelector('.extnav');
      if (nav) nav.dataset.zone = z;
      if (this.step === 'ext' && this._dockZone !== z && !this.catMode && !this.engOn) this.renderDock();
      if (this.step === 'ext' && this.plan) this.renderEmpty(); // skirtuko keitimas Aplinka ↔ Išorė
    },
    /** N1 „Dokumentai“: visi dokumentai vienoje vietoje (tie patys veiksmai kaip meniu „Projektas“). */
    panelDocs() {
      const M = (k) => { const b = document.querySelector(`#menu [data-m="${k}"]`); return b ? b.textContent.trim() : k; };
      const BO = ['pp', 'ppzip', 'ifc', 'trades', 'changes', 'drawings']; // E1.3: paprastoje versijoje paslėpta (STR, IFC/BIM, rangovų paketai, revizijos)
      const btn = (k, sub) => `<button class="btn w doc-b${BO.includes(k) ? ' builder-only' : ''}" data-docm="${k}"><b>${esc(M(k))}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
      let nu = 0, nk = 0;
      try { const cl = N.Norms ? N.Norms.checklist(this.p) : []; nu = cl.filter((c) => c.state === 'nepatikrinta').length; nk = cl.filter((c) => c.state === 'neatitinka').length; } catch (e) { nu = 0; }
      const B = (k, tx) => (N.UI ? N.UI.badge(k, tx) : '');
      let h = `<div><h2>Dokumentai</h2><p class="mu">Visi projekto dokumentai vienoje vietoje. Brėžiniai, sąmata ir normų ataskaita sudaromi iš to paties modelio.</p>`;
      if (nu || nk) h += `<p class="doc-st">${nk ? B('noprice', nk + ' ' + N.plural(nk, 'normos neatitiktis', 'normų neatitiktys', 'normų neatitikčių')) + ' ' : ''}${nu ? B('unchecked', nu + ' ' + N.plural(nu, 'taisyklė nepatikrinta', 'taisyklės nepatikrintos', 'taisyklių nepatikrinta')) : ''}</p>`;
      h += '</div>';
      h += `<div class="doc-top" data-doctop="1"><button class="btn pri" data-act="docsave">Išsaugoti</button><button class="btn" data-act="docvers">Palyginti variantus</button><button class="btn" data-act="xlsx" title="Excel: sąmata, kiekiai (pirkinių sąrašas), etapai">Sąmata ir pirkinių sąrašas</button></div>`; // E1 (kritikas 1, 20); D11: vienas pirkinių sąrašo mygtukas – parduotuvių nuorodos žemiau
      h += `<div><h2>Brėžiniai ir PDF</h2><div class="docs">${btn('pdf', 'Planai, fasadai, pjūviai, sąmata, normos')}${btn('drawings', 'Fasadai, pjūviai, DXF')}${btn('pp', 'STR 1.04.04 8 priedas – juodraštis architektui')}${btn('ppzip', 'PDF, DXF, IFC, Excel ir README')}${btn('trades')}${btn('changes')}</div></div>`;
      h += `<div><h2>Sąmata ir kiekiai</h2><div class="docs"><button class="btn w doc-b" data-act="xlsx"><b>Sąmata Excel</b></button><button class="btn w doc-b" data-act="bom"><b>Medžiagų kiekiai</b></button><button class="btn w doc-b" data-act="shopping" title="Pirkinių sąrašas su nuorodomis į parduotuves"><b>Parduotuvių nuorodos</b><small>Kur pirkti: prekė, kiekis, kaina, nuoroda (CSV, XLSX, PDF)</small></button><button class="btn w doc-b" data-act="nrep-print"><b>Normų ataskaita</b><small>Visų taisyklių būsena: atitinka, neatitinka, nepatikrinta</small></button></div></div>`;
      h += `<div><h2>3D<span class="builder-only"> ir BIM</span></h2><div class="docs">${btn('viewer3d')}${btn('glb')}${btn('obj')}${btn('ifc')}${btn('json')}</div></div>`;
      return h;
    },
    panelLevel() {
      const p = this.p;
      const L = N.getLevel(p, this.level);
      const rooms = p.rooms.filter((r) => r.level === this.level && !N.isOutdoor(r));
      const isGar = (r) => !!(N.ROOM_TYPES[r.type] || {}).garage;
      // V2 (S3): aukšto rodikliai – iš išvesties objekto D (N.Core.derive): D.areas (core/areas.js), D.rooms
      const D = N.Core.derive(p), LA = D.areas.levels.find((l) => l.li === this.level) || { naud: 0, gross: 0, axis: 0 };
      const rArea = (r) => (D.rooms[r.id] ? D.rooms[r.id].area : N.Core.areas.roomArea(p, r));
      const net = LA.naud;
      const gar = rooms.filter(isGar).reduce((s, r) => s + rArea(r), 0);
      const gross = LA.gross; // T32: statybinis plotas
      const est = this.est();
      let h = `<div><h2>${esc(N.levelName(this.level))}</h2><div class="kpi">${net < 0.05 && gar > 0.05 ? '' : `<div class="hi"><b>${f1(net)} m²</b><span>naudingasis plotas</span></div>`}${gar > 0.05 ? `<div${net < 0.05 ? ' class="hi"' : ''} title="Garažas įskaičiuotas į namo kainą ir sąmatą, bet ne į naudingąjį plotą"><b>${f1(gar)} m²</b><span>garažas (negyvenamoji) – kaina sąmatoje</span></div>` : ''}<div><b>${rooms.length}</b><span>patalpos</span></div></div>`;
      if (L.idx !== 0) h += `<label class="f" title="Pusaukščiai (split-level), cokolinis aukštas: šio aukšto (ir aukštesnių) grindys pakeliamos (+) ar nuleidžiamos (−) tiek cm. Laiptai į šį aukštą tampa atitinkamai trumpesni.">Aukšto grindų poslinkis, cm (pusaukščiai)<input id="f-ldz" type="number" min="-300" max="300" step="5" value="${+L.dz || 0}"></label>`;
      h += `<div class="g2"><label class="f">Lubų aukštis, cm<input id="f-lh" type="number" min="180" max="700" step="5" value="${L.height}"></label><label class="f">Perdangos storis, cm<input id="f-ls" type="number" min="15" max="60" step="5" value="${L.slab}"></label></div>`;
      if (N.Attic) h += N.Attic.ui.levelBlock(this, L); // pastogė: pusaukštė sienelė, nuožulnios lubos
      if (N.Span && N.Span.ceilPanelHTML) h += N.Span.ceilPanelHTML(this, this.level); // T77: lubų tipas (g/b plokštė | medinės sijos)
      h += `<p class="mu">Aukšto statybinis plotas (pagal išorinį sienų kontūrą) ${f1(gross)} m², plotas pagal sienų ašis ${f1(LA.axis)} m². Viso namo naudingasis plotas ${f1(est.net)} m²${est.garage > 0.05 ? ` (be garažo ${f1(est.garage)} m²)` : ''}.</p></div>`;
      if (rooms.length) {
        h += `<div><h2>Patalpos</h2><div class="list">` + rooms.map((r) => `<button data-selroom="${r.id}"><b style="font-weight:500">${esc(N.roomLabel ? N.roomLabel(r, this.p) : r.name)}</b><span>${f1(rArea(r))} m²</span></button>`).join('') + '</div></div>';
      }
      // T33 / V2-E1: sąmatos suma (su priedais pagal statybų grafiką) – tas pats skaičius kaip sąmatos skydelyje
      h += `<div><h2>Kaina dabar</h2><div class="big"><b data-estlive="total">${N.fmtMoney(est.total)}</b></div><p class="mu">~<span data-estlive="m2">${N.fmtMoney(est.total / Math.max(1, est.net))}</span> už m². Išsamiai – skirtuke „Sąmata“.</p></div>`; // data-estlive – N.Shell.computePrice įrašo tą patį skaičių kaip viršuje
      h += `<div class="note"><b>Patarimai.</b> Kambariai, nupiešti vienas prie kito, automatiškai gauna bendrą sieną. Sieną galima tempti – kambariai keičiasi kartu. Alt – be prisitraukimo, tarpas + vilkti – stumdyti planą.</div>`;
      h += `<label class="f"><span><input type="checkbox" id="f-dims" ${this.showDims ? 'checked' : ''}> Rodyti bendrus matmenis</span></label>`;
      if (this.showDims) h += `<label class="f"><span><input type="checkbox" id="f-dimd" ${this.dimDetail ? 'checked' : ''}> Išsamios matmenų grandinės (angos, sienos)</span></label>`;
      const bg = this.plan.bg;
      if (bg) {
        h += `<div><h2>Fono brėžinys</h2><p class="mu">${bg.level === this.level ? 'Rodomas po šiuo aukštu.' : 'Įkeltas kitam aukštui (' + esc(N.levelName(bg.level)) + ').'} Jis matomas tik jums ir neįeina į sąmatą.</p>
          <label class="f">Ryškumas<input id="f-bgop" type="range" min="10" max="100" step="5" value="${Math.round(bg.opacity * 100)}"></label>
          <div class="row"><button class="btn sm" data-act="bgcalib">Nustatyti mastelį</button>${bg.level !== this.level ? '<button class="btn sm" data-act="bghere">Perkelti į šį aukštą</button>' : ''}<button class="btn sm danger" data-act="bgdel">Pašalinti</button></div></div>`;
      } else {
        h += `<div class="row"><button class="btn sm ghost" data-act="trace">Įkelti plano brėžinį (JPG, PNG, PDF, DXF)</button></div>`;
      }
      if (N.FurnCheck && this.p.items.some((it) => it.level === this.level)) h += N.FurnCheck.levelBlock(this);
      return h;
    },
    /** Kritikas 4 (5): sienos antraštė – „Vidinė siena (tarp „X“ ir „Y“)“ arba „Išorinė siena (kambarys „X“)“. Jei išorinė siena beveik
        liečiasi su kito kambario išorine siena (tarpas mažesnis už sienos storį) – paaiškinimas, kodėl tai ne bendra siena. */
    wallTitle(w) {
      const p = this.p, L = N.roomLabel || ((r) => r.name || 'kambarys');
      const rooms = (w.rooms || []).map((id) => p.rooms.find((r) => r.id === id)).filter((r) => r && !N.isOutdoor(r));
      const q = (r) => '„' + L(r) + '“';
      const list = (rs) => rs.length <= 3 ? rs.slice(0, -1).map(q).join(', ') + (rs.length > 1 ? ' ir ' : '') + q(rs[rs.length - 1]) : rs.slice(0, 2).map(q).join(', ') + ' ir dar ' + (rs.length - 2);
      if (!w.ext) return { title: rooms.length >= 2 ? `Vidinė siena (tarp ${list(rooms)})` : 'Vidinė siena' };
      let title = 'Išorinė siena';
      if (rooms.length === 1) title += ` (kambarys ${q(rooms[0])})`;
      else if (rooms.length > 1) title += ` (kambariai ${list(rooms)})`;
      // tarpas tarp dviejų kambarių: lygiagreti kito kambario išorinė siena arčiau nei 2 sienų storiai – atrodo kaip bendra, bet tai dvi išorinės
      let note = '', gap = null;
      try {
        const g = N.levelGeom(p, w.level != null ? w.level : this.level), Lw = G.dist(w.a, w.b) || 1, u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw];
        for (const o of g.walls) {
          if (o === w || !o.ext || !o.derived || (o.rooms || []).some((id) => (w.rooms || []).includes(id))) continue;
          const Lo = G.dist(o.a, o.b) || 1, uo = [(o.b[0] - o.a[0]) / Lo, (o.b[1] - o.a[1]) / Lo];
          if (Math.abs(u[0] * uo[1] - u[1] * uo[0]) > 0.02) continue;
          const d = Math.abs((o.a[0] - w.a[0]) * -u[1] + (o.a[1] - w.a[1]) * u[0]);
          const t0 = (o.a[0] - w.a[0]) * u[0] + (o.a[1] - w.a[1]) * u[1], t1 = (o.b[0] - w.a[0]) * u[0] + (o.b[1] - w.a[1]) * u[1];
          const ov = Math.min(Lw, Math.max(t0, t1)) - Math.max(0, Math.min(t0, t1));
          if (d > 0.5 && d < (w.t + o.t) && ov > 30) {
            const other = (o.rooms || []).map((id) => p.rooms.find((r) => r.id === id)).find((r) => r && !N.isOutdoor(r));
            note = `Šalia – ${other ? 'kambario ' + q(other) : 'kito kambario'} siena, tarpas ~${Math.round(d)} cm: kambariai nesusiliečia, todėl tai dvi išorinės sienos. Patraukite kambario kraštą iki kaimyno – siena taps bendra (vidine).`;
            gap = { a: (w.rooms || []).find((id) => { const r = p.rooms.find((x) => x.id === id); return r && !N.isOutdoor(r); }), b: other && other.id, dx: Math.round(-u[1] * Math.sign((o.a[0] - w.a[0]) * -u[1] + (o.a[1] - w.a[1]) * u[0]) * d), dy: Math.round(u[0] * Math.sign((o.a[0] - w.a[0]) * -u[1] + (o.a[1] - w.a[1]) * u[0]) * d) };
            break;
          }
        }
      } catch (e) { /* paaiškinimas neprivalomas */ }
      return { title, note, gap };
    },
    panelSel() {
      const s = this.sel, p = this.p, o = this.selObj();
      if (s.kind === 'eng' && N.Eng) return N.Eng.pointPanelHTML(this, s.id);
      if (s.kind === 'wall') {
        const w = s.wall;
        const L = G.dist(w.a, w.b);
        const WT = this.wallTitle(w);
        return `<div><h2 data-wtitle="${w.ext ? 'ext' : 'int'}">${esc(WT.title)}</h2><h3>${f1(L / 100)} m</h3><p class="mu">Storis ${w.t} cm. Siena susidaro iš kambarių kraštų: tempkite ją pele, kad pakeistumėte kambarių dydį.</p>${WT.note ? `<p class="note wgap">${esc(WT.note)}</p>${WT.gap && WT.gap.a && WT.gap.b ? `<div class="row"><button class="btn sm pri" data-act="wallglue" data-ga="${esc(WT.gap.a)}" data-gb="${esc(WT.gap.b)}" data-gx="${WT.gap.dx}" data-gy="${WT.gap.dy}">Suglausti kambarius</button></div>` : ''}` : ''}
          <div class="row"><button class="btn" data-act="tool-door">Pridėti duris</button><button class="btn" data-act="tool-window">Pridėti langą</button></div>${N.Span && N.Span.wallPanelHTML ? N.Span.wallPanelHTML(this, w) : ''}${N.Party && N.Party.wallPanelHTML ? N.Party.wallPanelHTML(this, w) : ''}${N.UIItem && N.UIItem.wallSides ? '' : N.MatPicker && N.MatPicker.sideBlock ? N.MatPicker.sideBlock(this, w) : ''}</div>
          ${w.ext ? `<label class="f" title="Visų išorinių sienų storis: kambariai lieka pagal sienų ašis, todėl storesnė siena sumažina vidaus plotą ir padidina statybinį plotą. Senam mūriniam namui – 50–60 cm.">Išorinių sienų storis, cm<input id="f-extw" type="number" min="15" max="80" step="1" value="${p.settings.extWall}"></label>` : ''}
          <div class="note">Išorinių sienų storis ${p.settings.extWall} cm, vidinių ${p.settings.intWall} cm. Konstrukciją galima pasirinkti 3 žingsnyje.</div>`;
      }
      if (s.kind === 'support' && N.Span) { const h = N.Span.supportPanelHTML(this, s.id); if (h) return h; } // V2-E5: sijos / kolonos savybės
      if (!o) return this.panelLevel();
      if (s.kind === 'fwall') {
        return `<div><h2>Pertvara</h2><h3>${f1(G.dist(o.a, o.b) / 100)} m</h3><label class="f">Storis, cm<select id="f-wt">${[10, 12, 20, 25].map((t) => `<option ${o.t === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label><div class="row"><button class="btn danger" data-act="del">Ištrinti</button></div></div>`;
      }
      if (s.kind === 'room') return this.panelRoom(o);
      if (s.kind === 'opening') return o.kind === 'window' ? this.panelWindow(o) : this.panelDoor(o);
      if (s.kind === 'item') return this.panelItem(o);
      return '';
    },
    // Stačiakampis kambarys, kurio kraštai lygiagretūs ašims – jam galima įvesti tikslius matmenis.
    rectRoom(r) {
      if (!r || r.pts.length !== 4) return false;
      return r.pts.every((a, i) => { const b = r.pts[(i + 1) % 4]; return a[0] === b[0] || a[1] === b[1]; });
    },
    // Pakeičia stačiakampio kambario plotį (ax 'w') ar ilgį (ax 'h'), stumdamas dešinę / apatinę sieną kartu su kaimynais.
    /** K1 / P2 / P3: kambario plotis ar ilgis laukeliu – apkerpamas iki didžiausio leistino (plotas, kraštinių santykis, koridoriaus ilgis,
        sklypo riba, gretimi kambariai) ir prie lauko rodoma kodėl (lieka, kol uždaroma ✕ ar pažymimas kitas objektas). */
    fitRoomSize(r, ax, want, fid) {
      const A = N.Apsaugos, bb = G.bbox(r.pts), cur = ax === 'w' ? bb.w : bb.h, other = ax === 'w' ? bb.h : bb.w;
      const R = A && A.sideRange ? A.sideRange(r, other) : { lo: 60, hi: N.SIZE_MAX.side };
      let v = Math.round(want), why = null;
      if (v > R.hi && v > cur) { v = Math.max(cur, R.hi); why = R.why; } else if (v < R.lo && v < cur) { v = Math.min(cur, R.lo); why = R.whyLo; }
      if (v !== cur) {
        const res = this.sizeTrial(r, ax, v);
        if (res !== 'ok') { // didžiausias pavykstantis tarp dabartinio ir norimo
          let a = cur, b = v;
          while (Math.abs(b - a) > 1) { const m = Math.round((a + b) / 2); if (this.sizeTrial(r, ax, m) === 'ok') a = m; else b = m; }
          v = a; why = res;
        }
      }
      const lab = ax === 'w' ? N.t('Plotis') : N.t('Ilgis');
      this.fieldNote = why ? { room: r.id, id: fid, msg: N.t('{f} apribotas iki {v} m: {w}.', { f: lab, v: N.fmtM(v), w: A && A.whyText ? A.whyText(why, r) : '' }) } : null;
      if (v !== cur) this.setRoomSize(r, ax, v); else this.renderPanel();
    },
    /** Bandomasis dydžio keitimas be įrašo: 'ok', 'site' (išeitų už sklypo), 'ratio' / 'len' (per siauras / per ilgas), 'stuck' (gretimas apsiverstų). */
    sizeTrial(r, ax, val) {
      const bb = G.bbox(r.pts), delta = Math.round(val - (ax === 'w' ? bb.w : bb.h));
      if (!delta) return 'ok';
      const edge = ax === 'w' ? r.pts.filter((v) => v[0] === bb.x1) : r.pts.filter((v) => v[1] === bb.y1);
      if (edge.length !== 2) return 'stuck';
      const p = this.p, d = { orig: N.clone(p.rooms), origO: N.clone(p.openings), origI: N.clone(p.items) };
      const info = N.Apsaugos && N.Apsaugos.shapeInfo ? N.Apsaugos.shapeInfo(p, r.level) : null;
      const li = this.plan.li, ch = this.changed;
      this.changed = () => {};
      this.plan.li = r.level;
      try {
        if (this.plan.moveSegment(d, edge[0], edge[1], ax === 'w' ? delta : 0, ax === 'h' ? delta : 0, { altKey: true }) === false) return 'stuck';
        const bad = info && N.Apsaugos.shapeBad(p, r.level, info, true);
        if (bad) return bad.why;
        // lauko zona (terasa), kurios kraštas sutampa su keičiama siena, užlįstų ant namo – commit tai atšauktų (siteui.js), todėl stabdoma čia
        const TR = N.Terrain;
        if (TR && TR.zoneConflicts && TR.zoneOverlap) {
          const was = new Map(d.orig.map((q) => [q.id, q.pts]));
          const z = TR.zoneConflicts(p).find((c) => { const o = was.get(c.id), q = p.rooms.find((x) => x.id === c.id); return !o || !q || JSON.stringify(o) !== JSON.stringify(q.pts) ? c.area > 0.05 + (o ? TR.zoneOverlap({ rooms: d.orig }, o) : 0) : false; });
          if (z) return 'zone';
        }
        return 'ok';
      } finally {
        p.rooms.forEach((q, i) => { if (d.orig[i]) q.pts = d.orig[i].pts; });
        p.openings.forEach((q, i) => { const o = d.origO[i]; if (o) { q.x = o.x; q.y = o.y; } });
        p.items.forEach((q, i) => { const o = d.origI[i]; if (o) { q.x = o.x; q.y = o.y; } });
        this.plan.li = li;
        this.changed = ch;
      }
    },
    /* Kambario plotis / ilgis iš skydelio. Pagal nutylėjimą stumiama dešinė / apatinė siena (gretimi kambariai prisitaiko).
       FABLE-B (kritikas 31, BAIGTA D): jei ta siena – tik dalis ilgesnės kaimyno sienos, kaimynas gautų įkirtimą (6–8 kampų daugiakampį,
       „deformuojasi“). Tada bandoma priešinga (kairė / viršutinė) siena; jei ir ji deformuotų kaimyną – lieka pirmas variantas, su paaiškinimu. */
    setRoomSize(r, ax, val) {
      const bb = G.bbox(r.pts);
      const delta = Math.round(val - (ax === 'w' ? bb.w : bb.h));
      if (!delta) return;
      const p = this.p, li = this.plan.li;
      const isRect = (q) => q.pts.length === 4 && Math.abs(G.absArea(q.pts) - G.bbox(q.pts).w * G.bbox(q.pts).h) < 4;
      const rects = new Set(p.rooms.filter((q) => q !== r && q.level === r.level && q.pts && q.pts.length >= 3 && isRect(q)).map((q) => q.id));
      const size = () => { const b = G.bbox(r.pts); return ax === 'w' ? b.w : b.h; };
      const tryEdge = (far, whole) => {
        const k = ax === 'w' ? 0 : 1, b = G.bbox(r.pts), at = ax === 'w' ? (far ? b.x1 : b.x0) : far ? b.y1 : b.y0;
        let edge = r.pts.filter((v) => v[k] === at);
        if (edge.length !== 2) return null;
        if (whole) { // visa bendra siena: ilgesnė kaimyno kraštinė toje pačioje linijoje, dengianti keičiamą atkarpą
          const lo = Math.min(edge[0][1 - k], edge[1][1 - k]), hi = Math.max(edge[0][1 - k], edge[1][1 - k]);
          const q = p.rooms.find((x) => rects.has(x.id) && (() => { const e = x.pts.filter((v) => v[k] === at); return e.length === 2 && Math.min(e[0][1 - k], e[1][1 - k]) <= lo && Math.max(e[0][1 - k], e[1][1 - k]) >= hi && Math.abs(e[0][1 - k] - e[1][1 - k]) > hi - lo + 1; })());
          if (!q) return null;
          edge = q.pts.filter((v) => v[k] === at);
        }
        const d = { orig: N.clone(p.rooms), origO: N.clone(p.openings), origI: N.clone(p.items) }, sg = far ? 1 : -1;
        this.plan.li = r.level;
        try { this.plan.moveSegment(d, edge[0], edge[1], ax === 'w' ? sg * delta : 0, ax === 'h' ? sg * delta : 0, { altKey: true }); } finally { this.plan.li = li; }
        return { d, bad: p.rooms.filter((q) => rects.has(q.id) && !isRect(q)), ok: Math.abs(size() - val) <= 1 };
      };
      const undo = (d) => {
        p.rooms.forEach((q, i) => { if (d.orig[i]) q.pts = d.orig[i].pts; });
        p.openings.forEach((q, i) => { const o = d.origO[i]; if (o) { q.x = o.x; q.y = o.y; } });
        p.items.forEach((q, i) => { const o = d.origI[i]; if (o) { q.x = o.x; q.y = o.y; } });
      };
      const t1 = tryEdge(true);
      if (!t1) return;
      let msg = '';
      if (t1.bad.length) {
        const nm = (q) => q.name || (N.ROOM_TYPES[q.type] || {}).name || '', who = nm(t1.bad[0]);
        undo(t1.d);
        const good = (t) => t && !t.bad.length && t.ok;
        const t2 = tryEdge(false);
        if (good(t2)) msg = N.t(ax === 'w' ? 'Pastumta kairė siena – kad gretimas kambarys „{n}“ nesideformuotų.' : 'Pastumta viršutinė siena – kad gretimas kambarys „{n}“ nesideformuotų.', { n: who });
        else {
          if (t2) undo(t2.d);
          let t3 = tryEdge(true, true); // visa bendra siena su ilgesniu kaimynu (KELIONĖ 4: pastumi bendrą sieną – vienas mažėja, kitas didėja)
          if (!good(t3)) { if (t3) undo(t3.d); t3 = tryEdge(false, true); }
          if (good(t3)) msg = N.t('Pastumta visa bendra siena su „{n}“ – kartu pasikeitė ir kiti kambariai prie šios sienos.', { n: who });
          else { if (t3) undo(t3.d); tryEdge(true); msg = N.t('Gretimas kambarys „{n}“ gavo įkirtimą – jo siena ilgesnė už keičiamą. Ištiesinsite pastūmę jo sieną arba atšaukę.', { n: who }); }
        }
      }
      this.commit();
      if (msg) this.toast(msg);
    },
    panelRoom(r) {
      const p = this.p;
      const T = N.ROOM_TYPES[r.type] || N.ROOM_TYPES.room;
      // plotas – tas pats kaip plano užraše, plotų lentelėje ir PDF (N.Core.areas.roomArea: be dalies žemiau 1,6 m); grindų plotas – atskirai
      const net = N.isOutdoor(r) ? N.Core.areas.roomNetArea(p, r) : N.Core.areas.roomArea(p, r), floorA = N.Core.areas.roomNetArea(p, r);
      const out = N.isOutdoor(r);
      const order = out ? N.OUT_ORDER : N.ROOM_ORDER;
      const bb = G.bbox(r.pts);
      const rtag = !out && N.Slaptas && N.Slaptas.tag ? N.Slaptas.tag(p, r) : ''; // kritikas 4 (7): „Svetainė (slaptas įėjimas)“ – žyma sąsajoje, name nekeičiamas
      let h = `<div><h2>${out ? 'Lauko zona' : 'Patalpa'}</h2><label class="f">Pavadinimas<input id="f-name" type="text" value="${esc(r.name || '')}"></label>${rtag ? `<p class="rtag" data-rtag>${esc(N.roomLabel(r, p))}</p>` : ''}
        <div class="kpi" style="margin-top:10px"><div class="hi"><b>${f1(net)} m²</b><span>${out ? 'plotas' : 'naudingasis plotas'}</span></div>${!out && floorA - net > 0.05 ? `<div title="Grindys įrengiamos visame plote; dalis žemiau 1,6 m į plotą neįskaičiuojama (STR 2.02.01:2004 4.24 p.)"><b>${f1(floorA)} m²</b><span>grindų plotas (su dalimi žemiau 1,6 m)</span></div>` : ''}<div><b>${f1(bb.w / 100)}×${f1(bb.h / 100)}</b><span>m (pagal sienų ašis)</span></div></div>
        ${this.rectRoom(r) && !this.locked ? `<div class="g2" style="margin-top:10px"><label class="f">Plotis, m<input id="f-rw" type="text" inputmode="decimal" value="${N.fmtM(bb.w)}"></label><label class="f">Ilgis, m<input id="f-rh" type="text" inputmode="decimal" value="${N.fmtM(bb.h)}"></label></div>${this.fieldNote && this.fieldNote.room === r.id ? `<p class="fnote" role="status" data-fnote="${this.fieldNote.id}">${esc(this.fieldNote.msg)}<button class="x" data-act="fnote-x" title="Uždaryti" aria-label="Uždaryti">✕</button></p>` : ''}<p class="mu">Keičiama dešinė arba apatinė siena; gretimi kambariai prisitaiko.</p>` : ''}
        ${!out && !(N.isSpace && N.isSpace(r)) ? `<label class="f" style="margin-top:8px" title="Neprivaloma: žemesnės lubos šioje patalpoje. Aukštesnėms – viršutiniame aukšte virš patalpos nubraižykite „Tuštumą (antresolę)“.">Lubų aukštis, cm<input id="f-ceilh" type="number" min="180" max="${!N.getLevel(this.p, r.level + 1) && r.level >= 0 ? 700 : (N.getLevel(this.p, r.level) || {}).height || 280}" placeholder="${(N.getLevel(this.p, r.level) || {}).height || 280} (kaip aukšto)" value="${+r.ceilH > 0 ? +r.ceilH : ''}"></label>` : ''}
        <div class="types">${order.map((k) => `<button class="ty${r.type === k ? ' on' : ''}" data-settype="${k}"><i style="background:${N.ROOM_TYPES[k].c}"></i>${k === 'hall' ? 'Prieškambaris / holas' : N.ROOM_TYPES[k].name}</button>`).join('')}</div></div>`; // P5: šablonų „Holas“ – tas pats tipas
      if (N.Norms && !out) h += N.Norms.ui.roomInfo(this, r); // šviesa, langų kryptys, aukštis po šlaitu
      if (N.Span && N.Span.roomPanelHTML && !out) h += N.Span.roomPanelHTML(this, r); // V2-E5: perdangos plokščių kryptis
      if (N.Arch && N.Arch.roomPanelHTML) h += N.Arch.roomPanelHTML(this, r); // VISKAS NAMUOSE / Architektūra: dvigubas aukštis, antresolė (p-architektura.js)
      h += this.finishBlock(r, this.step !== 'finish');
      if (N.CatUI && N.CatUI.furnishBlock) h += N.CatUI.furnishBlock(this, r);
      if (!out && !this.locked) h += `<div class="row"><button class="btn sm" data-act="splitv" title="Padalinti vertikalia siena per vidurį">Padalinti ⫼</button><button class="btn sm" data-act="splith" title="Padalinti horizontalia siena per vidurį">Padalinti ☰</button></div>`;
      h += `<div class="row"><button class="btn" data-act="dup">Kopijuoti</button><button class="btn danger" data-act="del">Ištrinti</button></div>`;
      return h;
    },
    finishBlock(r, compact) {
      const T = N.ROOM_TYPES[r.type] || N.ROOM_TYPES.room;
      const out = N.isOutdoor(r);
      const sw = (group, cur, attr, filter) => {
        if (N.MatPicker) return N.MatPicker.html(group, cur, attr, filter); // E7: variantai pagal lizdą iš N.Core.materials (dydis, €/m², licencija)
        const mats = N.matsOf(group).filter(filter || (() => true));
        return `<div class="sw">${mats.map((m) => `<button class="swb${cur === m.id ? ' on' : ''}" data-${attr}="${m.id}" title="${esc(m.name)}"><canvas data-sw="${m.id}" width="80" height="44"></canvas>${esc(m.short)}<em style="font-style:normal;color:var(--mut)">${m.price ? N.fmtT(N.unitPrice(m.price, m.mult).t) + '/m²' : ''}</em></button>`).join('')}</div>`;
      };
      if (out) {
        return `<div><h2>Danga</h2>${sw('out', r.floor || T.floor, 'setfloor')}</div>`;
      }
      if (compact) {
        const fm = N.MAT[r.floor || T.floor], wm = N.MAT[r.wall || T.wall], cm = N.MAT[r.ceil || 'ceil-gk-white'];
        return `<div><h2>Apdaila</h2><div class="list"><button data-act="gofinish">Grindys<span>${esc(fm ? fm.short : '')}</span></button><button data-act="gofinish">Sienos<span>${esc(wm ? wm.short : '')}</span></button><button data-act="gofinish">Lubos<span>${esc(cm ? cm.short : '')}</span></button></div></div>`;
      }
      let h = `<div><h2>Grindys</h2>${sw('floor', r.floor || T.floor, 'setfloor')}</div>`;
      if (N.KAT) h += N.KAT.skirtBlock(r);
      h += N.CatUI ? N.CatUI.wallBlock(this, r, sw) : `<div><h2>Sienos</h2>${sw('wall', r.wall || T.wall, 'setwall')}</div>`;
      if (T.wet) {
        const tile = r.tile || { mat: 'tile-white-big', h: 'full' };
        h += `<div><h2>Sienų plytelės</h2><div class="seg">${[['0', 'Be plytelių'], ['120', 'Iki 1,2 m'], ['210', 'Iki 2,1 m'], ['full', 'Iki lubų']].map(([v, t]) => `<button class="${String(tile.h) === v ? 'on' : ''}" data-tileh="${v}">${t}</button>`).join('')}</div>${sw('tile', tile.mat, 'settile')}</div>`;
      }
      h += `<div><h2>Lubos</h2>${sw('ceil', r.ceil || 'ceil-gk-white', 'setceil')}</div>`;
      h += `<div class="row"><button class="btn" data-act="applytype">Taikyti visiems „${esc(T.name)}“</button></div>`;
      return h;
    },
    panelWindow(o) {
      const st = N.WIN_STYLES[o.style] || N.WIN_STYLES.single;
      const fr = N.WIN_FRAMES[o.frame] || N.WIN_FRAMES.pvc;
      const price = N.Core && N.Core.openingCost ? N.Core.openingCost(o) : N.unitPrice(st.price || fr.price).t * (o.w * o.h) / 1e4 + N.unitPrice('LAN-06').t * (o.w * o.h) / 1e4; // viena kaina visur (= apdailos skydelis, sąmata)
      const sizes = new Set(this.p.openings.filter((q) => q.kind === 'window').map((q) => q.w + '×' + q.h));
      let h = `<div><h2>Langas</h2><h3>${o.w} × ${o.h} cm</h3><p class="mu">${esc(fr.name)}, ${esc(st.name.toLowerCase())} · ${N.fmtT(price)} su montavimu</p></div>`;
      h += `<div><h2>Tipas</h2><div class="chips">${Object.entries(N.WIN_STYLES).map(([k, v]) => `<button class="chip${o.style === k ? ' on' : ''}" data-wstyle="${k}">${v.name}</button>`).join('')}</div></div>`;
      h += `<div><h2>Rėmas</h2><div class="chips">${Object.entries(N.WIN_FRAMES).map(([k, v]) => `<button class="chip${o.frame === k ? ' on' : ''}" data-wframe="${k}">${v.name}</button>`).join('')}</div>
        <div class="cols">${N.FRAME_COLORS.map(([c, n]) => `<button class="col${(o.color || this.p.exterior.frame) === c ? ' on' : ''}" style="background:${c}" title="${n}" data-wcolor="${c}"></button>`).join('')}</div></div>`;
      h += `<div><h2>Matmenys</h2><div class="g3"><label class="f">Plotis<input id="f-ow" type="number" min="30" max="${N.winMaxW ? N.winMaxW(o) : N.WIN_MAX.w}" step="5" value="${o.w}"></label><label class="f">Aukštis<input id="f-oh" type="number" min="30" max="${N.WIN_MAX.h}" step="5" value="${o.h}"></label><label class="f">Palangė<input id="f-os" type="number" min="0" max="450" step="5" value="${o.sill}"></label></div>
        <div class="chips">${N.WIN_PRESETS.map((pr, i) => `<button class="chip" data-wpre="${i}">${pr.name}</button>`).join('')}</div>
        <p class="mu">${N.t ? N.t('Didžiausias lango dydis {w} × {h} m.', { w: N.WIN_MAX.w / 100, h: N.WIN_MAX.h / 100 }) : 'Didžiausias lango dydis ' + N.WIN_MAX.w / 100 + ' × ' + N.WIN_MAX.h / 100 + ' m.'}</p>${sizes.size > 5 ? `<div class="warn">Name ${sizes.size} skirtingų dydžių langai. Rekomenduojama ne daugiau kaip 5 tipų langų angos.</div>` : ''}</div>`;
      if (N.Attic) h += N.Attic.ui.windowNote(this, o); // langas virš pastogės sienelės
      h += `<div class="row"><button class="btn" data-act="dup">Kopijuoti</button><button class="btn danger" data-act="del">Ištrinti</button></div>`;
      return h;
    },
    panelDoor(o) {
      const dt = N.DOOR_TYPES[o.type] || N.DOOR_TYPES['int-flat'];
      const hd = N.HANDLES[o.handle] || N.HANDLES.lever;
      const price = N.Core && N.Core.openingCost ? N.Core.openingCost(o) : dt.price ? N.unitPrice(dt.price, dt.mult || 1).t + hd.add : 0; // viena kaina visur
      const group = Object.entries(N.DOOR_TYPES).filter(([k, v]) => !!v.ext === !!dt.ext || k === 'opening');
      let h = `<div><h2>${dt.ext ? 'Lauko durys' : 'Vidaus durys'}</h2><h3>${esc(dt.name.replace(/^(Vidaus|Lauko) durys – /, ''))}</h3><p class="mu">${o.w} × ${o.h} cm · ${price ? N.fmtT(price) : 'be kainos'}</p></div>`;
      h += `<div><h2>Modelis</h2><div class="chips">${group.map(([k, v]) => `<button class="chip${o.type === k ? ' on' : ''}" data-dtype="${k}">${esc(v.name.replace(/^(Vidaus|Lauko) durys – /, ''))}</button>`).join('')}</div>
        <div class="chips"><button class="chip" data-dtoggle="1">${dt.ext ? 'Rodyti vidaus duris' : 'Rodyti lauko duris'}</button></div></div>`;
      if (dt.style !== 'opening') {
        h += `<div><h2>Spalva</h2><div class="cols">${N.DOOR_COLORS.map(([c, n]) => `<button class="col${o.color === c ? ' on' : ''}" style="background:${c}" title="${n}" data-dcolor="${c}"></button>`).join('')}</div></div>`;
        h += `<div><h2>Rankena</h2><div class="chips">${Object.entries(N.HANDLES).map(([k, v]) => `<button class="chip${o.handle === k ? ' on' : ''}" data-dhandle="${k}">${v.name.replace('Rankena – ', '')}${v.add ? ' +' + v.add + ' T' : ''}</button>`).join('')}</div></div>`;
      }
      h += `<div><h2>Matmenys ir atsidarymas</h2><div class="g2"><label class="f">Plotis<input id="f-ow" type="number" min="50" max="600" step="5" value="${o.w}"></label><label class="f">Aukštis<input id="f-oh" type="number" min="180" max="300" step="5" value="${o.h}"></label></div>
        <div class="row"><button class="btn sm" data-act="hinge">Vyriai ${o.hinge === 'r' ? 'dešinėje' : 'kairėje'}</button><button class="btn sm" data-act="flip">Atsidaro į kitą pusę</button></div></div>`;
      h += `<div class="row"><button class="btn" data-act="dup">Kopijuoti</button><button class="btn danger" data-act="del">Ištrinti</button></div>`;
      return h;
    },
    panelItem(o) {
      const c = N.ITEMS[o.cat] || {};
      const dm = N.itemDims(o);
      let q = 1;
      if (c.perM) q = dm.w / 100;
      if (c.perM2) q = (dm.w * dm.d) / 1e4;
      const price = c.price ? N.unitPrice(c.price, N.itemMult ? N.itemMult(o) : c.mult).t * q : 0;
      let h = `<div><h2>${esc(c.grp || 'Daiktas')}</h2><h3>${esc(N.itemName ? N.itemName(o) : c.name || '')}</h3><p class="mu">${price ? N.fmtT(price) : 'Be kainos'}${c.sockets ? ` · ${N.nplural(c.sockets, 'rozetė', 'rozetės', 'rozečių')} šalia` : ''}</p></div>`;
      if (c.colors) h += `<div><h2>Spalva / medžiaga</h2><div class="cols">${c.colors.map(([col, n]) => `<button class="col${(o.color || c.colors[0][0]) === col ? ' on' : ''}" style="background:${col}" title="${n}" data-icolor="${col}"></button>`).join('')}</div></div>`;
      if (N.CatUI) h += N.CatUI.itemExtra(this, o, c);
      const sg = c.stairs && N.stairGeom ? N.stairGeom(o, this.p) : null;
      h += `<div><h2>Matmenys, cm</h2><div class="g3"><label class="f">Plotis<input id="f-iw" type="number" min="5" max="3000" step="5" value="${dm.w}"></label><label class="f">${c.stairs ? 'Ilgis' : 'Gylis'}<input id="f-id" type="number" min="2" max="3000" step="5" value="${dm.d}"></label><label class="f">Aukštis<input id="f-ih" type="number" min="1" max="1500" step="5" value="${sg ? sg.H : dm.h}" ${c.stairs ? 'disabled title="Aukščių skirtumas: aukštas + perdanga"' : ''}></label></div></div>`;
      if (sg) h += N.stairBlock(sg);
      h += `<div class="row"><button class="btn" data-act="rot">Pasukti 90°</button><button class="btn" data-act="dup">Kopijuoti</button><button class="btn danger" data-act="del">Ištrinti</button></div>`;
      if (c.stairs) h += `<div class="note">Laiptai veda į aukštą virš šio („${N.levelName(o.level + 1)}“). Viršutiniame aukšte virš jų paliekama anga.</div>`;
      if (N.FurnCheck) h += N.FurnCheck.itemBlock(this, o);
      return h;
    },
    panelCatalog() {
      if (N.CatUI) return N.CatUI.catalog(this);
      const mode = this.catMode;
      const groups = mode === 'stairs' ? ['Laiptai'] : mode === 'outdoor' ? ['Aplinka'] : N.ITEM_GROUPS.filter((g) => g !== 'Aplinka' && g !== 'Laiptai');
      const g = groups.includes(this.catGroup) ? this.catGroup : groups[0];
      const q = (this.catQuery || '').toLowerCase();
      let items = Object.values(N.ITEMS).filter((it) => (q ? it.name.toLowerCase().includes(q) && (mode !== 'furniture' || !it.outdoor) : it.grp === g));
      if (mode === 'stairs' && N.stairsOffer) items = N.stairsOffer(items, this.p); // aruodas 3–5: vidaus laiptai pirmi
      let h = `<div><h2>${mode === 'stairs' ? 'Laiptai' : mode === 'outdoor' ? 'Aplinka' : 'Baldai ir įranga'}</h2>`;
      if (mode === 'furniture') h += `<label class="f"><input id="f-cq" type="text" placeholder="Ieškoti, pvz., lova" value="${esc(this.catQuery || '')}"></label>`;
      if (groups.length > 1 && !q) h += `<div class="chips">${groups.map((x) => `<button class="chip${x === g ? ' on' : ''}" data-cg="${x}">${x}</button>`).join('')}</div>`;
      h += `<div class="cat">${items.map((it) => {
        const pr = it.price ? N.unitPrice(it.price, it.mult).t : 0;
        const vb = Math.max(it.w, it.d) * 0.6 + 10;
        return `<button class="ci${this.plan.toolOpt.cat === it.id ? ' on' : ''}" data-cat="${it.id}" title="${esc(it.name)}"><svg viewBox="${-vb} ${-vb} ${vb * 2} ${vb * 2}">${N.itemSymbol(it.sym, it.w, it.d)}</svg>${esc(it.name)}<em>${pr ? N.fmtT(pr) + (it.perM ? '/m' : it.perM2 ? '/m²' : '') : ''}</em></button>`;
      }).join('')}</div></div>`;
      if (mode === 'stairs') h += `<div class="note">Laiptai dedami apatiniame aukšte ir veda į aukštą virš jo. Viršuje automatiškai paliekama anga.</div>`;
      h += `<div class="note">Rozetės skaičiuojamos kartu su baldais: prie lovos, virtuvės, TV ir darbo stalo jos pridedamos automatiškai.</div>`;
      return h;
    },
    panelFinishOverview() {
      const p = this.p;
      const rooms = p.rooms.filter((r) => r.level === this.level && !N.isOutdoor(r));
      let h = `<div><h2>Vidaus apdaila</h2><h3>Pasirinkite patalpą</h3><p class="mu">Spustelėkite kambarį plane arba sąraše. Apdaila iš karto matosi 3D.</p><div class="list">` +
        rooms.map((r) => { const fm = N.MAT[r.floor || (N.ROOM_TYPES[r.type] || {}).floor]; return `<button data-selroom="${r.id}"><b style="font-weight:500">${esc(r.name)}</b><span>${esc(fm ? fm.short : '')}</span></button>`; }).join('') + '</div></div>';
      if (N.CatUI) h += N.CatUI.styleBlock(this);
      h += `<div><h2>Visam aukštui</h2><p class="mu">Sienų spalva visoms sausoms patalpoms:</p><div class="cols">${N.matsOf('wall').filter((m) => m.id.startsWith('paint')).map((m) => `<button class="col" style="background:${m.color}" title="${esc(m.short)}" data-allwall="${m.id}"></button>`).join('')}</div>
        <p class="mu" style="margin-top:12px">Grindys visoms sausoms patalpoms:</p><div class="sw">${N.matsOf('floor').filter((m) => m.tex === 'wood' || m.tex === 'herring').slice(0, 12).map((m) => `<button class="swb" data-allfloor="${m.id}"><canvas data-sw="${m.id}" width="80" height="44"></canvas>${esc(m.short)}</button>`).join('')}</div></div>`;
      return h;
    },
    panelExt() {
      const p = this.p, R = p.roof, ex = p.exterior, S = p.site;
      const U = Object.assign({ water: 'city', sewer: 'city', solar: 0, recup: true }, p.utilities || {});
      const swF = (cur, attr) => N.MatPicker ? N.MatPicker.html('facade', cur, attr) : `<div class="sw">${N.matsOf('facade').map((m) => `<button class="swb${cur === m.id ? ' on' : ''}" data-${attr}="${m.id}"><canvas data-sw="${m.id}" width="80" height="44"></canvas>${esc(m.short)}</button>`).join('')}</div>`;
      const rt = N.ROOF_TYPES[R.type] || {};
      let h = `<div><h2>Stogas</h2><div class="rt">${Object.entries(N.ROOF_TYPES).map(([k, v]) => `<button class="${R.type === k ? 'on' : ''}" data-roof="${k}">${roofIcon(k)}${v.name}</button>`).join('')}</div>`;
      const RGp = N.RoofGeo && N.RoofGeo.pitchRange ? N.RoofGeo.pitchRange(R.type) : null, pEff = RGp ? Math.round(N.RoofGeo.effPitch(R)) : R.pitch; // T24: slankiklis = geometrijos nuolydis (tipo ribos)
      if (rt.pitched) h += `<div class="g2"><label class="f">Nuolydis: <b id="pv">${pEff}°</b><input id="f-pitch" type="range" min="${RGp ? RGp.min : 10}" max="${RGp ? RGp.max : 55}" step="1" value="${pEff}"></label><label class="f">Karnizas: <b id="ov">${R.overhang} cm</b><input id="f-over" type="range" min="0" max="100" step="5" value="${R.overhang}"></label></div>`;
      // T62: tikrinamas kiekvienas sugeneruotas šlaitas (savo nuolydžio kraštinės, mansardos viršus 18°, atskiri stogai)
      const pw = rt.pitched && N.RoofGeo && N.RoofGeo.pitchWarn ? N.RoofGeo.pitchWarn(R, p) : null;
      const pwTxt = (w) => `Per mažas nuolydis dangai „${esc(w.name)}“: reikia ne mažiau kaip ${w.min}°, ${w.all > 1 && w.n < w.all ? `${w.n} iš ${w.all} šlaitų – ${w.pitch}°` : `dabar ${w.pitch}°`}. Toks stogas gali pratekėti. ${w.fixed ? 'Mansardos viršutinio šlaito nuolydis (18°) nekeičiamas – rinkitės kitą dangą' : 'Padidinkite nuolydį arba rinkitės kitą dangą'}${w.verify ? ' (riba: prielaida – tikslinama)' : ''}.`;
      if (pw) h += `<div class="warn" id="pitchwarn">${pwTxt(pw)}${!pw.fixed && N.RoofGeo.pitchRange(R.type).max >= pw.min ? ` <button class="btn sm" data-act="pitchmin">Nustatyti ${pw.min}°</button>` : ''}</div>`;
      if (N.RoofGeo && N.RoofGeo.pitchWarns) N.RoofGeo.pitchWarns(p).filter((w) => w.roof !== 'main').forEach((w) => { h += `<div class="warn pitchwarn-part">${esc(w.label)}: ${pwTxt(w)}</div>`; });
      if (N.MatPicker) h += N.MatPicker.details('roof', 'Danga', 'roof', R.cover, 'cover', (m) => (rt.flat ? m.flat : !m.flat), (m) => (N.FacadeUI ? N.FacadeUI.coverAttr(p, m.id) : '')); // E7: suskleista, santraukoje – dabartinė
      else h += `<h2 style="margin-top:14px">Danga</h2><div class="sw">${N.matsOf('roof').filter((m) => (rt.flat ? m.flat : !m.flat)).map((m) => `<button class="swb${R.cover === m.id ? ' on' : ''}" data-cover="${m.id}"${N.FacadeUI ? N.FacadeUI.coverAttr(p, m.id) : ''}><canvas data-sw="${m.id}" width="80" height="44"></canvas>${esc(m.short)}</button>`).join('')}</div>`;
      if (N.FacadeUI) h += N.FacadeUI.coverWarn(this); // Modulis C: R-ROOF-PITCH – pasiūlymas tinkamai dangai
      h += `<h2 style="margin-top:14px">Atviros žemesnių aukštų dalys</h2><div class="seg"><button class="${R.exposed !== 'terrace' ? 'on' : ''}" data-exposed="flat">Plokščias stogas</button><button class="${R.exposed === 'terrace' ? 'on' : ''}" data-exposed="terrace">Terasa ant stogo</button></div></div>`;
      h += `<div>${N.MatPicker ? N.MatPicker.details('facade', 'Fasadas', 'facade', ex.facade, 'facade').replace(' style="margin-top:14px"', '') : `<h2>Fasadas</h2>${swF(ex.facade, 'facade')}`}<details id="fac-upper"${N.FacadeUI && N.FacadeUI.openUp ? ' open' : ''} ontoggle="if (N.FacadeUI) N.FacadeUI.openUp = this.open" style="margin-top:14px"><summary><b>Viršutinių aukštų fasadas</b>: ${esc(ex.upper && N.MAT[ex.upper] ? N.MAT[ex.upper].short : 'toks pat')}</summary><div class="chips"><button class="chip${!ex.upper ? ' on' : ''}" data-upper="">Toks pat</button></div>${swF(ex.upper, 'upper')}</details>
        <h2 style="margin-top:14px">Langų rėmų spalva</h2><div class="cols">${N.FRAME_COLORS.map(([c, n]) => `<button class="col${ex.frame === c ? ' on' : ''}" style="background:${c}" title="${n}" data-frame="${c}"></button>`).join('')}</div>
        <h2 style="margin-top:14px">Cokolis</h2><div class="cols">${['#55595f', '#2f3338', '#8d8a84', '#b5ada0', '#6b4535'].map((c) => `<button class="col${ex.plinth === c ? ' on' : ''}" style="background:${c}" data-plinth="${c}"></button>`).join('')}</div>${N.FacadeUI ? N.FacadeUI.block(this) : ''}</div>`;
      h += `<div><h2>Konstrukcija</h2>
        <label class="f">Pamatai<select id="f-found">${Object.entries(N.FOUNDATIONS).map(([k, v]) => `<option value="${k}" ${ex.foundation === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="f">Išorinės sienos<select id="f-struct">${Object.entries(N.STRUCTURES).map(([k, v]) => `<option value="${k}" ${(ex.structure || 'SIE-01') === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="f">Pertvaros<select id="f-part">${Object.entries(N.PARTITIONS).map(([k, v]) => `<option value="${k}" ${(ex.partition || 'SIE-05') === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="f">Perdangos<select id="f-slab">${Object.entries(N.SLABS).map(([k, v]) => `<option value="${k}" ${(ex.slabType || 'PER-01') === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>`;
      h += `<div><h2>Inžinerija</h2>
        <label class="f">Vanduo<select id="f-water"><option value="city" ${U.water === 'city' ? 'selected' : ''}>Miesto vandentiekis</option><option value="well" ${U.water === 'well' ? 'selected' : ''}>Gręžinys</option></select></label>
        <label class="f">Nuotekos<select id="f-sewer"><option value="city" ${U.sewer === 'city' ? 'selected' : ''}>Miesto kanalizacija</option><option value="local" ${U.sewer === 'local' ? 'selected' : ''}>Vietiniai valymo įrenginiai</option></select></label>
        <label class="f">Rekuperacija<select id="f-recup"><option value="1" ${U.recup ? 'selected' : ''}>Taip</option><option value="0" ${!U.recup ? 'selected' : ''}>Ne</option></select></label>
        <div class="row"><button class="btn" data-act="tool-eng">Elektros, vandens ir vėdinimo planai</button></div></div>`;
      if (N.Norms) h += N.Norms.ui.extBlock(this); // šiltinimas, šildymas, saulės elektrinė, pamatų palyginimas
      h += `<div><h2>Sklypas</h2><div class="g2"><label class="f">Plotis, m<input id="f-sw" type="text" inputmode="decimal" value="${String(+(S.w / 100).toFixed(2)).replace('.', ',')}"></label><label class="f">Gylis, m<input id="f-sd" type="text" inputmode="decimal" value="${String(+(S.d / 100).toFixed(2)).replace('.', ',')}"></label></div>
        <p class="mu">Sklypo plotas ${f1((S.w * S.d) / 1e6)} a. Sklypo kraštą matote plane punktyru.</p>
        <label class="f">Šiaurės kryptis: <b id="nv">${Math.round(+S.north || 0)}°</b> <span class="mu">(pagal laikrodžio rodyklę nuo plano viršaus – nuo jos priklauso saulė, šešėliai ir langų orientacija)</span><input id="f-north" type="range" min="0" max="355" step="5" value="${Math.round(+S.north || 0)}"></label>
        <h2 style="margin-top:12px">Tvora</h2><div class="chips">${Object.entries(N.FENCES).map(([k, v]) => `<button class="chip${S.fence === k ? ' on' : ''}" data-fence="${k}">${v.name}</button>`).join('')}</div>
        <div class="row"><button class="btn" data-act="tool-zone">Piešti terasą ar taką</button><button class="btn" data-act="tool-outdoor">Augalai ir lauko baldai</button></div></div>`;
      return h;
    },
    est() {
      // atmintinė – pagal projektą ir jo versiją (kito projekto _rev gali sutapti – tada būtų rodomi seno projekto plotai ir kaina)
      // + kainų versija (N.PRICES_REV): statybininko įkainiai (Pro.apply) keičia N.PRICES vietoje, nedidindami _rev
      // V2 (S3): sąmata – iš išvesties objekto D (N.Core.derive; raktas – _rev, N.PRICES_REV, priedų nustatymai, kalba)
      const D = N.Core.derive(this.p);
      if (this._est === null && this._estD === D) { D.refresh('cost'); D.refresh('price'); } // siteui.js: stogo langai pasikeitė nedidinant _rev
      this._estD = D; this._est = D.cost;
      return this._est;
    },
    panelCost() {
      const e = this.est();
      const p = this.p;
      const max = Math.max(1, ...e.stages.map((s) => s.cost));
      const days = e.stages.reduce((s, x) => s + x.days, 0);
      // T33 / V2-E1: viena suma – sąmata su priedais pagal statybų grafiką (etapas extras); tarpinė suma – tik paaiškinimas (core/price-summary.js)
      const PS = N.Price ? N.Price.summary(p) : null;
      let h = `<div><h2>Namo kaina</h2><div class="big"><b>${N.fmtMoney(PS ? PS.total : e.total)}</b></div>${PS ? N.Price.html(PS, { unc: false, total: false }) : ''}<p class="mu">Kainos su PVM, eurais. ${N.fmtMoney(e.total / Math.max(1, e.net))} už naudingojo ploto m²${e.garage > 0.05 ? ` (garažas ${f1(e.garage)} m² – į plotą neįskaičiuotas, jo kaina – sąmatoje)` : ''}.</p></div>`;
      h += `<div class="kpi"><div class="hi"><b>${f1(e.net)} m²</b><span>naudingasis plotas</span></div><div title="Statybinis plotas (pagal išorinį sienų kontūrą) ${f1(e.gross)} m²"><b>${f1(N.Core.areas(p).bend)} m²</b><span>bendrasis plotas</span></div><div><b>${N.fmtT(e.totalM)}</b><span>medžiagos</span></div><div><b>${N.fmtT(e.totalD)}</b><span>darbai</span></div>${(N.durationKPI && N.durationKPI(this)) || `<div><b>${days} d. d.</b><span>statybos trukmė</span></div>`}<div><b>${Math.round(e.hours).toLocaleString(N.LOCALE)} val.</b><span>darbo valandų</span></div></div>`;
      if (N.PriceUnc) h += `<div class="builder-only">${N.PriceUnc.costHTML(this, e)}</div>`; // GRK-06: patikrintų kainų dalis, intervalas, rezervas; E1.3: tik versijoje „Statybininkams“ (paprastoje – viena kaina)
      { // kritika 31 A6: nepasiekiamas aukštas – kaina lieka, bet sąmatoje aiški eilutė ir „Pridėti laiptus“
        const un = N.Apsaugos && N.Apsaugos.stairIssues ? N.Apsaugos.stairIssues(p).filter((x) => x.kind === 'nostair') : [];
        un.forEach((x) => { const lv = x.a >= 0 ? x.a + 1 : x.a; h += `<div class="note warn" data-unreach="${lv}">${esc(N.t('{l}: nepasiekiamas aukštas – trūksta laiptų. Jo kaina įskaičiuota, bet be laiptų juo naudotis negalima.', { l: N.levelName(lv) }))}${N.autoStair ? ` <button class="btn sm" data-act="addstair" data-li="${x.a}">${esc(N.t('Pridėti laiptus'))}</button>` : ''}</div>`; });
      }
      if (e.estShare > 0.02) h += `<div class="note">${Math.round(e.estShare * 100)} % sumos – preliminarios kainos. Kainų katalogas pildomas ir sąmata atsinaujins.</div>`;
      if (N.Pro) h += N.Pro.costBlock(this, e);
      if (N.Norms) h += N.Norms.ui.block(this);
      h += `<div><h2>Pagal etapus</h2>` + e.stages.map((s) => {
        const open = this.openStage === s.key;
        let r = `<button class="bar${open ? ' on' : ''}" data-ost="${s.key}"><span>${esc(s.name)}</span><em>${N.fmtT(s.cost)}</em><i><b style="width:${(s.cost / max) * 100}%"></b></i></button>`;
        if (open) {
          const agg = {};
          // GRK-13: eilutės pavadinimas – mygtukas; atidarius rodoma formulė, elementai paryškinami plane ir 3D (qbasis.js)
          s.lines.forEach((l) => { const k = N.QBasis ? N.QBasis.groupKey(l) : l.id + '|' + l.name.split(' – ')[0]; if (!agg[k]) agg[k] = { k, name: l.name.split(' – ')[0], q: 0, u: l.unit, t: 0, src: l.src, uc: 0 }; agg[k].q += l.qty; agg[k].t += l.t; if (N.PriceUnc && !N.PriceUnc.verified(N.PriceUnc.status(l))) agg[k].uc++; });
          r += `<div class="lines">${Object.values(agg).sort((a, b) => b.t - a.t).map((a) => `<div${this.qbOpen === a.k ? ' class="on"' : ''}>${N.QBasis ? `<button class="qbn" data-qb="${esc(a.k)}" aria-expanded="${this.qbOpen === a.k}" title="Iš kur šis kiekis? Formulė ir elementai plane">${esc(a.name)}</button>` : `<span>${esc(a.name)}</span>`}<b>${N.fmtT(a.t)}</b><small>${f1(a.q)} ${esc(a.u || '')}${a.src === 'missing' ? ' ' + BDG('noprice', 'trūksta kainos') : a.src !== 'sheet' && a.src !== 'own' ? ' ' + BDG('assume', 'preliminari kaina') + (N.PriceUnc && N.PriceUnc.rangeOf ? ' <span class="mu">' + N.fmtMoney(N.PriceUnc.rangeOf(a.t, 'est').lo) + '–' + N.fmtMoney(N.PriceUnc.rangeOf(a.t, 'est').hi) + '</span>' : '') : a.uc ? ' ' + BDG('unchecked', 'kaina nepatikrinta') : ''}</small></div>${this.qbOpen === a.k && N.QBasis ? N.QBasis.detailHTML(this, a.k) : ''}`).join('')}</div>`;
        }
        return r;
      }).join('') + '</div>';
      const B = this.budgetState ? this.budgetState() : { budget: null };
      h += `<div><h2>Statyba</h2><p class="mu">${B.budget == null ? 'Biudžetas nenustatytas (viršuje – „Biudžetas“).' : (B.left >= 0 ? 'Biudžeto likutis: <b>' + N.fmtMoney(B.left) + '</b>.' : 'Biudžetas viršytas <b>' + N.fmtMoney(-B.left) + '</b>.')}</p>
        <div class="row simbig"><button class="btn acc w big" data-act="gobuild" aria-label="Statyti namą: atidaryti statybų simuliaciją">▶ Statyti</button></div>
        <div class="row"><button class="btn w" data-act="pdf">Atsisiųsti PDF</button></div>
        <div class="row"><button class="btn w" data-act="drawings">Brėžiniai: fasadai, pjūviai, DXF</button></div>
        <div class="row"><button class="btn w" data-act="bom">Medžiagų kiekiai</button><button class="btn w" data-act="xlsx">Sąmata Excel</button></div></div>`;
      return h;
    },
    panelBuild() {
      const p = this.p;
      const sim = p.sim;
      const e = this.est();
      if (!sim || sim.status === 'idle') {
        const S = N.Schedule;
        const start = this.simStartDate();
        const pl = S.plan(e.stages, start, {});
        const end = S.wdDate(start, pl.total);
        const prev = { startDate: start, stages: pl.stages };
        const cf = S.cash(prev);
        const wint = pl.stages.filter((s) => s.winter);
        const fmt = (d) => new Date(d).toLocaleDateString(N.LOCALE, { year: 'numeric', month: 'long', day: 'numeric' });
        const now = new Date();
        const chips = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => {
          const d = new Date(now.getFullYear(), now.getMonth() + k, 1);
          const lab = k === 0 ? 'Dabar' : S.MONTHS[d.getMonth()] + (d.getFullYear() !== now.getFullYear() ? ' ' + String(d.getFullYear()).slice(2) : '');
          return `<button class="btn sm${(this.simMon || 0) === k ? ' pri' : ''}" data-simmon="${k}">${lab}</button>`;
        }).join('');
        // didelis „▶ Statyti“ (kainos.md: N.App.simBuildBtn iš simui.js) – iškart po antrašte
        const big = this.simBuildBtn ? this.simBuildBtn() : '<div class="row simbig"><button class="btn acc w big" data-act="simstart">▶ Statyti</button></div>';
        return `<div><h2>Statybų simuliacija</h2><h3>Pastatykite savo namą</h3><p class="mu">Laikas eina greičiau: viena darbo diena trunka sekundę ar mažiau. Kiekvieno etapo išlaidos rodomos eurais; viršijus biudžetą – įspėjama, statybos nestabdomos.</p></div>
          ${big}
          <div class="row"><button class="btn w" data-act="buildvideo" aria-label="Statybų video: kamera apskrieja namą, statybos eina nuo pirmos iki paskutinės dienos">🎬 Statybų video</button></div>
          <div class="kpi"><div class="hi"><b>${N.fmtT(pl.stages.reduce((a, s) => a + s.cost, 0))}</b><span>visa kaina</span></div><div><b>${pl.total} d. d.</b><span>${N.fmtMonths((end - start) / 864e5 / 30.44)} mėn. kalendoriuje</span></div><div><b>${N.fmtMoney(this.wallet.balance)}</b><span>biudžeto likutis</span></div><div><b>${e.stages.length}</b><span>etapai</span></div></div>
          <div class="f"><span>Statybų pradžia</span><div class="chips">${chips}</div></div>
          <p class="mu">Pradžia ${fmt(start)} → pabaiga apie ${fmt(end)}.</p>
          ${wint.length ? `<div class="warn">Žiema: ${wint.map((s) => esc(s.name.toLowerCase())).join(', ')} – lėčiau (×1,4)${wint.some((s) => s.extra) ? `, šildymas ir priedai betonui +${N.fmtT(wint.reduce((a, s) => a + s.extra, 0))}` : ''}. Pradėkite kovą–gegužę, kad dėžė būtų uždaryta iki šalnų.</div>` : ''}
          <h3>Grafikas</h3>${S.gantt(prev, null)}
          <h3>Mokėjimai pagal mėnesius</h3>${cf.svg}<p class="mu">Daugiausia teks mokėti ${cf.maxLabel} – ${N.fmtT(cf.max)}.</p>
          <label class="f"><span><input type="checkbox" id="f-simev" ${this.simEvents !== false ? 'checked' : ''}> Su netikėtumais (lietus, vėluojantys tiekėjai, kainų pokyčiai)</span></label>
          <div class="note">Kol vyksta statybos, plano keisti negalima. Statybas galima sustabdyti ir atšaukti.</div>`;
      }
      const st = this.simInfo();
      const date = N.Schedule.wdDate(sim.startDate, sim.day);
      let h = `<div><h2>${sim.status === 'done' ? 'Namas pastatytas' : 'Statybos vyksta'}</h2><div class="clock">${Math.floor(sim.day)} diena</div><p class="mu simdate">${date.toLocaleDateString(N.LOCALE, { year: 'numeric', month: 'long', day: 'numeric' })} · išleista ${N.fmtMoney(sim.spent)}</p></div>`;
      if (sim.status !== 'done') {
        h += `<div class="row"><button class="btn ${sim.status === 'running' ? '' : 'acc'}" data-act="simtoggle">${sim.status === 'running' ? 'Pauzė' : 'Tęsti'}</button>${[1, 5, 20].map((s) => `<button class="btn sm${sim.speed === s ? ' pri' : ''}" data-simspeed="${s}">×${s}</button>`).join('')}</div>`;
        if (sim.blocked) h += `<div class="warn">Etapui „${esc(sim.blocked)}“ viršijamas biudžetas.</div>`;
      } else {
        h += `<div class="note">Statybos baigtos per ${N.nplural(Math.ceil(sim.day), 'dieną', 'dienas', 'dienų')}. Pasivaikščiokite po savo namą!</div><div class="row"><button class="btn acc" data-act="walk">Vaikščioti po namą</button></div>`;
      }
      h += `<div class="tl">${st.stages.map((s, i) => {
        const cls = i < st.idx || sim.status === 'done' ? 'done' : i === st.idx ? 'cur' : '';
        const pr = i === st.idx && sim.status !== 'done' ? Math.round(st.prog * 100) : i < st.idx ? 100 : 0;
        return `<div class="st ${cls}" style="--p:${pr}"><span class="d"></span><span>${esc(s.name)}${s.winter ? ' <i class="wn" title="Žiema – lėčiau">❄</i>' : ''}</span><em>${s.days} d. · ${N.fmtMoney(s.cost)}</em>${cls === 'cur' ? `<span class="pg"><b style="width:${pr}%"></b></span>` : ''}</div>`;
      }).join('')}</div>`;
      if (sim.log && sim.log.length) h += `<h3>Statybų žurnalas</h3><div class="slog">${sim.log.slice().reverse().map((l) => `<div><b>${((d) => N.Schedule.MONTHS[d.getMonth()] + ' ' + d.getDate())(N.Schedule.wdDate(sim.startDate, l.day))}</b> ${esc(l.text)}${l.addDays ? ` <em>+${l.addDays} d.</em>` : ''}${l.addCost ? ` <em class="${l.addCost > 0 ? 'neg' : 'pos'}">${l.addCost > 0 ? '+' : '−'}${N.fmtMoney(Math.abs(l.addCost))}</em>` : ''}</div>`).join('')}</div>`;
      if (sim.startDate && sim.stages) h += `<h3>Grafikas</h3><div class="ganttw">${N.Schedule.gantt(sim, sim.day)}</div>`;
      h += `<div class="row"><button class="btn danger sm" data-act="simreset">${sim.status === 'done' ? 'Statyti iš naujo' : 'Atšaukti statybas'}</button></div>`;
      return h;
    },

    /* ---------- Simuliacija ---------- */
    simStartDate() {
      const now = new Date();
      const k = this.simMon || 0;
      return k === 0 ? new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() : new Date(now.getFullYear(), now.getMonth() + k, 1).getTime();
    },
    simStart() {
      const e = this.est();
      const start = this.simStartDate();
      const pl = N.Schedule.plan(e.stages, start, { events: this.simEvents !== false, seed: this.p.id });
      this.p.sim = {
        status: 'running', day: 0, speed: 1, startDate: start, spent: 0, paid: {},
        stages: pl.stages, events: pl.events, log: [],
      };
      this.locked = true;
      this.save();
      this.applyStage();
      this.renderPanel();
      this.renderFloors();
    },
    simInfo() {
      const sim = this.p.sim;
      const stages = sim.stages;
      let acc = 0, idx = stages.length, prog = 1;
      for (let i = 0; i < stages.length; i++) {
        if (sim.day < acc + stages[i].days) { idx = i; prog = (sim.day - acc) / stages[i].days; break; }
        acc += stages[i].days;
      }
      return { stages, idx, prog, total: stages.reduce((s, x) => s + x.days, 0) };
    },
    tick() {
      const p = this.p;
      if (!p || !p.sim || p.sim.status !== 'running') return;
      const sim = p.sim;
      const info = this.simInfo();
      if (info.idx >= info.stages.length) { sim.status = 'done'; this.locked = false; this.save(); this.applyStage(); this.renderPanel(); this.renderFloors(); this.toast('Namas pastatytas!'); return; }
      const cur = info.stages[info.idx];
      if (!sim.paid[cur.key]) {
        this.wallet.spent = (this.wallet.spent || 0) + cur.cost;
        sim.spent += cur.cost;
        sim.paid[cur.key] = true;
        sim.blocked = null;
        N.Store.setWallet(this.wallet);
        this.renderWallet();
      }
      sim.day = Math.min(info.total, sim.day + 0.1 * sim.speed);
      if (sim.events) this.simEvents_(sim);
      this.applyStage();
      if (this.step === 'build') {
        const now = Date.now();
        if (!this._lastPanel || now - this._lastPanel > 400) { this._lastPanel = now; this.simPatch(); }
      }
      if (!this._lastSave || Date.now() - this._lastSave > 5000) { this._lastSave = Date.now(); this.save(); }
    },
    // Netikėtumai: pailgina etapą arba pakeičia jo kainą (jei etapas jau apmokėtas – skirtumas iš piniginės).
    simEvents_(sim) {
      for (const ev of sim.events) {
        if (ev.done || sim.day < ev.day) continue;
        ev.done = true;
        const st = sim.stages.find((s) => s.key === ev.stage);
        if (!st) continue;
        if (ev.addDays) st.days += ev.addDays;
        if (ev.addCost) {
          st.cost += ev.addCost;
          if (sim.paid[st.key]) {
            this.wallet.spent = (this.wallet.spent || 0) + ev.addCost;
            sim.spent += ev.addCost;
            N.Store.setWallet(this.wallet);
            this.renderWallet();
          }
        }
        (sim.log = sim.log || []).push({ day: ev.day, text: ev.text, addDays: ev.addDays, addCost: ev.addCost });
        this._simSig = null;
        this.toast(ev.text + (ev.addDays ? ' (+' + ev.addDays + ' d.)' : '') + (ev.addCost ? ' (' + (ev.addCost > 0 ? '+' : '−') + N.fmtMoney(Math.abs(ev.addCost)) + ')' : ''));
      }
    },
    // Atnaujina tik kintančias reikšmes, kad mygtukai nebūtų perpiešiami po pele.
    simPatch() {
      const sim = this.p.sim;
      const st = this.simInfo();
      const sig = [sim.status, st.idx, sim.blocked || '', sim.speed].join('|');
      const root = document.getElementById('panel');
      const clock = root && root.querySelector('.clock');
      if (sig !== this._simSig || !clock) { this._simSig = sig; return this.renderPanel(); }
      clock.textContent = Math.floor(sim.day) + ' diena';
      const date = N.Schedule.wdDate(sim.startDate, sim.day);
      const d = root.querySelector('.simdate');
      const gw = root.querySelector('.ganttw');
      if (gw && Math.floor(sim.day) !== this._gDay) { this._gDay = Math.floor(sim.day); gw.innerHTML = N.Schedule.gantt(sim, sim.day); }
      if (d) d.textContent = date.toLocaleDateString(N.LOCALE, { year: 'numeric', month: 'long', day: 'numeric' }) + ' · išleista ' + N.fmtMoney(sim.spent);
      const pr = Math.round(st.prog * 100);
      const cur = root.querySelector('.tl .st.cur');
      if (cur) { cur.style.setProperty('--p', pr); const b = cur.querySelector('.pg b'); if (b) b.style.width = pr + '%'; }
    },
    applyStage() {
      if (!this.v3) return;
      const sim = this.p.sim;
      if (this.step !== 'build' || !sim || sim.status === 'idle' || sim.status === 'done') {
        if (this.step === 'build' && (!sim || sim.status === 'idle')) this.v3.setStage({ done: new Set(), cur: null });
        else this.v3.setStage(null);
        return;
      }
      const info = this.simInfo();
      const done = new Set();
      info.stages.forEach((s, i) => { if (i < info.idx) N.stageKeys(this.p, s.key).forEach((k) => done.add(k)); });
      let cur = null;
      const s = info.stages[info.idx];
      if (s) {
        const keys = N.stageKeys(this.p, s.key);
        const k = Math.min(keys.length - 1, Math.floor(info.prog * keys.length));
        keys.slice(0, k).forEach((x) => done.add(x));
        cur = { key: keys[k], progress: info.prog * keys.length - k };
      }
      this.v3.setStage({ done, cur });
    },
    simReset() {
      const sim = this.p.sim;
      const msg = sim && sim.status === 'done' ? 'Simuliacija bus pradėta iš naujo – pastatytas namas dings iš simuliacijos.' : 'Simuliacija bus sustabdyta.';
      this.dialog(`<h2>${sim && sim.status === 'done' ? 'Statyti iš naujo?' : 'Atšaukti statybas?'}</h2><p class="mu">${msg}</p><div class="row"><button class="btn danger" value="yes">Taip</button><button class="btn" value="no">Ne</button></div>`, (v) => {
        if (v !== 'yes') return;
        this.p.sim = null;
        this.locked = false;
        this.save();
        this.applyStage();
        this.renderAll();
      });
    },
    lockedToast() { if (this.viewOnly) return this.toast('Peržiūros režimas: modelio keisti negalima, galima rašyti pastabas (meniu → Pastabos ir klausimai).'); this.toast('Vyksta statybos: planas užrakintas. Atšaukite statybas 5 žingsnyje, jei norite keisti.'); },

    /* ---------- Vaikščiojimas ---------- */
    /** E2: kameros tipas – 'top' (iš viršaus), 'third' (trečiu asmeniu), 'first' (pirmu asmeniu); w – [x, y] figūrėlei (neprivaloma). */
    setCamType(t, w) {
      if (!this.v3) return;
      if (t === 'top') { if (this.walking) this.stopWalk(); else this.v3.setCamType('top'); }
      else if (!this.walking || w) this.startWalkAt(w || null, t);
      else this.v3.setCamType(t);
      if (N.Shell && N.Shell.renderCam) N.Shell.renderCam();
    },
    startWalkAt(w, type) {
      if (!this.v3) return;
      // kritikas 4 (6): pažymėtas šio aukšto kambarys (pvz. garažas) – figūrėlė pradeda jo viduje, žiūrėdama į centrą (ne ten, kur stovėjo)
      const selR = !w && this.sel && this.sel.kind === 'room' ? this.p.rooms.find((r) => r.id === this.sel.id && r.level === this.level && !N.isOutdoor(r)) : null;
      const resume = !w && !this.walking && !selR;
      this.walking = true;
      if (this.sel) this.select(null); // J7: ėjimo režime žymėjimas (mėlynos grindys, matmenys) nuimamas
      $('#main').classList.add('walk', 'big');
      this.v3.setUserHeight(N.clamp(this.p.settings.userHeight || 180, 100, 230));
      if (this.p.settings.figColor && this.v3.setFigColor) this.v3.setFigColor(this.p.settings.figColor);
      type = type || (this.v3.camType !== 'top' ? this.v3.camType : 'first');
      if (w || !resume) { this.v3.camType = type; this.v3.setMode('walk'); this.v3.walkStart(w ? w[0] : undefined, w ? w[1] : undefined, this.level, selR ? selR.id : undefined); }
      else this.v3.setCamType(type); // E2: figūrėlė tęsia ten, kur stovėjo (tame pačiame aukšte), perėjimas sklandus
      this._walkUI();
    },
    /** Vaikščiojimo (pirmu ar trečiu asmeniu) sąsaja: 3D per visą puslapį, planas – minižemėlapis, užuomina. */
    _walkUI() {
      this.walking = true;
      $('#main').classList.add('walk', 'big');
      if (N.Shell && N.Shell.renderCam) N.Shell.renderCam();
      if (N.Shell) N.Shell.renderWhere(); // E1.5: vaikštant – kur stovi figūrėlė (Lauke / Viduje · aukštas · kambarys)
      const hint = $('#v3hint');
      hint.textContent = N.t ? N.t('Spustelėkite grindis – eiti ten; W A S D – eiti (Shift – bėgti), pradėjus eiti pelė suka kamerą; E – durys; Esc – atlaisvinti pelę / baigti') : 'Spustelėkite grindis – eiti ten; W A S D – eiti (Shift – bėgti), pradėjus eiti pelė suka kamerą; E – durys; Esc – atlaisvinti pelę / baigti';
      // kritikas 3 (2): tuščias rūsys / aukštas – paaiškinimas vietoje „spustelėkite grindis“ (grindų dar nėra)
      const wl = this.v3.walk && this.v3.walk.level != null ? this.v3.walk.level : this.level;
      if (!this.p.rooms.some((r) => r.level === wl && !N.isOutdoor(r))) hint.textContent = (N.t ? N.t('{l} dar tuščias – nubraižykite patalpą plane (įrankis „Kambarys“), tada čia atsiras grindys ir sienos. W A S D – eiti, Esc – baigti', { l: N.levelName(wl) }) : N.levelName(wl) + ' dar tuščias – nubraižykite patalpą plane (įrankis „Kambarys“), tada čia atsiras grindys ir sienos. W A S D – eiti, Esc – baigti');
      hint.hidden = false;
      setTimeout(() => (hint.hidden = true), 6000);
      setTimeout(() => { this.v3.resize(); this.plan.fit(); }, 60);
    },
    /** J6: vaikštant paspaudus mini planą – figūrėlė nueina ten (tame pačiame aukšte, jei pasiekiama), kitaip – persikelia. */
    walkToPlan(pt, li) {
      const v = this.v3;
      if (!v || !v.walk || !pt) return;
      const w = v.walk;
      if (li == null) li = w.level;
      const same = li === w.level;
      const path = same ? v.walkTo(pt[0], pt[1]) : null;
      const reach = path && path.length && N.G.dist(path[path.length - 1], pt) < 60 && (path.length > 1 || v._clearPath([w.x, w.y], pt, li, 24));
      if (!reach) v.walkStart(pt[0], pt[1], li);
    },
    stopWalk() {
      this.walking = false;
      $('#main').classList.remove('walk');
      $('#main').classList.toggle('big', this.step === 'build' || this.big === true);
      if (this.v3) this.v3.setCamType('top');
      if (N.Shell && N.Shell.renderCam) N.Shell.renderCam();
      $('#v3hint').hidden = true;
      this.plan.walker = null;
      if (N.Shell) N.Shell.renderWhere();
      setTimeout(() => { if (this.v3) this.v3.resize(); this.plan.fit(); }, 60);
    },
    onWalk(x, y, level, yaw) {
      if (level !== this.level) { this.level = level; this.renderFloors(); }
      this.plan.walker = { x, y, level, yaw };
      this.plan.renderSoon();
      if (N.Shell) N.Shell.onWalk();
    },

    /* ---------- Piniginė ---------- */
    renderWallet() { $('#bal').textContent = N.fmtTer(this.wallet.balance); },
    /** Kritikas 2: tereriai – pirmą kartą paspaudus trumpas paaiškinimas šalia piniginės, vėliau – piniginės langas. */
    walletClick() {
      if (this._terPop) return this.walletPop(false);
      const seen = N.LS ? N.LS.get('nk-ter-seen') : null;
      if (!seen) { if (N.LS) N.LS.set('nk-ter-seen', 1); return this.walletPop(true); }
      this.walletDialog();
    },
    walletPop(on) {
      if (this._terPop) { this._terPop.remove(); this._terPop = null; }
      if (!on) return;
      const T = (s) => (N.t ? N.t(s) : s), b = $('#wallet'), d = document.createElement('div');
      d.id = 'terPop'; d.className = 'card hpop'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', T('Biudžetas'));
      d.innerHTML = `<p><b>${esc(T('Biudžetas'))}</b> – ${esc(T('simuliacijos išlaidos eurais; tikroji kaina – juostelėje „Kaina“.'))}</p><div class="row"><button type="button" class="btn sm pri" data-terok="1">${esc(T('Supratau'))}</button><button type="button" class="btn sm" data-termore="1">${esc(T('Piniginė'))}</button></div>`;
      document.body.appendChild(d);
      const r = b.getBoundingClientRect();
      d.style.top = Math.round(r.bottom + 8) + 'px';
      d.style.left = Math.round(Math.max(8, Math.min(innerWidth - d.offsetWidth - 8, r.left + r.width / 2 - d.offsetWidth / 2))) + 'px';
      d.addEventListener('click', (e) => { const x = e.target.closest('button'); if (!x) return; this.walletPop(false); if (x.dataset.termore) this.walletDialog(); });
      this._terPop = d;
      const ok = d.querySelector('[data-terok]'); if (ok) ok.focus();
    },
    walletDialog() {
      this.dialog(`<h2>Biudžetas</h2><p>Likutis: <b>${N.fmtTer(this.wallet.balance)}</b>. Išleista simuliacijoje: ${N.fmtTer(this.wallet.spent || 0)}.</p>
        <p class="mu">Simuliacijos išlaidos rodomos eurais; tikroji kaina – juostelėje „Kaina“.</p>
        
        <div class="row"><button class="btn pri" value="ok" disabled>Pirkti 1 000 000 T už 10 €</button><button class="btn" value="ok">Uždaryti</button></div>`);
    },

    /* ---------- Plano nuotrauka ---------- */
    loadBg() {
      this.plan.bg = null;
      try { const b = N.LS.get('nk-bg-' + this.p.id); if (b) this.plan.bg = b; } catch (e) { /* fono paveikslas neprivalomas; N.LS pats grąžina false/null, kai localStorage pilnas ar nepasiekiamas */ }
    },
    traceImage(file) {
      const name = (file.name || '').toLowerCase();
      if (name.endsWith('.dxf')) return this.traceDXF(file);
      if (file.type === 'application/pdf' || name.endsWith('.pdf')) return this.tracePDF(file);
      const rd = new FileReader();
      rd.onload = () => {
        const img = new Image();
        img.onload = () => {
          // sumažiname iki 2000 px, kad tilptų saugykloje
          const k = Math.min(1, 2000 / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          const url = c.toDataURL('image/jpeg', 0.82);
          this.plan.bg = { url, x: 0, y: 0, w: c.width, h: c.height, cmPerPx: 1500 / c.width, opacity: 0.5, level: this.level };
          N.LS.set('nk-bg-' + this.p.id, this.plan.bg);
          this.renderEmpty();
          this.plan.fit();
          this.setTool('calib');
          this.toast('Spustelėkite du fono taškus, tarp kurių atstumą žinote (pvz., matmens galus).');
        };
        img.src = rd.result;
      };
      rd.readAsDataURL(file);
    },
    setBg(bg, calib) {
      this.plan.bg = bg;
      try { N.LS.set('nk-bg-' + this.p.id, bg); } catch (e) { /* fono paveikslas neprivalomas; N.LS pats grąžina false/null, kai localStorage pilnas ar nepasiekiamas */ }
      this.renderEmpty();
      this.plan.fit();
      this.renderPanel();
      if (calib) { this.setTool('calib'); this.toast('Spustelėkite du fono taškus, tarp kurių atstumą žinote (pvz., matmens galus).'); }
    },
    loadScript(src, test) {
      this._scripts = this._scripts || {};
      if (test()) return Promise.resolve();
      return (this._scripts[src] = this._scripts[src] || new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = src; s.onload = res; s.onerror = () => rej(new Error('Nepavyko įkelti ' + src));
        document.head.appendChild(s);
      }));
    },
    async tracePDF(file, pageNo) {
      try {
        this.toast('Atidaromas PDF…');
        await this.loadScript('vendor/pdf.min.js', () => window.pdfjsLib);
        const lib = window.pdfjsLib;
        lib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
        const data = new Uint8Array(await file.arrayBuffer());
        const pdf = await lib.getDocument({ data, isEvalSupported: false }).promise;
        if (!pageNo && pdf.numPages > 1) {
          return this.dialog(`<h2>Kurį puslapį naudoti?</h2><p class="mu">PDF turi ${pdf.numPages} psl. Pasirinkite tą, kuriame yra aukšto planas.</p><label class="f">Puslapis<input id="d-pg" type="number" min="1" max="${pdf.numPages}" value="1" autofocus></label>
            <div class="row"><button class="btn pri" value="ok">Įkelti</button><button class="btn" value="no">Atšaukti</button></div>`, (v, f) => {
            if (v === 'ok') this.tracePDF(file, N.clamp(Math.round(+f.querySelector('#d-pg').value || 1), 1, pdf.numPages));
          });
        }
        const page = await pdf.getPage(pageNo || 1);
        const v1 = page.getViewport({ scale: 1 });
        const k = Math.min(4, 2400 / Math.max(v1.width, v1.height));
        const vp = page.getViewport({ scale: k });
        const c = document.createElement('canvas');
        c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        const x = c.getContext('2d');
        x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        await page.render({ canvasContext: x, viewport: vp }).promise;
        // PDF taškas = 1/72 colio. Jei brėžinys 1:100, 1 pt popieriuje = 0,03528 cm × 100.
        const cmPerPx = (2.54 / 72 / k) * 100;
        this.setBg({ url: c.toDataURL('image/jpeg', 0.85), x: 0, y: 0, w: c.width, h: c.height, cmPerPx, opacity: 0.5, level: this.level, src: 'pdf' }, true);
        this.toast('PDF įkeltas kaip 1:100. Patikslinkite mastelį: spustelėkite du taškus, tarp kurių atstumą žinote.');
      } catch (e) {
        console.warn(e);
        this.toast('Nepavyko atidaryti PDF: ' + (e.message || e));
      }
    },
    async traceDXF(file) {
      try {
        const txt = await file.text();
        const d = N.parseDXF(txt);
        if (!d.count) return this.toast('DXF faile neradau linijų (palaikomos LINE, POLYLINE, LWPOLYLINE, CIRCLE, ARC, TEXT).');
        const pad = Math.max(d.w, d.h) * 0.02;
        const W = d.w + 2 * pad, H = d.h + 2 * pad;
        const sw = Math.max(W, H) / 800;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${d.x0 - pad} ${-d.y1 - pad} ${W} ${H}" width="${W}" height="${H}"><g fill="none" stroke="#1b1d22" stroke-width="${sw}" stroke-linecap="round">${d.svg}</g></svg>`;
        const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        const u = d.cmPerUnit;
        this.setBg({ url, x: 0, y: 0, w: W, h: H, cmPerPx: u, opacity: 0.6, level: this.level, src: 'dxf', segs: d.segs, vx: d.x0 - pad, vy: -d.y1 - pad }, false);
        this.setTool('room');
        this.toast(`DXF įkeltas: ${N.nplural(d.count, 'elementas', 'elementai', 'elementų')}, mastelis paimtas iš failo (${d.unitName}). Perpieškite kambarius ant jo.`);
      } catch (e) {
        console.warn(e);
        this.toast('Nepavyko perskaityti DXF: ' + (e.message || e));
      }
    },
    calibrate(a, b) {
      const meas = G.dist(a, b);
      this.dialog(`<h2>Nustatyti mastelį</h2><p class="mu">${N.t('Koks tikrasis atstumas tarp pažymėtų taškų? Dabar fone jis yra {n} m.', { n: N.fmtN(meas / 100, 2) })}</p><label class="f">Tikrasis ilgis, m<input id="d-len" type="text" inputmode="decimal" value="${(Math.round(meas) / 100).toFixed(2).replace('.', ',')}" autofocus></label>
        <div class="row"><button class="btn pri" value="ok">Nustatyti</button><button class="btn" value="no">Atšaukti</button></div>`, (v, f) => {
        if (v !== 'ok') return;
        // priimama „10“, „10,00“, „10.00 m“, „1000 cm“, „10000 mm“
        const raw = String(f.querySelector('#d-len').value || '').trim().toLowerCase().replace(/\s+/g, '').replace(',', '.');
        const num = parseFloat(raw);
        const real = !(num > 0) ? NaN : /mm$/.test(raw) ? num / 10 : /cm$/.test(raw) ? num : num * 100;
        if (!(real > 0)) return;
        const k = real / meas;
        const bg = this.plan.bg;
        bg.x = a[0] - (a[0] - bg.x) * k; bg.y = a[1] - (a[1] - bg.y) * k;
        bg.cmPerPx *= k;
        N.LS.set('nk-bg-' + this.p.id, bg);
        this.setTool('room');
        this.plan.fit();
        this.toast(N.t('Mastelis nustatytas (×{n}). Dabar perpieškite kambarius ant fono.', { n: N.fmtN(k, 3) }));
      });
    },

    /* ---------- Pradžios ekranas ---------- */
    // where === 'templates': iškart parodomas šablonų sąrašas (T9 – „Rinktis paruoštą namą“); 'projects' – „Mano projektai“;
    // kitaip – E1.3 ramus pradžios ekranas (ui-start.js: šablonas / tuščias lapas / versija), vaizdas – #start[data-view]
    showStart(on, where) {
      $('#start').hidden = !on;
      if (!on) return;
      this.startView = where === 'templates' || where === 'projects' ? where : 'home';
      // „Mano projektai“ iš paskyros atnaujinami tik atidarant pradžios ekraną ir ne dažniau kaip kas 60 s (kitų įrenginių pakeitimai)
      if (N.Store && N.Store.mode === 'cloud' && N.Store.listAge && N.Store.listAge() > 60000 && N.Store.listAge() !== Infinity) N.Store.list(true).then(() => { if (!$('#start').hidden) this.renderStart(); }, () => {});
      $('#start').dataset.view = this.startView;
      $('#start').scrollTop = 0;
      const pr = this.renderStart();
      if (where === 'templates' && !N.UIStart) Promise.resolve(pr).then(() => { const h = $('#st-tpl'); if (h) h.scrollIntoView({ block: 'start' }); }); // E1.3: šablonų vaizdas prasideda „Atgal į pradžią“ ir antrašte
    },
    /** Vieno bazinio šablono duomenys kortelei ir atitikimui: projektas t._p, statistika t._s (plotas, kaina, stogas, garažas). */
    tplStats(t) {
      const TP = N.TplPlus;
      try {
        if (!t._p) t._p = N.normalize(t.build());
        if (!t._s) {
          const st = N.templateStats(t._p);
          st.flat = ['flat', 'terrace', 'green'].includes(t._p.roof.type);
          st.basement = t._p.rooms.some((r) => r.level < 0);
          st.garage = t._p.rooms.some((r) => r.type === 'garage');
          t._s = st;
        }
        // kaina (sąmata ~0,1–0,2 s šablonui) – tik kai reikia biudžeto filtrui; kitaip skaičiuojama fone po pradžios ekrano (tplPricesSoon)
        if (t._s.total == null && TP) t._s.total = TP.price(t.id, 'keep'); // iš anksto apskaičiuota (p-sablonai-kainos.js)
        if (t._s.total == null && (this.wiz || {}).budget) t._s.total = TP ? TP.computePrice(t, 'keep') : N.estimate(t._p).total;
      } catch (e) { console.warn(t.id, e); }
    },
    async renderStart() {
      const el = $('#start');
      const TP = N.TplPlus, PLUS = N.TEMPLATES_PLUS || []; // E5: papildomi šablonai (p-sablonai.js) – kuriami tik atidarant
      const tags = ['visi', 'su garažu', ...new Set((N.TEMPLATES || []).concat(PLUS).flatMap((t) => t.tags || []).filter((x) => x !== 'su garažu'))];
      const ft = this.tplTag || 'visi';
      const wz = (this.wiz = this.wiz || { bed: 0, floors: 'any', budget: 0, roof: 'any', garage: false });
      const wizOn = wz.bed || wz.floors !== 'any' || wz.budget || wz.roof !== 'any' || wz.garage;
      // FABLE-A (krovimas): pirmą kartą rodant pradžios vaizdą („home“) šablonų kortelės nekuriamos (29 bazinių šablonų t.build() –
      // ~0,3 s, lėtame kompiuteryje > 1 s iki pirmo vaizdo); jos sukuriamos iškart po pirmo nupiešto kadro (žr. funkcijos pabaigą)
      const light = this.startView === 'home' && !this._tplReady && !wizOn;
      // šablonų duomenys atitikimui: plotas, kaina, stogas, garažas
      if (!light) { (N.TEMPLATES || []).forEach((t) => this.tplStats(t)); if (TP) PLUS.forEach((t) => TP.statsOf(t)); }
      // filtras „su garažu“ – pagal patalpas (ne tik žymą), kad nepraleistų šablonų su garažu sparne
      let tpls = light ? [] : (N.TEMPLATES || []).concat(PLUS).filter((t) => ft === 'visi' || (ft === 'su garažu' ? !!(t._s && t._s.garage) : (t.tags || []).includes(ft)));
      const fit = (t) => {
        const s = t._s; if (!s) return -99;
        let sc = 0;
        if (wz.bed) sc -= Math.abs(s.bedrooms - wz.bed) * 3 + (s.bedrooms < wz.bed ? 2 : 0);
        if (wz.floors === '1' && s.floors - (s.basement ? 1 : 0) > 1) sc -= 6;
        if (wz.floors === '2' && s.floors - (s.basement ? 1 : 0) < 2) sc -= 6;
        if (wz.floors === 'basement' && !s.basement) sc -= 6;
        if (wz.budget && s.total != null) { const over = s.total / wz.budget - 1; if (over > 0) sc -= 4 + over * 20; else sc -= Math.max(0, -over - 0.35) * 6; }
        if (wz.roof === 'flat' && !s.flat) sc -= 4;
        if (wz.roof === 'pitched' && s.flat) sc -= 4;
        if (wz.garage && !s.garage) sc -= 4;
        return sc;
      };
      const tplAll = tpls.length;
      if (TP) tpls = TP.filter(tpls, this.tplF); // E5: aukštai × rūsiai × miegamieji
      this._tplShown = tpls.length;
      if (wizOn) tpls = tpls.map((t) => ((t._fit = fit(t)), t)).sort((a, b) => b._fit - a._fit);
      // generuoti variantai pagal norus
      let gcards = '';
      if (wizOn && N.genHouse) {
        const key = JSON.stringify(wz);
        if (!this._gen || this._gen.key !== key) {
          const list = [];
          N.GEN_VARIANTS.forEach((v) => { try { list.push(N.genHouse(wz, v)); } catch (e) { console.warn('gen', v, e); } });
          this._gen = { key, list };
        }
        gcards = this._gen.list.map((g, i) => {
          const st = N.templateStats(g.p);
          return `<button class="tc gen" data-gen="${i}"><div class="tv">${g.over ? `<span class="tf">Viršija biudžetą ~${N.fmtT(Math.ceil((g.total - wz.budget) / 1000) * 1000)}</span>` : '<span class="tf ok">Sukurta jums</span>'}${N.thumbSVG(g.p, 0)}</div><div class="tb"><b>${esc(g.name)}</b><span class="tp">~${N.fmtT(Math.round(g.total / 1000) * 1000)}</span><p>${f1(st.area)} m² · ${st.floors} aukšt. · ${st.bedrooms} miegam.<br>${esc(g.note)}</p></div></button>`;
        }).join('');
      }
      let projects = [];
      // FABLE-A (krovimas paskelbtame artefakte): pradžios ekranas nelaukia paskyros saugyklos – piešiamas su paskutiniu žinomu projektų
      // sąrašu (N.Store.peek), o paskyros sąrašas perskaitomas vieną kartą fone ir tada perpiešiama; žymos ir filtrai į saugyklą nesikreipia
      try {
        if (N.Store.ready) {
          const known = N.Store.peek ? N.Store.peek() : null;
          if (known) projects = known;
          else if (N.Store.peek) { projects = N.Store.localList(); if (!this._plWait) { this._plWait = true; const again = () => { this._plWait = false; if (!$('#start').hidden) this.renderStart(); }; N.Store.list().then(again, () => { this._plWait = false; }); } }
          else projects = await N.Store.list();
        }
      } catch (e) { N.reportError('app.projektuSarasas', e); }
      this._projects = projects;
      const pcards = projects.map((pr) => {
        let thumb = '';
        try { const pj = pr.json ? JSON.parse(pr.json) : N.LS.get('nk-p-' + pr.id); if (pj) thumb = N.thumbSVG(N.normalize(pj), 0); } catch (e) { /* kortelės miniatiūra neprivaloma – sugadintas įrašas rodomas be jos */ }
        return `<div class="tc"><button class="tc" style="border:0;border-radius:0" data-open="${pr.id}"><div class="tv">${thumb}</div><div class="tb"><b>${esc(pr.name || 'Be pavadinimo')}</b><p>Keista ${new Date(pr.updated).toLocaleDateString(N.LOCALE)}</p></div></button><button class="del" data-delp="${pr.id}">Ištrinti</button></div>`;
      }).join('');
      const tcards = tpls.map((t) => {
        if (t.plus && TP) return TP.card(t, wizOn, this.tplFurn);
        let thumb = '', st = '';
        try {
          if (!t._p) t._p = N.normalize(t.build());
          const th3 = N.Photo && N.Photo.thumb3d ? N.Photo.thumb3d(t.id) : null; // 3D vaizdas, jei šablonas jau atidarytas
          thumb = th3 ? `<img class="th3" src="${th3}" alt="">` : TP && TP.hasThumb(t.id) ? TP.thumbImg(t.id) : N.thumbSVG(t._p, 0);
          const s = N.templateStats ? N.templateStats(t._p) : null;
          if (s) st = `${f1(s.area)} m² · ${s.floors} aukšt. · ${s.bedrooms} miegam.`;
        } catch (e) { console.warn(t.id, e); }
        const price = TP ? TP.priceSpan(t.id, this.tplFurn) : t._s && t._s.total != null ? `<span class="tp">~${N.fmtT(Math.round(t._s.total / 1000) * 1000)}</span>` : '<span class="tp" data-tpp></span>';
        const badge = wizOn ? (t._fit >= -1 ? '<span class="tf ok">Tinka</span>' : t._fit >= -5 ? '<span class="tf">Beveik tinka</span>' : '') : '';
        return `<button class="tc${wizOn && t._fit < -5 ? ' dim' : ''}" data-tpl="${t.id}"><div class="tv">${badge}${thumb}</div><div class="tb"><b>${esc(t.name)}</b>${price}<p>${esc(st)}${t.desc ? '<br>' + esc(t.desc) : ''}</p><div class="tags">${(t.tags || []).slice(0, 4).map((x) => `<span>${esc(x)}</span>`).join('')}</div></div></button>`;
      }).join('');
      const US = N.UIStart; // E1.3: ramus pradžios ekranas (ui-start.js); be jo – senoji antraštė
      el.innerHTML = US ? US.home(this, projects) + `<div class="sb us-chooser"><div class="in">${US.bar(this)}${projects.length ? `<section class="us-sp"><h2>Mano projektai</h2><div class="tg">${pcards}</div></section>` : ''}
        <section class="us-st">${this.startTplHTML(tags, ft, wz, wizOn, gcards, tcards, tplAll)}</section></div></div>` : `<div class="sh"><div class="in"><h1>Susikurkite savo namą</h1><p>Nusibraižykite planą arba pradėkite nuo šablono. 3D vaizdą matysite iš karto, galėsite vaikščioti po namą, rinktis apdailą ir matyti kainą.</p>
        <div class="row"><button class="btn acc" data-act="newblank">Tuščias projektas</button><button class="btn ghost" data-act="newtrace">Perpiešti savo plano nuotrauką</button>${this.p ? '<button class="btn ghost" data-act="closestart">Grįžti į projektą</button>' : ''}</div></div></div>
        <div class="sb"><div class="in">${projects.length ? `<h2>Mano projektai</h2><div class="tg">${pcards}</div>` : ''}
        ${this.startTplHTML(tags, ft, wz, wizOn, gcards, tcards, tplAll)}</div></div>`;
      if (light) { // kortelės – po pirmo kadro (requestAnimationFrame fone neveikia – atsarginis laikmatis)
        if (!this._tplSoon) {
          // e1228 (krovimas): šablonai ruošiami po vieną (~20 ms), kad pradžios mygtukai iškart reaguotų; kortelės – kai visi paruošti
          const TS = N.TEMPLATES || [], full = () => { if (this._tplReady) return; this._tplReady = true; this.renderStart(); };
          let k = 0;
          const step = () => {
            if (this._tplReady) return;
            const t0 = performance.now();
            while (k < TS.length && performance.now() - t0 < 12) this.tplStats(TS[k++]);
            if (k < TS.length) setTimeout(step, 4); else full();
          };
          this._tplSoon = true;
          this.afterPaint(() => setTimeout(step, 0));
        }
        return;
      }
      this._tplReady = true;
      this.tplPricesSoon();
    },
    /** Šablonų pasirinkimo dalis (antraštė, „Padėsime išsirinkti“, filtrai, kortelės) – bendra senajam ir E1.3 pradžios ekranui. */
    startTplHTML(tags, ft, wz, wizOn, gcards, tcards, tplAll) {
      return `<h2 id="st-tpl">Šablonai</h2>
        <details class="wiz card"${wizOn || this._wizOpen ? ' open' : ''}><summary><b>Padėsime išsirinkti</b><span class="mu">Pasirinkite, kas svarbu – tinkamiausi namai atsidurs pirmi.</span></summary>
          <div class="wq"><span>Miegamieji</span>${[0, 1, 2, 3, 4, 5].map((n) => `<button class="chip${wz.bed === n ? ' on' : ''}" data-wz="bed:${n}">${n ? (n === 5 ? '5+' : n) : 'Nesvarbu'}</button>`).join('')}</div>
          <div class="wq"><span>Aukštai</span>${[['any', 'Nesvarbu'], ['1', 'Vieno aukšto'], ['2', 'Dviejų aukštų'], ['basement', 'Su rūsiu']].map(([k, n]) => `<button class="chip${wz.floors === k ? ' on' : ''}" data-wz="floors:${k}">${n}</button>`).join('')}</div>
          <div class="wq"><span>Stogas</span>${[['any', 'Nesvarbu'], ['pitched', 'Šlaitinis'], ['flat', 'Plokščias']].map(([k, n]) => `<button class="chip${wz.roof === k ? ' on' : ''}" data-wz="roof:${k}">${n}</button>`).join('')}</div>
          <div class="wq"><span>Garažas</span><button class="chip${!wz.garage ? ' on' : ''}" data-wz="garage:0">Nesvarbu</button><button class="chip${wz.garage ? ' on' : ''}" data-wz="garage:1">Reikia garažo</button></div>
          <div class="wq"><span>Biudžetas</span>${[0, 120000, 180000, 250000, 350000, 500000].map((n) => `<button class="chip${wz.budget === n ? ' on' : ''}" data-wz="budget:${n}">${n ? 'iki ' + N.fmtT(n) : 'Nesvarbu'}</button>`).join('')}</div>
          ${wizOn ? '<div><button class="btn sm ghost" data-wz="reset:1">Išvalyti</button></div>' : ''}</details>
        ${gcards ? `<h3 class="gh">Sukurta pagal jūsų norus</h3><div class="tg">${gcards}</div><h3 class="gh">Panašūs šablonai</h3>` : ''}
        ${N.TplPlus ? N.TplPlus.filterHTML(this, this._tplShown || 0, tplAll || 0) : ''}
        <div class="flt">${tags.map((t) => `<button class="chip${t === ft ? ' on' : ''}" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}</div>
        <div class="tg" data-tpls style="margin-top:12px">${tcards || '<p class="mu">Šablonai kraunasi…</p>'}</div>`;
    },
    /** Šablonų kainos fone: po vieną šabloną per žingsnį, kad pradžios ekranas nebūtų užblokuotas (greitis-sablonas). */
    tplPricesSoon() {
      if (N.TplPlus && N.TplPlus.pricesSoon) return N.TplPlus.pricesSoon(this); // E5: iš anksto apskaičiuotos + tingiai fone (requestIdleCallback)
      clearTimeout(this._tplPT);
      const next = () => {
        if ($('#start').hidden) return; // projektas atidarytas – baigsime kitą kartą parodžius pradžios ekraną
        const t = (N.TEMPLATES || []).find((x) => x._p && x._s && x._s.total == null);
        if (!t) return;
        try { t._s.total = N.estimate(t._p).total; } catch (e) { t._s.total = 0; }
        const sp = document.querySelector(`#start [data-tpl="${t.id}"] .tp`);
        if (sp && t._s.total) sp.textContent = '~' + N.fmtT(Math.round(t._s.total / 1000) * 1000);
        this._tplPT = setTimeout(next, 0);
      };
      this._tplPT = setTimeout(next, 0);
    },
    newFromTemplate(id, opt) {
      const t = (N.TEMPLATES || []).find((x) => x.id === id) || (N.TplPlus && N.TplPlus.find(id));
      if (!t) return;
      const p = N.normalize(t.build());
      if (N.TplPlus && N.TplPlus.slopeFor) N.TplPlus.slopeFor(p, t); // KRITIKAS S15: „šlaito“ šablonai – su šlaitu
      const bare = (opt && opt.furn ? opt.furn : this.tplFurn) === 'off'; // E5: „Nuimti baldus“ – lieka durys, langai, laiptai, santechnika
      if (bare && N.TplPlus) N.TplPlus.stripFurniture(p);
      else if (N.furnCheckFix) { N.furnCheckFix(p, { any: true }); if (N.TplPlus && N.TplPlus.afterFurn) N.TplPlus.afterFurn(p, t.id); } // šablono baldai: praėjimai, durys, priėjimas (N.FurnCheck); K3/B2: mansardos baldai po lubomis
      p.id = N.uid('p');
      p.created = Date.now();
      this.setProject(p, true);
      Promise.resolve().then(() => { if (this.p && this.p.id === p.id) this.hist.reset(this.p); }); // kitų sričių pataisos po atidarymo (baldai, šviestuvai, kolonos) – pradinės būsenos dalis: „Atšaukti“ grąžina būtent ją (kaina ta pati)
      this.showStart(false);
      this.toast('Šablonas „' + t.name + '“ atidarytas' + (bare ? ' be baldų' : '') + '. Keiskite viską, kaip norite.');
    },

    /* ---------- Dialogai, pranešimai ---------- */
    /** Apatinė užuomina: žymėjimo įrankio – trumpam, piešimo – kol įrankis aktyvus. */
    setHint(txt, brief) {
      const h = $('#hint');
      h.textContent = txt;
      h.classList.remove('fade');
      clearTimeout(this._ht);
      if (brief && txt) this._ht = setTimeout(() => h.classList.add('fade'), 6000);
    },
    /* ---------- Versijų istorija ---------- */
    async versionsDialog() {
      const p = this.p;
      let list = [];
      try { list = await N.Store.listVersions(p.id); } catch (e) { console.warn(e); }
      const fmt = (t) => new Date(t).toLocaleString(N.LOCALE, { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
      const rows = list.map((v) => `<div class="vr"><div><b>${esc(v.label || (v.auto ? 'Automatinė kopija' : 'Versija'))}</b><span class="mu">${fmt(v.at)}${v.area ? ' · ' + f1(v.area) + ' m²' : ''}</span></div><span class="row" style="margin:0;gap:6px"><button class="btn sm" value="c:${esc(v.id)}">Palyginti</button><button class="btn sm" value="r:${esc(v.id)}">Atkurti</button></span></div>`).join('');
      this.dialog(`<h2>Versijų istorija</h2><p class="mu">Kopija daroma automatiškai kas 20 min. redagavimo. Svarbią būseną išsaugokite su pavadinimu, pvz., „Prieš keičiant stogą“.</p>
        <div class="row"><input id="d-vl" type="text" placeholder="Versijos pavadinimas" style="flex:1"><button class="btn pri" value="save">Išsaugoti versiją</button></div>
        <div class="vl">${rows || '<p class="mu">Versijų dar nėra.</p>'}</div>
        <div class="row"><button class="btn" value="no">Uždaryti</button></div>`, async (v, f) => {
        if (v === 'save') {
          const label = (f.querySelector('#d-vl').value || '').trim() || 'Versija ' + new Date().toLocaleDateString(N.LOCALE);
          await N.Store.saveVersion(this.p, label, false);
          this.toast('Versija „' + label + '“ išsaugota.');
          return;
        }
        if (v && v.startsWith('c:')) {
          const ver = list.find((x) => x.id === v.slice(2));
          if (ver) setTimeout(() => this.compareDialog(ver, fmt), 0);
          return;
        }
        if (v && v.startsWith('r:')) {
          const ver = list.find((x) => x.id === v.slice(2));
          if (ver) await this.restoreVersion(ver, fmt);
        }
      });
    },
    async restoreVersion(ver, fmt) {
      // prieš atkuriant – dabartinės būsenos kopija, kad nieko neprarastumėte
      await N.Store.saveVersion(this.p, 'Prieš atkuriant ' + fmt(ver.at), false);
      const np = N.normalize(JSON.parse(ver.json));
      np.id = this.p.id;
      this.setProject(np, true);
      this.commit();
      this.toast('Atkurta versija iš ' + fmt(ver.at) + '. Ankstesnė būsena irgi išsaugota istorijoje.');
    },
    // Projekto rodikliai palyginimui (kaina, plotai, energija, trukmė, etapai).
    projStats(p) {
      const e = N.estimate(p);
      const indoor = p.rooms.filter((r) => !N.isOutdoor(r));
      let en = null;
      try { en = N.Norms && N.Norms.energy(p); } catch (x) { N.reportError('app.projStats.energija', x); }
      const stages = {};
      e.stages.forEach((s) => { stages[s.key] = { name: s.name, cost: s.cost, days: s.days }; });
      return {
        // trukmė – tas pats šaltinis kaip visur (Monte Karlo P50, simui.js); atsarginis – darbo dienos
        total: e.total, net: e.net, days: e.stages.reduce((a, s) => a + s.days, 0), dur: ((f) => (f ? Math.round(f.m50 * 10) / 10 : null))(N.buildForecast && N.buildForecast(p, e)),
        rooms: indoor.length, bed: indoor.filter((r) => r.type === 'bedroom' || r.type === 'kids').length,
        floors: new Set(indoor.filter((r) => r.level >= 0).map((r) => r.level)).size,
        cls: en ? en.cls || en.class : '–', yearly: en ? en.costYear || en.yearCost || en.cost : null,
        stages,
      };
    },
    compareDialog(ver, fmt) {
      let A;
      try { A = this.projStats(N.normalize(JSON.parse(ver.json))); } catch (e) { return this.toast('Šios versijos atidaryti nepavyko.'); }
      const B = this.projStats(this.p);
      const d = (a, b, money, inv) => {
        if (a == null || b == null || typeof a !== 'number') return '';
        const x = b - a;
        if (Math.abs(x) < (money ? 1 : 0.05)) return '<span class="mu">–</span>';
        const good = inv ? x > 0 : x < 0;
        return `<span class="${good ? 'dpos' : 'dneg'}">${x > 0 ? '+' : '−'}${money ? N.fmtT(Math.abs(x)) : f1(Math.abs(x))}</span>`;
      };
      const row = (n, a, b, fa, money, inv) => `<tr><td>${n}</td><td>${fa(a)}</td><td>${fa(b)}</td><td>${d(a, b, money, inv)}</td></tr>`;
      const T = (v) => (v == null ? '–' : N.fmtT(v)), M = (v) => f1(v) + ' m²', I = (v) => String(v), D = (v) => v + ' d. d.';
      const keys = [...new Set([...Object.keys(A.stages), ...Object.keys(B.stages)])];
      const name = esc(ver.label || (ver.auto ? 'Automatinė kopija' : 'Versija'));
      this.dialog(`<h2>Palyginimas</h2><p class="mu">„${name}“ (${fmt(ver.at)}) ir dabartinis projektas. Žalia – pigiau arba geriau.</p>
        <table class="cmp"><thead><tr><th></th><th>Versija</th><th>Dabar</th><th>Skirtumas</th></tr></thead><tbody>
        ${row('<b>Kaina</b>', A.total, B.total, (v) => `<b>${T(v)}</b>`, true)}
        ${row('Naudingasis plotas', A.net, B.net, M, false, true)}
        ${row('Kaina už m²', A.total / Math.max(1, A.net), B.total / Math.max(1, B.net), T, true)}
        ${row('Patalpos', A.rooms, B.rooms, I, false, true)}
        ${row('Miegamieji', A.bed, B.bed, I, false, true)}
        ${A.dur != null && B.dur != null ? row('Statybų trukmė', A.dur, B.dur, (v) => (N.fmtMonths ? N.fmtMonths(v) : v) + ' mėn.') : row('Statybų trukmė', A.days, B.days, D)}
        <tr><td>Energinė klasė</td><td>${esc(A.cls)}</td><td>${esc(B.cls)}</td><td></td></tr>
        ${A.yearly != null && B.yearly != null ? row('Šildymas per metus', A.yearly, B.yearly, (v) => Math.round(v) + ' €') : ''}
        <tr><th colspan="4">Etapai</th></tr>
        ${keys.map((k) => { const a = A.stages[k], b = B.stages[k]; return row(esc((a || b).name), a ? a.cost : 0, b ? b.cost : 0, T, true); }).join('')}
        </tbody></table>
        <div class="row"><button class="btn" value="r">Atkurti šią versiją</button><button class="btn pri" value="no">Uždaryti</button></div>`, async (v) => {
        if (v === 'r') await this.restoreVersion(ver, fmt);
      });
    },
    dialog(html, cb) {
      const d = $('#dlg'), f = $('#dlgf');
      f.innerHTML = html;
      d.returnValue = '';
      d.onclose = () => cb && cb(d.returnValue, f);
      d.showModal();
    },
    toast(msg, btn, fn) {
      const t = $('#toast');
      t.innerHTML = esc(msg) + (btn ? `<button>${esc(btn)}</button>` : '');
      if (btn) t.querySelector('button').onclick = () => { fn && fn(); t.classList.remove('on'); };
      t.classList.add('on');
      this.placeToast(t);
      clearTimeout(this._tt);
      this._tt = setTimeout(() => t.classList.remove('on'), btn ? 7000 : 4200);
    },
    /** Pranešimas neuždengia mygtukų: plano viršus (tarp aukštų stulpelio ir 3D), kitaip – ekrano apačia. */
    placeToast(t) {
      const R = (e) => { if (!e || e.hidden || !e.offsetParent && getComputedStyle(e).position !== 'fixed') return null; const b = e.getBoundingClientRect(); return b.width && b.height ? b : null; };
      const avoid = ['.v3bar', '#floors', '#dock', '#mini', '#mission', '#empty', '.zoomw', '#bottom'].map((q) => R($(q))).filter(Boolean);
      const hit = (x0, y0, x1, y1) => avoid.some((b) => x0 < b.right && x1 > b.left && y0 < b.bottom && y1 > b.top);
      const cv = R($('#cv')), lc = R($('#floors')) || R($('#dock'));
      const cands = [];
      if (cv && innerWidth > 900) { const x0 = Math.max(cv.left, lc ? lc.right : cv.left) + 8, x1 = cv.right - 8; if (x1 - x0 > 220) cands.push({ x0, x1, top: cv.top + (N.Shell ? 44 : 12) }); } // E1: po 2D langelio juosta
      cands.push({ x0: 8, x1: innerWidth - 8, top: 66 }, { x0: 8, x1: innerWidth - 8, bottom: 16 });
      Object.assign(t.style, { left: '', top: '', bottom: '', maxWidth: '', borderRadius: '' });
      for (const c of cands) {
        t.style.maxWidth = (c.x1 - c.x0) + 'px';
        const w = t.offsetWidth, h = t.offsetHeight, cx = (c.x0 + c.x1) / 2;
        const y0 = c.top != null ? c.top : innerHeight - c.bottom - h;
        if (c === cands[cands.length - 1] || !hit(cx - w / 2, y0, cx + w / 2, y0 + h)) {
          Object.assign(t.style, { left: cx + 'px', top: c.top != null ? c.top + 'px' : 'auto', bottom: c.bottom != null ? c.bottom + 'px' : '', borderRadius: h > 50 ? '18px' : '' });
          return;
        }
      }
    },
    renderUndo() {
      $('#undo').disabled = !this.hist.u.length;
      $('#redo').disabled = !this.hist.r.length;
    },
    /** Bendras failo atsisiuntimas (downloads API arba nuoroda). */
    async saveBlob(blob, name) {
      const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
      if (dl) { await dl.save({ filename: name, data: new Uint8Array(await blob.arrayBuffer()) }); return true; }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); // DOM'e – kad naršyklė naudotų failo vardą
      return false;
    },
    fileBase() { return (this.p.name || 'namas').replace(/[^\w\-ąčęėįšųūžĄČĘĖĮŠŲŪŽ ]+/g, '').trim() || 'namas'; },
    async csv() {
      try {
        const ok = await this.saveBlob(new Blob([N.estimateCSV(this.p)], { type: 'text/csv;charset=utf-8' }), this.fileBase() + ' – sąmata.csv');
        this.toast(ok ? 'Sąmata su medžiagų kiekiais atsisiųsta (atsidaro Excel).' : 'Jei atsisiuntimas neprasidėjo, ši naršyklės vieta jo neleidžia.');
      } catch (e) { console.error(e); this.toast('Sąmatos failo sukurti nepavyko.'); }
    },
    bomDialog() {
      const bom = N.BOM(this.p);
      let g = '';
      const rows = bom.map((b) => {
        const head = b.group !== g ? `<tr class="gh"><td colspan="3">${esc((g = b.group))}</td></tr>` : '';
        return head + `<tr><td>${esc(b.name)}</td><td class="n">${b.qty.toLocaleString(N.LOCALE)} ${esc(b.unit)}</td><td class="mu">${esc(b.pack)}</td></tr>`;
      }).join('');
      this.dialog(`<h2>Medžiagų kiekiai</h2><p class="mu">Apskaičiuota iš plano pagal tipines sąnaudų normas, su atsarga atraižoms. Tikslius kiekius patikslina darbo projektas.</p>
        <div class="bomw"><table class="bom"><tbody>${rows}</tbody></table></div>
        <div class="row"><button class="btn pri" value="xlsx">Atsisiųsti Excel (.xlsx)</button><button class="btn" value="csv">CSV</button><button class="btn" value="no">Uždaryti</button></div>`, (v) => { if (v === 'csv') this.csv(); if (v === 'xlsx' && N.XLSX) N.XLSX.export(this); });
    },
    async pdf(pre) {
      const opts = pre || (N.pdfDialog ? await N.pdfDialog(this) : null); // pre – iš meniu be dialogo (pvz. PP paketas)
      if (!pre && N.pdfDialog && !opts) return;
      if (opts && opts.kind === 'pp' && N.PermitZip && !(await N.PermitZip.notice(this))) return; // GRK-07: atsakomybės ribos prieš pirmą PP eksportą
      this.toast(opts && opts.kind === 'pp' ? 'Ruošiamas statybos leidimo paketas (PP)…' : 'Ruošiamas PDF…');
      try {
        const blob = await N.exportPDF(this.p, this.v3, opts);
        const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
        const name = (this.p.name || 'namas').replace(/[^\w\-ąčęėįšųūžĄČĘĖĮŠŲŪŽ ]+/g, '').trim() + (opts && opts.kind === 'client' ? ' – ' + N.t('pristatymas') : opts && opts.kind === 'pp' ? ' – ' + N.t('projektiniai pasiūlymai') : '') + '.pdf';
        const save = async () => {
          if (dl) {
            const buf = new Uint8Array(await blob.arrayBuffer());
            await dl.save({ filename: name, data: buf });
            this.toast('PDF paruoštas.');
          } else {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob); a.download = name; a.click();
            this.toast('Jei atsisiuntimas neprasidėjo, ši naršyklės vieta jo neleidžia.');
          }
        };
        // peržiūra programoje prieš atsisiunčiant (pdf-preview.js, pdf.js); atsisiunčiama tik paspaudus mygtuką
        if (N.PdfPreview && !(opts && opts.preview === false)) await N.PdfPreview.show(this, blob, name, save);
        else await save();
      } catch (e) {
        console.error(e);
        this.toast('PDF sukurti nepavyko.');
      }
    },
    jsonDialog() {
      const { _rev, ...clean } = this.p;
      this.dialog(`<h2>Projekto JSON</h2><p class="mu">Nukopijuokite atsarginei kopijai arba įklijuokite kito projekto JSON ir įkelkite.</p><textarea id="d-json">${esc(JSON.stringify(clean))}</textarea>
        <div class="row"><button class="btn" value="copy" type="button" id="d-copy">Kopijuoti</button><button class="btn pri" value="load">Įkelti įklijuotą</button><button class="btn" value="no">Uždaryti</button></div>`, (v, f) => {
        if (v !== 'load') return;
        try {
          const p = JSON.parse(f.querySelector('#d-json').value);
          p.id = N.uid('p');
          this.setProject(p, true);
          this.toast('Projektas įkeltas.');
        } catch (e) { this.toast('Netinkamas JSON.'); }
      });
      $('#d-copy').onclick = async () => {
        try { await navigator.clipboard.writeText($('#d-json').value); this.toast('Nukopijuota.'); } catch (e) { $('#d-json').select(); this.toast('Pažymėta – spauskite Ctrl+C.'); }
      };
    },
    help() {
      const k = [['V', 'Žymėti'], ['K', 'Kambarys'], ['P', 'Laisva forma'], ['W', 'Pertvara'], ['D / L', 'Durys / langas'], ['S / B', 'Laiptai / baldai'], ['M', 'Matuoti'], ['R', 'Pasukti baldą arba keisti durų pusę'], ['Delete', 'Ištrinti'], ['Ctrl+D', 'Kopijuoti'], ['Ctrl+C / Ctrl+V', 'Kopijuoti ir įklijuoti (ir į kitą aukštą)'], ['Rodyklės', 'Pastumti 1 cm (su Shift – 10 cm)'], ['Ctrl+Z / Ctrl+Y', 'Atšaukti / pakartoti'], ['F', 'Rodyti visą planą'], ['3', 'Didelis 3D vaizdas'], ['Tarpas + vilkti', 'Stumdyti planą'], ['Alt', 'Be prisitraukimo (laisvas taškas)'], ['Shift', 'Piešiant – kampas kas 15°'], ['Skaičiai + Enter', 'Piešiant – ilgis (4,5) arba kambario dydis (5x4); Esc – atšaukti įvestį']];
      this.dialog(`<h2>Spartieji klavišai</h2><div class="keys">${k.map(([a, b]) => `<kbd>${a}</kbd><span>${b}</span>`).join('')}</div><div class="row"><button class="btn pri" value="ok">Gerai</button></div>`);
    },

    /* ---------- UI įvykiai ---------- */
    bindUI() {
      const on = (sel, ev, fn) => document.querySelector(sel).addEventListener(ev, fn);
      on('#steps', 'click', (e) => {
        const zc = e.target.closest('.zc');
        if (zc) { e.stopPropagation(); this.zoneFilter = zc.dataset.zc; this.normsOpen = false; this.renderPanel(); const pb = $('#pb'); if (pb) pb.scrollTop = 0; return; } // N1: zonos trūkumų filtras
        const li = e.target.closest('li'); if (li) { this.zoneFilter = null; this.setStep(li.dataset.zone === 'site' ? 'site' : li.dataset.step); }
      });
      on('#undo', 'click', () => this.undo());
      on('#redo', 'click', () => this.redo());
      on('#help', 'click', () => this.help());
      on('#wallet', 'click', (e) => { e.stopPropagation(); this.walletClick(); });
      document.addEventListener('click', (e) => { if (this._terPop && !e.target.closest('#terPop')) this.walletPop(false); });
      on('#home', 'click', () => this.showStart(true));
      on('#pname', 'change', (e) => { this.p.name = e.target.value.trim() || 'Mano namas'; this.commit(); this.save(); this.fitName(); });
      on('#pname', 'input', () => this.fitName());
      on('#mbtn', 'click', (e) => { e.stopPropagation(); const m = $('#menu'); m.hidden = !m.hidden; $('#mbtn').setAttribute('aria-expanded', String(!m.hidden)); });
      document.addEventListener('click', (e) => { if (!e.target.closest('#menu') && !e.target.closest('#mbtn')) $('#menu').hidden = true; });
      on('#menu', 'click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        $('#menu').hidden = true;
        const m = b.dataset.m;
        if (m === 'projects' || m === 'templates') this.showStart(true, m); // E1.3: atskiri vaizdai „Mano projektai“ / „Šablonai“
        // Kritikas 4 (1): „Naujas namas“ – pradžios ekranas (šablonas, tuščias lapas, vedlys); dabartinis projektas lieka išsaugotas
        if (m === 'newhouse') { if (this.p && !this.viewOnly) this.save(); this.showStart(true); }
        if (m === 'new') { this.setProject(N.newProject(), true); this.showStart(false); }
        if (m === 'dup') { const c = N.clone(this.p); c.id = N.uid('p'); c.name += ' (kopija)'; c.sim = null; this.setProject(c, true); this.toast('Sukurta projekto kopija.'); }
        if (m === 'trace') $('#file').click();
        if (m === 'pdf') this.pdf();
        if (m === 'pp') this.pdf({ kind: 'pp' });
        if (m === 'ppzip' && N.PermitZip) N.PermitZip.export(this); // SCN-05: PDF + DXF + IFC + XLSX + README (permit-zip.js) // statybos leidimo paketas pagal STR 1.04.04 8 priedą (pdf-pp.js)
        if (m === 'changes' && N.Changes) N.Changes.ui(this); // GRK-10: pakeitimų žurnalas, revizijos (changes.js)
        if (m === 'trades' && N.Trades) N.Trades.ui(this); // GRK-03: paketai pagal darbų rūšį (trades.js)
        if ((m === 'glb' || m === 'obj') && N.Model3D) N.Model3D.export(this, m);
        if (m === 'viewer3d' && N.Viewer3D) N.Viewer3D.export(this); // vienas HTML failas su 3D peržiūra be interneto (viewer3d.js)
        if (m === 'ifc' && N.IFC) N.IFC.export(this);
        if (m === 'umodel' && N.UserModels) N.UserModels.pick(this);
        if (m === 'drawings') N.DrawingsUI.open(this);
        if (m === 'json') this.jsonDialog();
        if (m === 'versions') this.versionsDialog();
        if (m === 'pro' && N.Pro) N.Pro.dialog(this);
      });
      on('#file', 'change', (e) => { const f = e.target.files[0]; if (f) this.traceImage(f); e.target.value = ''; });
      on('#flist', 'click', (e) => { const b = e.target.closest('[data-lv]'); if (b) this.setLevel(+b.dataset.lv); });
      on('#flist', 'contextmenu', (e) => { const b = e.target.closest('[data-lv]'); if (b) { e.preventDefault(); this.deleteLevel(+b.dataset.lv); } });
      on('#addUp', 'click', () => this.addLevel(true));
      on('#addDn', 'click', () => this.addLevel(false));
      on('#zin', 'click', () => this.plan.zoom(1.25));
      on('#zout', 'click', () => this.plan.zoom(0.8));
      on('#zfit', 'click', () => this.plan.fit());
      on('#dock', 'click', (e) => {
        const g = e.target.closest('[data-dgrp]');
        if (g) { const k = g.dataset.dgrp, open = !g.classList.contains('open'); this._dockOpen[k] = open; (this._dockUser = this._dockUser || {})[k] = open; this.renderDock(); return; }
        const b = e.target.closest('[data-tool]'); if (b) this.setTool(b.dataset.tool);
      });
      window.addEventListener('resize', () => { clearTimeout(this._dockRs); this._dockRs = setTimeout(() => { this._dockOpen = {}; this.renderDock(); }, 200); });
      on('#opts', 'click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        const d = b.dataset;
        if (d.act === 'rotplace') this.plan.toolOpt.rot = ((this.plan.toolOpt.rot || 0) + 90) % 360;
        if (d.act === 'endplace') { this.setTool('select'); if (this.lastCat) this.setTool(this.lastCat); return; }
        this.renderOpts();
        this.plan.render();
      });
      on('#mini', 'click', (e) => {
        const b = e.target.closest('[data-mini]'); if (!b) return;
        const a = b.dataset.mini;
        if (a === 'del') this.deleteSel();
        if (a === 'dup') this.duplicateSel();
        if (a === 'rot') this.rotateSel(90);
      });
      on('#empty', 'click', (e) => this.act(e));
      on('#start', 'click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.tpl) return this.newFromTemplate(b.dataset.tpl);
        if (b.dataset.gen && this._gen) {
          const g = this._gen.list[+b.dataset.gen];
          if (!g) return;
          const p = N.normalize(JSON.parse(JSON.stringify(g.p)));
          p.id = N.uid('p'); p.created = Date.now();
          this.setProject(p, true);
          this.showStart(false);
          return this.toast('Namas sukurtas pagal jūsų norus. Keiskite kambarius, apdailą ir stogą, kaip patinka.');
        }
        if (b.dataset.tag) { this.tplTag = b.dataset.tag; return this.renderStart(); }
        if (b.dataset.tf) { // E5: šablonų filtras (aukštai, rūsiai, miegamieji) ir „Palikti / Nuimti baldus“
          const [k, v] = b.dataset.tf.split(':');
          if (k === 'furn') { this.tplFurn = v; document.querySelectorAll('#start [data-tf^="furn:"]').forEach((x) => { const on = x.dataset.tf === b.dataset.tf; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); }); if (N.TplPlus && N.TplPlus.refreshPrices) { N.TplPlus.refreshPrices(v); this.tplPricesSoon(); } return; }
          this.tplF = Object.assign({ fl: 'any', bas: 'any', bed: 0 }, this.tplF, { [k]: k === 'bed' ? +v : k === 'bas' && v !== 'any' ? +v : v });
          const y = $('#start').scrollTop;
          return this.renderStart().then(() => { $('#start').scrollTop = y; });
        }
        if (b.dataset.wz) {
          const [k, v] = b.dataset.wz.split(':');
          const w = this.wiz;
          if (k === 'reset') this.wiz = null;
          else if (k === 'bed' || k === 'budget') w[k] = +v;
          else if (k === 'garage') w.garage = v === '1';
          else w[k] = v;
          const y = $('#start').scrollTop;
          return this.renderStart().then(() => { $('#start').scrollTop = y; });
        }
        if (b.dataset.open) { N.Store.load(b.dataset.open).then((p) => { if (p) { this.setProject(p); this.showStart(false); } else this.toast('Projekto atidaryti nepavyko.'); }); return; }
        if (b.dataset.delp) {
          const id = b.dataset.delp;
          this.dialog(`<h2>Ištrinti projektą?</h2><p class="mu">Šio veiksmo atšaukti negalėsite.</p><div class="row"><button class="btn danger" value="yes">Ištrinti</button><button class="btn" value="no">Atšaukti</button></div>`, async (v) => {
            if (v !== 'yes') return;
            await N.Store.remove(id);
            if (this.p && this.p.id === id) this.p = null;
            this.renderStart();
          });
          return;
        }
        this.act(e);
      });
      // 3D juosta
      on('#v3cut', 'click', () => { this.cutaway = !this.cutaway; if (this.v3) this.v3.setCutaway(this.cutaway); $('#v3cut').classList.toggle('on', this.cutaway); });
      on('#v3fit', 'click', () => this.v3 && this.v3.fitView());
      on('#v3big', 'click', () => this.toggleBig());
      // skydelis
      const pb = $('#pb');
      pb.addEventListener('click', (e) => this.panelClick(e));
      pb.addEventListener('input', (e) => { this._selAll = null; this.panelInput(e, true); });
      pb.addEventListener('change', (e) => { if (this._tabTo) this._tabTo.t = performance.now(); this.panelInput(e, false); }); // Tab langas – nuo pakeitimo
      // Tab iš lauko: įsimenamas kitas laukas (renderPanel jį sufokusuos, jei „change“ perpieš skydelį)
      pb.addEventListener('keydown', (e) => {
        if (e.key !== 'Tab' || e.ctrlKey || e.altKey || e.metaKey) return; // Enter – naršyklė pati siunčia „change“ (reikšmė išsaugoma, fokusas lieka)
        const all = [...pb.querySelectorAll(FOCUSABLE)].filter((x) => x.offsetParent);
        const i = all.indexOf(e.target);
        if (i < 0) return;
        const j = i + (e.shiftKey ? -1 : 1), nx = all[j];
        this._tabTo = nx ? { id: nx.id || null, i: j, t: performance.now() } : null;
      });
      // klaviatūra
      document.addEventListener('keydown', (e) => this.keydown(e));
      document.addEventListener('keyup', (e) => { if (e.code === 'Space') this.plan.spaceDown = false; });
      window.addEventListener('resize', () => { this.plan.render(); this.renderMini(); if (this.v3) this.v3.resize(); this.fitFloors(); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => this.fitFloors()); // kritikas 4 (9): šriftas įkeltas vėliau – pločiai kiti
      // plano ir 3D skirtukas
      const sp = $('#split');
      const r0 = +N.LS.get('nk-v3r');
      if (r0 > 0.15 && r0 < 0.8) $('#main').style.setProperty('--v3r', r0);
      sp.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sp.setPointerCapture(e.pointerId);
        sp.classList.add('on');
        const main = $('#main'), side = parseFloat(getComputedStyle(main).getPropertyValue('--side')) || 380;
        const mv = (ev) => {
          const rc = main.getBoundingClientRect();
          const avail = rc.width - side;
          const r = N.clamp((rc.right - side - ev.clientX) / avail, 0.2, 0.75);
          main.style.setProperty('--v3r', r.toFixed(3));
          this._v3r = r;
          if (this.v3) this.v3.resize();
          this.plan.render();
        };
        const up = () => {
          sp.classList.remove('on');
          sp.removeEventListener('pointermove', mv);
          sp.removeEventListener('pointerup', up);
          if (this._v3r) N.LS.set('nk-v3r', this._v3r);
          this.plan.fit();
        };
        sp.addEventListener('pointermove', mv);
        sp.addEventListener('pointerup', up);
      });
    },
    toggleBig() {
      if (N.Shell) return N.Shell.toggleInset(); // E1.2: „3“ – suskleisti / išskleisti 2D plano langelį
      if (this.walking) { this.stopWalk(); return; }
      this.big = !$('#main').classList.contains('big');
      $('#main').classList.toggle('big', this.big);
      this.renderEmpty();
      this.renderMini();
      setTimeout(() => { if (this.v3) this.v3.resize(); this.plan.fit(); }, 60);
    },
    act(e) {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const a = b.dataset.act;
      if (a.startsWith('tool-')) return this.setTool(a.slice(5));
      if (a === 'templates') return this.showStart(true, 'templates');
      if (a === 'trace' || a === 'newtrace') {
        if (a === 'newtrace') { this.setProject(N.newProject(), true); this.showStart(false); }
        return $('#file').click();
      }
      if (a === 'bom') return this.bomDialog();
      if (a === 'docsave') { this.save(); return this.toast('Projektas išsaugotas. Variantus palyginsite „Palyginti variantus“.'); } // E1: Dokumentai – Išsaugoti
      if (a === 'shopping') return N.Shopping && N.Shopping.open ? N.Shopping.open(this) : this.toast('Pirkinių sąrašas dar kraunamas'); // K: pirkiniai.js
      if (a === 'docvers') return this.versionsDialog(); // E1: Dokumentai – Palyginti variantus (versijų istorija ir palyginimas)
      if (a === 'csv') return this.csv();
      if (a === 'xlsx') return N.XLSX ? N.XLSX.export(this) : this.csv();
      if (a === 'bgcalib' && this.plan.bg) { this.plan.bg.level = this.level; this.setTool('calib'); return this.toast('Spustelėkite du fono taškus, tarp kurių atstumą žinote (pvz., matmens galus).'); }
      if (a === 'bghere' && this.plan.bg) { this.plan.bg.level = this.level; try { N.LS.set('nk-bg-' + this.p.id, this.plan.bg); } catch (e) { /* fono paveikslas neprivalomas; N.LS pats grąžina false/null, kai localStorage pilnas ar nepasiekiamas */ } this.plan.render(); return this.renderPanel(); }
      if (a === 'bgdel') { this.plan.bg = null; try { N.LS.del ? N.LS.del('nk-bg-' + this.p.id) : N.LS.set('nk-bg-' + this.p.id, null); } catch (e) { /* fono paveikslas neprivalomas; N.LS pats grąžina false/null, kai localStorage pilnas ar nepasiekiamas */ } this.plan.render(); this.renderEmpty(); return this.renderPanel(); }
      if (a === 'newblank') { this.setProject(N.newProject(), true); this.showStart(false); return; }
      if (a === 'closestart') return this.showStart(false);
      if (a === 'wallglue') { // kritikas 4 (5): tarpas tarp kambarių – mažesnis kambarys pastumiamas iki kaimyno (siena tampa bendra), vienas atšaukimas
        const ra = this.p.rooms.find((r) => r.id === b.dataset.ga), rb = this.p.rooms.find((r) => r.id === b.dataset.gb), dx = +b.dataset.gx || 0, dy = +b.dataset.gy || 0;
        if (!ra || !rb || (!dx && !dy)) return;
        const mv = G.absArea(ra.pts) <= G.absArea(rb.pts) ? [ra, 1] : [rb, -1];
        mv[0].pts = mv[0].pts.map((q) => [Math.round(q[0] + mv[1] * dx), Math.round(q[1] + mv[1] * dy)]);
        this.sel = null; this.commit(); this.toast('Kambariai suglausti – siena dabar bendra (vidinė).');
        return;
      }
      if (a === 'copyoutline') { const from = this.level > 0 ? this.level - 1 : this.level + 1; return this.busy('Kuriama…', () => { this.copyOutline(from, this.level); this.commit(); this.renderEmpty && this.renderEmpty(); }); this.commit(); this.plan.fit(); return; }
      if (a === 'dellevel') return this.deleteLevel(this.level);
      if (a === 'addstair') { const it = N.autoStair && N.autoStair(this.p, +b.dataset.li); if (it) { this.p.items.push(it); this.commit(); } else this.toast(N.t('Laiptams automatiškai vietos nerasta – padidinkite holą ar koridorių arba įdėkite laiptus patys: „Baldai“ → „Laiptai“.')); return; } // kritika 31 A6
    },
    panelClick(e) {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.zfilter != null) { this.zoneFilter = b.dataset.zfilter || null; return this.renderPanel(); }
      if (b.dataset.zgo) { this.zoneFilter = null; return this.setStep(b.dataset.zgo); }
      if (b.dataset.zigo) return this.zoneGo(b.dataset.zigo); // kritikas 2 (13)
      if (b.dataset.zfocus) { this.zoneFilter = null; if (this.step !== 'ext') this.setStep('site'); this.extTab = 'site'; this.renderPanel(); const el = document.getElementById(b.dataset.zfocus); if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); if (el.select) el.select(); } return; }
      if (b.dataset.docm) { const m = document.querySelector(`#menu [data-m="${b.dataset.docm}"]`); if (m) m.click(); return; } // N1 „Dokumentai“
      if (N.Norms && N.Norms.ui.click(this, b)) return;
      if (b.dataset.spanbear != null && N.Span && this.sel && this.sel.wall) return N.Span.toggleBear(this, this.sel.wall); // T34: laikanti siena / pertvara
      if (N.QBasis && N.QBasis.click(this, b)) return;
      if (N.Attic && N.Attic.ui.click(this, b)) return;
      if (N.Arch && N.Arch.click && N.Arch.click(this, b)) return; // p-architektura.js
      if (N.FurnCheck && N.FurnCheck.click(this, b)) return;
      if (b.dataset.lks && N.Survey && N.Survey.coords) return N.Survey.coords(this);
      if (N.CatUI && N.CatUI.click(this, b)) return;
      if (N.Pro && b.dataset.act && N.Pro.click(this, b)) return;
      if (N.Eng && (this.engOn || (this.sel && this.sel.kind === 'eng')) && N.Eng.panelClick(this, b)) return;
      const d = b.dataset, p = this.p, o = this.selObj();
      if (d.railsides && o) { o.rail = Object.assign({}, o.rail, { sides: d.railsides }); return this.commit(); } // laiptų turėklai (stairs.js)
      if (d.act) {
        const a = d.act;
        if (a.startsWith('tool-')) return this.setTool(a.slice(5));
        if (a === 'del') return this.deleteSel();
        if (a === 'dup') return this.duplicateSel();
        if (a === 'fnote-x') { this.fieldNote = null; return this.renderPanel(); } // P3: atmesto / apkirpto dydžio paaiškinimas uždaromas tik ranka
        if (a === 'splitv' || a === 'splith') return this.splitRoom(this.selObj(), a === 'splitv' ? 'x' : 'y');
        if (a === 'rot') return this.rotateSel(90);
        if (a === 'pitchmin' && N.RoofGeo) { const w = N.RoofGeo.pitchWarn(p.roof, p); if (w) { p.roof.pitch = Math.max(+p.roof.pitch || 0, w.min); (p.roof.edges || []).forEach((c) => { if (c.pitch != null && c.pitch < w.min) c.pitch = w.min; }); return this.commit(); } return; } // T62: ir savo nuolydžio kraštinės
        if (a === 'stairfit' && o && N.stairFit) { const f = N.stairFit(o, p); o.d = f.d; return this.commit(); }
        if (a === 'gofinish') { const s = this.sel; this.setStep('finish'); this.select(s); return; }
        if (a === 'hinge' && o) { o.hinge = o.hinge === 'r' ? 'l' : 'r'; return this.commit(); }
        if (a === 'flip' && o) { o.flip = !o.flip; return this.commit(); }
        if (a === 'applytype' && o) {
          p.rooms.filter((r) => r.type === o.type && r.id !== o.id).forEach((r) => { r.floor = o.floor; r.wall = o.wall; r.ceil = o.ceil; if (o.tile) r.tile = N.clone(o.tile); });
          this.toast('Pritaikyta visoms tokio tipo patalpoms.');
          return this.commit();
        }
        if (a === 'gobuild') return this.setStep('build');
        if (a === 'pdf') return this.pdf();
        if (a === 'drawings') return N.DrawingsUI.open(this);
        if (a === 'simstart') return this.simStart();
        if (a === 'buildvideo') { // K (kainos.md): statybų laiko skritulys – v3.recordVideo({ kind: 'build' }) per „Video apžiūra“ langą
          if (!(this.p.sim && this.p.sim.stages)) return this.toast('Pirmiau paspauskite „▶ Statyti“ – tada galėsite įrašyti statybų video.');
          return N.Photo && N.Photo.videoDialog ? N.Photo.videoDialog('build') : this.toast('Video įrankis dar kraunamas');
        }
        if (a === 'simtoggle') { p.sim.status = p.sim.status === 'running' ? 'paused' : 'running'; p.sim.blocked = null; this.save(); return this.renderPanel(); }
        if (a === 'simreset') return this.simReset();
        if (a === 'walk') { this.setStep('plan'); return this.startWalkAt(null); }
        return this.act(e); // bendri veiksmai (fonas, sąmatos failai ir kt.)
      }
      if (d.rsh) { this.plan.toolOpt.shape = d.rsh === 'rect' ? null : d.rsh; this.renderOpts && this.renderOpts(); this.renderPanel(); this.plan.render(); return; } // P: kambario forma
      if (d.rt || d.zt || d.dt || d.dw || d.wp || d.wt) {
        if (d.rt) this.roomType = d.rt;
        if (d.zt) this.zoneType = d.zt;
        if (d.dt) { this.doorType = d.dt; Object.assign(this.plan.toolOpt, this.doorOpt()); }
        if (d.dw) { this.doorW = +d.dw || 0; Object.assign(this.plan.toolOpt, this.doorOpt()); }
        if (d.wp) { this.winPreset = +d.wp; this.winPicked = true; Object.assign(this.plan.toolOpt, this.winOpt()); }
        if (d.wt) this.wallT = +d.wt;
        this.renderPanel(); this.plan.render();
        return;
      }
      if (d.selroom) { this.select({ kind: 'room', id: d.selroom }); return; }
      if (d.cat) { this.lastCat = this.catMode; this.startPlace(d.cat); if (d.isz || d.icol) { if (d.isz) this.plan.toolOpt.size = d.isz; if (d.icol) this.plan.toolOpt.color = d.icol; this.renderOpts(); } return; } // katalogo variantas: dydis / spalva (catalog-variants.js)
      if (d.cg) { this.catGroup = d.cg; this.catQuery = ''; return this.renderPanel(); }
      if (d.ost) { this.openStage = this.openStage === d.ost ? null : d.ost; return this.renderPanel(); }
      if (d.simspeed) { p.sim.speed = +d.simspeed; return this.renderPanel(); }
      if (d.simmon) { this.simMon = +d.simmon; return this.renderPanel(); }
      if (this.locked && !d.ost) return this.lockedToast();
      // kambarys
      if (o && this.sel.kind === 'room') {
        if (d.settype) {
          // kritika 31 N8: pakeitus nubraižyto kambario tipą, kitas naujas kambarys vis tiek spėjamas pagal dydį (ne „Virtuvė 3“)
          const T = N.ROOM_TYPES[d.settype], old = N.ROOM_TYPES[o.type] || {};
          if (d.settype !== o.type && (!o.name || o.name === old.name || o.name.startsWith(old.name + ' '))) o.name = this.uniqueName(T.name, o.level, o); // aruodas 3–5: tas pats tipas – pavadinimas nekeičiamas
          o.type = d.settype;
          if (o.floor === old.floor) delete o.floor;
          if (T.wet && !o.tile) o.tile = { mat: 'tile-white-big', h: 'full' };
          return this.commit();
        }
        if (d.setfloor) { o.floor = d.setfloor; return this.commit(); }
        if (d.setskirt) { if (d.setskirt === '-') delete o.skirt; else o.skirt = d.setskirt; return this.commit(); }
        if (d.setwall) { o.wall = d.setwall; return this.commit(); }
        if (d.setceil) { o.ceil = d.setceil; return this.commit(); }
        if (d.settile) { o.tile = Object.assign({ h: 'full' }, o.tile, { mat: d.settile }); return this.commit(); }
        if (d.tileh) { o.tile = Object.assign({ mat: 'tile-white-big' }, o.tile, { h: d.tileh === 'full' ? 'full' : +d.tileh }); return this.commit(); }
      }
      if (o && this.sel.kind === 'opening') {
        if (d.wstyle) { if (N.FacadeUI && !N.FacadeUI.canWinStyle(this, o, d.wstyle)) return; o.style = d.wstyle; // R-WIN-HST-WALL (block)
 const st = N.WIN_STYLES[d.wstyle]; if (st.floor) { o.sill = 0; if (o.h < 200) o.h = 230; } return this.commit(); }
        if (d.wframe) { o.frame = d.wframe; return this.commit(); }
        if (d.wcolor) { o.color = d.wcolor; return this.commit(); }
        if (d.wpre) { const pr = N.WIN_PRESETS[+d.wpre]; Object.assign(o, { style: pr.style, w: pr.w, h: pr.h, sill: pr.sill }); this.checkWindows(); return this.commit(); }
        if (d.dtype) { const dt = N.DOOR_TYPES[d.dtype]; o.type = d.dtype; o.w = dt.w; o.h = dt.h; return this.commit(); }
        if (d.dtoggle) { const dt = N.DOOR_TYPES[o.type]; const nt = dt.ext ? 'int-flat' : 'ext-classic'; o.type = nt; o.w = N.DOOR_TYPES[nt].w; o.h = N.DOOR_TYPES[nt].h; return this.commit(); }
        if (d.dcolor) { o.color = d.dcolor; return this.commit(); }
        if (d.dhandle) { o.handle = d.dhandle; return this.commit(); }
      }
      if (o && this.sel.kind === 'item' && d.icolor) { o.color = d.icolor; return this.commit(); }
      // visam aukštui
      if (d.allwall || d.allfloor) {
        p.rooms.filter((r) => r.level === this.level && !N.isOutdoor(r) && !(N.ROOM_TYPES[r.type] || {}).wet && !(N.ROOM_TYPES[r.type] || {}).garage && r.type !== 'tech').forEach((r) => { if (d.allwall) r.wall = d.allwall; else r.floor = d.allfloor; });
        return this.commit();
      }
      // išorė
      if (d.roof) { const prev = p.roof.type; p.roof.type = d.roof; const rt = N.ROOF_TYPES[d.roof]; const cv = N.MAT[p.roof.cover]; if (rt.flat && !(cv && cv.flat)) p.roof.cover = rt.green ? 'roof-green' : 'roof-pvc-grey'; if (rt.pitched && cv && cv.flat) p.roof.cover = 'roof-concrete-graphite'; if (d.roof === 'barn' && p.roof.pitch < 40) p.roof.pitch = 45; if (rt.pitched && N.RoofGeo && N.RoofGeo.fitPitch) p.roof.pitch = N.RoofGeo.fitPitch(p.roof, prev); return this.commit(); } // T24: iš plokščio – tipo nuolydis, ne 2°
      if (N.FacadeUI && N.FacadeUI.click(this, d)) return; // Modulis C: akcentai, cokolis
      if (d.cover) { if (N.FacadeUI && !N.FacadeUI.canCover(this, d.cover)) return; p.roof.cover = d.cover; return this.commit(); } // R-ROOF-PITCH (block)
      if (d.exposed) { p.roof.exposed = d.exposed; return this.commit(); }
      if (d.facade) { p.exterior.facade = d.facade; return this.commit(); }
      if (d.upper != null && 'upper' in d) { p.exterior.upper = d.upper || null; return this.commit(); }
      if (d.frame) { p.exterior.frame = d.frame; p.openings.forEach((q) => { if (q.kind === 'window') delete q.color; }); return this.commit(); }
      if (d.plinth) { p.exterior.plinth = d.plinth; return this.commit(); }
      if (d.fence) { p.site.fence = d.fence; return this.commit(); }
    },
    panelInput(e, live) {
      const el = e.target, id = el.id, p = this.p, o = this.selObj();
      const v = el.type === 'number' || el.type === 'range' ? +el.value : el.value;
      if (!live && N.CatUI && N.CatUI.input(this, el)) return;
      if (N.Pro && el.id && el.id.startsWith('f-pc') && N.Pro.input(this, el)) return;
      if (N.Eng && N.Eng.panelInput(this, el, live)) return;
      if (id === 'f-cq') { this.catQuery = el.value; clearTimeout(this._cq); this._cq = setTimeout(() => this.renderPanel(), 150); return; }
      if (id === 'f-dims') { this.showDims = el.checked; this.plan.render(); return this.renderPanel(); }
      if (id === 'f-simev') { this.simEvents = el.checked; return; }
      if (id === 'f-dimd') { this.dimDetail = el.checked; this.plan.render(); return; }
      if (id === 'f-bgop' && this.plan.bg) { this.plan.bg.opacity = N.clamp(+el.value / 100, 0.1, 1); this.plan.render(); if (!live) { try { N.LS.set('nk-bg-' + this.p.id, this.plan.bg); } catch (e) { /* fono paveikslas neprivalomas; N.LS pats grąžina false/null, kai localStorage pilnas ar nepasiekiamas */ } } return; }
      if (this.locked) { if (!live) this.lockedToast(); return; }
      if (id === 'f-north') {
        p.site.north = ((v % 360) + 360) % 360;
        const nv = $('#nv'); if (nv) nv.textContent = p.site.north + '°';
        if (this.v3 && this.v3.setDaylight) this.v3.setDaylight({ north: p.site.north });
        if (this.plan) this.plan.render();
        if (!live) { this.save(); if (N.Photo && N.Photo.syncIcon) N.Photo.syncIcon(); }
        return;
      }
      if (id === 'f-pitch') { p.roof.pitch = v; const pv = $('#pv'); if (pv) pv.textContent = v + '°'; return this.changedQuiet(live); }
      if (id === 'f-over') { p.roof.overhang = v; const ov = $('#ov'); if (ov) ov.textContent = v + ' cm'; return this.changedQuiet(live); }
      if (live && el.type === 'number') return; // skaičius taikome po pakeitimo
      if (live && el.type === 'text' && id !== 'f-name') return;
      if ((id === 'f-rw' || id === 'f-rh') && o && this.sel.kind === 'room') { // E1: kambario dydis metrais (5,0 arba 5.0), kaip pagalboje ir plane
        if (live || this.locked) return;
        const m = N.parseM(v), ax = id === 'f-rw' ? 'w' : 'h';
        if (m == null || m <= 0 || !isFinite(m)) { this.fieldNote = { room: o.id, id, msg: N.t('Įveskite skaičių metrais, pvz. 4,5.') }; this.renderPanel(); return; }
        return this.fitRoomSize(o, ax, m, id); // K1, P2, P3: sustabdoma ties riba, priežastis – prie lauko
      }
      if ((id === 'f-mezzd' || id === 'f-flooroff') && N.Arch && N.Arch.input) { if (!this.locked) N.Arch.input(this, el); return; } // antresolės gylis (p-architektura.js)
      if (id === 'f-ceilh' && o && this.sel.kind === 'room') { // E13b: patalpos lubų aukštis (≤ aukšto); tuščia – kaip aukšto
        const H = (N.getLevel(p, o.level) || {}).height || 280, c = Math.round(+el.value);
        // KRITIKAS S18 / Aruodas (12, 17): aukštesnės lubos vieno kambario name be viršutinio aukšto – aukštas pakeliamas iki šių lubų, kitų patalpų lubos lieka kaip buvo (iki 7 m)
        if (c > H && c <= 700 && !N.getLevel(p, o.level + 1) && o.level >= 0) {
          const Lv = N.getLevel(p, o.level);
          p.rooms.forEach((q) => { if (q !== o && (q.level || 0) === o.level && !N.isOutdoor(q) && !(N.isSpace && N.isSpace(q))) q.ceilH = Math.min(q.ceilH || H, H); });
          Lv.height = c; delete o.ceilH;
          this.toast(N.t('„{n}“ – lubos {c} cm: aukštas pakeltas, kitų patalpų lubos liko {h} cm.', { n: o.name || '', c, h: H }));
          return this.commit();
        }
        if (!el.value || !(c > 0) || c >= H) { if (c > H) this.toast(N.t('Lubos negali būti aukščiau už aukštą ({h} cm). Aukštesnėms luboms viršutiniame aukšte virš patalpos nubraižykite „Tuštumą (antresolę)“.', { h: H })); delete o.ceilH; }
        else o.ceilH = N.clamp(c, 180, H);
        return this.commit();
      }
      if (id === 'f-name' && o) { o.name = el.value; this.p._rev++; this.plan.render(); if (!live) this.commit(); return; }
      if (id === 'f-ldz') { const Lv = N.getLevel(p, this.level), lo = N.getLevel(p, this.level - 1), up = N.getLevel(p, this.level + 1); let dz = Math.round(isFinite(v) ? v : 0);
        // pusaukščiai: aukštas negali „nusileisti“ žemiau už žemesnį aukštą (≥ 50 cm aukščiau jo grindų), rūsys – ne aukščiau už 1 a. (−50)
        if (Lv.idx > 0 && lo) { const base = N.levelZ(p, Lv.idx) - (+Lv.dz || 0), minZ = N.levelZ(p, lo.idx) + 50; dz = Math.max(dz, minZ - base); }
        if (Lv.idx < 0) { const base = N.levelZ(p, Lv.idx) - (+Lv.dz || 0), maxZ = (up ? N.levelZ(p, up.idx) : 0) - 50; dz = Math.min(dz, maxZ - base); }
        dz = N.clamp(dz, -300, 300); if (dz) Lv.dz = dz; else delete Lv.dz; return this.commit(); }
      if (id === 'f-lh') { N.getLevel(p, this.level).height = N.clamp(v, 180, 700); return this.commit(); } // Aruodas (12, 17): aukšta svetainė vieno aukšto name – aukštas iki 7 m, kitų patalpų lubos žemesnės (lubų aukštis patalpai)
      if (id === 'f-ls') { N.getLevel(p, this.level).slab = N.clamp(v, 15, 60); return this.commit(); }
      if (id === 'f-wt' && o) { o.t = +v; return this.commit(); }
      if (id === 'f-extw') { if (!(v > 0)) return; const t0 = p.settings.extWall; p.settings.extWall = N.clamp(Math.round(v), 15, 80); if (p.settings.extWall !== t0) this.toast(N.t('Visų išorinių sienų storis – {t} cm (vidaus plotas pasikeitė).', { t: p.settings.extWall })); return this.commit(); } // KRITIKAS S19: senas mūras 50 cm
      if (id === 'f-supprod' && N.Span) return N.Span.setProduct(this, v); // V2-E5: sijos / kolonos profilis
      if (id === 'f-ceiltype' && N.Span) return N.Span.setCeil(this, v); // T77: viršutinio aukšto lubų tipas
      if (id === 'f-slabdir' && o && this.sel.kind === 'room') { if (v === 'x' || v === 'y') o.slabDir = v; else delete o.slabDir; return this.commit(); } // V2-E5: plokščių kryptis
      if (id === 'f-railh' && o) { o.rail = Object.assign({}, o.rail, { h: N.clamp(Math.round(v), 70, 120) }); return this.commit(); }
      if (id === 'f-ow' && o) { o.w = N.clamp(v, 30, o.kind === 'window' ? (N.winMaxW ? N.winMaxW(o) : N.WIN_MAX.w) : 600); return this.commit(); }
      if (id === 'f-oh' && o) { o.h = N.clamp(v, 30, o.kind === 'window' ? N.WIN_MAX.h : 300); return this.commit(); }
      if (id === 'f-os' && o) { o.sill = N.clamp(v, 0, 450); return this.commit(); }
      if (id === 'f-iw' && o) { o.w = v; delete o.size; return this.commit(); }
      if (id === 'f-id' && o) { o.d = v; delete o.size; return this.commit(); }
      if (id === 'f-ih' && o) { o.h = v; return this.commit(); }
      const U = (p.utilities = Object.assign({ water: 'city', sewer: 'city', solar: 0, recup: true }, p.utilities || {}));
      if (N.Norms && N.Norms.ui.input(this, id, v, live)) return;
      if (N.Attic && N.Attic.ui.input(this, el, live)) return;
      if (!live && N.FacadeUI && N.FacadeUI.change(this, id, el)) return; // Modulis C: visų langų profilis
      if (id === 'f-found') { p.exterior.foundation = v; return this.commit(); }
      if (id === 'f-struct') { p.exterior.structure = v; return this.commit(); }
      if (id === 'f-part') { p.exterior.partition = v; return this.commit(); }
      if (id === 'f-slab') { p.exterior.slabType = v; return this.commit(); }
      if (id === 'f-water') { U.water = v; return this.commit(); }
      if (id === 'f-sewer') { U.sewer = v; return this.commit(); }
      if (id === 'f-solar') { U.solar = N.clamp(v, 0, 30); return this.commit(); }
      if (id === 'f-recup') { U.recup = v === '1'; return this.commit(); }
      // sklypo matmenys – teksto laukai su kableliu (33,5), kad trupmena būtų rodoma lietuviškai nepriklausomai nuo naršyklės kalbos
      if (id === 'f-sw' || id === 'f-sd') { const x = parseFloat(String(v).replace(',', '.')); if (!isFinite(x)) return; p.site[id === 'f-sw' ? 'w' : 'd'] = N.clamp(x, 10, 200) * 100; return this.commit(); }
    },
    changedQuiet(live) {
      this.p._rev++;
      if (this.v3) this.v3.setProject(this.p);
      if (!live) this.commit();
    },
    keydown(e) {
      if ($('#dlg').open) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') { if (e.key === 'Escape') e.target.blur(); return; }
      if (!$('#start').hidden) return;
      if (this.walking) { if (e.key === 'Escape') this.stopWalk(); return; }
      const k = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      if (mod && k === 'z') { e.preventDefault(); return e.shiftKey ? this.redo() : this.undo(); }
      if (mod && k === 'y') { e.preventDefault(); return this.redo(); }
      if (mod && k === 'a') { e.preventDefault(); return; } // be fokuso lauke – ne viso puslapio žymėjimas
      if (mod && k === 'd') { e.preventDefault(); return this.duplicateSel(); }
      if (mod && k === 'c' && this.sel && !String(window.getSelection && window.getSelection()).length) { e.preventDefault(); return this.copySel(); }
      if (mod && k === 'v' && this.clip) { e.preventDefault(); return this.pasteClip(); }
      if (mod) return;
      if (e.key === 'Escape' && this.plan.tool === 'place' && this.lastCat) { e.preventDefault(); return this.setTool(this.lastCat); }
      if (e.key === 'Escape' && this.catMode) { e.preventDefault(); return this.setTool('select'); }
      if (e.key === 'Escape' && this.engPlace) { e.preventDefault(); this.engPlace = null; this.plan.render(); this.renderPanel(); return; }
      if (e.key === 'Escape' && N.Shell && N.Shell.escape()) { e.preventDefault(); return; } // E1.2: uždaro stalčių / „Kur esu“
      if (this.plan.key(e)) { e.preventDefault(); return; }
      if (e.code === 'Space') { this.plan.spaceDown = true; e.preventDefault(); return; }
      if (k === 'delete' || k === 'backspace') { e.preventDefault(); return this.deleteSel(); }
      if (k === 'r') {
        if (this.plan.tool === 'place') { this.plan.toolOpt.rot = ((this.plan.toolOpt.rot || 0) + 90) % 360; this.plan.render(); return; }
        return this.rotateSel(90);
      }
      if (k === 'f') return this.plan.fit();
      if (k === '3') return this.toggleBig();
      if (k === '?') return this.help();
      if (e.key.startsWith('Arrow') && this.sel) {
        const o = this.selObj(); if (!o) return;
        const st = e.shiftKey ? 10 : 1;
        const dx = k === 'arrowleft' ? -st : k === 'arrowright' ? st : 0, dy = k === 'arrowup' ? -st : k === 'arrowdown' ? st : 0;
        if (this.sel.kind === 'item') { o.x += dx; o.y += dy; }
        else if (this.sel.kind === 'room') o.pts = o.pts.map((v) => [v[0] + dx, v[1] + dy]);
        else return;
        e.preventDefault();
        return this.commit();
      }
      const map = { v: 'select', k: 'room', p: 'poly', w: 'wall', d: 'door', l: 'window', m: 'measure', s: 'stairs', b: this.step === 'ext' ? 'outdoor' : 'furniture', z: 'zone', i: 'eng' };
      if (map[k] && (STEP_TOOLS[this.step] || []).includes(map[k])) this.setTool(map[k]);
    },
  });

  /* ---------- Medžiagų pavyzdžiai ---------- */
  function swatch(c, m) {
    if (!m) return;
    const x = c.getContext('2d');
    const W = c.width, H = c.height;
    x.fillStyle = m.color; x.fillRect(0, 0, W, H);
    const dark = 'rgba(0,0,0,.14)', light = 'rgba(255,255,255,.16)';
    x.strokeStyle = dark; x.lineWidth = 1;
    const t = m.tex;
    if (t === 'wood' || t === 'deck') {
      for (let y = 0; y < H; y += 9) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); const o = (y * 7) % W; x.beginPath(); x.moveTo(o, y); x.lineTo(o, y + 9); x.stroke(); }
      x.strokeStyle = light; for (let i = 0; i < 14; i++) { const y = (i * 13) % H; x.beginPath(); x.moveTo((i * 17) % W, y + 3); x.lineTo((i * 17) % W + 18, y + 4); x.stroke(); }
    } else if (t === 'herring') {
      for (let i = -6; i < 12; i++) for (let j = -2; j < 6; j++) { x.beginPath(); const bx = i * 12, by = j * 12 + (i % 2) * 6; x.moveTo(bx, by); x.lineTo(bx + 12, by + 12); x.stroke(); x.beginPath(); x.moveTo(bx + 12, by); x.lineTo(bx, by + 12); x.stroke(); }
    } else if (t === 'tile' || t === 'stone' || t === 'marble' || t === 'paving' || t === 'panel') {
      const s = t === 'paving' ? 10 : t === 'panel' ? 22 : 20;
      x.strokeStyle = t === 'marble' ? 'rgba(0,0,0,.06)' : 'rgba(0,0,0,.2)';
      for (let i = 0; i <= W; i += s) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
      for (let j = 0; j <= H; j += s) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }
      if (t === 'marble' || t === 'stone') { x.strokeStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(Math.random() * W, 0); x.bezierCurveTo(Math.random() * W, H / 3, Math.random() * W, H / 2, Math.random() * W, H); x.stroke(); } }
    } else if (t === 'brick') {
      for (let j = 0; j < H; j += 7) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); for (let i = (j / 7) % 2 ? 0 : 10; i < W; i += 20) { x.beginPath(); x.moveTo(i, j); x.lineTo(i, j + 7); x.stroke(); } }
    } else if (t === 'sidingH' || t === 'seam') {
      const s = t === 'seam' ? 10 : 7;
      for (let j = 0; j < (t === 'seam' ? W : H); j += s) { x.beginPath(); if (t === 'seam') { x.moveTo(j, 0); x.lineTo(j, H); } else { x.moveTo(0, j); x.lineTo(W, j); } x.stroke(); }
    } else if (t === 'sidingV') {
      for (let i = 0; i < W; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
    } else if (t === 'rooftile') {
      for (let j = 0; j < H; j += 8) for (let i = (j / 8) % 2 ? -5 : 0; i < W; i += 10) { x.beginPath(); x.arc(i + 5, j, 5, 0, Math.PI); x.stroke(); }
    } else if (t === 'grass' || t === 'gravel' || t === 'carpet' || t === 'concrete' || t === 'plaster') {
      const n = t === 'grass' ? 260 : t === 'gravel' ? 200 : 120;
      for (let i = 0; i < n; i++) { x.fillStyle = Math.random() > 0.5 ? dark : light; x.globalAlpha = t === 'plaster' ? 0.25 : 0.6; x.fillRect(Math.random() * W, Math.random() * H, t === 'grass' ? 1 : 2, t === 'grass' ? 3 : 2); }
      x.globalAlpha = 1;
    } else if (t === 'water') {
      x.strokeStyle = 'rgba(255,255,255,.35)'; for (let j = 4; j < H; j += 8) { x.beginPath(); for (let i = 0; i <= W; i += 4) x.lineTo(i, j + Math.sin(i / 6 + j) * 2); x.stroke(); }
    }
  }
  N.swatch = swatch;

  function roofIcon(k) {
    const s = 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"';
    const w = '<path d="M14 36V22h32v14" fill="none" stroke="currentColor" stroke-width="2"/>';
    const r = {
      gable: '<path d="M8 23L30 6l22 17"/>', hip: '<path d="M8 23L20 8h20l12 15"/>', barn: '<path d="M14 23L30 4l16 19"/>',
      shed: '<path d="M8 24L52 10"/>', butterfly: '<path d="M8 10L30 20 52 10"/>', mansard: '<path d="M8 23l6-12 8-5h16l8 5 6 12"/>',
      flat: '<path d="M10 22h40M10 22v-3h40v3"/>', terrace: '<path d="M10 22h40M14 22v-7M22 22v-7M30 22v-7M38 22v-7M46 22v-7M14 15h32"/>', green: '<path d="M10 22h40"/><path d="M12 19c3-4 6 0 9-3s6 1 9-2 6 2 9-1 6 2 9 0" stroke="#4f8a3a"/>',
    }[k] || '';
    return `<svg viewBox="0 0 60 40"><g ${s}>${r}</g>${w}</svg>`;
  }

  window.addEventListener('DOMContentLoaded', () => App.init());
})();
