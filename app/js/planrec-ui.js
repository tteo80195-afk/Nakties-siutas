/* Namo konfigūratorius — „Atpažinti planą iš paveikslėlio“ (CED-30): mygtukas fono brėžinio skiltyje,
   parinktys (mastelis), peržiūra plane (sienos, angos, patalpos) ir priėmimas į projektą. Atpažinimas – planrec.js. */
(function () {
  const N = window.N, A = N.App, P2 = N.Plan2D && N.Plan2D.prototype;
  if (!A || !P2 || !N.PlanRec) return;
  const wrap = (obj, name, fn) => { const o = obj[name]; obj[name] = function (...a) { return fn.call(this, o, ...a); }; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = (v, d) => (N.fmtN ? N.fmtN(v, d) : v.toFixed(d).replace('.', ','));
  /** Lietuviška daiktavardžio forma pagal skaičių: [1 siena, 2 sienos, 10 sienų]. */
  const plural = (n, f) => { const a = n % 10, b = n % 100; return n + ' ' + (a === 1 && b !== 11 ? f[0] : a >= 2 && a <= 9 && (b < 11 || b > 19) ? f[1] : f[2]); };
  const isCal = (bg) => !!bg && bg._cal0 != null && Math.abs(bg.cmPerPx - bg._cal0) > 1e-9;

  // kalibravimas: įsimename mastelį prieš jį, kad vėliau žinotume, ar vartotojas jį nustatė
  wrap(A, 'calibrate', function (orig, a, b) {
    if (this.plan.bg && this.plan.bg._cal0 == null) this.plan.bg._cal0 = this.plan.bg.cmPerPx;
    return orig.call(this, a, b);
  });

  /* ---------- skydelis ---------- */
  function panelPreview(app) {
    const pv = app.prPrev, R = pv.R;
    const nO = R.openings.length, nD = R.openings.filter((q) => q.kind === 'door').length;
    const area = R.rooms.reduce((s, r) => s + r.area, 0);
    const rot = Math.abs((R.theta * 180) / Math.PI);
    let h = `<div><h2>Atpažintas planas</h2><p class="mu">Peržiūra plane: raudonos – išorės sienos, oranžinės – vidaus sienos, žalios – durys, mėlynos – langai, mėlynu fonu – patalpos. Priėmus viską galima taisyti kaip įprastai.</p>
      <table class="kv">
        <tr><td>Sienos</td><td><b>${plural(R.walls.length, ['siena', 'sienos', 'sienų'])}</b></td></tr>
        <tr><td>Patalpos</td><td><b>${plural(R.rooms.length, ['patalpa', 'patalpos', 'patalpų'])}</b>, ${fmt(area, 1)} m²</td></tr>
        <tr><td>Angos</td><td><b>${plural(nD, ['durys', 'durys', 'durų'])}</b>, <b>${plural(nO - nD, ['langas', 'langai', 'langų'])}</b></td></tr>
        <tr><td>Mastelis</td><td>1 px = ${fmt(R.cmPerPx, 2)} cm (${R.scaleSrc === 'given' ? 'nustatytas fone' : 'pagal ' + Math.round(pv.extCm) + ' cm išorės sieną'})</td></tr>
        <tr><td>Sienų storis</td><td>išorės ${R.extT ? Math.round(R.extT) + ' cm' : '–'}, vidaus ${R.intT ? Math.round(R.intT) + ' cm' : '–'}</td></tr>
        ${rot >= 0.3 ? `<tr><td>Posūkis</td><td>${fmt(rot, 1)}° (planas ištiesintas)</td></tr>` : ''}
        <tr><td>Užtruko</td><td>${fmt(R.ms / 1000, 1)} s</td></tr>
      </table>`.replace('<table class="kv">', '<table class="cmp">').replace(/<td>/g, '<td style="white-space:normal">');
    if (!R.rooms.length) h += `<p class="warn">Uždarų patalpų nerasta – priėmus bus perkeltos tik sienos (laisvos sienos). Patikrinkite mastelį ir ar sienos paveikslėlyje tamsios ir užpildytos.</p>`;
    h += `<div class="row"><button class="btn pri" data-prok="1">Priimti</button><button class="btn" data-prno="1">Atšaukti</button></div></div>`;
    return h;
  }
  wrap(A, 'panelLevel', function (orig) {
    if (this.prPrev && this.prPrev.level === this.level) return panelPreview(this);
    let h = orig.call(this);
    const bg = this.plan && this.plan.bg;
    if (typeof h !== 'string') return h;
    if (bg && bg.src !== 'dxf') {
      const btn = `<div class="row"><button class="btn sm" data-prrec="1">Atpažinti planą iš paveikslėlio</button></div><p class="mu">Sienos, durys, langai ir patalpos atpažįstami automatiškai; prieš priimant parodoma peržiūra.</p>`;
      h = h.replace(/(data-act="bgdel"[^>]*>[^<]*<\/button><\/div>)/, '$1' + btn);
    }
    return h;
  });

  function askAndRun(app) {
    const bg = app.plan.bg;
    if (!bg) return;
    const cal = isCal(bg) || bg.src === 'pdf';
    app.dialog(`<h2>Atpažinti planą iš paveikslėlio</h2>
      <p class="mu">Geriausiai atpažįstami aiškūs nespalvoti planai, kuriuose sienos užpildytos ar štrichuotos. Užrašai ir baldai neatpažįstami, jie tiesiog praleidžiami. Rezultatas pakeis šio aukšto (${esc(N.levelName(app.level))}) patalpas, sienas ir angas, bet tik jį priėmus.</p>
      <label class="f"><span><input type="radio" name="sc" value="cal" ${cal ? 'checked' : ''} ${isCal(bg) || bg.src === 'pdf' ? '' : 'disabled'}> Naudoti fono mastelį${isCal(bg) ? ' (nustatytas)' : bg.src === 'pdf' ? ' (PDF, laikomas 1:100)' : ' – pirmiausia nustatykite mastelį'}</span></label>
      <label class="f"><span><input type="radio" name="sc" value="wall" ${cal ? '' : 'checked'}> Nustatyti pagal išorės sienos storį</span></label>
      <label class="f">Išorės sienos storis, cm<input id="d-ext" type="text" inputmode="decimal" value="${Math.round((app.p.settings && app.p.settings.extWall) || 40)}"></label>
      <div class="row"><button class="btn pri" value="ok">Atpažinti</button><button class="btn" value="no">Atšaukti</button></div>`, (v, f) => {
      if (v !== 'ok') return;
      const sc = (f.querySelector('input[name="sc"]:checked') || {}).value || 'wall';
      const ext = parseFloat(String(f.querySelector('#d-ext').value || '').replace(',', '.'));
      app.toast('Atpažįstama…');
      setTimeout(() => run(app, { useCal: sc === 'cal', extCm: ext > 5 && ext < 120 ? ext : 40 }), 30);
    });
  }

  function run(app, opt) {
    const bg = app.plan.bg;
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = bg.w; c.height = bg.h;
        const x = c.getContext('2d');
        x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        x.drawImage(img, 0, 0, c.width, c.height);
        const data = x.getImageData(0, 0, c.width, c.height);
        const R = N.PlanRec.recognize(data, { cmPerPx: opt.useCal ? bg.cmPerPx : null, extCm: opt.extCm });
        if (!R.walls.length) { app.toast('Sienų paveikslėlyje neradau. Ar tai plano brėžinys su tamsiomis sienomis?'); return; }
        app.prPrev = { R, level: app.level, extCm: opt.extCm };
        app.plan.render(); app.renderPanel();
        app.toast(`Atpažinta: ${plural(R.walls.length, ['siena', 'sienos', 'sienų'])}, ${plural(R.rooms.length, ['patalpa', 'patalpos', 'patalpų'])}. Peržiūrėkite ir priimkite.`);
      } catch (e) {
        console.error('Plano atpažinimas', e);
        app.toast('Nepavyko atpažinti plano: ' + (e.message || e));
      }
    };
    img.onerror = () => app.toast('Nepavyko perskaityti fono paveikslėlio.');
    img.src = bg.url;
  }

  function accept(app) {
    const pv = app.prPrev, bg = app.plan.bg;
    if (!pv || !bg) return;
    const doIt = () => {
      const R = pv.R;
      // pagal sienos storį nustatytas mastelis perkeliamas ir fonui, kad jis sutaptų su modeliu
      if (R.scaleSrc === 'wall') { bg.cmPerPx = R.cmPerPx; bg._cal0 = null; }
      try { N.LS.set('nk-bg-' + app.p.id, bg); } catch (e) { /* fono paveikslas neprivalomas; N.LS pats grąžina false/null, kai localStorage pilnas ar nepasiekiamas */ }
      N.PlanRec.apply(app.p, pv.level, R, { x: bg.x, y: bg.y });
      app.prPrev = null;
      app.commit();
      app.plan.fit();
      app.renderPanel();
      app.toast(`Planas perkeltas: ${plural(R.rooms.length, ['patalpa', 'patalpos', 'patalpų'])}, ${plural(R.openings.length, ['anga', 'angos', 'angų'])}. Pavadinimus ir paskirtį pakeiskite pasirinkę patalpą.`);
    };
    const has = app.p.rooms.filter((r) => r.level === pv.level && !(N.isOutdoor && N.isOutdoor(r))).length;
    if (!has) return doIt();
    app.dialog(`<h2>Pakeisti aukšto planą?</h2><p class="mu">Šiame aukšte jau yra ${plural(has, ['patalpa', 'patalpos', 'patalpų'])}. Jos, sienos ir angos bus pakeistos atpažintomis. Veiksmą galima atšaukti (Ctrl+Z).</p>
      <div class="row"><button class="btn pri" value="ok">Pakeisti</button><button class="btn" value="no">Atšaukti</button></div>`, (v) => { if (v === 'ok') doIt(); });
  }

  wrap(A, 'panelClick', function (orig, e) {
    const b = e.target.closest('button');
    const d = b ? b.dataset : {};
    if (d.prrec) { if (this.locked) return this.lockedToast(); return askAndRun(this); }
    if (d.prok) return accept(this);
    if (d.prno) { this.prPrev = null; this.plan.render(); return this.renderPanel(); }
    return orig.call(this, e);
  });
  // perjungus aukštą ar projektą peržiūra dingsta
  if (A.newFromTemplate) wrap(A, 'newFromTemplate', function (orig, ...a) { this.prPrev = null; return orig.apply(this, a); });

  /* ---------- peržiūra plane ---------- */
  wrap(P2, 'render', function (orig, ...a) {
    const r = orig.apply(this, a);
    const pv = this.app && this.app.prPrev, bg = this.bg;
    if (!pv || !bg || pv.level !== this.li) return r;
    const g = this.svg && this.svg.querySelector('g.world');
    if (!g) return r;
    const R = pv.R, f = bg.cmPerPx / R.cmPerPx, s = this.view.s;
    const T = (q) => [bg.x + q[0] * f, bg.y + q[1] * f];
    const P = (q) => T(q).map((v) => v.toFixed(1)).join(' ');
    let h = '<g class="prrec" style="pointer-events:none">';
    R.rooms.forEach((rm) => { h += `<path d="M${rm.pts.map(P).join('L')}Z" fill="rgba(70,150,255,.16)" stroke="none"/>`; });
    R.walls.forEach((w) => { h += `<line x1="${T(w.a)[0]}" y1="${T(w.a)[1]}" x2="${T(w.b)[0]}" y2="${T(w.b)[1]}" stroke="${w.ext ? 'rgba(215,40,40,.75)' : 'rgba(240,135,0,.8)'}" stroke-width="${Math.max(w.t * f * 0.6, 3 / s)}" stroke-linecap="square"/>`; });
    R.openings.forEach((q) => { const c = T([q.x, q.y]); h += `<circle cx="${c[0]}" cy="${c[1]}" r="${(7 / s).toFixed(2)}" fill="${q.kind === 'window' ? '#1f7ae0' : '#1a9e4b'}" stroke="#fff" stroke-width="${(1.5 / s).toFixed(2)}"/>`; });
    h += '</g>';
    g.insertAdjacentHTML('beforeend', h);
    return r;
  });

  N.PlanRecUI = { run, accept, isCal };
})();
