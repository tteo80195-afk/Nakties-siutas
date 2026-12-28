/* E1 sąsajos apvalkalas (P, UI-SHELL, 2026-12-19) – docs/KELIONE.md 1, 5, 6, 8 p.
   Vienas puslapis: 3D – pagrindinis vaizdas; 2D planas – keičiamo dydžio, suskleidžiamas langelis 3D apačioje kairėje
   (niekada neužlenda ant įrankių stulpelio #dock / #floors, 3D mygtukų ir skydelio #panel). Planas / Vidus / Išorė / Aplinka –
   įrankių rinkiniai tame pačiame puslapyje (N.App.setStep ir #steps li[data-step] veikia kaip anksčiau, išdėstymas nesikeičia);
   Sąmata / Statyba / Dokumentai – stalčiai virš puslapio (uždaromi mygtuku, Esc arba dar kartą paspaudus).
   Viršuje: „Lauke / Viduje“ (paspaudus – „1 aukštas · Virtuvė“ ir kur pereiti) ir kainos bei laiko juostelė (spustelėjus – sąmata).
   API: N.Shell.sync(app) – kviečia app.js renderSteps; N.Shell.toggleInset(), N.Shell.escape(), N.Shell.planInsets(),
        N.Shell.inset() → {w, h, off}; N.Shell.where() → {io: 'in'|'out', text, crumb}; N.Shell.price() → {total, months}.
   Langelio dydis ir suskleidimas – localStorage „nk-inset“. */
(function () {
  const N = (window.N = window.N || {});
  const $ = (q) => document.querySelector(q);
  const t = (s, v) => (N.t ? N.t(s, v) : v ? s.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m)) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LS = 'nk-inset';
  const DRAWERS = { cost: 'Sąmata', build: 'Statyba', docs: 'Dokumentai' };
  const TOOL_STEPS = ['plan', 'finish', 'ext'];
  const MIN_W = 260, MIN_H = 180, OFF_W = 200, OFF_H = 36;
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* privatus režimas */ } } };

  const S = (N.Shell = {
    app: null,
    last: { step: 'plan', zone: 'plan' }, // paskutinis įrankių rinkinys (stalčiui uždarius – grįžtama į jį)
    lastOut: 'out',
    ins: null, // {w, h, off}
    open: false, // „Lauke / Viduje“ iššokantis langas
    _price: { key: null, total: null, months: null, durKey: null },

    init(app) {
      if (this.app) return;
      this.app = app;
      setTimeout(() => this.fpsMeter(), 0);
      let st = null;
      try { st = JSON.parse(ls.get(LS) || 'null'); } catch (e) { st = null; }
      const r = this.area();
      this.ins = { w: st && st.w > 0 ? st.w : Math.round(N.clamp(r.w * 0.4, 340, 560)), h: st && st.h > 0 ? st.h : Math.round(N.clamp(r.h * 0.45, 280, 480)), off: !!(st && st.off) }; // kritikas: numatytai ~1/6 3D ploto (buvo ~1/3)
      this.apply(false);
      this.bind();
      setInterval(() => { // kamera pajudėjo į namą ar iš jo (ratukas, tempimas, „Rodyti visą namą“) – žyma atnaujinama
        if (!this.app.p || this.app.walking || document.hidden) return;
        const r = this.camRoom(), k = r ? r.id : '';
        if (k !== this._camK) { this._camK = k; this.renderWhere(); }
      }, 250);
      if (ls.get('nk-swap') === '1') this.setSwap(true, false);
      if (app.v3) setTimeout(() => app.v3 && app.v3.resize(), 0); // 3D dydis – pagal galutinį išdėstymą (kamera kadruojama setProject → fitView)
      if (N.UI && N.UI.a11y) { N.UI.a11y(document.body); this.watchA11y(); }
    },

    /* ---------- 2D langelis ---------- */
    /** 3D sritis (kur gali būti langelis): kairė ir apačia – 12 px nuo 3D kraštų, viršus – po 3D mygtukų juosta. */
    area() {
      const sw = this._swap && !document.getElementById('main').classList.contains('walk'); // E2: apkeista – didelis vaizdas yra 2D planas
      const v3 = sw ? $('#cv') : $('#v3'), bar = sw ? $('#inbar') : $('#v3 .v3bar');
      const R = v3 ? v3.getBoundingClientRect() : { left: 0, top: 0, right: 800, bottom: 600, width: 800, height: 600 };
      const B = bar ? bar.getBoundingClientRect() : null;
      const top = B && B.height ? B.bottom + 8 : R.top + 56;
      return { w: Math.max(MIN_W, R.width - 24), h: Math.max(MIN_H, R.bottom - 12 - top), r: R };
    },
    clamp() {
      const a = this.area();
      this.ins.w = Math.round(Math.min(Math.max(MIN_W, this.ins.w), a.w));
      this.ins.h = Math.round(Math.min(Math.max(MIN_H, this.ins.h), a.h));
    },
    apply(save) {
      const main = $('#main');
      if (!main || !this.ins) return;
      this.clamp();
      const { w, h, off } = this.ins;
      main.style.setProperty('--in-w', w + 'px');
      main.style.setProperty('--in-h', h + 'px');
      main.classList.toggle('inoff', off);
      const ex = off ? OFF_W : w;
      main.style.setProperty('--in-x', ex + 'px');
      // užuomina ir parinktys – 3D apačioje dešinėje nuo langelio; jei ten per siaura – 3D viršuje po mygtukų juosta
      const a = this.area(), room = a.r.width - 24 - ex - 12;
      const bot = $('#bottom');
      if (bot) {
        if (room >= 300) Object.assign(bot.style, { left: `calc(var(--tools) + ${ex + 24}px)`, right: 'calc(var(--side) + 12px)', top: '', bottom: '24px' });
        else {
          const bar = $('#v3 .v3bar'), B = bar ? bar.getBoundingClientRect() : null, mr = main.getBoundingClientRect();
          Object.assign(bot.style, { left: 'calc(var(--tools) + 12px)', right: 'calc(var(--side) + 12px)', bottom: 'auto', top: Math.round((B ? B.bottom : a.r.top + 48) - mr.top + 8) + 'px' });
        }
      }
      // stalčius (Sąmata / Statyba / Dokumentai) platesnis už skydelį, bet neuždengia 2D langelio
      { const mr = main.getBoundingClientRect(), tools = parseFloat(getComputedStyle(main).getPropertyValue('--tools')) || 194, pw = innerWidth <= 1350 ? 324 : 356;
        main.style.setProperty('--dw', Math.round(Math.max(pw, Math.min(560, mr.width - 12 - (tools + 12 + ex + 12)))) + 'px'); }
      const fold = $('#inFold');
      if (fold) {
        fold.setAttribute('aria-expanded', String(!off));
        fold.title = off ? t('Išskleisti 2D plano langelį (3)') : t('Suskleisti 2D plano langelį (3)');
        const sp = fold.querySelector('span'); if (sp) sp.textContent = off ? t('Išskleisti') : t('Suskleisti');
      }
      if (save) ls.set(LS, JSON.stringify(this.ins));
      const A = this.app;
      if (A && A.plan && A.p) { A.plan.render(); if (A.renderMini) A.renderMini(); }
      this.frame3d();
    },
    inset() { return Object.assign({}, this.ins); },
    setInset(o, save = true) { Object.assign(this.ins, o || {}); this.apply(save); const A = this.app; if (A && A.plan && !this.ins.off) setTimeout(() => A.plan.fit(), 30); },
    toggleInset() {
      const A = this.app;
      if (A && A.walking) { A.stopWalk(); return; }
      this.setInset({ off: !this.ins.off });
    },
    /** Plano „rodyti viską“ paraštės langelyje: viršuje – langelio juosta, dešinėje apačioje – mastelio mygtukai. */
    planInsets() {
      const main = $('#main');
      if (main && main.classList.contains('walk')) return { l: 10, t: 10, r: 10, b: 10 };
      return { l: 16, t: 46, r: 62, b: 16 };
    },

    /* ---------- E2: 2D ↔ 3D apkeitimas (kritikas 7, Cedreo) ---------- */
    /** Apkeista: 2D planas – didelis vaizdas, 3D – langelyje. Būsena – localStorage „nk-swap“. */
    swapped() { return !!this._swap; },
    setSwap(on, save = true) {
      on = !!on;
      this._swap = on;
      const main = $('#main');
      if (main) main.classList.toggle('swap', on);
      if (on && this.ins && this.ins.off) { this.ins.off = false; this.apply(save); }
      const b = $('#inSwap');
      if (b) {
        b.setAttribute('aria-pressed', String(on));
        b.title = on ? t('Apkeisti atgal: 3D – didelis vaizdas, 2D planas – langelyje') : t('Apkeisti 2D ir 3D: 2D planas – didelis vaizdas, 3D – langelyje');
      }
      if (save) ls.set('nk-swap', on ? '1' : '0');
      const A = this.app;
      setTimeout(() => { this.frame3d(); if (A && A.v3) A.v3.resize(); if (A && A.plan && A.p) A.plan.fit(); }, 30);
      return on;
    },
    toggleSwap() { return this.setSwap(!this._swap); },

    /* ---------- E2: kameros tipai, figūrėlė, išsaugoti vaizdai ---------- */
    /** Projekto figūrėlės nustatymai (ūgis, spalva) → 3D (įkėlus kitą projektą). */
    syncFig() {
      const A = this.app, v = A && A.v3, S0 = A && A.p && A.p.settings;
      if (!v || !S0) return;
      const h = N.clamp(S0.userHeight || 180, 100, 230);
      if (v.userHeight !== h) v.setUserHeight(h);
      const c = S0.figColor || 'yellow';
      if (v.figColor !== c && v.setFigColor) v.setFigColor(c);
    },
    camType() { const v = this.app && this.app.v3; return v ? v.camType || 'top' : 'top'; },
    renderCam() {
      this.frame3d();
      const ct = this.camType();
      const ins = !!(this.app && this.app.v3 && this.app.v3.inside && this.app.v3.inside()); // kritikas 2 (7): „Viduje“ akių lygyje – ne „Iš viršaus“
      if (!ins && this._inHint && this.app.setHint && ($('#hint') || {}).textContent === this._inHint) { this.app.setHint(''); this._inHint = null; } // išėjus iš kambario – „Viduje …“ užuomina nebetinka
      document.querySelectorAll('#v3cam [data-cam]').forEach((b) => { const on = b.dataset.cam === ct && !ins; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      // kritikas 3: figūrėlės ūgis lengvai randamas – trečiu / pirmu asmeniu matomas mygtukas „Ūgis 1,80 m“ (atidaro figūrėlės langelį)
      { const fb = $('#v3fig'); if (fb && this.app && this.app.p) { const hM = N.clamp(((this.app.p.settings || {}).userHeight || 180) / 100, 1, 2.3); fb.hidden = ct === 'top' && !this.app.walking; fb.textContent = t('Ūgis {h} m', { h: hM.toFixed(2).replace('.', ',') }); } }
      { const fr = $('#v3free'); if (fr) fr.hidden = !(this.app && this.app.walking); } // J3: „Ištrauk mane“ – tik vaikštant
      this.renderInTitle();
      if (this.popOpen) this.renderPop3();
    },
    setPop3(on) {
      this.popOpen = !!on;
      const pop = $('#v3pop'), b = $('#v3views');
      if (!pop) return;
      pop.hidden = !this.popOpen;
      if (b) { b.setAttribute('aria-expanded', String(this.popOpen)); b.classList.toggle('on', this.popOpen); }
      if (this.popOpen) this.renderPop3();
    },
    renderPop3() {
      const A = this.app, pop = $('#v3pop');
      if (!A || !A.p || !pop) return;
      const S0 = A.p.settings || {}, hM = N.clamp((S0.userHeight || 180) / 100, 1, 2.3), col = S0.figColor || 'yellow';
      const views = Array.isArray(A.p.views) ? A.p.views : [];
      const tn = { top: 'Iš viršaus', third: 'Trečiu asmeniu', first: 'Pirmu asmeniu' };
      const fc = N.FIG_COLORS || { yellow: { name: 'Geltona' }, white: { name: 'Balta' }, black: { name: 'Juoda' } };
      const eyeTx = t('Akys – {h} m virš grindų. Figūrėlė matoma iš viršaus ir trečiu asmeniu.', { h: (hM * 0.93).toFixed(2).replace('.', ',') });
      if (document.activeElement && document.activeElement.id === 'v3h') { const m = pop.querySelector('.mu'); if (m) m.textContent = eyeTx; return; } // rašant ūgį – langelio neperpiešiame
      pop.innerHTML = `<h3>${esc(t('Figūrėlė'))}</h3>
        <label class="f">${esc(t('Ūgis, m'))}<input id="v3h" type="number" min="1" max="2.3" step="0.05" value="${hM.toFixed(2)}" aria-label="${esc(t('Figūrėlės ūgis, m (1,0–2,3)'))}"></label>
        <div class="wseg" role="radiogroup" aria-label="${esc(t('Figūrėlės spalva'))}">${Object.keys(fc).map((k) => `<button type="button" role="radio" data-figc="${k}" class="${k === col ? 'on' : ''}" aria-checked="${k === col}">${esc(t(fc[k].name))}</button>`).join('')}</div>
        <p class="mu">${esc(eyeTx)}</p>
        <h3>${esc(t('Grafika'))}</h3>
        <label class="f">${esc(t('Kokybė'))}<select id="v3q" aria-label="${esc(t('Grafikos kokybė'))}">${[['auto', 'Automatinė'], ['low', 'Žema'], ['med', 'Vidutinė'], ['high', 'Aukšta']].map(([k, n]) => `<option value="${k}"${(A.v3 && A.v3.gfxPref || 'auto') === k ? ' selected' : ''}>${esc(t(n))}${k === 'auto' && A.v3 && A.v3.gfxLevel ? ' – ' + esc(t(N.GFX_LEVELS[A.v3.gfxLevel].name)) : ''}</option>`).join('')}</select></label>
        <label class="chk"><input type="checkbox" id="v3fps"${N.LS && N.LS.get('nk-fps') ? ' checked' : ''}> ${esc(t('Rodyti kadrų dažnį (FPS)'))}</label>
        <h3>${esc(t('Išsaugoti vaizdai'))}</h3>
        <button type="button" id="v3save" class="btn sm">${esc(t('Išsaugoti vaizdą'))}</button>
        ${views.length ? `<ul>${views.map((v, i) => `<li><button type="button" class="btn sm vgo" data-vgo="${i}" title="${esc(t('Grįžti į šį vaizdą'))}">${esc(v.name || t('Vaizdas {n}', { n: i + 1 }))} · ${esc(t(tn[v.type] || tn.top))}</button><button type="button" class="btn sm" data-vdel="${i}" aria-label="${esc(t('Ištrinti vaizdą „{n}“', { n: v.name || i + 1 }))}" title="${esc(t('Ištrinti vaizdą'))}">×</button></li>`).join('')}</ul>` : `<p class="mu">${esc(t('Dar nėra. Pasirinkite kampą ir spauskite „Išsaugoti vaizdą“ – vėliau grįšite vienu paspaudimu.'))}</p>`}`;
    },
    /** Projekto nustatymo pakeitimas be 3D perstatymo: istorija (atšaukiama) ir išsaugojimas. */
    _projTouch() {
      const A = this.app;
      if (!A || !A.p || A.viewOnly) return;
      if (A.hist && A.hist.commit(A.p)) A.save();
      if (A.renderUndo) A.renderUndo();
    },
    setFigHeight(m, commit = true) {
      const A = this.app;
      if (!A || !A.p || !isFinite(m)) return null;
      const cm = Math.round(N.clamp(m, 1, 2.3) * 100);
      A.p.settings.userHeight = cm;
      if (A.v3) A.v3.setUserHeight(cm);
      { const fb = $('#v3fig'); if (fb) fb.textContent = t('Ūgis {h} m', { h: (cm / 100).toFixed(2).replace('.', ',') }); }
      if (commit) this._projTouch();
      return cm;
    },
    setFigColor(c) {
      const A = this.app;
      if (!A || !A.p || !(N.FIG_COLORS || {})[c]) return null;
      A.p.settings.figColor = c;
      if (A.v3 && A.v3.setFigColor) A.v3.setFigColor(c);
      this._projTouch();
      if (this.popOpen) this.renderPop3();
      return c;
    },
    /** Išsaugo dabartinį 3D vaizdą į p.views ({ name, type, pos, target, level? }). */
    saveView(name) {
      const A = this.app;
      if (!A || !A.p || !A.v3 || !A.v3.viewState) return null;
      if (!Array.isArray(A.p.views)) A.p.views = [];
      const v = A.v3.viewState(name || t('Vaizdas {n}', { n: A.p.views.length + 1 }));
      A.p.views.push(v);
      this._projTouch();
      if (this.popOpen) this.renderPop3();
      if (A.toast) A.toast(t('Vaizdas „{n}“ išsaugotas', { n: v.name }));
      return v;
    },
    goView(i) {
      const A = this.app, v = A && A.p && Array.isArray(A.p.views) ? A.p.views[i] : null;
      if (!v || !A.v3) return false;
      if (A.p.settings.userHeight) A.v3.setUserHeight(N.clamp(A.p.settings.userHeight, 100, 230));
      const ok = A.v3.goView(v);
      this.renderCam();
      return ok;
    },
    delView(i) {
      const A = this.app;
      if (!A || !A.p || !Array.isArray(A.p.views) || !A.p.views[i]) return;
      A.p.views.splice(i, 1);
      if (!A.p.views.length) delete A.p.views;
      this._projTouch();
      if (this.popOpen) this.renderPop3();
    },

    /* ---------- Stalčiai ---------- */
    drawer() { const A = this.app; return A && DRAWERS[A.step] ? A.step : null; },
    closeDrawer() {
      const A = this.app;
      if (!A || !this.drawer()) return false;
      const z = this.last.zone;
      A.setStep(z === 'out' ? 'out' : z === 'site' ? 'site' : this.last.step || 'plan');
      return true;
    },
    escape() {
      if (this.open) { this.setWhere(false); return true; }
      if (this.popOpen) { this.setPop3(false); return true; }
      return this.closeDrawer();
    },

    /* ---------- Sinchronizavimas (app.js renderSteps) ---------- */
    sync(app) {
      if (!this.app) this.init(app);
      const A = this.app, z = A.zone ? A.zone() : A.step;
      if (TOOL_STEPS.includes(A.step)) {
        this.last = { step: A.step, zone: z };
        if (z === 'out' || z === 'site') this.lastOut = z;
      }
      const d = this.drawer(), bar = $('#dbar');
      if (d) this._fromDrawer = this._zone === 'in';
      if (d) document.body.dataset.drawer = d; else delete document.body.dataset.drawer;
      if (bar) {
        bar.hidden = !d;
        if (d) $('#dtitle').textContent = t(DRAWERS[d]);
      }
      $('#panel').setAttribute('aria-label', d ? t(DRAWERS[d]) : t('Skydelis'));
      this.zoneWords(A);
      this.syncFig();
      this.frame3d();
      this.insideView(A, z);
      this.renderWhere();
      this.renderPrice();
    },
    /** Kritikas 1 (17): prie zonų – ne pliki skaičiai, o „2 be kainos“ / „1 tikrinti“ (skaičius + žodis, paaiškinimas – užuominoje). */
    /** A15: namas dar braižomas (mažiau nei 2 patalpos arba nėra lauko durų) – „tikrinti“ / klaidų ženkleliai nerodomi. */
    isDraft(A) {
      const p = A && A.p;
      if (!p) return false;
      const rooms = (p.rooms || []).filter((r) => !N.isOutdoor(r));
      const extDoor = (p.openings || []).some((o) => o.kind === 'door' && ((N.DOOR_TYPES && (N.DOOR_TYPES[o.cat] || N.DOOR_TYPES[o.type]) || {}).ext));
      return rooms.length < 2 || !extDoor;
    },
    zoneWords(A) {
      const v = A.zoneIssues ? A.zoneIssues() : {};
      const draft = this.isDraft(A);
      document.querySelectorAll('#steps .zc,#steps .nbad').forEach((b) => { b.style.display = draft ? 'none' : ''; if (draft) b.title = t('Kol namas braižomas (nėra lauko durų ar tik viena patalpa), patikra nerodoma'); });
      if (draft) { document.querySelectorAll('#steps li.hz').forEach((li) => li.classList.remove('hz')); return; }
      document.querySelectorAll('#steps .zc').forEach((b) => {
        const x = v[b.dataset.zc] || { price: [], norm: [] }, n = x.price.length + x.norm.length;
        const w = x.price.length && x.norm.length ? t('trūkumai') : x.price.length ? t('be kainos') : t('tikrinti');
        b.textContent = n + ' ' + w;
        b.closest('li').classList.add('hz');
      });
      document.querySelectorAll('#steps li.hz').forEach((li) => { if (!li.querySelector('.zc,.nbad')) li.classList.remove('hz'); });
      this.badgeWords();
    },
    /** Normų klaidų ženklelis (norms.js, „Sąmata“) – irgi skaičius su žodžiu: „1 klaida“, „3 klaidos“. */
    badgeWords() {
      if (this.isDraft(this.app)) { document.querySelectorAll('#steps .nbad').forEach((b) => { b.style.display = 'none'; }); return; } // A15
      document.querySelectorAll('#steps .nbad').forEach((b) => {
        const tx = b.textContent.trim();
        if (!/^\d+$/.test(tx)) return;
        const n = +tx, w = N.plural ? N.plural(n, 'klaida', 'klaidos', 'klaidų') : 'klaidos';
        b.textContent = n + ' ' + t(w);
        b.closest('li').classList.add('hz');
      });
    },
    /** Kritikas 1 (6), kritikas 2 (7): „Vidus“ / „Viduje“ – 3D kamera kambaryje akių lygyje (pažymėtas arba didžiausias šio aukšto
        kambarys, figūrėlės akių aukštis), tik šis aukštas be stogo; tempiant – apsidairoma, ratukas – žengti. „Lauke“ (ir Planas) –
        atgal į namo vaizdą iš lauko. Grįžus iš stalčiaus (Sąmata / Statyba / Dokumentai) kamera lieka ten pat. */
    insideView(A, z) {
      if (DRAWERS[z]) return; // stalčiai kameros nekeičia
      const prev = this._zone, back = this._fromDrawer;
      this._zone = z;
      this._fromDrawer = false;
      const v = A.v3;
      if (z !== 'in') {
        if (prev !== z && v && !A.walking && v.inside && v.inside()) this.outsideView(A, z);
        return;
      }
      if (prev === 'in' && !back) return;
      if (!v || !A.p) return;
      if (prev !== 'in') this._cutPrev = !!A.cutaway;
      A.cutaway = true;
      v.setFocusLevel(A.level);
      v.setCutaway(true);
      const b = $('#v3cut'); if (b) b.classList.toggle('on', true);
      if (back) return; // grįžus iš stalčiaus – kamera ten pat
      this.enterInside(A);
    },
    /** Kambarys „Viduje“ vaizdui: pažymėtas (ar jame esantis daiktas) šiame aukšte, kitaip – didžiausias šio aukšto kambarys. */
    insideRoom(A, id) {
      const rooms = A.p.rooms.filter((r) => r.level === A.level && !N.isOutdoor(r) && r.pts && r.pts.length >= 3);
      if (id) { const r = rooms.find((q) => q.id === id); if (r) return r; }
      const s = A.sel, o = s && A.selObj ? A.selObj() : null;
      if (o && s.kind === 'room' && rooms.includes(o)) return o;
      if (o && (s.kind === 'item' || s.kind === 'opening') && o.x != null) { const r = this.roomAt(o.x, o.y, A.level); if (r) return r; }
      return rooms.reduce((best, r) => { const a = Math.abs(N.G.area(r.pts)); return !best || a > best.a ? { r, a } : best; }, null)?.r || null;
    },
    /** Kamera į kambarį akių lygyje (kritikas 2 (7)). Grąžina kambarį arba null (šiame aukšte kambarių nėra – lieka vaizdas iš viršaus be stogo). */
    enterInside(A, id) {
      A = A || this.app;
      const v = A && A.v3;
      if (!v || !A.p) return null;
      if (A.walking) A.stopWalk();
      const r = this.insideRoom(A, id);
      if (!r || !v.insideView) { this.topInside(A); return null; }
      if (!A.cutaway) { A.cutaway = true; v.setFocusLevel(A.level); v.setCutaway(true); const b = $('#v3cut'); if (b) b.classList.add('on'); }
      const eye = N.clamp((A.p.settings && A.p.settings.userHeight) || 180, 100, 230) * 0.93;
      v.insideView(r, eye);
      this._inRoom = r.id;
      // užuomina – įrankių užuominos vietoje (ne 3D apačioje, kur ją dengtų 2D langelis); po setStep → setTool('select')
      const tx = t('Viduje: „{r}“, akių lygyje. Tempkite – apsidairyti, ratukas – žengti; „Pirmu asmeniu“ – vaikščioti.', { r: r.name || t('Kambarys') });
      setTimeout(() => { if (A.setHint && A.v3 && A.v3.inside && A.v3.inside()) { A.setHint(tx, true); this._inHint = tx; } }, 0);
      this.renderCam();
      return r;
    },
    /** Kritikas 4 (6): perjungus į rūsį (−1, −2) 3D rodo rūsį – „Be stogo“ (pjūvis to aukšto, aukštesni paslėpti, žemė su iškasa),
        kamera į rūsio kambarius (ar namo pėdsaką, jei rūsys tuščias). Grįžus į antžeminį aukštą – „Be stogo“ kaip buvo prieš rūsį. */
    levelView(A, idx, prev) {
      const v = A && A.v3;
      if (!v || !A.p || A.walking || v.mode === 'walk') return;
      const btn = $('#v3cut');
      if (idx < 0) {
        if (!A.cutaway) { this._basCut = true; A.cutaway = true; v.setCutaway(true); if (btn) btn.classList.add('on'); }
        v.setFocusLevel(idx);
        this.topInside(A, idx, 0.6);
        this.renderCam();
      } else if (prev != null && prev < 0) {
        if (this._basCut && A.cutaway) { A.cutaway = false; v.setCutaway(false); if (btn) btn.classList.remove('on'); }
        this._basCut = false;
        v.fitView();
        this.renderCam();
      }
    },
    /** Atsarginis: aukšte kambarių nėra – iš viršaus į aukštą be stogo (kaip E1). li – aukštas (numatytai A.level), phi – kampas nuo vertikalės. */
    topInside(A, li, phi) {
      const v = A.v3;
      try {
        if (li == null) li = A.level;
        let pts = A.p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts && r.pts.length >= 3).flatMap((r) => r.pts);
        if (!pts.length && phi != null) pts = A.p.rooms.filter((r) => !N.isOutdoor(r) && r.pts && r.pts.length >= 3).flatMap((r) => r.pts); // tuščias rūsys – namo pėdsakas
        const o = v.orbit;
        if (!pts.length || !o || !o.target || !v._applyOrbit) return;
        const bb = N.G.bbox(pts), m = (c) => c / 100;
        const z0 = N.levelZ ? m(N.levelZ(A.p, li)) : 0;
        o.target.set(m((bb.x0 + bb.x1) / 2), z0 + 1.0, m((bb.y0 + bb.y1) / 2));
        const R = Math.max(3, Math.hypot(m(bb.x1 - bb.x0), m(bb.y1 - bb.y0)) / 2), fov = ((v.cam && v.cam.fov) || 50) * Math.PI / 180;
        o.phi = phi != null ? phi : 0.72;
        o.radius = (R / Math.sin(fov / 2)) * 0.95;
        v._applyOrbit();
        v.dirty = true;
      } catch (e) { console.warn('N.Shell vidus', e); }
    },
    /** „Lauke“ (ir Planas) po „Viduje“: namas iš lauko, „Be stogo“ – kaip buvo prieš „Vidų“. */
    outsideView(A, z) {
      const v = A.v3;
      if (!v) return;
      this._inRoom = null;
      if (z === 'plan' && this._cutPrev === false && A.cutaway) { A.cutaway = false; v.setCutaway(false); const b = $('#v3cut'); if (b) b.classList.remove('on'); }
      v.fitView();
      this.renderCam();
    },
    /** Kritikas 2 (16): atvertas 2D langelis – 3D kadras (namas) centruojamas likusioje matomoje 3D dalyje (N.App.v3.setFrame). */
    frame3d() {
      const A = this.app, v = A && A.v3, main = $('#main');
      if (!v || !v.setFrame || !main) return null;
      let f = null;
      if (!main.classList.contains('walk') && !this._swap && this.ins && !this.ins.off) {
        const R = $('#v3').getBoundingClientRect(), C = $('#cv').getBoundingClientRect(), bar = $('#v3 .v3bar'), B = bar ? bar.getBoundingClientRect() : null;
        if (R.width > 0 && R.height > 0 && C.width > 0 && C.height > 0) {
          const W = R.width, H = R.height, top = B && B.height ? Math.max(0, B.bottom - R.top + 4) : 0;
          const iw = C.right - R.left + 8, ih = R.bottom - C.top + 8;
          const right = { x0: iw, y0: top, x1: W, y1: H }, above = { x0: 0, y0: top, x1: W, y1: H - ih };
          const sc = (r) => { const w = r.x1 - r.x0, h = r.y1 - r.y0; return w > 80 && h > 80 ? Math.min(w / 1.5, h) : 0; }; // namas ~1,5 : 1
          const r = sc(right) >= sc(above) ? right : above;
          if (sc(r) > 0) f = { dx: (r.x0 + r.x1) / 2 - W / 2, dy: (r.y0 + r.y1) / 2 - H / 2, w: r.x1 - r.x0, h: r.y1 - r.y0 };
        }
      }
      v.setFrame(f);
      return f;
    },
    /** Kadrų dažnio rodiklis 3D kampe (įjungiamas „Vaizdai“ → „Rodyti kadrų dažnį“): FPS, kokybės lygis. */
    fpsMeter() {
      const on = N.LS && N.LS.get('nk-fps');
      let el = document.getElementById('fpsm');
      if (!on) { if (el) el.remove(); clearInterval(this._fpsI); this._fpsI = null; return; }
      if (!el) { el = document.createElement('div'); el.id = 'fpsm'; el.className = 'fpsm'; el.setAttribute('aria-live', 'off'); const v = document.getElementById('v3'); (v || document.body).appendChild(el); }
      if (this._fpsI) return;
      this._fpsI = setInterval(() => { const v = this.app && this.app.v3; if (!v || !v.getQuality) return; const q = v.getQuality(); el.textContent = (q.fps ? q.fps + ' FPS · ' : '– FPS · ') + t(q.name || ''); }, 500);
    },
    /** J4: 2D langelio antraštė vaikštant – „2D planas · 2 aukštas“ (minižemėlapis rodo figūrėlės aukštą). */
    renderInTitle() {
      const el = $('#inTitle'), A = this.app;
      if (!el || !A || !A.p) return;
      const W = A.walking && A.plan && A.plan.walker;
      const L = W ? N.getLevel(A.p, W.level) : null;
      const txt = t('2D planas') + (L ? ' · ' + (N.levelName ? N.levelName(W.level) : t('{n} aukštas', { n: W.level + 1 })) : '');
      if (el.textContent !== txt) el.textContent = txt;
    },
    /** Vaikštant – „Lauke / Viduje · aukštas · kambarys“ pagal figūrėlės vietą (ne dažniau nei kas 150 ms). */
    onWalk() {
      if (this._wt) return;
      this._wt = setTimeout(() => { this._wt = null; this.renderWhere(); this.renderInTitle(); }, 150);
    },

    /* ---------- „Lauke / Viduje“ ---------- */
    roomAt(x, y, level) {
      const A = this.app;
      return (A.p.rooms || []).find((r) => r.level === level && !N.isOutdoor(r) && r.pts && r.pts.length >= 3 && N.G.inPoly([x, y], r.pts)) || null;
    },
    /** Kambarys, kurio tūryje yra 3D kamera (nuo grindų iki lubų), arba null – kamera lauke / virš namo. */
    camRoom() {
      const A = this.app, v = A && A.v3, c = v && v.cam && v.cam.position;
      if (!c || !A.p) return null;
      const x = c.x * 100, y = c.z * 100, h = c.y * 100;
      return (A.p.rooms || []).find((r) => {
        if (N.isOutdoor(r) || !r.pts || r.pts.length < 3) return false;
        const L = N.getLevel(A.p, r.level), z = N.levelZ(A.p, r.level) + (N.Arch && N.Arch.floorOff ? N.Arch.floorOff(A.p, r) : 0);
        return h > z && h < N.levelZ(A.p, r.level) + ((L && L.height) || 270) && N.G.inPoly([x, y], r.pts);
      }) || null;
    },
    /** Kur esu: io – 'in' (Viduje) arba 'out' (Lauke); crumb – „1 aukštas · Virtuvė“ arba „Išorė“ / „Aplinka“. */
    where() {
      const A = this.app;
      if (!A || !A.p) return { io: 'in', text: t('Viduje'), crumb: '' };
      let io, room = null, camLv = null;
      const W = A.walking && A.plan && A.plan.walker;
      let empty = false;
      if (W) {
        room = this.roomAt(W.x, W.y, W.level); io = room ? 'in' : 'out';
        // kritikas 3 (2): rūsys ar aukštas be patalpų – figūrėlė namo pėdsake, tai „Viduje · Rūsys −2 · tuščias aukštas“, ne „Lauke“
        if (!room && W.level !== 0 && !(A.p.rooms || []).some((r) => r.level === W.level && !N.isOutdoor(r))) { io = 'in'; empty = true; }
      }
      else {
        // e1228 6: žyma rodo, kur yra KAMERA (žiūrint į namą iš viršaus ar iš kiemo – „Lauke“ bet kuriame įrankių rinkinyje), ne kuris rinkinys atidarytas
        const C = this.camRoom();
        io = C ? 'in' : 'out';
        if (C) { camLv = C.level; room = C; }
        const s = A.sel, o = !C && s && A.selObj ? A.selObj() : null; // iš lauko – pažymėtas kambarys; viduje – tas, kuriame kamera
        if (o && s.kind === 'room') room = o;
        else if (o && (s.kind === 'item' || s.kind === 'opening') && o.x != null) room = this.roomAt(o.x, o.y, o.level != null ? o.level : A.level);
      }
      let crumb;
      const zn = W ? 'site' : this.drawer() ? this.last.zone : A.zone ? A.zone() : 'out';
      if (io === 'in' || (!W && zn !== 'out' && zn !== 'site')) crumb = [N.levelName ? t(N.levelName(W ? W.level : camLv != null ? camLv : A.level)) : '', room && !N.isOutdoor(room) ? room.name : '', empty ? t('tuščias aukštas') : ''].filter(Boolean).join(' · ');
      else {
        crumb = [zn === 'site' ? t('Aplinka') : t('Išorė'), room ? room.name : ''].filter(Boolean).join(' · ');
      }
      return { io, text: io === 'in' ? t('Viduje') : t('Lauke'), crumb };
    },
    renderWhere() {
      const b = $('#whereBtn');
      if (!b) return;
      const w = this.where();
      b.dataset.io = w.io;
      $('#whereIO').textContent = w.text;
      const c = $('#whereCrumb');
      c.textContent = w.crumb;
      c.hidden = !w.crumb; // kritikas 1 (6): „Viduje · 1 aukštas · Virtuvė“ matoma visada; paspaudus – kur pereiti
      const A = this.app;
      if (A && A.walking) document.body.dataset.walk = '1'; else delete document.body.dataset.walk;
      b.setAttribute('aria-expanded', String(this.open));
      b.setAttribute('aria-label', t('Kur esu: {w}', { w: w.text }) + (w.crumb ? ' – ' + w.crumb : '') + '. ' + t('Spustelėkite, kad pereitumėte į kitą aukštą ar kambarį'));
      if (this.open) this.renderPop(w);
    },
    renderPop(w) {
      const A = this.app, pop = $('#wherePop');
      if (!A || !A.p || !pop) return;
      const levels = (A.p.levels || []).map((l) => l.idx).sort((a, b) => b - a);
      const rooms = A.p.rooms.filter((r) => r.level === A.level && !N.isOutdoor(r) && r.pts && r.pts.length >= 3).sort((a, b) => String(a.name).localeCompare(String(b.name), 'lt'));
      const selId = A.sel && A.sel.kind === 'room' ? A.sel.id : null;
      const z = this.drawer() ? this.last.zone : A.zone();
      let h = `<p class="wcr" id="wherePath">${esc(w.text)}${w.crumb ? ' · ' + esc(w.crumb) : ''}</p>`;
      h += `<div class="wseg" role="group" aria-label="${esc(t('Lauke ar viduje'))}"><button type="button" data-wio="in" class="${w.io === 'in' ? 'on' : ''}" aria-pressed="${w.io === 'in'}">${esc(t('Viduje'))}</button><button type="button" data-wio="out" class="${w.io === 'out' ? 'on' : ''}" aria-pressed="${w.io === 'out'}">${esc(t('Lauke'))}</button></div>`;
      if (w.io === 'out') {
        h += `<h3>${esc(t('Lauke'))}</h3><div class="wlist">` + [['out', 'Išorė'], ['site', 'Aplinka']].map(([k, n]) => `<button type="button" data-wzone="${k}" class="${z === k ? 'on' : ''}">${esc(t(n))}</button>`).join('') + '</div>';
      }
      h += `<h3>${esc(t('Aukštas'))}</h3><div class="wlist">` + levels.map((i) => `<button type="button" data-wlv="${i}" class="${i === A.level ? 'on' : ''}">${esc(t(N.levelName(i)))}</button>`).join('') + '</div>';
      h += `<h3>${esc(t('Kambarys'))}</h3>` + (rooms.length ? '<div class="wlist wrooms">' + rooms.map((r) => `<button type="button" data-wroom="${esc(r.id)}" class="${r.id === selId ? 'on' : ''}">${esc(r.name || t('Kambarys'))}</button>`).join('') + '</div>' : `<p class="mu">${esc(t('Šiame aukšte kambarių dar nėra.'))}</p>`);
      pop.innerHTML = h;
    },
    setWhere(open) {
      this.open = !!open;
      $('#wherePop').hidden = !this.open;
      this.renderWhere();
    },
    whereClick(b) {
      const A = this.app;
      if (!A || !A.p) return;
      const z = this.drawer() ? this.last.zone : A.zone();
      if (b.dataset.wio === 'in') { if (z === 'out' || z === 'site' || this.drawer()) A.setStep(z === 'plan' ? 'plan' : 'finish'); if (!this.camRoom()) this.enterInside(A); } // kritikas 2 (7): kamera – kambaryje akių lygyje
      else if (b.dataset.wio === 'out') { if (!(z === 'out' || z === 'site') || this.drawer()) A.setStep(this.lastOut || 'out'); if (this.camRoom()) this.outsideView(A, A.zone()); }
      else if (b.dataset.wzone) A.setStep(b.dataset.wzone);
      else if (b.dataset.wlv != null) { if (this.drawer()) this.closeDrawer(); A.setLevel(+b.dataset.wlv); if (this._zone === 'in' && A.v3 && A.v3.inside && A.v3.inside()) this.enterInside(A); }
      else if (b.dataset.wroom) {
        const r = A.p.rooms.find((q) => q.id === b.dataset.wroom);
        if (!r) return;
        if (z === 'out' || z === 'site' || this.drawer()) A.setStep(z === 'plan' ? 'plan' : 'finish');
        if (r.level !== A.level) A.setLevel(r.level);
        A.select({ kind: 'room', id: r.id });
        if (this._zone === 'in' || (A.v3 && A.v3.inside && A.v3.inside())) this.enterInside(A, r.id); // kritikas 2 (7): į tą kambarį
      }
      this.renderWhere();
    },

    /* ---------- Kainos ir laiko juostelė ---------- */
    /** Suma – sąmata (N.Core.derive(p).cost.total, ta pati kaip „Sąmata“), trukmė – P50 iš statybų grafiko (Monte Karlo, kaip sąmatos KPI). */
    price() { return { total: this._price.total, months: this._price.months }; },
    renderPrice() {
      const A = this.app, el = $('#pstrip');
      if (!A || !el) return;
      const p = A.p;
      if (!p) { el.hidden = true; return; }
      el.hidden = false;
      const C = N.Core || {}, key = [p.id, p._rev || 0, N.PRICES_REV || 0, N.LANG || '', (C.Price && C.Price.optsKey && C.Price.optsKey(p)) || ''].join('|'); // + priedų nustatymai (kaip N.Core.derive raktas) – juostelė nebelieka sena
      if (key === this._price.key) return;
      this._price.key = key;
      clearTimeout(this._pt);
      this._pt = setTimeout(() => this.computePrice(key), 30);
    },
    computePrice(key) {
      const A = this.app, p = A && A.p;
      if (!p || key !== this._price.key) return;
      let total = null;
      try { total = A.est ? A.est().total : N.Core.derive(p).cost.total; } catch (e) { console.warn('N.Shell kaina', e); }
      const prev = this._price.pid === p.id ? this._price.total : null;
      this._price.total = total; this._price.pid = p.id;
      const el = $('#pstrip');
      // L (aplinka.md): po bet kokio keitimo – laikinas „+X €“ / „−X €“ prie sumos (tas pats projektas, pokytis ≥ 1 €)
      if (prev != null && total != null && Math.abs(total - prev) >= 1) {
        let d = el.querySelector('#pdelta');
        if (!d) { d = document.createElement('span'); d.id = 'pdelta'; d.className = 'pdelta'; d.setAttribute('aria-live', 'polite'); ($('#psum').parentNode || el).insertBefore(d, $('#psum').nextSibling); }
        const dv = Math.round(total - prev);
        d.textContent = (dv > 0 ? '+' : '−') + N.Core.money(Math.abs(dv));
        d.className = 'pdelta ' + (dv > 0 ? 'up' : 'dn') + ' on';
        el.dataset.delta = String(dv);
        clearTimeout(this._pdT);
        this._pdT = setTimeout(() => { d.classList.remove('on'); }, 3500);
      }
      $('#psum').textContent = total != null ? N.Core.money(total) : '–';
      // koordinatorius 12-28: skydelio „Kaina dabar“ – tas pats skaičius (šablono pataisos po atidarymo pakeičia projektą jau nupiešus skydelį)
      if (total != null) document.querySelectorAll('[data-estlive]').forEach((e) => { const v = N.fmtMoney(e.dataset.estlive === 'm2' ? total / Math.max(1, A.est ? A.est().net : 1) : total); if (e.textContent !== v) e.textContent = v; });
      // kritika 31 A6: nepasiekiamas aukštas – kaina nepašalinama, bet juostelėje aiški eilutė (ne tyliai)
      { let un = [];
        try { un = N.Apsaugos && N.Apsaugos.stairIssues ? N.Apsaugos.stairIssues(p).filter((x) => x.kind === 'nostair') : []; } catch (e) { un = []; }
        let w = el.querySelector('#pwarn');
        if (un.length) {
          if (!w) { w = document.createElement('span'); w.id = 'pwarn'; w.className = 'pwarn'; w.style.cssText = 'display:block;font-size:11px;font-weight:600;color:#b42318;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%'; el.appendChild(w); } // Aruodo testas: ilgas tekstas nebeišstumia kainos
          const ln = (a) => N.levelName ? N.levelName(a >= 0 ? a + 1 : a) : String(a);
          w.textContent = '⚠ ' + t('trūksta laiptų'); w.title = t('{l}: nepasiekiamas aukštas – trūksta laiptų', { l: un.map((x) => ln(x.a)).join(', ') });
          el.dataset.unreach = String(un.length);
        } else { if (w) w.remove(); delete el.dataset.unreach; }
      }
      if (A && A.renderWallet) A.renderWallet(); // S2: biudžeto likutis = biudžetas − namo kaina
      el.dataset.total = total != null ? String(total) : '';
      el.dataset.rev = String(p._rev || 0);
      // trukmė (Monte Karlo 500 scenarijų) – vėliau, kad redaguojant sąsaja neužstrigtų
      clearTimeout(this._dt);
      this._dt = setTimeout(() => this.computeDur(key), 350);
    },
    computeDur(key) {
      const A = this.app, p = A && A.p;
      if (!p || key !== this._price.key) return;
      let f = null;
      try {
        if (N.buildForecast && this._price.total > 0) { // tuščias projektas – trukmės nėra („–“)
          // A.simForecast papildo p.schedule (simOpts) – projekto be grafiko nustatymų nekeičiame: skaičiuojama jo kopijai su ta pačia sąmata
          f = p.schedule && typeof p.schedule === 'object' ? N.buildForecast(p) : N.buildForecast(Object.assign({}, p), A.est ? A.est() : undefined);
        }
      } catch (e) { console.warn('N.Shell trukmė', e); }
      this._price.months = f ? f.m50 : null;
      this._price.durKey = key;
      const el = $('#pstrip');
      $('#pdur').textContent = f ? (N.durText ? N.durText(f) : '≈ ' + N.fmtMonths(f.m50) + ' mėn.') : '–';
      el.dataset.months = f ? String(f.m50) : '';
      const simple = document.body.classList.contains('v-simple'); // paprastoje versijoje – viena kaina ir vienas terminas, be P50 / P90
      el.title = simple ? t('Namo kaina ir statybos trukmė. Spustelėkite – sąmata') : t('Namo kaina (sąmata su priedais) ir statybos trukmė (P50). Spustelėkite – sąmata') + (f && N.durText ? '. ' + N.durText(f, true) : '');
    },

    /* ---------- Įvykiai ---------- */
    bind() {
      const A = this.app;
      // 2D langelio dydis: rankenėlė viršutiniame dešiniajame kampe (pelė, lietimas, rodyklės)
      const rs = $('#inRs');
      rs.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        rs.setPointerCapture(e.pointerId);
        rs.classList.add('on');
        const cv = $('#cv').getBoundingClientRect(), dx = cv.right - e.clientX, dy = e.clientY - cv.top;
        const mv = (ev) => { this.ins.w = ev.clientX + dx - cv.left; this.ins.h = cv.bottom - (ev.clientY - dy); this.apply(false); };
        const up = () => {
          rs.classList.remove('on');
          rs.removeEventListener('pointermove', mv); rs.removeEventListener('pointerup', up); rs.removeEventListener('pointercancel', up);
          this.apply(true);
          if (A.plan) A.plan.fit();
          if (A.v3) A.v3.resize();
        };
        rs.addEventListener('pointermove', mv); rs.addEventListener('pointerup', up); rs.addEventListener('pointercancel', up);
      });
      rs.addEventListener('keydown', (e) => {
        const d = { ArrowRight: [40, 0], ArrowLeft: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key];
        if (!d) return;
        e.preventDefault(); e.stopPropagation();
        this.setInset({ w: this.ins.w + d[0], h: this.ins.h + d[1] });
      });
      $('#inFold').addEventListener('click', () => this.toggleInset());
      // E2: 2D ↔ 3D apkeitimas, kameros tipai, vaizdų ir figūrėlės langelis
      { const sw = $('#inSwap'); if (sw) sw.addEventListener('click', (e) => { e.stopPropagation(); this.toggleSwap(); }); }
      const cam = $('#v3cam');
      if (cam) cam.addEventListener('click', (e) => { const b = e.target.closest('[data-cam]'); if (b && A.p) A.setCamType(b.dataset.cam); });
      { const fr = $('#v3free'); if (fr) fr.addEventListener('click', () => { const v = this.app && this.app.v3; if (v && v.walkFree) v.walkFree(false); }); }
      { const fb = $('#v3fig'); if (fb) fb.addEventListener('click', (e) => { e.stopPropagation(); this.setPop3(true); setTimeout(() => { const h = $('#v3h'); if (h) { h.focus(); h.select && h.select(); } }, 0); }); }
      const vv = $('#v3views'), pop = $('#v3pop');
      if (vv && pop) {
        vv.addEventListener('click', (e) => { e.stopPropagation(); this.setPop3(!this.popOpen); });
        pop.addEventListener('click', (e) => {
          e.stopPropagation();
          const b = e.target.closest('button');
          if (!b) return;
          if (b.id === 'v3save') this.saveView();
          else if (b.dataset.figc) this.setFigColor(b.dataset.figc);
          else if (b.dataset.vgo != null) this.goView(+b.dataset.vgo);
          else if (b.dataset.vdel != null) this.delView(+b.dataset.vdel);
        });
        pop.addEventListener('input', (e) => { if (e.target.id === 'v3h') { const v = parseFloat(String(e.target.value).replace(',', '.')); if (v >= 1 && v <= 2.3) this.setFigHeight(v, false); } });
        pop.addEventListener('change', (e) => {
          const A = this.app;
          if (e.target.id === 'v3q' && A && A.v3 && A.v3.setQuality) { A.v3.setQuality(e.target.value); this.renderPop3(); return; }
          if (e.target.id === 'v3fps') { if (N.LS) N.LS.set('nk-fps', e.target.checked ? 1 : null); this.fpsMeter(); return; }
        });
        pop.addEventListener('change', (e) => { if (e.target.id === 'v3h') { const v = parseFloat(String(e.target.value).replace(',', '.')); const cm = this.setFigHeight(isFinite(v) ? v : 1.8); e.target.value = (cm / 100).toFixed(2); this.renderPop3(); } });
        document.addEventListener('click', (e) => { if (this.popOpen && !e.target.closest('#v3pop,#v3views,#v3fig')) this.setPop3(false); });
      }
      $('#inbar').addEventListener('dblclick', (e) => { if (!e.target.closest('button')) this.toggleInset(); });
      // stalčiai
      $('#dclose').addEventListener('click', () => this.closeDrawer());
      $('#steps').addEventListener('click', (e) => { // tas pats stalčio mygtukas dar kartą – uždaro
        const li = e.target.closest('li');
        if (!li || e.target.closest('.zc')) return;
        if (DRAWERS[li.dataset.step] && A.step === li.dataset.step && !A.zoneFilter) { e.stopPropagation(); this.closeDrawer(); }
      }, true);
      $('#steps').addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const li = e.target.closest('li[role=button]');
        if (li) { e.preventDefault(); li.click(); }
      });
      // kur esu
      $('#whereBtn').addEventListener('click', (e) => { e.stopPropagation(); this.setWhere(!this.open); });
      $('#wherePop').addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('button'); if (b) this.whereClick(b); });
      document.addEventListener('click', (e) => { if (this.open && !e.target.closest('#where')) this.setWhere(false); });
      // kainos juostelė
      $('#pstrip').addEventListener('click', () => { if (A.p) A.setStep('cost'); });
      window.addEventListener('resize', () => { this.apply(false); });
    },
    /** Nauji mygtukai be pavadinimo (kitų modulių piktogramos) – aria-label iš „title“ (N.UI.a11y), pigiai: vienas praėjimas per kadrą. */
    watchA11y() {
      if (!window.MutationObserver) return;
      let q = false;
      new MutationObserver(() => {
        if (q) return;
        q = true;
        requestAnimationFrame(() => { q = false; N.UI.a11y(document.body); S.badgeWords(); });
      }).observe(document.body, { childList: true, subtree: true });
    },
  });

  // apvalkalas paruošiamas, kai app.js baigia init (pirmas renderSteps), arba po DOMContentLoaded
  // e1228 (krovimas): po pirmo nupiešto kadro (pradžios ekranas), nes apvalkalui jau reikia 3D variklio; fone (rAF neveikia) – laikmatis
  window.addEventListener('DOMContentLoaded', () => {
    const go = () => { if (N.App && !S.app && N.App.plan) S.init(N.App); };
    if (N.App && N.App.afterPaint) N.App.afterPaint(go); else setTimeout(go, 0);
  });
})();
