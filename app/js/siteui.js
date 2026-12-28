/* Namo konfigūratorius — sklypo reljefas, gatvė, kaimynai ir stogo langai: skydelis, įrankiai ir plano sluoksnis.
   Įkeliama po app.js ir plan2d.js; praplečia N.App ir N.Plan2D metodus (be pakeitimų jų viduje).
   Įrankiai: „Stoglangis“ (roofwin) ir „Aukščio taškas“ (epoint) – 3 žingsnyje „Išorė“.
   Modelis aprašytas terrain.js. */
(function () {
  const N = window.N, A = N.App, P2 = N.Plan2D && N.Plan2D.prototype, T = N.Terrain, G = N.G, esc = N.esc;
  if (!A || !P2 || !T) return;
  const f1 = (v) => N.fmtN(v, 1);
  const wrap = (obj, name, fn) => { const o = obj[name]; obj[name] = function (...a) { return fn.call(this, o, ...a); }; };
  const KINDS = { roofwin: 1, epoint: 1 };

  /* ---------- Stiliai (tik šio sluoksnio) ---------- */
  const css = `
  .t-cont{fill:none;stroke:light-dark(#9b8455,#b49a66);stroke-width:1px;vector-effect:non-scaling-stroke;opacity:.6;pointer-events:none}
  .t-cont.maj{stroke-width:1.7px;opacity:.85}
  .t-clab{fill:light-dark(#7a6334,#c9b07a);font-weight:600;pointer-events:none;paint-order:stroke;stroke:light-dark(#fff,#1d1f22);stroke-width:3px;stroke-linejoin:round}
  .t-road{fill:light-dark(#5b5f66,#3e4248);pointer-events:none}
  .t-walk{fill:light-dark(#cfcac0,#6a665f);pointer-events:none}
  .t-lane{stroke:#fff;stroke-width:2px;stroke-dasharray:14 12;vector-effect:non-scaling-stroke;pointer-events:none}
  .t-nb{fill:light-dark(rgba(110,110,110,.16),rgba(200,200,200,.12));stroke:light-dark(#9a9a9a,#777);stroke-width:1px;stroke-dasharray:4 3;vector-effect:non-scaling-stroke;pointer-events:none}
  .t-nbl,.t-stl{fill:light-dark(#7a7a7a,#aaa);pointer-events:none}
  .t-stl{fill:#fff}
  .t-zg{fill:light-dark(#3d5f2a,#cfe6b8);font-weight:700;paint-order:stroke;stroke:light-dark(#fff,#1d1f22);stroke-width:3px;stroke-linejoin:round;pointer-events:none}
  .t-zgb{fill:none;stroke:light-dark(#4f7a3a,#9fcf7f);stroke-width:1.4px;stroke-dasharray:7 4;vector-effect:non-scaling-stroke;pointer-events:none}
  .fd-prof{width:100%;height:auto;display:block;margin-top:6px;background:light-dark(#f6f7f8,#24272b);border-radius:8px}
  .gd-wrap{max-height:280px;overflow:auto;margin-top:8px;border:1px solid light-dark(#dfe2e6,#3a3e44);border-radius:8px}
  .gd-tbl{border-collapse:collapse;font-size:11px}
  .gd-tbl th{position:sticky;top:0;left:0;background:light-dark(#f3f5f7,#2b3138);font-weight:600;padding:2px 5px;color:#6b7280;z-index:1}
  .gd-tbl td{padding:0}
  .gd-tbl input{width:52px;box-sizing:border-box;border:0;border-bottom:1px solid light-dark(#e6e9ed,#3a3e44);background:transparent;color:inherit;font:inherit;padding:3px 3px;text-align:right}
  .gd-tbl input:focus{outline:2px solid #2d7ff9;background:light-dark(#fff,#1d1f22)}
  .rl-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .rl-card{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px 7px;border:1.5px solid light-dark(#dfe2e6,#3a3e44);border-radius:10px;background:light-dark(#fff,#24272b);color:inherit;font:inherit;font-size:12.5px;cursor:pointer}
  .rl-card svg{width:100%;height:auto;display:block;border-radius:6px;background:light-dark(#eef4fb,#2b3138)}
  .rl-card.on{border-color:#2d7ff9;box-shadow:0 0 0 2px rgba(45,127,249,.25);font-weight:600}
  .rl-row{display:flex;align-items:center;gap:10px;margin-top:8px}
  .rl-row input[type=range]{flex:1}
  .rl-row input[type=number]{width:74px}
  .rl-dirs{display:grid;grid-template-columns:repeat(3,38px);gap:4px;margin-top:6px}
  .rl-dirs button{height:34px;border:1.5px solid light-dark(#dfe2e6,#3a3e44);border-radius:8px;background:light-dark(#fff,#24272b);color:inherit;font-size:17px;cursor:pointer}
  .rl-dirs button.on{background:#2d7ff9;color:#fff;border-color:#2d7ff9}
  .rl-dirs button:disabled{opacity:.3;cursor:default}
  .t-ret{stroke:light-dark(#6d6d6d,#a3a3a3);stroke-width:4px;stroke-linecap:round;vector-effect:non-scaling-stroke;pointer-events:none}
  .t-ep{cursor:move}
  .t-ep circle{fill:light-dark(#fff,#24272b);stroke:#a0522d;stroke-width:1.6px;vector-effect:non-scaling-stroke}
  .t-ep path{stroke:#a0522d;stroke-width:1.2px;vector-effect:non-scaling-stroke}
  .t-ep text{fill:light-dark(#6b3a1a,#e8b48c);font-weight:700;paint-order:stroke;stroke:light-dark(#fff,#1d1f22);stroke-width:3px;stroke-linejoin:round}
  .t-ep.on circle{stroke:#2d7ff9;stroke-width:3px}
  .t-rw{fill:rgba(110,175,230,.28);stroke:#2a6fb0;stroke-width:1.6px;stroke-dasharray:6 3;vector-effect:non-scaling-stroke;cursor:move}
  .t-rws{fill:none;stroke:#2a6fb0;stroke-width:1.1px;vector-effect:non-scaling-stroke;pointer-events:none}
  .t-rw.bad{fill:rgba(220,60,60,.16);stroke:#d33}
  .t-rw.on{stroke:#2d7ff9;stroke-width:3px;stroke-dasharray:none}
  .t-rw.ghost{opacity:.65;pointer-events:none}
  .t-rw.ro{pointer-events:none;fill:none}
  .t-rwl{fill:#2a6fb0;font-weight:600;pointer-events:none;paint-order:stroke;stroke:light-dark(#fff,#1d1f22);stroke-width:3px}
  `;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------- Pagalbinės ---------- */
  const site = (p) => (p.site = p.site || {});
  const topLevel = (p) => { const g = N.groundLevels(p); return g.length ? g[g.length - 1] : 0; };
  const onRoof = (p, x, y) => N.levelPolys(p, topLevel(p)).some((q) => G.inPoly([x, y], q));
  /** Paspaudimas ant karnizo ar sienos linijos (iki nuosvyros pločio + 30 cm už aukšto kontūro) – irgi ant stogo: grąžina tašką, perkeltą 5 cm į kontūro vidų; kitaip null. */
  const roofPoint = (p, w) => {
    if (onRoof(p, w[0], w[1])) return w;
    const polys = N.levelPolys(p, topLevel(p)), max = (+(p.roof || {}).overhang || 0) + 30;
    let best = null;
    polys.forEach((q) => q.forEach((a, i) => { const b = q[(i + 1) % q.length], pr = G.proj(a, b, w); if (pr.d <= max && (!best || pr.d < best.d)) best = { d: pr.d, p: pr.q, a, b }; }));
    if (!best) return null;
    const dx = best.b[0] - best.a[0], dy = best.b[1] - best.a[1], L = Math.hypot(dx, dy) || 1;
    for (const k of [1, -1]) { const c = [best.p[0] - (dy / L) * 5 * k, best.p[1] + (dx / L) * 5 * k]; if (polys.some((q) => G.inPoly(c, q))) return c; }
    return null;
  };
  const hasBasement = (p) => p.levels.some((l) => l.idx < 0 && N.levelPolys(p, l.idx).length);
  const isFlatRoof = (p) => !!(N.ROOF_TYPES[(p.roof || {}).type] || {}).flat;
  const rwDefault = (p) => (isFlatRoof(p) ? 'dome-100' : 'sky-78x118');
  const rwOk = (p, key) => { const d = N.ROOF_WIN[key]; return !!d && N.roofWinAllowed(p, d.kind); };
  const ensureIds = (p) => (site(p).points || []).forEach((q) => { if (!q.id) q.id = N.uid('e'); });
  const fmtM = (z) => T.fmtZ(z) + ' m';

  /** Rūsio išėjimas: lauko durys (ir langas) į žemos pusės rūsio sieną, jei jų dar nėra. Grąžina pridėtų angų skaičių. */
  function addWalkoutOpenings(p) {
    const I = T.info(p);
    if (I.zb == null || !I.lowSide || !I.rect) return 0;
    const lv = Math.min(...I.basements);
    const g = N.levelGeom(p, lv);
    const low = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] }[I.lowSide];
    const c = [(I.rect.x0 + I.rect.x1) / 2, (I.rect.y0 + I.rect.y1) / 2];
    let best = null;
    g.walls.filter((w) => w.ext).forEach((w) => {
      const L = G.dist(w.a, w.b); if (L < 150) return;
      const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L];
      let n = [-u[1], u[0]];
      const m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
      if ((m[0] - c[0]) * n[0] + (m[1] - c[1]) * n[1] < 0) n = [-n[0], -n[1]];
      if (n[0] * low[0] + n[1] * low[1] > 0.9 && (!best || L > best.L)) best = { w, L, u, n, m };
    });
    if (!best) return 0;
    const onWall = (o) => G.proj(best.w.a, best.w.b, [o.x, o.y]).d < (best.w.t || 30);
    const ops = p.openings.filter((o) => o.level === lv && onWall(o));
    let added = 0;
    if (!ops.some((o) => o.kind === 'door' && (N.DOOR_TYPES[o.type] || {}).ext)) {
      const t = N.DOOR_TYPES['ext-glass'] ? 'ext-glass' : 'ext-classic', dt = N.DOOR_TYPES[t];
      const at = [best.m[0] - best.u[0] * Math.min(best.L / 4, 150), best.m[1] - best.u[1] * Math.min(best.L / 4, 150)];
      const n0 = [-best.u[1], best.u[0]];
      const inside = [at[0] - best.n[0] * 50, at[1] - best.n[1] * 50];
      p.openings.push({ id: N.uid('o'), level: lv, kind: 'door', type: t, x: Math.round(at[0]), y: Math.round(at[1]), w: Math.min(dt.w, best.L - 40), h: dt.h, sill: 0, hinge: 'l', flip: (inside[0] - at[0]) * n0[0] + (inside[1] - at[1]) * n0[1] < 0, color: '#2f3338', handle: 'lever', auto: 'walkout' });
      added++;
    }
    if (best.L > 450 && !ops.some((o) => o.kind === 'window')) {
      const pr = N.WIN_PRESETS[1];
      const at = [best.m[0] + best.u[0] * Math.min(best.L / 4, 170), best.m[1] + best.u[1] * Math.min(best.L / 4, 170)];
      p.openings.push({ id: N.uid('o'), level: lv, kind: 'window', x: Math.round(at[0]), y: Math.round(at[1]), w: pr.w, h: pr.h, sill: pr.sill, style: pr.style, frame: 'pvc', auto: 'walkout' });
      added++;
    }
    return added;
  }
  N.addWalkoutOpenings = addWalkoutOpenings;
  /** Išjungus rūsio išėjimą – pašalina tik automatiškai pridėtas angas (o.auto === 'walkout'). */
  function removeWalkoutOpenings(p) {
    const n0 = p.openings.length;
    p.openings = p.openings.filter((o) => o.auto !== 'walkout');
    return n0 - p.openings.length;
  }
  N.removeWalkoutOpenings = removeWalkoutOpenings;

  /* ---------- App: modelio veiksmai ---------- */
  A.rwPreset = null;
  A.curRwPreset = function () {
    const p = this.p;
    if (!this.rwPreset || !rwOk(p, this.rwPreset)) this.rwPreset = rwDefault(p);
    return this.rwPreset;
  };
  A.placeSite = function (t, w) {
    const p = this.p;
    if (this.locked) return this.lockedToast();
    if (t === 'epoint') {
      const S = T.siteOf(p);
      if (w[0] < S.x || w[0] > S.x + S.w || w[1] < S.y || w[1] > S.y + S.d) { this.toast('Aukščio taškas turi būti sklype.'); return; }
      const x = Math.round(w[0]), y = Math.round(w[1]);
      if (T.gridInfo(p)) { // tikslus režimas: naujų taškų nededame – pasirenkamas artimiausias tinklelio mazgas
        const near = (site(p).points || []).reduce((b, q) => (Math.hypot(q.x - x, q.y - y) < b.d ? { q, d: Math.hypot(q.x - x, q.y - y) } : b), { q: null, d: Infinity }).q;
        if (near) this.select({ kind: 'epoint', id: near.id });
        return;
      }
      const pt = { id: N.uid('e'), x, y, z: Math.round(T.natural(p, x, y) / 5) * 5 };
      (site(p).points = site(p).points || []).push(pt);
      markCustom(p);
      this.commit();
      this.select({ kind: 'epoint', id: pt.id });
      return;
    }
    if (t === 'roofwin') {
      const key = this.curRwPreset(), d = N.ROOF_WIN[key];
      if (!N.roofWinAllowed(p, d.kind)) { this.toast(d.kind === 'flat-dome' ? 'Kupolą galima dėti tik ant plokščio stogo.' : 'Stoglangiai ir frontonėliai dedami ant šlaitinio stogo.'); return; }
      const at = roofPoint(p, w);
      if (!at) { this.toast('Spustelėkite ant namo stogo – viršutinio aukšto ribose.'); return; }
      const o = { id: N.uid('w'), x: Math.round(at[0]), y: Math.round(at[1]), preset: key, kind: d.kind, w: d.w };
      if (d.h) o.h = d.h;
      const R = p.roof;
      (R.windows = Array.isArray(R.windows) ? R.windows : []).push(o);
      this.commit();
      this.select({ kind: 'roofwin', id: o.id });
    }
  };
  /** Šablonas (flat, slope, hill, bowl, terraces – su dz ir kryptimi; senieji street, yard, slope10, slope20 – be jų). */
  /** Šablono pavadinime „… ant šlaito …“ – reljefas pagal pavadinimą (kritika S15): šlaitas leidžiasi į garažo vartų pusę („garažas viršuje“ – atvirkščiai), kitaip – į pietus. Garažo jungtis su įvažiavimu (S10). */
  wrap(A, 'newFromTemplate', function (orig, id, opt) {
    const r = orig.call(this, id, opt), p = this.p;
    try {
      const t = (N.TEMPLATES || []).find((x) => x.id === id) || (N.TplPlus && N.TplPlus.find(id));
      if (p && t && /ant šlaito|šlaito (namas|vila)/i.test(t.name || '') && (!site(p).slope || site(p).slope === 'flat')) {
        let deg = 180; const gd = N.Core.site.garageDoors(p)[0];
        if (gd) { deg = (Math.atan2(gd.n[0], -gd.n[1]) * 180) / Math.PI; if (/viršuje/i.test(t.name + ' ' + (t.desc || ''))) deg += 180; }
        deg = ((Math.round(deg / 45) * 45) % 360 + 360) % 360;
        this.applySlope('slope', { dz: 150, dir: deg });
        p._rev = (p._rev || 0) + 1;
      }
      if (p && N.Core.site.garageLinkApply(p)) this.commit && this.commit();
    } catch (e) { console.error('šablono reljefas / garažo jungtis', e); }
    return r;
  });
  A.applySlope = function (key, opts) {
    const p = this.p, s = site(p), D = N.RELIEF[key];
    s.slope = key; delete s.grid;
    if (D && key !== 'flat') {
      const prev = s.relief || {};
      s.relief = { key, dz: opts && opts.dz != null ? opts.dz : D.dz };
      if (D.dir) s.relief.dir = opts && opts.dir != null ? opts.dir : prev.dir != null ? prev.dir : D.dir0;
    } else delete s.relief;
    s.points = T.presetPoints(p, key, s.relief || {});
    if (key === 'flat') s.walkout = false;
  };
  /** Rankinis taškų keitimas: šablonas nebegalioja. */
  const markCustom = (p) => { site(p).slope = 'custom'; delete site(p).relief; };

  /* ---------- App: pasirinkimas ---------- */
  wrap(A, 'selObj', function (orig) {
    const s = this.sel;
    if (s && s.kind === 'roofwin') return N.roofWindows(this.p).find((q) => q.id === s.id) || null;
    if (s && s.kind === 'epoint') return (site(this.p).points || []).find((q) => q.id === s.id) || null;
    return orig.call(this);
  });
  wrap(A, 'deleteSel', function (orig) {
    const s = this.sel;
    if (!s || !KINDS[s.kind]) return orig.call(this);
    if (this.locked) return this.lockedToast();
    const p = this.p;
    if (s.kind === 'epoint' && ((site(p).points || []).find((q) => q.id === s.id) || {}).src === 'grid') return this.toast('Tinklelio taško ištrinti negalima – pakeiskite tinklelio žingsnį arba pasirinkite reljefo šabloną.');
    if (s.kind === 'roofwin') p.roof.windows = N.roofWindows(p).filter((q) => q.id !== s.id);
    else { site(p).points = (site(p).points || []).filter((q) => q.id !== s.id); markCustom(p); }
    this.sel = null;
    this.commit();
  });
  wrap(A, 'duplicateSel', function (orig) {
    const s = this.sel;
    if (!s || s.kind !== 'roofwin') return orig.call(this);
    const o = this.selObj();
    if (!o) return;
    const dir = N.roofSlopeDir(this.p, o.x, o.y);
    const ax = dir ? [-dir[1], dir[0]] : [1, 0];
    const c = Object.assign({}, o, { id: N.uid('w'), x: Math.round(o.x + ax[0] * ((o.w || 100) + 60)), y: Math.round(o.y + ax[1] * ((o.w || 100) + 60)) });
    this.p.roof.windows.push(c);
    this.commit();
    this.select({ kind: 'roofwin', id: c.id });
  });

  /* ---------- App: skydelis ---------- */
  function rwStatus(p, o) {
    const fit = N.getRoofPlanes(p);
    if (!N.roofWinAllowed(p, (N.ROOF_WIN[o.preset] || {}).kind)) return { bad: true, txt: isFlatRoof(p) ? 'Ant plokščio stogo tinka tik kupolas. Šis langas neįskaičiuotas.' : 'Kupolas tinka tik plokščiam stogui. Šis langas neįskaičiuotas.' };
    if (!fit) return { bad: false, txt: '' };
    if (fit.fits && fit.fits[o.id]) return { bad: false, txt: 'Įstatytas į stogą.' };
    return { bad: true, txt: 'Netelpa šioje vietoje (per arti krašto, kraigo ar kito lango). Patraukite jį.' };
  }
  function presetChips(p, cur, attr) {
    return '<div class="list">' + Object.entries(N.ROOF_WIN).filter(([, d]) => N.roofWinAllowed(p, d.kind)).map(([k, d]) =>
      `<button class="${cur === k ? 'on' : ''}" data-${attr}="${k}"><b style="font-weight:500">${esc(d.name)}</b><span>${d.kind === 'dormer' ? 'plotis ' + d.w + ' cm' : d.w + ' × ' + d.h + ' cm'}</span></button>`).join('') + '</div>';
  }
  function panelRoofWin(app, o) {
    const p = app.p, d = N.ROOF_WIN[o.preset] || {}, s = rwStatus(p, o);
    const kindName = { skylight: 'Stoglangis', dormer: 'Frontonėlis', 'flat-dome': 'Plokščio stogo stoglangis' }[d.kind] || 'Stogo langas';
    let h = `<div><h2>${esc(kindName)}</h2><h3>${esc(d.name || '')}</h3>`;
    h += `<p class="mu">${d.kind === 'dormer' ? 'Plotis ' + d.w + ' cm, su langu, sienele ir stogeliu.' : 'Dydis ' + d.w + ' × ' + d.h + ' cm' + (d.kind === 'skylight' ? ', su šviesos šachta į kambario lubas.' : ', su pakėlimo rėmu.')}</p>`;
    if (s.txt) h += `<div class="${s.bad ? 'warn' : 'note'}">${esc(s.txt)}</div>`;
    h += '</div>';
    h += `<div><h2>Keisti tipą</h2>${presetChips(p, o.preset, 'rwset')}</div>`;
    h += `<div class="row"><button class="btn" data-act="dup">Kopijuoti šalia</button><button class="btn danger" data-act="del">Ištrinti</button></div>`;
    h += `<p class="mu">Vilkite stoglangį plane, kad perkeltumėte. Delete – ištrinti.</p>`;
    return h;
  }
  function panelPoint(app, o) {
    const p = app.p;
    const nat = T.ground(p, o.x, o.y), nat0 = T.natural(p, o.x, o.y);
    let h = `<div><h2>Aukščio taškas</h2><h3>${esc(fmtM(o.z))}</h3>`;
    h += `<label class="f">Žemės aukštis, m (±0,00 – 1 aukšto grindys)<input id="f-epz" type="number" step="0.05" min="-20" max="20" value="${(o.z / 100).toFixed(2)}"></label>`;
    h += `<div class="chips">${[-50, -10, 10, 50].map((d) => `<button class="chip" data-epdz="${d}">${d > 0 ? '+' : '−'}${Math.abs(d)} cm</button>`).join('')}</div>`;
    if (Math.abs(nat - nat0) > 4) h += `<p class="mu">Po žemės darbų čia bus ${esc(fmtM(nat))}.</p>`;
    if (o.src === 'grid') return h + `</div><p class="mu">Tinklelio taškas: keičiamas tik aukštis. Tarp taškų žemė išlyginama tolygiai, plane rodomos horizontalės.</p>`;
    h += `</div><div class="row"><button class="btn danger" data-act="del">Ištrinti tašką</button></div>`;
    h += `<p class="mu">Taškus galima tempti. Tarp taškų žemė išlyginama tolygiai, plane rodomos horizontalės.</p>`;
    return h;
  }
  wrap(A, 'panelSel', function (orig) {
    const s = this.sel;
    if (s && KINDS[s.kind]) {
      const o = this.selObj();
      if (!o) { this.sel = null; return this.panelExt(); }
      return s.kind === 'roofwin' ? panelRoofWin(this, o) : panelPoint(this, o);
    }
    return orig.call(this);
  });
  function toolPanel(app, t) {
    const p = app.p;
    let h = `<div><h2>Įrankis</h2><h3>${t === 'roofwin' ? 'Stoglangis' : 'Aukščio taškas'}</h3><p class="mu">${t === 'roofwin' ? 'Spustelėkite ant stogo. Stoglangis pats prisitaiko prie šlaito, o kambaryje po juo atsiranda šviesos šachta.' : 'Spustelėkite sklype. Taškas gauna esamą žemės aukštį – pakeiskite jį dešinėje.'}</p></div>`;
    if (t === 'roofwin') {
      const anyOk = Object.values(N.ROOF_WIN).some((d) => N.roofWinAllowed(p, d.kind));
      if (!anyOk) h += `<div class="warn">Šiam stogui stogo langų parinkti negalima. Pakeiskite stogo tipą.</div>`;
      else h += `<div><h2>Tipas</h2>${presetChips(p, app.curRwPreset(), 'rwpre')}${N.Isore && N.Isore.windows && N.Isore.windows.widthField ? N.Isore.windows.widthField(p, app.curRwPreset()) : ''}<p class="mu">${isFlatRoof(p) ? 'Plokščiam stogui – kupoliniai stoglangiai.' : 'Stoglangiai – VELUX tipo dydžiai; frontonėlis – langas su savo stogeliu.'}</p></div>`;
    } else h += presetBlock(app);
    h += `<div class="row"><button class="btn" data-act="tool-select">Baigti (Esc)</button></div>`;
    return h;
  }
  /* Reljefo šablonai paveikslėliais: skerspjūvis (žemė žalia, namas – langelis ant −0,45 lygio). */
  const RL_SVG = {
    flat: 'M0 38H96V56H0Z',
    slope: 'M0 22L96 54V56H0Z',
    hill: 'M0 50C20 50 28 36 48 36S76 50 96 50V56H0Z',
    bowl: 'M0 26C20 26 28 44 48 44S76 26 96 26V56H0Z',
    terraces: 'M0 20H24V30H44V40H64V50H96V56H0Z',
  };
  const RL_HOUSE = { flat: 38, slope: 36, hill: 36, bowl: 44, terraces: 40 };
  function reliefSvg(k) {
    const hy = RL_HOUSE[k], hx = k === 'terraces' ? 44 : 38;
    return `<svg viewBox="0 0 96 56" aria-hidden="true"><path d="${RL_SVG[k]}" fill="#8dbb6a" stroke="#4f7a3a" stroke-width="1.6" stroke-linejoin="round"/><rect x="${hx}" y="${hy - 11}" width="16" height="11" fill="#f4efe6" stroke="#6b5f4a" stroke-width="1.2"/><path d="M${hx - 2} ${hy - 11}L${hx + 8} ${hy - 18}L${hx + 18} ${hy - 11}Z" fill="#4a4f57"/></svg>`;
  }
  const RL_DIRS = [315, 0, 45, 270, null, 90, 225, 180, 135];
  const RL_ARROW = { 0: '↑', 45: '↗', 90: '→', 135: '↘', 180: '↓', 225: '↙', 270: '←', 315: '↖' };
  function presetChips2(app) {
    const p = app.p, s = site(p), R = s.relief;
    const cur = R ? R.key : s.points && s.points.length ? s.slope || 'custom' : 'flat';
    const D = N.RELIEF[cur];
    let h = `<div class="rl-grid">${Object.entries(N.RELIEF).map(([k, v]) => `<button class="rl-card${cur === k ? ' on' : ''}" data-sslope="${k}" aria-label="Reljefas: ${esc(v.name)}">${reliefSvg(k)}<span>${esc(v.name)}</span></button>`).join('')}</div>`;
    if (R && D && cur !== 'flat') {
      h += `<div class="rl-row"><label for="f-rdz" style="min-width:96px">Aukščių skirtumas</label><input type="range" id="f-rdz" min="0" max="400" step="10" value="${R.dz}" aria-label="Aukščių skirtumas, cm"><input type="number" id="f-rdzn" min="0" max="6" step="0.1" value="${(R.dz / 100).toFixed(1)}" aria-label="Aukščių skirtumas, m"><span>m</span></div>`;
      if (D.dir) {
        const ok = (d) => d != null && (D.dir === 8 || d % 90 === 0);
        h += `<div style="margin-top:8px"><span class="mu">Žemė leidžiasi į (plano kryptimi):</span><div class="rl-dirs">${RL_DIRS.map((d) => d == null ? '<span></span>' : `<button data-rdir="${d}" class="${+R.dir === d ? 'on' : ''}"${ok(d) ? '' : ' disabled'} aria-label="Kryptis ${RL_ARROW[d]}">${RL_ARROW[d]}</button>`).join('')}</div></div>`;
      } else h += `<p class="mu">${cur === 'hill' ? 'Namas stovi kalvos viršūnėje, žemė leidžiasi į visas puses.' : 'Namas stovi dauboje, žemė kyla į visas puses.'}</p>`;
    } else if (cur !== 'flat' && !N.RELIEF[cur]) {
      h += cur === 'survey' ? '<p class="mu">Reljefas iš geodezinės nuotraukos.</p>' : `<p class="mu">${N.SLOPE_PRESETS[cur] ? 'Senas šablonas „' + esc(N.SLOPE_PRESETS[cur].name) + '“.' : 'Reljefas pakeistas rankiniu būdu (aukščio taškais).'} Pasirinkite šabloną, kad pakeistumėte iš naujo.</p>`;
    }
    return h;
  }
  function applyPrep(app, id) {
    if (app.locked) return app.lockedToast();
    const p = app.p, R = T.prepOptions(p), o = R && R.options.find((x) => x.id === id);
    if (!o) return;
    p.exterior = p.exterior || {};
    p.exterior.foundation = o.apply.foundation; site(p).talus = o.apply.talus; site(p).prep = id;
    app.commit();
  }
  /** Tinklelio sukūrimas žingsniu step (cm); pradinės reikšmės – iš dabartinio paviršiaus. */
  function buildGrid(app, step) {
    if (app.locked) return app.lockedToast();
    const p = app.p;
    if (!isFinite(step) || step < 100 || step > 2000) return app.toast('Tinklelio žingsnis – nuo 1 iki 20 m.');
    step = Math.round(step / 100) * 100;
    const pts = T.gridPoints(p, step);
    if (!pts) return app.toast(`Per tankus tinklelis (daugiau nei ${T.GRID_MAX} taškų) – pasirinkite didesnį žingsnį.`);
    const s = site(p);
    s.points = pts; s.grid = { step }; s.slope = 'custom'; delete s.relief;
    app.commit();
  }
  function gridBlock(app) {
    const p = app.p, s = site(p), G0 = T.gridInfo(p), step = s.grid && G0 ? s.grid.step : null;
    let h = `<h2 style="margin-top:14px">Tikslus režimas</h2><p class="mu">Tinklelis su taškų aukščiais: įveskite kiekvieno taško aukštį (matininko nuotrauka, GPS, rulete išmatuota). Žingsnis 1–20 m.</p>`;
    h += `<div class="chips">${[1, 2, 5, 10, 20].map((m) => `<button class="chip${step === m * 100 ? ' on' : ''}" data-gstep="${m}">${m} m</button>`).join('')}</div>`;
    h += `<label class="f">Žingsnis, m<input id="f-gstep" type="number" min="1" max="20" step="1" value="${step ? step / 100 : ''}" placeholder="pvz. 5"></label>`;
    if (!G0 || !step) return h;
    h += `<p class="mu">${G0.nx} × ${G0.ny} = ${G0.nx * G0.ny} taškų. Aukščiai – m nuo 1 aukšto grindų (±0,00); lygi žemė −0,45.</p>`;
    if (G0.nx * G0.ny <= 300) {
      const S = T.siteOf(p), at = {};
      (s.points || []).forEach((q) => { at[Math.round(q.x) + ',' + Math.round(q.y)] = q; });
      h += `<div class="gd-wrap"><table class="gd-tbl" role="grid" aria-label="Aukščių tinklelis"><tr><th>y \\ x, m</th>${G0.xs.map((x) => `<th>${N.fmtN((x - S.x) / 100, 0)}</th>`).join('')}</tr>`;
      G0.ys.forEach((y) => { h += `<tr><th>${N.fmtN((y - S.y) / 100, 0)}</th>` + G0.xs.map((x) => { const q = at[x + ',' + y]; return `<td><input id="f-gz-${q.id}" type="number" step="0.05" value="${(q.z / 100).toFixed(2)}" aria-label="Aukštis x ${N.fmtN((x - S.x) / 100, 0)} m, y ${N.fmtN((y - S.y) / 100, 0)} m"></td>`; }).join('') + '</tr>'; });
      h += `</table></div>`;
    } else h += `<p class="mu">Tinklelis per tankus lentelei – spustelėkite tašką plane ir keiskite jo aukštį skydelyje.</p>`;
    h += `<div class="row"><button class="btn" data-gclear="1">Išvalyti tinklelį</button></div>`;
    return h;
  }
  /** Reljefo kainos pokytis: projekto sąmata (N.Core.derive) su dabartiniu reljefu − ta pati su lygiu sklypu (žemės darbai, atraminės sienutės, pamatų gilinimas). € arba null. */
  const relCost = new WeakMap();
  function reliefDelta(p) {
    const c = relCost.get(p);
    if (c && c.rev === p._rev) return c.v;
    let v = null;
    try {
      const flat = T.isFlat(p) || !((p.site || {}).points || []).length;
      if (flat) v = 0;
      else {
        const q = JSON.parse(JSON.stringify(p)), s = q.site = q.site || {};
        s.points = []; s.slope = 'flat'; delete s.relief; delete s.grid; s.walkout = false; q._rev = (p._rev || 0) + 0.5;
        v = Math.round(N.Core.derive(p).cost.total - N.Core.derive(q).cost.total);
      }
    } catch (e) { v = null; }
    relCost.set(p, { rev: p._rev, v });
    return v;
  }
  const eurS = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + (N.fmtN ? N.fmtN(Math.abs(v), 0) : Math.abs(v)) + ' €';
  T.reliefDelta = reliefDelta;
  /** Pasirinkus reljefą – 3D kamera arčiau namo iš šono, kad matytųsi pakilimas (statmenai nuolydžio krypčiai, žemai). */
  function focusRelief(app) {
    const v = app.v3, p = app.p;
    if (!v || !v.orbit || v.mode !== 'orbit') return false;
    const r = T.houseRect(p);
    if (!r) return false;
    const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, k = 500;
    const gx = (T.ground(p, cx + k, cy) - T.ground(p, cx - k, cy)) / (2 * k), gy = (T.ground(p, cx, cy + k) - T.ground(p, cx, cy - k)) / (2 * k), mag = Math.hypot(gx, gy);
    if (mag < 0.004) return false;
    let ux = -gy / mag, uz = gx / mag;
    if (uz < 0 || (Math.abs(uz) < 1e-6 && ux < 0)) { ux = -ux; uz = -uz; }
    const o = v.orbit;
    o.target.set(cx / 100, T.ground(p, cx, cy) / 100 + 2.5, cy / 100);
    o.radius = Math.max(18, Math.max(r.x1 - r.x0, r.y1 - r.y0) / 100 * 2.1);
    o.theta = Math.atan2(ux, uz); o.phi = 1.1;
    if (v._applyOrbit) v._applyOrbit();
    v.dirty = true;
    return true;
  }
  T.focusRelief = focusRelief;
  function relief3dBlock(app) {
    const p = app.p, s = site(p), I = T.info(p);
    if (I.flat && !I.zones.length && I.zb == null && !(I.ramps || []).length) return '';
    const d = reliefDelta(p);
    let h = `<div class="relief3d"><label class="f"><span><input type="checkbox" id="f-hviz" ${s.heightViz ? 'checked' : ''}> Rodyti aukščio spalvas ir horizontales 3D</span></label>`;
    if (d != null && d !== 0) h += `<p class="rl-cost"><b>${eurS(d)}</b> žemės darbai <span class="mu">(palyginti su lygiu sklypu: iškasa, užpylimas, sienutės, pamatų gilinimas)</span></p>`;
    return h + '</div>';
  }
  const presetBlock = (app) => `<div><h2>Reljefo šablonas</h2>${presetChips2(app)}</div>`;
  function sitePanel(app) {
    const p = app.p, s = site(p), R = p.roof;
    const wins = N.roofWindows(p);
    let h = `<div><h2>Stogo langai</h2>`;
    if (wins.length) {
      h += '<div class="list">' + wins.map((o) => { const d = N.ROOF_WIN[o.preset] || {}; const st2 = rwStatus(p, o); return `<button data-srw="${o.id}"><b style="font-weight:500">${esc(d.name || 'Stogo langas')}</b><span${st2.bad ? ' style="color:#d33"' : ''}>${st2.bad ? 'netelpa' : d.kind === 'dormer' ? d.w + ' cm' : d.w + '×' + d.h}</span></button>`; }).join('') + '</div>';
    } else h += `<p class="mu">${isFlatRoof(p) ? 'Plokščiam stogui galima pridėti kupolinių stoglangių.' : 'Pridėkite stoglangių ar frontonėlį – palėpė bus šviesesnė.'}</p>`;
    h += `<div class="row"><button class="btn" data-act="tool-roofwin">Pridėti stogo langą</button></div></div>`;
    // reljefas
    const I = T.info(p);
    h += `<div><h2>Reljefas</h2>${presetChips2(app)}${relief3dBlock(app)}${gridBlock(app)}`;
    h += SL.html(app);
    h += `<h2 style="margin-top:12px">Gatvė</h2><div class="chips"><button class="chip${!s.street ? ' on' : ''}" data-sstreet="">Nerodyti</button>${Object.entries(N.STREET_SIDES).map(([k, v]) => `<button class="chip${s.street === k ? ' on' : ''}" data-sstreet="${k}">${esc(v)}</button>`).join('')}</div>`;
    h += `<label class="f"><span><input type="checkbox" id="f-snb" ${s.neighbors ? 'checked' : ''}> Rodyti kaimyninius namus</span></label>`;
    if (!I.flat) { // įkasti namą į šlaitą: gruntas remiasi į namo sieną (kritika 31 a)
      const em = T.embedInfo ? T.embedInfo(p) : null;
      h += `<label class="f"><span><input type="checkbox" id="f-sembed" ${s.embed ? 'checked' : ''}> Namas įkastas į šlaitą (gruntas prie sienos, be aikštelės ir atraminės sienelės)</span></label>`;
      if (s.embed) h += em ? `<p class="mu">Įkasta ${em.sides.map((k) => ({ S: 'apatinė', N: 'viršutinė', W: 'kairė', E: 'dešinė' }[k])).join(', ')} pusė: siena ${N.fmtN(em.L, 1)} m, grunto aukštis prie sienos vid. ${N.fmtN(em.hAvg / 100, 2)} m, didžiausias ${N.fmtN(em.hMax / 100, 2)} m. Namo siena dirba kaip atraminė – reikia hidroizoliacijos, drenažo ir konstrukcinio skaičiavimo (prielaida – tikslinama); kainoje – kaip atraminė siena (PAM-08).</p>` : '<p class="mu">Šlaitas šiame name pakankamai žemas – nė viena pusė neįkasta.</p>';
    }
    if (hasBasement(p)) h += `<label class="f"><span><input type="checkbox" id="f-swo" ${s.walkout ? 'checked' : ''} ${I.flat ? 'disabled' : ''}> Rūsio išėjimas į kiemą (žemoje pusėje)</span></label>${I.flat ? '<p class="mu">Išėjimui į kiemą reikia nuolydžio – pasirinkite šlaito šabloną.</p>' : ''}`;
    if (!I.flat || I.zb != null || I.zones.length) {
      const ew = T.earthworks(p), rw = T.retainingWalls(p);
      const rwl = rw.reduce((a, w) => a + G.dist(w.a, w.b), 0) / 100;
      const c = T.contours(p);
      const eC = ew.cutAll != null ? ew.cutAll : ew.cut, eF = ew.fillAll != null ? ew.fillAll : ew.fill; // su žeme po namu (TK-262)
      const big = eC >= 0.5 || eF >= 0.5;
      h += `<div class="kpi" style="margin-top:10px">${big ? `<div><b>${f1(eC)} m³</b><span>iškasa</span></div><div><b>${f1(eF)} m³</b><span>užpylimas</span></div>` : ''}${rwl > 0.4 ? `<div><b>${f1(rwl)} m</b><span>atraminės sienutės</span></div>` : ''}${c.step ? `<div><b>${f1((c.zmax - c.zmin) / 100)} m</b><span>aukščių skirtumas sklype</span></div>` : ''}</div>`;
      if (!big) h += '<p class="mu">Nuolydis nedidelis – aikštelės lyginti beveik nereikia, žemoje pusėje tik aukštesnis cokolis.</p>';
      const fnd = (p.exterior || {}).foundation || 'PAM-01';
      const tip = hasBasement(p) ? (s.walkout ? 'Rūsys atidengtas žemoje pusėje – jį galima naudoti kaip pilną aukštą su langais ir durimis.' : 'Rūsys įkastas; žemoje pusėje matosi aukštesnis cokolis.')
        : fnd === 'PAM-03' ? 'Poliai: žemė po namu nekeičiama, mažiausiai žemės darbų šlaite.'
        : fnd === 'PAM-02' ? 'Plokštė šlaite: aikštelė išlyginama, žemoje pusėje reikia daugiau užpylimo.'
        : 'Juostiniai pamatai: žemoje pusėje cokolis aukštesnis (cokolinis aukštas).';
      h += `<p class="mu">${tip}${c.step ? ` Horizontalės kas ${c.step} cm.` : ''}</p>`;
    }
    h += prepBlock(p);
    h += gapBlock(p);
    h += formingBlock(p);
    h += `<div class="row"><button class="btn" data-act="tool-epoint">Aukščio taškas</button></div></div>`;
    return h;
  }

  /* ---------- KIEMAS SKAIČIAIS („Aruodo kopija“): tvora, vartai, takai, automobilių aikštelė – matmenys m nuo kairio sklypo kampo žiūrint iš gatvės ---------- */
  const YD_DEF = { street: 'S', fence: { family: 'fence-panel', h: 1.5, step: 2.5 }, gate: { at: 4, w: 4 }, wicket: { at: 1.2, w: 1 }, parking: { at: 6.5, setback: 0.5, w: 5, d: 6, spots: 2 }, paths: [{ name: 'Takas nuo vartų', from: 'gate', to: 'door', w: 1.2 }], pathWicket: true };
  function yardSpecFromForm(root) {
    const g = (k) => { const el = root.querySelector('#yd-' + k); return el ? el.value : ''; }, n = (k) => (g(k) === '' ? null : +String(g(k)).replace(',', '.'));
    const spec = { street: g('street') || 'S', fence: { family: g('fence') || 'fence-panel', h: n('fh'), step: n('fstep') }, paths: [] };
    if (n('gat') != null) spec.gate = { at: n('gat'), w: n('gw') || 4 };
    if (n('wat') != null && (n('ww') || 0) > 0) spec.wicket = { at: n('wat'), w: n('ww') };
    if ((n('pw') || 0) > 0 && (n('pd') || 0) > 0) spec.parking = { at: n('pat') || 0, setback: n('pset') || 0, w: n('pw'), d: n('pd'), spots: n('pn') || undefined };
    const pw = n('pathw') || 0;
    if (pw > 0) { if (root.querySelector('#yd-pg') && root.querySelector('#yd-pg').checked) spec.paths.push({ name: 'Takas nuo vartų', from: 'gate', to: 'door', w: pw }); if (spec.wicket && root.querySelector('#yd-pwk') && root.querySelector('#yd-pwk').checked) spec.paths.push({ name: 'Takas nuo vartelių', from: 'wicket', to: 'door', w: pw }); }
    return spec;
  }
  function yardPanel(app) {
    const p = app.p, s = p.site || {}, S = N.Core.site, cur = (S.yardSpecOf && S.yardSpecOf(p)) || null, sp = Object.assign({}, YD_DEF, cur || {});
    const F = S.streetFrame ? S.streetFrame(p, sp.street || s.street || 'S') : null, W = F ? (F.W / 100).toFixed(1) : '–';
    const v = (x, d) => (x != null && isFinite(x) ? x : d), fen = sp.fence || YD_DEF.fence, gt = sp.gate || YD_DEF.gate, wk = sp.wicket || YD_DEF.wicket, pk = sp.parking || YD_DEF.parking;
    const pth = (sp.paths && sp.paths[0]) || YD_DEF.paths[0];
    const inp = (id, lab, val, st) => `<label class="f">${lab}<input type="number" step="${st || 0.1}" id="yd-${id}" value="${val == null ? '' : val}"></label>`;
    const sides = [['S', 'Pietų'], ['N', 'Šiaurės'], ['E', 'Rytų'], ['W', 'Vakarų']];
    return `<div class="yard-nums"><h2>Sklypo kiemas pagal matmenis</h2><p class="mu">Matmenys metrais nuo kairio sklypo kampo žiūrint iš gatvės. Gatvės riba: ${W} m. Taip galima atkartoti tikro sklypo kiemą.</p>
      <label class="f">Gatvės pusė<select id="yd-street">${sides.map(([k, nm]) => `<option value="${k}" ${(sp.street || s.street || 'S') === k ? 'selected' : ''}>${nm}</option>`).join('')}</select></label>
      <label class="f">Tvora<select id="yd-fence">${Object.entries(N.FENCES || {}).map(([k, o]) => `<option value="${k}" ${(fen.family || s.fence || 'fence-panel') === k ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select></label>
      <div class="row2">${inp('fh', 'Tvoros aukštis, m', v(fen.h, 1.5))}${inp('fstep', 'Stulpų žingsnis, m', v(fen.step, 2.5))}</div>
      <div class="row2">${inp('gat', 'Vartų vieta, m', v(gt.at, 4))}${inp('gw', 'Vartų plotis, m', v(gt.w, 4))}</div>
      <div class="row2">${inp('wat', 'Vartelių vieta, m', v(wk.at, 1.2))}${inp('ww', 'Vartelių plotis, m (0 – nėra)', cur && !cur.wicket ? 0 : v(wk.w, 1))}</div>
      <div class="row2">${inp('pat', 'Aikštelė: vieta, m', v(pk.at, 6.5))}${inp('pset', 'Atitraukimas nuo gatvės, m', v(pk.setback, 0.5))}</div>
      <div class="row2">${inp('pw', 'Aikštelės plotis, m (0 – nėra)', cur && !cur.parking ? 0 : v(pk.w, 5))}${inp('pd', 'Aikštelės gylis, m', v(pk.d, 6))}</div>
      ${inp('pn', 'Automobilių vietų', v(pk.spots, 2), 1)}
      ${inp('pathw', 'Tako plotis, m (0 – nėra)', cur && !(cur.paths || []).length ? 0 : v(pth.w, 1.2))}
      <label class="f"><input type="checkbox" id="yd-pg" ${!cur || (cur.paths || []).some((q) => q.from === 'gate') ? 'checked' : ''}> Takas nuo vartų iki durų</label>
      <label class="f"><input type="checkbox" id="yd-pwk" ${!cur || (cur.paths || []).some((q) => q.from === 'wicket') ? 'checked' : ''}> Takas nuo vartelių iki durų</label>
      <div class="row"><button class="btn" data-ydapply="1">Pritaikyti kiemą</button><button class="btn ghost" data-ydclear="1">Išvalyti</button></div>
      <label class="f">Matmenų JSON (kopijuoti / įklijuoti)<textarea id="yd-json" rows="4" style="width:100%;font:11px monospace">${cur ? esc(JSON.stringify(cur)) : ''}</textarea></label>
      <div class="row"><button class="btn ghost" data-ydjson="1">Pritaikyti iš JSON</button></div>
      <p class="mu" id="yd-msg">${cur ? 'Kiemas pritaikytas pagal matmenis.' : ''}</p></div>`;
  }
  /** „Kiemo detalės“ (nuogrinda, pašto dėžutė, konteineriai, vartų įranga, lietaus nuvedimas, šviestuvai, vejos kraštai, tvoros pamatėlis) – p.site.details; 3D + sąmata (core/site.js detailLines). */
  function detailsPanel(app) {
    const p = app.p, S = N.Core.site, c = S.detCfg(p), s = p.site || {};
    const cb = (id, lab, on) => `<label class="f"><input type="checkbox" id="dt-${id}" ${on ? 'checked' : ''}> ${lab}</label>`;
    return `<div class="det-nums"><h2>Sklypo kiemo detalės</h2><p class="mu">Visa, kas matoma kieme, patenka ir į sąmatą (kiekiai – pagal nupieštą geometriją).</p>
      <label class="f">Nuogrinda aplink namą<select id="dt-blind"><option value="">Nėra</option><option value="concrete" ${c.blind && c.blind.type === 'concrete' ? 'selected' : ''}>Betoninė juosta</option><option value="gravel" ${c.blind && c.blind.type === 'gravel' ? 'selected' : ''}>Žvyras su geotekstile</option><option value="paving" ${c.blind && c.blind.type === 'paving' ? 'selected' : ''}>Trinkelės</option></select></label>
      <label class="f">Nuogrindos plotis, cm<input type="number" id="dt-blindw" min="30" max="120" step="5" value="${c.blind ? c.blind.w : 60}"></label>
      ${cb('mailbox', 'Pašto dėžutė su domofono stulpeliu', c.mailbox)}${cb('gateHW', 'Vartų įranga (fotoelementai, signalinė lempa, kabelis)', c.gateHW)}
      <label class="f">Šiukšlių konteineriai (0 – nėra)<input type="number" id="dt-bins" min="0" max="4" step="1" value="${+c.bins || 0}"></label>
      ${cb('rainGround', 'Lietaus nuvedimas: smėlio gaudyklės, vamzdis, sugerties šuliniai', c.rainGround)}${cb('wallLamps', 'Sieniniai šviestuvai prie durų ir stulpelyje', c.wallLamps)}
      ${cb('edging', 'Vejos kraštai prie terasų, takų ir nuogrindos', c.edging)}${cb('poolTech', 'Baseino techninė dėžė', c.poolTech)}${cb('plinth', 'Tvoros betoninis pamatėlis (TVR-02)', !!s.fencePlinth)}
      <div class="row"><button class="btn" data-detapply="1">Pritaikyti detales</button></div></div>`;
  }
  N.DetailsPanel = detailsPanel;
  N.YardNums = { panel: yardPanel, fromForm: yardSpecFromForm, DEF: YD_DEF };

  wrap(A, 'panelExt', function (orig) {
    const t = this.plan.tool;
    if (KINDS[t]) return toolPanel(this, t);
    return orig.call(this) + sitePanel(this) + fenceProdPanel(this) + yardPanel(this) + detailsPanel(this);
  });
  /** Sklypo tvoros gaminys (išorės katalogas, X) – p.site.fenceProduct / fenceGateProduct; kaina – core/site.js (medžiaga + bazinis įrengimas). */
  function fenceProdPanel(app) {
    const s = app.p.site || {}, F = (N.FENCES || {})[s.fence], S2 = N.Site2D;
    if (!F || !F.price || s.fence === 'none' || /hedge/.test(F.style || '') || !S2 || !S2.fenceProdOptions) return '';
    const hm = (s.fenceH || 150) / 100;
    return `<div><h2>Tvoros gaminys</h2><label class="f">Gaminys (išorės katalogas)<select id="f-fprod"><option value="" ${!s.fenceProduct ? 'selected' : ''}>Standartinė tvora (bazinė kaina)</option>${S2.fenceProdOptions(S2.FENCE_K, s.fenceProduct, hm)}</select></label>
      <label class="f">Vartai<select id="f-fgate"><option value="">Standartiniai</option>${S2.fenceProdOptions(['gate-sliding', 'gate-swing'], s.fenceGateProduct, hm)}</select></label>
      <label class="f">Vartų tipas<select id="f-ftype"><option value="sliding" ${s.fenceGate !== 'swing' ? 'selected' : ''}>Stumdomi</option><option value="swing" ${s.fenceGate === 'swing' ? 'selected' : ''}>Varstomi (dviveriai)</option></select></label>
      <label class="f"><input type="checkbox" id="f-fauto" ${s.fenceAuto === false ? '' : 'checked'}> Vartų automatika (pultai, fotoelementai)</label></div>`;
  }

  wrap(A, 'setTool', function (orig, t, opt) {
    if (KINDS[t] && this.sel) { this.sel = null; if (this.v3) this.v3.select(null); this.renderMini(); }
    return orig.call(this, t, opt);
  });

  /* ---------- App: skydelio veiksmai ---------- */
  wrap(A, 'panelClick', function (orig, e) {
    const b = e.target.closest('button');
    const d = b ? b.dataset : {};
    const mine = d.detapply != null || d.ydapply != null || d.ydclear != null || d.ydjson != null || d.sslope != null || d.rdir != null || d.prep != null || d.gstep != null || d.gclear != null || d.sstreet != null || d.srw || d.rwpre || d.rwset || d.epdz;
    if (!mine) return orig.call(this, e);
    const p = this.p;
    if (d.srw) return this.select({ kind: 'roofwin', id: d.srw });
    if (d.rwpre) { this.rwPreset = d.rwpre; this.renderPanel(); this.plan.render(); return; }
    if (this.locked) return this.lockedToast();
    if (d.detapply != null) {
      const root = (b && b.closest('.det-nums')) || document, g = (id) => root.querySelector('#dt-' + id), s = site(p), bt = g('blind').value;
      s.details = { blind: bt ? { type: bt, w: Math.max(30, Math.min(120, +g('blindw').value || 60)) } : false, mailbox: g('mailbox').checked, gateHW: g('gateHW').checked, bins: Math.max(0, Math.min(4, Math.round(+g('bins').value || 0))), rainGround: g('rainGround').checked, wallLamps: g('wallLamps').checked, edging: g('edging').checked, poolTech: g('poolTech').checked };
      if (!s.details.bins) s.details.bins = 0;
      if (g('plinth').checked) s.fencePlinth = true; else delete s.fencePlinth;
      p._rev = (p._rev || 0) + 1; this.toast('Kiemo detalės pritaikytos.'); return this.commit();
    }
    if (d.ydapply != null || d.ydclear != null || d.ydjson != null) {
      const root = (b && b.closest('.yard-nums')) || document, S = N.Core.site; let rep;
      if (d.ydclear != null) { S.yardClear(p); delete site(p).yard; delete site(p).gate; delete site(p).gateW; delete site(p).wicket; p._rev = (p._rev || 0) + 1; this.toast('Kiemo matmenys išvalyti.'); return this.commit(); }
      let spec;
      if (d.ydjson != null) { try { spec = JSON.parse(root.querySelector('#yd-json').value); } catch (er) { this.toast('Netinkamas JSON.'); return; } } else spec = yardSpecFromForm(root);
      rep = S.yardApply(p, spec);
      this.toast(rep.ok ? 'Kiemas pritaikytas' + (rep.parking ? ': ' + rep.parking.spots + ' aut. vietos' : '') + (rep.paths ? ', takų ' + rep.paths : '') + (rep.warn.length ? '. ' + rep.warn.join('; ') : '.') : (rep.warn[0] || 'Nepavyko pritaikyti.'));
      return this.commit();
    }
    if (d.sslope != null) {
      this.applySlope(d.sslope); this.commit();
      const dl = reliefDelta(this.p), nm = (N.RELIEF[d.sslope] || {}).name || '';
      if (d.sslope !== 'flat') { try { focusRelief(this); } catch (e) { console.warn('focusRelief', e); } if (dl) this.toast(`${nm}: ${eurS(dl)} žemės darbai. Atšaukti – Ctrl+Z.`); }
      return;
    }
    if (d.prep != null) return applyPrep(this, d.prep);
    if (d.gstep != null) return buildGrid(this, +d.gstep * 100);
    if (d.gclear != null) { this.applySlope('flat'); return this.commit(); }
    if (d.rdir != null) { const R = site(p).relief; if (R) { R.dir = +d.rdir; site(p).points = T.presetPoints(p, R.key, R); } return this.commit(); }
    if (d.sstreet != null) {
      const s = site(p);
      s.street = d.sstreet || null;
      if (['street', 'yard', 'slope10', 'slope20'].includes(s.slope)) s.points = T.presetPoints(p, s.slope);
      return this.commit();
    }
    const o = this.selObj();
    if (!o) return;
    if (d.rwset) { const def = N.ROOF_WIN[d.rwset]; o.preset = d.rwset; o.kind = def.kind; o.w = def.w; if (def.h) o.h = def.h; else delete o.h; this.rwPreset = d.rwset; return this.commit(); }
    if (d.epdz) { o.z = Math.round(o.z + +d.epdz); markCustom(p); return this.commit(); }
  });
  wrap(A, 'panelInput', function (orig, e, live) {
    const el = e.target, id = el.id, p = this.p;
    if (id === 'f-ftype' || id === 'f-fauto') { // X: vartų tipas / automatika
      if (live) return;
      if (this.locked) return this.lockedToast();
      const s0 = site(p);
      if (id === 'f-ftype') { if (el.value === 'swing') s0.fenceGate = 'swing'; else delete s0.fenceGate; } else if (el.checked) delete s0.fenceAuto; else s0.fenceAuto = false;
      p._rev = (p._rev || 0) + 1;
      return this.commit();
    }
    if (id === 'f-fprod' || id === 'f-fgate') {
      if (live) return;
      if (this.locked) return this.lockedToast();
      const v = el.value, F = N.Core.site.fenceProd, s = site(p);
      if (id === 'f-fprod') { if (v) { s.fenceProduct = v; const r = F.row(v), hh = r && r.dims && r.dims.aukstis_mm; if (hh) s.fenceH = Math.max(60, Math.min(300, Math.round(hh / 10))); } else delete s.fenceProduct; }
      else if (v) s.fenceGateProduct = v; else delete s.fenceGateProduct;
      p._rev = (p._rev || 0) + 1;
      return this.commit();
    }
    if (id === 'f-hviz') { if (live) return; site(p).heightViz = !!el.checked; p._rev = (p._rev || 0) + 1; return this.commit(); }
    if (id !== 'f-snb' && id !== 'f-swo' && id !== 'f-epz' && id !== 'f-sgap' && id !== 'f-sembed') return orig.call(this, e, live);
    if (live && id === 'f-epz') return;
    if (this.locked) return this.lockedToast();
    if (id === 'f-sgap') { site(p).gapView = el.checked; return this.commit(); }
    if (id === 'f-sembed') { site(p).embed = el.checked; p._rev = (p._rev || 0) + 1; return this.commit(); }
    if (id === 'f-snb') { site(p).neighbors = el.checked; return this.commit(); }
    if (id === 'f-swo') {
      site(p).walkout = el.checked;
      if (el.checked) { p._rev = (p._rev || 0) + 1; this.toast(N.t ? N.t('Rūsio išėjimas įjungtas – žemoje pusėje žemė iškasta iki rūsio grindų. Lauko duris ir langus į rūsio sieną pridėkite patys (Durys / Langas).') : 'Rūsio išėjimas įjungtas – žemoje pusėje žemė iškasta iki rūsio grindų. Lauko duris ir langus į rūsio sieną pridėkite patys (Durys / Langas).'); } // Aruodas (08): neprašytų angų automatiškai nebededame (N.addWalkoutOpenings – lieka programai)
      else { const n = removeWalkoutOpenings(p); if (n) { if (this.sel && this.sel.kind === 'opening' && !p.openings.some((o) => o.id === this.sel.id)) this.sel = null; this.toast(n > 1 ? 'Pašalintos automatiškai pridėtos rūsio durys ir langas.' : 'Pašalinta automatiškai pridėta rūsio anga.'); } }
      return this.commit();
    }
    const o = this.selObj();
    const v = parseFloat(String(el.value).replace(',', '.'));
    if (o && isFinite(v)) { o.z = Math.round(Math.max(-2000, Math.min(2000, v * 100))); markCustom(p); this.commit(); }
  });

  /* 3D perskaičiavo stogo langų vietas → atnaujinti planą ir sąmatą. */
  const setRP = N.setRoofPlanes;
  N.setRoofPlanes = function (p, data) {
    setRP(p, data);
    if (A.p === p) {
      A._est = null; A._estRev = null;
      if (N.Shell && N.Shell._price) { N.Shell._price.key = null; if (N.Shell.renderPrice) N.Shell.renderPrice(); } // viršaus suma ir „Kaina dabar“ – kartu su sąmata (mansardose likdavo + 1 213 € už kiekvieną nuimtą stoglangį)
      if (A.plan && A.step === 'ext') {
        A.plan.renderSoon();
        clearTimeout(A._rwPanel);
        const ae = document.activeElement;
        const busy = ae && ae.closest && ae.closest('#pb') && /INPUT|SELECT|TEXTAREA/.test(ae.tagName);
        if (N.roofWindows(p).length && !busy && !KINDS[A.plan.tool] && (A.sel ? A.sel.kind === 'roofwin' : true)) A._rwPanel = setTimeout(() => A.renderPanel(), 30);
      }
    }
  };

  /* ---------- Planas ---------- */
  wrap(P2, 'hit', function (orig, e) {
    const el = e.target.closest && e.target.closest('[data-k]');
    if (el && (el.dataset.k === 'rw' || el.dataset.k === 'ep')) return { kind: el.dataset.k === 'rw' ? 'roofwin' : 'epoint', id: el.dataset.id };
    return orig.call(this, e);
  });
  wrap(P2, 'down', function (orig, e) {
    const t = this.tool;
    if (!KINDS[t] || this.app.locked || e.button === 1 || e.button === 2 || this.spaceDown) return orig.call(this, e);
    this.svg.setPointerCapture(e.pointerId);
    const w = this.toWorld(e);
    this.cursor = w;
    const h = this.hit(e);
    if (h && KINDS[h.kind]) return startMove(this, h, w);
    this.app.placeSite(t, w);
  });
  function startMove(pl, h, w) {
    pl.app.select(h);
    const o = pl.app.selObj();
    if (!o) return;
    pl.drag = { type: h.kind === 'roofwin' ? 'moverw' : 'moveep', id: h.id, start: w, orig: { x: o.x, y: o.y }, moved: false };
  }
  wrap(P2, 'downSelect', function (orig, e, w) {
    const h = this.hit(e);
    if (h && KINDS[h.kind]) return startMove(this, h, w);
    return orig.call(this, e, w);
  });
  wrap(P2, 'move', function (orig, e) {
    const d = this.drag;
    if (!d || (d.type !== 'moverw' && d.type !== 'moveep')) {
      const r = orig.call(this, e);
      if (!d && this.tool === 'roofwin') this.renderSoon();
      return r;
    }
    const w = this.toWorld(e);
    this.cursor = w;
    this.app.onCursor(w);
    const o = this.app.selObj();
    if (!o) return;
    if (d.type === 'moveep' && o.src === 'grid') return; // tinklelio taškas – tik aukštis (skydelyje), vieta nekeičiama
    let x = Math.round(d.orig.x + w[0] - d.start[0]), y = Math.round(d.orig.y + w[1] - d.start[1]);
    if (d.type === 'moveep') {
      const S = T.siteOf(this.p);
      x = Math.max(S.x, Math.min(S.x + S.w, x)); y = Math.max(S.y, Math.min(S.y + S.d, y));
    } else if (!onRoof(this.p, x, y)) return;
    if (x === o.x && y === o.y) return;
    o.x = x; o.y = y; d.moved = true;
    this.app.changed(true);
  });
  wrap(P2, 'up', function (orig, e) {
    const d = this.drag;
    if (!d || (d.type !== 'moverw' && d.type !== 'moveep')) return orig.call(this, e);
    this.drag = null;
    if (d.moved) { if (d.type === 'moveep') markCustom(this.p); this.app.commit(); }
    this.render();
  });

  /* Lauko zona negali dengti namo kambarių (Kritikas 1): nauja ar pakeista zona, kuri patenka į namo kontūrą, atšaukiama (istorija – tas pats
     žingsnis, kaip „Atšaukti“), rodomas pranešimas. Anksčiau buvusio persidengimo (senas projektas) tai neliečia, jei jis nepadidėja;
     namo pastūmimas ant zonos neatmetamas – rodomas įspėjimas zonos skydelyje (zoneWarn). */
  /** Kritika 31 (c): lauko zona, išlindusi už sklypo ribos, apkarpoma pagal ribą (anksčiau – perstumiama ant namo ir atmetama su klaidinančia žinute). Tik išgaubtam sklypui. */
  const polyDist = (pts, q) => { let d = Infinity; for (let i = 0; i < pts.length; i++) d = Math.min(d, G.proj(pts[i], pts[(i + 1) % pts.length], q).d); return d; };
  function clipZonesToPlot(app) {
    const p = app.p; if (!p || !N.sitePolygon || !G.clipConvex) return 0;
    let plot; try { plot = N.sitePolygon(p); } catch (e) { return 0; }
    if (!plot || plot.length < 3) return 0;
    let sg = 0, convex = true;
    for (let i = 0; i < plot.length; i++) { const a = plot[i], b = plot[(i + 1) % plot.length], c = plot[(i + 2) % plot.length], cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(cr) < 1e-6) continue; if (!sg) sg = Math.sign(cr); else if (Math.sign(cr) !== sg) convex = false; }
    if (!convex) return 0;
    let n = 0;
    (p.rooms || []).forEach((r) => {
      if (!N.isOutdoor || !N.isOutdoor(r) || !r.pts || r.pts.length < 3 || (r.level || 0) !== 0) return;
      if (r.pts.every((q) => G.inPoly(q, plot) || polyDist(plot, q) < 1)) return;
      const c = G.clipConvex(r.pts, plot);
      if (c && c.length >= 3 && G.absArea(c) > 2500) { r.pts = c.map((q) => [Math.round(q[0]), Math.round(q[1])]); n++; }
    });
    return n;
  }
  /** Dvi lauko terasos viena ant kitos – įspėjimas (nėra draudimo). */
  function terraceOverlaps(p) {
    const t = (p.rooms || []).filter((r) => N.isOutdoor && N.isOutdoor(r) && r.type === 'terrace' && (r.level || 0) === 0 && r.pts && r.pts.length >= 3), out = [];
    for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) {
      const c = G.clipConvex ? G.clipConvex(t[i].pts, t[j].pts) : null;
      if (c && c.length >= 3 && G.absArea(c) > 5000) out.push([t[i], t[j], G.absArea(c) / 1e4]);
    }
    return out;
  }
  T.terraceOverlaps = terraceOverlaps;
  wrap(A, 'commit', function (orig, ...a) {
    if (!this._zoneGuard) { try { const nc = clipZonesToPlot(this); if (nc) this.toast('Lauko zona apkarpyta pagal sklypo ribą.'); } catch (e) { console.warn('zonos apkarpymas', e); } }
    const prev = this.hist ? this.hist.last : null;
    const r = orig.apply(this, a);
    try { if (!this._zoneGuard) { const ov = terraceOverlaps(this.p); if (ov.length && !(this._terrWarn && this._terrWarn === ov.map((x) => x[0].id + x[1].id).join())) { this._terrWarn = ov.map((x) => x[0].id + x[1].id).join(); this.toast(`Dvi terasos dengia viena kitą (${N.fmtN(ov[0][2], 1)} m²) – sujunkite arba ištrinkite vieną (sąmatoje plotas skaičiuojamas dukart).`); } } } catch (e) { /* be įspėjimo */ }
    if (this._zoneGuard || !prev || this.hist.last === prev) return r;
    const bad = T.zoneConflicts(this.p);
    if (!bad.length) return r;
    let before;
    try { before = JSON.parse(prev); } catch (e) { return r; }
    if (before.id !== this.p.id) return r;
    const old = new Map((before.rooms || []).map((q) => [q.id, q.pts]));
    const mine = bad.filter((z) => {
      if (!old.has(z.id)) return true;
      const q = this.p.rooms.find((x) => x.id === z.id);
      if (JSON.stringify(q.pts) === JSON.stringify(old.get(z.id))) return false; // zona nekeista – kaltas namas
      return z.area > T.zoneOverlap(before, old.get(z.id), z.level || 0) + 0.05; // jau dengė – blogiau neleidžiama
    });
    if (!mine.length) return r;
    this._zoneGuard = true;
    try { this.undo(); this.hist.r = []; } finally { this._zoneGuard = false; }
    const z = mine[0];
    this.toast(`Lauko zona „${z.name}“ negali dengti namo: ${N.fmtN(z.area, 1)} m² patektų ant kambarių. Pakeitimas atšauktas – zoną braižykite šalia namo.`);
    return r;
  });
  /** Įspėjimas zonos skydelyje, jei zona dengia namo kontūrą (pvz. namas pastumtas ant jos). */
  function zoneWarn(p, room) {
    if (!room || !N.isOutdoor(room)) return '';
    const a = T.zoneOverlap(p, room.pts, room.level || 0);
    return a > T.ZONE_OVERLAP_OK ? `<div class="warn">Ši zona dengia namo kambarius (${N.fmtN(a, 1)} m²). Lauko zona turi būti už namo kontūro – patraukite ją arba sumažinkite.</div>` : '';
  }
  T.zoneWarn = zoneWarn;
  wrap(A, 'panelSel', function (orig) {
    const h = orig.call(this), s = this.sel;
    if (typeof h !== 'string' || !s || s.kind !== 'room') return h;
    return zoneWarn(this.p, this.p.rooms.find((q) => q.id === s.id)) + h;
  });

  /* Sluoksnis: horizontalės, gatvė, kaimynai, atraminės sienutės, taškai, stogo langai. */
  const contCache = new WeakMap();
  const contoursOf = (p) => { const c = contCache.get(p); if (c && c.rev === p._rev) return c.v; const v = T.contours(p); contCache.set(p, { rev: p._rev, v }); return v; };
  function rwFoot(p, o) {
    const fit = N.getRoofPlanes(p);
    if (fit && fit.fits && fit.fits[o.id]) return fit.fits[o.id].foot;
    const d = N.ROOF_WIN[o.preset] || {};
    const W = +o.w || d.w || 78, H = d.kind === 'dormer' ? 150 : +o.h || d.h || 118;
    const dir = d.kind === 'flat-dome' ? null : N.roofSlopeDir(p, o.x, o.y);
    const v = dir || [0, 1], u = [-v[1], v[0]];
    // plane: išilgai šlaito matomas trumpesnis (projekcija)
    const hh = d.kind === 'flat-dome' ? H / 2 : (H * 0.8) / 2, ww = W / 2;
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [o.x + u[0] * a * ww + v[0] * b * hh, o.y + u[1] * a * ww + v[1] * b * hh]);
  }
  function rwSvg(p, o, cls, s, extra) {
    const d = N.ROOF_WIN[o.preset] || {};
    const f = rwFoot(p, o);
    const pts = f.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');
    let sym = '';
    const c = [(f[0][0] + f[2][0]) / 2, (f[0][1] + f[2][1]) / 2];
    if (d.kind === 'flat-dome') {
      const r = Math.min(G.dist(f[0], f[1]), G.dist(f[1], f[2])) * 0.36;
      sym = `<circle class="t-rws" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${r.toFixed(1)}"/>`;
    } else if (d.kind === 'dormer') {
      // trikampis – frontonėlio stogelis žiūri žemyn šlaitu
      const fit = N.getRoofPlanes(p);
      const dir = (fit && fit.fits && fit.fits[o.id] && fit.fits[o.id].dir) || N.roofSlopeDir(p, o.x, o.y) || [0, 1];
      const u = [-dir[1], dir[0]], L = Math.min(G.dist(f[0], f[1]), G.dist(f[1], f[2])) * 0.38;
      const A1 = [c[0] - dir[0] * L, c[1] - dir[1] * L], B1 = [c[0] + dir[0] * L * 0.6 + u[0] * L, c[1] + dir[1] * L * 0.6 + u[1] * L], C1 = [c[0] + dir[0] * L * 0.6 - u[0] * L, c[1] + dir[1] * L * 0.6 - u[1] * L];
      sym = `<path class="t-rws" d="M${B1[0].toFixed(1)} ${B1[1].toFixed(1)}L${A1[0].toFixed(1)} ${A1[1].toFixed(1)}L${C1[0].toFixed(1)} ${C1[1].toFixed(1)}"/>`;
    } else {
      sym = `<path class="t-rws" d="M${f[0][0].toFixed(1)} ${f[0][1].toFixed(1)}L${f[2][0].toFixed(1)} ${f[2][1].toFixed(1)}M${f[1][0].toFixed(1)} ${f[1][1].toFixed(1)}L${f[3][0].toFixed(1)} ${f[3][1].toFixed(1)}"/>`;
    }
    return `<g${extra || ''}><polygon class="t-rw ${cls}" points="${pts}"/>${sym}</g>`;
  }
  const ad = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k];
  /** Sklypo daugiakampio kraštas, kurio išorinė normalė arčiausiai gatvės pusės (S – +y, N – −y, E – +x, W – −x). */
  function streetEdge(poly, side) {
    const want = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] }[side] || [0, 1];
    const c = poly.reduce((m, q) => [m[0] + q[0] / poly.length, m[1] + q[1] / poly.length], [0, 0]);
    let best = null;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], L = G.dist(a, b);
      if (L < 100) continue;
      const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      let n = [-u[1], u[0]];
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if ((m[0] - c[0]) * n[0] + (m[1] - c[1]) * n[1] < 0) n = [-n[0], -n[1]];
      const sc = n[0] * want[0] + n[1] * want[1] + L / 1e6;
      if (!best || sc > best.sc) best = { a, b, u, n, sc };
    }
    return best && best.sc > 0.3 ? best : null;
  }
  /** P4: aplinkos sluoksniai (užrašai nesilieja – kiekvienas sluoksnis rodomas tik įjungus): reljefo aukščių / izolinijų užrašai (numatyta – tik skiltyje „Reljefas“),
      inžineriniai tinklai (tranšėjos: vanduo, elektra, nuotekos – numatyta išjungta; skiltyje „Inžinerija“ jie rodomi savo jungikliu), vandens nubėgimas (site2d.js). */
  const SL = {
    tab: (app) => app.extTab || 'site',
    elev: (app) => (app.siteElev != null ? !!app.siteElev : SL.tab(app) === 'relief'),
    nets: (app) => !!app.siteNets,
    html(app) {
      return `<div class="site-layers"><h3>Sluoksniai</h3>
        <label class="f"><span><input type="checkbox" data-layer="elev" ${SL.elev(app) ? 'checked' : ''}> Reljefo aukščių ir izolinijų užrašai</span></label>
        <label class="f"><span><input type="checkbox" data-layer="nets" ${SL.nets(app) ? 'checked' : ''}> Inžineriniai tinklai (vanduo, elektra, nuotekos)</span></label></div>`;
    },
    set(app, k, v) { if (k === 'elev') app.siteElev = !!v; else if (k === 'nets') app.siteNets = !!v; }
  };
  N.SiteLayers = SL;
  /** Užrašų išdėstymas laisvoje vietoje: bandoma pageidaujama vieta, paskui dešinėn / kairėn / aukščiau / žemiau didėjančiu atstumu. Dėžės – plano cm. */
  function labelPlacer(s) {
    const boxes = [];
    const hit = (b) => boxes.some((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0);
    return {
      block(b) { boxes.push(b); },
      /** x, y – kotvos taškas (cm), text, fpx – šrifto dydis ekrane; grąžina {x, y, anchor} */
      at(x, y, text, fpx, gap) {
        const w = Math.max(1, String(text).length) * fpx * 0.7 / s, h = fpx * 1.4 / s, g = (gap || 8) / s;
        const cands = [];
        for (let k = 0; k < 4; k++) {
          const d = g * (1 + k * 1.6);
          cands.push([x + d, y, 'start'], [x - d, y, 'end'], [x, y - d, 'middle'], [x, y + d + h, 'middle'], [x + d, y - d, 'start'], [x - d, y - d, 'end'], [x + d, y + d + h, 'start'], [x - d, y + d + h, 'end']);
        }
        let pick = cands[0];
        for (const c of cands) {
          const x0 = c[2] === 'start' ? c[0] : c[2] === 'end' ? c[0] - w : c[0] - w / 2, b = { x0, x1: x0 + w, y0: c[1] - h, y1: c[1] };
          if (!hit(b)) { pick = c; boxes.push(b); return { x: c[0], y: c[1], anchor: c[2], moved: c !== cands[0] }; }
        }
        const x0 = pick[2] === 'start' ? pick[0] : pick[2] === 'end' ? pick[0] - w : pick[0] - w / 2; boxes.push({ x0, x1: x0 + w, y0: pick[1] - h, y1: pick[1] });
        return { x: pick[0], y: pick[1], anchor: pick[2], moved: true };
      }
    };
  }
  function layer(pl) {
    const p = pl.p, app = pl.app, s = pl.view.s;
    const S = T.siteOf(p), sd = site(p);
    const ext = app.step === 'ext';
    const fz = (px) => (px / s).toFixed(1);
    let under = '', over = '';
    const LP = labelPlacer(s), elevOn = SL.elev(app);
    if (pl.li === 0 && ext) {
      // gatvė
      // T16: įkeltos ribos (daugiakampis) – gatvė brėžiama palei tą ribos kraštą, kuris atsuktas į gatvės pusę
      const stE = sd.street && N.siteIsPoly && N.siteIsPoly(p) ? streetEdge(N.sitePolygon(p), sd.street) : null;
      if (stE) {
        const { a, b, u, n } = stE, far = 3000;
        const P4 = (o0, o1) => [ad(ad(a, u, -far), n, o0), ad(ad(b, u, far), n, o0), ad(ad(b, u, far), n, o1), ad(ad(a, u, -far), n, o1)].map((q) => q[0].toFixed(0) + ',' + q[1].toFixed(0)).join(' ');
        under += `<polygon class="t-walk" points="${P4(10, 210)}"/><polygon class="t-road" points="${P4(225, 925)}"/>`;
        const l0 = ad(ad(a, u, -far), n, 575), l1 = ad(ad(b, u, far), n, 575);
        under += `<line class="t-lane" x1="${l0[0].toFixed(0)}" y1="${l0[1].toFixed(0)}" x2="${l1[0].toFixed(0)}" y2="${l1[1].toFixed(0)}"/>`;
        const lc = ad([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n, 450);
        under += `<text class="t-stl" x="${lc[0].toFixed(0)}" y="${lc[1].toFixed(0)}" text-anchor="middle" style="font-size:${fz(12)}px">Gatvė</text>`;
      } else if (sd.street) {
        const side = sd.street, far = 3000;
        const band = (a, b, cls) => {
          if (side === 'S') return `<rect class="${cls}" x="${S.x - far}" y="${S.y + S.d + a}" width="${S.w + 2 * far}" height="${b - a}"/>`;
          if (side === 'N') return `<rect class="${cls}" x="${S.x - far}" y="${S.y - b}" width="${S.w + 2 * far}" height="${b - a}"/>`;
          if (side === 'E') return `<rect class="${cls}" x="${S.x + S.w + a}" y="${S.y - far}" width="${b - a}" height="${S.d + 2 * far}"/>`;
          return `<rect class="${cls}" x="${S.x - b}" y="${S.y - far}" width="${b - a}" height="${S.d + 2 * far}"/>`;
        };
        under += band(10, 210, 't-walk') + band(225, 925, 't-road');
        const m = 575;
        const ln = side === 'S' ? [S.x - far, S.y + S.d + m, S.x + S.w + far, S.y + S.d + m] : side === 'N' ? [S.x - far, S.y - m, S.x + S.w + far, S.y - m] : side === 'E' ? [S.x + S.w + m, S.y - far, S.x + S.w + m, S.y + S.d + far] : [S.x - m, S.y - far, S.x - m, S.y + S.d + far];
        under += `<line class="t-lane" x1="${ln[0]}" y1="${ln[1]}" x2="${ln[2]}" y2="${ln[3]}"/>`;
        const lc = side === 'S' ? [S.x + S.w / 2, S.y + S.d + 450] : side === 'N' ? [S.x + S.w / 2, S.y - 680] : side === 'E' ? [S.x + S.w + 680, S.y + S.d / 2] : [S.x - 450, S.y + S.d / 2];
        under += `<text class="t-stl" x="${lc[0]}" y="${lc[1]}" text-anchor="middle" style="font-size:${fz(12)}px">Gatvė</text>`;
      }
      if (sd.neighbors) {
        const side = sd.street || 'S', cx = S.x + S.w / 2, cy = S.y + S.d / 2;
        const spots = side === 'S' || side === 'N' ? [[S.x - 1100, cy, 'y'], [S.x + S.w + 1100, cy, 'y'], [cx, side === 'S' ? S.y - 1100 : S.y + S.d + 1100, 'x']] : [[cx, S.y - 1100, 'x'], [cx, S.y + S.d + 1100, 'x'], [side === 'E' ? S.x - 1100 : S.x + S.w + 1100, cy, 'y']];
        spots.forEach(([x, y, ax]) => {
          const w = ax === 'x' ? 1200 : 900, d = ax === 'x' ? 900 : 1200;
          under += `<rect class="t-nb" x="${x - w / 2}" y="${y - d / 2}" width="${w}" height="${d}"/><text class="t-nbl" x="${x}" y="${y}" text-anchor="middle" style="font-size:${fz(11)}px">Kaimynų namas</text>`;
        });
      }
      // horizontalės
      const c = contoursOf(p);
      if (c.step) {
        const by = {};
        c.segs.forEach(([a, b, lv]) => { (by[lv] = by[lv] || []).push([a, b]); });
        Object.entries(by).forEach(([lv, segs]) => {
          const maj = Math.round(+lv) % (c.step * 4) === 0;
          under += `<path class="t-cont${maj ? ' maj' : ''}" d="${segs.map(([a, b]) => `M${a[0].toFixed(0)} ${a[1].toFixed(0)}L${b[0].toFixed(0)} ${b[1].toFixed(0)}`).join('')}"/>`;
          // užrašas ties dešiniausia atkarpa
          let best = segs[0];
          segs.forEach((q) => { if (q[0][0] + q[1][0] > best[0][0] + best[1][0]) best = q; });
          const mx = (best[0][0] + best[1][0]) / 2, my = (best[0][1] + best[1][1]) / 2;
          if (elevOn) { const L = LP.at(mx, my, T.fmtZ(+lv), 10, 6); under += `<text class="t-clab" x="${L.x.toFixed(0)}" y="${L.y.toFixed(0)}" text-anchor="${L.anchor}" style="font-size:${fz(10)}px">${T.fmtZ(+lv)}</text>`; }
        });
      }
      // atraminės sienutės
      T.retainingWalls(p).forEach((w) => { under += `<line class="t-ret" x1="${w.a[0].toFixed(0)}" y1="${w.a[1].toFixed(0)}" x2="${w.b[0].toFixed(0)}" y2="${w.b[1].toFixed(0)}"/>`; });
      // lygintos zonos (CED-02): kontūras ir lygio žymė
      T.info(p).zones.forEach((Z) => {
        const c = G.centroid(Z.pts);
        under += `<path class="t-zgb" d="M${Z.pts.map((v) => v[0].toFixed(0) + ' ' + v[1].toFixed(0)).join('L')}Z"/>`;
        if (elevOn) { const L = LP.at(c[0], c[1] + 16 / s, '▽ ' + T.fmtZ(Z.z), 11, 2); over += `<text class="t-zg" x="${L.x.toFixed(0)}" y="${L.y.toFixed(0)}" text-anchor="${L.anchor === 'start' || L.anchor === 'end' ? L.anchor : 'middle'}" style="font-size:${fz(11)}px">▽ ${T.fmtZ(Z.z)}</text>`; }
      });
      // oro tarpas po namu: užrašas po namo kontūru
      { const g = T.airGap(p), r = T.houseRect(p); if (elevOn && g && r && g.max >= 15) over += `<text class="t-zg" x="${S.x}" y="${(S.y - 24 / s).toFixed(0)}" style="font-size:${fz(11)}px;fill:#b26a00">Oro tarpas po namu iki ${N.fmtN(g.max / 100, 2)} m</text>`; }
      // aukščių pastaba: žymos – nuo 1 aukšto grindų, todėl lygi žemė (−0,45) ir „kalva“ rodo neigiamus skaičius
      if (elevOn && (sd.points || []).length) over += `<text class="t-clab" x="${S.x}" y="${(S.y - 42 / s).toFixed(0)}" style="font-size:${fz(11)}px">Aukščiai nuo 1 aukšto grindų (±0,00); lygi žemė – ${T.fmtZ(T.BASE)}</text>`;
      // aukščio taškai
      ensureIds(p);
      const sel = app.sel, I0 = T.info(p);
      // tankiame tinkleliui žymos – tik kai mazgai ≥ 42 px vienas nuo kito (arba pažymėtas taškas)
      const roomy = !I0.lat || Math.min(...I0.lat.xs.slice(1).map((v, i) => v - I0.lat.xs[i]), ...I0.lat.ys.slice(1).map((v, i) => v - I0.lat.ys[i])) * s >= 42;
      (sd.points || []).forEach((q) => {
        const on = sel && sel.kind === 'epoint' && sel.id === q.id;
        const r = 6 / s;
        const lab = on || (elevOn && (!I0.lat || roomy));
        over += `<g class="t-ep${on ? ' on' : ''}" data-k="ep" data-id="${q.id}" transform="translate(${q.x} ${q.y})"><circle r="${r.toFixed(2)}"/><path d="M${(-r * 1.8).toFixed(2)} 0H${(r * 1.8).toFixed(2)}M0 ${(-r * 1.8).toFixed(2)}V${(r * 1.8).toFixed(2)}"/>${lab ? (() => { const L = LP.at(q.x, q.y - r * 1.2, T.fmtZ(q.z), 11, 11); return `<text x="${(L.x - q.x).toFixed(2)}" y="${(L.y - q.y).toFixed(2)}" text-anchor="${L.anchor}" style="font-size:${fz(11)}px">${T.fmtZ(q.z)}</text>`; })() : ''}</g>`;
      });
    }
    // stogo langai: 3 žingsnyje – aktyvūs; kitur – tik viršutiniame aukšte, punktyru
    const wins = N.roofWindows(p);
    const top = topLevel(p);
    if (wins.length && (ext || pl.li === top)) {
      const sel = app.sel;
      const fit = N.getRoofPlanes(p);
      wins.forEach((o) => {
        const on = sel && sel.kind === 'roofwin' && sel.id === o.id;
        const bad = !N.roofWinAllowed(p, (N.ROOF_WIN[o.preset] || {}).kind) || (fit && fit.fits && !fit.fits[o.id]);
        over += rwSvg(p, o, (ext ? '' : 'ro ') + (on ? 'on ' : '') + (bad ? 'bad' : ''), s, ext ? ` data-k="rw" data-id="${o.id}"` : '');
      });
    }
    if (ext && pl.tool === 'roofwin' && pl.cursor && !pl.drag) {
      const key = app.curRwPreset(), d = N.ROOF_WIN[key];
      const g = { id: '_ghost', x: pl.cursor[0], y: pl.cursor[1], preset: key, w: d.w, h: d.h };
      const ok = N.roofWinAllowed(p, d.kind) && !!roofPoint(p, [g.x, g.y]);
      over += rwSvg(p, g, 'ghost' + (ok ? '' : ' bad'), s, '');
    }
    if (ext && pl.li === 0) { try { over += distLines(p, s); } catch (e) { /* atstumai – tik pagalbiniai */ } }
    return { under, over };
  }
  /* Atstumai nuo namo iki sklypo ribų (SCN-02, GRK-09): iki KIEKVIENOS sklypo kraštinės – nuo artimiausio išorinio sienos paviršiaus taško
     (tas pats atstumas, kurį tikrina normų taisyklė „boundary“, N.siteEdgeDims / N.Norms.siteReg); raudona – arčiau nei reikia
     (3 m be kaimyno sutikimo, aukštesniems nei 8,5 m – daugiau), oranžinė – arčiau, bet sutikimas pažymėtas. */
  function edgeDistLines(p, s) {
    const D = N.siteEdgeDims(p);
    if (!D.length) return null;
    const fs = (11 / s).toFixed(1), tk = 4 / s;
    let h = '';
    D.forEach((d) => {
      if (d.d == null || d.d < 0) return;
      const o = d.A, q = d.B, L = G.dist(o, q);
      if (L < 5) return;
      const col = d.ok ? '#5d8a42' : d.consent ? '#c27a00' : '#d62828';
      const u = [(q[0] - o[0]) / L, (q[1] - o[1]) / L], n = [-u[1], u[0]], m = [(o[0] + q[0]) / 2, (o[1] + q[1]) / 2];
      let rot = (Math.atan2(u[1], u[0]) * 180) / Math.PI; if (rot > 90) rot -= 180; if (rot < -90) rot += 180;
      h += `<g class="sdist" data-edge="${d.i}" pointer-events="none"><line x1="${o[0]}" y1="${o[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${col}" stroke-width="1.2" stroke-dasharray="5 3" vector-effect="non-scaling-stroke"/>`
        + [o, q].map((v) => `<line x1="${v[0] - n[0] * tk}" y1="${v[1] - n[1] * tk}" x2="${v[0] + n[0] * tk}" y2="${v[1] + n[1] * tk}" stroke="${col}" stroke-width="1.2" vector-effect="non-scaling-stroke"/>`).join('')
        + `<text x="${m[0]}" y="${m[1]}" transform="rotate(${rot.toFixed(1)} ${m[0]} ${m[1]}) translate(0 ${(-5 / s).toFixed(2)})" text-anchor="middle" fill="${col}" style="font-size:${fs}px;paint-order:stroke;stroke:#fff;stroke-width:${(3 / s).toFixed(1)}px">${N.fmtN(d.d, 2)} m</text></g>`;
    });
    return h;
  }
  function distLines(p, s) {
    if (N.siteEdgeDims) { const h = edgeDistLines(p, s); if (h != null) return h; }
    const poly = N.sitePolygon(p);
    const hp = []; p.levels.forEach((l) => N.levelPolys(p, l.idx).forEach((q) => hp.push(...q)));
    if (!poly || poly.length < 3 || !hp.length) return '';
    const e = ((p.settings && p.settings.extWall) || 40) / 2, b = G.bbox(hp);
    const H = { x0: b.x0 - e, x1: b.x1 + e, y0: b.y0 - e, y1: b.y1 + e };
    const hit = (o, d) => { // spindulys nuo o kryptimi d – artimiausias sklypo kraštinės susikirtimas
      let best = null;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], c = poly[(i + 1) % poly.length], ex = c[0] - a[0], ey = c[1] - a[1];
        const den = d[0] * ey - d[1] * ex; if (Math.abs(den) < 1e-9) continue;
        const t = ((a[0] - o[0]) * ey - (a[1] - o[1]) * ex) / den, u = ((a[0] - o[0]) * d[1] - (a[1] - o[1]) * d[0]) / den;
        if (t > 0 && u >= 0 && u <= 1 && (!best || t < best)) best = t;
      }
      return best;
    };
    const cx = (H.x0 + H.x1) / 2, cy = (H.y0 + H.y1) / 2;
    const rays = [[[cx, H.y0], [0, -1]], [[cx, H.y1], [0, 1]], [[H.x0, cy], [-1, 0]], [[H.x1, cy], [1, 0]]];
    const need = 300, fs = (11 / s).toFixed(1), tk = 4 / s;
    let h = '';
    rays.forEach(([o, d]) => {
      if (!G.inPoly(o, poly)) return;
      const t = hit(o, d); if (t == null || t < 20) return;
      const q = [o[0] + d[0] * t, o[1] + d[1] * t], bad = t < need - 0.5, col = bad ? '#d62828' : '#5d8a42';
      const m = [(o[0] + q[0]) / 2, (o[1] + q[1]) / 2], hz = d[1] === 0;
      h += `<g class="sdist" pointer-events="none"><line x1="${o[0]}" y1="${o[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${col}" stroke-width="1.2" stroke-dasharray="5 3" vector-effect="non-scaling-stroke"/>`
        + [o, q].map((v) => `<line x1="${v[0] - (hz ? 0 : tk)}" y1="${v[1] - (hz ? tk : 0)}" x2="${v[0] + (hz ? 0 : tk)}" y2="${v[1] + (hz ? tk : 0)}" stroke="${col}" stroke-width="1.2" vector-effect="non-scaling-stroke"/>`).join('')
        + `<text x="${m[0] + (hz ? 0 : 6 / s)}" y="${m[1] - (hz ? 5 / s : 0)}" text-anchor="${hz ? 'middle' : 'start'}" dominant-baseline="${hz ? 'auto' : 'middle'}" fill="${col}" style="font-size:${fs}px;paint-order:stroke;stroke:#fff;stroke-width:${(3 / s).toFixed(1)}px">${(t / 100).toFixed(1).replace('.', ',')} m</text></g>`;
    });
    return h;
  }
  wrap(P2, 'render', function (orig) {
    orig.call(this);
    if (!this.p) return;
    let L;
    try { L = layer(this); } catch (e) { console.error('siteui layer', e); return; }
    if (!L.under && !L.over) return;
    const g = this.svg.querySelector(':scope > g');
    if (!g) return;
    if (L.under) g.insertAdjacentHTML('afterbegin', L.under);
    if (L.over) g.insertAdjacentHTML('beforeend', L.over);
  });

  /* ---------- CED-02: reljefo formavimas, atraminės sienelės, pamatai ir įšalas ---------- */
  const eur = (v) => Math.round(v).toLocaleString('lt-LT') + ' €';
  const priceOf = (id, q) => { const pr = N.PRICES[id]; return pr ? (pr.m + pr.d) * q : 0; };
  function profileSvg(FD) {
    const P = FD.profile; if (!P.length) return '';
    const W = 300, H = 120, L = FD.L * 100;
    const zs = P.flatMap((q) => [q.g, q.base, q.zr]).concat([FD.zTop]);
    const z1 = Math.max(...zs) + 20, z0 = Math.min(...zs) - 20;
    const X = (sv) => ((sv / L) * (W - 20) + 10).toFixed(1), Y = (z) => (((z1 - z) / (z1 - z0)) * (H - 20) + 6).toFixed(1);
    const line = (key) => P.map((q, i) => `${i ? 'L' : 'M'}${X(q.s - q.len / 2)} ${Y(q[key])}L${X(q.s + q.len / 2)} ${Y(q[key])}`).join('');
    const fill = `M${X(0)} ${Y(FD.zTop)}` + P.map((q) => `L${X(q.s - q.len / 2)} ${Y(q.base)}L${X(q.s + q.len / 2)} ${Y(q.base)}`).join('') + `L${X(L)} ${Y(FD.zTop)}Z`;
    return `<svg class="fd-prof" viewBox="0 0 ${W} ${H}" role="img" aria-label="Pamatų išklotinė">
      <path d="${fill}" fill="rgba(140,140,140,.45)" stroke="#6d6d6d" stroke-width="1"/>
      <path d="${line('g')}" fill="none" stroke="#4f7a3a" stroke-width="2"/>
      <path d="${line('zr')}" fill="none" stroke="#2a6fb0" stroke-width="1.2" stroke-dasharray="4 3"/>
      <text x="10" y="${H - 3}" font-size="9" fill="#4f7a3a">— žemė prie sienų</text><text x="105" y="${H - 3}" font-size="9" fill="#2a6fb0">- - įšalo riba</text><text x="190" y="${H - 3}" font-size="9" fill="#6d6d6d">▇ pamatai (išklotinė)</text></svg>`;
  }
  /** Sklypo paruošimo pasiūlymai (taisyklės, be AI): kiekiai ir kaina; „Pritaikyti“ nustato pamatus ir šlaitų / sienelių režimą. Paruošimas – pirmas statybų etapas (K01). */
  function prepBlock(p) {
    const R = T.prepOptions(p);
    if (!R || !R.options.length) return R && R.basement && R.dz >= 15 ? `<div><h2>Sklypo paruošimas</h2><p class="mu">Namas su rūsiu: žemės darbai pagal rūsio sienas (iškasa įskaičiuota sąmatoje); aukščių skirtumas po namu ${N.fmtN(R.dz / 100, 2)} m.</p></div>` : '';
    const e = (v) => eur(v), pick = site(p).prep, cur = R.options.some((o) => o.id === pick && o.apply.foundation === ((p.exterior || {}).foundation || 'PAM-01') && !!o.apply.talus === !!site(p).talus) ? pick : null;
    let h = `<div><h2>Sklypo paruošimas – pasiūlymai</h2><p class="mu">Žemė po namu skiriasi ${N.fmtN(R.dz / 100, 2)} m. Trys būdai, palyginkite kainą ir žemės darbus. Paruošimas – pirmas statybų etapas.</p>`;
    R.options.forEach((o) => {
      h += `<div class="note" style="margin-top:8px"><b>${esc(o.name)}</b>${o.cheapest ? ' <span class="mu">· pigiausias</span>' : ''}${cur === o.id ? ' <span class="mu">· pasirinkta</span>' : ''}<div class="kpi" style="margin-top:6px"><div><b>${e(o.cost)}</b><span>kaina</span></div></div>`;
      h += `<div class="list">${o.lines.map((x) => `<span class="mu" style="display:flex;justify-content:space-between"><span>${esc(x.label)} · ${N.fmtN(x.qty, 1)} ${x.unit}</span><span>${e(x.eur)}</span></span>`).join('')}</div>`;
      h += `<p class="mu">+ ${o.pros.map(esc).join('; ')}<br>− ${o.cons.map(esc).join('; ')}</p>`;
      h += `<div class="row"><button class="btn${cur === o.id ? '' : ' pri'}" data-prep="${o.id}">${cur === o.id ? 'Pasirinkta' : 'Pritaikyti'}</button></div></div>`;
    });
    return h + `</div>`;
  }
  /** Oro tarpas po namu: kiekiai ir paaiškinimas pagal pamatus; 3D žymėjimo jungiklis. */
  function gapBlock(p) {
    const g = T.airGap(p);
    if (!g || g.max < 15) return '';
    const m = (v) => N.fmtN(v / 100, 2), sd = { N: 'šiaurėje (plano viršuje)', S: 'plano apačioje', W: 'kairėje', E: 'dešinėje' };
    const worst = Object.entries(g.sides).sort((a, b) => b[1] - a[1])[0];
    let h = `<div><h2>Oro tarpas po namu</h2><div class="kpi"><div><b>iki ${m(g.max)} m</b><span>didžiausias</span></div><div><b>${f1(g.vol)} m³</b><span>oro tūris</span></div><div><b>${f1(g.area)} m²</b><span>plotas po namu</span></div></div>`;
    h += `<p class="mu">Tarpas tarp žemės ir grindų konstrukcijos apačios (${T.fmtZ(g.bottom)})${worst[1] >= 15 ? `; didžiausias ${sd[worst[0]]} – ${m(worst[1])} m` : ''}. ${g.piles ? 'Poliai: tarpas lieka atviras – jį galima uždengti cokolio juosta ar užpildyti (žr. paruošimo pasiūlymus).' : 'Pamatai ant grunto: tarpą užpildo žemės užpylimas (įskaičiuota žemės balanse) arba aukštesnis cokolis.'}</p>`;
    h += `<label class="f"><span><input type="checkbox" id="f-sgap" ${site(p).gapView === false ? '' : 'checked'}> Rodyti tarpą 3D vaizde (gintaro spalva)</span></label></div>`;
    return h;
  }
  function formingBlock(p) {
    const I = T.info(p), s = site(p), fnd = (p.exterior || {}).foundation || 'PAM-01';
    let h = `<div><h2>Reljefo formavimas</h2>`;
    h += `<p class="mu">Pažymėkite lauko zoną (veją, terasą, kiemelį) ir jos skydelyje pakelkite ar nuleiskite iki norimo lygio. Kur aukščių skirtumas didesnis nei ${I.ret} cm, automatiškai atsiranda atraminė sienelė.</p>`;
    h += `<div class="chips"><button class="chip${!s.talus ? ' on' : ''}" data-stalus="0">Sienelės, kai > 30 cm</button><button class="chip${s.talus ? ' on' : ''}" data-stalus="1">Šlaitai, sienelės tik > 1 m</button></div>`;
    const ws = T.wallSummary(p), ew = T.earthworks(p);
    if (I.zones.length) h += '<div class="list">' + ew.zones.map((z) => `<button data-zsel="${z.id}"><b style="font-weight:500">${esc(z.name || 'Zona')} ${T.fmtZ(z.z)}</b><span>${z.fill >= 0.05 ? '+' + f1(z.fill) + ' m³' : ''}${z.cut >= 0.05 ? (z.fill >= 0.05 ? ' / ' : '') + '−' + f1(z.cut) + ' m³' : ''}</span></button>`).join('') + '</div>';
    if (ws.n) h += `<div class="kpi" style="margin-top:8px"><div><b>${f1(ws.L)} m</b><span>atraminės sienelės</span></div><div><b>iki ${N.fmtN(ws.hMax / 100, 2)} m</b><span>aukštis (vid. ${N.fmtN(ws.hAvg / 100, 2)} m)</span></div><div><b>${eur(priceOf('PAM-08', ws.A))}</b><span>${f1(ws.A)} m² g/b sienelių</span></div></div>`;
    const eC = ew.cutAll != null ? ew.cutAll : ew.cut, eF = ew.fillAll != null ? ew.fillAll : ew.fill;
    if (I.zones.length || eC >= 0.5 || eF >= 0.5) h += `<p class="mu">Žemės balansas: iškasa ${f1(eC)} m³, užpylimas ${f1(eF)} m³ → ${eC >= eF ? 'išvežti ' + f1(eC - eF) : 'atvežti ' + f1(eF - eC)} m³.</p>`;
    h += `</div>`;
    // pamatai ir įšalas
    const FD = T.foundation(p);
    h += `<div><h2>Pamatai ir įšalas</h2><div class="chips">${[100, 110, 120].map((v) => `<button class="chip${FD.Hf === v ? ' on' : ''}" data-sfrost="${v}">Įšalas ${N.fmtN(v / 100, 1)} m</button>`).join('')}</div>`;
    if (FD.profile.length) {
      h += `<div class="kpi" style="margin-top:8px"><div><b>${FD.baseMin === FD.baseMax ? T.fmtZ(FD.baseMin) : T.fmtZ(FD.baseMax) + '…' + T.fmtZ(FD.baseMin)}</b><span>pamatų pado altitudė</span></div><div><b>${f1(FD.natVar / 100)} m</b><span>žemės skirtumas po namu</span></div>${FD.stepped ? `<div><b>${FD.steps}</b><span>${N.ltPlural(FD.steps, 'pakopa', 'pakopos', 'pakopų')} po 30 cm</span></div>` : ''}</div>`;
      if (FD.stepped) h += `<p class="mu">Pakopiniai pamatai: ${f1(FD.concrete)} m³ betono vietoje ${f1(FD.concreteFlat)} m³, jei visas padas būtų giliausiame lygyje (−${f1(FD.concreteFlat - FD.concrete)} m³).</p>`;
      h += profileSvg(FD);
    }
    h += `<div class="${FD.ok ? 'note' : 'warn'}" style="margin-top:8px">${FD.ok ? '✓ ' : '! '}${esc(FD.rule)}${FD.msgs.length ? '<br>' + FD.msgs.map(esc).join('<br>') : ''}</div>`;
    if (fnd === 'PAM-01' && FD.extraAvg >= 5) h += `<p class="mu">Pamatai pagilinti vidutiniškai ${Math.round(FD.extraAvg)} cm – papildoma eilutė sąmatoje.</p>`;
    return h + `</div>`;
  }
  function zoneBlock(app, r) {
    const p = app.p, I = T.info(p);
    const c = G.centroid(r.pts), nat = T.natural(p, c[0], c[1]);
    const on = isFinite(r.grade) && r.grade !== null;
    let h = `<div><h2>Reljefas zonoje</h2><div class="chips"><button class="chip${!on ? ' on' : ''}" data-zg="nat">Natūralus</button><button class="chip${on ? ' on' : ''}" data-zg="avg">Lyginti</button></div>`;
    if (on) {
      h += `<label class="f">Zonos lygis, m (±0,00 – 1 aukšto grindys)<input id="f-zgrade" type="number" step="0.05" value="${(r.grade / 100).toFixed(2)}"></label>`;
      h += `<div class="chips"><button class="chip" data-zg="-30">−30 cm</button><button class="chip" data-zg="-10">−10 cm</button><button class="chip" data-zg="10">+10 cm</button><button class="chip" data-zg="30">+30 cm</button><button class="chip" data-zg="house">Prie namo (−0,15)</button></div>`;
      const z = T.earthworks(p).zones.find((q) => q.id === r.id);
      const rw = T.retainingWalls(p).filter((w) => w.zone === r.id);
      const L = rw.reduce((a, w) => a + w.L, 0) / 100, A = rw.reduce((a, w) => a + (w.L / 100) * ((w.h + 30) / 100), 0), hm = rw.reduce((a, w) => Math.max(a, w.top[0] - w.bot[0], w.top[1] - w.bot[1]), 0);
      if (z) h += `<div class="kpi"><div><b>${f1(z.fill)} m³</b><span>užpylimas</span></div><div><b>${f1(z.cut)} m³</b><span>iškasa</span></div>${L > 0.05 ? `<div><b>${f1(L)} m</b><span>sienelės iki ${N.fmtN(hm / 100, 2)} m · ${eur(priceOf('PAM-08', A))}</span></div>` : ''}</div>`;
      h += `<p class="mu">Natūrali žemė zonos centre ${T.fmtZ(nat)}. ${L > 0.05 ? `Kraštuose, kur skirtumas > ${I.ret} cm, – atraminės sienelės.` : `Skirtumas ≤ ${I.ret} cm – kraštai išlyginami šlaitu.`}</p>`;
    } else h += `<p class="mu">Natūrali žemė zonos centre ${T.fmtZ(nat)}. „Lyginti“ – zona tampa horizontali (terasa kieme).</p>`;
    return h + '</div>';
  }
  wrap(A, 'panelSel', function (orig) {
    let h = orig.call(this);
    const s = this.sel;
    if (s && s.kind === 'room' && this.step === 'ext') {
      const r = this.selObj();
      if (r && (r.level || 0) === 0 && N.isOutdoor(r) && r.type !== 'pool' && r.pts.length >= 3) h += zoneBlock(this, r);
    }
    return h;
  });
  wrap(A, 'panelClick', function (orig, e) {
    const b = e.target.closest('button');
    const d = b ? b.dataset : {};
    if (!(d.stalus || d.sfrost || d.zg || d.zsel)) return orig.call(this, e);
    if (d.zsel) return this.select({ kind: 'room', id: d.zsel });
    if (this.locked) return this.lockedToast();
    const p = this.p;
    if (d.stalus) { site(p).talus = d.stalus === '1'; return this.commit(); }
    if (d.sfrost) { site(p).frost = +d.sfrost; return this.commit(); }
    const r = this.selObj();
    if (!r) return;
    if (d.zg === 'nat') delete r.grade;
    else if (d.zg === 'avg') { let a = 0; r.pts.forEach((v) => (a += T.natural(p, v[0], v[1]))); r.grade = Math.round(a / r.pts.length / 5) * 5; }
    else if (d.zg === 'house') r.grade = -15;
    else r.grade = Math.round((isFinite(r.grade) ? r.grade : T.natural(p, ...G.centroid(r.pts))) + +d.zg);
    return this.commit();
  });
  /* Aukščių skirtumas: slankiklis (gyvai – tik planas ir 3D, skydelis nepiešiamas iš naujo) ir skaičius metrais. */
  wrap(A, 'panelInput', function (orig, e, live) {
    const el = e.target;
    if (el.id === 'f-gstep') { if (live) return; return buildGrid(this, parseFloat(String(el.value).replace(',', '.')) * 100); }
    if (/^f-gz-/.test(el.id)) {
      if (live) return;
      if (this.locked) return this.lockedToast();
      const q = (site(this.p).points || []).find((u) => u.id === el.id.slice(5)), v = parseFloat(String(el.value).replace(',', '.'));
      if (q && isFinite(v)) { q.z = Math.round(Math.max(-2000, Math.min(2000, v * 100))); markCustom(this.p); this.commit(); }
      return;
    }
    if (el.id !== 'f-rdz' && el.id !== 'f-rdzn') return orig.call(this, e, live);
    if (this.locked) return this.lockedToast();
    const p = this.p, R = site(p).relief, v = parseFloat(String(el.value).replace(',', '.'));
    if (!R || !isFinite(v)) return;
    R.dz = Math.round(Math.max(0, Math.min(600, el.id === 'f-rdzn' ? v * 100 : v)) / 10) * 10;
    site(p).points = T.presetPoints(p, R.key, R);
    if (live) {
      p._rev = (p._rev || 0) + 1;
      const n = document.getElementById('f-rdzn'), r = document.getElementById('f-rdz');
      if (n && el.id === 'f-rdz') n.value = (R.dz / 100).toFixed(1);
      if (r && el.id === 'f-rdzn') r.value = R.dz;
      this.plan.renderSoon(); if (this.v3) this.v3.setProject(p);
      return;
    }
    this.commit();
  });
  wrap(A, 'panelInput', function (orig, e, live) {
    if (e.target.id !== 'f-zgrade') return orig.call(this, e, live);
    if (live) return;
    if (this.locked) return this.lockedToast();
    const r = this.selObj(), v = parseFloat(String(e.target.value).replace(',', '.'));
    if (r && isFinite(v)) { r.grade = Math.round(Math.max(-1500, Math.min(1500, v * 100))); this.commit(); }
  });
})();
