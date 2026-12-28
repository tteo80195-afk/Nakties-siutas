/* Namo konfigūratorius — paros laikas, fotorealistiniai vaizdai ir video apžiūra (3D įrankių juosta).
   Naudoja N.View3D: setDaylight, renderPhoto, recordVideo. Vaizdai PDF'ui kaupiami N.App.renders. */
(function () {
  const N = window.N;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const IC = {
    sun: '<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg>',
    moon: '<svg class="ic" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/></svg>',
    cam: '<svg class="ic" viewBox="0 0 24 24"><path d="M3.5 8h3.5l2-3h6l2 3h3.5v11h-17z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    vid: '<svg class="ic" viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5l5-3v9l-5-3z"/></svg>',
  };
  const SEASONS = [[12, 'Žiema'], [4, 'Pavasaris'], [6, 'Vasara'], [9, 'Ruduo']];
  const seasonOf = (m) => (m === 12 || m <= 2 ? 12 : m <= 5 ? 4 : m <= 8 ? 6 : 9);
  const DIRS = ['šiaurėje', 'šiaurės rytuose', 'rytuose', 'pietryčiuose', 'pietuose', 'pietvakariuose', 'vakaruose', 'šiaurės vakaruose'];
  const fmtH = (h) => { const m = Math.round(h * 60); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const CSS = `
  .v3bar .vb.ico{padding:0;width:36px;justify-content:center}
  .dlpop{position:absolute;right:10px;top:56px;width:290px;padding:14px;z-index:5;display:grid;gap:10px}
  .dlpop[hidden]{display:none}
  .dlpop .dlh{display:flex;justify-content:space-between;align-items:baseline}
  .dlpop .dlh b{font-size:14px}.dlpop .dlh span{font-size:20px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--blue)}
  .dlpop input[type=range]{width:100%;accent-color:var(--acc);margin:0}
  .dlpop .seg{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
  .dlpop .seg button{min-height:30px;border:1px solid var(--line);border-radius:8px;background:var(--paper);color:var(--ink);font-size:12px}
  .dlpop .seg button.on{background:var(--blue);border-color:var(--blue);color:#fff}
  .dlpop .nr{display:grid;grid-template-columns:auto 1fr 28px;gap:8px;align-items:center;font-size:12.5px;color:var(--mut)}
  .dlpop .nar{width:26px;height:26px;border-radius:50%;border:1px solid var(--line);display:grid;place-items:center;font-size:11px;font-weight:700;color:var(--bad)}
  .dlpop .inf{font-size:12.5px;color:var(--mut);margin:0}
  .v3prog{position:absolute;inset:0;background:rgba(17,19,23,.55);display:grid;place-items:center;z-index:6}
  .v3prog .bx{background:var(--card);color:var(--ink);border-radius:14px;padding:16px 18px;width:min(320px,80%);display:grid;gap:10px;box-shadow:0 10px 30px rgba(0,0,0,.3)}
  .v3prog .bar{height:6px;border-radius:3px;background:var(--line);overflow:hidden}.v3prog .bar b{display:block;height:100%;width:0;background:var(--acc);transition:width .2s}
  .v3prog .mu{font-size:12.5px;color:var(--mut)}
  .v3prog.live{inset:auto 0 0 0;background:none;display:flex;justify-content:center;padding:12px;pointer-events:none}
  .v3prog.live .bx{pointer-events:auto;width:min(420px,92%)}
  .v3prog .row{display:flex;gap:8px;flex-wrap:wrap}
  .v3prog .num{font-variant-numeric:tabular-nums}
  .tc .tv img.th3{width:100%;height:100%;object-fit:cover;border-radius:8px;display:block}
  dialog .phres{width:100%;border-radius:10px;display:block;margin:4px 0 8px;background:#ddd}
  dialog:has(.phres){width:min(980px,94vw)}
  .tonerow{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:end}
  .tonerow .ev{display:flex;gap:8px;align-items:center}.tonerow .ev input{flex:1}.tonerow .ev b{min-width:44px;text-align:right;font-variant-numeric:tabular-nums}
  .dlpop .hq{display:flex;gap:6px;align-items:center;font-size:12.5px}
  `;
  // tonų atvaizdavimas (REN-02): Neutral – katalogo spalvos, AgX – kinematografinis, ACES – kontrastingas
  const TONES = [['neutral', 'Neutralūs – spalvos kaip kataloge (Khronos PBR Neutral)'], ['agx', 'Kinematografiniai (AgX)'], ['aces', 'Kontrastingi (ACES Filmic)']];
  const fmtEv = (ev) => (ev > 0 ? '+' : ev < 0 ? '−' : '') + Math.abs(ev).toFixed(1).replace('.', ',') + ' EV';
  const LS_TONE = 'namas.tone', LS_HQ = 'namas.v3hq';
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* localStorage nepasiekiamas ar pilnas – nuostata neprivaloma, programa dirba su numatytąja */ } };

  const P = (N.Photo = {
    init() {
      const app = N.App;
      if (!app || !app.v3) return;
      const st = document.createElement('style');
      st.textContent = CSS;
      document.head.appendChild(st);
      const bar = $('#v3 .v3bar');
      const fit = $('#v3fit');
      const mk = (id, ic, title) => { const b = document.createElement('button'); b.id = id; b.className = 'vb ico'; b.title = title; b.setAttribute('aria-label', title); b.innerHTML = ic; bar.insertBefore(b, fit); return b; };
      this.bSun = mk('v3sun', IC.sun, 'Paros laikas ir metų laikas');
      this.bCam = mk('v3photo', IC.cam, 'Fotorealistinis vaizdas');
      this.bVid = mk('v3video', IC.vid, 'Video apžiūra');
      const pop = (this.pop = document.createElement('div'));
      pop.className = 'card dlpop';
      pop.id = 'dlpop';
      pop.hidden = true;
      pop.innerHTML = `<div class="dlh"><b>Paros laikas</b><span id="dlt">14:00</span></div>
        <input type="range" id="dlhour" min="4" max="23.75" step="0.25" aria-label="Valanda">
        <div class="seg" id="dlseason">${SEASONS.map(([m, n]) => `<button type="button" data-m="${m}">${n}</button>`).join('')}</div>
        <div class="seg" id="dlquick"><button type="button" data-q="morning">Rytas</button><button type="button" data-q="noon">Diena</button><button type="button" data-q="sunset">Saulėlydis</button><button type="button" data-q="night">Naktis</button></div>
        <div class="nr"><span>Šiaurė</span><input type="range" id="dlnorth" min="0" max="355" step="5" aria-label="Šiaurės kryptis plane"><span class="nar" id="dlnar">Š</span></div>
        <p class="inf" id="dlinfo"></p>
        <label class="hq"><input type="checkbox" id="dlhq"> Aukšta grafikos kokybė (tas pats – „Vaizdai“ → „Grafika“)</label>`;
      $('#v3').appendChild(pop);
      this.bSun.onclick = (e) => { e.stopPropagation(); this.togglePop(); };
      document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !pop.contains(e.target) && e.target !== this.bSun && !this.bSun.contains(e.target)) this.togglePop(false); });
      const hour = $('#dlhour', pop), north = $('#dlnorth', pop);
      hour.oninput = () => this.apply({ hour: +hour.value });
      hour.onchange = () => this.persist();
      north.oninput = () => this.apply({ north: +north.value });
      north.onchange = () => this.persist();
      $('#dlseason', pop).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; this.apply({ month: +b.dataset.m }); this.persist(); };
      $('#dlquick', pop).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; this.apply({ hour: this.quickHour(b.dataset.q) }); this.persist(); };
      const hq = $('#dlhq', pop);
      // R2: vienas kokybės pasirinkimas – „Aukšta“ (e3-grafika.js); nuotraukinės medžiagos įjungiamos kartu su juo
      { const v0 = this.v3(); hq.checked = !!(v0 && v0.gfxLevel === 'high') || lsGet(LS_HQ) === '1'; }
      hq.onchange = () => { lsSet(LS_HQ, hq.checked ? '1' : '0'); const v = this.v3(); if (v && v.setQuality) v.setQuality(hq.checked ? 'high' : 'auto'); else if (v && v.setHighQuality) v.setHighQuality(hq.checked); };
      // išsaugoti nustatymai: tonai, EV ir aukšta kokybė (šiame kompiuteryje)
      this.applySaved();
      this.bCam.onclick = () => this.photoDialog();
      this.bVid.onclick = () => this.videoDialog();
      this.syncIcon();
      // įkėlus kitą projektą – jo paros laikas
      const orig = app.setProject;
      app.setProject = function (...a) { const r = orig.apply(this, a); try { P.syncIcon(); if (!P.pop.hidden) P.syncPop(); } catch (e) { N.reportError('photo.syncIcon', e); } return r; };
      // pradžios ekrano kortelėms – mažas 3D vaizdas, kai šablonas atidaromas redaktoriuje
      const origTpl = app.newFromTemplate;
      if (origTpl) app.newFromTemplate = function (id, ...a) { const r = origTpl.call(this, id, ...a); setTimeout(() => P.storeThumb(id), 1400); return r; };
    },
    v3() { return N.App && N.App.v3; },
    applySaved() {
      const v = this.v3();
      if (!v || !v.setTone) return;
      let t = null;
      try { t = JSON.parse(lsGet(LS_TONE) || 'null'); } catch (e) { /* nėra ar sugadintas vietinis įrašas – naudojama numatytoji reikšmė */ }
      if (t) v.setTone(t.mode, t.ev);
      if (lsGet(LS_HQ) === '1' && v.setHighQuality) v.setHighQuality(true);
    },
    /** Tonų režimas ir EV: 3D vaizdui iškart, paskutiniam vaizdui – be perrenderinimo (retone). */
    setTone(mode, ev) {
      const v = this.v3();
      if (!v || !v.setTone) return;
      v.setTone(mode, ev);
      lsSet(LS_TONE, JSON.stringify(v.getTone()));
    },
    toneHtml(id) {
      const t = this.v3().getTone();
      return `<div class="tonerow"><label class="f">Tonai<select id="${id}-tm">${TONES.map(([k, n]) => `<option value="${k}"${k === t.mode ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="f">Ekspozicija<span class="ev"><input type="range" id="${id}-ev" min="-2" max="2" step="0.5" value="${t.ev}" aria-label="Ekspozicija (EV)"><b id="${id}-evt">${fmtEv(t.ev)}</b></span></label></div>`;
    },
    bindTone(root, id, onChange) {
      const tm = root.querySelector('#' + id + '-tm'), ev = root.querySelector('#' + id + '-ev'), evt = root.querySelector('#' + id + '-evt');
      if (!tm || !ev) return;
      const go = () => { evt.textContent = fmtEv(+ev.value); this.setTone(tm.value, +ev.value); if (onChange) onChange(tm.value, +ev.value); };
      tm.onchange = go;
      ev.oninput = () => { evt.textContent = fmtEv(+ev.value); };
      ev.onchange = go;
    },
    togglePop(on) {
      const pop = this.pop;
      pop.hidden = on == null ? !pop.hidden : !on;
      this.bSun.classList.toggle('on', !pop.hidden);
      if (!pop.hidden) this.syncPop();
    },
    syncPop() {
      const v = this.v3();
      if (!v) return;
      const d = v.getDaylight();
      const pop = this.pop;
      $('#dlhour', pop).value = d.hour;
      $('#dlnorth', pop).value = d.north;
      $('#dlt', pop).textContent = fmtH(d.hour);
      $('#dlnar', pop).style.transform = `rotate(${d.north}deg)`;
      pop.querySelectorAll('#dlseason button').forEach((b) => b.classList.toggle('on', +b.dataset.m === seasonOf(d.month)));
      const dir = DIRS[Math.round(d.az / 45) % 8];
      $('#dlinfo', pop).textContent = d.alt > 0 ? `Saulė ${Math.round(d.alt)}° virš horizonto, ${dir}. Šešėliai – kaip tikrovėje Lietuvoje.` : 'Saulė nusileidusi – name dega šviesos, šviečia lauko šviestuvai.';
    },
    syncIcon() {
      const v = this.v3();
      if (!v || !this.bSun) return;
      const night = v.getDaylight().night > 0.5;
      this.bSun.innerHTML = night ? IC.moon : IC.sun;
    },
    apply(o) {
      const v = this.v3();
      if (!v) return;
      v.setDaylight(o);
      this.syncPop();
      this.syncIcon();
    },
    persist() {
      const app = N.App, p = app.p, v = this.v3();
      if (!p || !v) return;
      const d = v.getDaylight();
      p.daylight = { hour: d.hour, month: d.month };
      p.site = p.site || {};
      p.site.north = d.north;
      app.save();
    },
    /** Greitieji mygtukai pagal metų laiką: saulėlydis – kai saulė ~4° virš horizonto. */
    quickHour(q) {
      const v = this.v3();
      const m = v ? v.getDaylight().month : 6;
      if (q === 'noon') return m >= 4 && m <= 10 ? 13.5 : 12.5;
      if (q === 'morning') {
        for (let h = 4; h < 12; h += 0.25) if (N.solarPos(h, m).alt > 12) return h;
        return 9;
      }
      if (q === 'sunset') {
        for (let h = 23.5; h > 13; h -= 0.25) if (N.solarPos(h, m).alt > 4) return h;
        return 19;
      }
      for (let h = 17; h < 23.75; h += 0.25) if (N.solarPos(h, m).alt < -10) return Math.min(23.5, h + 0.5);
      return 23;
    },

    /* ---------- 3D miniatiūros pradžios ekranui ---------- */
    thumb3d(id) { try { return localStorage.getItem('nk-th3d-' + id); } catch (e) { return null; } },
    storeThumb(id) {
      const app = N.App, v = this.v3();
      if (!v || !app.p || v._busy || v.mode !== 'orbit' || !$('#start').hidden) return;
      // kol 3D dar ruošiamas (foninės tekstūros, šešėliuoklės) – palaukti, kad nuotrauka neužblokuotų puslapio (greitis-sablonas)
      if (N.v3Preparing && N.v3Preparing(v) && (this._thTry = (this._thTry || 0) + 1) < 40) { setTimeout(() => this.storeThumb(id), 700); return; }
      this._thTry = 0;
      try {
        const cut = v.cutaway;
        if (cut) { v.cutaway = false; v._updateVisibility && v._updateVisibility(); }
        const png = v.snapshot(400, 250);
        if (cut) { v.cutaway = true; v._updateVisibility && v._updateVisibility(); }
        const img = new Image();
        img.onload = () => {
          try {
            const c = document.createElement('canvas');
            c.width = 400; c.height = 250;
            c.getContext('2d').drawImage(img, 0, 0);
            const url = c.toDataURL('image/jpeg', 0.7);
            const IDX = 'nk-th3d-idx';
            let idx = [];
            try { idx = JSON.parse(localStorage.getItem(IDX) || '[]'); } catch (e) { /* nėra ar sugadintas vietinis įrašas – naudojama numatytoji reikšmė */ }
            idx = idx.filter((x) => x[0] !== id);
            idx.push([id, url.length]);
            // ne daugiau ~1 MB: seniausios išmetamos
            let tot = idx.reduce((s, x) => s + x[1], 0);
            while (tot > 1e6 && idx.length > 1) { const [old, n] = idx.shift(); tot -= n; localStorage.removeItem('nk-th3d-' + old); }
            localStorage.setItem('nk-th3d-' + id, url);
            localStorage.setItem(IDX, JSON.stringify(idx));
          } catch (e) { if (!(e && /quota/i.test(e.name + e.message))) console.warn('3D miniatiūra', e); } // vieta baigėsi – miniatiūra tiesiog neišsaugoma (ne klaida)
        };
        img.src = png;
      } catch (e) { console.warn('3D miniatiūra', e); }
    },

    /* ---------- Atsisiuntimas ---------- */
    fileBase() { return ((N.App.p && N.App.p.name) || 'namas').replace(/[^\w\-ąčęėįšųūžĄČĘĖĮŠŲŪŽ ]+/g, '').trim() || 'namas'; },
    async save(name, u8, mime) {
      const dl = window.claude && window.claude.use ? await window.claude.use('downloads').catch(() => null) : null;
      if (dl) { await dl.save({ filename: name, data: u8 }); return true; }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([u8], { type: mime }));
      a.download = name;
      a.click();
      return false;
    },
    dataUrlBytes(url) {
      const bin = atob(url.split(',')[1]);
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return u8;
    },
    /** JPEG su 300 dpi raiška (JFIF APP0) – spaustuvėms. */
    jpeg300(u8) {
      if (u8[0] !== 0xff || u8[1] !== 0xd8) return u8;
      const isJfif = u8[2] === 0xff && u8[3] === 0xe0 && u8[6] === 0x4a && u8[7] === 0x46 && u8[8] === 0x49 && u8[9] === 0x46 && u8[10] === 0;
      if (isJfif) {
        u8[13] = 1; u8[14] = 0x01; u8[15] = 0x2c; u8[16] = 0x01; u8[17] = 0x2c;
        return u8;
      }
      const app0 = [0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, 0x01, 0x2c, 0x01, 0x2c, 0x00, 0x00];
      const out = new Uint8Array(u8.length + app0.length);
      out.set(u8.subarray(0, 2), 0);
      out.set(app0, 2);
      out.set(u8.subarray(2), 2 + app0.length);
      return out;
    },
    shrink(url, max) {
      return new Promise((res) => {
        const img = new Image();
        img.onload = () => {
          const k = Math.min(1, max / Math.max(img.width, img.height));
          if (k >= 1) return res({ url, w: img.width, h: img.height });
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          res({ url: c.toDataURL('image/jpeg', 0.86), w: c.width, h: c.height });
        };
        img.onerror = () => res({ url, w: 0, h: 0 });
        img.src = url;
      });
    },

    /* ---------- Eiga ---------- */
    /** 3D lango proporcijos (plotis / aukštis). */
    viewAspect() {
      const v = this.v3(), c = v && v.renderer && v.renderer.domElement;
      const a = c && c.clientWidth > 0 && c.clientHeight > 0 ? c.clientWidth / c.clientHeight : 16 / 9;
      return N.clamp(a, 0.3, 4);
    },
    progress(title, sub, live) {
      const el = document.createElement('div');
      el.className = 'v3prog' + (live ? ' live' : '');
      el.innerHTML = `<div class="bx"><b>${esc(title)}</b><div class="bar"><b></b></div><span class="mu num">${esc(sub || '')}</span><div class="row">${live ? '<button type="button" class="btn sm acc" data-k="stop">Baigti dabar</button>' : ''}<button type="button" class="btn sm" data-k="x">Atšaukti</button></div></div>`;
      $('#v3').appendChild(el);
      const ac = new AbortController(), stop = new AbortController();
      el.querySelector('[data-k=x]').onclick = () => ac.abort();
      const sb = el.querySelector('[data-k=stop]');
      if (sb) sb.onclick = () => { stop.abort(); sb.disabled = true; sb.textContent = 'Baigiama…'; };
      return {
        signal: ac.signal,
        stopSignal: stop.signal,
        set: (f, txt) => { el.querySelector('.bar b').style.width = Math.round(f * 100) + '%'; if (txt) el.querySelector('.mu').textContent = txt; },
        close: () => el.remove(),
      };
    },

    /* ---------- Fotorealistinis vaizdas ---------- */
    photoDialog() {
      const app = N.App, v = this.v3();
      if (!v || !app.p) return;
      if (v._busy) return app.toast('Palaukite – 3D vaizdas dar užimtas.');
      const d = v.getDaylight();
      const walking = v.mode === 'walk';
      const gi = v.canPathTrace && v.canPathTrace();
      // kelių spindulių sekimo modulis įkeliamas tik paspaudus „Kurti vaizdą“: jo paleidimas silpname kompiuteryje
      // užima kelias sekundes ir sustingdytų šį langą (eigos juostoje tuo metu rodoma „Ruošiama scena“)
      const maxTex = v.renderer.capabilities.maxTextureSize || 4096;
      // kadras – tokių pačių proporcijų kaip 3D langas (kitaip vaizdas būtų platesnis ar aukštesnis nei matytas ekrane – T27)
      const fit = (w) => { const h = Math.max(2, Math.round(w / this.viewAspect() / 2) * 2); return `${w}x${h}`; };
      const sizes = [[fit(1280), 'Greitas'], [fit(1920), 'Full HD', 1], [fit(2560), '2K']].map(([k, t, sel]) => [k, `${t} – ${k.replace('x', '×')} (kaip 3D lange)`, sel]);
      if (maxTex >= 4096) sizes.push([fit(3840), `4K – ${fit(3840).replace('x', '×')} (spaudai, 300 dpi)`], ['3508x2480', 'A4 spaudai – 3508×2480, 300 dpi']);
      app.dialog(`<h2>Fotorealistinis vaizdas</h2>
        <p class="mu">Vaizdas kuriamas iš dabartinio 3D kampo${walking ? ' – iš vietos, kurioje stovite' : ''}. ${walking ? '' : 'Norėdami nufotografuoti kambarį, pirmiau įjunkite „Vaikščioti“.'}</p>
        <label class="f">Kokybė<select id="d-m">${gi ? '<option value="pt" selected>Fotorealistinis – tikras šviesos atspindėjimas (trukmė skaičiuojama…)</option>' : ''}<option value="fast">Greitas – švelnūs šešėliai (trukmė skaičiuojama…)</option></select></label>
        ${gi ? '' : '<p class="note">Šioje naršyklėje ar kompiuteryje fotorealistinis režimas negalimas (reikia WebGL2) – bus naudojamas greitas.</p>'}
        <label class="f">Apšvietimas<select id="d-pre"><option value="">Kaip dabar (${fmtH(d.hour)})</option>${Object.entries(N.PHOTO_PRESETS).map(([k, x]) => `<option value="${k}">${esc(x.name)}</option>`).join('')}</select></label>
        <label class="f">Dydis<select id="d-q">${sizes.map(([k, t, sel]) => `<option value="${k}"${sel ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
        ${gi && N.PT_HDRIS ? `<label class="f">Dangus (fotorealistiniam)<select id="d-sky"><option value="auto">Automatiškai – pagal paros ir metų laiką</option>${Object.entries(N.PT_HDRIS).map(([k, x]) => `<option value="${k}"${v.hdri === k ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : ''}
        ${this.toneHtml('d')}
        ${gi ? '<label class="f"><span><input type="checkbox" id="d-dn" checked> Triukšmo šalinimas (švarus vaizdas jau po keliolikos mėginių)</span></label>' : ''}
        <p class="note">Fotorealistinio vaizdo kūrimą galite bet kada užbaigti mygtuku „Baigti dabar“ – liks jau sukurtas vaizdas.</p>
        <div class="row"><button class="btn acc" value="go">Kurti vaizdą</button><button class="btn" value="no">Atšaukti</button></div>`, (val, f) => {
        if (val !== 'go') return;
        const [w, h] = f.querySelector('#d-q').value.split('x').map(Number);
        const mode = f.querySelector('#d-m').value;
        const dn = f.querySelector('#d-dn');
        const sky = f.querySelector('#d-sky');
        if (sky) v.hdri = sky.value === 'auto' ? null : sky.value;
        const o = { w, h, preset: f.querySelector('#d-pre').value || null, denoise: dn ? dn.checked : true, hdri: sky ? sky.value : 'auto' };
        if (mode === 'pt') this.runPathTraced(o); else this.runPhoto(o);
      });
      // trukmė – iš išmatuotos spartos (anksčiau sukurtų vaizdų arba greito 2 kadrų bandymo), atnaujinama keičiant dydį
      const upd = () => {
        const q = document.querySelector('#d-q'), m = document.querySelector('#d-m');
        if (!q || !m) return;
        const [w, h] = q.value.split('x').map(Number);
        for (const op of m.options) {
          const base = op.value === 'pt' ? 'Fotorealistinis – tikras šviesos atspindėjimas' : 'Greitas – švelnūs šešėliai';
          try { op.textContent = `${base} (${this.estimateText(op.value, w, h)})`; } catch (e) { op.textContent = base; }
        }
      };
      // sparta – iš pasyviai išmatuoto 3D kadro (View3D._ftMark) ar ankstesnių vaizdų; papildomo bandymo, kuris
      // sustingdytų langą kelioms sekundėms, nebėra. Jei dar nežinoma – trukmė parodoma kuriant (eigos juostoje).
      const q0 = document.querySelector('#d-q');
      if (q0) q0.addEventListener('change', upd);
      if (v._ftBest && v.benchRasterAsync) v.benchRasterAsync().then(() => upd()).catch(() => { /* spartos matavimas neprivalomas – laikas įvertinamas iš numatytųjų */ }); else setTimeout(upd, 0);
      this.bindTone(document.querySelector('#dlgf') || document, 'd');
    },
    async runPathTraced(o) {
      const app = N.App, v = this.v3();
      const px = o.w * o.h;
      const { budget: maxSeconds, target, minS } = this.ptPlan(o.w, o.h);
      const pr = this.progress('Kuriamas fotorealistinis vaizdas…', 'Ruošiama scena', true);
      const t0 = performance.now();
      let url, tr0 = 0, n0 = 0;
      try {
        await sleep(30);
        url = await v.renderPathTraced({
          w: o.w, h: o.h, preset: o.preset, hdri: o.hdri || 'auto', maxSamples: target, maxSeconds, minSamples: minS, denoise: o.denoise !== false, signal: pr.signal, stopSignal: pr.stopSignal,
          onProgress: (q) => pr.set(...this.ptProgress(q, target, maxSeconds, (a, b) => { if (a != null) { tr0 = a; n0 = b; } return [tr0, n0]; }, minS)),
        });
      } catch (e) {
        pr.close();
        if (e && e.message === 'abort') return app.toast('Vaizdo kūrimas atšauktas.');
        console.error(e);
        app.toast('Fotorealistinio vaizdo sukurti nepavyko – kuriamas greitas vaizdas.');
        return this.runPhoto(o);
      }
      pr.close();
      const secs = Math.max(1, Math.round((performance.now() - t0) / 1000));
      this.lastPhoto = { url, w: o.w, h: o.h, preset: o.preset };
      const sky = v.lastHdri && N.PT_HDRIS && N.PT_HDRIS[v.lastHdri] ? ` · dangus „${N.PT_HDRIS[v.lastHdri].name}“` : '';
      this.resultDialog(url, `${o.w}×${o.h} · fotorealistinis (${v.lastSamples} mėginiai)${sky} · sukurta per ${secs} s`);
    },
    /** Spindulių sekimo planas: tikslinis mėginių skaičius (su triukšmo šalinimu 48 lauke / 64 interjere – vaizdas švarus,
        docs/reports/renderis.md), laiko biudžetas ir minimumas. */
    ptPlan(w, h) {
      const v = this.v3(), px = w * h, walk = v && v.mode === 'walk';
      return { target: walk ? 64 : 48, budget: px > 6e6 ? 300 : px > 3e6 ? 240 : px > 1.5e6 ? 150 : 75, minS: walk ? 32 : 16 };
    },
    /** Trukmės tekstas pagal šiame kompiuteryje išmatuotą spartą (be pažadų iš anksto). */
    estimateText(kind, w, h) {
      const v = this.v3();
      if (!v || !v.estimatePhoto) return '';
      const pl = this.ptPlan(w, h);
      const e = kind === 'pt' ? v.estimatePhoto('pt', { w, h, spp: pl.target, budget: pl.budget, minS: pl.minS }) : v.estimatePhoto('fast', { w, h, frames: w * h > 4e6 ? 40 : 64 });
      if (!e) return 'trukmė bus parodyta kuriant';
      const s = e.seconds;
      const t = s < 90 ? `apie ${Math.max(5, Math.round(s / 5) * 5)} s` : `apie ${(s / 60).toFixed(s < 600 ? 1 : 0).replace('.', ',')} min.`;
      return `${t} šiame kompiuteryje${kind === 'pt' && e.spp < pl.target ? `, ≈ ${Math.max(1, e.spp)} mėginių` : ''}`;
    },
    /** Eigos juostos dalis ir tekstas: mėginiai n/tikslas ir likęs laikas (pagal tikrąjį greitį). mem – pirmojo mėginio laikas. */
    ptProgress(q, target, budget, mem, minS = 0) {
      const t = q.seconds || 0, n = q.samplesF != null ? q.samplesF : q.samples || 0;
      if (q.phase === 'scene') return [0.01, 'Ruošiama scena'];
      if (n <= 0) return [Math.min(0.05, 0.01 + t / 600), 'Ruošiami šešėliai ir atspindžiai…'];
      let [tr0, n0] = mem();
      if (!tr0) [tr0, n0] = mem(t, n);
      const rate = n > n0 && t > tr0 ? (n - n0) / (t - tr0) : 0;
      // kaip renderPathTraced: iki tikslo, bet ne ilgiau biudžeto – nebent dar nesurinktas minimumas (tada iki 3× biudžeto)
      const stopT = Math.max(budget, rate > 0 && n < minS ? Math.min(3 * budget, t + (minS - n) / rate) : 0);
      const left = rate > 0 ? Math.max(0, Math.min((target - n) / rate, stopT - t)) : null;
      const f = Math.max(0.05, Math.min(1, left != null ? t / (t + left) : Math.max(n / target, t / budget)));
      const lt = left == null ? '' : left >= 90 ? ` · liko ~${Math.round(left / 60)} min.` : ` · liko ~${Math.max(1, Math.round(left))} s`;
      return [f, `Šviesos mėginiai: ${n < 1 ? '<1' : Math.floor(n)}/${target}${lt} – vaizdas ryškėja`];
    },
    async runPhoto(o) {
      const app = N.App, v = this.v3();
      const pr = this.progress('Kuriamas vaizdas…', 'Kaupiama šviesa ir šešėliai');
      const t0 = performance.now();
      let url;
      try {
        await sleep(30);
        url = await v.renderPhoto({ w: o.w, h: o.h, preset: o.preset, signal: pr.signal, onProgress: (f) => pr.set(f, `Kaupiama šviesa ir šešėliai – ${Math.round(f * 100)} %`) });
      } catch (e) {
        pr.close();
        if (e && e.message === 'abort') return app.toast('Vaizdo kūrimas atšauktas.');
        console.error(e);
        return app.toast('Vaizdo sukurti nepavyko: per mažai vaizdo plokštės atminties. Pabandykite mažesnį dydį.');
      }
      pr.close();
      const secs = Math.max(1, Math.round((performance.now() - t0) / 1000));
      this.lastPhoto = { url, w: o.w, h: o.h, preset: o.preset };
      this.resultDialog(url, `${o.w}×${o.h} · sukurta per ${secs} s`);
    },
    resultDialog(url, info) {
      const app = N.App;
      const v = this.v3();
      const canTone = !!(v && v._hdr && v.retone);
      app.dialog(`<h2>Vaizdas paruoštas</h2><img class="phres" alt="Fotorealistinis namo vaizdas" src="${url}">
        <p class="mu">${esc(info)}</p>
        ${canTone ? this.toneHtml('r') + '<p class="mu">Tonus ir ekspoziciją galima keisti – vaizdas iš naujo nekuriamas.</p>' : ''}
        <div class="row"><button class="btn acc" type="button" id="d-dl">Atsisiųsti JPG</button><button class="btn" type="button" id="d-pdf">Įdėti į PDF</button><button class="btn" value="no">Uždaryti</button></div>`, () => {});
      const f = $('#dlgf');
      if (canTone) {
        this.bindTone(f, 'r', (mode, ev) => {
          const u = v.retone({ mode, ev });
          if (!u) return;
          url = u;
          if (this.lastPhoto) this.lastPhoto.url = u;
          f.querySelector('.phres').src = u;
        });
      }
      f.querySelector('#d-dl').onclick = async () => {
        try {
          const n = this.fileBase() + '-vaizdas-' + (this.shots = (this.shots || 0) + 1) + '.jpg';
          const ok = await this.save(n, this.jpeg300(this.dataUrlBytes(url)), 'image/jpeg');
          app.toast(ok ? 'Vaizdas atsisiųstas.' : 'Jei atsisiuntimas neprasidėjo, ši naršyklės vieta jo neleidžia.');
        } catch (e) { console.error(e); app.toast('Atsisiųsti nepavyko.'); }
      };
      f.querySelector('#d-pdf').onclick = async (e) => {
        const btn = e.currentTarget;
        const sm = await this.shrink(url, 2000);
        const list = this.renders();
        list.push({ url: sm.url, w: sm.w, h: sm.h, label: (this.lastPhoto && this.lastPhoto.preset && N.PHOTO_PRESETS[this.lastPhoto.preset] ? N.PHOTO_PRESETS[this.lastPhoto.preset].name : 'Vizualizacija') });
        while (list.length > 6) list.shift();
        btn.disabled = true;
        btn.textContent = 'Įdėta į PDF';
        app.toast(`PDF bus ${list.length} ${list.length === 1 ? 'vizualizacija' : list.length < 10 ? 'vizualizacijos' : 'vizualizacijų'}.`);
      };
    },
    /** Šio projekto vizualizacijos PDF'ui (laikomos tik atmintyje). */
    renders() {
      const app = N.App, pid = app.p && app.p.id;
      if (this._rpid !== pid) { this._rpid = pid; app.renders = []; }
      return app.renders;
    },

    /* ---------- Video ---------- */
    videoDialog(pre) {
      const app = N.App, v = this.v3();
      if (!v || !app.p) return;
      if (v._busy) return app.toast('Palaukite – 3D vaizdas dar užimtas.');
      if (!v.canRecord()) {
        return app.dialog(`<h2>Video įrašyti negalima</h2><p class="mu">Ši naršyklė arba jos nustatymai neleidžia įrašyti vaizdo. Pabandykite naujausią Chrome, Edge arba Firefox.</p><div class="row"><button class="btn pri" value="ok">Gerai</button></div>`, () => {});
      }
      const hasRooms = app.p.rooms.some((r) => !N.isOutdoor(r));
      const fr = !!(v.canRecordFrames && v.canRecordFrames());
      const keys = app.p.camKeys || [];
      const multi = app.p.levels.filter((l) => app.p.rooms.some((r) => r.level === l.idx && !N.isOutdoor(r))).length > 1;
      const last = Object.assign({}, this._vid || {}, pre ? { kind: pre } : {});
      const hasSim = !!(app.p.sim && app.p.sim.stages);
      const opt = (val, txt, dis) => `<option value="${val}"${last.kind === val || last.q === val || last.fps === val ? ' selected' : ''}${dis ? ' disabled' : ''}>${txt}</option>`;
      app.dialog(`<h2>Video apžiūra</h2>
        <p class="mu">Programa pati nufilmuos namą – vaizdo įrašą galėsite parodyti šeimai ar statybininkui. Apšvietimas – kaip nustatytas paros laikas.</p>
        <label class="f">Maršrutas<select id="d-k">${hasRooms ? opt('tour', multi ? 'Aplink namą ir pro kambarius visuose aukštuose' : 'Aplink namą ir pro kambarius (~30 s)') : ''}${opt('orbit', 'Apskridimas aplink namą (16 s)')}${opt('sun', 'Diena nuo ryto iki vakaro (20 s)')}${opt('build', hasSim ? 'Statybos – nuo sklypo paruošimo iki baldų (36 s)' : 'Statybos (pirmiau paspauskite „▶ Statyti“)', !hasSim)}${opt('keys', `Mano maršrutas – ${keys.length} kadr.${keys.length < 2 ? ' (reikia bent 2)' : ''}`, keys.length < 2)}</select></label>
        <div class="row" style="gap:6px;margin:-2px 0 8px"><button class="btn sm" value="key">+ Įsiminti dabartinį vaizdą</button>${keys.length ? '<button class="btn sm" value="clr">Išvalyti kadrus</button>' : ''}</div>
        <p class="mu" style="margin-top:-4px">Savas maršrutas: pasukite 3D vaizdą (ar įeikite į namą su „Vaikščioti“), paspauskite „Įsiminti“, kartokite. Kamera sklandžiai praskris per visus kadrus.</p>
        <label class="f">Kokybė<select id="d-vq">${opt('1280x720', 'HD – 1280×720')}${opt('1920x1080', 'Full HD – 1920×1080')}${fr ? opt('3840x2160', '4K – 3840×2160') : ''}</select></label>
        ${fr ? `<label class="f">Kadrų dažnis<select id="d-fps">${opt('30', '30 kadrų/s')}${opt('60', '60 kadrų/s – sklandžiau')}</select></label>` : ''}
        ${fr ? `<label class="f">Formatas<select id="d-fmt"><option value="mp4"${last.fmt === 'webm' ? '' : ' selected'}>MP4 – tinka telefonams, PowerPoint (jei naršyklė moka; kitaip WebM)</option><option value="webm"${last.fmt === 'webm' ? ' selected' : ''}>WebM</option></select></label>` : ''}
        ${fr ? `<label class="f">Vaizdo kokybė<select id="d-vql"><option value="high"${last.vql === 'fast' ? '' : ' selected'}>Aukšta – glotnūs kraštai, šešėliai kampuose (įrašoma kelis kartus ilgiau)</option><option value="fast"${last.vql === 'fast' ? ' selected' : ''}>Greita</option></select></label>` : ''}
        ${fr && N.VideoMusic && typeof AudioEncoder !== 'undefined' ? `<label class="f">Foninė muzika<select id="d-mus"><option value="calm"${!last.music || last.music === 'calm' ? ' selected' : ''}>Rami – švelnūs akordai ir varpeliai</option><option value="bright"${last.music === 'bright' ? ' selected' : ''}>Šviesi, gyvesnė</option><option value="none"${last.music === 'none' ? ' selected' : ''}>Be muzikos</option></select></label>` : ''}
        <label class="f"><span><input type="checkbox" id="d-ttl"${last.titles === false ? '' : ' checked'}> Pavadinimas, kambarių vardai, plotas ir kaina kadre</span></label>
        <p class="note">${fr ? 'Video kuriamas kadras po kadro – nestrigs net lėtame kompiuteryje; ilgesniam ar 4K įrašui gali prireikti kelių minučių.' : 'Įrašymo metu 3D vaizdas juda pats – nieko nespauskite, kol baigsis.'}</p>
        <div class="row"><button class="btn acc" value="go">Įrašyti</button><button class="btn" value="no">Atšaukti</button></div>`, (val, f) => {
        if (val === 'key') {
          const k = v.captureKey();
          app.p.camKeys = (app.p.camKeys || []).concat([k]).slice(-24);
          app.commit();
          app.toast(`Kadras ${app.p.camKeys.length} įsimintas. Pasukite vaizdą ir įsiminkite kitą.`);
          return;
        }
        if (val === 'clr') { delete app.p.camKeys; app.commit(); app.toast('Maršruto kadrai išvalyti.'); return; }
        if (val !== 'go') return;
        const q = f.querySelector('#d-vq').value, [w, h] = q.split('x').map(Number);
        const fps = f.querySelector('#d-fps') ? f.querySelector('#d-fps').value : '30';
        const kind = f.querySelector('#d-k').value, titles = f.querySelector('#d-ttl').checked;
        const fmt = f.querySelector('#d-fmt') ? f.querySelector('#d-fmt').value : 'mp4';
        const music = f.querySelector('#d-mus') ? f.querySelector('#d-mus').value : 'none';
        const vql = f.querySelector('#d-vql') ? f.querySelector('#d-vql').value : 'fast';
        this._vid = { kind, q, fps, titles, fmt, music, vql };
        this.runVideo({ kind, w, h, fps: +fps, titles, format: fmt, music, quality: vql });
      });
    },
    async runVideo(o) {
      const app = N.App, v = this.v3();
      const pr = this.progress('Įrašomas video…', 'Kamera skrenda aplink namą');
      let blob;
      try {
        await sleep(30);
        const lbl = (f, x) => (x && x.frames ? `Kadras ${x.frame} iš ${x.frames} · ` : '') + (o.kind === 'keys' ? 'Mano maršrutas' : o.kind === 'sun' ? 'Diena nuo ryto iki vakaro' : x ? (x.walk ? (app.p.levels.length > 1 ? `Einama pro kambarius – ${N.levelName(x.level)}` : 'Einama pro kambarius') : 'Kamera skrenda aplink namą') : f < 0.3 || o.kind === 'orbit' ? 'Kamera skrenda aplink namą' : 'Einama pro kambarius');
        blob = await v.recordVideo({ kind: o.kind, w: o.w, h: o.h, fps: o.fps || 30, titles: o.titles, format: o.format, music: o.music, quality: o.quality, signal: pr.signal, onProgress: (f, x) => pr.set(f, lbl(f, x)) });
      } catch (e) {
        pr.close();
        if (e && e.message === 'abort') return app.toast('Video įrašymas atšauktas.');
        console.error(e);
        return app.toast('Video įrašyti nepavyko.');
      }
      pr.set(1, 'Išsaugoma…');
      try {
        const u8 = new Uint8Array(await blob.arrayBuffer());
        const ext = /mp4/.test(blob.type) ? 'mp4' : 'webm';
        const ok = await this.save(this.fileBase() + '-apziura.' + ext, u8, blob.type);
        app.toast(ok ? `Video išsaugotas (${(u8.length / 1048576).toFixed(1)} MB).` : 'Jei atsisiuntimas neprasidėjo, ši naršyklės vieta jo neleidžia.');
      } catch (e) { console.error(e); app.toast('Video išsaugoti nepavyko.'); }
      pr.close();
    },
  });

  window.addEventListener('nk-v3', () => { try { P.init(); } catch (e) { console.error('Photo UI', e); } }, { once: true }); // app.js initView3D
})();
