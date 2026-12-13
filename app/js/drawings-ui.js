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
    a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    if (app) app.toast('Jei atsisiuntimas neprasidėjo, ši naršyklės vieta jo neleidžia.');
    return false;
  }

  function svgToPngBytes(svg, W, H) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = W; c.height = H;
          const x = c.getContext('2d');
          x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
          x.drawImage(img, 0, 0, W, H);
          c.toBlob(async (b) => { if (!b) return rej(new Error('PNG')); res(new Uint8Array(await b.arrayBuffer())); }, 'image/png');
        } catch (e) { rej(e); }
      };
      img.onerror = () => rej(new Error('SVG'));
      img.src = uri(svg);
    });
  }

  const UI = (N.DrawingsUI = {
    app: null, tab: 'elev', side: 'S', sec: 'A', lvl: 0, zoom: 1, cur: null,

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
      if (!lv.includes(this.lvl) && this.lvl !== 'roof' && this.lvl !== 'found') this.lvl = lv.includes(0) ? 0 : lv[0];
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
            <button role="tab" data-tab="elev">Fasadai</button><button role="tab" data-tab="sect">Pjūviai</button><button role="tab" data-tab="plan">Planai su matmenimis</button>
          </div>
          <div class="drw-act">
            <button class="btn sm" data-dl="svg" title="Šis lapas vektoriniu formatu">Atsisiųsti SVG</button>
            <button class="btn sm" data-dl="png" title="Šis lapas A3, 300 dpi">Atsisiųsti PNG 300 dpi</button>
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
      } else if (this.tab === 'sect') {
        const st = this.state(p);
        const sec = st[this.sec];
        const rng = D.sectionRange(p, sec.axis);
        h += `<h3>Pjūviai</h3><p class="mu">Pjūvio linija pažymėta planuose raudonai. Rodyklės rodo žiūrėjimo kryptį.</p>
          <div class="seg"><button data-sec="A" class="${this.sec === 'A' ? 'on' : ''}">Pjūvis A–A</button><button data-sec="B" class="${this.sec === 'B' ? 'on' : ''}">Pjūvis B–B</button></div>
          <div class="f"><label>Pjūvio linija</label><div class="seg"><button data-axis="x" class="${sec.axis === 'x' ? 'on' : ''}">Horizontali (žiūrima į šiaurę)</button><button data-axis="y" class="${sec.axis === 'y' ? 'on' : ''}">Vertikali (žiūrima į vakarus)</button></div></div>
          <div class="f"><label for="drw-pos">Padėtis plane: <b id="drw-posv">${(sec.pos / 100).toFixed(2).replace('.', ',')} m</b></label><input type="range" id="drw-pos" min="${rng[0]}" max="${rng[1]}" step="5" value="${Math.max(rng[0], Math.min(rng[1], sec.pos))}"></div>
          <div class="row"><button class="btn sm" data-secdef="1">Per laiptus / per vidurį</button></div>
          <div class="drw-mini" id="drw-mini">${this.miniPlan(p, sec)}</div>`;
      } else {
        const lv = p.levels.map((l) => l.idx).filter((i) => N.levelPolys(p, i).length).sort((a, b) => b - a);
        h += '<h3>Planai su matmenimis</h3><p class="mu">Trys matmenų grandinės išorėje, vidaus matmenys, patalpų numeriai ir eksplikacija; stogo ir pamatų planai.</p><div class="drw-list">';
        const card = (k, t, sub) => `<button class="drw-card drw-lv${String(this.lvl) === String(k) ? ' on' : ''}" data-lvl="${k}"><span>${esc(t)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
        if (lv.some((li) => li >= 0)) h += card('roof', 'Stogo planas', 'Nuolydžiai, kraigas, slėniai, stoglangiai');
        lv.forEach((li) => { h += card(li, N.levelName(li), 'Sienų sluoksniai, angos, matmenys'); });
        h += card('found', 'Pamatų planas', (N.FOUNDATIONS || {})[p.exterior.foundation] || 'Pamatai su ašimis');
        h += '</div>';
      }
      h += `<div class="note">DXF faile – pamatų, aukštų ir stogo planai, keturi fasadai ir abu pjūviai (sluoksniai: sienos, užpildas, angos, matmenys, tekstas, baldai, fasadai, pjūviai). Atidaromas AutoCAD, BricsCAD, LibreCAD ir kitose programose.</div>`;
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
      const line = sec.axis === 'x' ? `<line x1="${vb[0]}" y1="${sec.pos}" x2="${vb[0] + vb[2]}" y2="${sec.pos}"/>` : `<line x1="${sec.pos}" y1="${vb[1]}" x2="${sec.pos}" y2="${vb[1] + vb[3]}"/>`;
      return `<svg viewBox="${vb.join(' ')}" class="thumb">${N.drawLevel(p, li, { scale: 260 / vb[2], labels: false, noFurniture: true })}<g class="drw-cutline" style="stroke-width:${vb[2] / 120}">${line}</g></svg>`;
    },

    sheetArgs() {
      const p = this.app.p;
      if (this.tab === 'elev') return ['elev', this.side];
      if (this.tab === 'sect') { const st = this.state(p); return ['sect', Object.assign({ name: this.sec }, st[this.sec])]; }
      if (this.lvl === 'roof' || this.lvl === 'found') return [this.lvl, 0];
      return ['plan', this.lvl];
    },

    renderSheet() {
      const p = this.app.p;
      const [kind, arg] = this.sheetArgs();
      let r;
      try { r = N.Drawings.sheetSVG(p, kind, arg); } catch (e) { console.error(e); document.getElementById('drw-sheet').innerHTML = '<p class="mu">Brėžinio sudaryti nepavyko.</p>'; return; }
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
      if (d.lvl != null && d.lvl !== '') { this.lvl = d.lvl === 'roof' || d.lvl === 'found' ? d.lvl : +d.lvl; this.zoom = 1; return this.render(); }
      if (d.sec) { this.sec = d.sec; return this.render(); }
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
        } else {
          app.toast('Ruošiamas PNG 300 dpi…');
          const bytes = await svgToPngBytes(cur.r.svg, 4961, 3508);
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
})();
