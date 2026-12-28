/* Modulis C (agentas MC): išorės skydelio fasado zonų, stogo dangos ribų ir masinio langų keitimo valdikliai.
   Skaičiavimai – N.Core.facade (core/facade.js); čia tik HTML ir paspaudimai. app.js panelExt / click / input kviečia:
   N.FacadeUI.block(app), coverAttr(p, id), coverWarn(app), canCover(app, id), click(app, d), change(app, id, el). */
(function () {
  const N = window.N;
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const F = () => N.Core && N.Core.facade;
  const eur = (v) => Math.round(v).toLocaleString('lt-LT').replace(/ /g, ' ') + ' €';
  const PLINTH_MATS = [[null, 'Dažytas / dekoratyvinis'], ['fac-brick-red', 'Klinkeris raudonas'], ['fac-brick-grey', 'Klinkeris pilkas'], ['fac-stone', 'Akmuo'], ['same', 'Fasadas iki žemės']];
  const PLINTH_H = [45, 60, 80];
  const ACC_ON = [['auto', 'Automatiškai'], ['gables', 'Frontonai'], ['entrance', 'Įėjimo siena'], ['none', 'Be akcentų']];

  const UI = (N.FacadeUI = {});
  /* R4 (naujokas): keičiant stogo tipą keičiasi tik stogas. „Automatiškai“ akcentą deda ant frontonų, o jų neradus – ant įėjimo
     sienos, todėl keturšlaitis perdažydavo sienas. Prieš pakeitimą (capture – anksčiau už app.js) dabartinė vieta užfiksuojama. */
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('button[data-roof]'), p = N.App && N.App.p;
    if (!b || !p || !(N.ROOF_TYPES || {})[b.dataset.roof] || b.dataset.roof === p.roof.type || N.App.viewOnly) return;
    const on = F().placement(p).on; // be akcento – 'none', tada nieko nefiksuojame
    if (on !== 'none') (p.exterior || (p.exterior = {})).accentOn = on;
  }, true);
  const sgn = (v) => (v == null ? '…' : (v > 0.5 ? '+' : v < -0.5 ? '−' : '±') + Math.round(Math.abs(v)).toLocaleString('lt-LT').replace(/ /g, ' ') + ' €');
  /** Išorės konfigūratorius: 1) stilius, 2) fasado / stogo / langų / cokolio variantai; prie kiekvieno – kainos pokytis (skaičiuojamas atidarius). */
  UI.configurator = (app) => {
    const FZ = F();
    if (!FZ) return '';
    const p = app.p, C0 = UI._cfgCache && UI._cfgCache.rev === p._rev ? UI._cfgCache : null;
    const sd = (k) => (C0 && C0.styles ? (C0.styles.find((x) => x.key === k) || {}).delta : null);
    const vd = (g, id) => { const G = C0 && C0.vars && C0.vars.find((x) => x.key === g); const o = G && G.options.find((x) => String(x.id) === String(id)); return o ? o.delta : null; };
    let h = `<details id="fac-cfg" style="margin-top:6px"${UI.openCfg ? ' open' : ''} ontoggle="N.FacadeUI.openCfg=this.open; if (this.open) N.FacadeUI.fill(N.App)"><summary><b>${t('Išorės konfigūratorius')}</b> – ${t('stilius ir variantai su kainos pokyčiu')}</summary>`;
    h += `<p class="mu" style="margin:8px 0 4px">1. ${t('Stilius')}</p><div class="chips">${Object.keys(N.STYLES || {}).map((k) => `<button class="chip${p.style === k ? ' on' : ''}" data-fstyle="${k}">${esc(t(N.STYLES[k].name))} <span class="mu" data-fd="s:${k}">${sgn(sd(k))}</span></button>`).join('')}</div>`;
    FZ.variantGroups(p).forEach((g, i) => {
      h += `<p class="mu" style="margin:8px 0 4px">${i + 2}. ${esc(g.title)}</p><div class="chips">${g.options.map((o) => `<button class="chip${String(o.id) === String(g.cur) || (o.id == null && g.cur == null) ? ' on' : ''}" data-fvar="${g.key}|${o.id == null ? '' : o.id}">${esc(o.label)} <span class="mu" data-fd="v:${g.key}|${o.id == null ? '' : o.id}">${sgn(vd(g.key, o.id))}</span></button>`).join('')}</div>`;
    });
    h += `<p class="mu" style="margin-top:6px">${t('Pokytis – kiek pasikeistų visa sąmata pasirinkus (tas pats skaičiavimas kaip pritaikius).')}</p></details>`;
    if (UI.openCfg && !C0) setTimeout(() => UI.fill(app), 30);
    return h;
  };
  /** Kainos pokyčių skaičiavimas (ne pagrindiniame piešime) ir įrašymas į mygtukus. */
  UI.fill = (app) => {
    const FZ = F(), p = app && app.p;
    if (!FZ || !p) return;
    const rev = p._rev;
    if (!(UI._cfgCache && UI._cfgCache.rev === rev)) {
      const base = N.estimate(p).total;
      UI._cfgCache = { rev, styles: FZ.styleOptions(p, { base }), vars: FZ.variants(p, { base }) };
    }
    const C0 = UI._cfgCache;
    document.querySelectorAll('[data-fd]').forEach((e) => {
      const [kind, rest] = e.dataset.fd.split(':');
      let v = null;
      if (kind === 's') v = (C0.styles.find((x) => x.key === rest) || {}).delta;
      else { const [g, id] = rest.split('|'); const G = C0.vars.find((x) => x.key === g); const o = G && G.options.find((x) => String(x.id == null ? '' : x.id) === id); v = o ? o.delta : null; }
      e.textContent = sgn(v);
    });
  };
  /** Fasado taisyklių (N.Core.Rules, scope 'facade') pažeidimai su „Pataisyti“. */
  UI.rulesBlock = (app) => {
    const FZ = F();
    if (!FZ || !FZ.rules) return '';
    const V = FZ.rules(app.p).violations;
    return V.map((v, i) => `<div class="warn" data-frule="${v.id}">${v.level === 'block' ? '⛔ ' : ''}${esc(v.msg)}${v.assumption ? ` <span class="mu">(${t('prielaida – tikslinama')})</span>` : ''}${v.fix ? ` <button class="btn sm" data-ffix="${i}">${esc(t(v.fix.label))}</button>` : ''}</div>`).join('');
  };
  /** R-WIN-HST-WALL (block): ar galima pasirinkti lango stilių. */
  UI.canWinStyle = (app, o, style) => {
    const FZ = F();
    if (!FZ || !o) return true;
    const r = FZ.winStyleOk(app.p, o, style);
    if (!r.ok && app.toast) app.toast(t('Negalima: {r}.', { r: r.reason }));
    return r.ok;
  };
  /** Fasado zonų blokas (akcentai, cokolis, zonų plotai, visų langų profilis). */
  UI.block = (app) => {
    const FZ = F();
    if (!FZ) return '';
    const p = app.p, ex = p.exterior || {}, c = FZ.cfg(p);
    const Z = FZ.zones(p);
    const sw = N.matsOf('facade').map((m) => `<button class="swb${c.accent === m.id ? ' on' : ''}" data-faccent="${m.id}"><canvas data-sw="${m.id}" width="80" height="44"></canvas>${esc(m.short)}</button>`).join('');
    let h0 = UI.configurator(app) + UI.rulesBlock(app);
    // akcentų ir cokolio valdikliai – suskleidžiami (T14: skydelio aukštis); atidarymo būsena išlieka perpiešiant skydelį
    let h = h0 + `<details id="fac-zones-ui" style="margin-top:14px"${UI.open ? ' open' : ''} ontoggle="N.FacadeUI.open=this.open"><summary><b>${t('Fasado zonos: akcentai ir cokolis')}</b></summary><h2 style="margin-top:10px">${t('Akcentai')}</h2><div class="chips"><button class="chip${!c.accent ? ' on' : ''}" data-faccent="none">${t('Be akcentų')}</button>${ACC_ON.filter((x) => x[0] !== 'none').map(([k, n]) => `<button class="chip${c.accent && c.accentOn === k ? ' on' : ''}" data-faccon="${k}">${t(n)}</button>`).join('')}</div><div class="sw">${sw}</div>`;
    h += `<h2 style="margin-top:14px">${t('Cokolio medžiaga ir aukštis')}</h2><div class="chips">${PLINTH_MATS.map(([k, n]) => `<button class="chip${(ex.plinthMat || null) === k ? ' on' : ''}" data-fplmat="${k || 'paint'}">${t(n)}</button>`).join('')}</div>`;
    h += `<div class="chips">${PLINTH_H.map((v) => `<button class="chip${c.plinthH === v ? ' on' : ''}" data-fplh="${v}">${v} cm</button>`).join('')}</div></details>`;
    // zonų santrauka
    const roles = { main: 0, accent: 0, gable: 0, plinth: 0 };
    Z.walls.concat(Z.gables).forEach((w) => w.zones.forEach((z) => { roles[z.role] = (roles[z.role] || 0) + z.area; }));
    const nm = { main: 'Pagrindinė dalis', accent: 'Akcentai', gable: 'Frontonai', plinth: 'Cokolis' };
    h += `<p class="mu" id="fac-zones">${t('Zonos')}: ${Object.entries(roles).filter(([, a]) => a > 0.05).map(([r, a]) => `${t(nm[r])} ${N.fmtN(a, 1)} m²`).join(' · ')}</p>`;
    const fr = FZ.check(p).filter((x) => x.level === 'warn');
    if (fr.length) h += fr.map((x) => `<div class="warn">${esc(x.text)}</div>`).join('');
    // visų langų profilis (masinis keitimas)
    const U = FZ.windowsU(p);
    if (U.n) {
      const frames = new Set(p.openings.filter((o) => o.kind === 'window').map((o) => o.frame || 'pvc'));
      const cur = frames.size === 1 ? [...frames][0] : '';
      h += `<label class="f" style="margin-top:12px">${t('Visų langų profilis')} (${U.n})<select id="f-winframe">${cur ? '' : `<option value="" selected>${t('Skirtingi')}</option>`}${Object.entries(N.WIN_FRAMES).map(([k, v]) => `<option value="${k}" ${cur === k ? 'selected' : ''}>${esc(t(v.name))}</option>`).join('')}</select></label><p class="mu" id="fac-winu">Uw ${N.fmtN(U.avg, 2)} W/(m²·K)</p>`;
    }
    return h;
  };
  /** Dangos mygtuko atributai: už nuolydžio ribų – disabled (R-ROOF-PITCH, block). */
  UI.coverAttr = (p, id) => {
    const FZ = F();
    if (!FZ) return '';
    const ok = FZ.coverOk(p, id, p.roof);
    return ok.ok ? '' : ` disabled aria-disabled="true" data-blocked="1" title="${esc(t('Netinka: {r}', { r: ok.reason }))}" style="opacity:.4;cursor:not-allowed"`;
  };
  /** Įspėjimas ir pasiūlymas, kai esama danga už nuolydžio ribų. */
  UI.coverWarn = (app) => {
    const FZ = F();
    if (!FZ) return '';
    const p = app.p, R = p.roof || {};
    const rt = N.ROOF_TYPES[R.type] || {};
    if (!rt.pitched) return '';
    const ok = FZ.coverOk(p, R.cover, R);
    if (ok.ok) return '';
    const sg = FZ.suggestCover(p, R);
    const m = sg && N.MAT[sg];
    return `<div class="warn" id="coversuggest">${esc(t('Danga „{d}“ netinka: {r}.', { d: (N.MAT[R.cover] || {}).name || R.cover, r: ok.reason }))}${m ? ` <button class="btn sm" data-cover="${sg}">${esc(t('Rinktis „{d}“', { d: m.name }))}</button>` : ''}</div>`;
  };
  UI.canCover = (app, id) => {
    const FZ = F();
    if (!FZ) return true;
    const ok = FZ.coverOk(app.p, id, app.p.roof);
    if (!ok.ok && app.toast) app.toast(t('Danga „{d}“ netinka: {r}.', { d: (N.MAT[id] || {}).name || id, r: ok.reason }));
    return ok.ok;
  };
  UI.click = (app, d) => {
    const p = app.p, ex = (p.exterior = p.exterior || {});
    if (d.fstyle) { if (F().applyPalette(p, d.fstyle) >= 0) p.style = d.fstyle; app.commit(); return true; }
    if (d.fvar) { const [g, id] = d.fvar.split('|'); if (g === 'windows') F().massWindows(p, { frame: id }); else F().applyVariant(p, g, id === '' ? null : id); app.commit(); return true; }
    if (d.ffix != null) { const V = F().rules(p).violations, v = V[+d.ffix]; if (v && N.Core.Rules.fix(v, { p })) app.commit(); return true; }
    if (d.faccent) { if (d.faccent === 'none') ex.accent = null; else { ex.accent = d.faccent; if (ex.accentOn === 'none') ex.accentOn = 'auto'; } app.commit(); return true; }
    if (d.faccon) { ex.accentOn = d.faccon; if (!ex.accent) ex.accent = ex.upper || 'fac-wood-natural'; app.commit(); return true; }
    if (d.fplmat) { if (d.fplmat === 'paint') delete ex.plinthMat; else ex.plinthMat = d.fplmat; app.commit(); return true; }
    if (d.fplh) { const v = +d.fplh; if (v === 45) delete ex.plinthH; else ex.plinthH = v; app.commit(); return true; }
    return false;
  };
  UI.change = (app, id, el) => {
    if (id !== 'f-winframe' || !el || !el.value || !F()) return false;
    const r = F().massWindows(app.p, { frame: el.value });
    app.commit();
    if (app.toast) app.toast(t('Pakeista langų: {n}. Uw {u}, klasė {c}, sąmata {s} ({ms} ms).', { n: r.n, u: N.fmtN(r.Uw, 2), c: r.cls || '—', s: eur(r.total), ms: Math.round(r.ms) }));
    return true;
  };
})();

/* Modulis C: lapas „Fasadų zonos“ (brėžiniai, PDF, DXF) – keturi fasadai, zonos nuspalvintos medžiagų spalvomis, lentelė: medžiaga, zona, m² pagal fasadą, kaina.
   Geometrija – tie patys fasadų paviršiai kaip fasadų brėžiniuose (N.Drawings._internal.exteriorFaces, zonos – N.Core.facade). */
(function () {
  const N = window.N, DR = N.Drawings;
  if (!DR || !DR.lib || !DR._internal) return;
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const { Out } = DR.lib;
  const SIDES = ['S', 'E', 'N', 'W'];
  const SN = { S: 'Pietų', E: 'Rytų', N: 'Šiaurės', W: 'Vakarų' };
  const PRJ = { S: (q) => [q[0], q[1]], N: (q) => [-q[0], -q[1]], E: (q) => [-q[1], q[0]], W: (q) => [q[1], -q[0]] }; // [h, gylis]
  const VIS = { S: (n) => n[1] > 0.02, N: (n) => n[1] < -0.02, E: (n) => n[0] > 0.02, W: (n) => n[0] < -0.02 };
  const n2 = (v, d = 1) => (+v).toFixed(d).replace('.', ',');
  const eur = (v) => Math.round(v).toLocaleString('lt-LT').replace(/ /g, ' ');
  const unitOf = (code, mult) => (N.Core.PriceBook ? N.Core.PriceBook.unit(code, mult || 1).t : 0);

  /** Zonų lentelė: [{key, role, mat, code, name, color, bySide: {S, E, N, W} m², area, unit, cost}] + iš viso. */
  function table(p) {
    const F = N.Core.facade, Z = F.zones(p);
    const rows = new Map();
    Z.walls.concat(Z.gables).forEach((w) => w.zones.forEach((z) => {
      if (!(z.area > 0.005)) return;
      const k = z.role + '|' + (z.mat || z.code);
      const m = N.MAT[z.mat];
      const r = rows.get(k) || { key: k, role: z.role, mat: z.mat, code: z.code, mult: z.mult, name: m ? m.name : t('Cokolio apdaila (dažyta / dekoratyvinis tinkas)'), color: m ? m.color : F.plinthInfo(p).color, bySide: { S: 0, E: 0, N: 0, W: 0 }, area: 0 };
      if (w.dir) r.bySide[w.dir] += z.area;
      r.area += z.area;
      rows.set(k, r);
    }));
    const L = [...rows.values()].sort((a, b) => ['main', 'accent', 'gable', 'plinth'].indexOf(a.role) - ['main', 'accent', 'gable', 'plinth'].indexOf(b.role) || b.area - a.area);
    L.forEach((r) => { r.unit = unitOf(r.code, r.mult); r.cost = r.unit * r.area; });
    return { rows: L, area: L.reduce((s, r) => s + r.area, 0), cost: L.reduce((s, r) => s + r.cost, 0) };
  }

  function build(p, arg, S) {
    const out = new Out(S);
    const F = N.Core.facade;
    if (!F || !N.groundLevels(p).length) { out.tx(0, 0, t('Plane dar nėra patalpų'), { h: 3.5 }); return { out, info: {} }; }
    const { faces } = DR._internal.exteriorFaces(p);
    const colOf = (f) => {
      if (f.kind === 'win' || f.kind === 'door') return f.kind === 'win' ? '#bcd3e3' : '#8a6a4f';
      if (f.zone && f.mat && N.MAT[f.mat]) return N.MAT[f.mat].color;
      if (f.zone === 'plinth') return F.plinthInfo(p).color;
      return f.f || '#dddddd';
    };
    const cells = SIDES.map((s) => {
      const vis = faces.filter((f) => !f.base && f.kind !== 'roofbot' && VIS[s](f.n)).map((f) => {
        const P = f.P.map((q) => { const r = PRJ[s](q); return [r[0], q[2], r[1]]; });
        return { f, P, d: P.reduce((a, q) => a + q[2], 0) / P.length + (f.kind === 'win' || f.kind === 'door' ? 0.5 : 0) };
      }).sort((a, b) => a.d - b.d);
      let h0 = Infinity, h1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      vis.forEach((v) => v.P.forEach((q) => { h0 = Math.min(h0, q[0]); h1 = Math.max(h1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }));
      return { s, vis, h0, h1, z0, z1 };
    });
    const gap = out.u(18);
    const cw = Math.max(...cells.map((c) => c.h1 - c.h0)), ch = Math.max(...cells.map((c) => c.z1 - c.z0));
    cells.forEach((c, i) => {
      const ox = (i % 2) * (cw + gap) - c.h0, oy = -Math.floor(i / 2) * (ch + gap + out.u(8)) - c.z0;
      c.vis.forEach(({ f, P }) => out.pl(P.map((q) => [ox + q[0], oy + q[1]]), 'thin', { f: colOf(f), L: 'FASADAI' }));
      out.ln([ox + c.h0 - out.u(3), oy + c.z0], [ox + c.h1 + out.u(3), oy + c.z0], 'view', { L: 'FASADAI' });
      out.tx(ox + (c.h0 + c.h1) / 2, oy + c.z0 - out.u(6), t(SN[c.s] + ' fasadas'), { h: 2.8, b: true, L: 'TEKSTAS' });
    });
    // lentelė
    const T = table(p);
    const yT = -2 * (ch + gap + out.u(8)) + out.u(4);
    const COLS = [8, 92, 26, 18, 18, 18, 18, 22, 24, 26]; // mm
    const head = ['', t('Medžiaga'), t('Zona'), 'P, m²', 'R, m²', 'Š, m²', 'V, m²', t('Iš viso, m²'), t('Kaina, €/m²'), t('Suma, €')];
    const RH = 6;
    const W = COLS.reduce((a, b) => a + b, 0);
    const row = (j, vals, o = {}) => {
      const y = yT - out.u(RH * j);
      let x = 0;
      vals.forEach((v, i) => {
        const cwm = COLS[i];
        if (i === 0 && o.color) out.rect(out.u(x + 1.5), y - out.u(1), out.u(x + cwm - 1.5), y - out.u(RH - 1), 'thin', { f: o.color, L: 'TEKSTAS' });
        else if (v !== '') { const right = i >= 3; out.tx(out.u(right ? x + cwm - 1.5 : x + 1.5), y - out.u(RH / 2 + 0.9), String(v), { h: 2.2, a: right ? 'end' : 'start', b: !!o.b, L: 'TEKSTAS' }); }
        x += cwm;
      });
      out.ln([0, y - out.u(RH)], [out.u(W), y - out.u(RH)], 'thin', { L: 'TEKSTAS' });
    };
    const RN = { main: t('pagrindinė'), accent: t('akcentai'), gable: t('frontonai'), plinth: t('cokolis') };
    row(0, head, { b: true });
    T.rows.forEach((r, j) => row(j + 1, ['', r.name, RN[r.role] || r.role, n2(r.bySide.S), n2(r.bySide.E), n2(r.bySide.N), n2(r.bySide.W), n2(r.area), eur(r.unit), eur(r.cost)], { color: r.color }));
    row(T.rows.length + 1, ['', t('Iš viso fasado apdaila'), '', '', '', '', '', n2(T.area), '', eur(T.cost)], { b: true });
    return { out, info: { fzones: { rows: T.rows.length, area: T.area, cost: T.cost, sides: cells.map((c) => ({ s: c.s, faces: c.vis.length })) } } };
  }

  DR.kinds.fzones = {
    scales: [100, 150, 200, 250, 300],
    sub: t('Fasado zonos: medžiagos, plotai be angų ir apdailos kaina (be šiltinimo)'),
    list: (p) => (N.Core && N.Core.facade && N.groundLevels(p).length ? [0] : []),
    title: () => t('Fasadų zonos'),
    num: () => 'A-F0',
    build: (p, arg, S) => build(p, arg, S || 100),
    notes: () => [
      t('Zonos ir plotai – iš to paties fasado modelio kaip sąmata ir 3D (N.Core.facade): pagrindinė dalis, akcentai, frontonai, cokolis; plotai be langų ir durų.'),
      t('Kaina – apdailos sąmatos eilutės vieneto kaina (medžiagos + darbas) × plotas; šiltinimas (FAS-05, SIL-*) – atskiromis sąmatos eilutėmis.'),
      t('Spalvos – medžiagų spalvos; tikslų atspalvį derinti su gamintojo pavyzdžiais.'),
    ],
  };
  N.FacadeSheet = { table, build };
})();
