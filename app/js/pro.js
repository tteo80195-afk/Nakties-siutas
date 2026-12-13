/* Namo konfigūratorius — statybininko režimas (V2).
   Įmonės duomenys ir logotipas, antkainis, savi įkainiai (perrašo kainų katalogą),
   užsakovo duomenys projekte, savikaina / kaina klientui sąmatoje.
   Nustatymai saugomi paskyroje (db dokumentas 'pro') arba naršyklėje ('nk-pro').
   API: N.Pro.s, N.Pro.on, N.Pro.load(), N.Pro.save(), N.Pro.client(total),
        N.Pro.costBlock(app, est), N.Pro.dialog(app), N.Pro.priceDialog(app). */
(function () {
  const N = (window.N = window.N || {});
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DEF = { on: false, company: '', code: '', contacts: '', logo: '', markup: 15, validity: 30, overrides: {} };
  const BASE = {}; // pradinės katalogo kainos: id → {m, d, src}

  const Pro = (N.Pro = {
    s: Object.assign({}, DEF),
    get on() { return !!this.s.on; },

    async load() {
      let s = N.LS.get('nk-pro');
      const St = N.Store;
      if (St && St.mode === 'cloud') {
        try {
          const d = await St.col().doc('pro').get();
          if (d.exists) s = d.data();
        } catch (e) { console.warn(e); }
      }
      this.s = Object.assign({}, DEF, s || {});
      this.s.overrides = Object.assign({}, (s && s.overrides) || {});
      this.apply();
      return this.s;
    },
    async save() {
      const s = Object.assign({}, this.s);
      N.LS.set('nk-pro', s);
      const St = N.Store;
      if (St && St.mode === 'cloud') { try { await St.col().doc('pro').set(Object.assign({ kind: 'pro' }, s)); } catch (e) { console.warn(e); } }
      this.apply();
    },
    // Savi įkainiai perrašo N.PRICES; pradinės reikšmės saugomos, kad būtų galima grąžinti.
    apply() {
      for (const id in BASE) { const p = N.PRICES[id]; if (p) Object.assign(p, BASE[id]); delete BASE[id]; }
      if (!this.s.on) return;
      for (const id in this.s.overrides) {
        const p = N.PRICES[id], o = this.s.overrides[id];
        if (!p || !o) continue;
        BASE[id] = { m: p.m, d: p.d, src: p.src };
        if (o.m != null && o.m !== '') p.m = +o.m;
        if (o.d != null && o.d !== '') p.d = +o.d;
        p.src = 'own';
      }
    },
    client(total) { return total * (1 + (this.on ? +this.s.markup || 0 : 0) / 100); },

    /* Sąmatos skydelio blokas statybininkui */
    costBlock(app, e) {
      if (!this.on) return '';
      const p = app.p, c = p.client || {};
      const mk = +this.s.markup || 0;
      const own = e.lines.filter((l) => l.src === 'own').length;
      return `<div><h2>Statybininkui</h2>
        <div class="kpi"><div><b>${N.fmtT(e.total)}</b><span>savikaina</span></div><div><b>${N.fmtT(e.total * mk / 100)}</b><span>antkainis ${mk} %</span></div><div class="hi" style="grid-column:1/-1"><b>${N.fmtT(this.client(e.total))}</b><span>kaina užsakovui${this.s.company ? ' · ' + esc(this.s.company) : ''}</span></div></div>
        <p class="mu">${own ? `Savi įkainiai: ${own} eil. sąmatoje.` : 'Naudojamos katalogo kainos.'} Darbo valandos: ${Math.round(e.lines.reduce((a, l) => a + (l.h || 0), 0))} val.</p>
        <div class="g2" style="margin-top:8px"><label class="f">Užsakovas<input id="f-pcn" type="text" value="${esc(c.name || '')}" placeholder="Vardas, pavardė"></label><label class="f">Telefonas, el. paštas<input id="f-pcc" type="text" value="${esc(c.contact || '')}"></label></div>
        <label class="f">Statybos vieta<input id="f-pca" type="text" value="${esc(c.address || '')}" placeholder="Adresas arba sklypo kadastro nr."></label>
        <div class="row"><button class="btn sm" data-act="pro-prices">Mano įkainiai</button><button class="btn sm" data-act="pro-set">Įmonė ir antkainis</button></div></div>`;
    },
    input(app, el) {
      const map = { 'f-pcn': 'name', 'f-pcc': 'contact', 'f-pca': 'address' };
      if (!map[el.id]) return false;
      app.p.client = Object.assign({}, app.p.client || {}, { [map[el.id]]: el.value });
      app.save();
      return true;
    },
    click(app, b) {
      const a = b.dataset.act;
      if (a === 'pro-prices') { this.priceDialog(app); return true; }
      if (a === 'pro-set') { this.dialog(app); return true; }
      return false;
    },

    /* Nustatymų langas */
    dialog(app) {
      const s = this.s;
      app.dialog(`<h2>Statybininko režimas</h2>
        <p class="mu">Įjungus sąmatoje matysite savikainą, antkainį ir kainą užsakovui, galėsite naudoti savo įkainius, o PDF pasiūlyme bus jūsų įmonės duomenys.</p>
        <label class="f"><span><input type="checkbox" id="d-pon" ${s.on ? 'checked' : ''}> Įjungti statybininko režimą</span></label>
        <div class="g2"><label class="f">Įmonė<input id="d-pco" type="text" value="${esc(s.company)}" placeholder="UAB „Statyba“"></label><label class="f">Įmonės kodas<input id="d-pcd" type="text" value="${esc(s.code)}"></label></div>
        <label class="f">Kontaktai (rodomi PDF)<input id="d-pct" type="text" value="${esc(s.contacts)}" placeholder="+370 600 00000 · info@imone.lt · imone.lt"></label>
        <div class="g2"><label class="f">Antkainis, %<input id="d-pmk" type="number" min="0" max="100" step="1" value="${s.markup}"></label><label class="f">Pasiūlymas galioja, d.<input id="d-pva" type="number" min="1" max="365" step="1" value="${s.validity}"></label></div>
        <div class="f"><span>Logotipas</span><div class="row" style="margin-top:4px;align-items:center">${s.logo ? `<img src="${s.logo}" alt="Logotipas" style="max-height:44px;max-width:160px;border-radius:6px">` : '<span class="mu">Neįkeltas</span>'}<button class="btn sm" type="button" id="d-plg">Įkelti (PNG, JPG)</button>${s.logo ? '<button class="btn sm" type="button" id="d-plx">Pašalinti</button>' : ''}</div></div>
        <div class="row"><button class="btn pri" value="ok">Išsaugoti</button><button class="btn" value="no">Atšaukti</button></div>`, async (v, f) => {
        if (v !== 'ok') return;
        s.on = f.querySelector('#d-pon').checked;
        s.company = f.querySelector('#d-pco').value.trim();
        s.code = f.querySelector('#d-pcd').value.trim();
        s.contacts = f.querySelector('#d-pct').value.trim();
        s.markup = N.clamp(+f.querySelector('#d-pmk').value || 0, 0, 100);
        s.validity = N.clamp(+f.querySelector('#d-pva').value || 30, 1, 365);
        if (this._logo !== undefined) { s.logo = this._logo; this._logo = undefined; }
        await this.save();
        app.p._rev++;
        app.renderAll();
        app.toast(s.on ? 'Statybininko režimas įjungtas.' : 'Statybininko režimas išjungtas.');
      });
      const f = document.getElementById('dlgf');
      const up = f.querySelector('#d-plg');
      if (up) up.onclick = () => {
        const inp = document.createElement('input');
        inp.type = 'file'; inp.accept = 'image/png,image/jpeg,image/webp';
        inp.onchange = () => { const file = inp.files[0]; if (file) this.readLogo(file).then((url) => { this._logo = url; up.textContent = 'Įkelta ✓'; }); };
        inp.click();
      };
      const rm = f.querySelector('#d-plx');
      if (rm) rm.onclick = () => { this._logo = ''; rm.textContent = 'Bus pašalintas'; };
    },
    // Logotipas sumažinamas iki 360 px pločio, kad tilptų į nustatymus ir PDF.
    readLogo(file) {
      return new Promise((ok, no) => {
        const img = new Image();
        img.onload = () => {
          const k = Math.min(1, 360 / img.width, 160 / img.height);
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(img.src);
          ok(c.toDataURL('image/png'));
        };
        img.onerror = no;
        img.src = URL.createObjectURL(file);
      });
    },

    /* Savi įkainiai: lentelė su paieška; tuščias laukas – katalogo kaina */
    priceDialog(app) {
      const e = app.est();
      const used = new Set(e.lines.map((l) => l.id));
      const rows = (q) => Object.entries(N.PRICES)
        .filter(([id, p]) => (!q ? used.has(id) : (id + ' ' + p.name).toLowerCase().includes(q.toLowerCase())))
        .slice(0, 150)
        .map(([id, p]) => {
          const b = BASE[id] || p, o = (this._pending && this._pending[id]) || this.s.overrides[id] || {};
          return `<tr><td><b>${esc(id)}</b> ${esc(p.name)}<small>${esc(p.u)} · katalogas ${N.fmtN(b.m, 2)} + ${N.fmtN(b.d, 2)} €</small></td>
            <td><input type="number" step="0.01" min="0" data-ov="${esc(id)}" data-k="m" value="${o.m != null ? o.m : ''}" placeholder="${N.fmtN(b.m, 2)}"></td>
            <td><input type="number" step="0.01" min="0" data-ov="${esc(id)}" data-k="d" value="${o.d != null ? o.d : ''}" placeholder="${N.fmtN(b.d, 2)}"></td></tr>`;
        }).join('');
      app.dialog(`<h2>Mano įkainiai</h2>
        <p class="mu">Įrašykite savo medžiagų ir darbo kainas vienetui (€ su PVM). Tuščias laukas – katalogo kaina. Įkainiai galioja visiems jūsų projektams${this.on ? '' : ' (kai įjungtas statybininko režimas)'}.</p>
        <input id="d-pq" type="search" placeholder="Ieškoti visame kataloge, pvz., „stogas“ arba „STD-“" style="width:100%">
        <div class="ovw"><table class="ovt"><thead><tr><th>Pozicija (rodomos šio projekto)</th><th>Medžiagos €</th><th>Darbas €</th></tr></thead><tbody id="d-prows">${rows('')}</tbody></table></div>
        <div class="row"><button class="btn pri" value="ok">Išsaugoti</button><button class="btn" value="clear">Išvalyti visus</button><button class="btn" value="no">Atšaukti</button></div>`, async (v, f) => {
        if (v === 'clear') { this.s.overrides = {}; await this.save(); app.p._rev++; app.renderAll(); return app.toast('Savi įkainiai išvalyti.'); }
        if (v !== 'ok') return;
        const ov = Object.assign({}, this.s.overrides);
        Object.assign(ov, this._pending || {});
        this._pending = null;
        for (const id in ov) { const o = ov[id]; if ((o.m == null || o.m === '') && (o.d == null || o.d === '')) delete ov[id]; }
        this.s.overrides = ov;
        await this.save();
        app.p._rev++;
        app.renderAll();
        app.toast('Įkainiai išsaugoti: ' + Object.keys(ov).length + ' poz.' + (this.on ? '' : ' Įjunkite statybininko režimą, kad jie būtų taikomi.'));
      });
      this._pending = {};
      const f = document.getElementById('dlgf');
      const tb = f.querySelector('#d-prows');
      tb.addEventListener('input', (ev) => {
        const t = ev.target; if (!t.dataset.ov) return;
        const cur = this._pending[t.dataset.ov] || Object.assign({}, this.s.overrides[t.dataset.ov] || {});
        cur[t.dataset.k] = t.value === '' ? null : +t.value;
        this._pending[t.dataset.ov] = cur;
      });
      let tm;
      f.querySelector('#d-pq').addEventListener('input', (ev) => { clearTimeout(tm); tm = setTimeout(() => { tb.innerHTML = rows(ev.target.value.trim()); }, 150); });
    },
  });
})();
