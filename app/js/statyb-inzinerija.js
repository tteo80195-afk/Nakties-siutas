/* STATYB: statybininko lango skirtukas „Inžinerija“ – šildymo, vėdinimo, vandentiekio ir nuotekų, elektros SUVESTINĖ (docs/komanda/statybininkas.md).
   Inžinerinių sistemų NEKURIA ir NESKAIČIUOJA – visa tai jau daro engineering.js (N.Eng: automatinis išdėstymas iš plano, perkeliami taškai,
   sluoksniai plane, 3D – parts3d/h-mep.js, kiekiai sąmatai – N.Eng.quantities → KAINOS). Čia tik tas pats modelis (N.Eng.view(p)) sudedamas į
   statybininkui patogią lentelę: kiekvienai sistemai – elementai su kiekiais (vnt, m), suvestinė pagal kambarius, pastabos ir mygtukai
   „Rodyti plane“ / „Rodyti 3D“ (įjungia tik tos sistemos sluoksnį). Projekto nekeičia.
   API: N.Statyb.mep(p) → { systems: [{ id, name, rows: [{ name, qty, unit, note }], notes[] }], rooms: [...], est: { total, lines } }. */
(function () {
  const N = (window.N = window.N || {});
  const S = (N.Statyb = N.Statyb || {});
  if (!S.tab) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fn = (v, d) => (v == null || !isFinite(v) ? '—' : (+v).toFixed(d == null ? 0 : d).replace('.', N.Statyb.dc));
  const eur = (v) => (N.fmtMoney ? N.fmtMoney(v) : Math.round(v) + ' €');
  const lv = (li) => (N.levelName ? N.levelName(li) : li + ' a.');
  const FIX = { ksink: 'virtuvės plautuvė', sink: 'praustuvas', wc: 'klozetas', shower: 'dušas', bath: 'vonia', wm: 'skalbimo mašina', dw: 'indaplovė', tap: 'lauko čiaupas', boiler: 'katilas' };

  function mep(p) {
    const E = N.Eng;
    if (!E || !E.view) return null;
    let d, q = null, B = null;
    try { d = E.view(p); } catch (e) { return null; }
    // N.Eng modelio parašas (Eng.sig) neapima atitvarų: pakeitus šiltinimą ar konstrukciją šildymo galia modelyje lieka sena. Jei modelio U ≠ dabartinės
    // energijos skaičiavimo U – suvestinei imamas šviežiai sugeneruotas modelis (projekte ir sąmatoje nieko nekeičiama; → P: papildyti Eng.sig).
    let heatStale = false;
    try {
      const u = d && d.sum && d.sum.heat && d.sum.heat.loss && d.sum.heat.loss.u, e0 = N.Norms && N.Norms.energy ? N.Norms.energy(p) : null;
      if (u && e0 && (Math.abs(u.wall - e0.uWall) > 1e-6 || Math.abs(u.roof - e0.uRoof) > 1e-6)) {
        const d2 = p.eng && p.eng.v ? E.regen(p) : E.generate(p);
        if (d2 && d2.sum && d2.sum.heat) { d = d2; heatStale = true; }
      }
    } catch (e) { heatStale = false; }
    try { q = E.quantities(p); } catch (e) { q = null; }
    try { B = E.board ? E.board(p, d) : null; } catch (e) { B = null; }
    const arr = (k) => d[k] || [], pts = (k, t) => arr(k).filter((x) => x.k === 'pt' && (Array.isArray(t) ? t.includes(x.t) : x.t === t));
    const lenM = (k, t) => arr(k).filter((x) => x.k === 'ln' && x.t === t).reduce((s, x) => s + (+x.len || 0), 0) / 100;
    const byD = (k, t) => { const o = {}; arr(k).filter((x) => x.k === 'ln' && x.t === t).forEach((x) => { o[x.d] = (o[x.d] || 0) + (+x.len || 0) / 100; }); return Object.keys(o).sort((a, b) => a - b).map((dd) => `Ø${dd} – ${fn(o[dd], 1)} m`).join(', '); };
    const sum = d.sum || {}, sh = sum.heat || {}, sv = sum.vent || {}, sp = sum.plumb || {}, se = sum.elec || {};
    const U = Object.assign({ heat: 'INZ-02' }, p.utilities || {}), HS = (N.HEATING && N.HEATING[U.heat]) || { name: 'Šilumos šaltinis' };
    const row = (name, qty, unit, note) => ({ name, qty, unit, note: note || '' });
    const loops = pts('heat', 'loop'), rads = pts('heat', 'rad');
    const heat = { id: 'heat', layer: 'heat', L3: ['heat'], name: 'Šildymas', rows: [
      row('Šilumos šaltinis: ' + HS.name, 1, 'vnt', (sh.loss && sh.loss.src ? `galia ~${fn(sh.loss.src.size, 0)} kW; ` : '') + (sp.srcRoom ? 'patalpa: ' + sp.srcRoom : '')),
      row('Šildymo kolektoriai', pts('heat', 'hman').length, 'vnt', sh.loops ? `${sh.loops} išvadų` : ''),
      row('Grindinio šildymo kontūrai', sh.loops != null ? sh.loops : loops.reduce((s, x) => s + (x.n || 1), 0), 'vnt', `${loops.length} patalpose, žingsnis ${[...new Set(loops.map((x) => x.sp).filter(Boolean))].join(' / ') || '—'} cm`),
      row('Grindinio šildymo vamzdis', sh.loopLen != null ? sh.loopLen : loops.reduce((s, x) => s + (x.len || 0), 0), 'm', sh.heated ? `šildomas plotas ${fn(sh.heated, 0)} m²` : ''),
      row('Radiatoriai', rads.length, 'vnt', rads.length ? '' : 'patalpos šildomos grindimis'),
      row('Magistraliniai šildymo vamzdžiai', lenM('heat', 'heat'), 'm', byD('heat', 'heat')),
      row('Kambarių termostatai', sh.thermo != null ? sh.thermo : pts('elec', 'thermo').length, 'vnt', ''),
    ], notes: (d.notes && d.notes.heat) || [], calc: sh.loss ? `Skaičiuojamieji šilumos nuostoliai ${fn(sh.loss.kW, 1)} kW, kai lauke ${fn(sh.loss.te, 0)} °C (perdavimas ${fn(sh.loss.PhiT, 0)} W, vėdinimas ${fn(sh.loss.PhiV, 0)} W).` : '' };
    const vent = { id: 'vent', layer: 'vent', L3: ['vent'], name: 'Vėdinimas', rows: [
      row(sv.recup === false ? 'Natūralus vėdinimas (be rekuperatoriaus)' : 'Rekuperatorius', pts('vent', 'unit').length, 'vnt', (sv.unitSize ? `našumas ${fn(sv.unitSize, 0)} m³/h; ` : '') + (sv.unitRoom ? 'patalpa: ' + sv.unitRoom : '')),
      row('Tiekimo ortakiai', lenM('vent', 'sup'), 'm', byD('vent', 'sup')),
      row('Ištraukimo ortakiai', lenM('vent', 'ext'), 'm', byD('vent', 'ext')),
      row('Lauko oro paėmimo ir išmetimo ortakiai', lenM('vent', 'fresh') + lenM('vent', 'exh'), 'm', ''),
      row('Tiekimo taškai (difuzoriai)', pts('vent', 'sup').length, 'vnt', 'gyvenamosiose patalpose: svetainė, miegamieji, darbo kambarys'),
      row('Ištraukimo taškai (difuzoriai)', pts('vent', 'ext').length, 'vnt', 'virtuvėje, vonioje, WC, techninėse patalpose'),
      row('Ventiliacijos kanalai / šachtos', pts('vent', ['shaft', 'vshaft']).length, 'vnt', ''),
    ], notes: (d.notes && d.notes.vent) || [], calc: sv.design ? `Projektinis oro kiekis ${fn(sv.design, 0)} m³/h: tiekiama ${fn(sv.sup, 0)}, šalinama ${fn(sv.ext, 0)} m³/h.` : '' };
    const fx = pts('plumb', 'fix'), fxBy = {};
    fx.forEach((x) => { const k = FIX[x.ft] || x.ft || 'taškas'; fxBy[k] = (fxBy[k] || 0) + 1; });
    const plumb = { id: 'plumb', layer: 'plumb', L3: ['water', 'sewer'], name: 'Vandentiekis ir nuotekos', rows: [
      row('Vandens įvadas ir kolektorius', pts('plumb', ['inlet', 'wman']).length ? 1 : 0, 'vnt', sp.srcRoom ? 'patalpa: ' + sp.srcRoom : ''),
      row('Karšto vandens talpykla', pts('plumb', 'dhw').length, 'vnt', ''),
      row('Nuotekų stovai Ø110', pts('plumb', 'stack').length, 'vnt', sp.stackV ? `aukštis ${fn(sp.stackV / 100, 1)} m, vėdinamas virš stogo` : ''),
      row('Vandentiekio stovai', pts('plumb', 'riser').length, 'vnt', ''),
      row('Prietaisų taškai', fx.length, 'vnt', Object.entries(fxBy).map(([k, n]) => `${k} ${n}`).join(', ')),
      row('Šalto vandens vamzdžiai', lenM('plumb', 'cold'), 'm', byD('plumb', 'cold')),
      row('Karšto vandens vamzdžiai', lenM('plumb', 'hot'), 'm', byD('plumb', 'hot')),
      row('Nuotekų vamzdžiai', lenM('plumb', 'sewer'), 'm', byD('plumb', 'sewer')),
      row('Nuotekų išvadas', pts('plumb', 'sewer-out').length, 'vnt', sp.pump ? 'su perpumpavimo stotele' : 'savitaka'),
    ], notes: (d.notes && d.notes.plumb) || [], calc: 'Nuotekų vamzdžių nuolydis skaičiuojamas trasuojant: Ø50 – 2 %, Ø110 – 1 %.' };
    const circ = d.circuits || [], cBy = (k) => circ.filter((c) => c.kind === k).length;
    const cab = {}; circ.forEach((c) => { if (c.cab && c.len) cab[c.cab] = (cab[c.cab] || 0) + c.len; });
    const elec = { id: 'elec', layer: 'elec', L3: ['cable'], name: 'Elektra', rows: [
      row('Elektros skydas', pts('elec', 'panel').length, 'vnt', (se.panelRoom ? 'patalpa: ' + se.panelRoom : '') + (B && B.main ? `; įvadas ${B.main}` : '')),
      row('Grupės (grandinės)', circ.length, 'vnt', `apšvietimo ${cBy('light')}, rozečių ${cBy('socket')}, atskiros galios ${cBy('ded')}`),
      row('Rozetės (lizdai)', q && q.sockets != null ? q.sockets : pts('elec', 'socket').reduce((s, x) => s + (x.n || 1), 0), 'vnt', `montavimo vietų ${pts('elec', 'socket').length}`),
      row('Jungikliai', q && q.switches != null ? q.switches : pts('elec', ['switch', 'switch2', 'switchd', 'dimmer']).length, 'vnt', ''),
      row('Šviestuvų taškai', q && q.lights != null ? q.lights : arr('elec').filter((x) => E.isLight && E.isLight(x)).length, 'vnt', `šviestuvų grupių ${cBy('light')}`),
      row('Galios išvadai (kaitlentė, orkaitė, šilumos siurblys ir kt.)', pts('elec', ['ded', 's400']).length, 'vnt', ''),
      row('Silpnos srovės (duomenys, TV, dūmų detektoriai)', pts('elec', ['data', 'tv', 'smoke', 'smokeco', 'alarm', 'bell', 'intercom']).length, 'vnt', ''),
      row('Kabeliai', Object.values(cab).reduce((s, v) => s + v, 0), 'm', Object.entries(cab).map(([k, v]) => `${k.replace('x', '×').replace('.', N.Statyb.dc)} – ${fn(v, 0)} m`).join(', ')),
    ], notes: (d.notes && d.notes.elec) || [], calc: B && B.mainKW ? `Skaičiuojamoji galia ${fn(B.demand != null ? B.demand : B.mainKW, 1)} kW.` : '', groups: circ.map((c) => ({ n: c.n, name: c.name, a: c.a, cab: c.cab, pts: (c.pts || []).length + (c.extra || []).length })) };
    const systems = [heat, vent, plumb, elec];
    systems.forEach((s) => { s.rows = s.rows.filter((r) => r.qty > 0 || /Radiatoriai|Rekuperatorius|Natūralus/.test(r.name)); });
    // pagal kambarius (šviestuvai – inžinerijos taškai ir jungikliais valdomi šviestuvai iš baldų sąrašo)
    const ctrl = new Set(); arr('elec').forEach((x) => (x.ctrl || []).forEach((id) => ctrl.add(id)));
    const lampItems = (p.items || []).filter((it) => ctrl.has(it.id));
    const inPoly = (q, P) => (N.G && N.G.inPoly ? N.G.inPoly(q, P) : false);
    const rooms = (p.rooms || []).filter((r) => !(N.isOutdoor && N.isOutdoor(r)) && r.pts && r.pts.length >= 3).map((r) => {
      const inR = (k, t) => pts(k, t).filter((x) => x.room === r.id);
      const lp = inR('heat', 'loop');
      return { id: r.id, name: r.name || (N.ROOM_TYPES && N.ROOM_TYPES[r.type] && N.ROOM_TYPES[r.type].name) || r.type, level: r.level,
        loops: lp.reduce((s, x) => s + (x.n || 1), 0), loopLen: lp.reduce((s, x) => s + (x.len || 0), 0), rads: inR('heat', 'rad').length,
        sup: inR('vent', 'sup').length, ext: inR('vent', 'ext').length, supQ: inR('vent', 'sup').reduce((s, x) => s + (x.q || 0), 0), extQ: inR('vent', 'ext').reduce((s, x) => s + (x.q || 0), 0),
        fix: inR('plumb', 'fix').length, sockets: inR('elec', 'socket').length, switches: inR('elec', ['switch', 'switch2', 'switchd', 'dimmer']).length,
        lights: arr('elec').filter((x) => x.k === 'pt' && x.room === r.id && E.isLight && E.isLight(x)).length + lampItems.filter((it) => it.level === r.level && inPoly([it.x, it.y], r.pts)).length };
    });
    // sąmata: tos pačios eilutės, kurias KAINOS gauna iš N.Eng.quantities (čia tik suma ir eilučių skaičius)
    let est = null;
    try { const e = N.estimate(p, { extras: false }), st = (e.stages || []).find((x) => x.key === 'mep'); est = { total: st ? (st.cost != null ? st.cost : st.total) : null, lines: q && q.lines ? q.lines.length : 0 }; } catch (x) { est = null; }
    // 3 ratas: šildymo galia pagal patalpas, vėdinimo oro kiekiai, vamzdynai pagal skersmenį, elektros taškai ir grupių apkrovos – viskas iš N.Eng
    const HL = sh.loss || null, HD = E.HEAT_DESIGN || {};
    const heatRooms = HL ? (HL.rooms || []).filter((r) => r.heated !== false).map((r) => ({ id: r.id, name: r.name, level: r.level, ti: r.ti, A: r.A, V: r.V, parts: r.parts || {}, PhiT: r.PhiT, PhiV: r.PhiV, Phi: r.Phi, wm2: r.A > 0 ? r.Phi / r.A : null, qNeed: r.qNeed, qCap: r.qCap, short: r.short || 0, sp: r.sp, cov: r.cov, Aact: r.Aact })) : [];
    const heatTot = HL ? { te: HL.te, PhiT: HL.PhiT, PhiV: HL.PhiV, kW: HL.kW, sum: heatRooms.reduce((x, r) => x + (r.Phi || 0), 0), need: HL.src && HL.src.need, size: HL.src && HL.src.size, persons: HL.src && HL.src.persons, flow: HL.flow, eta: HL.eta, u: HL.u, src: String(HD.teSrc || '').replace(/TODO-patikrinti:?\s*/g, 'prielaida – tikslinama: '), warn: HL.warn || [] } : null;
    const VB = sv.bal || null;
    const ventRooms = VB ? (VB.rows || []).map((r) => ({ id: r.id, name: r.name, level: r.li, type: r.type, A: r.A, pers: r.pers, rule: r.rule, reqS: r.reqS, reqE: r.reqE, desS: r.desS, desE: r.desE })) : [];
    const ventTot = VB ? { reqS: VB.reqS, reqE: VB.reqE, S: VB.S, E: VB.E, S0: VB.S0, E0: VB.E0, unit: VB.unit, k: VB.k, side: VB.side, src: VB.src, dpS: VB.press && VB.press.sup && VB.press.sup.dp, dpE: VB.press && VB.press.ext && VB.press.ext.dp, vmax: VB.vmax } : null;
    const PIPE = [['plumb', 'cold', 'Šaltas vanduo'], ['plumb', 'hot', 'Karštas vanduo'], ['plumb', 'sewer', 'Nuotekos'], ['heat', 'heat', 'Šildymo magistralės'], ['vent', 'sup', 'Tiekimo ortakiai'], ['vent', 'ext', 'Ištraukimo ortakiai'], ['vent', 'fresh', 'Lauko oro paėmimas'], ['vent', 'exh', 'Oro išmetimas']];
    const pipes = [];
    PIPE.forEach(([k, t, name]) => { const o = {}; arr(k).filter((x) => x.k === 'ln' && x.t === t).forEach((x) => { o[x.d] = (o[x.d] || 0) + (+x.len || 0) / 100; }); Object.keys(o).sort((a, b) => a - b).forEach((dd) => pipes.push({ sys: name, t, d: +dd, m: o[dd] })); });
    if (sh.loopLen) pipes.push({ sys: 'Grindinio šildymo vamzdis', t: 'loop', d: 16, m: sh.loopLen });
    const TN = E.TNAME || {}, ptBy = {};
    arr('elec').filter((x) => x.k === 'pt').forEach((x) => { const n = TN[x.t] || x.t; ptBy[n] = ptBy[n] || { name: n, n: 0, outlets: 0 }; ptBy[n].n++; ptBy[n].outlets += x.t === 'socket' ? x.n || 1 : 1; });
    const elecPts = Object.values(ptBy).sort((a, b) => b.n - a.n);
    const board = B ? { main: B.main, mainKW: B.mainKW, demand: B.demand, total: B.total, list: (B.list || []).map((r) => ({ n: r.c.n, name: r.c.name, kind: r.c.kind, load: r.load, dem: r.dem, brk: r.brk, cab: r.c.cab, len: r.c.len, phase: r.phase, rcd: !!r.c.rcd, rooms: r.rooms, pts: (r.c.pts || []).length + (r.c.extra || []).length })) } : null;
    return { systems, rooms, est, heatRooms, heatTot, ventRooms, ventTot, pipes, elecPts, board, heatStale, edited: !!d.edited, auto: !!d.auto, saved: !!(p.eng && p.eng.v), stale: E.stale ? E.stale(p) : false };
  }
  S.mep = mep;

  function html(p) {
    const Mp = mep(p);
    if (!Mp) return '<p class="mu">Inžinerinių sistemų modelis neįkeltas.</p>';
    let h = `<p class="mu">Sistemos išdėstomos automatiškai pagal planą ir baldus; kiekvieną tašką galima perkelti, pridėti ar pašalinti plane (įrankis „Inžinerija“). Kiekiai į sąmatą patenka iš to paties modelio${Mp.est && Mp.est.total != null ? ` – etapas „Inžinerinės sistemos“: <b>${eur(Mp.est.total)}</b>` : ''}. ${Mp.edited ? 'Išdėstymas pakeistas rankomis.' : 'Dabar rodomas automatinis pirminis išdėstymas.'}</p>
      <div class="st-pre"><b>Projektavimo pasiūlymas, ne darbo projektas.</b> Tikslius skersmenis, galias ir trasas nustato inžinerinių dalių projektuotojai.</div>`;
    Mp.systems.forEach((s) => {
      h += `<h3 data-sys="${s.id}">${esc(s.name)}</h3><div class="st-act"><button type="button" class="btn sm" data-sx="plan" data-sys="${s.id}">Rodyti plane</button><button type="button" class="btn sm" data-sx="v3" data-sys="${s.id}">Rodyti 3D</button></div>
        <table data-mep="${s.id}"><thead><tr><th>Elementas</th><th class="n">Kiekis</th><th>Pastaba</th></tr></thead><tbody>${s.rows.map((r) => `<tr><td>${esc(r.name)}</td><td class="n">${fn(r.qty, r.unit === 'm' ? 1 : 0)} ${esc(r.unit)}</td><td class="mu">${esc(r.note)}</td></tr>`).join('')}</tbody></table>`;
      if (s.calc) h += `<p class="mu">${esc(s.calc)}</p>`;
      if (s.id === 'heat' && Mp.heatRooms.length) {
        const T = Mp.heatTot, cov = { tile: 'plytelės', wood: 'mediena' };
        h += `<details open data-mepx="heat"><summary><b>Šildymo galia pagal patalpas</b> – iš viso ${fn(T.kW, 1)} kW</summary>
          <table data-mep="heatRooms"><thead><tr><th>Patalpa</th><th class="n">t vidaus, °C</th><th class="n">Plotas, m²</th><th class="n">Per atitvaras ΦT, W</th><th class="n">Vėdinimui ΦV, W</th><th class="n">Galia Φ, W</th><th class="n">W/m²</th><th>Grindinis šildymas</th></tr></thead><tbody>${Mp.heatRooms.map((r) => `<tr data-hr="${esc(r.id)}"><td>${esc(r.name)} <span class="mu">${esc(lv(r.level))}</span></td><td class="n">${fn(r.ti, 0)}</td><td class="n">${fn(r.A, 1)}</td><td class="n" title="sienos ${fn(r.parts.wall, 0)}, langai ${fn(r.parts.win, 0)}, durys ${fn(r.parts.door, 0)}, stogas ${fn(r.parts.roof, 0)}, grindys ${fn(r.parts.floor, 0)}, tilteliai ${fn(r.parts.tb, 0)}, į gretimas patalpas ${fn(r.parts.adj, 0)} W">${fn(r.PhiT, 0)}</td><td class="n">${fn(r.PhiV, 0)}</td><td class="n"><b>${fn(r.Phi, 0)}</b></td><td class="n">${fn(r.wm2, 0)}</td><td>${r.qNeed != null ? `reikia ${fn(r.qNeed, 0)} W/m², žingsnis ${fn(r.sp, 0)} cm (${esc(cov[r.cov] || r.cov || '')}) duoda iki ${fn(r.qCap, 0)} ${r.short > 0 ? `<span class="st-flag bad">trūksta ${fn(r.short, 0)} W – reikia radiatoriaus</span>` : '<span class="st-flag ok">pakanka</span>'}` : '—'}</td></tr>`).join('')}</tbody>
          <tfoot><tr><td><b>Iš viso</b></td><td></td><td class="n">${fn(Mp.heatRooms.reduce((x, r) => x + r.A, 0), 1)}</td><td class="n">${fn(T.PhiT, 0)}</td><td class="n">${fn(T.PhiV, 0)}</td><td class="n"><b>${fn(T.PhiT + T.PhiV, 0)}</b></td><td></td><td></td></tr></tfoot></table>
          <p class="mu">Φ = ΦT + ΦV: nuostoliai per atitvaras (U·A·Δt, su tilteliais ir šiluma į vėsesnes gretimas patalpas) ir vėdinimui, kai lauke ${fn(T.te, 0)} °C (${esc(T.src)}). Šilumos šaltinis: poreikis ${fn(T.need, 1)} kW su karštu vandeniu ${T.persons ? fn(T.persons, 0) + ' žmonėms' : ''} → parinkta ${fn(T.size, 0)} kW; grindinio šildymo tiekimo temperatūra ${fn(T.flow, 0)} °C. Skaičiuojama su viso namo sienų U – sienų su savais sluoksniais įtaka čia dar neįvertinta.</p>${Mp.heatStale ? '<p class="mu" data-heat-fresh><span class="st-flag">perskaičiuota</span> Atitvarų U pasikeitė po to, kai buvo sudarytas inžinerijos modelis – šildymo galia šioje lentelėje perskaičiuota su dabartinėmis U. Plane ir sąmatoje šildymo eilutės atsinaujins pergeneravus inžineriją (įrankis „Inžinerija“ → „Generuoti iš naujo“).</p>' : ''}</details>`;
      }
      if (s.id === 'vent' && Mp.ventRooms.length) {
        const T = Mp.ventTot;
        h += `<details open data-mepx="vent"><summary><b>Oro kiekiai pagal patalpas</b> – tiekiama ${fn(T.S, 0)}, šalinama ${fn(T.E, 0)} m³/h</summary>
          <table data-mep="ventRooms"><thead><tr><th>Patalpa</th><th class="n">Plotas, m²</th><th class="n">Žmonės</th><th>Taisyklė</th><th class="n">Norma: tiekti</th><th class="n">Norma: šalinti</th><th class="n">Projekte: tiekti</th><th class="n">Projekte: šalinti</th></tr></thead><tbody>${Mp.ventRooms.map((r) => `<tr data-vr="${esc(r.id)}"><td>${esc(r.name)} <span class="mu">${esc(lv(r.level))}</span></td><td class="n">${fn(r.A, 1)}</td><td class="n">${r.pers || '—'}</td><td class="mu">${esc(r.rule || '')}</td><td class="n">${r.reqS ? fn(r.reqS, 0) : '—'}</td><td class="n">${r.reqE ? fn(r.reqE, 0) : '—'}</td><td class="n">${r.desS ? fn(r.desS, 0) : '—'}</td><td class="n">${r.desE ? fn(r.desE, 0) : '—'}</td></tr>`).join('')}</tbody>
          <tfoot><tr><td><b>Iš viso, m³/h</b></td><td></td><td></td><td></td><td class="n">${fn(T.reqS, 0)}</td><td class="n">${fn(T.reqE, 0)}</td><td class="n"><b>${fn(T.S, 0)}</b></td><td class="n"><b>${fn(T.E, 0)}</b></td></tr></tfoot></table>
          <p class="mu">Oro kiekiai m³/h. Tiekimas ir šalinimas subalansuoti (mažesnė pusė padidinta ${fn(T.k, 2)} karto); įrenginys ${fn(T.unit, 0)} m³/h${T.dpS ? `; slėgio nuostoliai ilgiausioje trasoje: tiekimo ${fn(T.dpS, 0)} Pa, šalinimo ${fn(T.dpE, 0)} Pa` : ''}. ${esc(T.src || '')}.</p></details>`;
      }
      if (s.id === 'plumb' && Mp.pipes.length) h += `<details data-mepx="pipes"><summary><b>Vamzdynai ir ortakiai pagal skersmenį</b> (${Mp.pipes.length} pozicijos)</summary><table data-mep="pipes"><thead><tr><th>Sistema</th><th class="n">Skersmuo, mm</th><th class="n">Ilgis, m</th></tr></thead><tbody>${Mp.pipes.map((x) => `<tr><td>${esc(x.sys)}</td><td class="n">Ø${x.d}</td><td class="n">${fn(x.m, 1)}</td></tr>`).join('')}</tbody></table></details>`;
      if (s.id === 'elec' && Mp.elecPts.length) h += `<details data-mepx="pts"><summary><b>Elektros taškai pagal tipą</b> (${Mp.elecPts.reduce((x, r) => x + r.n, 0)} vnt.)</summary><table data-mep="elecPts"><thead><tr><th>Taškas</th><th class="n">Vietų</th><th class="n">Lizdų / vienetų</th></tr></thead><tbody>${Mp.elecPts.map((x) => `<tr><td>${esc(x.name)}</td><td class="n">${x.n}</td><td class="n">${x.outlets}</td></tr>`).join('')}</tbody></table></details>`;
      if (s.id === 'elec' && Mp.board && Mp.board.list.length) h += `<details data-mepx="board"><summary><b>Grupės skyde</b> (${Mp.board.list.length}) – įvadas ${esc(Mp.board.main || '—')}, skaičiuojamoji galia ${fn(Mp.board.demand, 1)} kW</summary><table data-mep="board"><thead><tr><th>Nr.</th><th>Grupė</th><th>Patalpos</th><th class="n">Taškų</th><th class="n">Įrengta, kW</th><th class="n">Skaičiuojamoji, kW</th><th>Automatas</th><th>Fazė</th><th>Kabelis</th><th class="n">Ilgis, m</th></tr></thead><tbody>${Mp.board.list.map((g) => `<tr><td>${g.n}</td><td>${esc(g.name)}</td><td class="mu">${esc(g.rooms || '')}</td><td class="n">${g.pts}</td><td class="n">${fn(g.load, 2)}</td><td class="n">${fn(g.dem, 2)}</td><td>${esc(g.brk || '')}${g.rcd ? ' + RCD' : ''}</td><td>${esc(g.phase || '')}</td><td>${esc(String(g.cab || '').replace('x', '×').replace('.', N.Statyb.dc))}</td><td class="n">${fn(g.len, 0)}</td></tr>`).join('')}</tbody></table></details>`;
      else if (s.groups && s.groups.length) h += `<details><summary>Grupės skyde (${s.groups.length})</summary><table><thead><tr><th>Nr.</th><th>Grupė</th><th class="n">Automatas, A</th><th>Kabelis</th><th class="n">Taškų</th></tr></thead><tbody>${s.groups.map((g) => `<tr><td>${g.n}</td><td>${esc(g.name)}</td><td class="n">${g.a}</td><td>${esc(String(g.cab || '').replace('x', '×').replace('.', N.Statyb.dc))}</td><td class="n">${g.pts}</td></tr>`).join('')}</tbody></table></details>`;
      if (s.notes.length) h += `<details><summary>Pastabos ir taisyklės (${s.notes.length})</summary><ul>${s.notes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>`;
    });
    h += `<h3>Pagal kambarius</h3><table data-mep="rooms"><thead><tr><th>Patalpa</th><th class="n">Šildymo kontūrai</th><th class="n">Tiekimas / ištraukimas</th><th class="n">Vandens taškai</th><th class="n">Rozetės</th><th class="n">Jungikliai</th><th class="n">Šviestuvai</th></tr></thead><tbody>${Mp.rooms.map((r) => `<tr><td>${esc(r.name)} <span class="mu">${esc(lv(r.level))}</span></td><td class="n">${r.loops ? `${r.loops} (${fn(r.loopLen, 0)} m)` : r.rads ? r.rads + ' rad.' : '—'}</td><td class="n">${r.sup || r.ext ? `${r.sup} / ${r.ext}` : '—'}</td><td class="n">${r.fix || '—'}</td><td class="n">${r.sockets || '—'}</td><td class="n">${r.switches || '—'}</td><td class="n">${r.lights || '—'}</td></tr>`).join('')}</tbody></table>`;
    return h;
  }
  function act(el, app) {
    const a = el.dataset.sx, sys = el.dataset.sys, Mp = mep(app.p), s = Mp && Mp.systems.find((x) => x.id === sys);
    if (!s) return null;
    if (a === 'plan') {
      app.engLayers = { elec: false, plumb: false, vent: false, heat: false };
      app.engLayers[s.layer] = true;
      setTimeout(() => { try { app.setTool('eng'); } catch (e) { /* planas neaktyvus */ } }, 0);
      return 'close';
    }
    if (a === 'v3') {
      const L = { water: false, sewer: false, vent: false, heat: false, cable: false };
      s.L3.forEach((k) => { L[k] = true; });
      setTimeout(() => { if (app.v3 && app.v3.mepSet) app.v3.mepSet({ on: true, L }); }, 0);
      return 'close';
    }
    return null;
  }
  S.tab({ id: 'mep', name: 'Inžinerija', html, act });
})();
