/* Saulės valandų žemėlapis sklype (CED-19): kiek valandų tiesioginės saulės gauna kiekviena sklypo vieta pasirinktą dieną.
   Šešėliai – tie patys kaip šešėlių studijoje (N.shadowShapes: namas su stogu, medžiai, lauko objektai),
   saulės padėtis – N.Sun (pagal sklypo platumą ir ilgumą). Kas 10 min. šešėliai „nupiešiami“ į tinklelį (canvas), skaičiuojamas laikas saulėje.
   Įkeliama po siteplan.js. Rezultatas nerašomas į projektą – tik rodomas (būsena N.App.sunMap). */
(function () {
  const N = window.N, A = N.App, P2 = N.Plan2D && N.Plan2D.prototype, G = N.G, esc = N.esc || ((s) => String(s));
  if (!A || !P2 || !N.sitePolygon) return;
  const wrap = (obj, name, fn) => { const o = obj[name]; obj[name] = function (...a) { return fn.call(this, o, ...a); }; };
  const t_ = (s, v) => (N.t ? N.t(s, v) : s);
  const STEP_MIN = 10;
  // spalvos: mažai saulės – vėsi melsva, daug – šilta geltona (nuoseklus perėjimas, be ryškių šuolių)
  const RAMP = [[0, [64, 82, 120]], [0.35, [126, 152, 184]], [0.65, [236, 214, 140]], [1, [250, 176, 46]]];
  const rampAt = (f) => {
    f = Math.max(0, Math.min(1, f));
    for (let i = 1; i < RAMP.length; i++) if (f <= RAMP[i][0]) {
      const [a, ca] = RAMP[i - 1], [b, cb] = RAMP[i], k = (f - a) / (b - a || 1);
      return ca.map((c, j) => Math.round(c + (cb[j] - c) * k));
    }
    return RAMP[RAMP.length - 1][1];
  };

  const cache = new WeakMap();
  function newCanvas(w, h) {
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
    const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  }
  /** {cols, rows, cell, x0, y0, hours: Float32Array (NaN – už sklypo arba po namu), dayHours, steps} */
  function compute(p, doy, opt = {}) {
    const key = doy + '|' + ((p.site || {}).north || 0) + '|' + (opt.cell || 0) + '|' + (N.Core && N.Core.site ? N.Core.site.yearOf(p) : ''); // V2-E8: medžių šešėliai pagal metus
    const c0 = cache.get(p);
    if (c0 && c0.rev === p._rev && c0.key === key) return c0.res;
    const poly = N.sitePolygon(p);
    const bb = G.bbox(poly);
    const cell = opt.cell || Math.max(20, Math.ceil(Math.max(bb.w, bb.h) / 220 / 5) * 5);
    const cols = Math.max(1, Math.ceil(bb.w / cell)), rows = Math.max(1, Math.ceil(bb.h / cell));
    const cv = newCanvas(cols, rows), ctx = cv.getContext('2d', { willReadFrequently: true });
    const toPx = () => ctx.setTransform(1 / cell, 0, 0, 1 / cell, -bb.x0 / cell, -bb.y0 / cell);
    const fillPolys = (list) => {
      ctx.beginPath();
      for (const q0 of list) {
        if (q0.length < 3) continue;
        // visi kontūrai viena kryptimi, kad „nonzero“ užpildas juos sujungtų (priešingos krypties persidengimai kitaip duotų skyles)
        let a = 0; for (let i = 0; i < q0.length; i++) { const u = q0[i], w = q0[(i + 1) % q0.length]; a += u[0] * w[1] - w[0] * u[1]; }
        const q = a < 0 ? q0.slice().reverse() : q0;
        ctx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) ctx.lineTo(q[i][0], q[i][1]); ctx.closePath();
      }
      ctx.fill('nonzero');
    };
    const alphaOf = () => { const d = ctx.getImageData(0, 0, cols, rows).data; const a = new Uint8Array(cols * rows); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]; return a; };
    // sklypo kaukė ir namo pėdsakas
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cols, rows); toPx(); ctx.fillStyle = '#000'; fillPolys([poly]);
    const inSite = alphaOf();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cols, rows); toPx();
    fillPolys((N.groundLevels ? N.groundLevels(p) : [0]).slice(0, 1).flatMap((li) => N.levelPolys(p, li)));
    const inHouse = alphaOf();
    // saulės kelias
    const g = N.Sun ? N.Sun.site(p) : { lat: 54.69, lon: 25.28 };
    const day = N.Sun ? N.Sun.day(doy, g.lat, g.lon) : { rise: 6, set: 18, hours: 12 };
    const hours = new Float32Array(cols * rows);
    let steps = 0;
    if (day.rise != null && day.set != null) {
      const dt = STEP_MIN / 60;
      for (let h = day.rise + dt / 2; h < day.set; h += dt) {
        const sp = N.Sun ? N.Sun.pos(doy, h, g.lat, g.lon) : N.sunAt(doy, h);
        if (sp.alt <= 0) continue;
        steps++;
        // labai žema saulė (< 2°) – šešėliai begaliniai: laikoma, kad sklypas šešėlyje (taip pat daro ir šešėlių studija)
        if (sp.alt <= 2) continue;
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cols, rows); toPx();
        fillPolys(N.shadowShapes(p, sp));
        const a = alphaOf();
        for (let i = 0; i < a.length; i++) if (a[i] < 128) hours[i] += dt;
      }
    }
    for (let i = 0; i < hours.length; i++) if (inSite[i] < 128 || inHouse[i] >= 128) hours[i] = NaN;
    const res = { cols, rows, cell, x0: bb.x0, y0: bb.y0, hours, dayHours: day.hours || 0, steps, doy };
    cache.set(p, { rev: p._rev, key, res });
    return res;
  }
  /** Vidutinės saulės valandos daugiakampyje (pvz., terasoje). */
  function meanIn(res, poly) {
    let s = 0, n = 0;
    for (let r = 0; r < res.rows; r++) for (let c = 0; c < res.cols; c++) {
      const v = res.hours[r * res.cols + c];
      if (Number.isNaN(v)) continue;
      const q = [res.x0 + (c + 0.5) * res.cell, res.y0 + (r + 0.5) * res.cell];
      if (G.inPoly(q, poly)) { s += v; n++; }
    }
    return n ? s / n : null;
  }
  function image(res) {
    const cv = document.createElement('canvas');
    cv.width = res.cols; cv.height = res.rows;
    const ctx = cv.getContext('2d'), im = ctx.createImageData(res.cols, res.rows);
    const max = Math.max(1, res.dayHours);
    for (let i = 0; i < res.hours.length; i++) {
      const v = res.hours[i];
      if (Number.isNaN(v)) { im.data[i * 4 + 3] = 0; continue; }
      const c = rampAt(v / max);
      im.data[i * 4] = c[0]; im.data[i * 4 + 1] = c[1]; im.data[i * 4 + 2] = c[2]; im.data[i * 4 + 3] = 150;
    }
    ctx.putImageData(im, 0, 0);
    return cv.toDataURL('image/png');
  }
  N.SunHours = { compute, meanIn, image, rampAt };

  /* ---------- plane ---------- */
  const DAYS = () => N.SUN_DAYS || { mar: { doy: 80, name: 'kovo 21 d.' }, jun: { doy: 172, name: 'birželio 21 d.' }, dec: { doy: 355, name: 'gruodžio 21 d.' } };
  const cur = (app) => { const D = DAYS()[(app.sun && app.sun.day) || 'mar'] || DAYS().mar; return D; };
  wrap(P2, 'render', function (orig) {
    orig.call(this);
    const app = this.app;
    if (!this.p || !app || !app.sunMap || app.step !== 'ext' || this.li !== 0) return;
    const g = this.svg.querySelector(':scope > g');
    if (!g) return;
    try {
      const res = compute(this.p, cur(app).doy);
      const key = res.doy + '|' + this.p._rev;
      if (this._shKey !== key) { this._shKey = key; this._shImg = image(res); }
      g.insertAdjacentHTML('afterbegin', `<image class="sunh-img" href="${this._shImg}" x="${res.x0}" y="${res.y0}" width="${res.cols * res.cell}" height="${res.rows * res.cell}" preserveAspectRatio="none" style="image-rendering:pixelated;pointer-events:none"/>`);
    } catch (e) { console.error('sunhours', e); }
  });

  /* ---------- skydelis ---------- */
  const f1 = (v) => (N.fmtN ? N.fmtN(v, 1) : v.toFixed(1));
  function panel(app) {
    const D = cur(app);
    let h = `<div class="sunh"><h2>${esc(t_('Saulės valandos sklype'))}</h2><label class="f"><span><input type="checkbox" id="f-sunmap" ${app.sunMap ? 'checked' : ''}> ${esc(t_('Rodyti saulės valandų žemėlapį'))} (${esc(D.name)})</span></label>`;
    if (app.sunMap) {
      const res = compute(app.p, D.doy);
      const max = res.dayHours;
      h += `<div class="sunh-leg"><span>0 h</span><i style="background:linear-gradient(90deg,${[0, 0.35, 0.65, 1].map((f) => `rgb(${rampAt(f).join(',')})`).join(',')})"></i><span>${f1(max)} h</span></div>`;
      const zones = app.p.rooms.filter((r) => r.level === 0 && N.isOutdoor(r) && r.pts && r.pts.length >= 3 && !/driveway|road|parking/.test(r.type));
      const rows = zones.map((r) => ({ r, v: meanIn(res, r.pts) })).filter((x) => x.v != null).sort((a, b) => b.v - a.v).slice(0, 8);
      if (rows.length) h += `<table class="atab sm"><tbody>${rows.map(({ r, v }) => `<tr><td>${esc(r.name || (N.ROOM_TYPES[r.type] || {}).name || '')}</td><td>${f1(v)} h</td></tr>`).join('')}</tbody></table>`;
      const all = [...res.hours].filter((v) => !Number.isNaN(v));
      const sunny = all.filter((v) => v >= 6).length / Math.max(1, all.length);
      h += `<p class="mu">${esc(t_('Diena trunka {d} h. Bent 6 h saulės gauna {p} % laisvo sklypo ploto. Skaičiuota kas 10 min., įvertinant namą, stogą ir medžius.', { d: f1(max), p: Math.round(sunny * 100) }))}</p>`;
    }
    return h + '</div>';
  }
  wrap(A, 'panelExt', function (orig) {
    const h = orig.call(this);
    if (this.plan && this.plan.tool === 'road') return h;
    return h + panel(this);
  });
  wrap(A, 'panelInput', function (orig, e, live) {
    if (e.target.id !== 'f-sunmap') return orig.call(this, e, live);
    this.sunMap = e.target.checked;
    this.renderPanel(); this.plan.render();
  });
  // dienos pasirinkimas (kovo / birželio / gruodžio) bendras su šešėlių studija – perpiešiama savaime
  const st = document.createElement('style');
  st.textContent = '.sunh-leg{display:flex;align-items:center;gap:8px;font-size:12px;margin:4px 0 8px}.sunh-leg i{flex:1;height:10px;border-radius:5px}';
  document.head.appendChild(st);
})();
