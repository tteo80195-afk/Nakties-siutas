/* EKRANAS – išdėstymas ir sąsaja (sritis EKRANAS; stiliai – css/ekranas.css). Kitų modulių failų nekeičia: tik papildo jų API.
   1) Pradžia: fone – namo 3D vaizdas (img/ekranas-pradzia.jpg, programos atvaizdas), vienas aiškus pirmas pasirinkimas
      „Pradėti nuo šablono“ (grįžus – „Tęsti projektą“), kiti keliai – ramios nuorodos („Arba: …“), versija – kompaktiškas jungiklis.
   2) 2D langelis: ne daugiau kaip ¼ 3D ploto (N.Shell.clamp), kampe; 3D zonose (Vidus, Išorė) ir Statyboje
      – suskleistas (Sąmata, Dokumentai jo nejudina); vartotojui išskleidus toje zonoje – paliekamas.
      Kamera kadruoja namą LAISVOJE 3D dalyje: be 2D langelio ir be atidaryto stalčiaus (N.Shell.frame3d).
   3) 3D mygtukų juosta: kamera, „Be stogo“, „Visas namas“, „Vaizdai“, 2D – matomi; kiti (Dažyti, Inžinerija, saulė, foto, video,
      360° ir t. t.) – meniu „Daugiau“ (meniu punktas spaudžia originalų mygtuką – modulių logika nekeičiama).
   4) Dokumentai → rezultato santrauka: namo vaizdas, plotas, kaina intervalu, trukmė, svarbiausi pasirinkimai;
      failai – po „Atsisiųsti“ (N.App.panelDocs papildomas).
   API: N.Ekranas.frame(), N.Ekranas.summary(p) → {area, total, lo, hi, months, picks[]}, N.Ekranas.MAX_INSET (0,25). */
(function () {
  'use strict';
  const N = (window.N = window.N || {});
  const $ = (s) => document.querySelector(s);
  const t = (s, v) => (N.t ? N.t(s, v) : v ? s.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m)) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const phone = () => (N.Screens && N.Screens.phone ? N.Screens.phone() : innerWidth <= 700);
  const MAX_INSET = 0.25;
  const FOLD = { in: 1, out: 1, build: 1 }; // 3D zonos ir Statyba – 2D langelis suskleidžiamas (Sąmata / Dokumentai jo nejudina – stalčius šalia)
  const KEEP = new Set(['v3cam', 'v3free', 'v3fig', 'v3cut', 'v3fit', 'v3views', 'v3big', 'ekMore']); // 3D juostoje lieka matomi

  const E = (N.Ekranas = { MAX_INSET, FOLD, frame: () => frame3d() });

  /* ---------- 1) Pradžia ---------- */
  function decorateStart() {
    const s = $('#start');
    if (!s) return;
    s.classList.add('ek-start');
    s.classList.toggle('ek-cont', !!s.querySelector('.us-home .us-cont')); // grįžus – pagrindinis „Tęsti projektą“, šablonas – antrinis
    const ch = s.querySelector('.us-home .us-choices');
    if (ch && !ch.querySelector('.ek-or')) {
      const first = ch.querySelector('[data-act="templates"]');
      if (first) {
        first.classList.add('ek-pri');
        const or = document.createElement('span'); or.className = 'ek-or'; or.textContent = t('Arba:');
        first.after(or);
      }
    }
    // „Namas pagal norus“ įdeda genui.js vėliau – tvarka: šablonas, „Arba:“, kiti
    if (ch) { const or = ch.querySelector('.ek-or'); const g = ch.querySelector('[data-act="genwish"]'); if (or && g && g.previousElementSibling !== or && or.nextElementSibling !== g) or.after(g); }
    const vh = s.querySelector('.us-version');
    if (vh && !vh.dataset.ek) { vh.dataset.ek = '1'; vh.querySelectorAll('.us-vopt').forEach((b) => { const sp = b.querySelector('span'); if (sp) b.title = sp.textContent; }); }
  }

  /* ---------- 2) 2D langelis ir kamera ---------- */
  function patchShell() {
    const Sh = N.Shell;
    if (!Sh || Sh._ek) return !!Sh;
    Sh._ek = true;
    const clamp0 = Sh.clamp;
    Sh.clamp = function () {
      clamp0.call(this);
      if (phone() || this._swap) return;
      const v3 = $('#v3'), R = v3 && v3.getBoundingClientRect();
      if (!R || R.width < 50 || R.height < 50) return;
      const max = MAX_INSET * R.width * R.height;
      if (this.ins.w * this.ins.h > max) {
        // mažinama ilgesnė kraštinė, išlaikant ≥ 260 × 180
        const k = Math.sqrt(max / (this.ins.w * this.ins.h));
        this.ins.w = Math.max(260, Math.floor(this.ins.w * k));
        this.ins.h = Math.max(180, Math.floor(max / this.ins.w));
      }
    };
    Sh.frame3d = frame3d;
    const tog0 = Sh.toggleInset;
    Sh.toggleInset = function () { // vartotojas pats išskleidė / suskleidė – šioje zonoje automatiškai nebekeičiama
      const r = tog0.apply(this, arguments);
      this._ekUser = document.body.dataset.zone || '';
      this._autoFold = false;
      return r;
    };
    return true;
  }
  /** Laisva 3D dalis: be 3D juostos, be 2D langelio ir be atidaryto stalčiaus – namas kadruojamas jos centre. */
  function frame3d() {
    const Sh = N.Shell, A = Sh && Sh.app, v = A && A.v3, main = $('#main');
    if (!v || !v.setFrame || !main) return null;
    let f = null;
    if (phone() && !main.classList.contains('walk')) { // telefonas: namas tarp 3D juostos ir atidaryto lapo, su paraštėmis (nekertamas šonuose)
      const R = $('#v3').getBoundingClientRect(), bar = $('#v3 .v3bar'), B = bar ? bar.getBoundingClientRect() : null, hd = $('#mshead');
      if (R.width > 0 && R.height > 0) {
        const W = R.width, H = R.height, y0 = B && B.height ? Math.max(0, B.bottom - R.top + 4) : 0;
        let y1 = H;
        if (document.body.dataset.ms && hd && !hd.hidden) { const T = hd.getBoundingClientRect(); if (T.height) y1 = Math.min(y1, T.top - R.top - 6); }
        if (y1 - y0 > 80) f = { dx: 0, dy: (y0 + y1) / 2 - H / 2, w: W * 0.84, h: (y1 - y0) * 0.84 };
      }
      v.setFrame(f);
      return f;
    }
    if (!main.classList.contains('walk') && !Sh._swap) {
      const R = $('#v3').getBoundingClientRect(), bar = $('#v3 .v3bar'), B = bar ? bar.getBoundingClientRect() : null;
      if (R.width > 0 && R.height > 0) {
        const W = R.width, H = R.height;
        let x0 = 0, y0 = B && B.height ? Math.max(0, B.bottom - R.top + 4) : 0, x1 = W, y1 = H;
        if (document.body.dataset.drawer) {
          const P = $('#panel').getBoundingClientRect();
          if (P.width > 0 && P.left < R.right - 40 && P.right > R.left + 40 && P.left - R.left > W * 0.3) x1 = Math.min(x1, P.left - R.left - 8);
        }
        let rects = [{ x0, y0, x1, y1 }];
        const C = $('#cv').getBoundingClientRect();
        const drawer = x1 < W;
        if (Sh.ins && !Sh.ins.off && C.width > 0 && C.height > 0) {
          const iw = C.right - R.left + 8, ih = R.bottom - C.top + 8;
          rects = [{ x0: Math.max(x0, iw), y0, x1, y1 }, { x0, y0, x1, y1: Math.min(y1, H - ih) }];
        }
        const sc = (r) => { const w = r.x1 - r.x0, h = r.y1 - r.y0; return w > 80 && h > 80 ? Math.min(w / 1.5, h) : 0; }; // namas ~1,5 : 1
        const r = rects.reduce((a, b) => (sc(b) > sc(a) ? b : a));
        if (!drawer && (!Sh.ins || Sh.ins.off)) { v.setFrame(null); return null; } // niekas neuždengia – vaizdas per visą 3D (kaip anksčiau)
        if (sc(r) > 0) f = { dx: (r.x0 + r.x1) / 2 - W / 2, dy: (r.y0 + r.y1) / 2 - H / 2, w: (r.x1 - r.x0) * 0.78, h: (r.y1 - r.y0) * 0.78 }; // paraštė aplink namą
      }
    }
    v.setFrame(f);
    return f;
  }
  function syncFold() {
    const Sh = N.Shell, A = N.App;
    if (!Sh || !Sh.ins || !A || !A.p || phone() || A.walking || Sh._swap) return;
    const z = document.body.dataset.zone || '';
    if (Sh._ekUser && Sh._ekUser !== z) Sh._ekUser = null;
    if (FOLD[z]) {
      if (!Sh.ins.off && Sh._ekUser !== z) { Sh._autoFold = true; Sh.setInset({ off: true }, false); }
    } else if (Sh.ins.off && Sh._autoFold) { Sh._autoFold = false; Sh.setInset({ off: false }, false); }
  }
  let ft = null;
  function reframe() { clearTimeout(ft); frame3d(); ft = setTimeout(() => { frame3d(); ft = setTimeout(frame3d, 400); }, 60); }

  /* ---------- 3) 3D juosta: „Daugiau“ ---------- */
  const shortName = (el) => {
    const tx = (el.querySelector('span') || {}).textContent || '';
    let s = tx.trim() || el.getAttribute('aria-label') || el.title || el.textContent.trim();
    s = String(s).split(/\s[(–-]\s?|:\s|\.\s/)[0].trim();
    return s.length > 48 ? s.slice(0, 46) + '…' : s;
  };
  function syncBar() {
    const bar = $('#v3 .v3bar');
    if (!bar || phone()) return;
    let more = $('#ekMore');
    if (!more) {
      more = document.createElement('button');
      more.type = 'button'; more.id = 'ekMore'; more.className = 'vb vtx ek-more';
      more.setAttribute('aria-haspopup', 'true'); more.setAttribute('aria-expanded', 'false'); more.setAttribute('aria-controls', 'ekMorePop');
      more.title = t('Daugiau 3D įrankių: dažyti, inžinerija, saulė, nuotraukos, video, 360°');
      more.innerHTML = `<span>${esc(t('Daugiau'))}</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;
      more.addEventListener('click', (e) => { e.stopPropagation(); setMore(!E._moreOn, e.detail === 0); }); // klaviatūra – fokusas į pirmą punktą
    }
    const big = $('#v3big');
    if (big && big.parentNode === bar) { if (more.nextElementSibling !== big) bar.insertBefore(more, big); } else if (more.parentNode !== bar) bar.appendChild(more);
    [...bar.children].forEach((el) => { if (!KEEP.has(el.id) && !el.classList.contains('ek-hid')) el.classList.add('ek-hid'); });
    const fit = $('#v3fit');
    if (fit && !fit.querySelector('.ek-l')) { const s = document.createElement('span'); s.className = 'ek-l'; s.textContent = t('Visas namas'); fit.appendChild(s); }
  }
  function moreItems() {
    const bar = $('#v3 .v3bar');
    if (!bar) return [];
    const simple = document.body.classList.contains('v-simple');
    return [...bar.querySelectorAll(':scope > .ek-hid')].filter((el) => !el.hidden && !el.disabled && !(simple && el.classList.contains('builder-only')) && (el.matches('button,[role=button]') || el.querySelector('button')));
  }
  function setMore(on, kb) {
    E._moreOn = !!on;
    const more = $('#ekMore');
    if (more) more.setAttribute('aria-expanded', String(!!on));
    let pop = $('#ekMorePop');
    if (!on) { if (pop) pop.hidden = true; return; }
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'ekMorePop'; pop.className = 'card ek-mpop'; pop.setAttribute('role', 'menu'); pop.setAttribute('aria-label', t('Daugiau 3D įrankių'));
      $('#v3').appendChild(pop);
      pop.addEventListener('click', (e) => {
        const b = e.target.closest('[data-ekm]');
        if (!b) return;
        e.stopPropagation();
        const el = E._items[+b.dataset.ekm];
        setMore(false);
        if (el) setTimeout(() => { const btn = el.matches('button,[role=button]') ? el : el.querySelector('button'); if (btn) btn.click(); }, 0);
      });
    }
    const items = (E._items = moreItems());
    pop.innerHTML = items.length ? items.map((el, i) => {
      const ic = el.querySelector('svg'), on = el.classList.contains('on') || el.getAttribute('aria-pressed') === 'true';
      return `<button type="button" role="menuitem" class="ek-mi${on ? ' on' : ''}" data-ekm="${i}" title="${esc(el.title || '')}">${ic ? ic.outerHTML : '<i class="ek-dot"></i>'}<span>${esc(shortName(el))}</span>${on ? `<em>${esc(t('įjungta'))}</em>` : ''}</button>`;
    }).join('') : `<p class="mu">${esc(t('Daugiau įrankių nėra'))}</p>`;
    const m = $('#ekMore'), V = $('#v3').getBoundingClientRect(), M = m.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(M.left - V.left, V.width - 268)) + 'px';
    pop.style.top = M.bottom - V.top + 6 + 'px';
    pop.hidden = false;
    const f = kb && pop.querySelector('.ek-mi'); if (f) f.focus({ preventScroll: true });
  }

  /* ---------- 4) Rezultato santrauka (Dokumentai) ---------- */
  const money = (v) => (N.fmtMoney ? N.fmtMoney(v) : Math.round(v).toLocaleString('lt-LT') + ' €');
  const roundK = (v) => Math.round(v / 1000) * 1000;
  E.summary = function (p) {
    const A = N.App;
    p = p || (A && A.p);
    if (!p) return null;
    let D = null;
    try { D = N.Core && N.Core.derive ? N.Core.derive(p) : null; } catch (e) { D = null; }
    const ar = D && D.areas ? D.areas : null;
    const area = ar ? ar.naud : (A.est ? A.est().net : 0);
    const S = D && D.price ? D.price : null;
    const total = S ? S.total : D && D.cost ? D.cost.total : A.est ? A.est().total : 0;
    let lo = null, hi = null;
    if (S && S.p50 != null && S.p90 != null) { lo = Math.min(total, S.p50); hi = Math.max(total, S.p90); }
    let months = null, m90 = null;
    try { const pr = N.Shell && N.Shell.price ? N.Shell.price() : null; if (pr && pr.months) months = pr.months; } catch (e) { months = null; }
    try { if (N.buildForecast) { const f = p.schedule && typeof p.schedule === 'object' ? N.buildForecast(p) : N.buildForecast(Object.assign({}, p), A.est ? A.est() : undefined); if (f) { months = months || f.m50; m90 = f.m90; } } } catch (e) { /* be grafiko */ }
    const rooms = (p.rooms || []).filter((r) => !(N.isOutdoor && N.isOutdoor(r)));
    const lv = (p.levels || []).filter((l) => (p.rooms || []).some((r) => r.level === l.idx && !(N.isOutdoor && N.isOutdoor(r))));
    const up = lv.filter((l) => l.idx >= 0).length, dn = lv.filter((l) => l.idx < 0).length;
    const beds = rooms.filter((r) => /^(bedroom|kids|guest)$|miegam/i.test(String(r.type || '')) || /miegam/i.test(String(r.name || ''))).length;
    const picks = [];
    if (N.Levels && N.Levels.mode && N.Levels.MODES) { const m = N.Levels.mode(p), ml = (N.Levels.MODES.find((x) => x[0] === m) || [])[1]; if (ml) picks.push([t('Kainos lygis'), t(ml)]); } // K: p.ui.quality
    picks.push([t('Aukštai'), up + (dn ? ' + ' + t('rūsys') + (dn > 1 ? ' ×' + dn : '') : '')]);
    picks.push([t('Patalpos'), rooms.length + (beds ? ' · ' + t('miegamieji') + ' ' + beds : '')]);
    const M = N.MAT || {}, ex = p.exterior || {}, rf = p.roof || {};
    const mn = (id) => (id && M[id] && M[id].name) || '';
    const rt = N.ROOF_TYPES && N.ROOF_TYPES[rf.type] ? N.ROOF_TYPES[rf.type].name : '';
    if (rt) picks.push([t('Stogas'), t(rt) + (mn(rf.cover) ? ' · ' + t(mn(rf.cover)) : '')]);
    if (mn(ex.facade)) picks.push([t('Fasadas'), t(mn(ex.facade)) + (mn(ex.accent) ? ' + ' + t(mn(ex.accent)).toLowerCase() : '')]);
    const wl = N.STRUCTURES ? N.STRUCTURES[ex.structure || 'SIE-01'] : '';
    if (wl) picks.push([t('Sienos'), t(wl)]);
    if (p.site && p.site.w > 0 && p.site.d > 0) { const sa = (p.site.w * p.site.d) / 1e4; picks.push([t('Sklypas'), (N.fmtN ? N.fmtN(sa / 100, 1) : (sa / 100).toFixed(1)) + ' ' + t('a') + ' (' + Math.round(sa) + ' m²)']); }
    return { area, total, lo, hi, months, m90, picks, name: p.name || t('Mano namas') };
  };
  function shotOf(A) {
    const v = A && A.v3;
    if (!v || !v.snapshot) return '';
    const key = (A.p._rev || 0) + '|' + (A.p.id || '');
    if (E._shot && E._shot.key === key) return E._shot.url;
    let url = '';
    const fs = v._fs, o = v.orbit, cam = v.cam, asp = cam && cam.aspect, fp = v._fitPose;
    const save = o && o.target && v.mode === 'orbit' && v.fitView && v._applyOrbit ? { t: o.target.clone(), th: o.theta, ph: o.phi, r: o.radius } : null;
    try {
      v._fs = null;
      if (save) { cam.aspect = 1.6; cam.updateProjectionMatrix(); v.fitView(); } // namas visas 16:10 kadre, nepriklausomai nuo ekrano
      url = v.snapshot(640, 400);
    } catch (e) { url = ''; } finally {
      v._fs = fs;
      if (save) { o.target.copy(save.t); o.theta = save.th; o.phi = save.ph; o.radius = save.r; cam.aspect = asp; cam.updateProjectionMatrix(); v._applyOrbit(); v._fitPose = fp; }
      v.dirty = true;
    }
    if (url && url.length > 2000) E._shot = { key, url };
    return url;
  }
  function summaryHTML(A) {
    const S = E.summary(A.p);
    if (!S || !(S.total > 0)) return '';
    // KRITIKA S35: apatinė riba – žemyn, viršutinė – aukštyn (iki 1 000 €), kad tikroji sąmata visada būtų intervale (buvo 402 567 € → „403 000–410 000“)
    const price = S.lo != null && S.hi > S.lo * 1.005
      ? `${money(Math.floor(S.lo / 1000) * 1000)} – ${money(Math.ceil(S.hi / 1000) * 1000)}`
      : money(S.total);
    const dur = S.months ? (S.m90 && S.m90 > S.months + 0.2 ? t('{a}–{b} mėn.', { a: fmtM(S.months), b: fmtM(S.m90) }) : '≈ ' + fmtM(S.months) + ' ' + t('mėn.')) : '–';
    // R20 (koordinatoriaus sprendimas): paprastoje versijoje – tas pats vienas skaičius kaip viršuje ir „Sąmatoje“; intervalas – „Statybininkams“
    const one = S.months ? '≈ ' + fmtM(S.months) + ' ' + t('mėn.') : '–';
    const f1 = (v) => (N.fmtN ? N.fmtN(v, 1) : (+v).toFixed(1));
    return `<section class="ek-sum" aria-label="${esc(t('Rezultato santrauka'))}">
      <div class="ek-img" data-ekimg="1" role="img" aria-label="${esc(t('Namo vaizdas'))}"></div>
      <div class="ek-sh"><h2>${esc(S.name)}</h2><span class="mu">${esc(t('Jūsų namo santrauka'))}</span></div>
      <div class="ek-act doc-top" data-doctop="1"><button class="btn pri" data-act="docsave">${esc(t('Išsaugoti'))}</button><button class="btn" data-act="pdf">${esc(t('Atsisiųsti PDF'))}</button><button class="btn" data-act="docvers">${esc(t('Palyginti variantus'))}</button><button class="btn" data-act="xlsx" title="${esc(t('Excel: sąmata, kiekiai (pirkinių sąrašas), etapai'))}">${esc(t('Sąmata ir pirkinių sąrašas'))}</button></div>
      <div class="ek-kpi">
        <div><span>${esc(t('Naudingasis plotas'))}</span><b>${f1(S.area)} m²</b></div>
        <div class="ek-k-pr"><span>${esc(t('Kaina'))}</span><b class="simple-only">${esc(money(S.total))}</b><b class="builder-only">${esc(price)}</b>${S.lo != null ? `<small class="builder-only">${esc(t('tikėtinas intervalas su rizikomis'))}</small>` : ''}</div>
        <div><span>${esc(t('Statybos trukmė'))}</span><b class="simple-only">${esc(one)}</b><b class="builder-only">${esc(dur)}</b></div>
      </div>
      ${N.Levels && N.Levels.switchHtml ? `<div class="ek-lv">${N.Levels.switchHtml(A.p)}</div>` : ''}
      <dl class="ek-picks">${S.picks.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    </section>`;
  }
  const fmtM = (m) => (N.fmtMonths ? N.fmtMonths(m) : (+m).toFixed(1).replace('.', ','));
  /** R11: tuščio lapo kortelė – virš 3D langelio (jo pločio), kad nedengtų nei jo mygtukų, nei sklypo, kuriame piešiama
      (uždengus sklypą planą tekdavo nutolinti: Aruodo 21 krito 97,3 → 87,2 %); jei ten netelpa – į dešinę nuo langelio. */
  function blankCard() {
    const m = $('#main'), cv = $('#cv'), v3 = $('#v3'), em = $('#empty');
    if (!m || !cv || !v3) return;
    const c = cv.getBoundingClientRect(), v = v3.getBoundingClientRect(), bar = $('#inbar'), top = Math.max(c.top, bar ? bar.getBoundingClientRect().bottom : 0) + 12;
    m.classList.add('ek-blanktop');
    m.style.setProperty('--ek-blankl', Math.max(12, Math.round(v.left - c.left)) + 'px');
    m.style.setProperty('--ek-blankw', Math.round(v.width) + 'px');
    m.style.setProperty('--ek-blankt', Math.round(top - c.top) + 'px');
    if (em && em.offsetHeight + top + 12 <= v.top) return;
    m.classList.remove('ek-blanktop');
    m.style.setProperty('--ek-blankl', Math.max(16, Math.round(v.right - c.left + 12)) + 'px');
  }
  function patchDocs() {
    const A = N.App;
    if (!A || !A.panelDocs || A._ekDocs) return;
    A._ekDocs = true;
    if (A.restore && !A._ekRestore) { // atšaukti / pakartoti: P ui-start.js išlaiko visą p.ui (versiją), bet K kokybės lygis p.ui.quality turi grįžti su būsena
      A._ekRestore = true;
      const rs0 = A.restore;
      A.restore = function (s) {
        const has = !!(s && s.ui && Object.prototype.hasOwnProperty.call(s.ui, 'quality')), q = has ? s.ui.quality : undefined;
        const r = rs0.apply(this, arguments);
        if (this.p) { const ui = Object.assign({}, this.p.ui); if (has) ui.quality = q; else delete ui.quality; this.p.ui = ui; if (this.renderWallet) this.renderWallet(); }
        return r;
      };
    }
    if (A.setTool && !A._ekTool) { // piešimo įrankis (pvz. „Stoglangis“ Išorėje), kai 2D langelis suskleistas – išskleidžiamas (telefone – 2D plano lapas), kad būtų kur spustelėti
      A._ekTool = true;
      const st0 = A.setTool;
      A.setTool = function (tl) {
        const r = st0.apply(this, arguments);
        try {
          const Sh = N.Shell, draw = tl && tl !== 'select' && tl !== 'eng';
          if (draw && phone()) { if (N.Screens && N.Screens.cur && N.Screens.cur() !== 'plan') N.Screens.sheet('plan'); }
          else if (draw && Sh && Sh.ins && Sh.ins.off && !Sh._swap) { Sh._autoFold = false; Sh._ekUser = document.body.dataset.zone || ''; Sh.setInset({ off: false }, false); }
        } catch (e) { console.warn('EKRANAS setTool', e); }
        return r;
      };
    }
    if (A.setStep) { // ta pati zona dar kartą (pvz. „Vidus“ būnant Viduje): P setStep išskleidžia, zona nesikeičia – sinchronizuojama čia
      const step0 = A.setStep;
      A.setStep = function () { const r = step0.apply(this, arguments); try { syncFold(); reframe(); } catch (e) { console.warn('EKRANAS setStep', e); } return r; };
    }
    if (A.setProject) { // R11: tuščiame lape 2D planas – didelis vaizdas (3D langelyje); atidarius namą – kaip žmogaus nustatyta
      const set0 = A.setProject;
      A.setProject = function () {
        const r = set0.apply(this, arguments);
        try {
          const Sh = N.Shell, empty = !!this.p && !this.p.rooms.length && !this.viewOnly && !phone();
          if (Sh && Sh.setSwap) {
            if (empty && !Sh._swap) { Sh.setSwap(true, false); E._blankSwap = true; $('#main').classList.add('ek-blank'); setTimeout(blankCard, 80); }
            else if (!empty && E._blankSwap) { E._blankSwap = false; $('#main').classList.remove('ek-blank'); Sh.setSwap(!!(N.LS && String(N.LS.get('nk-swap')) === '1'), false); }
          }
        } catch (e) { console.warn('EKRANAS tuščias lapas', e); }
        return r;
      };
    }
    window.addEventListener('resize', () => { if (E._blankSwap) setTimeout(blankCard, 120); });
    const docs0 = A.panelDocs;
    A.panelDocs = function () {
      let base = docs0.apply(this, arguments), sum = '';
      try { sum = summaryHTML(this); } catch (e) { console.warn('EKRANAS santrauka', e); sum = ''; }
      if (!sum) return base;
      base = base.replace(/<div class="doc-top"[^>]*>[\s\S]*?<\/div>/, ''); // veiksmai – santraukoje (vienas pirkinių sąrašo mygtukas, D11)
      setTimeout(() => {
        document.querySelectorAll('#pb details.ek-dl button:not([aria-label])').forEach((b) => { const tx = b.textContent.replace(/\s+/g, ' ').trim(); if (tx) b.setAttribute('aria-label', tx); }); // suskleistame sąraše – pavadinimas ir be matomo teksto
        const el = document.querySelector('#pb [data-ekimg]');
        if (!el) return;
        const url = shotOf(this);
        if (url) el.style.backgroundImage = `url("${url}")`; else el.classList.add('ek-noimg');
      }, 0);
      return `${sum}<details class="ek-dl"><summary><b>${esc(t('Atsisiųsti'))}</b><span class="mu">${esc(t('PDF, brėžiniai, sąmata Excel, pirkinių sąrašas, 3D modeliai'))}</span></summary>${base}</details>`;
    };
  }

  /* ---------- 5) Kokybės lygis (K: N.Levels, simui.js #lvsel) – matomas jungiklis po kainos juosta ----------
     Logika – K: mygtukas nustato K <select id="lvsel"> reikšmę ir iššaukia jo „change“ (N.Levels.set, toast). Select'as perkeliamas
     iš antraštės čia (antraštėje 1280 px jis išstumdavo „Atšaukti / Pagalba / Meniu“), lieka DOM'e (testai, AI agentai). */
  function syncLv() {
    const sel = $('#lvsel'), ps = $('#pstrip');
    if (!sel || !ps || !N.Levels || !N.Levels.MODES) return;
    let box = $('#ekLv');
    if (!box) {
      box = document.createElement('div');
      box.id = 'ekLv'; box.className = 'eklv'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', t('Kokybės lygis'));
      box.title = t('Kokybės lygis: Ekonomiškai / Optimaliai / Premium / Rinksiuosi pats – visi konstrukcijos mazgai perjungiami, kaina ir trukmė perskaičiuojamos');
      box.innerHTML = `<span class="eklv-k">${esc(t('Lygis'))}</span><div class="eklv-b">${N.Levels.MODES.map(([k, l]) => `<button type="button" data-eklv="${k}" aria-pressed="false">${esc(t(l))}</button>`).join('')}</div>`;
      box.addEventListener('click', (e) => {
        const b = e.target.closest('[data-eklv]'), sl = $('#lvsel');
        if (!b || !sl) return;
        sl.value = b.dataset.eklv;
        sl.dispatchEvent(new Event('change', { bubbles: true }));
        setTimeout(syncLv, 30);
      });
      ps.after(box);
    }
    if (sel.parentNode !== box) box.appendChild(sel);
    const m = sel.value;
    box.querySelectorAll('[data-eklv]').forEach((b) => { const on = b.dataset.eklv === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    const hide = !!(sel.hidden || ps.hidden);
    if (box.hidden !== hide) { box.hidden = hide; placeUnderStrip(); }
  }
  E.syncLv = syncLv;

  /* ---------- 7) Kritikas 31: apkeistas vaizdas (2D didelis, 3D langelyje) – 3D langelį galima suskleisti ir tempti;
     planas kadruojamas taip, kad langelis nedengtų namo (N.Shell.planInsets). ---------- */
  const swapOn = () => { const m = $('#main'); return !!(m && m.classList.contains('swap') && !m.classList.contains('walk')) && !phone(); };
  function swapUI() {
    const v3 = $('#v3');
    if (!v3 || $('#ekSwFold')) return;
    const f = document.createElement('button');
    f.type = 'button'; f.id = 'ekSwFold'; f.className = 'ek-swf';
    f.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg><span>${esc(t('Suskleisti 3D'))}</span>`;
    f.addEventListener('click', (e) => { e.stopPropagation(); setV3Min(!$('#main').classList.contains('ek-v3min')); });
    v3.appendChild(f);
    const rs = document.createElement('div');
    rs.id = 'ekSwRs'; rs.className = 'ek-swrs'; rs.setAttribute('role', 'separator'); rs.tabIndex = 0;
    rs.setAttribute('aria-label', t('Keisti 3D langelio dydį (tempkite arba rodyklės)')); rs.title = t('Tempkite, kad pakeistumėte 3D langelio dydį');
    v3.appendChild(rs);
    const Sh = () => N.Shell;
    const done = () => { const S = Sh(), A = N.App; if (!S) return; S.apply(true); if (A && A.v3) A.v3.resize(); if (A && A.plan) A.plan.fit(); };
    rs.addEventListener('pointerdown', (e) => {
      const S = Sh(); if (!S || !S.ins) return;
      e.preventDefault(); e.stopPropagation(); rs.setPointerCapture(e.pointerId); rs.classList.add('on');
      const R = v3.getBoundingClientRect(), dx = R.right - e.clientX, dy = e.clientY - R.top;
      const mv = (ev) => { S.ins.w = ev.clientX + dx - R.left; S.ins.h = R.bottom - (ev.clientY - dy); S.apply(false); const A = N.App; if (A && A.v3) A.v3.resize(); };
      const up = () => { rs.classList.remove('on'); rs.removeEventListener('pointermove', mv); rs.removeEventListener('pointerup', up); rs.removeEventListener('pointercancel', up); done(); };
      rs.addEventListener('pointermove', mv); rs.addEventListener('pointerup', up); rs.addEventListener('pointercancel', up);
    });
    rs.addEventListener('keydown', (e) => {
      const d = { ArrowRight: [40, 0], ArrowLeft: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key], S = Sh();
      if (!d || !S || !S.ins) return;
      e.preventDefault(); e.stopPropagation(); S.ins.w += d[0]; S.ins.h += d[1]; done();
    });
  }
  function setV3Min(on) {
    const m = $('#main'), f = $('#ekSwFold');
    if (!m) return;
    m.classList.toggle('ek-v3min', !!on);
    if (f) { f.setAttribute('aria-expanded', String(!on)); f.title = on ? t('Išskleisti 3D langelį') : t('Suskleisti 3D langelį'); const sp = f.querySelector('span'); if (sp) sp.textContent = on ? t('3D vaizdas') : t('Suskleisti 3D'); f.querySelector('path').setAttribute('d', on ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'); }
    try { if (N.LS) N.LS.set('nk-ek-v3min', on ? 1 : null); } catch (e) { /* privatus režimas */ }
    const A = N.App;
    setTimeout(() => { if (A && A.v3) A.v3.resize(); if (A && A.plan && A.p) A.plan.fit(); }, 30);
  }
  E.setV3Min = setV3Min;
  function patchInsets() {
    const Sh = N.Shell;
    if (!Sh || Sh._ekIns || !Sh.planInsets) return;
    Sh._ekIns = true;
    const pi0 = Sh.planInsets;
    Sh.planInsets = function () {
      const r = pi0.apply(this, arguments);
      if (!swapOn()) return r;
      const cv = $('#cv'), v3 = $('#v3');
      if (!cv || !v3) return r;
      const C = cv.getBoundingClientRect(), V = v3.getBoundingClientRect();
      if (!C.width || !V.width) return r;
      const top = Math.max(r.t, 46), right = Math.max(r.r, 62);
      const iw = V.right - C.left + 12, ih = C.bottom - V.top + 12; // 3D langelis – apačioje kairėje
      const aR = (C.width - iw - right) * (C.height - top - 16), aA = (C.width - 16 - right) * (C.height - ih - top); // namas dešiniau arba virš langelio
      return aR >= aA ? Object.assign({}, r, { l: Math.max(r.l, iw), t: top, r: right }) : Object.assign({}, r, { b: Math.max(r.b, ih), t: top, r: right });
    };
  }

  /* ---------- 8) Kritikas 31: grįžus iš „Pirmu / Trečiu asmeniu“ – atkuriamas prieš tai atidarytas lapas (telefonas) ir 2D langelis ---------- */
  function watchWalk() {
    const m = $('#main');
    if (!m) return;
    let was = m.classList.contains('walk'), before = null;
    new MutationObserver(() => {
      const w = m.classList.contains('walk');
      if (w === was) return;
      was = w;
      if (w) { before = { ms: document.body.dataset.ms || '', off: N.Shell && N.Shell.ins ? N.Shell.ins.off : null }; return; }
      const b = before; before = null;
      setTimeout(() => {
        if (b && b.ms && phone() && N.Screens && !document.body.dataset.ms) N.Screens.sheet(b.ms);
        const S = N.Shell, A = N.App;
        if (b && S && S.ins && b.off === false && S.ins.off) S.setInset({ off: false }, false);
        if (A && A.plan && A.p) { try { A.plan.fit(); } catch (e) { /* planas dar nepasiruošęs */ } }
      }, 80);
    }).observe(m, { attributes: true, attributeFilter: ['class'] });
  }

  /* ---------- 9) Kritikas 31: įspėjimas kainos juostoje (#pwarn) – atskiroje eilutėje, kaina visada pilna; lygio juostelė ir skydelis – žemiau ---------- */
  function placeUnderStrip() {
    const ps = $('#pstrip'), m = $('#main');
    if (!ps || !m || phone()) return;
    const lv = $('#ekLv'), M = m.getBoundingClientRect(), P = ps.getBoundingClientRect();
    if (!P.height) return;
    let y = P.bottom - M.top + 6;
    if (lv && !lv.hidden) { lv.style.top = Math.round(y) + 'px'; y += lv.getBoundingClientRect().height + 8; } else y += 2;
    m.style.setProperty('--ek-pt', Math.round(y) + 'px');
  }
  E.placeUnderStrip = placeUnderStrip;

  /* ---------- 2D langelio mastelio mygtukai „+ − ⛶“ – langelio antraštėje: apatiniame kampe jie dengė planą (garažą).
     Telefone antraštė plano lape slepiama – ten mygtukai lieka savo vietoje. ---------- */
  function zoomBar() {
    const bs = $('#inbar .inbs'), z = document.querySelector('#cv .zoom'), home = document.querySelector('#cv > .zoomw');
    if (!bs || !z || !home) return;
    let w = $('#ekZbar');
    if (phone()) { if (z.parentNode !== home) home.appendChild(z); if (w) w.remove(); return; }
    if (!w) { w = document.createElement('span'); w.id = 'ekZbar'; w.className = 'zoomw ek-zbar'; bs.insertBefore(w, bs.firstChild); }
    if (z.parentNode !== w) w.appendChild(z);
  }

  /* ---------- 10) Telefone antraštėje nėra „Pakartoti“ (p-ekranai.css slepia #redo) – meniu „Projektas“ viršuje: Atšaukti / Pakartoti ---------- */
  function menuUndo() {
    const m = $('#menu');
    if (!m || m.querySelector('[data-ekm]')) return;
    const mk = (k, txt, key) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.ekm = k; b.className = 'ek-mob'; b.textContent = t(txt); b.title = t(txt) + ' (' + key + ')'; return b; };
    const u = mk('undo', 'Atšaukti', 'Ctrl+Z'), r = mk('redo', 'Pakartoti', 'Ctrl+Y'), hr = document.createElement('hr'); hr.className = 'ek-mob';
    m.prepend(u, r, hr);
    m.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ekm]'); if (!b) return;
      e.stopPropagation();
      const A = N.App; if (A && A.p) { if (b.dataset.ekm === 'undo') A.undo(); else A.redo(); }
      m.hidden = true; const mb = $('#mbtn'); if (mb) mb.setAttribute('aria-expanded', 'false');
    });
    const sync = () => { const A = N.App, H = A && A.hist; if (!H) return; u.disabled = !H.u.length; r.disabled = !H.r.length; };
    const mb = $('#mbtn'); if (mb) mb.addEventListener('click', () => setTimeout(sync, 0));
  }

  /* ---------- paleidimas ---------- */
  /* KRITIKA S34: dvi statybos trukmės viename ekrane (juosta 18,0 mėn., Sąmata / Statyba 17,6). P N.buildForecast turi du kelius:
     gyvas projektas → A.simForecast (Sąmata, Statyba), projekto kopija → atskiras skaičiavimas (juosta ir santrauka, kai p.schedule dar nėra).
     Juostos reikšmė likdavo sena: atidarius Sąmatą A.simForecast sukuria p.schedule be _rev pokyčio. Gyvo projekto paviršinė kopija
     (tie patys kambarių masyvai) skaičiuojama tuo pačiu keliu kaip gyvas projektas – vienas šaltinis visur. */
  function wrapForecast() {
    if (!N.buildForecast || N.buildForecast._ek) return !!(N.buildForecast && N.buildForecast._ek);
    const orig = N.buildForecast;
    const f = function (p, est) { const a = N.App; if (a && a.p && p && p !== a.p && p.id === a.p.id && p.rooms === a.p.rooms) return orig(a.p); return orig(p, est); };
    f._ek = true; f._orig = orig;
    N.buildForecast = f;
    return true;
  }
  /* KRITIKA S54: telefone Sąmatoje / Statyboje / Dokumentuose „Įrankiai“ atverdavo tuščią lapą (stalčius paslepia įrankių juostą).
     Dabar pirmiausia uždaromas stalčius (grįžtama į planą / išorę / aplinką, iš kur atėjo), tada P atveria įrankių lapą su to žingsnio įrankiais. */
  // Tik kai lapas iš tikrųjų tuščias: P atveria lapą kaip įprasta, o jei jame nėra nė vieno matomo įrankio – uždaromas stalčius ir lapas atveriamas iš naujo.
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-ms="tools"]');
    if (!b || !document.body.dataset.drawer) return;
    setTimeout(() => {
      const B = document.body; if (B.dataset.ms !== 'tools' || !B.dataset.drawer) return;
      const vis = [...document.querySelectorAll('#dock button')].some((x) => x.getClientRects().length && x.getBoundingClientRect().height > 0);
      if (vis) return;
      const S = N.Shell; if (S && S.closeDrawer) S.closeDrawer();
      if (N.Screens && N.Screens.sheet && document.body.dataset.ms !== 'tools') N.Screens.sheet('tools');
    }, 0);
  });
  function init() {
    if (!wrapForecast()) setTimeout(wrapForecast, 500);
    patchShell();
    patchDocs();
    decorateStart();
    const st = $('#start');
    if (st) new MutationObserver(() => decorateStart()).observe(st, { childList: true, subtree: true });
    let lastZ = null, lastD = null;
    new MutationObserver(() => {
      const z = document.body.dataset.zone || '', d = (document.body.dataset.drawer || '') + '|' + (document.body.dataset.ms || '');
      if (z === lastZ && d === lastD) return;
      lastZ = z; lastD = d;
      syncFold(); reframe(); setMore(false);
    }).observe(document.body, { attributes: true, attributeFilter: ['data-zone', 'data-drawer', 'data-ms'] });
    const hook = () => {
      const bar = $('#v3 .v3bar');
      if (!bar) return;
      syncBar();
      new MutationObserver(() => syncBar()).observe(bar, { childList: true });
    };
    hook();
    document.addEventListener('click', (e) => { if (E._moreOn && !e.target.closest('#ekMorePop,#ekMore')) setMore(false); });
    document.addEventListener('keydown', (e) => {
      if (!E._moreOn) return;
      if (e.key === 'Escape') { setMore(false); const m = $('#ekMore'); if (m) m.focus(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { // rodyklės – po meniu punktus
        const it = [...document.querySelectorAll('#ekMorePop .ek-mi')]; if (!it.length) return;
        e.preventDefault();
        const i = it.indexOf(document.activeElement), n = e.key === 'ArrowDown' ? (i + 1) % it.length : (i <= 0 ? it.length - 1 : i - 1);
        it[n].focus();
      }
    });
    window.addEventListener('resize', () => { if (E._moreOn) setMore(false); });
    // N.Shell / N.App gali būti paruošti vėliau
    swapUI(); patchInsets(); watchWalk(); menuUndo(); zoomBar();
    window.addEventListener('resize', zoomBar);
    // išsaugojimas: A.save() rašo po 0,9 s – uždarant / perkraunant kortelę iškart po pakeitimo paskutinis pakeitimas dingdavo → įrašoma nedelsiant
    const flush = () => { const A = N.App; if (!A || !A.p || A.viewOnly || !N.Store || !N.Store.save) return; try { clearTimeout(A._st); N.Store.save(A.p).catch(() => {}); } catch (e) { /* vieta baigėsi – lieka ankstesnė kopija */ } };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
    try { if (N.LS && N.LS.get('nk-ek-v3min')) setV3Min(true); } catch (e) { /* */ }
    { const ps = $('#pstrip'); if (ps && window.ResizeObserver) new ResizeObserver(() => placeUnderStrip()).observe(ps); }
    setInterval(() => { syncLv(); placeUnderStrip(); }, 700); // K select'as kuriamas ir atnaujinamas per A.renderWallet – pigus sinchronizavimas
    document.addEventListener('change', (e) => { if (e.target && e.target.id === 'lvsel') setTimeout(syncLv, 0); });
    let n = 0;
    const iv = setInterval(() => { patchShell(); patchDocs(); patchInsets(); if ((N.Shell && N.Shell._ek && N.App && N.App._ekDocs) || ++n > 50) clearInterval(iv); }, 100);
  }
  patchShell();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
