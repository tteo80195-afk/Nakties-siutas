/* Namo konfigūratorius — statybininko režimas (V2).
   Įmonės duomenys ir logotipas, antkainis, savi įkainiai (perrašo kainų katalogą),
   užsakovo duomenys projekte, savikaina / kaina klientui sąmatoje.
   Nustatymai saugomi paskyroje (db dokumentas 'pro') arba naršyklėje ('nk-pro').
   API: N.Pro.s, N.Pro.on, N.Pro.load(), N.Pro.save(), N.Pro.client(total),
        N.Pro.costBlock(app, est), N.Pro.dialog(app), N.Pro.priceDialog(app),
        kainoraštis: N.Pro.readTable(file), guessMap, matchRows, importRows, importDialog(app);
        variantai: N.Pro.saveVariant/loadVariant/delVariant(app…), compare(p), variantPage(ctx) – PDF. */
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
      N.PRICES_REV = (N.PRICES_REV || 0) + 1; // T33: kainos pasikeitė vietoje – sąmatos ir kainos santraukos talpyklos nebegalioja (app.js est())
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
      // T33: tas pats kainos šaltinis (core/price-summary.js): savikaina ir kaina užsakovui = bazinė + priedai
      const PS = N.Price ? N.Price.summary(p, { est: e }) : null, PSc = PS ? N.Price.summary(p, { est: e, cp: (v) => this.client(v) }) : null;
      return `<div><h2>Statybininkui</h2>
        <div class="kpi"><div><b>${N.fmtMoney(PS ? PS.total : e.total)}</b><span>savikaina</span></div><div><b>${N.fmtMoney(PS ? PSc.total - PS.total : e.total * mk / 100)}</b><span>antkainis ${mk} %</span></div><div class="hi" style="grid-column:1/-1"><b>${N.fmtMoney(PSc ? PSc.total : this.client(e.total))}</b><span>statybos kaina užsakovui${this.s.company ? ' · ' + esc(this.s.company) : ''}</span></div></div>
        ${PSc ? `<p class="mu pro-eq">Užsakovui: ${esc(N.Price.eqText(PSc))}${PSc.p50 != null ? '; ' + esc(N.Price.rangeText(PSc)) : ''}. Savikaina: ${esc(N.Price.eqText(PS))}.</p>` : ''}
        <p class="mu">${own ? `Savi įkainiai: ${own} eil. sąmatoje.` : 'Naudojamos katalogo kainos.'} Darbo valandos: ${Math.round(e.lines.reduce((a, l) => a + (l.h || 0), 0))} val.</p>
        <div class="g2" style="margin-top:8px"><label class="f">Užsakovas<input id="f-pcn" type="text" value="${esc(c.name || '')}" placeholder="Vardas, pavardė"></label><label class="f">Telefonas, el. paštas<input id="f-pcc" type="text" value="${esc(c.contact || '')}"></label></div>
        <label class="f">Statybos vieta<input id="f-pca" type="text" value="${esc(c.address || '')}" placeholder="Adresas arba sklypo kadastro nr."></label>
        <div class="row"><button class="btn sm" data-act="pro-prices">Mano įkainiai</button><button class="btn sm" data-act="pro-import">Importuoti kainoraštį</button><button class="btn sm" data-act="pro-set">Įmonė ir antkainis</button></div>${this.s.priceList ? `<p class="mu">Kainoraštis: ${esc(this.s.priceList.file || '')} · ${this.s.priceList.n} poz. · ${esc(this.s.priceList.at)}</p>` : ''}</div>${this.variantBlock(app)}`;
    },
    input(app, el) {
      const map = { 'f-pcn': 'name', 'f-pcc': 'contact', 'f-pca': 'address' };
      if (el.id === 'f-pcvn') { this._vname = el.value; return true; }
      if (!map[el.id]) return false;
      app.p.client = Object.assign({}, app.p.client || {}, { [map[el.id]]: el.value });
      app.save();
      return true;
    },
    click(app, b) {
      const a = b.dataset.act;
      if (a === 'pro-prices') { this.priceDialog(app); return true; }
      if (a === 'pro-set') { this.dialog(app); return true; }
      if (a === 'pro-import') { this.importDialog(app); return true; }
      if (a === 'pro-vsave') { const inp = document.getElementById('f-pcvn'); this.saveVariant(app, inp ? inp.value : this._vname); this._vname = ''; return true; }
      if (a === 'pro-vload') { this.loadVariant(app, +b.dataset.i); return true; }
      if (a === 'pro-vdel') { this.delVariant(app, +b.dataset.i); return true; }
      return false;
    },

    /* Nustatymų langas */
    dialog(app) {
      const s = this.s;
      // Kritikas 2 (14): versija (Paprasta / Statybininkams) keičiama tik antraštės jungikliu – čia tik įmonės duomenys ir antkainis
      app.dialog(`<h2>Įmonės duomenys ir antkainis</h2>
        <p class="mu">Versijoje „Statybininkams“ sąmatoje matote savikainą, antkainį ir kainą užsakovui, galite naudoti savo įkainius, o PDF pasiūlyme bus jūsų įmonės duomenys. Versija keičiama viršuje: „Paprasta / Statybininkams“.</p>
        <div class="g2"><label class="f">Įmonė<input id="d-pco" type="text" value="${esc(s.company)}" placeholder="UAB „Statyba“"></label><label class="f">Įmonės kodas<input id="d-pcd" type="text" value="${esc(s.code)}"></label></div>
        <label class="f">Kontaktai (rodomi PDF)<input id="d-pct" type="text" value="${esc(s.contacts)}" placeholder="+370 600 00000 · info@imone.lt · imone.lt"></label>
        <div class="g2"><label class="f">Antkainis, %<input id="d-pmk" type="number" min="0" max="100" step="1" value="${s.markup}"></label><label class="f">Pasiūlymas galioja, d.<input id="d-pva" type="number" min="1" max="365" step="1" value="${s.validity}"></label></div>
        <div class="f"><span>Logotipas</span><div class="row" style="margin-top:4px;align-items:center">${s.logo ? `<img src="${s.logo}" alt="Logotipas" style="max-height:44px;max-width:160px;border-radius:6px">` : '<span class="mu">Neįkeltas</span>'}<button class="btn sm" type="button" id="d-plg">Įkelti (PNG, JPG)</button>${s.logo ? '<button class="btn sm" type="button" id="d-plx">Pašalinti</button>' : ''}</div></div>
        <div class="row"><button class="btn pri" value="ok">Išsaugoti</button><button class="btn" value="no">Atšaukti</button></div>`, async (v, f) => {
        if (v !== 'ok') return;
        const pon = f.querySelector('#d-pon'); if (pon) s.on = pon.checked; // jungiklio dialoge nebėra (kritikas 2 (14))
        s.company = f.querySelector('#d-pco').value.trim();
        s.code = f.querySelector('#d-pcd').value.trim();
        s.contacts = f.querySelector('#d-pct').value.trim();
        s.markup = N.clamp(+f.querySelector('#d-pmk').value || 0, 0, 100);
        s.validity = N.clamp(+f.querySelector('#d-pva').value || 30, 1, 365);
        if (this._logo !== undefined) { s.logo = this._logo; this._logo = undefined; }
        await this.save();
        app.p._rev++;
        app.renderAll();
        app.toast('Įmonės duomenys išsaugoti.');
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
        <div class="row"><button class="btn pri" value="ok">Išsaugoti</button><button class="btn" value="import">Importuoti kainoraštį…</button><button class="btn" value="clear">Išvalyti visus</button><button class="btn" value="no">Atšaukti</button></div>`, async (v, f) => {
        if (v === 'import') { this._pending = null; return this.importDialog(app); }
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

  /* ---------- Rangovo kainoraštis (CSV / XLSX) ---------- */
  const fold = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9²³]+/g, ' ').trim();
  const unitKey = (u) => {
    const s = fold(u).replace(/\s+/g, '').replace('²', '2').replace('³', '3');
    if (/^(m2|kvm|kv|sqm)$/.test(s)) return 'm2';
    if (/^(m3|kubm|cbm)$/.test(s)) return 'm3';
    if (/^(vnt|vn|pcs|pc|unit|ea|st)$/.test(s)) return 'vnt';
    if (/^(kompl|kmpl|kompl1|set|kpl)$/.test(s)) return 'kompl';
    if (/^(m|mtr|bm|tm|lm)$/.test(s)) return 'm';
    return s;
  };
  // „1 234,50 €“, „1234.5“, „1.234,50“ → skaičius; tuščia → null
  const num = (v) => {
    if (typeof v === 'number') return isFinite(v) ? v : null;
    let s = String(v == null ? '' : v).replace(/[\s €]|eur/gi, '');
    if (!s) return null;
    if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else s = s.replace(',', '.');
    const n = parseFloat(s);
    return isFinite(n) ? n : null;
  };
  function parseCSV(text) {
    text = String(text).replace(/^﻿/, '');
    const first = text.split(/\r?\n/).find((l) => l.trim()) || '';
    const dl = [';', '\t', ','].map((c) => [c, first.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; continue; }
      if (c === '"') q = true;
      else if (c === dl) { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += c;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some((x) => x !== ''));
  }
  // Minimalus ZIP skaitytuvas (STORE ir DEFLATE per DecompressionStream)
  async function unzip(u8) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    let eo = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eo = i; break; }
    if (eo < 0) throw new Error('Ne ZIP / XLSX failas');
    const n = dv.getUint16(eo + 10, true); let o = dv.getUint32(eo + 16, true);
    const out = {}, dec = new TextDecoder();
    for (let k = 0; k < n; k++) {
      if (dv.getUint32(o, true) !== 0x02014b50) break;
      const meth = dv.getUint16(o + 10, true), csz = dv.getUint32(o + 20, true), nl = dv.getUint16(o + 28, true), xl = dv.getUint16(o + 30, true), cl = dv.getUint16(o + 32, true), lo = dv.getUint32(o + 42, true);
      const name = dec.decode(u8.subarray(o + 46, o + 46 + nl));
      o += 46 + nl + xl + cl;
      if (!/\.xml$/.test(name)) continue;
      const ds = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
      const raw = u8.subarray(ds, ds + csz);
      let data;
      if (meth === 0) data = raw;
      else if (meth === 8) {
        if (typeof DecompressionStream === 'undefined') throw new Error('Naršyklė neišpakuoja XLSX – išsaugokite kaip CSV');
        data = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      } else continue;
      out[name] = dec.decode(data);
    }
    return out;
  }
  async function parseXLSX(buf) {
    const z = await unzip(new Uint8Array(buf));
    const P = (x) => new DOMParser().parseFromString(x, 'application/xml');
    const ss = z['xl/sharedStrings.xml'] ? [...P(z['xl/sharedStrings.xml']).getElementsByTagName('si')].map((si) => [...si.getElementsByTagName('t')].map((t) => t.textContent).join('')) : [];
    // pirmas lapas pagal workbook.xml tvarką
    let sheet = null;
    try {
      const wb = P(z['xl/workbook.xml']), rels = P(z['xl/_rels/workbook.xml.rels']);
      const s0 = wb.getElementsByTagName('sheet')[0];
      const rid = s0.getAttribute('r:id') || s0.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      const rel = [...rels.getElementsByTagName('Relationship')].find((r) => r.getAttribute('Id') === rid);
      const t = rel.getAttribute('Target').replace(/^\/?(xl\/)?/, '');
      sheet = z['xl/' + t];
    } catch (e) { /* atsarginis variantas žemiau */ }
    if (!sheet) { const k = Object.keys(z).filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/)))[0]; sheet = k && z[k]; }
    if (!sheet) throw new Error('XLSX faile nerastas lapas');
    const col = (r) => { let n = 0; for (const ch of r.replace(/\d+/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
    const rows = [];
    for (const r of P(sheet).getElementsByTagName('row')) {
      const row = [];
      for (const c of r.getElementsByTagName('c')) {
        const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0];
        let val = '';
        if (t === 's') val = v ? ss[+v.textContent] || '' : '';
        else if (t === 'inlineStr') val = [...c.getElementsByTagName('t')].map((x) => x.textContent).join('');
        else if (v) val = t === 'n' || !t ? (isFinite(+v.textContent) ? +v.textContent : v.textContent) : v.textContent;
        row[c.getAttribute('r') ? col(c.getAttribute('r')) : row.length] = val;
      }
      for (let i = 0; i < row.length; i++) if (row[i] == null) row[i] = '';
      if (row.some((x) => x !== '')) rows.push(row.map((x) => (typeof x === 'string' ? x.trim() : x)));
    }
    return rows;
  }
  const FIELDS = [['id', 'Kodas (ID)'], ['name', 'Pavadinimas'], ['u', 'Mato vnt.'], ['m', 'Medžiagos €'], ['d', 'Darbas €']];
  const HDR = { id: /^(id|kodas|kod|code|poz|pozicija|art|artikulas|eil kodas)$/, name: /pavadin|name|aprasym|descr|darbo pavad/, u: /^(mato )?(vnt|vienetas|mat vnt|mv|unit|mato vienetas)$|^mato/, m: /medziag|material|medz/, d: /darb|labou?r|montav|work/ };
  // Stulpelių atpažinimas: antraštė (jei yra) arba turinys
  function guessMap(rows) {
    let hi = -1, map = {};
    for (let i = 0; i < Math.min(rows.length, 10) && hi < 0; i++) {
      const m = {};
      rows[i].forEach((c, j) => { const f = fold(c); if (!f || typeof c === 'number') return; for (const [k] of FIELDS) if (m[k] == null && HDR[k].test(f) && !Object.values(m).includes(j)) { m[k] = j; break; } });
      if (Object.keys(m).length >= 2 && (m.m != null || m.d != null)) { hi = i; map = m; }
    }
    const body = rows.slice(hi + 1, hi + 40);
    const w = Math.max(0, ...rows.map((r) => r.length));
    const free = (j) => !Object.values(map).includes(j);
    if (map.id == null) for (let j = 0; j < w; j++) if (free(j) && body.filter((r) => /^[A-ZĄČĘĖĮŠŲŪŽ]{2,5}-\d{1,3}[A-Z]?$/i.test(String(r[j] || '').trim())).length >= body.length * 0.5 && body.length) { map.id = j; break; }
    if (map.u == null) for (let j = 0; j < w; j++) if (free(j) && body.filter((r) => ['m2', 'm3', 'vnt', 'kompl', 'm'].includes(unitKey(r[j]))).length >= body.length * 0.5 && body.length) { map.u = j; break; }
    if (map.name == null) for (let j = 0; j < w; j++) if (free(j) && body.filter((r) => typeof r[j] === 'string' && r[j].length > 6 && num(r[j]) == null).length >= body.length * 0.5 && body.length) { map.name = j; break; }
    const nums = []; for (let j = 0; j < w; j++) if (free(j) && body.length && body.filter((r) => num(r[j]) != null).length >= body.length * 0.6) nums.push(j);
    if (map.m == null && nums.length) map.m = nums.shift();
    if (map.d == null && nums.length) map.d = nums.shift();
    return { header: hi, map };
  }
  let NAMEIDX = null;
  const nameIndex = () => {
    if (NAMEIDX && NAMEIDX.n === Object.keys(N.PRICES).length) return NAMEIDX;
    const ex = new Map();
    for (const [id, p] of Object.entries(N.PRICES)) { const k = fold(p.name); if (!ex.has(k)) ex.set(k, id); else ex.set(k, null); }
    return (NAMEIDX = { n: Object.keys(N.PRICES).length, ex });
  };
  // Eilutės → katalogo pozicijos. status: ok | unit (kitas mato vnt.) | none (nerasta) | empty (nėra kainų)
  function matchRows(rows, map, header) {
    const idx = nameIndex(), out = [];
    rows.slice(header + 1).forEach((r, i) => {
      const g = (k) => (map[k] == null ? '' : r[map[k]]);
      const rawId = String(g('id') || '').trim().toUpperCase(), name = String(g('name') || '').trim(), u = String(g('u') || '').trim();
      const m = num(g('m')), d = num(g('d'));
      let id = null, how = '';
      if (rawId && N.PRICES[rawId]) { id = rawId; how = 'id'; }
      if (!id && name) {
        const f = fold(name), ex = idx.ex.get(f);
        if (ex) { id = ex; how = 'name'; }
        else if (f.length >= 6) {
          const hits = [...idx.ex.entries()].filter(([k, v]) => v && k.length >= 6 && (k.includes(f) || f.includes(k)));
          if (hits.length === 1) { id = hits[0][1]; how = 'name~'; }
        }
      }
      const cat = id ? N.PRICES[id] : null;
      let status = !id ? 'none' : m == null && d == null ? 'empty' : u && cat && unitKey(u) !== unitKey(cat.u) ? 'unit' : 'ok';
      if (!rawId && !name && m == null && d == null) return;
      out.push({ row: header + 2 + i, rawId, name, u, m, d, id, how, status });
    });
    return out;
  }

  /* ---------- Projekto variantai ---------- */
  const VC = new WeakMap();
  const SKIP = new Set(['variants', 'sim', '_rev', 'updated', 'id', 'client']);
  const snapshot = (p) => { const o = {}; for (const k in p) if (!SKIP.has(k) && k[0] !== '_') o[k] = p[k]; return JSON.parse(JSON.stringify(o)); };
  const domFrame = (p) => { const c = {}; p.openings.filter((o) => o.kind === 'window').forEach((o) => { const f = o.frame || 'pvc'; c[f] = (c[f] || 0) + o.w * o.h; }); const k = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; return k ? (N.WIN_FRAMES[k] || {}).name || k : '—'; };
  function pkg(p) {
    const U = Object.assign({ heat: 'INZ-02', recup: true, solar: 0 }, p.utilities || {});
    const rt = (N.ROOF_TYPES[p.roof.type] || {}).name || p.roof.type, rc = (N.MAT[p.roof.cover] || {}).name;
    const h = N.HEATING[U.heat] || {};
    return {
      wall: N.STRUCTURES[(p.exterior || {}).structure || 'SIE-01'] || '—',
      roof: rt + (rc && !(N.ROOF_TYPES[p.roof.type] || {}).flat ? ', ' + rc.toLowerCase() : ''),
      heat: (h.short || U.heat) + (U.recup === false ? ', be rekuperacijos' : ', rekuperacija') + (+U.solar ? ', saulės el. ' + U.solar + ' kW' : ''),
      win: domFrame(p),
    };
  }
  // live = true: skaičiuojama tiesiai iš dabartinio projekto (naudojami normų podėliai), kitaip – iš kopijos
  function summary(src, live) {
    const p = live ? src : N.normalize(JSON.parse(JSON.stringify(src)));
    const e = N.estimate(p), NC = N.Norms && (N.Norms.cached || N.Norms);
    let en = null, A = null;
    try { en = NC.energy(p); } catch (x) { en = null; }
    try { A = NC.areas(p); } catch (x) { A = null; }
    return { total: e.total, cls: en ? en.cls : '—', qh: en ? en.qh : null, naud: A ? A.naud : e.net, days: e.days || null, pkg: pkg(p) };
  }

  Object.assign(Pro, {
    parseCSV, parseXLSX, guessMap, matchRows, unitKey, num, FIELDS,
    async readTable(file) {
      const n = (file.name || '').toLowerCase();
      if (/\.xlsx$/.test(n)) return parseXLSX(await file.arrayBuffer());
      if (/\.xls$/.test(n)) throw new Error('Senas .xls formatas nepalaikomas – išsaugokite kaip .xlsx arba .csv');
      const buf = await file.arrayBuffer();
      let t = new TextDecoder('utf-8').decode(buf);
      if (t.includes('�')) t = new TextDecoder('windows-1257').decode(buf); // Baltijos koduotė iš senų Excel CSV
      return parseCSV(t);
    },
    // Importuoja suderintas eilutes į savus įkainius (sujungiama su esamais)
    importRows(list, info) {
      const ov = Object.assign({}, this.s.overrides);
      let n = 0;
      list.forEach((r) => {
        if (!r.id || r.status === 'none' || r.status === 'empty') return;
        const o = Object.assign({}, ov[r.id] || {});
        if (r.m != null) o.m = Math.round(r.m * 100) / 100;
        if (r.d != null) o.d = Math.round(r.d * 100) / 100;
        ov[r.id] = o; n++;
      });
      this.s.overrides = ov;
      this.s.priceList = Object.assign({ at: new Date().toISOString().slice(0, 10) }, info || {}, { n });
      return n;
    },
    templateCSV(app) {
      const e = app.est();
      const seen = new Set();
      const rows = [['ID', 'Pavadinimas', 'Mato vnt.', 'Medžiagos €', 'Darbas €']];
      e.lines.forEach((l) => { if (seen.has(l.id) || !N.PRICES[l.id]) return; seen.add(l.id); const p = N.PRICES[l.id]; rows.push([l.id, p.name, p.u, String(p.m).replace('.', ','), String(p.d).replace('.', ',')]); });
      return '﻿' + rows.map((r) => r.map((c) => (/[;"\n]/.test(c) ? '"' + String(c).replace(/"/g, '""') + '"' : c)).join(';')).join('\r\n');
    },
    importDialog(app) {
      const ST = { ok: ['Tinka', '#0a7a3d'], unit: ['Kitas mato vnt.', '#b26a00'], none: ['Nerasta kataloge', '#b3261e'], empty: ['Nėra kainų', '#5d6573'] };
      app.dialog(`<h2>Importuoti kainoraštį</h2>
        <p class="mu">Įkelkite savo kainoraštį (CSV arba XLSX): stulpeliai – kodas (ID) arba pavadinimas, mato vienetas, medžiagos € ir darbas € vienetui. Eilutės suderinamos su katalogu; prieš importuojant galite pakeisti stulpelius ir pažymėti eilutes.</p>
        <div class="row" style="align-items:center"><button class="btn sm" type="button" id="d-pif">Pasirinkti failą…</button><button class="btn sm" type="button" id="d-pit">Atsisiųsti šabloną (CSV)</button><span class="mu" id="d-pin"></span></div>
        <div id="d-pimap"></div>
        <div class="ovw pimp" style="max-height:46vh"><table class="ovt" id="d-pitab"></table></div>
        <div class="row"><button class="btn pri" value="ok" id="d-piok" disabled>Importuoti</button><button class="btn" value="no">Atšaukti</button></div>`, async (v) => {
        const st = this._imp; this._imp = null;
        if (v !== 'ok' || !st) return;
        const sel = st.list.filter((r, i) => st.on[i]);
        const n = this.importRows(sel, { file: st.file });
        await this.save();
        app.p._rev++;
        app.renderAll();
        app.toast('Importuota įkainių: ' + n + '.' + (this.on ? '' : ' Įjunkite statybininko režimą, kad jie būtų taikomi sąmatoje.'));
      });
      const f = document.getElementById('dlgf');
      const draw = () => {
        const st = this._imp; if (!st) return;
        st.list = matchRows(st.rows, st.map, st.header);
        if (!st.on || st.on.length !== st.list.length || st.remap) { st.on = st.list.map((r) => r.status === 'ok'); st.remap = false; }
        const w = Math.max(0, ...st.rows.map((r) => r.length));
        const opt = (k) => `<option value="-1">—</option>` + Array.from({ length: w }, (_, j) => `<option value="${j}"${st.map[k] === j ? ' selected' : ''}>${esc(st.header >= 0 ? String(st.rows[st.header][j] || '') || String.fromCharCode(65 + j) : String.fromCharCode(65 + (j % 26)))}</option>`).join('');
        const cnt = (s) => st.list.filter((r) => r.status === s).length;
        f.querySelector('#d-pimap').innerHTML = `<div class="g2" style="grid-template-columns:repeat(5,1fr);gap:6px;margin:8px 0">${FIELDS.map(([k, t]) => `<label class="f" style="margin:0">${t}<select data-map="${k}">${opt(k)}</select></label>`).join('')}</div>
          <label class="f" style="margin:0"><span><input type="checkbox" id="d-pihd" ${st.header >= 0 ? 'checked' : ''}> Pirma eilutė – antraštė</span></label>
          <p class="mu" id="d-pisum">Eilučių: ${st.list.length} · tinka ${cnt('ok')} · kitas mato vnt. ${cnt('unit')} · nerasta ${cnt('none')}${cnt('empty') ? ' · be kainų ' + cnt('empty') : ''} · bus importuota <b>${st.on.filter(Boolean).length}</b></p>`;
        f.querySelector('#d-pitab').innerHTML = `<thead><tr><th></th><th>Eil.</th><th>Failo eilutė</th><th>Katalogo pozicija</th><th>Medžiagos + darbas, € / vnt.</th><th>Būsena</th></tr></thead><tbody>${st.list.slice(0, 300).map((r, i) => {
          const c = r.id ? (BASE[r.id] || N.PRICES[r.id]) : null;
          return `<tr><td><input type="checkbox" data-pi="${i}" ${st.on[i] ? 'checked' : ''} ${r.id && r.status !== 'empty' ? '' : 'disabled'}></td><td>${r.row}</td>
            <td>${esc(r.rawId)} ${esc(r.name)}<small>${esc(r.u)}</small></td>
            <td>${r.id ? `<b>${esc(r.id)}</b> ${esc(N.PRICES[r.id].name)}<small>${esc(N.PRICES[r.id].u)}${r.how === 'name~' ? ' · panašus pavadinimas' : r.how === 'name' ? ' · pagal pavadinimą' : ''}</small>` : '—'}</td>
            <td class="nw">${c ? `<small>buvo ${N.fmtN(c.m, 2)} + ${N.fmtN(c.d, 2)}</small>` : ''}<b>${r.m != null ? N.fmtN(r.m, 2) : '–'} + ${r.d != null ? N.fmtN(r.d, 2) : '–'}</b></td>
            <td style="color:${ST[r.status][1]}">${ST[r.status][0]}</td></tr>`;
        }).join('')}</tbody>`;
        f.querySelector('#d-piok').disabled = !st.on.some(Boolean);
      };
      f.querySelector('#d-pif').onclick = () => {
        const inp = document.createElement('input');
        inp.type = 'file'; inp.accept = '.csv,.txt,.xlsx,text/csv';
        inp.onchange = async () => {
          const file = inp.files[0]; if (!file) return;
          try { this.loadImport(await this.readTable(file), file.name); f.querySelector('#d-pin').textContent = file.name; draw(); }
          catch (e) { f.querySelector('#d-pin').textContent = e.message || String(e); }
        };
        inp.click();
      };
      f.querySelector('#d-pit').onclick = () => app.saveBlob(new Blob([this.templateCSV(app)], { type: 'text/csv;charset=utf-8' }), 'kainorastis-sablonas.csv');
      f.addEventListener('change', (ev) => {
        const t = ev.target, st = this._imp; if (!st) return;
        if (t.dataset.map) { const j = +t.value; for (const k in st.map) if (st.map[k] === j) delete st.map[k]; if (j >= 0) st.map[t.dataset.map] = j; else delete st.map[t.dataset.map]; st.remap = true; draw(); }
        else if (t.id === 'd-pihd') { st.header = t.checked ? 0 : -1; st.remap = true; draw(); }
        else if (t.dataset.pi != null) { st.on[+t.dataset.pi] = t.checked; const s = f.querySelector('#d-pisum b'); if (s) s.textContent = st.on.filter(Boolean).length; f.querySelector('#d-piok').disabled = !st.on.some(Boolean); }
      });
      this._drawImport = draw;
    },
    loadImport(rows, file) {
      const g = guessMap(rows);
      this._imp = { rows, file, header: g.header, map: g.map, remap: true };
      return this._imp;
    },

    /* Variantai: iki 3 išsaugotų to paties projekto versijų (sienos, stogas, šildymas…) */
    MAXV: 3,
    pkg, summary, snapshot,
    variants(p) { return Array.isArray(p.variants) ? p.variants : []; },
    saveVariant(app, name) {
      const p = app.p, v = this.variants(p).slice();
      if (v.length >= this.MAXV) return app.toast('Galima išsaugoti iki ' + this.MAXV + ' variantų – pašalinkite vieną.');
      const s = snapshot(p);
      v.push({ name: (name || '').trim() || String.fromCharCode(65 + v.length) + ' variantas', at: new Date().toISOString().slice(0, 10), p: s, sum: summary(s) });
      p.variants = v;
      app.commit();
      app.toast('Variantas išsaugotas. Pakeiskite sienas, stogą ar šildymą ir išsaugokite kitą variantą palyginimui.');
    },
    loadVariant(app, i) {
      const p = app.p, v = this.variants(p)[i];
      if (!v) return;
      const keep = { id: p.id, variants: p.variants, client: p.client, name: p.name, sim: p.sim };
      const np = N.normalize(Object.assign(JSON.parse(JSON.stringify(v.p)), keep));
      np._rev = (p._rev || 0) + 1;
      app.p = np; app.sel = null;
      app.commit();
      app.renderAll();
      app.toast('Atkurtas „' + v.name + '“. Ankstesnę būseną grąžinsite mygtuku „Atšaukti“.');
    },
    delVariant(app, i) {
      const v = this.variants(app.p).slice(); v.splice(i, 1);
      app.p.variants = v; app.commit();
    },
    // Palyginimo eilutės: dabartinis projektas + išsaugoti variantai (kainos perskaičiuojamos dabartiniais įkainiais)
    compare(p) {
      const rows = [Object.assign({ name: 'Dabartinis projektas', cur: true }, summary(p, true))];
      // variantų suvestinės kešuojamos, kol nepasikeičia įkainiai (skydelis perpiešiamas dažnai)
      const key = (this.on ? JSON.stringify(this.s.overrides) : '') + '|' + Object.keys(N.PRICES).length;
      this.variants(p).forEach((v) => {
        let c = VC.get(v);
        if (!c || c.key !== key) { let s; try { s = summary(v.p); } catch (e) { s = v.sum; } c = { key, s }; VC.set(v, c); }
        rows.push(Object.assign({ name: v.name }, c.s));
      });
      return rows;
    },
    variantBlock(app) {
      const rows = this.compare(app.p), cur = rows[0], v = this.variants(app.p);
      const d = (r) => (r.cur ? '' : ` <small style="color:${r.total > cur.total ? '#b3261e' : '#0a7a3d'}">${r.total >= cur.total ? '+' : '−'}${N.fmtT(Math.abs(r.total - cur.total))}</small>`);
      return `<div><h2>Variantai</h2>
        <p class="mu">Išsaugokite iki ${this.MAXV} to paties namo variantų (pvz., kitos sienos, stogas ar šildymas). Palyginimas su kaina, energine klase ir plotu įtraukiamas į komercinį PDF pasiūlymą.</p>
        <div class="ovw"><table class="ovt pvar"><thead><tr><th>Variantas</th><th>Bazinė kaina užsakovui</th><th>Klasė</th><th>Plotas</th><th></th></tr></thead><tbody>${rows.map((r, i) => `<tr><td><b>${esc(r.name)}</b><small>${esc(r.pkg.wall)} · ${esc(r.pkg.roof)} · ${esc(r.pkg.heat)}</small></td><td>${N.fmtT(this.client(r.total))}${d(r)}</td><td>${esc(r.cls)}</td><td>${N.fmtN(r.naud, 1)} m²</td><td>${r.cur ? '' : `<button class="btn sm" data-act="pro-vload" data-i="${i - 1}">Atkurti</button><button class="btn sm" data-act="pro-vdel" data-i="${i - 1}" title="Šalinti">✕</button>`}</td></tr>`).join('')}</tbody></table></div>
        ${v.length < this.MAXV ? `<div class="row" style="align-items:end"><label class="f" style="flex:1;margin:0">Varianto pavadinimas<input id="f-pcvn" type="text" placeholder="${String.fromCharCode(65 + v.length)} variantas, pvz., „Karkasinis + granulės“"></label><button class="btn sm" data-act="pro-vsave">Išsaugoti dabartinį kaip variantą</button></div>` : ''}</div>`;
    },
    // PDF puslapis „Variantų palyginimas“ (kviečiamas iš export.js po komercinio pasiūlymo)
    variantPage(c) {
      const { doc, p, page, T, setF, lt, W, M, K, FK, INK, MUT, BLUE, offer } = c;
      if (!this.variants(p).length) return null;
      const rows = this.compare(p), cur = rows[0];
      const isC = offer !== 'cost', price = (v) => (isC ? this.client(v) : v);
      page('Variantų palyginimas', isC ? 'Tas pats namas su skirtingais konstrukcijų ir inžinerijos sprendimais. Kainos užsakovui su PVM.' : 'Variantų savikaina (be antkainio).', 'Variantų palyginimas');
      const cols = [['Variantas', 0, 'l'], ['Sienos', 0.17, 'l'], ['Stogas', 0.31, 'l'], ['Šildymas, vėdinimas', 0.49, 'l'], ['Langai', 0.67, 'l'], ['Plotas', 0.865, 'r'], ['Klasė', 0.915, 'r'], [isC ? 'Bazinė kaina' : 'Bazinė savikaina', 1, 'r']];
      const x0 = M, w = W - 2 * M;
      let y = 36 * K;
      setF(8.5, true, MUT); cols.forEach(([t, fx, al]) => T(t, x0 + w * fx, y, al === 'r' ? { align: 'right' } : undefined));
      doc.setDrawColor(...INK); doc.setLineWidth(0.3); doc.line(x0, y + 2, x0 + w, y + 2); y += 8 * FK;
      const cut = (s, mm) => { const a = doc.splitTextToSize(lt(s), mm); return a.slice(0, 2); };
      rows.forEach((r, i) => {
        const hgt = 11 * FK;
        if (i % 2 === 0) { doc.setFillColor(246, 247, 249); doc.rect(x0, y - 4.6 * FK, w, hgt, 'F'); }
        if (r.cur) { doc.setFillColor(...BLUE); doc.rect(x0, y - 4.6 * FK, 1.2 * K, hgt, 'F'); }
        setF(9, true, INK); cut(r.name, w * 0.16 - 3 * K).forEach((l, k) => doc.text(l, x0 + 3 * K, y + k * 4 * FK));
        setF(8.5, false, INK);
        [[r.pkg.wall, 0.17, 0.13], [r.pkg.roof, 0.31, 0.17], [r.pkg.heat, 0.49, 0.17], [r.pkg.win, 0.67, 0.13]].forEach(([s, fx, fw]) => cut(s, w * fw).forEach((l, k) => doc.text(l, x0 + w * fx, y + k * 4 * FK)));
        T(N.fmtN(r.naud, 1) + ' m²', x0 + w * 0.865, y, { align: 'right' });
        setF(9, true, INK); T(r.cls, x0 + w * 0.915, y, { align: 'right' });
        T(N.fmtT(price(r.total)), x0 + w, y, { align: 'right' });
        if (!r.cur) { const dd = Math.round(price(r.total) - price(cur.total)); setF(7.5, false, dd > 0 ? [179, 38, 30] : dd < 0 ? [10, 122, 61] : MUT); T(dd ? (dd > 0 ? '+' : '−') + N.fmtT(Math.abs(dd)) : 'kaip dabartinis', x0 + w, y + 4 * FK, { align: 'right' }); }
        y += hgt + 1.5 * FK;
      });
      y += 4 * K;
      setF(8, false, MUT);
      ['Kainos bazinės (sąmatos suma, be priedų pagal statybų grafiką), perskaičiuotos pagal tuos pačius įkainius; skirtumas nurodytas lyginant su dabartiniu (pasiūlyme aprašytu) projektu.', 'Energinė klasė – projektinis įvertinimas pagal STR 2.01.02 supaprastintą metodiką; galutinę klasę nustato energinio naudingumo sertifikatas.', 'Plotas – naudingasis (šildomų patalpų grynasis) plotas.'].forEach((t) => { doc.splitTextToSize(lt(t), w).forEach((l) => { doc.text(l, x0, y); y += 4 * FK; }); });
      return rows;
    },
  });

})();
