/* Namo konfigūratorius — „Brėžiniai“: fasadai, pjūviai, planai su matmenimis, eksportas. */
(function () {
  const N = window.N;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const uri = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const safeName = (s) => String(s || 'namas').replace(/[^\w\-–ąčęėįšųūžĄČĘĖĮŠŲŪŽ ]+/g, '').replace(/\s+/g, ' ').trim() || 'namas';

  async function saveFile(app, filename, data, mime) {
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
    const dl = window.claude && window.claude.use ? await window.claude.use('downloads').catch(() => null) : null;
    if (dl) { await dl.save({ filename, data: bytes }); return true; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bytes], { type: mime }));
    a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    if (app) app.toast('Jei atsisiuntimas neprasidėjo, ši naršyklės vieta jo neleidžia.');
    return false;
  }

  let UI_DPI = null;
  function svgToPngBytes(svg, W, H, type) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = W; c.height = H;
          const x = c.getContext('2d');
          x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
          x.drawImage(img, 0, 0, W, H);
          c.toBlob(async (b) => { if (!b) return rej(new Error('PNG')); res(new Uint8Array(await b.arrayBuffer())); }, type || 'image/png', 0.92);
        } catch (e) { rej(e); }
      };
      img.onerror = () => rej(new Error('SVG'));
      img.src = uri(svg);
    });
  }

  /* 300 dpi žymė faile: JPEG – JFIF APP0 (vienetai – coliai, tankis 300×300), PNG – pHYs dalis. */
  function jfif300(u8) {
    if (u8[0] !== 0xff || u8[1] !== 0xd8) return u8;
    const app0 = u8[2] === 0xff && u8[3] === 0xe0 && String.fromCharCode(u8[6], u8[7], u8[8], u8[9]) === 'JFIF' && u8[10] === 0;
    if (app0) { const o = u8.slice(); o[13] = 1; o[14] = 0x01; o[15] = 0x2c; o[16] = 0x01; o[17] = 0x2c; return o; }
    const seg = new Uint8Array([0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, 0x01, 0x2c, 0x01, 0x2c, 0x00, 0x00]);
    const o = new Uint8Array(u8.length + seg.length);
    o.set(u8.subarray(0, 2)); o.set(seg, 2); o.set(u8.subarray(2), 2 + seg.length);
    return o;
  }
  let CRC = null;
  const crc32 = (b) => {
    if (!CRC) { CRC = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } }
    let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0;
  };
  function png300(u8) {
    // pHYs: 11811 taškų metre (= 300 dpi), įterpiama po IHDR
    if (u8[1] !== 0x50 || u8[2] !== 0x4e) return u8;
    const ppm = 11811;
    const body = new Uint8Array(13);
    body.set([0x70, 0x48, 0x59, 0x73]);
    const dv = new DataView(body.buffer); dv.setUint32(4, ppm); dv.setUint32(8, ppm); body[12] = 1;
    const chunk = new Uint8Array(21);
    const cv = new DataView(chunk.buffer); cv.setUint32(0, 9); chunk.set(body, 4); cv.setUint32(17, crc32(body));
    const at = 8 + 25; // parašas + IHDR
    const o = new Uint8Array(u8.length + 21);
    o.set(u8.subarray(0, at)); o.set(chunk, at); o.set(u8.subarray(at), at + 21);
    return o;
  }
  UI_DPI = { jfif300, png300 };

  const UI = (N.DrawingsUI = {
    app: null, tab: 'elev', side: 'S', sec: 'A', lvl: 0, zoom: 1, cur: null, room: null, det: 'found',
    color: (() => { try { return localStorage.getItem('drwColor') === '1'; } catch (e) { return false; } })(),

    state(p) {
      const D = N.Drawings;
      if (!D.state || D.state.pid !== p.id) D.state = { pid: p.id, A: D.defaultSection(p, 'x'), B: D.defaultSection(p, 'y') };
      return D.state;
    },

    open(app, tab) {
      this.app = app;
      const p = app.p;
      const lv = p.levels.map((l) => l.idx).filter((i) => N.levelPolys(p, i).length).sort((a, b) => a - b);
      if (!lv.length) { app.toast('Pirmiausia nubraižykite bent vieną patalpą.'); return; }
      if (!lv.includes(this.lvl) && this.lvl !== 'roof' && this.lvl !== 'found' && this.lvl !== 'wsched') this.lvl = lv.includes(0) ? 0 : lv[0];
      if (tab) this.tab = tab;
      this.state(p);
      let el = document.getElementById('drw');
      if (!el) {
        el = document.createElement('div');
        el.id = 'drw';
        el.className = 'drw';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-label', 'Brėžiniai');
        document.body.appendChild(el);
        el.addEventListener('click', (e) => this.onClick(e));
        el.addEventListener('input', (e) => this.onInput(e));
        this._key = (e) => { if (e.key === 'Escape' && document.getElementById('drw') && !document.getElementById('drw').hidden) { e.stopPropagation(); this.close(); } };
        document.addEventListener('keydown', this._key, true);
      }
      el.hidden = false;
      el.innerHTML = `<header class="drw-hd">
          <h2>Brėžiniai</h2>
          <div class="seg drw-tabs" role="tablist">
            <button role="tab" data-tab="elev">Fasadai</button><button role="tab" data-tab="sect">Pjūviai</button><button role="tab" data-tab="plan">Planai su matmenimis</button><button role="tab" data-tab="int">Išklotinės</button><button role="tab" data-tab="det">Mazgai</button>
          </div>
          <div class="drw-act">
            <button class="btn sm" data-dl="svg" title="Šis lapas vektoriniu formatu">Atsisiųsti SVG</button>
            <button class="btn sm" data-dl="png" title="Šis lapas A3, 300 dpi">PNG 300 dpi</button>
            <button class="btn sm" data-dl="jpg" title="Šis lapas A3, 300 dpi, JPEG (mažesnis failas)">JPG 300 dpi</button>
            <button class="btn sm pri" data-dl="dxf" title="Visi planai, fasadai ir pjūviai AutoCAD formatu">Atsisiųsti DXF</button>
            <button class="drw-x" data-close aria-label="Uždaryti" title="Uždaryti (Esc)"><svg class="ic" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
          </div>
        </header>
        <div class="drw-bd"><aside class="drw-side" id="drw-side"></aside>
          <section class="drw-main"><div class="drw-view" id="drw-view"><div class="drw-sheet" id="drw-sheet"></div></div>
            <div class="drw-zoom"><button data-z="in" aria-label="Priartinti" title="Priartinti">+</button><button data-z="out" aria-label="Nutolinti" title="Nutolinti">−</button><button data-z="fit" title="Rodyti visą lapą">Visas lapas</button></div>
          </section></div>`;
      this.bindPan();
      this.render();
    },

    close() {
      const el = document.getElementById('drw');
      if (el) { el.hidden = true; el.innerHTML = ''; }
    },

    render() {
      const el = document.getElementById('drw');
      if (!el || el.hidden) return;
      el.querySelectorAll('[data-tab]').forEach((b) => { b.classList.toggle('on', b.dataset.tab === this.tab); b.setAttribute('aria-selected', String(b.dataset.tab === this.tab)); });
      const side = document.getElementById('drw-side');
      const p = this.app.p;
      const D = N.Drawings;
      let h = '';
      if (this.tab === 'elev') {
        h += '<h3>Fasadai</h3><p class="mu">Automatiškai iš plano ir stogo. Matmenys milimetrais, aukščiai nuo ±0,000.</p><div class="drw-list">';
        D.SIDES.forEach((s) => {
          const c = D.contentSVG(p, 'elev', s, { S: 200, pxPerCm: 0.12 });
          h += `<button class="drw-card${this.side === s ? ' on' : ''}" data-side="${s}"><img alt="" src="${uri(c.svg)}"><span>${esc(D.sideName(s))}</span></button>`;
        });
        h += '</div>';
        h += `<label class="f" style="margin-top:10px"><span><input type="checkbox" id="drw-color" ${this.color ? 'checked' : ''}> Spalvoti fasadai: medžiagų spalvos ir šešėliai 45°</span></label>`;
      } else if (this.tab === 'int') {
        const rooms = D.intRooms(p);
        h += '<h3>Sienų išklotinės</h3><p class="mu">Kiekvienos sienos vaizdas iš patalpos vidaus: baldai ir įranga, plytelių aukštis, langai, durys ir matmenys. Plytelių klojėjams ir baldų gamintojams.</p>';
        if (!rooms.length) h += '<div class="note">Plane nėra virtuvės, vonios ar WC. Pažymėkite patalpos tipą arba įdėkite virtuvės ar vonios įrangą.</div>';
        else {
          if (!rooms.some((r) => r.id === this.room)) this.room = rooms[0].id;
          h += '<div class="drw-list">' + rooms.map((r) => `<button class="drw-card drw-lv${r.id === this.room ? ' on' : ''}" data-room="${esc(r.id)}"><span>${esc(r.name || 'Patalpa')}</span><small>${esc(N.levelName(r.level))} · ${N.Core.areas.roomArea(p, r).toFixed(1).replace('.', ',')} m²</small></button>`).join('') + '</div>';
        }
      } else if (this.tab === 'det' && N.Details) {
        const ks = N.Details.list(p);
        if (!ks.includes(this.det)) this.det = ks[0];
        h += '<h3>Statybiniai mazgai</h3><p class="mu">Tipiniai mazgai 1:10 iš jūsų konstrukcijų: sluoksniai su storiais, matmenys, U vertės ir šilumos tilteliai. Keičiasi pakeitus sienas, šiltinimą, pamatus ar stogą.</p>';
        h += '<div class="drw-list">' + ks.map((k) => { const t = N.Details.title(p, k).split(': '); return `<button class="drw-card drw-lv${this.det === k ? ' on' : ''}" data-det="${k}"><span>${esc(t[1] || t[0])}</span><small>${esc(t[0])}</small></button>`; }).join('') + '</div>';
        const W = N.Layers.wall(p, 0), e = N.Norms && N.Norms.energy ? N.Norms.energy(p) : null;
        h += `<p class="mu" style="font-size:12px">Siena: ${W.filter((l) => l.t > 0).map((l) => esc(l.n.toLowerCase()) + ' ' + Math.round(l.t * 10)).join(' + ')} mm${e ? ` · U = ${e.uWall.toFixed(3).replace('.', ',')} W/(m²·K)` : ''}.</p>`;
      } else if (this.tab === 'sect' && D.userSections(p).length) {
        const us = D.userSections(p);
        if (!us.some((s) => s.name === this.sec)) this.sec = us[0].name;
        h += `<h3>Pjūviai</h3><p class="mu">Jūsų nubrėžtos pjūvio linijos (plane – įrankis „Pjūvio linija“). Rodyklės rodo žiūrėjimo kryptį; ją galima apversti pažymėjus liniją plane.</p>
          <div class="drw-list">${us.map((s) => `<button class="drw-card drw-lv${this.sec === s.name ? ' on' : ''}" data-usec="${esc(s.name)}"><span>Pjūvis ${esc(s.name)}–${esc(s.name)}</span><small>${esc(D.lookName(s))}</small></button>`).join('')}</div>
          <div class="drw-mini" id="drw-mini">${this.miniPlan(p, us.find((s) => s.name === this.sec))}</div>`;
      } else if (this.tab === 'sect') {
        const st = this.state(p);
        const sec = st[this.sec];
        const rng = D.sectionRange(p, sec.axis);
        h += `<h3>Pjūviai</h3><p class="mu">Pjūvio linija pažymėta planuose raudonai. Rodyklės rodo žiūrėjimo kryptį.</p>
          <div class="seg"><button data-sec="A" class="${this.sec === 'A' ? 'on' : ''}">Pjūvis A–A</button><button data-sec="B" class="${this.sec === 'B' ? 'on' : ''}">Pjūvis B–B</button></div>
          <div class="f"><label>Pjūvio linija</label><div class="seg"><button data-axis="x" class="${sec.axis === 'x' ? 'on' : ''}">Horizontali (žiūrima į šiaurę)</button><button data-axis="y" class="${sec.axis === 'y' ? 'on' : ''}">Vertikali (žiūrima į vakarus)</button></div></div>
          <div class="f"><label for="drw-pos">Padėtis plane: <b id="drw-posv">${(sec.pos / 100).toFixed(2).replace('.', ',')} m</b></label><input type="range" id="drw-pos" min="${rng[0]}" max="${rng[1]}" step="5" value="${Math.max(rng[0], Math.min(rng[1], sec.pos))}"></div>
          <div class="row"><button class="btn sm" data-secdef="1">Per laiptus / per vidurį</button></div>
          <div class="drw-mini" id="drw-mini">${this.miniPlan(p, sec)}</div>
          <p class="mu" style="font-size:12px">Savo pjūvio linijas (bet kuria kryptimi, A–A, B–B, C–C…) nubrėžkite plane įrankiu „Pjūvio linija“.</p>`;
      } else {
        const lv = p.levels.map((l) => l.idx).filter((i) => N.levelPolys(p, i).length).sort((a, b) => b - a);
        h += '<h3>Planai su matmenimis</h3><p class="mu">Trys matmenų grandinės išorėje, vidaus matmenys, patalpų numeriai ir eksplikacija; stogo ir pamatų planai.</p><div class="drw-list">';
        const card = (k, t, sub) => `<button class="drw-card drw-lv${String(this.lvl) === String(k) ? ' on' : ''}" data-lvl="${k}"><span>${esc(t)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
        if (lv.some((li) => li >= 0)) h += card('roof', 'Stogo planas', 'Nuolydžiai, kraigas, slėniai, stoglangiai');
        lv.forEach((li) => { h += card(li, N.levelName(li), 'Sienų sluoksniai, angos, matmenys'); });
        h += card('found', 'Pamatų planas', (N.FOUNDATIONS || {})[p.exterior.foundation] || 'Pamatai su ašimis');
        if (D.kinds.struct) D.kinds.struct.list(p).forEach((li) => { h += card('struct:' + li, D.kinds.struct.title(p, li), 'Laikančios sienos, perdangos kryptis, sijos, kolonos'); }); // V2-E5
        if (N.OpenSched && N.OpenSched.marks(p).types.length) { const M = N.OpenSched.marks(p); h += card('wsched', 'Langų ir durų žiniaraštis', `L ${M.win} vnt., D ${M.door} vnt. · žymenys plane`); } // P2D-08
        h += '</div>';
      }
      h += `<div class="note">DXF faile – pamatų, aukštų ir stogo planai, keturi fasadai, pjūviai, išklotinės ir mazgai (AutoCAD 2000 formatas; matmenys – tikri DIMENSION objektai, užpildai – HATCH; sluoksniai: sienos, užpildas, raštai, angos, matmenys, tekstas, baldai, fasadai, pjūviai). Atidaromas AutoCAD, BricsCAD, LibreCAD ir kitose programose.</div>`;
      side.innerHTML = h;
      this.renderSheet();
    },

    miniPlan(p, sec) {
      const li = N.levelPolys(p, 0).length ? 0 : this.lvl;
      const pts = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r)).flatMap((r) => r.pts);
      if (!pts.length) return '';
      const bb = N.G.bbox(pts);
      const pad = Math.max(bb.w, bb.h) * 0.1;
      const vb = [bb.x0 - pad, bb.y0 - pad, bb.w + pad * 2, bb.h + pad * 2];
      const fr = N.Drawings.secFrame(sec), P0 = [fr.v[0] * fr.d0, fr.v[1] * fr.d0], big = vb[2] + vb[3];
      const hc = (vb[0] + vb[2] / 2) * fr.hx[0] + (vb[1] + vb[3] / 2) * fr.hx[1];
      const A = [P0[0] + fr.hx[0] * (hc - big), P0[1] + fr.hx[1] * (hc - big)], B = [P0[0] + fr.hx[0] * (hc + big), P0[1] + fr.hx[1] * (hc + big)];
      const line = `<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}"/>`;
      return `<svg viewBox="${vb.join(' ')}" class="thumb">${N.drawLevel(p, li, { scale: 260 / vb[2], labels: false, noFurniture: true })}<g class="drw-cutline" style="stroke-width:${vb[2] / 120}">${line}</g></svg>`;
    },

    sheetArgs() {
      const p = this.app.p;
      if (this.tab === 'elev') return ['elev', this.side];
      if (this.tab === 'det') return ['det', this.det || 'found'];
      if (this.tab === 'int') return ['int', this.room || ((N.Drawings.intRooms(p)[0] || {}).id)];
      if (this.tab === 'sect') {
        const us = N.Drawings.userSections(p);
        if (us.length) return ['sect', us.find((s) => s.name === this.sec) || us[0]];
        const st = this.state(p); return ['sect', Object.assign({ name: this.sec }, st[this.sec])];
      }
      if (this.lvl === 'roof' || this.lvl === 'found' || this.lvl === 'wsched') return [this.lvl, 0];
      if (/^struct:/.test(String(this.lvl))) return ['struct', +String(this.lvl).slice(7)]; // V2-E5: konstrukcijų schema
      return ['plan', this.lvl];
    },

    renderSheet() {
      const p = this.app.p;
      const [kind, arg] = this.sheetArgs();
      let r;
      try { r = N.Drawings.sheetSVG(p, kind, arg, { color: kind === 'elev' && this.color, hi: true }); } catch (e) { console.error(e); document.getElementById('drw-sheet').innerHTML = '<p class="mu">Brėžinio sudaryti nepavyko.</p>'; return; }
      this.cur = { kind, arg, r };
      const box = document.getElementById('drw-sheet');
      box.innerHTML = `<img id="drw-img" alt="${esc(r.title)}" src="${uri(r.svg)}" draggable="false">`;
      this.applyZoom(this.zoom, true);
    },

    applyZoom(z, keep) {
      const view = document.getElementById('drw-view');
      const img = document.getElementById('drw-img');
      if (!view || !img) return;
      const fitW = Math.min((view.clientWidth - 40), (view.clientHeight - 40) * (420 / 297));
      const oldW = img.offsetWidth || fitW;
      this.zoom = Math.max(1, Math.min(6, z));
      const w = Math.round(fitW * this.zoom);
      // išlaikome centrą
      const cx = (view.scrollLeft + view.clientWidth / 2) / (oldW + 40), cy = (view.scrollTop + view.clientHeight / 2) / ((oldW * 297) / 420 + 40);
      img.style.width = w + 'px';
      img.style.height = Math.round((w * 297) / 420) + 'px';
      if (!keep || this.zoom > 1) {
        view.scrollLeft = cx * (w + 40) - view.clientWidth / 2;
        view.scrollTop = cy * ((w * 297) / 420 + 40) - view.clientHeight / 2;
      }
    },

    bindPan() {
      const view = document.getElementById('drw-view');
      let drag = null;
      view.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.drw-zoom')) return;
        drag = { x: e.clientX, y: e.clientY, l: view.scrollLeft, t: view.scrollTop };
        view.setPointerCapture(e.pointerId);
        view.classList.add('grab');
      });
      view.addEventListener('pointermove', (e) => { if (!drag) return; view.scrollLeft = drag.l - (e.clientX - drag.x); view.scrollTop = drag.t - (e.clientY - drag.y); });
      const end = () => { drag = null; view.classList.remove('grab'); };
      view.addEventListener('pointerup', end);
      view.addEventListener('pointercancel', end);
      view.addEventListener('wheel', (e) => { e.preventDefault(); this.applyZoom(this.zoom * (e.deltaY < 0 ? 1.2 : 1 / 1.2)); }, { passive: false });
      view.addEventListener('dblclick', () => this.applyZoom(this.zoom > 1 ? 1 : 2.5));
      if (!this._ro) { this._ro = true; window.addEventListener('resize', () => this.applyZoom(this.zoom, true)); }
    },

    onInput(e) {
      if (e.target.id === 'drw-color') {
        this.color = e.target.checked;
        try { localStorage.setItem('drwColor', this.color ? '1' : '0'); } catch (er) { /* localStorage nepasiekiamas ar pilnas – nuostata neprivaloma, programa dirba su numatytąja */ }
        return this.renderSheet();
      }
      if (e.target.id !== 'drw-pos') return;
      const st = this.state(this.app.p);
      st[this.sec].pos = +e.target.value;
      document.getElementById('drw-posv').textContent = (st[this.sec].pos / 100).toFixed(2).replace('.', ',') + ' m';
      document.getElementById('drw-mini').innerHTML = this.miniPlan(this.app.p, st[this.sec]);
      clearTimeout(this._t);
      this._t = setTimeout(() => this.renderSheet(), 120);
    },

    async onClick(e) {
      const b = e.target.closest('button');
      if (!b) return;
      const d = b.dataset;
      const p = this.app.p;
      if ('close' in d) return this.close();
      if (d.tab) { this.tab = d.tab; this.zoom = 1; return this.render(); }
      if (d.side) { this.side = d.side; this.zoom = 1; return this.render(); }
      if (d.lvl != null && d.lvl !== '') { this.lvl = d.lvl === 'roof' || d.lvl === 'found' || d.lvl === 'wsched' || /^struct:/.test(d.lvl) ? d.lvl : +d.lvl; this.zoom = 1; return this.render(); }
      if (d.sec) { this.sec = d.sec; return this.render(); }
      if (d.usec) { this.sec = d.usec; this.zoom = 1; return this.render(); }
      if (d.room) { this.room = d.room; this.zoom = 1; return this.render(); }
      if (d.det) { this.det = d.det; this.zoom = 1; return this.render(); }
      if (d.axis) {
        const st = this.state(p);
        st[this.sec] = N.Drawings.defaultSection(p, d.axis);
        return this.render();
      }
      if (d.secdef) { const st = this.state(p); st[this.sec] = N.Drawings.defaultSection(p, st[this.sec].axis); return this.render(); }
      if (d.z) return this.applyZoom(d.z === 'in' ? this.zoom * 1.4 : d.z === 'out' ? this.zoom / 1.4 : 1, d.z === 'fit');
      if (d.dl) return this.download(d.dl, b);
    },

    async download(kind, btn) {
      const app = this.app;
      const p = app.p;
      const base = safeName(p.name);
      if (btn) btn.disabled = true;
      try {
        if (kind === 'dxf') {
          app.toast('Ruošiamas DXF…');
          const s = N.DXF.fromProject(p);
          const ok = await saveFile(app, base + ' – brėžiniai.dxf', N.DXF.toBytes(s), 'application/dxf');
          if (ok) app.toast('DXF paruoštas.');
          return;
        }
        const cur = this.cur;
        if (!cur) return;
        const title = safeName(cur.r.title);
        if (kind === 'svg') {
          const ok = await saveFile(app, `${base} – ${title}.svg`, '<?xml version="1.0" encoding="UTF-8"?>\n' + cur.r.svg, 'image/svg+xml');
          if (ok) app.toast('SVG paruoštas.');
        } else if (kind === 'jpg') {
          app.toast('Ruošiamas JPG 300 dpi…');
          const bytes = UI_DPI.jfif300(await svgToPngBytes(cur.r.svg, 4961, 3508, 'image/jpeg'));
          const ok = await saveFile(app, `${base} – ${title}.jpg`, bytes, 'image/jpeg');
          if (ok) app.toast('JPG paruoštas (A3, 300 dpi).');
        } else {
          app.toast('Ruošiamas PNG 300 dpi…');
          const bytes = UI_DPI.png300(await svgToPngBytes(cur.r.svg, 4961, 3508));
          const ok = await saveFile(app, `${base} – ${title}.png`, bytes, 'image/png');
          if (ok) app.toast('PNG paruoštas (A3, 300 dpi).');
        }
      } catch (e) {
        console.error(e);
        app.toast('Failo paruošti nepavyko.');
      } finally { if (btn) btn.disabled = false; }
    },
  });
  UI._svgToPngBytes = svgToPngBytes;
  UI._dpi = UI_DPI;
})();
