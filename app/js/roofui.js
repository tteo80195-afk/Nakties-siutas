/* Namo konfigūratorius — stogo kraštinės, atskiri stogai ir plokščių stogų nustatymai (3 žingsnis „Išorė“).
   Įkeliama po siteplan.js; praplečia N.App ir N.Plan2D metodus. Geometrija – roofgeo.js (N.RoofGeo).
   Plane: spustelėjus stogo kraštą jis pažymimas; spustelėjus pažymėtą dar kartą – šlaitas ↔ frontonas. */
(function () {
  const N = window.N, A = N.App, P2 = N.Plan2D && N.Plan2D.prototype, RG = N.RoofGeo, G = N.G, esc = N.esc;
  if (!A || !P2 || !RG) return;
  const f1 = (v) => N.fmtN(v, 1);
  const wrap = (obj, name, fn) => { const o = obj[name]; obj[name] = function (...a) { return fn.call(this, o, ...a); }; };
  const KINDS = { roofedge: 1, roofpart: 1 };

  const css = `
  .r-edge{stroke:none;cursor:pointer;vector-effect:non-scaling-stroke}
  .r-edge.slope{fill:rgba(42,111,176,.16)}
  .r-edge.gable{fill:rgba(214,120,40,.30)}
  .r-edge.half{fill:rgba(140,80,190,.26)}
  .r-edge:hover{fill-opacity:1;stroke:#2d7ff9;stroke-width:1.5px}
  .r-edge.on{stroke:#2d7ff9;stroke-width:3px}
  .r-elab{font-weight:600;pointer-events:none;paint-order:stroke;stroke:light-dark(#fff,#1d1f22);stroke-width:3px;stroke-linejoin:round;fill:light-dark(#2a4d73,#9cc3ea)}
  .r-elab.gable{fill:light-dark(#9a4f12,#f0b27a)}
  .r-elab.half{fill:light-dark(#6a3796,#cfa6f0)}
  .r-raf{fill:none;stroke:light-dark(#a8702f,#d8a465);stroke-width:1.2px;vector-effect:non-scaling-stroke;pointer-events:none}
  .r-raf.m{stroke-width:3px;stroke:light-dark(#7a4d1c,#e7b77c)}
  .r-ln{fill:none;vector-effect:non-scaling-stroke;pointer-events:none}
  .r-ln.ridge{stroke:light-dark(#3a3d41,#c9ccd1);stroke-width:1.6px}
  .r-ln.hip{stroke:light-dark(#6b6f75,#a4a8ad);stroke-width:1.1px}
  .r-ln.valley{stroke:#2a6fb0;stroke-width:1.4px;stroke-dasharray:6 3}
  .r-ln.flash{stroke:#7a7f87;stroke-width:3px;stroke-linecap:round}
  .r-part{fill:rgba(60,150,90,.07);stroke:#3c965a;stroke-width:1.6px;stroke-dasharray:7 4;vector-effect:non-scaling-stroke;pointer-events:none}
  .r-part.on{stroke:#2d7ff9;stroke-width:3px;fill:rgba(45,127,249,.08)}
  .r-plab{fill:#2f7a49;font-weight:700;cursor:pointer;paint-order:stroke;stroke:light-dark(#fff,#1d1f22);stroke-width:3px;stroke-linejoin:round}
  .r-drain{fill:light-dark(#fff,#24272b);stroke:#2a6fb0;stroke-width:1.4px;vector-effect:non-scaling-stroke;pointer-events:none}
  .r-fall{stroke:#2a6fb0;stroke-width:1.3px;fill:none;vector-effect:non-scaling-stroke;pointer-events:none}
  .r-fallh{fill:#2a6fb0;pointer-events:none}
  `;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------- Pagalbinės ---------- */
  const DIR_DEG = { N: 0, E: 90, S: 180, W: 270 };
  const WIND = ['šiaurinis', 'šiaurės rytų', 'rytinis', 'pietryčių', 'pietinis', 'pietvakarių', 'vakarinis', 'šiaurės vakarų'];
  const sideName = (p, dir) => {
    const north = +((p.site || {}).north) || 0;
    const b = (((DIR_DEG[dir] - north) % 360) + 360) % 360;
    return WIND[Math.round(b / 45) % 8] + ' kraštas';
  };
  const FALLS = [['auto', 'Į vidurį (įlajos viduryje)'], ['N', 'Į viršų plane'], ['E', 'Į dešinę'], ['S', 'Į apačią'], ['W', 'Į kairę']];
  const PARAPETS = [0, 30, 45, 60, 90];
  const roofRec = (p, id) => RG.model(p).roofs.find((r) => r.id === id);
  const fmtLen = (v) => f1(v) + ' m';
  function qSummary(q) {
    if (!q) return '';
    const it = [];
    if (q.area) it.push(`<div><b>${f1(q.area)} m²</b><span>stogo plotas</span></div>`);
    if (q.ridge + q.top >= 0.1) it.push(`<div><b>${fmtLen(q.ridge + q.top)}</b><span>kraigai</span></div>`);
    if (q.hip >= 0.1) it.push(`<div><b>${fmtLen(q.hip)}</b><span>briaunos</span></div>`);
    if (q.valley >= 0.1) it.push(`<div><b>${fmtLen(q.valley)}</b><span>slėniai</span></div>`);
    if (q.flash >= 0.1) it.push(`<div><b>${fmtLen(q.flash)}</b><span>apskarda prie sienos</span></div>`);
    if (q.coping >= 0.1) it.push(`<div><b>${fmtLen(q.coping)}</b><span>parapeto skarda</span></div>`);
    if (q.drains) it.push(`<div><b>${q.drains} vnt.</b><span>įlajos</span></div>`);
    return it.length ? `<div class="kpi" style="margin-top:10px">${it.join('')}</div>` : '';
  }
  const qOf = (p, id) => { const Q = RG.quantities(p); return id === 'main' ? Q.main : Q.parts.find((q) => q.id === id); };
  const chips = (list, cur, attr, extra = '') => `<div class="chips">${list.map(([k, v]) => `<button class="chip${String(cur) === String(k) ? ' on' : ''}" data-${attr}="${k}"${extra}>${esc(v)}</button>`).join('')}</div>`;
  function flatBlock(R, target) {
    const ph = RG.parapetH(R);
    let h = `<h2 style="margin-top:10px">Parapetas</h2>${chips(PARAPETS.map((v) => [v, v ? v + ' cm' : 'Be parapeto']), ph, 'rpar', ` data-rt="${target}"`)}`;
    h += `<label class="f">Parapeto aukštis, cm (tikslus)<input id="f-rparap" type="number" min="0" max="120" step="5" data-act="parapet" data-rt="${target}" value="${ph}"></label>`;
    h += `<h2 style="margin-top:8px">Nuolydis ${RG.FALL_PCT} % ir įlajos</h2>${chips(FALLS, R.fall && R.fall !== 'auto' ? R.fall : 'auto', 'rfall', ` data-rt="${target}"`)}`;
    h += `<p class="mu">Vidinės įlajos su šildymu, skaičius – pagal plotą (1 įlaja ~150 m²), ir avarinis persipylimas per parapetą. ${ph ? 'Parapetas uždengiamas skarda.' : 'Be parapeto – stogo kraštas su lašų skarda.'}</p>`;
    return h;
  }

  /** Galų forma vienu paspaudimu: visi galiniai kraštai – frontonai / pusvalmiai / šlaitai (valmas). Pagal kraštų režimus (RG.setEdge). */
  function endsBlock(p, id) {
    const rec = roofRec(p, id), E = rec ? (rec.edges || []).filter((e) => e.isEnd) : [];
    if (!E.length) return '';
    const modes = E.map((e) => e.mode), cur = modes.every((x) => x === modes[0]) ? modes[0] : '';
    return `<h2 style="margin-top:10px">Galų forma</h2>${chips([['gable', 'Frontonai'], ['half', 'Pusvalmiai (nupjauti frontonai)'], ['slope', 'Valmas (šlaitai)']], cur, 'rends', ` data-rt="${id}"`)}`;
  }
  function setEnds(app, id, mode) {
    const p = app.p, R = id === 'main' ? p.roof : (p.roofs || []).find((r) => r.id === id), rec = roofRec(p, id);
    if (!R || !rec) return;
    (rec.edges || []).filter((e) => e.isEnd).forEach((e) => RG.setEdge(R, e, mode === (e.def || 'gable') && !e.set ? null : { mode }));
    app.commit();
  }

  /* ---------- Skydeliai ---------- */
  function roofExtra(app) {
    const p = app.p, R = p.roof;
    const m = RG.model(p);
    let h = '';
    if (m.main && m.main.pitched) {
      const n = (R.edges || []).length;
      h += R.type === 'barn' ? `<p class="mu" style="margin-top:8px">Barnhouse: galuose visada frontonai ir be karnizų (todėl valmų nėra). Spustelėję šoninį kraštą plane galite nustatyti jo nuolydį – nesimetriškas barnhouse.</p>`
        : `<p class="mu" style="margin-top:8px">Spustelėkite stogo kraštą plane: šlaitas, frontonas ar pusvalmis, kiekvienam kraštui – savas nuolydis.</p>`;
      if (n) h += `<div class="row"><button class="btn" data-reall="1">Atstatyti visus kraštus (${n})</button></div>`;
      if (R.type === 'shed') h += `<h2 style="margin-top:10px">Šlaitas žemėja</h2>${chips([['auto', 'Automatiškai'], ['N', 'Į viršų plane'], ['E', 'Į dešinę'], ['S', 'Į apačią'], ['W', 'Į kairę']], R.dir || 'auto', 'rmdir')}`;
      if (R.type === 'gable' || R.type === 'barn' || R.type === 'hip') {
        // #12 (nauji namai 43): stiklinimas atskirai kiekvienam frontonui (pasaulio šalis), #11: savaime atsirandantys 70 × 70 palėpės langeliai – jungiklis
        const gg = (p.exterior || {}).gableGlass, dirs = [['N', 'Šiaurės'], ['S', 'Pietų'], ['E', 'Rytų'], ['W', 'Vakarų']], on = (k) => gg === true || !!(gg && typeof gg === 'object' && (gg[k + '@' + R.id] !== undefined ? gg[k + '@' + R.id] : gg[k]));
        h += `<h2 style="margin-top:10px">Frontonų stiklinimas</h2>${chips([['0', 'Be stiklinimo'], ['1', 'Visi frontonai']], gg === true ? '1' : !gg ? '0' : 'x', 'rgg')}<div class="chips">` + dirs.map(([k, n]) => `<button class="chip${on(k) && gg !== true ? ' on' : ''}" data-rggd="${k}@${R.id}">${n}</button>`).join('') + '</div>';
        const gw = (p.exterior || {}).gableWin; h += `<h2 style="margin-top:10px">Frontonų langeliai (savaime)</h2>${chips([['auto', 'Savaime (70 × 70)'], ['none', 'Be langelių']], gw === 'none' || (gw && gw.mode === 'none') ? 'none' : 'auto', 'rgw')}`;
      }
      if (R.type === 'gable' || R.type === 'hip') h += `<h2 style="margin-top:10px">Kraigo kryptis</h2><div class="chips">${[['auto', 'Automatiškai'], ['along', 'Išilgai (ilgesnės pusės)'], ['across', 'Skersai (pasukta 90°)']].map(([k, n]) => `<button class="chip${(R.ridge || 'auto') === k ? ' on' : ''}" data-act="ridge-dir" data-id="${k}">${esc(n)}</button>`).join('')}</div>`;
      if (R.type === 'gable') h += endsBlock(p, 'main');
      h += qSummary(qOf(p, 'main'));
      h += structBlock(app);
    } else if (m.main && m.main.legacy) {
      if (R.type === 'mansard') { const MS = R.mansard || {}; h += `<h2 style="margin-top:10px">Mansardos šlaitai</h2><div class="g2"><label class="f">Apatinis nuolydis, °<input id="f-mlow" type="number" min="55" max="82" step="1" data-act="mansard-low" value="${MS.low || 72}"></label><label class="f">Viršutinis nuolydis, °<input id="f-mup" type="number" min="8" max="40" step="1" data-act="mansard-up" value="${MS.up || 18}"></label></div><label class="f">Apatinio šlaito aukštis, cm (0 – automatiškai)<input id="f-mh1" type="number" min="0" max="400" step="10" data-act="mansard-h1" value="${MS.h1 || 0}"></label>`; }
      h += `<div class="note" style="margin-top:8px">${esc(LEGACY_WHY[R.type] || 'Šiam stogo tipui kraštų atskirai keisti negalima.')}</div>`;
    } else if (m.main && m.main.flat) {
      h += flatBlock(R, 'main') + qSummary(qOf(p, 'main'));
    }
    return h;
  }
  /* CED-11 / kraštų valdymas: kodėl kai kuriems tipams kraštų keisti negalima */
  const LEGACY_WHY = {
    barn: 'Barnhouse stogas pagal apibrėžimą – dvišlaitis su frontonais ir be karnizų, todėl kraštų tipo keisti negalima. Norėdami valmų ar skirtingų nuolydžių, rinkitės „Dvišlaitis“ su 0 cm karnizu – tada kiekvieną kraštą galima keisti atskirai.',
    butterfly: 'Drugelio (V formos) stogo abu šlaitai krenta į vidurį, į slėnį, o galuose visada frontonai. Galo kraštas šlaitu reikštų vandens nuvedimą į sieną, todėl kraštų keisti negalima. Asimetriškam stogui rinkitės „Vienšlaitis“ arba atskirus stogus.',
    mansard: 'Mansardinio (laužtinio) stogo apatinis status ir viršutinis lėkštas šlaitai priklauso nuo palėpės (mansardos) aukščio ir pusinių sienelių – juos valdo palėpės nustatymai, todėl kiekvieno krašto atskirai keisti negalima.',
  };
  function structBlock(app) {
    const p = app.p, ST = RG.structure(p);
    if (!ST.roofs.length) return '';
    let h = `<h2 style="margin-top:12px">Stogo konstrukcija</h2>${chips(RG.RAFTER_STEPS.map((v) => [v, 'kas ' + v + ' cm']), ST.step, 'rstep')}`;
    ST.roofs.forEach((r) => {
      if (ST.roofs.length > 1) h += `<p class="mu" style="margin:8px 0 2px"><b style="font-weight:600">${esc(r.label)}</b></p>`;
      h += `<div class="kpi"><div><b>${r.rafters.n} vnt</b><span>gegnės ${r.sec.name} mm, ${f1(r.rafters.len)} m</span></div><div><b>${N.fmtN(r.m3, 2)} m³</b><span>mediena C24</span></div></div>`;
      const extra = [];
      if (r.hips.n) extra.push(`briaunos ${r.hips.n} × ${r.hsec.name} (${f1(r.hips.len)} m)`);
      if (r.valleys.n) extra.push(`slėniai ${r.valleys.n} × ${r.hsec.name} (${f1(r.valleys.len)} m)`);
      extra.push(`lotos ${Math.round(r.battens)} m`, `kontrlotos ${Math.round(r.counter)} m`, `plėvelė ${f1(r.membrane)} m²`);
      if (r.tiles) extra.push(`~${r.tiles} čerpių`); else if (r.sheets) extra.push(`skarda ${f1(r.sheets)} m²`);
      if (r.ridgeVent > 0.4) extra.push(`kraigo vėdinimas ${f1(r.ridgeVent)} m`);
      h += `<p class="mu">${extra.join(' · ')}. Tarpatramis ${N.fmtN(r.spanMax / 100, 2)} m${r.sec.support ? ' – reikalinga tarpinė atrama (statramstis ar sąvarža)' : ''}.</p>`;
    });
    h += `<div class="row"><button class="btn${app.showRafters ? ' on' : ''}" data-rshow="1">${app.showRafters ? 'Slėpti gegnes plane' : 'Rodyti gegnių išdėstymą plane'}</button></div>`;
    h += `<p class="mu">Skerspjūvis – iš lentelės pagal tarpatramį (C24, sniego apkrova LT): iki 3,0 m – 50×150, 4,0 m – 50×175, 4,8 m – 50×200, 5,6 m – 63×200, 6,4 m – 75×225. Įvertinimas, ne konstrukcinis skaičiavimas (prielaida – tikslinama su konstruktoriumi).</p>`;
    return h;
  }
  function partsBlock(app) {
    const p = app.p;
    const P = RG.parts(p);
    let h = `<div><h2>Atskiri stogai</h2>`;
    if (P.length) h += '<div class="list">' + P.map((q) => { const Q = qOf(p, q.R.id); return `<button data-rpsel="${esc(q.R.id)}"><b style="font-weight:500">${esc(RG.partLabel(p, q.R))}</b><span>${Q && Q.area ? f1(Q.area) + ' m²' : ''}</span></button>`; }).join('') + '</div>';
    else h += `<p class="mu">Žemesnis plokščias ar vienšlaitis stogas virš garažo ar priestato. Pasirinkite patalpas – jos išimamos iš pagrindinio stogo, sąmatoje atsiranda slėniai ir apskarda prie aukštesnės sienos.</p>`;
    h += `<div class="row"><button class="btn" data-rpadd="1">Pridėti atskirą stogą</button></div></div>`;
    return h;
  }
  function panelEdge(app, e) {
    const p = app.p, R = RG.roofObj(p, e.roof) || {};
    const rec = roofRec(p, e.roof);
    const shed = rec && rec.type === 'shed';
    const barn = rec && rec.type === 'barn';
    const modes = barn ? [] : Object.entries(RG.EDGE_MODES).filter(([k]) => !(shed && k === 'half'));
    const base = R.pitch || 35;
    let h = `<div><h2>Stogo kraštas</h2><p class="mu">${esc(sideName(p, e.dir))} · ${f1(Math.abs(e.s1 - e.s0) / 100)} m${e.roof !== 'main' ? ' · ' + esc(RG.partLabel(p, R)) : ''}</p>`;
    if (barn) h += `<p class="mu">Barnhouse: galuose visada frontonai, karnizų nėra. ${e.isEnd ? 'Galo krašto keisti negalima.' : 'Šoniniam kraštui galima nustatyti savą nuolydį (nesimetriškas barnhouse).'}</p>`;
    if (modes.length) h += `<div class="seg">${modes.map(([k, v]) => `<button class="${e.mode === k ? 'on' : ''}" data-remode="${k}">${v}</button>`).join('')}</div>`;
    if (e.mode !== 'gable' && !(barn && e.isEnd)) h += `<label class="f">Kraštinės nuolydis: <b id="rep">${Math.round(e.pitch)}°</b><input id="f-repitch" type="range" min="10" max="60" step="1" value="${Math.round(e.pitch)}"></label><p class="mu">${e.set && (RG.edgeCfg(R.edges, e) || {}).pitch ? 'Savas nuolydis.' : `Kaip viso stogo (${base}°).`}</p>`;
    else if (!barn) h += `<p class="mu">Frontonas – vertikali siena iki stogo. ${e.isEnd ? '' : 'Šlaitas šioje pusėje dingsta – stogas tampa nesimetriškas.'}</p>`;
    h += `<div class="row">${e.set ? '<button class="btn" data-rereset="1">Kaip viso stogo</button>' : ''}${rec && rec.type !== 'hip' && !barn ? '<button class="btn" data-rerot="1">Pasukti kraigą</button>' : ''}<button class="btn" data-act="tool-select">Baigti</button></div>`;
    h += barn ? '</div>' : `<p class="mu">Patarimas: spustelėkite pažymėtą kraštą dar kartą – šlaitas ir frontonas susikeičia.</p></div>`;
    h += `<div><h2>Stogo kiekiai</h2>${qSummary(qOf(p, e.roof))}</div>`;
    return h;
  }
  function panelPart(app, R) {
    const p = app.p;
    const q = RG.parts(p).find((x) => x.R === R);
    const lvl = q ? N.levelName(q.level) : '';
    const t = RG.PART_TYPES[R.type] ? R.type : 'flat';
    let h = `<div><h2>Atskiras stogas</h2><p class="mu">${esc(RG.partLabel(p, R))}${lvl ? ' · ' + esc(lvl) : ''}</p>`;
    h += `<h2 style="margin-top:10px">Tipas</h2>${chips(Object.entries(RG.PART_TYPES), t, 'rptype')}`;
    if (t === 'gable') h += endsBlock(p, R.id);
    if (t === 'gable' || t === 'hip') h += `<h2 style="margin-top:10px">Kraigo kryptis</h2><div class="chips">${[['auto', 'Automatiškai'], ['along', 'Išilgai'], ['across', 'Skersai']].map(([k, n]) => `<button class="chip${(R.ridge || 'auto') === k ? ' on' : ''}" data-act="ridge-dir" data-id="${k}" data-rt="${esc(R.id)}">${esc(n)}</button>`).join('')}</div>`;
    if (t !== 'flat') {
      // T63: rodomas geometrijos nuolydis (tos pačios tipo ribos kaip pagrindiniam stogui – RG.PITCH_RANGE)
      const pr = RG.pitchRange(t, true), pitch = Math.round(RG.effPitch(Object.assign({}, R, { type: t }), true)), ov = R.overhang != null ? +R.overhang : 30;
      h += `<div class="g2"><label class="f">Nuolydis: <b id="rpp">${pitch}°</b><input id="f-rppitch" type="range" min="${pr ? pr.min : 5}" max="${Math.min(45, pr ? pr.max : 45)}" step="1" value="${pitch}"></label><label class="f">Karnizas: <b id="rpo">${ov} cm</b><input id="f-rpov" type="range" min="0" max="80" step="5" value="${ov}"></label></div>`;
      const cm = RG.pitchWarn ? RG.pitchWarn(R, p) : null; // T62: visi šio stogo šlaitai (ir savo nuolydžio kraštinės)
      if (cm) h += `<div class="warn">Per mažas nuolydis dangai „${esc(cm.name)}“: reikia ne mažiau kaip ${cm.min}°, ${cm.all > 1 && cm.n < cm.all ? `${cm.n} iš ${cm.all} šlaitų – ${cm.pitch}°` : `dabar ${cm.pitch}°`}. Toks stogas gali pratekėti${cm.verify ? ' (riba: prielaida – tikslinama)' : ''}.</div>`;
      if (t === 'shed') h += `<h2 style="margin-top:8px">Šlaitas žemėja</h2>${chips([['auto', 'Nuo namo'], ['N', 'Į viršų plane'], ['E', 'Į dešinę'], ['S', 'Į apačią'], ['W', 'Į kairę']], R.dir || 'auto', 'rpdir')}`;
      h += `<div class="g2"><label class="f">Kraigas žemesnis už įprastą, cm<input id="f-rpdrop" type="number" min="0" max="300" step="10" data-act="ridge-drop" value="${R.ridgeDrop || 0}"></label><label class="f">Frontono iškyša, cm<input id="f-rprake" type="number" min="0" max="120" step="5" value="${R.ovRake != null ? R.ovRake : ''}" placeholder="kaip karnizo"></label></div>`;
      h += `<p class="mu">Kraštus galima keisti plane taip pat kaip pagrindinio stogo.</p>`;
    } else {
      h += `<h2 style="margin-top:8px">Danga</h2>${chips(Object.entries(RG.FINISHES), R.finish || 'membrane', 'rpfin')}`;
      h += flatBlock(R, R.id);
    }
    h += `<label class="f">Stogo / karnizo aukštis (pakeltas virš aukšto viršaus), cm<input id="f-rpraise" type="number" min="-100" max="300" step="5" data-act="roof-raise" value="${R.raise || 0}"></label>`;
    h += `<div class="row"><button class="btn" data-rprooms="1">Keisti patalpas</button><button class="btn danger" data-rpdel="1">Pašalinti</button></div></div>`;
    h += `<div><h2>Kiekiai</h2>${qSummary(qOf(p, R.id))}<p class="mu">Sandūra su aukštesne siena uždengiama apskarda; slėniai – kur stogai susikerta.</p></div>`;
    return h;
  }

  /* Patalpų pasirinkimo langas atskiram stogui. */
  function eligibleRooms(p) {
    const top = N.topLevel(p);
    return p.rooms.filter((r) => r.level >= 0 && (!N.isOutdoor(r) || r.type === 'terrace') && r.pts && r.pts.length >= 3 && (r.level === top || N.coverRects([r.pts], N.levelPolys(p, r.level + 1)).length));
  }
  A.roofPartDialog = function (R) {
    const p = this.p;
    const rooms = eligibleRooms(p);
    if (!rooms.length) { this.toast('Nėra patalpų, virš kurių galima atskiras stogas.'); return; }
    const taken = new Set();
    RG.parts(p).forEach((q) => { if (q.R !== R) q.rooms.forEach((r) => taken.add(r.id)); });
    const cur = new Set(R ? R.rooms : rooms.filter((r) => r.type === 'garage' && !taken.has(r.id)).map((r) => r.id));
    const byL = {};
    rooms.forEach((r) => { (byL[r.level] = byL[r.level] || []).push(r); });
    let h = `<h2>${R ? 'Atskiro stogo patalpos' : 'Atskiras stogas'}</h2><p class="mu">Pažymėkite vieno aukšto patalpas (pvz., garažą). Žemesniame aukšte – tik tos, virš kurių nėra kito aukšto.</p>`;
    Object.keys(byL).sort((a, b) => a - b).forEach((li) => {
      h += `<h2 style="margin-top:8px">${esc(N.levelName(+li))}</h2>` + byL[li].map((r) => `<label class="f"><span><input type="checkbox" name="rr" value="${esc(r.id)}" ${cur.has(r.id) ? 'checked' : ''} ${taken.has(r.id) ? 'disabled' : ''}> ${esc(r.name || (N.ROOM_TYPES[r.type] || {}).name || 'Patalpa')} <span class="mu">${f1(N.Core.areas.roomArea(p, r))} m²${taken.has(r.id) ? ' · jau kitame stoge' : ''}</span></span></label>`).join('');
    });
    if (!R) h += `<label class="f">Stogo tipas<select name="rt">${Object.entries(RG.PART_TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>`;
    h += `<div class="row"><button class="btn primary" value="ok">${R ? 'Išsaugoti' : 'Sukurti'}</button><button class="btn" value="no">Atšaukti</button></div>`;
    this.dialog(h, (v, f) => {
      if (v !== 'ok') return;
      const ids = [...f.querySelectorAll('input[name=rr]:checked')].map((i) => i.value);
      if (!ids.length) { this.toast('Nepažymėta nė viena patalpa.'); return; }
      const lv = p.rooms.find((r) => r.id === ids[0]).level;
      const same = ids.filter((id) => p.rooms.find((r) => r.id === id).level === lv);
      if (same.length < ids.length) this.toast('Atskiras stogas dengia vieno aukšto patalpas – kitų aukštų patalpos praleistos.');
      p.roofs = Array.isArray(p.roofs) ? p.roofs : [];
      if (R) R.rooms = same;
      else {
        const type = (f.querySelector('select[name=rt]') || {}).value || 'flat';
        R = { id: N.uid('rf'), rooms: same, type, pitch: type === 'shed' ? 10 : 30, overhang: 30, finish: 'membrane', parapet: 45, fall: 'auto' };
        p.roofs.push(R);
      }
      this.commit();
      this.select({ kind: 'roofpart', id: R.id });
    });
  };

  /* T2: garažui – atskiras žemesnis stogas, jei jis keltų pagrindinį kraigą (prieš įrašant į istoriją: atšaukimas pašalina abu) */
  wrap(A, 'commit', function (orig, ...a) {
    let R = null;
    try { R = RG.autoGarage && RG.autoGarage(this.p); } catch (e) { console.warn('autoGarage', e); }
    const res = orig.apply(this, a);
    if (R && this.toast) this.toast('Garažui sukurtas atskiras žemesnis stogas – pagrindinio namo kraigas nepakito. Keisti: „Išorė ir aplinka“ → „Atskiri stogai“.');
    return res;
  });

  /* ---------- App: pasirinkimas ---------- */
  wrap(A, 'selObj', function (orig) {
    const s = this.sel;
    if (s && s.kind === 'roofedge') return RG.findEdge(this.p, s);
    if (s && s.kind === 'roofpart') return (this.p.roofs || []).find((r) => r.id === s.id) || null;
    return orig.call(this);
  });
  wrap(A, 'deleteSel', function (orig) {
    const s = this.sel;
    if (!s || !KINDS[s.kind]) return orig.call(this);
    if (this.locked) return this.lockedToast();
    const p = this.p;
    if (s.kind === 'roofpart') { p.roofs = (p.roofs || []).filter((r) => r.id !== s.id); this.sel = null; return this.commit(); }
    const e = this.selObj(), R = e && RG.roofObj(p, e.roof);
    if (e && R) { RG.setEdge(R, e, null); this.commit(); }
  });
  wrap(A, 'duplicateSel', function (orig) {
    if (this.sel && KINDS[this.sel.kind]) return;
    return orig.call(this);
  });
  wrap(A, 'panelSel', function (orig) {
    const s = this.sel;
    if (s && KINDS[s.kind]) {
      const o = this.selObj();
      if (!o) { this.sel = null; return this.panelExt(); }
      return s.kind === 'roofedge' ? panelEdge(this, o) : panelPart(this, o);
    }
    return orig.call(this);
  });
  wrap(A, 'panelExt', function (orig) {
    let h = orig.call(this);
    if (KINDS[this.plan.tool] || this.plan.tool === 'roofwin' || this.plan.tool === 'epoint') return h;
    try {
      const x = roofExtra(this);
      let i = h.indexOf('<h2 style="margin-top:14px">Danga</h2>');
      if (i < 0) i = h.indexOf('<h2 style="margin-top:14px">Atviros žemesnių aukštų dalys'); // X (Aruodas): žymeklio „Danga“ skydelyje nebėra – priedai (kraigo kryptis, galai, kraštai) dedami prieš „Atviros žemesnių aukštų dalys“
      if (x && i > 0) h = h.slice(0, i) + x + h.slice(i);
      const j = h.indexOf('<div><h2>Fasadas</h2>');
      const pb = partsBlock(this);
      h = j > 0 ? h.slice(0, j) + pb + h.slice(j) : h + pb;
    } catch (e) { console.error('roofui panel', e); }
    return h;
  });

  /* ---------- App: veiksmai ---------- */
  const edgeOp = (app, fn) => {
    const e = app.selObj();
    const R = e && RG.roofObj(app.p, e.roof);
    if (!e || !R) return;
    fn(e, R);
    app.commit();
    // kraštinė galėjo pasislinkti (kitas stačiakampis) – pasirinkimą laikome pagal tą pačią vietą
    app.sel = { kind: 'roofedge', roof: e.roof, dir: e.dir, at: e.at, m: (e.s0 + e.s1) / 2 };
    app.renderPanel();
    app.plan.render();
  };
  function toggleEdge(app) {
    const rec0 = app.sel && roofRec(app.p, app.sel.roof);
    if (rec0 && rec0.type === 'barn') return app.toast('Barnhouse stogo galuose visada frontonai – galima keisti tik šonų nuolydį.');
    edgeOp(app, (e, R) => {
      const next = e.mode === 'gable' ? 'slope' : 'gable';
      const c = RG.edgeCfg(R.edges, e);
      if (next === e.def && !(c && c.pitch)) RG.setEdge(R, e, null);
      else RG.setEdge(R, e, { mode: next });
    });
  }
  function rotateRidge(app) {
    edgeOp(app, (e, R) => {
      const same = RG.edges(app.p).filter((x) => x.roof === e.roof && x.rect === e.rect);
      // kraigas lygiagretus galams-frontonams → pasukus frontonai atsiduria kitose dviejose kraštinėse
      const endsGable = same.some((x) => x.isEnd && x.mode !== 'slope');
      const sidesGable = same.some((x) => !x.isEnd && x.mode !== 'slope');
      if (!endsGable && !sidesGable) { app.toast('Visi kraštai – šlaitai, kraigo kryptis nesikeičia. Pakeiskite kurį nors kraštą į frontoną.'); return; }
      const toSides = endsGable && !sidesGable;
      same.forEach((x) => RG.setEdge(R, x, { mode: x.isEnd === toSides ? 'slope' : 'gable', pitch: null }));
    });
  }
  wrap(A, 'panelClick', function (orig, e) {
    const b = e.target.closest('button');
    const d = b ? b.dataset : {};
    if (d.rstep || d.rshow) {
      if (d.rshow) { this.showRafters = !this.showRafters; this.renderPanel(); this.plan.render(); return; }
      if (this.locked) return this.lockedToast();
      this.p.roof.rafterStep = +d.rstep; return this.commit();
    }
    if (b && b.dataset.act === 'ridge-dir') { if (this.locked) return this.lockedToast(); const r0 = N.Isore && N.Isore.roofs && N.Isore.roofs.setRidge ? N.Isore.roofs.setRidge(this.p, N.Isore.roofs.ridgeTarget ? N.Isore.roofs.ridgeTarget(this.p, b.dataset.id, b.dataset.rt || 'main') : b.dataset.id, b.dataset.rt || 'main') : null; if (r0 && !r0.ok) return this.toast(r0.why); return this.commit(); }
    const mine = d.rgg != null || d.rggd || d.rgw != null || d.rmdir || d.rends || d.remode || d.rereset || d.rerot || d.reall || d.rpar != null || d.rfall || d.rpadd || d.rpsel || d.rptype || d.rpdir || d.rpfin || d.rprooms || d.rpdel;
    if (!mine) return orig.call(this, e);
    const p = this.p;
    if (d.rpsel) return this.select({ kind: 'roofpart', id: d.rpsel });
    if (this.locked) return this.lockedToast();
    if (d.rpadd) return this.roofPartDialog(null);
    if (d.rgg != null) { p.exterior = p.exterior || {}; if (d.rgg === '1') p.exterior.gableGlass = true; else delete p.exterior.gableGlass; return this.commit(); }
    if (d.rggd) { p.exterior = p.exterior || {}; let g = p.exterior.gableGlass; if (g === true) g = { N: 1, S: 1, E: 1, W: 1 }; else if (!g || typeof g !== 'object') g = {}; const dk = String(d.rggd).split('@')[0], cur = g[d.rggd] !== undefined ? g[d.rggd] : g[dk]; g[d.rggd] = cur ? 0 : 1; if (Object.keys(g).some((k) => g[k])) p.exterior.gableGlass = g; else delete p.exterior.gableGlass; return this.commit(); }
    if (d.rgw != null) { p.exterior = p.exterior || {}; if (d.rgw === 'none') p.exterior.gableWin = 'none'; else delete p.exterior.gableWin; return this.commit(); }
    if (d.rmdir) { if (d.rmdir === 'auto') delete p.roof.dir; else p.roof.dir = d.rmdir; return this.commit(); }
    if (d.rends) return setEnds(this, d.rt || 'main', d.rends);
    if (d.reall) { p.roof.edges = []; return this.commit(); }
    if (d.rpar != null || d.rfall) {
      const R = d.rt === 'main' ? p.roof : (p.roofs || []).find((r) => r.id === d.rt);
      if (!R) return;
      if (d.rpar != null) R.parapet = +d.rpar; else R.fall = d.rfall;
      return this.commit();
    }
    if (d.remode) return edgeOp(this, (ed, R) => RG.setEdge(R, ed, { mode: d.remode }));
    if (d.rereset) return edgeOp(this, (ed, R) => RG.setEdge(R, ed, null));
    if (d.rerot) return rotateRidge(this);
    const R = this.sel && this.sel.kind === 'roofpart' ? this.selObj() : null;
    if (!R) return;
    if (d.rprooms) return this.roofPartDialog(R);
    if (d.rpdel) { p.roofs = (p.roofs || []).filter((r) => r !== R); this.sel = null; return this.commit(); }
    if (d.rptype) { const was = R.type; R.type = d.rptype; if (d.rptype !== 'flat' && (!R.pitch || was === 'flat')) R.pitch = d.rptype === 'shed' ? 10 : 30; if (d.rptype === 'shed' && R.pitch > 25) R.pitch = 10; const cm = d.rptype !== 'flat' && RG.coverMin ? RG.coverMin(R.cover || p.roof.cover) : null; if (cm && R.pitch < cm.min) R.pitch = Math.min(45, cm.min); R.edges = []; return this.commit(); } // T24: ne mažiau nei dangos minimumas
    if (d.rpdir) { R.dir = d.rpdir === 'auto' ? undefined : d.rpdir; if (!R.dir) delete R.dir; return this.commit(); }
    if (d.rpfin) { R.finish = d.rpfin; return this.commit(); }
  });
  wrap(A, 'panelInput', function (orig, e, live) {
    const el = e.target, id = el.id;
    if (id === 'f-rww') { const I0 = N.Isore && N.Isore.windows, nid = I0 && I0.ensurePreset ? I0.ensurePreset(this.curRwPreset(), +el.value) : null; if (nid) { this.rwPreset = nid; this.renderPanel(); this.plan.render(); } return; }
    if (id === 'f-mlow' || id === 'f-mup' || id === 'f-mh1') { if (this.locked) return this.lockedToast(); const v0 = +el.value, MS = (this.p.roof.mansard = this.p.roof.mansard || {}); if (id === 'f-mlow') MS.low = Math.max(55, Math.min(82, v0 || 72)); else if (id === 'f-mup') MS.up = Math.max(8, Math.min(40, v0 || 18)); else { if (v0 > 0) MS.h1 = Math.min(400, v0); else delete MS.h1; } return live ? this.changedQuiet(true) : this.commit(); }
    if (id === 'f-rparap') { if (this.locked) return this.lockedToast(); const R0 = el.dataset.rt === 'main' ? this.p.roof : (this.p.roofs || []).find((r) => r.id === el.dataset.rt); if (R0) R0.parapet = Math.max(0, Math.min(120, +el.value || 0)); return live ? this.changedQuiet(true) : this.commit(); }
    if (id !== 'f-repitch' && id !== 'f-rppitch' && id !== 'f-rpov' && id !== 'f-rpdrop' && id !== 'f-rprake' && id !== 'f-rpraise') return orig.call(this, e, live);
    if (this.locked) return this.lockedToast();
    const v = +el.value;
    if (id === 'f-repitch') {
      const ed = this.selObj(), R = ed && RG.roofObj(this.p, ed.roof);
      if (!ed || !R) return;
      RG.setEdge(R, ed, { mode: ed.mode, pitch: v });
      const o = document.getElementById('rep'); if (o) o.textContent = v + '°';
    } else {
      const R = this.selObj();
      if (!R) return;
      if (id === 'f-rppitch') { R.pitch = v; const o = document.getElementById('rpp'); if (o) o.textContent = v + '°'; }
      else if (id === 'f-rpdrop') { if (v > 0) R.ridgeDrop = Math.min(300, v); else delete R.ridgeDrop; }
      else if (id === 'f-rprake') { if (el.value === '') delete R.ovRake; else R.ovRake = Math.max(0, Math.min(120, v)); }
      else if (id === 'f-rpraise') { if (v) R.raise = Math.max(-100, Math.min(300, v)); else delete R.raise; }
      else { R.overhang = v; const o = document.getElementById('rpo'); if (o) o.textContent = v + ' cm'; }
    }
    this.plan.renderSoon();
    if (!live) { this.commit(); return; }
    this.changedQuiet(true);
  });

  /* ---------- Planas ---------- */
  wrap(P2, 'hit', function (orig, e) {
    const el = e.target.closest && e.target.closest('[data-k]');
    if (el && el.dataset.k === 're') return { kind: 'roofedge', roof: el.dataset.roof, dir: el.dataset.dir, at: +el.dataset.at, m: +el.dataset.m };
    if (el && el.dataset.k === 'rp') return { kind: 'roofpart', id: el.dataset.id };
    return orig.call(this, e);
  });
  const sameEdge = (a, b) => a && b && a.kind === 'roofedge' && a.roof === b.roof && a.dir === b.dir && Math.abs(a.at - b.at) < 1 && Math.abs(a.m - b.m) < 60;
  wrap(P2, 'downSelect', function (orig, e, w) {
    const h = this.hit(e);
    if (h && KINDS[h.kind]) {
      const app = this.app;
      if (h.kind === 'roofedge' && sameEdge(app.sel, h) && !app.locked) return toggleEdge(app);
      app.select(h);
      return;
    }
    return orig.call(this, e, w);
  });

  function layer(pl) {
    const p = pl.p, app = pl.app, s = pl.view.s;
    if (app.step !== 'ext') return '';
    const tool = pl.tool || 'select';
    if (tool !== 'select') return '';
    const fz = (px) => (px / s).toFixed(1);
    const m = RG.model(p);
    const sel = app.sel;
    const P = (q) => q[0].toFixed(1) + ',' + q[1].toFixed(1);
    let out = '';
    // atskirų stogų kontūrai
    RG.parts(p).forEach((q) => {
      const on = sel && sel.kind === 'roofpart' && sel.id === q.R.id;
      q.rooms.forEach((r) => { out += `<polygon class="r-part${on ? ' on' : ''}" points="${r.pts.map(P).join(' ')}"/>`; });
    });
    if (app.showRafters) {
      const ST = RG.structure(p);
      ST.roofs.forEach((r) => {
        out += `<path class="r-raf" d="${r.faces.flatMap((f) => f.rafters).map((q) => `M${q.a[0].toFixed(1)} ${q.a[1].toFixed(1)}L${q.b[0].toFixed(1)} ${q.b[1].toFixed(1)}`).join('')}"/>`;
        const mm = r.hips.segs.concat(r.valleys.segs);
        if (mm.length) out += `<path class="r-raf m" d="${mm.map((q) => `M${q.a[0].toFixed(1)} ${q.a[1].toFixed(1)}L${q.b[0].toFixed(1)} ${q.b[1].toFixed(1)}`).join('')}"/>`;
      });
    }
    for (const r of m.roofs) {
      if (r.legacy) continue;
      const L = r.lines || {};
      const seg = (cls, list) => { if (list && list.length) out += `<path class="r-ln ${cls}" d="${list.map((l) => `M${l.a[0].toFixed(1)} ${l.a[1].toFixed(1)}L${l.b[0].toFixed(1)} ${l.b[1].toFixed(1)}`).join('')}"/>`; };
      seg('ridge', (L.ridge || []).concat(L.top || []));
      seg('hip', L.hip);
      seg('valley', L.valley);
      seg('flash', L.flash);
      (r.drains || []).forEach((d) => { out += `<circle class="r-drain" cx="${d[0].toFixed(1)}" cy="${d[1].toFixed(1)}" r="${(5 / s).toFixed(1)}"/>`; });
      (r.arrows || []).forEach((a) => {
        const dx = a.b[0] - a.a[0], dy = a.b[1] - a.a[1], l = Math.hypot(dx, dy) || 1, u = [dx / l, dy / l], hh = 8 / s;
        out += `<path class="r-fall" d="M${P(a.a)}L${P(a.b)}"/><path class="r-fallh" d="M${P(a.b)}L${P([a.b[0] - u[0] * hh * 1.6 - u[1] * hh * 0.7, a.b[1] - u[1] * hh * 1.6 + u[0] * hh * 0.7])}L${P([a.b[0] - u[0] * hh * 1.6 + u[1] * hh * 0.7, a.b[1] - u[1] * hh * 1.6 - u[0] * hh * 0.7])}Z"/>`;
        out += `<text class="r-elab" x="${((a.a[0] + a.b[0]) / 2 + u[1] * 10 / s).toFixed(1)}" y="${((a.a[1] + a.b[1]) / 2 - u[0] * 10 / s).toFixed(1)}" text-anchor="middle" style="font-size:${fz(10)}px">${RG.FALL_PCT} %</text>`;
      });
      if (r.part) {
        const c = r.flat && r.slabs && r.slabs[0] ? G.centroid(r.slabs[0].pts) : r.faces && r.faces[0] ? G.centroid(r.faces[0].pts.map((q) => [q[0], q[1]])) : null;
        if (c) out += `<text class="r-plab" data-k="rp" data-id="${esc(r.id)}" x="${c[0].toFixed(1)}" y="${(c[1] + 22 / s).toFixed(1)}" text-anchor="middle" style="font-size:${fz(11)}px">${esc(r.flat ? RG.FINISHES[r.finish] || 'Plokščias' : RG.PART_TYPES[r.type] + ' ' + Math.round(r.R.pitch || 0) + '°')}</text>`;
      }
      // kraštinės
      for (const e of r.edges || []) {
        const on = sameEdge(sel, { kind: 'roofedge', roof: e.roof, dir: e.dir, at: e.at, m: (e.s0 + e.s1) / 2 }) || (sel && sel.kind === 'roofedge' && RG.findEdge(p, sel) === e);
        out += `<polygon class="r-edge ${e.mode}${on ? ' on' : ''}" data-k="re" data-roof="${esc(e.roof)}" data-dir="${e.dir}" data-at="${e.at}" data-m="${((e.s0 + e.s1) / 2).toFixed(0)}" points="${e.band.map(P).join(' ')}"><title>${esc(sideName(p, e.dir))}: ${RG.EDGE_MODES[e.mode] || ''}</title></polygon>`;
        const mx = (e.band[0][0] + e.band[1][0] + e.band[2][0] + e.band[3][0]) / 4, my = (e.band[0][1] + e.band[1][1] + e.band[2][1] + e.band[3][1]) / 4;
        const Ls = Math.abs(e.s1 - e.s0) * s;
        if (Ls < 70) continue;
        const txt = e.mode === 'gable' ? 'Frontonas' : (e.mode === 'half' ? 'Pusvalmis ' : 'Šlaitas ') + Math.round(e.pitch) + '°';
        const vert = e.dir === 'W' || e.dir === 'E';
        out += `<text class="r-elab ${e.mode}" x="${mx.toFixed(1)}" y="${my.toFixed(1)}" text-anchor="middle" dominant-baseline="central" style="font-size:${fz(10)}px"${vert ? ` transform="rotate(-90 ${mx.toFixed(1)} ${my.toFixed(1)})"` : ''}>${txt}</text>`;
      }
    }
    return out;
  }
  wrap(P2, 'render', function (orig) {
    orig.call(this);
    if (!this.p) return;
    let L;
    try { L = layer(this); } catch (e) { console.error('roofui layer', e); return; }
    if (!L) return;
    const g = this.svg.querySelector(':scope > g');
    if (g) g.insertAdjacentHTML('beforeend', L);
  });
})();
