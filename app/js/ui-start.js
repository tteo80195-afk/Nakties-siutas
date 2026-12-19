/* Namo konfigūratorius — E1.3 ramus pradžios ekranas ir versija „Paprasta / Statybininkams“ (KELIONE 1 p.).
   Pradžios ekrano vaizdai (#start[data-view]):
     home      – du pagrindiniai pasirinkimai: „Pradėti nuo šablono“ (atidaro esamą šablonų pasirinkimą) ir „Tuščias lapas“,
                 versijos pasirinkimas ir paskutiniai projektai;
     templates – esamas šablonų pasirinkimas (app.js startTplHTML: filtrai, „Padėsime išsirinkti“, kortelės);
     projects  – „Mano projektai“ (kortelės su „Ištrinti“).
   Versija saugoma projekte p.ui.version ('simple' | 'builder'), numatytoji naujiems projektams – localStorage 'nk-ui-version'.
   „Statybininkams“ įjungia esamą statybininko režimą (N.Pro, meniu „Statybininko režimas“), „Paprasta“ – išjungia;
   jungiklis antraštėje (#us-ver) matomas visada, <body data-ver="simple|builder"> – kitoms sąsajos dalims.
   API: N.UIStart.version(p), setVersion(v), defVersion(), home(app, projects), bar(app), view(v). */
(function () {
  const N = (window.N = window.N || {});
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LSK = 'nk-ui-version';
  const VERS = ['simple', 'builder'];
  const ok = (v) => VERS.includes(v);
  const NAME = { simple: 'Paprasta', builder: 'Statybininkams' };
  const VHELP = { simple: 'Paprasta: planas, apdaila, išorė ir aplinka, viena aiški kaina ir statybos laikas.', builder: 'Statybininkams: savikaina, antkainis, kaina užsakovui, savi įkainiai, PP, IFC' };
  const ICON = {
    tpl: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 22L18 12l12 10"/><path d="M9 20v16h18V20"/><path d="M15 36v-7h6v7"/><path d="M28 18l8-6 8 6"/><path d="M30 17v19h12V17" opacity=".55"/></svg>',
    blank: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 6h17l9 9v27H12z"/><path d="M29 6v9h9"/><path d="M25 24v12M19 30h12"/></svg>',
  };

  const U = (N.UIStart = {
    /** Numatytoji versija naujiems projektams (paskutinė pasirinkta). */
    defVersion() { const v = N.LS ? N.LS.get(LSK) : null; return ok(v) ? v : 'simple'; },
    /** Projekto versija; projektas be p.ui – numatytoji. */
    version(p) { p = p || (N.App && N.App.p); return p && p.ui && ok(p.ui.version) ? p.ui.version : U.defVersion(); },

    /** Statybininko režimas (N.Pro) pagal versiją; nieko nekeičia, jei jau sutampa (kainų talpyklos lieka galioti). */
    syncPro(v) {
      const P = N.Pro;
      if (!P || !P.s || !!P.s.on === (v === 'builder')) return false;
      P.s.on = v === 'builder';
      P.apply(); // iškart (debesies režime Pro.save pritaiko tik po įrašymo)
      U._sync = true; // Pro.save kabliukas versijos atgal nerašo (setProject metu N.App.p – dar senas projektas)
      try { P.save().catch((e) => console.warn(e)); } finally { U._sync = false; }
      return true;
    },
    /** Antraštės jungiklis ir pradžios ekrano pasirinkimas rodo tą pačią versiją. */
    paint() {
      const v = U.version();
      document.body.dataset.ver = v;
      document.body.classList.toggle('v-simple', v === 'simple'); // paprastoje versijoje .builder-only paslėpti (žargonas: STR, IFC/BIM, P50/P90…)
      document.body.classList.toggle('v-builder', v === 'builder');
      document.querySelectorAll('[data-usver]').forEach((b) => {
        const on = b.dataset.usver === v;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
      });
    },
    /** Pakeičia versiją: projekte, numatytąją naujiems projektams ir statybininko režimą. */
    setVersion(v, quiet) {
      if (!ok(v)) return;
      const A = N.App, p = A && A.p;
      const same = U.version() === v && (!p || (p.ui && p.ui.version === v));
      if (N.LS) N.LS.set(LSK, v);
      if (p) { p.ui = Object.assign({}, p.ui, { version: v }); A.save(); }
      const changed = U.syncPro(v);
      U.paint();
      if (p && changed) { p._rev = (p._rev || 0) + 1; A.renderAll(); }
      if (!quiet && !same && A && A.toast) A.toast(v === 'builder'
        ? t('Versija „Statybininkams“: sąmatoje matysite savikainą, antkainį ir kainą užsakovui, galėsite naudoti savo įkainius.')
        : t('Versija „Paprasta“: rodoma tai, ko reikia namui susikurti, ir aiški kaina.'));
    },
    /** Pradžios ekrano vaizdas be perpiešimo: home | templates | projects. */
    view(v) {
      const s = document.getElementById('start');
      if (!s) return;
      if (N.App) N.App.startView = v;
      s.dataset.view = v;
      s.scrollTop = 0;
      const f = v === 'home' && s.querySelector('.us-choices .us-card');
      if (f) f.focus({ preventScroll: true });
    },

    /** Ramus pradžios vaizdas (app.js renderStart). Klasės .sh .row – genui.js čia įdeda „Namas pagal norus“; .us-links .grid – mission.js pasiūlymo vieta (rami nuoroda, ne reklama). */
    home(app, projects) {
      const v = U.version(app.p);
      const nT = (N.TEMPLATES || []).length;
      const recent = (projects || []).slice().sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 4);
      const vopt = (k, d) => `<button type="button" class="us-vopt${v === k ? ' on' : ''}" data-usver="${k}" aria-pressed="${v === k}"><b>${t(NAME[k])}</b><span>${t(d)}</span></button>`;
      return `<section class="us-home" aria-label="${t('Pradžia')}"><div class="sh us-hero"><div class="in">
        <h1>${t('Susikurkite savo namą')}</h1>
        <p class="us-lead">${t('Pradėkite nuo paruošto namo arba nuo tuščio lapo. Planą, apdailą, išorę ir aplinką galėsite keisti bet kada – kaina ir statybos laikas skaičiuojami iš karto.')}</p>
        <div class="row us-choices">
          <button type="button" class="us-card" data-act="templates">${ICON.tpl}<b>${t('Pradėti nuo šablono')}</b><span>${t('{n} paruoštų namų: 1–3 aukštai, su rūsiu, garažu ar terasa', { n: nT })}</span></button>
          <button type="button" class="us-card" data-act="newblank">${ICON.blank}<b>${t('Tuščias lapas')}</b><span>${t('Nubraižykite planą patys: kambariai, sienos, durys ir langai')}</span></button>
        </div>
        <div class="us-links"><button type="button" class="us-link" data-act="newtrace">${t('Perpiešti savo plano nuotrauką')}</button>${app.p ? `<button type="button" class="us-link" data-act="closestart">${t('Grįžti į projektą „{n}“', { n: esc(app.p.name || '') })}</button>` : ''}<span class="grid us-ms" aria-hidden="true"></span></div>
        <div class="us-version" role="group" aria-labelledby="us-vh"><h2 id="us-vh">${t('Versija')}</h2>
          <div class="us-vopts">${vopt('simple', 'Planas, apdaila, išorė ir aplinka, aiški kaina ir laikas.')}${vopt('builder', 'Papildomai: savikaina, antkainis, savi įkainiai ir užsakovo duomenys.')}</div>
          <p class="us-note">${t('Versiją galėsite pakeisti bet kada – viršuje, šalia meniu „Projektas“.')}</p></div>
        ${recent.length ? `<div class="us-recent"><div class="us-rh"><h2>${t('Mano projektai')}</h2><button type="button" class="us-link" data-usv="projects">${t('Visi projektai ({n})', { n: projects.length })}</button></div>
          <ul>${recent.map((pr) => `<li><button type="button" class="us-proj" data-open="${esc(pr.id)}"><b>${esc(pr.name || t('Be pavadinimo'))}</b><span>${t('Keista {d}', { d: new Date(pr.updated).toLocaleDateString(N.LOCALE) })}</span></button></li>`).join('')}</ul></div>` : ''}
      </div></div></section>`;
    },
    /** Šablonų / projektų vaizdo viršus: grįžti į pradžią. */
    bar(app) {
      const none = !(app._projects || []).length;
      return `<div class="us-bar"><button type="button" class="btn ghost us-back" data-usv="home">← ${t('Atgal į pradžią')}</button>${none ? `<p class="mu us-none">${t('Išsaugotų projektų dar nėra – pradėkite nuo šablono arba tuščio lapo.')}</p>` : ''}</div>`;
    },

    /** Antraštės jungiklis (savarankiškas elementas; vieta – #hdr .hr pradžia). */
    mountToggle() {
      if (document.getElementById('us-ver')) return;
      const hdr = document.getElementById('hdr');
      if (!hdr) return;
      const host = hdr.querySelector('.hr') || hdr;
      const d = document.createElement('div');
      d.id = 'us-ver'; d.className = 'us-ver'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', t('Versija'));
      d.title = t('Versija: Paprasta arba Statybininkams (savikaina, antkainis, savi įkainiai). Keičiama bet kada, saugoma projekte.');
      // Kritikas 2 (14): vienintelė versijos vieta – šis jungiklis; trumpas paaiškinimas prie jo
      d.innerHTML = `<span class="us-vl">${t('Versija')}</span>` + VERS.map((k) => `<button type="button" data-usver="${k}" aria-pressed="false" title="${esc(t(VHELP[k]))}">${t(NAME[k])}</button>`).join('')
        + `<button type="button" class="us-vq" data-usvq="1" aria-label="${esc(t('Kuo skiriasi versijos?'))}" title="${esc(t(VHELP.builder))}">?</button>`;
      host.insertBefore(d, host.firstChild);
      U.paint();
    },
    /** Projekto meniu: profesionalūs punktai (STR leidimo paketas, IFC/BIM, rangovų paketai, revizijos, RFI) – tik „Statybininkams“. */
    markMenu() {
      U.BUILDER_MENU.forEach((m) => { const b = document.querySelector(`#menu [data-m="${m}"]`); if (b) b.classList.add('builder-only'); });
    },
    BUILDER_MENU: ['pp', 'ppzip', 'ifc', 'trades', 'changes', 'rfi', 'pro'],
    /** Kritikas 2 (14): versijų paaiškinimas prie jungiklio (b – „?“ mygtukas; null – uždaryti). */
    help(b) {
      if (U._help) { U._help.remove(); U._help = null; if (!b) return; }
      if (!b) return;
      const d = document.createElement('div');
      d.className = 'card hpop'; d.id = 'us-vhelp'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', t('Versijos'));
      d.innerHTML = `<p><b>${esc(t('Paprasta'))}</b> – ${esc(t('planas, apdaila, išorė ir aplinka, viena aiški kaina ir statybos laikas.'))}</p><p><b>${esc(t('Statybininkams'))}</b> – ${esc(t('savikaina, antkainis, kaina užsakovui, savi įkainiai, statybos leidimo paketas (PP), BIM modelis (IFC).'))}</p><p class="mu">${esc(t('Abi versijos dirba su tuo pačiu projektu – perjunkite bet kada.'))}</p>`;
      document.body.appendChild(d);
      const r = b.getBoundingClientRect();
      d.style.top = Math.round(r.bottom + 8) + 'px';
      d.style.left = Math.round(Math.max(8, Math.min(innerWidth - d.offsetWidth - 8, r.right - d.offsetWidth))) + 'px';
      U._help = d;
    },

    /** Kabliukai: projekto atidarymas, atšaukimas, statybininko režimo dialogas. */
    install() {
      const A = N.App;
      if (!A || A._usInstalled) return;
      A._usInstalled = true;
      // naujas projektas – numatytoji versija; senas be p.ui – kaip buvo (pagal statybininko režimą), kad atidarius niekas nepasikeistų
      const setP = A.setProject;
      A.setProject = function (p, fresh) {
        if (p && !(p.ui && ok(p.ui.version))) p.ui = Object.assign({}, p.ui, { version: fresh ? U.defVersion() : N.Pro && N.Pro.on ? 'builder' : U.defVersion() });
        if (p) U.syncPro(p.ui.version); // prieš piešimą – sąmata iškart pagal versiją
        const r = setP.apply(this, arguments);
        U.paint();
        return r;
      };
      // atšaukimas / pakartojimas versijos negrąžina (tai ne plano keitimas)
      const rest = A.restore;
      A.restore = function (s) { if (s && this.p && this.p.ui) s.ui = this.p.ui; return rest.apply(this, arguments); };
      // statybininko režimas įjungtas / išjungtas meniu dialoge → versija projekte ir jungiklyje
      if (N.Pro && N.Pro.save && !N.Pro.save._us) {
        const sv = N.Pro.save;
        N.Pro.save = function () {
          const r = sv.apply(this, arguments);
          if (U._sync) return r;
          const v = this.s && this.s.on ? 'builder' : 'simple', p = A.p;
          if (p && U.version(p) !== v) { p.ui = Object.assign({}, p.ui, { version: v }); if (N.LS) N.LS.set(LSK, v); A.save(); }
          U.paint();
          return r;
        };
        N.Pro.save._us = true;
      }
      document.addEventListener('click', (e) => {
        const vq = e.target.closest('[data-usvq]');
        if (vq) { e.preventDefault(); U.help(vq); return; }
        if (U._help && !e.target.closest('.hpop')) U.help(null);
        const vb = e.target.closest('[data-usver]');
        if (vb) { e.preventDefault(); U.setVersion(vb.dataset.usver); return; }
        const vw = e.target.closest('#start [data-usv]');
        if (vw) { e.preventDefault(); U.view(vw.dataset.usv); }
      });
      // „Padėsime išsirinkti“ (šablonų filtrai) suskleistas; atskleistas lieka atskleistas po perpiešimo
      document.addEventListener('toggle', (e) => { if (e.target && e.target.matches && e.target.matches('#start details.wiz')) A._wizOpen = e.target.open; }, true);
      U.mountToggle();
      U.markMenu();
      U.paint();
    },
  });

  if (N.App) U.install();
  else window.addEventListener('DOMContentLoaded', () => U.install());
})();
