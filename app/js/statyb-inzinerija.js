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
    const byD = (k, t) => { const o = {}; arr(k).filter((x) => x.k === 'ln' && x.t === t).forEach((x) => { o[x.d] = (o[x.d] || 0) + (+x.len || 0) / 100; }); return Object.keys(o).filter((dd) => o[dd] >= 0.05).sort((a, b) => a - b).map((dd) => `Ø${dd} – ${fn(o[dd], 1)} m`).join(', '); };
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
    ], notes: (d.notes && d.notes.plumb) || [], calc: 'Nuotekų vamzdžių nuolydis: Ø50 – 2 %, Ø110 – perdangoje 1 %, grunte po žemiausio aukšto grindimis 2 % (STR 2.07.01:2003 281 p. – ne mažiau 0,02).' };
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
    if (S.sheetsHtml) h += S.sheetsHtml(p, S.mepSheets(p), 'mep', 'Inžinerijos lapai', 'lapai');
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
    if (el.dataset.sx === 'sheet') { S.sheetSel[el.dataset.g] = +el.dataset.i; return 'paint'; }
    if (el.dataset.sx === 'lapai') { S.savePdf(el, app, S.mepPdf(app.p), 'inžinerijos lapai.pdf'); return null; }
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

/* STATYB e1228: INŽINERIJOS LAPAI – planai su trasomis kiekvienam aukštui (apšvietimas, rozetės ir galia, vandentiekis ir nuotekos, šildymas, vėdinimas),
   sutartiniai ženklai, žiniaraštis ir schemos (skydo vienlinijinė, vandentiekio ir nuotekų stovų, šildymo, vėdinimo).
   Viskas – iš to paties modelio kaip planas, 3D ir sąmata (N.Eng.view); čia tik braižoma. Primityvai – N.Drawings.lib.Out (cm, y aukštyn), todėl tas pats
   brėžinys eina į langą „Brėžiniai“ (SVG), DXF ir PDF. PDF – VEKTORINIS ir TIKSLAUS mastelio (tests/statyb-lapai.js matuoja PDF failo linijas).
   API: S.mepSheets(p) → [{ kind, arg }]; S.sheetPages(doc, p, lt, { list, a4, font }) → lapų skaičius; S.mepPdf(p) → Blob (1:50, A3 / A2 / A1). */
(function () {
  const N = (window.N = window.N || {}), S = (N.Statyb = N.Statyb || {}), DR = N.Drawings, E = N.Eng;
  if (!DR || !DR.lib || !E || !S.mep) return;
  const { Out, circ, LW } = DR.lib, G = N.G;
  const fn = (v, d) => (v == null || !isFinite(v) ? '—' : (+v).toFixed(d == null ? 0 : d).replace('.', S.dc || ','));
  const builder = (p) => !!(S.isBuilder && S.isBuilder(p));
  const lv = (li) => (N.levelName ? N.levelName(li) : li + ' a.');
  const FLAG = 'Neperžiūrėta specialisto – tik pagalbinė priemonė, ne darbo projektas';
  const C = { ink: '#111317', mu: '#5d6573', wall: '#9aa0a8', light: '#b36b00', sock: '#1f4fd8', ded: '#c0262d', low: '#6b4fbb', cold: '#1769c4', hot: '#c62828', sewer: '#6b4a2b', heat: '#d9620a', sup: '#1c7c47', ext: '#a87400', fresh: '#0b7f8c', exh: '#7a5a3a' };
  const rn = (p, id) => { const r = (p.rooms || []).find((x) => x.id === id); return r ? r.name || ((N.ROOM_TYPES || {})[r.type] || {}).name || 'Patalpa' : ''; };
  const indoorLv = (p) => (p.levels || []).map((l) => l.idx).filter((i) => p.rooms.some((r) => r.level === i && !N.isOutdoor(r) && r.pts.length >= 3)).sort((a, b) => a - b);
  const Y = (q) => [q[0], -q[1]];
  const FIXN = Object.assign({ boiler: 'Katilas' }, E.FIXNAME || {});
  /** Tikslesnės ribos: tekstas – pagal lygiavimą ir pasukimą (Out.bbox laiko, kad tekstas eina į abi puses). */
  const tight = (out) => { out.bbox = (geo) => { let x0 = 1e12, y0 = 1e12, x1 = -1e12, y1 = -1e12; const add = (x, y) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; };
    out.a.forEach((e) => { if (e.t === 'pl') e.pts.forEach((q) => add(q[0], q[1])); else if (!geo) { const w = out.u(e.h) * 0.56 * e.s.length, h = out.u(e.h), l = e.a === 'start' ? 0 : e.a === 'end' ? -w : -w / 2; if (Math.abs(e.rot) > 45) { add(e.x - h, e.y + l); add(e.x + h * 0.3, e.y + l + w); } else { add(e.x + l, e.y - h * 0.3); add(e.x + l + w, e.y + h); } } });
    return x0 > x1 ? { x0: 0, y0: 0, x1: 100, y1: 100, w: 100, h: 100 } : { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }; }; return out; };
  const DEDN = { hob: 'Kaitlentė', oven: 'Orkaitė', dw: 'Indaplovė', washer: 'Skalbyklė', dryer: 'Džiovyklė', hp: 'Šilumos siurblys', recup: 'Rekuperatorius', sauna: 'Pirtis', ev: 'Elektromobilis', boiler: 'Boileris', s400: '400 V' };
  const DEDS = { hob: 'KL', oven: 'OR', dw: 'IM', washer: 'SM', dryer: 'DŽ', hp: 'ŠS', recup: 'REK', sauna: 'PIR', ev: 'EV', boiler: 'B', s400: '400V' };
  const lampZ = (q) => (q.z == null && (q.t === 'light-out' || q.t === 'lwall') ? 200 : q.z); // sieninis šviestuvas – 2,0 m, kaip 3D ir kabelių skaičiavime
  const isLightT = (t) => ['light', 'pendant', 'spot', 'lwall', 'light-out', 'bollard', 'strip'].includes(t);
  const isSw = (t) => ['switch', 'switch2', 'switchd', 'dimmer', 'pir'].includes(t);
  const isLow = (t) => ['data', 'tv', 'bell', 'intercom', 'alarm', 'smoke', 'smokeco', 'thermo', 'speaker'].includes(t);

  /* ---------- sutartiniai ženklai: dydžiai mm popieriuje (vienodi bet kuriame mastelyje) ---------- */
  function Sym(out) {
    const u = (mm) => out.u(mm);
    const at = (x, y, ang) => { const a = ((ang || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return (dx, dy) => [x + u(dx) * c - u(dy) * s, -(y + u(dx) * s + u(dy) * c)]; }; // ang – plano kryptis nuo sienos
    const P = (pts, col, o) => out.pl(pts, 'thin', Object.assign({ L: 'INZ', col, w: 0.25 }, o));
    const Ln = (a, b, col, o) => P([a, b], col, Object.assign({ c: false }, o));
    const Ci = (x, y, r, col, o) => P(circ([x, -y], u(r), 24), col, o);
    const T = (x, y, s, h, col, o) => out.tx(x, -y - u(h) * 0.36, s, Object.assign({ h, col, L: 'INZ' }, o));
    const arc = (f, r, x0, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return f(x0 + Math.cos(a) * r, Math.sin(a) * r); });
    return { u, at, P, Ln, Ci, T,
      draw(q) {
        const f = at(q.x, q.y, q.ang), t = q.t;
        if (t === 'socket' || t === 'ded' || t === 's400') {
          const col = t === 'socket' ? C.sock : C.ded;
          Ln(f(0, 0), f(0.7, 0), col); P(arc(f, 1.05, 0.7, -90, 90, 10), col, { f: t === 'socket' ? '#ffffff' : col });
          if (t === 'socket' && q.n >= 2) P(arc(f, 1.6, 0.7, -90, 90, 12), col, { c: false });
        } else if (t === 'pir') { P(arc(f, 1.0, 0, -90, 90, 10), C.light, { f: '#ffffff' }); P(arc(f, 1.7, 0.4, -60, 60, 10), C.light, { c: false }); }
        else if (isSw(t)) {
          P(arc(f, 0.55, 0.6, 0, 360, 14).slice(0, -1), C.light, { f: '#ffffff' }); Ln(f(1.0, -0.4), f(2.1, -1.5), C.light); Ln(f(2.1, -1.5), f(2.5, -1.1), C.light);
          if (t === 'switch2') { Ln(f(1.0, 0.4), f(2.1, 1.5), C.light); Ln(f(2.1, 1.5), f(2.5, 1.1), C.light); }
          if (t === 'switchd') Ln(f(1.6, -1.0), f(2.0, -0.6), C.light);
        } else if (t === 'spot') { Ci(q.x, q.y, 0.75, C.light, { f: '#ffffff' }); Ci(q.x, q.y, 0.25, C.light, { f: C.light }); }
        else if (t === 'strip') { const h = (q.len || 300) / 2, a = ((q.ang || 0) * Math.PI) / 180, dx = -Math.sin(a) * h, dy = Math.cos(a) * h; Ln(Y([q.x - dx, q.y - dy]), Y([q.x + dx, q.y + dy]), C.light, { w: 0.9 }); }
        else if (t === 'lwall') { P(arc(f, 1.2, 0, -90, 90, 10), C.light, { f: '#ffffff' }); Ln(f(0, -0.7), f(0.8, 0.5), C.light); }
        else if (isLightT(t)) { const r = 1.45, k = r * 0.7; Ci(q.x, q.y, r, C.light, { f: '#ffffff' }); Ln([q.x - u(k), -q.y - u(k)], [q.x + u(k), -q.y + u(k)], C.light); Ln([q.x - u(k), -q.y + u(k)], [q.x + u(k), -q.y - u(k)], C.light); if (t === 'pendant') Ci(q.x, q.y, 0.4, C.light, { f: C.light }); }
        else if (t === 'smoke' || t === 'smokeco') { Ci(q.x, q.y, 1.35, C.hot, { f: '#ffffff' }); T(q.x, q.y, t === 'smoke' ? 'D' : 'CO', t === 'smoke' ? 1.7 : 1.3, C.hot, { b: true }); }
        else if (t === 'panel') { P([f(0, -2.6), f(2.2, -2.6), f(2.2, 2.6), f(0, 2.6)], C.ink, { f: C.ink }); const m = f(1.1, 0); out.tx(m[0], m[1] - u(0.6), 'ES', { h: 1.7, col: '#ffffff', b: true, L: 'INZ' }); }
        else if (isLow(t)) { const lab = { data: 'RJ', tv: 'TV', bell: 'SK', intercom: 'VT', alarm: 'AP', thermo: 'T', speaker: 'G' }[t]; const m = f(1.5, 0), w = lab.length > 1 ? 1.5 : 1.1; P([[m[0] - u(w), m[1] - u(1)], [m[0] + u(w), m[1] - u(1)], [m[0] + u(w), m[1] + u(1)], [m[0] - u(w), m[1] + u(1)]], C.low, { f: '#ffffff' }); out.tx(m[0], m[1] - u(0.55), lab, { h: 1.5, col: C.low, b: true, L: 'INZ' }); }
        else if (t === 'fix') { Ci(q.x, q.y, 1.2, C.sewer, { f: '#ffffff' }); Ci(q.x - (q.hot ? u(0.45) : 0), q.y, 0.35, C.cold, { f: C.cold }); if (q.hot) Ci(q.x + u(0.45), q.y, 0.35, C.hot, { f: C.hot }); }
        else if (t === 'wman' || t === 'hman') { const col = t === 'wman' ? C.cold : C.heat; P([f(0, -2.6), f(2.4, -2.6), f(2.4, 2.6), f(0, 2.6)], col, { f: col }); const m = f(1.2, 0); out.tx(m[0], m[1] - u(0.6), t === 'wman' ? 'VK' : 'ŠK', { h: 1.7, col: '#ffffff', b: true, L: 'INZ' }); }
        else if (t === 'dhw') { Ci(q.x, q.y, 2, C.hot, { f: '#ffffff', w: 0.4 }); T(q.x, q.y, 'KV', 1.8, C.hot, { b: true }); }
        else if (t === 'ks' || t === 'src') { const w = u(t === 'ks' ? 1.9 : 2.2), h = u(t === 'ks' ? 1.1 : 1.5), col = t === 'ks' ? C.ink : C.heat; P([[q.x - w, -q.y - h], [q.x + w, -q.y - h], [q.x + w, -q.y + h], [q.x - w, -q.y + h]], col, { f: t === 'ks' ? '#ffffff' : '#fff3e8', w: t === 'ks' ? 0.25 : 0.4 }); T(q.x, q.y, t === 'ks' ? 'KS' : 'ŠŠ', 1.7, col, { b: true }); }
        else if (t === 'stack') { Ci(q.x, q.y, 1.5, C.sewer, { f: C.sewer }); T(q.x, q.y, q.lab || 'S', 1.6, '#ffffff', { b: true }); }
        else if (t === 'riser') { Ci(q.x, q.y, 1.2, C.cold, { f: '#ffffff', w: 0.4 }); T(q.x, q.y, 'St', 1.3, C.cold, { b: true }); }
        else if (t === 'pump') { P([[q.x - u(1.6), -q.y - u(1.2)], [q.x + u(1.6), -q.y - u(1.2)], [q.x + u(1.6), -q.y + u(1.2)], [q.x - u(1.6), -q.y + u(1.2)]], C.sewer, { f: C.sewer }); T(q.x, q.y, 'NS', 1.5, '#ffffff', { b: true }); }
        else if (t === 'inlet' && !q.vent) P([f(2.4, -1.2), f(0, 0), f(2.4, 1.2)], C.cold, { f: C.cold });
        else if (t === 'inlet' || t === 'sewer-out' || t === 'airout') P([f(0, -1.2), f(2.4, 0), f(0, 1.2)], t === 'inlet' ? (q.vent ? C.sup : C.cold) : t === 'airout' ? C.exh : C.sewer, { f: t === 'inlet' ? (q.vent ? C.sup : C.cold) : t === 'airout' ? C.exh : C.sewer });
        else if (t === 'airin') P([f(2.4, -1.2), f(0, 0), f(2.4, 1.2)], C.fresh, { f: C.fresh });
        else if (t === 'sup' || t === 'ext') { const col = C[t], r = 1.7; P([[q.x - u(r), -q.y - u(r)], [q.x + u(r), -q.y - u(r)], [q.x + u(r), -q.y + u(r)], [q.x - u(r), -q.y + u(r)]], col, { f: '#ffffff' }); Ln([q.x - u(1), -q.y], [q.x + u(1), -q.y], col); if (t === 'sup') Ln([q.x, -q.y - u(1)], [q.x, -q.y + u(1)], col); }
        else if (t === 'unit') { P([[q.x - u(4), -q.y - u(2.6)], [q.x + u(4), -q.y - u(2.6)], [q.x + u(4), -q.y + u(2.6)], [q.x - u(4), -q.y + u(2.6)]], C.sup, { f: '#ffffff', w: 0.5 }); T(q.x, q.y, 'REK', 2.2, C.sup, { b: true }); }
        else if (t === 'vshaft' || t === 'shaft') { const r = 1.5, a = [q.x - u(r), -q.y - u(r)], b = [q.x + u(r), -q.y + u(r)]; P([a, [b[0], a[1]], b, [a[0], b[1]]], C.ext, { f: '#ffffff' }); Ln(a, b, C.ext); Ln([b[0], a[1]], [a[0], b[1]], C.ext); }
        else if (t === 'rad') { const h = (q.len || 80) / 2, a = ((q.ang || 0) * Math.PI) / 180, w = (mm) => [Math.cos(a) * u(mm), Math.sin(a) * u(mm)], n = [-Math.sin(a) * h, Math.cos(a) * h], z = w(1.6); P([Y([q.x + n[0], q.y + n[1]]), Y([q.x + n[0] + z[0], q.y + n[1] + z[1]]), Y([q.x - n[0] + z[0], q.y - n[1] + z[1]]), Y([q.x - n[0], q.y - n[1]])], C.heat, { f: '#fde3cc' }); }
      } };
  }
  /** Užrašų vietos be persidengimų: bandomos 16 vietų aplink tašką, imama mažiausiai užstojanti. */
  function Labels(out) {
    const boxes = [], u = (mm) => out.u(mm);
    const hit = (b) => boxes.reduce((s, q) => s + Math.max(0, Math.min(b[2], q[2]) - Math.max(b[0], q[0])) * Math.max(0, Math.min(b[3], q[3]) - Math.max(b[1], q[1])) * (q[4] || 1), 0);
    return {
      block(x, y, r, k) { boxes.push([x - u(r), -y - u(r), x + u(r), -y + u(r), k || 1]); },
      box(x0, y0, x1, y1, k) { boxes.push([x0, y0, x1, y1, k || 1]); },
      put(x, y, s, o) {
        o = Object.assign({ h: 1.7, r: 2.2, col: C.mu }, o);
        const w = u(o.h) * 0.56 * String(s).length + u(0.4), h = u(o.h) * 1.15; let best = null;
        [1, 1.7, 2.6].forEach((k) => [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].forEach((d, i) => {
          const cx = x + d[0] * (u(o.r) * (k > 1 ? k * 0.75 : 1) + w / 2), cy = -y + d[1] * (u(o.r) * k + (d[0] ? 0 : h / 2)), b = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
          const c = hit(b) / (w * h) + (k - 1) * 0.12 + i * 0.004; if (!best || c < best.c) best = { c, cx, cy, b };
        }));
        boxes.push(best.b.concat(1.4)); out.tx(best.cx, best.cy - u(o.h) * 0.36, s, { h: o.h, col: o.col, b: !!o.b, halo: true, L: 'INZ' });
        return best.c;
      },
      /** Atkarpos (trasos) – kad užrašai pirma ieškotų vietos šalia linijų. */
      line(pts) { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], m = u(0.4); if (Math.abs(a[0] - b[0]) < m || Math.abs(a[1] - b[1]) < m) boxes.push([Math.min(a[0], b[0]) - m, -Math.max(a[1], b[1]) - m, Math.max(a[0], b[0]) + m, -Math.min(a[1], b[1]) + m, 1]); } },
      /** Užrašas savo patalpoje: variantai (viena eilutė, dvi, mažesnis šriftas) ir 9 × 9 vietų – imamas skaitomiausias, kuris nelipa ant kitų ir neišeina iš patalpos. */
      room(P, vars, o) {
        const bb = G.bbox(P), pip = N.G.inPoly, cx0 = bb.x0 + bb.w / 2, cy0 = bb.y0 + bb.h / 2; let best = null;
        vars.forEach((v, vi) => {
          const h = v.h, w = Math.max(...v.l.map((t) => t.length)) * u(h) * 0.58 + u(0.6), hh = v.l.length * u(h) * 1.25;
          for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
            const x = bb.x0 + (bb.w * (i + 0.5)) / 9, y = bb.y0 + (bb.h * (j + 0.5)) / 9, b = [x - w / 2, -y - hh / 2, x + w / 2, -y + hh / 2];
            const out4 = pip ? [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]], [x, -y]].filter((q) => !pip([q[0], -q[1]], P)).length : 0;
            const c = hit(b) / (w * hh) + out4 * 0.35 + vi * 0.11 + (Math.abs(x - cx0) / bb.w + Math.abs(y - cy0) / bb.h) * 0.05;
            if (!best || c < best.c) best = { c, x, y, b, v };
          }
        });
        boxes.push(best.b.concat(1.6)); const v = best.v, st = u(v.h) * 1.25;
        v.l.forEach((t, i) => out.tx(best.x, -best.y + ((v.l.length - 1) / 2 - i) * st - u(v.h) * 0.36, t, { h: v.h, col: o.col, b: o.b !== false, halo: true, L: 'INZ' }));
        return best.c;
      } };
  }
  /** Tekstas į dvi artimo ilgio eilutes. */
  const two = (t) => { const w = (S.tr ? S.tr(String(t)) : String(t)).split(' '); // EN: pirma verčiama, tada laužiama
    if (w.length < 2) return [t]; let b = null; for (let i = 1; i < w.length; i++) { const l = [w.slice(0, i).join(' '), w.slice(i).join(' ')], m = Math.max(l[0].length, l[1].length); if (!b || m < b.m) b = { m, l }; } return b.l; };

  /* ---------- plano pagrindas: tos pačios sienos, angos, patalpos ir matmenys kaip plano lape ---------- */
  function base(p, li, S_, o) {
    const src = DR.primsFor(p, 'plan', li, S_), out = tight(new Out(S_)), names = [];
    const wb = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    src.a.forEach((e) => { if (e.L === 'SIENOS' && e.pts) e.pts.forEach((q) => { wb.x0 = Math.min(wb.x0, q[0]); wb.x1 = Math.max(wb.x1, q[0]); wb.y0 = Math.min(wb.y0, q[1]); wb.y1 = Math.max(wb.y1, q[1]); }); });
    const inside = (q) => q[0] > wb.x0 + 1 && q[0] < wb.x1 - 1 && q[1] > wb.y0 + 1 && q[1] < wb.y1 - 1;
    const dims = src.a.filter((e) => e.L === 'MATMENYS' && !e.dxfOnly && !(e.t === 'tx' ? inside([e.x, e.y]) : e.pts.some(inside)));
    src.a.forEach((e) => {
      if (e.dxfOnly || e.L === 'PJUVIAI' || e.L === 'ANGU_ZYMES' || e.L === 'MATMENYS' || e.L === 'UZPILDAS') return;
      const q = Object.assign({}, e); delete q.pat; delete q.solid; delete q.op;
      if (e.L === 'SIENOS' || e.L === 'KONSTRUKCIJOS') { if (e.t === 'tx') return; if (q.f) q.f = e.f === '#ffffff' ? e.f : '#e6e8ec'; q.col = C.wall; q.w = e.st === 'cut' ? 0.3 : 0.15; if (e.st === 'none') { delete q.w; delete q.col; } }
      else if (e.L === 'ANGOS') { q.col = '#aeb4bd'; q.w = 0.13; if (e.st === 'none') { delete q.w; delete q.col; } }
      else if (e.L === 'BALDAI') { q.col = '#d3d7dd'; q.w = 0.1; delete q.f; }
      else if (e.L === 'APLINKA') return;
      else if (e.L === 'TEKSTAS') { // „1.02“, pavadinimas, plotas → viena etiketė, kuriai vieta parenkama po visų ženklų
        if (e.t !== 'tx') return; if (/^R?\d+\.\d\d$/.test(e.s)) names.push({ x: e.x, y: -e.y, nr: e.s, s: '' }); else if (names.length && e.s.length > 1 && !/m²|\d,\d/.test(e.s)) names[names.length - 1].s += (names[names.length - 1].s ? ' ' : '') + e.s; return; }
      out.a.push(q);
    });
    if (!o || o.dims !== false) dims.forEach((e) => out.a.push(Object.assign({}, e)));
    // užpildo sluoksniai (mūras) po visomis sienomis – pilka
    return { out, wb, names };
  }

  /* ---------- lentelės ir ženklai šalia plano (popieriaus mm) ---------- */
  /** Stulpelis: x – kairysis kraštas (cm), top – viršus (cm). Eilutės laužomos į kitą stulpelį, kai viršijamas aukštis Hmm. */
  function Column(out, x, top, Hmm, Wmm) {
    const u = (mm) => out.u(mm); let cx = x, y = 0, n = 0;
    const fit = (h) => { if (y + h > Hmm && y > 0) { cx += u(Wmm + 6); y = 0; n++; return true; } return false; };
    const tx = (dx, s, h, o) => out.tx(cx + u(dx), top - u(y + h), s, Object.assign({ h, a: 'start', col: C.ink, L: 'LENTELE' }, o));
    const cut = (s, w, h) => { s = String(s == null ? '' : s); const m = Math.floor(w / (h * 0.52)); return s.length > m ? s.slice(0, Math.max(1, m - 1)) + '…' : s; };
    const rule = (dy) => out.ln([cx, top - u(y + dy)], [cx + u(Wmm), top - u(y + dy)], 'thin', { L: 'LENTELE', col: '#c4c9d1', w: 0.13 });
    const api = {
      n: () => n + 1, W: Wmm,
      title(s) { fit(14); y += y ? 2.5 : 0; tx(0, s, 2.6, { b: true }); y += 4.2; },
      text(s, h) { h = h || 1.9; const m = Math.floor(Wmm / (h * 0.5)); let l = ''; (S.tr ? S.tr(String(s)) : String(s)).split(' ').concat(['\n']).forEach((w) => { if (w === '\n' || (l + ' ' + w).length > m) { if (l) { fit(h * 1.45); tx(0, l, h, { col: C.mu }); y += h * 1.45; } l = w === '\n' ? '' : w; } else l = l ? l + ' ' + w : w; }); },
      /** cols: [[antraštė, plotis mm, 'r'?]…] */
      table(cols, rows, h, cont) {
        h = h || 1.9; const rh = h * 1.55;
        const head = () => { let dx = 0; cols.forEach((c) => { tx(c[2] ? dx + c[1] - 0.8 : dx, c[0], h, { b: true, col: C.mu, a: c[2] ? 'end' : 'start' }); dx += c[1]; }); rule(rh - 0.3); y += rh + 0.3; };
        fit(rh * 3); head();
        rows.forEach((r) => { if (fit(rh)) { if (cont) api.title(cont + ' (tęsinys)'); head(); } let dx = 0; cols.forEach((c, i) => { tx(c[2] ? dx + c[1] - 0.8 : dx, cut(r[i], c[1] - 0.8, h), h, { a: c[2] ? 'end' : 'start', b: !!r.b, col: r.col && i === 0 ? r.col : C.ink }); dx += c[1]; }); y += rh; });
        y += 1;
      },
      /** sutartinis ženklas: draw(x, y) – x, y plano koordinatės (cm, y žemyn) */
      sym(draw, s) { fit(5.2); draw(cx + u(4), -(top - u(y + 2.4))); tx(10.5, cut(s, Wmm - 11, 1.9), 1.9, {}); out.a[out.a.length - 1].y = top - u(y + 3.1); y += 5.1; },
    };
    return api;
  }
  /** Mastelio liniuotė: tiksliai 5 m (arba 2 m) atkarpa. Spalva #010203 – kad testas ją rastų PDF faile. */
  function scaleBar(out, x, y) {
    const u = (mm) => out.u(mm), n = out.S <= 100 ? 5 : 10;
    for (let i = 0; i < n; i++) out.pl([[x + i * 100, y], [x + (i + 1) * 100, y], [x + (i + 1) * 100, y + u(1.2)], [x + i * 100, y + u(1.2)]], 'thin', { L: 'MASTELIS', f: i % 2 ? '#ffffff' : '#111317', col: '#111317', w: 0.13 });
    out.ln([x, y - u(0.8)], [x + n * 100, y - u(0.8)], 'thin', { L: 'MASTELIS', col: '#010203', w: 0.2 });
    for (let i = 0; i <= n; i += n / 5) out.tx(x + i * 100, y + u(2), String(i) + (i === n ? ' m' : ''), { h: 1.8, L: 'MASTELIS' });
  }

  const SYS = {
    'mep-el1': { code: 'E1', name: 'Elektra: apšvietimas' }, 'mep-el2': { code: 'E2', name: 'Elektra: rozetės, galia ir silpnos srovės' },
    'mep-vn': { code: 'VN', name: 'Vandentiekis ir nuotekos' }, 'mep-sild': { code: 'ŠL', name: 'Šildymas' }, 'mep-ved': { code: 'VĖ', name: 'Vėdinimas' } };
  const lvNo = (li) => (li < 0 ? 'R' + -li : String(li + 1));

  /** Vieno aukšto vienos sistemos planas. */
  function plan(p, kind, li, S_, o) {
    o = o || {};
    const d = E.view(p) || {}, { out, wb, names } = base(p, li, S_, o), Sy = Sym(out), Lb = Labels(out), u = (mm) => out.u(mm);
    const on = (k) => (d[k] || []).filter((q) => q.level === li), pt = (a, t) => a.filter((q) => q.k === 'pt' && (!t || (Array.isArray(t) ? t.includes(q.t) : q.t === t))), ln = (a, t) => a.filter((q) => q.k === 'ln' && (!t || q.t === t));
    const roomAt = (q) => p.rooms.find((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3 && N.G.inPoly([q.x, q.y], r.pts));
    // pavadinimas – visada (mažame mastelyje plano pagrindas palieka tik numerį, ir meistras nežinotų, kuri patalpa 1.05)
    const roomNames = () => names.forEach((q) => { const r = roomAt(q), t = (q.nr + ' ' + ((r && rn(p, r.id)) || q.s)).trim(); if (r) Lb.room(r.pts, [{ l: [t], h: 2.3 }, { l: two(t), h: 2.3 }, { l: [t], h: 1.8 }, { l: two(t), h: 1.8 }, { l: two(t), h: 1.5 }], { col: '#4a515c' }); else Lb.put(q.x, q.y, t, { h: 2.3, r: 0.2, col: '#4a515c', b: true }); });
    const used = new Map(), use = (k, q, s) => { if (!used.has(k)) used.set(k, [q, s]); };
    const poly = (pts, col, w, dash, op) => { if (w >= 0.18 && col[0] === '#') Lb.line(pts); return out.pl(pts.map(Y), 'thin', { c: false, L: 'INZ', col, w, dash, op }); };
    const lens = {}, addLen = (k, m) => { lens[k] = (lens[k] || 0) + m; };
    const tables = [];
    const lineLabel = (l, s, col) => { let b = 0, bi = 1; for (let i = 1; i < l.pts.length; i++) { const q = G.dist(l.pts[i - 1], l.pts[i]); if (q > b) { b = q; bi = i; } } if (b < u(9)) return; const a = l.pts[bi - 1], c = l.pts[bi]; Lb.put((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, s, { h: 1.8, r: 1.1, col }); };

    if (kind === 'mep-el1' || kind === 'mep-el2') {
      const L1 = kind === 'mep-el1', all = on('elec'), byC = (d.circuits || []).filter((c) => (c.kind === 'light') === L1);
      const rows = [], kris = new Map(), inL = (q, l) => p.rooms.some((r) => r.level === l && !N.isOutdoor(r) && r.pts.length >= 3 && N.G.inPoly(q, r.pts));
      const crossLv = (s) => { const all = (l) => s.pts.every((q, i) => i === s.pts.length - 1 || inL(q, l)); return all(s.b.level) || !all(s.a.level) ? s.b.level : s.a.level; };
      byC.forEach((c) => {
        const R = E.circuitRoute(p, d, c), here = R.filter((s) => (s.a.level === s.b.level ? s.a.level === li : crossLv(s) === li)); // į kitą aukštą – brėžiama tame aukšte, kuriame visa trasa yra name; kitame – tik stovo ženklas
        R.filter((s) => s.a.level !== s.b.level && (s.a.level === li || s.b.level === li)).forEach((s) => { const q = crossLv(s) === s.b.level ? s.a : s.b, k = Math.round(q.x / 30) + '|' + Math.round(q.y / 30), g = kris.get(k) || { x: q.x, y: q.y, c: [], to: s.a.level === li ? s.b.level : s.a.level, via: crossLv(s) !== li }; g.c.push(c.n); kris.set(k, g); });
        if (!here.length) return;
        const col = L1 ? C.light : c.kind === 'ded' ? C.ded : C.sock, off = (((c.n * 3) % 7) - 3) * u(0.35);
        here.forEach((s) => { // trasa – stačiu kampu lubomis, kaip skaičiuojamas kabelio ilgis; gretimos grandinės pastumtos iki 1 mm popieriuje, kad nesusilietų
          const T = s.pts, H = (i) => i > 0 && i < T.length && Math.abs(T[i][1] - T[i - 1][1]) < 0.01, W = (i) => i > 0 && i < T.length && !H(i), P = T.map((q, i) => [q[0] + (W(i) || W(i + 1) ? off : 0), q[1] + (H(i) || H(i + 1) ? off : 0)]); P.unshift(T[0]); P.push(T[T.length - 1]);
          poly(P, col, 0.18, s.a.level !== s.b.level ? [1.5, 1] : null); });
        const ids = new Set(c.pts), pts = all.filter((q) => ids.has(q.id)), ex = (c.extra || []).filter((q) => q.level === li);
        const B = Bcache(p, d), it = B && B.list.find((x) => x.c.n === c.n);
        if (pts.length + ex.length) rows.push(Object.assign(['C' + c.n, c.name.replace(' – ' + lv(c.level), ''), (it ? it.brk : 'B' + c.a) + (c.ph === 3 ? ' 3f' : ''), c.cab.replace('x', '×').replace('.', ','), pts.length + ex.length, c.len], { col }));
        ex.forEach((q) => { const s = { t: 'light', x: q.x, y: q.y }; Sy.draw(s); Lb.block(q.x, q.y, 1.4, 3); s.c = c.n; lab.push(s); use('light', s, 'Lubinis šviestuvas'); });
      });
      const draw = all.filter((q) => (L1 ? isLightT(q.t) || isSw(q.t) || q.t === 'panel' : !isLightT(q.t) && !isSw(q.t)));
      const NM = Object.assign({}, E.TNAME || {}, { socket: 'Rozetė (dviguba – su antru lanku)', ded: 'Atskiros grupės galios išvadas (raidės – prietaisas)', s400: 'Trifazis lizdas 400 V', panel: 'Elektros skydas (ES)', data: 'RJ – duomenų lizdas', tv: 'TV – televizijos lizdas', bell: 'SK – skambutis', intercom: 'VT – vaizdo telefonspynė', alarm: 'AP – apsaugos jutiklis', thermo: 'T – patalpos termostatas', smoke: 'D – dūmų signalizatorius', smokeco: 'CO – dūmų ir CO signalizatorius', switch: 'Šviesos jungiklis', switch2: 'Perjungiklis (valdymas iš dviejų vietų)', switchd: 'Dviejų klavišų jungiklis' });
      if (L1) { // valdymo ryšiai: jungiklis → šviestuvai (brūkšninė)
        const byId = new Map((d.elec || []).map((q) => [q.id, q]));
        all.filter((q) => q.ctrl && q.ctrl.length).forEach((q) => { let cur = q; const rest = q.ctrl.map((id) => byId.get(id) || (p.items || []).find((it) => it.id === id)).filter((l) => l && l.level === li);
          while (rest.length) { let bi = 0; rest.forEach((l, i) => { if (G.dist([l.x, l.y], [cur.x, cur.y]) < G.dist([rest[bi].x, rest[bi].y], [cur.x, cur.y])) bi = i; }); const l = rest.splice(bi, 1)[0]; poly([[cur.x, cur.y], [l.x, l.y]], '#8a8f98', 0.13, [0.8, 0.8]); cur = l; } });
      }
      const esq = all.filter((q) => q.t === 'panel').map((q) => { const a = ((q.ang || 0) * Math.PI) / 180; return [q.x + Math.cos(a) * u(1.1), q.y + Math.sin(a) * u(1.1), Math.abs(Math.cos(a)) > 0.7]; });
      kris.forEach((g) => { let y = g.y - u(2.2); esq.forEach(([ex, ey, v]) => { const hh = v ? 2.6 : 1.1, ww = v ? 1.1 : 2.6; if (Math.abs(g.x - ex) < u(ww + 2) && Math.abs(y - ey) < u(hh + 1.3)) y = ey - u(hh + 1.6); }); g.yy = y; /* „KS“ – ne ant skydo ženklo */ Sy.draw({ t: 'ks', x: g.x, y }); Lb.block(g.x, y, 2, 3); });
      draw.forEach((q) => { Sy.draw(q); const a = ((q.ang || 0) * Math.PI) / 180, k = q.wall ? 1.2 : 0; Lb.block(q.x + Math.cos(a) * u(k), q.y + Math.sin(a) * u(k), 1.4, 3); use(q.t, q, NM[q.t] || q.t); });
      roomNames();
      draw.concat(lab).forEach((q) => {
        if (q.t === 'panel') return;
        const h0 = q.t === 'socket' ? 30 : isSw(q.t) ? 110 : null, z = q.z != null && q.z !== h0 && !isLightT(q.t) ? ' h' + q.z : '';
        const s = [q.t === 'ded' ? DEDS[q.key] || '' : '', q.c ? 'C' + q.c : '', q.ip || q.grp === 'wet' ? 'IP44' : '', q.n > 2 ? '×' + q.n : ''].filter(Boolean).join(' ') + z;
        if (s.trim()) Lb.put(q.x, q.y, s.trim(), { h: 1.8, r: 2, col: C.ink });
      });
      kris.forEach((g) => { const n = [...new Set(g.c)].sort((a, b) => a - b), t = n.reduce((a, v, i) => a + (i && v === n[i - 1] + 1 ? (v + 1 === n[i + 1] ? '' : '–C' + v) : (i ? ', ' : '') + 'C' + v), ''); Lb.put(g.x, g.yy, t, { h: 1.8, r: 2.4, col: C.ink }); });
      tables.push({ t: 'Grandinės šiame aukšte', cols: [['Nr.', 8], ['Grandinė', 36], ['Autom.', 11], ['Kabelis', 13], ['Taškų', 9, 'r'], ['Ilgis, m', 11, 'r']], rows });
      const cnt = {}; draw.concat(lab).forEach((q) => { const n = q.t === 'ded' ? 'Galios išvadas: ' + (DEDN[q.key] || q.key) : q.t === 'socket' ? (q.n > 1 ? `Rozetė, ${q.n} ${q.n < 10 ? 'lizdai' : 'lizdų'}` : 'Rozetė') + (q.ip || q.grp === 'wet' ? ', IP44' : '') : TN(q.t) || (q.t === 'light' ? 'Lubinis šviestuvas' : q.t); const zq = lampZ(q), z = isLightT(q.t) && zq == null ? 'lubose' : ['smoke', 'smokeco', 'speaker'].includes(q.t) ? 'lubose' : zq != null ? zq + ' cm' : '—'; const k = n + '|' + z; cnt[k] = (cnt[k] || 0) + (q.lenOnly ? 0 : 1); });
      tables.push({ t: 'Žiniaraštis (šis aukštas)', cols: [['Elementas', 56], ['Aukštis', 18], ['Kiekis', 14, 'r']], rows: Object.keys(cnt).sort().map((k) => { const [n, z] = k.split('|'); return [n, z, cnt[k] + ' vnt']; }) });
      tables.notes = ['Aukščiai – nuo gatavų grindų iki taško centro; be užrašo: rozetės 30 cm, jungikliai 110 cm.', 'Grandinės ilgis – visos grandinės nuo skydo, su vertikaliais ir 15 % atsarga (kaip sąmatoje).', L1 ? 'Ištisinė linija – kabelio trasa lubomis; pilka brūkšninė – ką valdo jungiklis.' : 'Trasos – lubomis, nusileidimai sienose statmenai virš taško.'];
      if (kris.size) { const g0 = [...kris.values()][0]; use('ks', { t: 'ks', x: g0.x, y: g0.yy }, 'KS – kabelių stovas į kitą aukštą (C – grandinės)'); if ([...kris.values()].some((g) => !g.via)) used.set('_kx', [null, 'Trasa nuo kabelių stovo (iš kito aukšto)', [1.5, 1], L1 ? C.light : C.sock]); }
      if (L1) used.set('_ctrl', [null, 'Jungiklio valdymo ryšys', [0.8, 0.8], '#8a8f98']);
      used.set('_cab', [null, 'Kabelio trasa (C – grandinės numeris)', null, L1 ? C.light : C.sock]);
    }
    if (kind === 'mep-vn') {
      const P = on('plumb').filter((q) => !(q.main && q.level === (d.plumb.find((x) => x.t === 'wman') || {}).level)); // įvado stovas ties kolektoriumi – pats VK
      ln(P).sort((a, b) => (a.t === 'sewer' ? 0 : 1) - (b.t === 'sewer' ? 0 : 1)).forEach((l) => { poly(l.pts, C[l.t], l.t === 'sewer' ? (l.d >= 110 ? 0.7 : 0.45) : l.d >= 20 ? 0.4 : 0.28, l.t === 'sewer' ? [2.4, 1.2] : l.t === 'hot' ? [1.6, 0.6] : null); addLen(l.t + '|' + l.d, LN(l) / 100); });
      ['cold', 'hot', 'sewer'].forEach((t) => bridges(ln(P, t), pt(P).filter((q) => (t === 'sewer' ? (q.t === 'fix' && q.dr) || q.t === 'stack' : (q.t === 'fix' && (t === 'cold' || q.hot)) || q.t === 'wman' || q.t === 'dhw' || q.t === 'riser')), t === 'sewer' ? 50 : 75).forEach((l) => poly(l.pts, C[t], t === 'sewer' ? (l.d >= 110 ? 0.7 : 0.45) : 0.28, t === 'sewer' ? [2.4, 1.2] : t === 'hot' ? [1.6, 0.6] : null)));
      const stk = pt(P, 'stack');
      pt(P).forEach((q) => { // vandens stovo ženklas – šalia nuotekų stovo ženklo (tikra vieta – TL lape)
        const s = q.t === 'riser' && stk.find((v) => G.dist([v.x, v.y], [q.x, q.y]) < u(2.8)); if (s) { const L = G.dist([s.x, s.y], [q.x, q.y]) || 1, k = u(2.8) / L; q = Object.assign({}, q, L > 1 ? { x: s.x + (q.x - s.x) * k, y: s.y + (q.y - s.y) * k } : { x: s.x + u(2.8) }); }
        Sy.draw(q); Lb.block(q.x, q.y, 1.6, 3); });
      roomNames();
      const seen = new Set();
      ln(P).slice().sort((a, b) => b.len - a.len).forEach((l) => { const k = l.t + l.d, n = [...seen].filter((x) => x.startsWith(k + '#')).length; if (n >= 4) return; seen.add(k + '#' + n); lineLabel(l, 'Ø' + l.d + (l.t === 'sewer' ? ` i=${fn(slope(p, l) * 100, 0)} %` : ''), C[l.t]); });
      pt(P).forEach((q) => { const s = q.t === 'fix' ? (FIXN[q.ft] || q.ft) + (q.n > 1 ? ' ×' + q.n : '') : q.t === 'stack' ? stackName(p, d, q) + ' Ø110' : q.main ? 'Įvadas Ø32 į VK (' + lv(d.plumb.find((x) => x.t === 'wman').level) + ')' : q.lab && q.t !== 'riser' ? q.lab : ''; if (s) Lb.put(q.x, q.y, s, { h: 1.9, r: 2.2, col: q.t === 'fix' ? C.ink : q.t === 'inlet' ? C.cold : C.sewer }); });
      const NM = { fix: 'Prietaisas (mėlynas – šaltas, raudonas – karštas)', wman: 'VK – vandens įvadas ir kolektorius', dhw: 'KV – karšto vandens talpykla', stack: 'S – nuotekų stovas Ø110', riser: 'St – vandentiekio stovas', inlet: 'Vandentiekio įvadas', 'sewer-out': 'Nuotekų išvadas', pump: 'NS – nuotekų siurblinė' };
      pt(P).forEach((q) => use(q.t, q.t === 'fix' ? Object.assign({}, q, { hot: true }) : q, NM[q.t] || q.t));
      [['cold', 'Šaltas vanduo'], ['hot', 'Karštas vanduo'], ['sewer', 'Nuotekos (i – nuolydis stovo link)']].forEach(([t, s]) => { if (ln(P, t).length) used.set('_' + t, [null, s, t === 'sewer' ? [2.4, 1.2] : t === 'hot' ? [1.6, 0.6] : null, C[t]]); });
      tables.push({ t: 'Prietaisai', cols: [['Prietaisas', 30], ['Patalpa', 34], ['Vanduo', 12], ['Nuot.', 12, 'r']], rows: pt(P, 'fix').map((q) => [(FIXN[q.ft] || q.ft) + (q.n > 1 ? ' ×' + q.n : ''), rn(p, q.room), q.hot ? 'Š + K' : 'Š.', q.dr ? 'Ø' + q.dr : '—']) });
      tables.push({ t: 'Vamzdžiai (šis aukštas)', cols: [['Vamzdis', 48], ['Skersmuo', 18], ['Ilgis, m', 22, 'r']], rows: Object.keys(lens).filter((k) => lens[k] >= 0.05).sort().map((k) => { const [t, dd] = k.split('|'); return [{ cold: 'Šaltas vanduo', hot: 'Karštas vanduo', sewer: 'Nuotekos' }[t], 'Ø' + dd, fn(lens[k], 1)]; }) });
      tables.notes = ['Skersmenys – išoriniai, mm. Vanduo – grindyse / sienose nuo kolektoriaus; karšto vandens vamzdžius izoliuoti.', 'Prieš uždengiant – hidraulinis bandymas ir nuotraukos (skirtukas „Kontrolė“).'].concat(freeRisers(p, li, pt(P, 'stack')).map((q) => FREE('Stovas ' + stackName(p, d, q))), noFix(p, li, pt(P, 'fix')));
    }
    if (kind === 'mep-sild') {
      const H = on('heat'), LS = d.sum && d.sum.heat && d.sum.heat.loss, byR = {}; ((LS && LS.rooms) || []).forEach((r) => { byR[r.id] = r; });
      pt(H, 'loop').forEach((q) => {
        if (q.pts) out.pl(q.pts.map(Y), 'thin', { L: 'INZ', col: C.heat, w: 0.18, dash: [2, 1] });
        serpentine(q).forEach((s) => poly(s, C.heat, 0.13));
      });
      ln(H, 'heat').forEach((l) => { poly(l.pts, C.heat, 0.7); addLen(l.d, LN(l) / 100); });
      pt(H, ['rad', 'hman']).forEach((q) => { Sy.draw(q); Lb.block(q.x, q.y, 2.4, 3); });
      on('elec').filter((q) => q.t === 'thermo').forEach((q) => { Sy.draw(q); use('thermo', q, 'T – patalpos termostatas'); });
      roomNames();
      pt(H, 'loop').forEach((q) => { const k = q.n > 1 ? `K${q.k0}–K${q.k0 + q.n - 1}` : 'K' + q.k0; const a = `${k}: ${q.n > 1 ? q.n + ' × ' : ''}~${fn(q.len / Math.max(1, q.n))} m`, b = `žingsnis ${q.sp || '—'} cm`, r = p.rooms.find((x) => x.id === q.room);
        if (r) Lb.room(r.pts, [{ l: [a + ', ' + b], h: 1.8 }, { l: [a, b], h: 1.8 }, { l: [a, b], h: 1.5 }, { l: [k], h: 1.8 }], { col: C.heat }); else Lb.put(q.x, q.y + u(6), a + ', ' + b, { h: 1.8, r: 0.5, col: C.heat, b: true }); });
      pt(H, 'hman').forEach((q) => { Lb.put(q.x, q.y, `${q.loops || 0} išvadų`, { h: 1.8, r: 3, col: C.heat }); use('hman', q, 'ŠK – šildymo kolektorius'); });
      pt(H, 'rad').forEach((q) => { Lb.put(q.x, q.y, `${q.len} cm`, { h: 1.7, r: 2.4, col: C.heat }); use('rad', Object.assign({}, q, { len: Math.min(q.len, u(6)) }), 'Radiatorius (ilgis cm)'); });
      if (pt(H, 'loop').length) { used.set('_zone', [null, 'Šildomo ploto riba', [2, 1], C.heat]); used.set('_loop', [null, 'Grindinio šildymo vamzdis Ø16 (vijos – tikru žingsniu)', null, C.heat]); }
      if (ln(H, 'heat').length) used.set('_main', [null, 'Vamzdžiai nuo kolektoriaus iki patalpos (tiekimas ir grįžtamas)', null, C.heat, 0.7]);
      { const hs = heatSrc(d); if (hs && hs.level === li) { const q = { t: 'src', x: hs.x, y: hs.y }; Sy.draw(q); Lb.block(q.x, q.y, 2.4, 3); use('src', q, 'ŠŠ – šilumos šaltinis'); } }
      tables.push({ t: 'Grindinio šildymo kontūrai', cols: [['Kontūrai', 14], ['Patalpa', 32], ['Žingsnis', 13, 'r'], ['Vamzdis, m', 15, 'r'], ['Galia, W', 14, 'r']], rows: pt(H, 'loop').map((q) => [q.n > 1 ? `K${q.k0}–K${q.k0 + q.n - 1}` : 'K' + q.k0, rn(p, q.room), q.sp ? q.sp + ' cm' : '—', q.len, byR[q.room] ? fn(byR[q.room].Phi) : '—']) });
      if (pt(H, 'rad').length) tables.push({ t: 'Radiatoriai', cols: [['Patalpa', 50], ['Ilgis', 19, 'r'], ['Galia, W', 19, 'r']], rows: pt(H, 'rad').map((q) => [rn(p, q.room), q.len + ' cm', byR[q.room] ? fn(byR[q.room].Phi) : '—']) });
      tables.push({ t: 'Vamzdžiai nuo kolektoriaus (šis aukštas)', cols: [['Vamzdis', 48], ['Skersmuo', 18], ['Ilgis, m', 22, 'r']], rows: Object.keys(lens).map((k) => ['Kolektorius – patalpa', 'Ø' + k, fn(lens[k], 1)]) });
      tables.notes = [LS && LS.flow ? `Tiekiamo / grįžtamo vandens temperatūra ${LS.flow} / ${LS.flow - ((E.HEAT_DESIGN || {}).dT || 5)} °C; galia pagal patalpos nuostolius, kai lauke ${LS.te} °C.` : 'Galia – pagal patalpos šilumos nuostolius.', 'Vienas kontūras – ne ilgesnis kaip 100 m. Prieš betonuojant – slėgio bandymas; betonuojama su slėgiu vamzdžiuose.', mainTxt(d)].filter(Boolean);
    }
    if (kind === 'mep-ved') {
      const V = on('vent'), RX = (() => { try { E.mep3d(p, d); return E.routedXY(p, d); } catch (e) { return null; } })();
      ln(V).forEach((l) => { const R = RX && RX.get(l.id), w = Math.max(0.6, (l.d / 10) * (10 / S_)); (R && R.length ? R : [l.pts]).forEach((q) => { poly(q, mixW(C[l.t]), w); poly(q, C[l.t], 0.18, l.t === 'fresh' || l.t === 'exh' ? [2, 0.8] : null); }); addLen(l.t + '|' + l.d, LN(l) / 100); });
      ['sup', 'ext'].forEach((t) => bridges(ln(V, t).flatMap((l) => { const R = RX && RX.get(l.id); return (R && R.length ? R : [l.pts]).map((q) => ({ t, d: l.d, pts: q })); }), pt(V, t).concat(pt(V, 'unit')), 90).forEach((l) => { poly(l.pts, mixW(C[t]), Math.max(0.6, l.d / S_)); poly(l.pts, C[t], 0.18); }));
      pt(V).forEach((q) => { let s = q.t === 'inlet' ? Object.assign({ vent: true }, q) : q; const un = q.t === 'vshaft' && pt(V, 'unit').find((v) => Math.abs(v.x - q.x) < u(6) && Math.abs(v.y - q.y) < u(4)); if (un) s = q = Object.assign({}, q, { x: un.x + u(q.x < un.x ? -6.4 : 6.4) }); /* šachta ties pačiu rekuperatoriumi – ženklas greta */ Sy.draw(s); Lb.block(q.x, q.y, q.t === 'unit' ? 4 : 1.8, 3); });
      roomNames();
      const seen = {};
      ln(V).slice().sort((a, b) => b.len - a.len).forEach((l) => { const k = l.t + l.d; seen[k] = (seen[k] || 0) + 1; if (seen[k] <= 5) lineLabel(l, 'Ø' + l.d, C[l.t]); });
      pt(V).forEach((q) => { const s = q.t === 'sup' ? 'T ' + q.q + ' m³/h' : q.t === 'ext' ? 'Š ' + q.q + ' m³/h' : q.t === 'vshaft' ? 'šachta ' + shaftD(d, q) : q.t === 'shaft' ? q.lab || 'šachta' : q.lab || ''; if (s) Lb.put(q.x, q.y, s, { h: 1.9, r: q.t === 'unit' ? 4.5 : 2.4, col: C[q.t] || C.ext, b: q.t === 'sup' || q.t === 'ext' }); });
      const NM = { sup: 'T – tiekimo difuzorius, m³/h', ext: 'Š – šalinimo difuzorius, m³/h', unit: 'REK – rekuperatorius', vshaft: 'Ortakių šachta į kitą aukštą', shaft: 'Natūralaus vėdinimo kanalas', airin: 'Lauko oro paėmimas', airout: 'Oro išmetimas', inlet: 'Oro pritekėjimo vožtuvas' };
      pt(V).forEach((q) => use(q.t, q.t === 'inlet' ? Object.assign({ vent: true }, q) : q, NM[q.t] || q.t));
      [['sup', 'Tiekimo ortakis (plotis – tikras skersmuo)'], ['ext', 'Šalinimo ortakis'], ['fresh', 'Lauko oro ortakis (šiltintas)'], ['exh', 'Išmetamo oro ortakis (šiltintas)']].forEach(([t, s]) => { if (ln(V, t).length) used.set('_' + t, [null, s, t === 'fresh' || t === 'exh' ? [2, 0.8] : null, C[t]]); });
      const bal = {}; pt(V, ['sup', 'ext']).forEach((q) => { const r = (bal[q.room] = bal[q.room] || { s: 0, e: 0 }); r[q.t === 'sup' ? 's' : 'e'] += q.q || 0; });
      const T = Object.values(bal).reduce((a, r) => [a[0] + r.s, a[1] + r.e], [0, 0]);
      tables.push({ t: 'Oro kiekiai pagal patalpas, m³/h', cols: [['Patalpa', 48], ['Tiekti', 20, 'r'], ['Šalinti', 20, 'r']], rows: Object.keys(bal).map((k) => [rn(p, k), bal[k].s || '—', bal[k].e || '—']).concat([Object.assign(['Iš viso šiame aukšte', T[0], T[1]], { b: true })]) });
      tables.push({ t: 'Ortakiai (šis aukštas)', cols: [['Ortakis', 48], ['Skersmuo', 18], ['Ilgis, m', 22, 'r']], rows: Object.keys(lens).filter((k) => lens[k] >= 0.05).sort().map((k) => { const [t, dd] = k.split('|'); return [{ sup: 'Tiekimo', ext: 'Šalinimo', fresh: 'Lauko oro', exh: 'Išmetamo oro' }[t] || t, 'Ø' + dd, fn(lens[k], 1)]; }) });
      tables.notes = ['Ortakiai – virš pakabinamų lubų arba perdangoje; trasos – su apėjimais aplink stovus kaip 3D.', 'Prieš uždengiant – sandarumo patikra, nuotraukos; po montavimo – oro kiekių sureguliavimas ir protokolas.'].concat(freeRisers(p, li, pt(V, 'vshaft')).slice(0, 1).map(() => FREE('Ortakių šachta')), unitOnDoor(p, li) > 3 ? [`Rekuperatorius projekte užstoja durų angą ${Math.round(unitOnDoor(p, li))} cm – prieš montuojant perkelti.`] : []);
    }
    // šalia plano: ženklai ir žiniaraščiai
    const pb = out.bbox(true); scaleBar(out, wb.x0, pb.y0 - u(9));
    // o.split (A4 dokumentas): viename lape tik planas (kuo stambesnis), ženklai ir žiniaraščiai – kitame (rest)
    const Hmm = Math.max(o.Hmm || 214, Math.min((pb.h * 10) / S_, 900)), rest = o.split ? tight(new Out(S_)) : null, col = rest ? Column(rest, 0, 0, o.Hmm || Hmm, 88) : Column(out, pb.x1 + u(10), pb.y1, o.Hmm || Hmm, 88);
    col.title('Sutartiniai ženklai');
    used.forEach((v, k) => { if (k[0] === '_') col.sym((x, y) => (rest || out).ln([x - u(3.4), -y], [x + u(4.6), -y], 'thin', { L: 'INZ', col: v[3], w: v[4] || 0.3, dash: v[2] || undefined }), v[1]); else col.sym((x, y) => (rest ? Sym(rest) : Sy).draw(Object.assign({}, v[0], { x: x - (v[0].wall ? u(1) : 0), y, ang: 0 })), v[1]); });
    tables.forEach((t) => { if (t.rows.length) { col.title(t.t); col.table(t.cols, t.rows); } });
    (tables.notes || []).forEach((s) => col.text(s));
    col.text(FLAG + '.', 2);
    return { out, rest, info: { tables, lens, plan: { w: wb.x1 - wb.x0, h: wb.y1 - wb.y0 }, bar: S_ <= 100 ? 500 : 1000 } };
  }
  /* ---------- Taškų vietos: kiekvieno taško atstumai iki artimiausių sienų – žymėti objekte be liniuotės ant brėžinio ---------- */
  /** Atstumai (cm) nuo taško iki plane braižomo sienos paviršiaus: spinduliai į 4 puses pro tas pačias sienas kaip plano lape. Spindulys, išėjęs pro angą, pastumiamas šonan. */
  function wallDist(p, li, q, r, edges) {
    const P = r.pts, IN = (x, y) => N.G.inPoly([x, y], P);
    const ray = (E_, x, y, dx, dy) => { let b = Infinity; E_.forEach(([a, c]) => { const n = dx ? 1 : 0, o = dx ? y : x, d1 = a[n], d2 = c[n]; if (d1 > o === d2 > o) return; const t = (o - d1) / (d2 - d1), v = a[1 - n] + (c[1 - n] - a[1 - n]) * t, s = (v - (dx ? x : y)) * (dx || dy); if (s > -0.5 && s < b) b = Math.max(0, s); }); return b; };
    const axisE = P.map((v, i) => [v, P[(i + 1) % P.length]]), a = ((q.ang || 0) * Math.PI) / 180, free = (x, y) => (IN(x, y) ? Math.min(ray(edges, x, y, -1, 0), ray(edges, x, y, 1, 0), ray(edges, x, y, 0, -1), ray(edges, x, y, 0, 1)) : -1);
    let x0 = q.x + (q.wall ? Math.cos(a) * 12 : 0), y0 = q.y + (q.wall ? Math.sin(a) * 12 : 0);
    if (free(x0, y0) < 1) { const c = [4, 8, 12, 16].flatMap((m) => [[m, 0], [-m, 0], [0, m], [0, -m], [m, m], [-m, m], [m, -m], [-m, -m]]).find((v) => free(x0 + v[0], y0 + v[1]) >= 2); if (c) { x0 += c[0]; y0 += c[1]; } } // taškas ant paviršiaus ar sienoje – matuojama iš patalpos pusės
    const one = (dx, dy) => { // [atstumas nuo q]; tik jei siena yra ties patalpos riba
      for (const m of [0, 15, 25, 35, 45, 60, 80, 110, 140, 170, 210].flatMap((v) => (v ? [v, -v] : [0]))) { if (m && (dy ? ray(edges, x0, y0, Math.sign(m), 0) : ray(edges, x0, y0, 0, Math.sign(m))) < Math.abs(m) + 1) continue; // pastumtas spindulys lieka toje pačioje patalpoje
         const x = x0 + (dy ? m : 0), y = y0 + (dx ? m : 0); if (!IN(x, y)) continue; const w = ray(edges, x, y, dx, dy), ax = ray(axisE, x, y, dx, dy); if (w <= ax + 1) { const v = w + (dx ? (x0 - q.x) * dx : (y0 - q.y) * dy); return Math.max(0, v); } } return null; };
    return { K: one(-1, 0), D: one(1, 0), V: one(0, -1), A: one(0, 1) };
  }
  /** Taško pavadinimas lapuose; „Jungiklis“ skydo lentelėse reiškia automatą, todėl čia – šviesos jungiklis. */
  const TN = (t) => (t === 'switch' ? 'Šviesos jungiklis' : (E.TNAME || {})[t]);
  const PTN = { fix: 1, riser: 'Vandentiekio stovas', vshaft: 'Ortakių šachta', wman: 'Vandens įvadas ir kolektorius', dhw: 'Karšto vandens talpykla', stack: 'Nuotekų stovas Ø110', pump: 'Nuotekų siurblinė', 'sewer-out': 'Nuotekų išvadas', inlet: 'Vandentiekio įvadas', sup: 'Tiekimo difuzorius', ext: 'Šalinimo difuzorius', unit: 'Rekuperatorius', shaft: 'Natūralaus vėdinimo kanalas', airin: 'Lauko oro paėmimas', airout: 'Oro išmetimas', hman: 'Šildymo kolektorius', rad: 'Radiatorius' };
  /** Visi aukšto taškai su vietomis: [{ room, nr, rows: [{ n, c, h, v: [horizontaliai, vertikaliai], q }] }]. Lauko taškai – nuo namo išorinių kampų. */
  function setOut(p, li) {
    const d = E.view(p) || {}, src = DR.primsFor(p, 'plan', li, 100), edges = [], wb = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    src.a.forEach((e) => { if (e.L !== 'SIENOS' || !e.pts || e.dxfOnly) return;
      if (!e.c) { if (e.st === 'cut' || e.st === 'view') e.pts.forEach((v, i) => { if (i) edges.push([[e.pts[i - 1][0], -e.pts[i - 1][1]], [v[0], -v[1]]]); }); return; } // sienų paviršiai – linijos, išorinės sienos – ir plotai su skyle
      [e.pts].concat(e.holes || []).forEach((R) => R.forEach((v, i) => { const w = R[(i + 1) % R.length]; edges.push([[v[0], -v[1]], [w[0], -w[1]]]); })); e.pts.forEach((v) => { wb.x0 = Math.min(wb.x0, v[0]); wb.x1 = Math.max(wb.x1, v[0]); wb.y0 = Math.min(wb.y0, -v[1]); wb.y1 = Math.max(wb.y1, -v[1]); }); });
    const rooms = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3), out = new Map(), nrs = new Map();
    src.a.forEach((e) => { if (e.t === 'tx' && e.L === 'TEKSTAS' && /^R?\d+\.\d\d$/.test(e.s)) { const r = rooms.find((x) => N.G.inPoly([e.x, -e.y], x.pts)); if (r) nrs.set(r.id, e.s); } });
    const add = (q, n, c, h) => {
      const a = ((q.ang || 0) * Math.PI) / 180, k = q.wall ? 12 : 0, r = rooms.find((x) => N.G.inPoly([q.x + Math.cos(a) * k, q.y + Math.sin(a) * k], x.pts)), key = r ? r.id : '_out';
      const D = r ? wallDist(p, li, q, r, edges) : { K: q.x - wb.x0, D: wb.x1 - q.x, V: q.y - wb.y0, A: wb.y1 - q.y };
      const pick = (m, w) => { const [l, v] = [m, w].filter((t) => D[t] != null).map((t) => [t, D[t]]).sort((x, y) => x[1] - y[1])[0] || [null]; return l == null ? '—' : v > -15 && v < 6 ? 'prie ' + l : v < 0 ? 'už ' + l + ' ' + -Math.round(v) * 10 : l + ' ' + Math.round(v) * 10; };
      if (!out.has(key)) out.set(key, []); out.get(key).push({ n, c: c || '', h, v: [pick('K', 'D'), pick('V', 'A')], q, D });
    };
    const lv_ = (k) => (d[k] || []).filter((q) => q.level === li && q.k !== 'ln'), cm = (z) => (z == null ? '—' : Math.round(z) + ' cm');
    lv_('elec').forEach((q) => add(q, q.t === 'ded' ? 'Galios išvadas: ' + (DEDN[q.key] || q.key) : q.t === 'socket' ? (q.n > 1 ? `Rozetė, ${q.n} ${q.n < 10 ? 'lizdai' : 'lizdų'}` : 'Rozetė') + (q.ip || q.grp === 'wet' ? ', IP44' : '') : TN(q.t) || q.t, q.c ? 'C' + q.c : '', (isLightT(q.t) && lampZ(q) == null) || ['smoke', 'smokeco', 'speaker'].includes(q.t) ? 'lubose' : cm(lampZ(q) != null ? lampZ(q) : isSw(q.t) ? 110 : q.t === 'panel' ? 150 : q.t === 'socket' ? 30 : null)));
    (d.circuits || []).forEach((c) => (c.extra || []).filter((q) => q.level === li).forEach((q) => add({ x: q.x, y: q.y }, 'Lubinis šviestuvas', 'C' + c.n, 'lubose')));
    lv_('plumb').forEach((q) => { if (q.t === 'fix') add(q, (FIXN[q.ft] || q.ft) + (q.n > 1 ? ' ×' + q.n : ''), (q.hot ? 'Š + K' : 'Š.') + (q.dr ? ' Ø' + q.dr : ''), 'pagal pasą'); else if (PTN[q.t]) add(q, q.t === 'stack' ? 'Nuotekų stovas ' + stackName(p, d, q) : PTN[q.t], q.t === 'stack' ? 'Ø110' : '', '—'); });
    lv_('vent').forEach((q) => { if (PTN[q.t]) add(q, PTN[q.t], q.q ? q.q + ' m³/h' : q.d ? 'Ø' + q.d : '', q.t === 'sup' || q.t === 'ext' ? 'lubose' : '—'); });
    lv_('heat').forEach((q) => { if (PTN[q.t]) add(q, PTN[q.t], q.t === 'rad' ? q.len + ' cm' : '', '—'); });
    return rooms.map((r) => ({ room: r, nr: nrs.get(r.id) || '', name: rn(p, r.id), rows: out.get(r.id) || [] })).filter((r) => r.rows.length).sort((a, b) => a.nr.localeCompare(b.nr)).concat(out.has('_out') ? [{ room: null, nr: '', name: 'Lauke (nuo namo išorinių kampų)', rows: out.get('_out') }] : []);
  }
  function points(p, li, S_, o) {
    const out = tight(new Out(100)), col = Column(out, 0, 0, (o && o.Hmm) || 214, 89), L = setOut(p, li);
    col.title('Kaip matuoti'); col.text('Atstumai – milimetrais iki taško centro nuo artimiausių patalpos sienų, žiūrint į planą: K – nuo kairės, D – nuo dešinės, V – nuo viršutinės, A – nuo apatinės. „Prie K“ – ant tos sienos, „už K“ – už jos, lauke.');
    col.text('Sienos paviršius – toks, koks plane (be apdailos sluoksnio). Prieš žymint patikrinti faktinius patalpos matmenis.'); col.text(FLAG + '.', 2);
    L.forEach((r) => { col.title((r.nr + ' ' + r.name).trim()); col.table([['Taškas', 37], ['Gr. / dydis', 14], ['K / D', 12, 'r'], ['V / A', 12, 'r'], ['Aukštis', 14, 'r']], r.rows.map((q) => [q.n, q.c, q.v[0], q.v[1], q.h]), 1.8, (r.nr + ' ' + r.name).trim()); });
    return { out, info: { points: L.reduce((s, r) => s + r.rows.length, 0), rooms: L } };
  }
  const lab = []; // valoma kiekvienam planui (žr. planB)
  const planB = (p, kind, li, S_, o) => { lab.length = 0; return plan(p, kind, li, S_, o); };
  let bc = null; const Bcache = (p, d) => { if (!bc || bc.d !== d) bc = { d, B: E.board(p, d) }; return bc.B; };
  const LN = (l) => (l.len ? l.len : l.pts.reduce((q, v, i) => q + (i ? G.dist(l.pts[i - 1], v) : 0), 0));
  /** Plano atkarpos ties pertvaromis ir stovais nesusieina (modelyje linijos skirtingose sienos pusėse, ilgiai suskaičiuoti pilni). Čia jos sujungiamos
      trumpiausia jungtimi (iki max cm), kad trasa plane būtų ištisinė. Ilgiai nekeičiami. pts – prietaisai, stovai, kolektoriai, prie kurių trasa turi prieiti. */
  function bridges(L, pts, max) {
    const N_ = L.length + pts.length, par = Array.from({ length: N_ }, (_, i) => i), root = (i) => (par[i] === i ? i : (par[i] = root(par[i]))), E_ = [];
    const nearest = (q, l) => { let b = null; for (let i = 1; i < l.pts.length; i++) { const a = l.pts[i - 1], c = l.pts[i], dx = c[0] - a[0], dy = c[1] - a[1], LL = dx * dx + dy * dy, t = LL ? Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / LL)) : 0, z = [a[0] + dx * t, a[1] + dy * t], d = G.dist(q, z); if (!b || d < b.d) b = { d, z }; } return b; };
    const ends = L.map((l) => [l.pts[0], l.pts[l.pts.length - 1]]);
    L.forEach((l, i) => { L.forEach((m, j) => { if (i !== j) ends[i].forEach((q) => { const n = nearest(q, m); if (n.d <= max) E_.push({ i, j, a: q, b: n.z, d: n.d, l }); }); }); pts.forEach((q, k) => { const n = nearest([q.x, q.y], l); if (n.d <= (q.t === 'stack' ? 45 : max)) E_.push({ i, j: L.length + k, a: n.z, b: [q.x, q.y], d: n.d, l }); }); });
    const out = []; E_.sort((a, b) => a.d - b.d).forEach((e) => { const a = root(e.i), b = root(e.j); if (a === b) return; par[a] = b; if (e.d > 0.5) out.push({ t: e.l.t, d: e.j < L.length ? Math.min(e.l.d || 0, L[e.j].d || 0) : e.l.d, pts: [e.a, [e.b[0], e.a[1]], e.b] }); });
    return out;
  }
  const mixW = (c) => DR.lib.mix(c, 0.72);
  /** Nuotekų vamzdžio nuolydis – tas pats, kuriuo skaičiuojama 3D trasa (N.Eng.sewerSlope). */
  const slope = (p, l) => E.sewerSlope(l.d, l.level === Math.min(...indoorLv(p)));
  /** Grindinio šildymo vijos tikru žingsniu patalpos šildomame plote (planinis vaizdas; tikslią vijų schemą parenka montuotojas). */
  function serpentine(q) {
    const P = q.pts; if (!P || P.length < 3 || !q.sp) return [];
    const bb = G.bbox(P), alongX = bb.w >= bb.h, a0 = alongX ? bb.y0 : bb.x0, a1 = alongX ? bb.y1 : bb.x1, out = []; let cur = [], k = 0;
    for (let c = a0 + q.sp / 2 + 5; c < a1 - 5; c += q.sp, k++) {
      const xs = []; for (let i = 0; i < P.length; i++) { const u = P[i], v = P[(i + 1) % P.length], ua = alongX ? u[1] : u[0], va = alongX ? v[1] : v[0]; if (ua > c !== va > c) { const t = (c - ua) / (va - ua); xs.push(alongX ? u[0] + (v[0] - u[0]) * t : u[1] + (v[1] - u[1]) * t); } }
      xs.sort((m, n) => m - n); if (xs.length < 2) { if (cur.length) out.push(cur); cur = []; continue; }
      const s0 = xs[0] + q.sp / 2, s1 = xs[xs.length - 1] - q.sp / 2; if (s1 - s0 < 10) continue;
      const seg = (k % 2 ? [s1, s0] : [s0, s1]).map((s) => (alongX ? [s, c] : [c, s])); cur.push(...seg);
    }
    if (cur.length) out.push(cur); return out;
  }

  /* ================= SCHEMOS (be mastelio; 1 vnt = 1 mm popieriuje) ================= */
  function Sch() {
    const out = tight(new Out(100)), u = 10, Q = (x, y) => [x * u, -y * u];
    return { out,
      ln: (pts, col, w, dash) => out.pl(pts.map((q) => Q(q[0], q[1])), 'thin', { c: false, L: 'INZ', col: col || C.ink, w: w || 0.35, dash: dash || undefined }),
      rc: (x, y, w, h, col, f, lw) => out.pl([Q(x, y), Q(x + w, y), Q(x + w, y + h), Q(x, y + h)], 'thin', { L: 'INZ', col: col || C.ink, w: lw || 0.35, f: f || '#ffffff' }),
      ci: (x, y, r, col, f) => out.pl(circ(Q(x, y), r * u, 24), 'thin', { L: 'INZ', col, w: 0.35, f: f || '#ffffff' }),
      tx: (x, y, s, h, o) => { o = Object.assign({ h: h || 2, L: 'INZ', col: C.ink }, o); const q = Q(x, y); if (o.rot) out.tx(q[0] + h * u * 0.36, q[1], s, o); else out.tx(q[0], q[1] - h * u * 0.36, s, o); } };
  }
  /** Patalpos numeris ir pavadinimas – kaip plane („1.04 WC“). */
  const nrOf = (p, id) => { const r = p.rooms.find((x) => x.id === id); if (!r) return ''; const k = r.level + '|' + (p._rev || 0); if (nrOf.p !== p || nrOf.r !== p.rooms) { nrOf.p = p; nrOf.r = p.rooms; nrOf.m = {}; } const M = nrOf.m[k] || (nrOf.m[k] = roomNrs(p, r.level)); return M.get(id) || ''; };
  const roomNrs = (p, li) => { const m = new Map(), rs = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3); DR.primsFor(p, 'plan', li, 100).a.forEach((e) => { if (e.t === 'tx' && e.L === 'TEKSTAS' && /^R?\d+\.\d\d$/.test(e.s)) { const r = rs.find((x) => N.G.inPoly([e.x, -e.y], x.pts)); if (r) m.set(r.id, e.s); } }); return m; };
  const rnn = (p, id, n) => { const a = nrOf(p, id), b = rn(p, id); return b ? (a ? a + ' ' : '') + short(b, Math.max(6, n - (a ? a.length + 1 : 0))) : ''; };
  const short = (s, n) => { s = S.tr ? S.tr(String(s)) : String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }; // EN: pirma verčiama, tada trumpinama
  /** Skydo vienlinijinė schema: įvadas → nuotėkio relės → automatai → grandinės (N.Eng.board – tie patys duomenys kaip lange). */
  function schBoard(p, o) {
    const K0 = Sch(); let K = K0; const d = E.view(p), B = d && E.board(p, d); if (!B) { K.tx(50, 20, 'Elektros grandinių nėra', 4); return { out: K.out, info: {} }; }
    const CW = 11.2, MAX0 = 372, PH = { L1: '#8a5a2b', L2: '#111317', L3: '#7d838c', 'L1–L3': '#1f4fd8' }, rows = [[]]; let cx = 34;
    // A4 lape schema, kuriai reikėtų mažinti raides, dalijama į du lapus
    const need = 34 + B.groups.reduce((q, g) => q + Math.max(g.list.length * CW, 15) + 4, 0), two2 = !!(o && o.a4 && need > o.W * 1.12), MAX = two2 ? need / 2 + 24 : MAX0; // po lygiai
    B.groups.forEach((g) => { const w = Math.max(g.list.length * CW, 15); if (cx + w > MAX && rows[rows.length - 1].length) { rows.push([]); cx = 8; } rows[rows.length - 1].push({ g, x: cx, w }); cx += w + 4; });
    const RH = 104;
    K.ln([[6, 0], [6, 16]], C.ink, 0.6); K.rc(3, 4, 6, 6, C.ink); K.ln([[4.5, 9], [7.5, 5]], C.ink, 0.35);
    K.tx(11, 2, 'Įvadas 3×400 V', 2.4, { a: 'start', b: true }); K.tx(11, 6, `Įvadinis automatas 3×${B.main} A`, 2.1, { a: 'start' }); K.tx(11, 9.4, 'Viršįtampių ribotuvas T1+T2', 1.9, { a: 'start', col: C.mu });
    rows.forEach((row, ri) => {
      if (two2 && ri === 1) K = Sch(); const BY = 16 + (two2 && ri ? ri - 1 : ri) * RH, last = row[row.length - 1];
      K.ln([[ri ? 8 : 6, BY], [last.x + last.w, BY]], C.ink, 0.9); if (ri) K.tx(8, BY - 2.4, 'Šynos tęsinys', 2, { a: 'start', col: C.mu });
      row.forEach(({ g, x, w }) => {
        const mid = x + w / 2, sb = BY + 18; K.ln([[mid, BY], [mid, BY + 4]]);
        K.rc(x, BY + 4, w, 10, '#1f4fd8', '#f4f6fb'); K.tx(mid, BY + 7, w > 24 ? `${g.id} · ${g.a} A ${g.poles}P` : `${g.id} ${g.a} A`, 2, { b: true }); K.tx(mid, BY + 11, w > 24 ? `30 mA, ${g.type} tipo` : '30 mA', 1.7, { col: C.mu });
        const X = (i) => x + w / 2 + (i - (g.list.length - 1) / 2) * CW;
        K.ln([[mid, BY + 14], [mid, sb]]); if (g.list.length > 1) K.ln([[X(0), sb], [X(g.list.length - 1), sb]]);
        g.list.forEach((it, i) => {
          const c = it.c, q = X(i), col = PH[it.phase] || C.ink;
          K.ln([[q, sb], [q, sb + 3]]); K.rc(q - 1.5, sb + 3, 3, 5, C.ink); K.ln([[q - 0.9, sb + 7.2], [q + 0.9, sb + 3.8]], C.ink, 0.3);
          K.ln([[q, sb + 8], [q, sb + 29]], col, 0.35); K.ln([[q - 0.8, sb + 27.6], [q, sb + 29.2], [q + 0.8, sb + 27.6]], col, 0.35);
          K.rc(q - 5, sb + 9.6, 10, 16.4, '#ffffff', '#ffffff', 0.05);
          [['C' + c.n, 2.3, C.ink, 1], [it.brk, 1.9, C.ink], [it.phase, 1.8, col, 1], [fn(it.load, it.load < 1 ? 2 : 1) + ' kW', 1.7, C.mu], [c.cab.replace('x', '×').replace('.', ','), 1.7, C.mu]].forEach((t, j) => K.tx(q, sb + 11.2 + j * 3.2, t[0], t[1], { b: !!t[3], col: t[2] }));
          K.tx(q - 2.2, sb + 31, short(c.name, 40), 2, { a: 'end', rot: 90, b: true }); if (it.rooms) K.tx(q + 0.8, sb + 31, short(it.rooms, 42), 1.8, { a: 'end', rot: 90, col: C.mu }); K.tx(q + 3.6, sb + 31, `${c.len || 0} m`, 1.8, { a: 'end', rot: 90, col: C.mu });
        });
      });
    });
    const nR = two2 && rows.length > 1 ? rows.length - 1 : rows.length, y = 16 + nR * RH - 6;
    K.tx(6, y, `Įrengtoji galia ${fn(B.total, 1)} kW · skaičiuojamoji ${fn(B.demand, 1)} kW · fazės L1 ${fn(B.ph[0], 1)} / L2 ${fn(B.ph[1], 1)} / L3 ${fn(B.ph[2], 1)} kW`, 2.6, { a: 'start', b: true });
    K.tx(6, y + 4.6, `Įvadas 3×${B.main} A (leistinoji galia ≈ ${fn(B.mainKW, 1)} kW). Nuotėkio relių ${B.groups.length}, automatų ${B.list.length}, kabelių iš viso ${fn(B.list.reduce((s, x) => s + (x.c.len || 0), 0))} m.`, 2.2, { a: 'start', col: C.mu });
    return { out: K0.out, rest: K === K0 ? null : K.out, restName: ' (tęsinys)', info: { board: B } };
  }
  /** Nuotekų stovai (sugrupuoti pagal vietą plane) ir prietaisai: kiekvienas prietaisas – prie stovo, su kuriuo jį jungia nuotekų vamzdžiai (kitaip – artimiausias). */
  function stacksOf(p, d) {
    const P = d.plumb || [], st = [];
    P.filter((q) => q.t === 'stack').forEach((q) => { let g = st.find((s) => G.dist([s.x, s.y], [q.x, q.y]) < 40); if (!g) st.push((g = { x: q.x, y: q.y, lv: new Set(), fix: [], lab: q.lab })); g.lv.add(q.level); });
    P.filter((q) => q.t === 'fix' && q.dr).forEach((f) => {
      const L = P.filter((q) => q.k === 'ln' && q.t === 'sewer' && q.level === f.level), onLv = st.filter((s) => s.lv.has(f.level)); if (!st.length) return;
      const own = f.st && st.find((s) => G.dist([s.x, s.y], f.st) < 40); if (own) { own.fix.push(f); return; }
      const near = (a, b, m) => G.dist(a, b) < m, seen = new Set(); let front = [[f.x, f.y]], hit = null, tol = 45;
      while (front.length && !hit) { const q = front.shift(); hit = onLv.find((s) => near([s.x, s.y], q, 45)); if (hit) break; L.forEach((l) => { if (seen.has(l.id)) return; const on = l.pts.some((v, i) => i && G.proj(q, l.pts[i - 1], v).d < tol); if (on) { seen.add(l.id); front.push(l.pts[0], l.pts[l.pts.length - 1]); } }); tol = 6; }
      (hit || (onLv.length ? onLv : st).slice().sort((a, b) => G.dist([a.x, a.y], [f.x, f.y]) - G.dist([b.x, b.y], [f.x, f.y]))[0]).fix.push(f);
    });
    return st;
  }
  /** Stovų vardai: papildomi turi savo žymą (S2, S3…), kiti gauna mažiausią laisvą numerį. */
  const stNames = (st) => { const used = new Set(st.map((s) => s.lab).filter(Boolean)); return st.map((s) => { if (s.lab) return s.lab; let n = 1; while (used.has('S' + n)) n++; used.add('S' + n); return 'S' + n; }); };
  /** Stovo numeris – tas pats plane ir schemoje. */
  const stackName = (p, d, q) => { const st = stacksOf(p, d), i = st.findIndex((s) => G.dist([s.x, s.y], [q.x, q.y]) < 40); return i < 0 ? 'S1' : stNames(st)[i]; };
  const levelGrid = (K, p, lvs, X1, RH, y0) => { const y = {}; lvs.slice().reverse().forEach((li, i) => { y[li] = y0 + (i + 1) * RH; K.ln([[0, y[li]], [X1, y[li]]], '#b8bec8', 0.3); K.tx(1, y[li] - RH + 5, lv(li), 2.6, { a: 'start', b: true, col: C.mu }); K.tx(1, y[li] - 2, '±' + fn(N.levelZ(p, li) / 100, 2).replace('-', '−'), 2, { a: 'start', col: C.mu }); const t = K.out.a[K.out.a.length - 1]; t.s = (N.levelZ(p, li) > 0 ? '+' : N.levelZ(p, li) < 0 ? '−' : '±') + fn(Math.abs(N.levelZ(p, li)) / 100, 2); }); return y; };
  function schWater(p, o) {
    const K = Sch(), d = E.view(p), P = d.plumb || [], lvs = indoorLv(p), st = stacksOf(p, d), taps = P.filter((q) => q.t === 'fix' && !q.dr);
    const A4 = o && o.a4, FW = A4 ? 11 : 15, RH = A4 ? Math.max(45, Math.min(62, (o.H - 44) / Math.max(1, lvs.length))) : Math.min(62, 190 / Math.max(1, lvs.length)), X0 = 66, Y0 = 14; let x = X0;
    { const nm = stNames(st); st.forEach((s, i) => { s.lab = nm[i]; }); st.sort((a, b) => a.lab.localeCompare(b.lab)); }
    const cols = st.map((s) => { const n = Math.max(1, ...lvs.map((li) => s.fix.filter((f) => f.level === li).length)), w = n * FW + 12, o = { s, x, w }; x += w + 6; return o; });
    const XT = x; if (taps.length) x += taps.length * FW + 4; const X1 = Math.max(x, 190), yl = levelGrid(K, p, lvs, X1, RH, Y0), base0 = Math.min(...lvs), roof = Y0 + 3;
    const src = P.find((q) => q.t === 'wman') || {}, sl = src.level != null ? src.level : base0, dh = P.find((q) => q.t === 'dhw'), inP = P.find((q) => q.t === 'inlet'), isIn = (q) => !!inP && q.t === 'cold' && q.level === inP.level && [q.pts[0], q.pts[q.pts.length - 1]].some((v) => G.dist(v, [inP.x, inP.y]) < 5), dmax = (t, li, inlet) => Math.max(0, ...P.filter((q) => q.k === 'ln' && q.t === t && isIn(q) === !!inlet && (li == null || q.level === li)).map((q) => q.d)); // įvado linija – atskirai nuo paskirstymo
    // įvadas, kolektorius, karšto vandens talpykla
    const ys = yl[sl] - 20, yi = yl[Math.min(sl, Math.min(...lvs.filter((li) => li >= 0), sl))]; K.ln([[2, yi + 6], [20, yi + 6], [20, ys + 8]], C.cold, 0.7); K.tx(2, yi + 9, `Vandentiekio įvadas Ø${dmax('cold', null, true) || 32}`, 2, { a: 'start', col: C.cold });
    K.rc(15, ys, 10, 8, C.cold, '#e8f1fb'); K.tx(20, ys + 4, 'VK', 2.4, { b: true, col: C.cold });
    if (dh) { K.ci(40, ys + 4, 5, C.hot); K.tx(40, ys + 4, 'KV', 2.4, { b: true, col: C.hot }); K.ln([[25, ys + 6], [35.2, ys + 6]], C.cold, 0.4); K.tx(40, ys + 11.5, 'karštas vanduo', 1.8, { col: C.hot }); }
    const XC = 50, XH = 54, top = Math.max(...lvs), bot = sl;
    K.ln([[20, ys], [20, ys - 4], [XC, ys - 4], [XC, yl[top] - RH + 12]], C.cold, 0.6); if (dh) K.ln([[40, ys - 1], [40, ys - 2], [XH, ys - 2], [XH, yl[top] - RH + 15]], C.hot, 0.6);
    lvs.filter((li) => li < sl).forEach((li) => { K.ln([[XC, ys - 4], [XC, yl[li] - RH + 12]], C.cold, 0.6); if (dh) K.ln([[XH, ys - 2], [XH, yl[li] - RH + 15]], C.hot, 0.6); });
    lvs.forEach((li) => {
      const yc = yl[li] - RH + 12, yh = yc + 3, F = []; cols.forEach((c) => c.s.fix.filter((f) => f.level === li).forEach((f, i) => F.push([f, c.x + 12 + i * FW + FW / 2 - 4]))); taps.filter((f) => f.level === li).forEach((f, i) => F.push([f, XT + i * FW + FW / 2]));
      if (!F.length) return; const xm = Math.max(...F.map((q) => q[1])), hot = F.filter((q) => q[0].hot);
      K.ln([[XC, yc], [xm - 1.5, yc]], C.cold, 0.5); if (hot.length) K.ln([[XH, yh], [Math.max(...hot.map((q) => q[1])) + 1.5, yh]], C.hot, 0.5);
      K.tx(XC - 1.4, yc - 2, `Ø${dmax('cold', li)}`, 1.9, { a: 'end', col: C.cold }); if (hot.length) K.tx(XH + 1.4, yc - 2, `Ø${dmax('hot', li)}`, 1.9, { a: 'start', col: C.hot });
      F.forEach(([f, q]) => {
        const yf = yl[li] - 14; K.ln([[q - 1.5, yc], [q - 1.5, yf - 2]], C.cold, 0.35); if (f.hot) K.ln([[q + 1.5, yh], [q + 1.5, yf - 2]], C.hot, 0.35);
        K.rc(q - 3.6, yf - 2, 7.2, 4, C.ink); K.tx(q, yf, { wc: 'WC', sink: 'Pr', shower: 'Dš', bath: 'V', washer: 'SM', ksink: 'Pl', dw: 'IM', tap: 'LČ' }[f.ft] || '?', 2, { b: true });
        K.tx(q - 5.2, yf - 4, rnn(p, f.room, Math.max(8, Math.floor((RH - 34) / 0.95))) || (f.ft === 'tap' ? 'Lauke' : ''), 1.7, { rot: 90, a: 'start', col: C.mu });
        if (f.dr) { K.ln([[q, yf + 2], [q, yl[li] + 3]], C.sewer, 0.4); K.tx(q + 1, yl[li] - 7, 'Ø' + f.dr, 1.7, { a: 'start', col: C.sewer }); }
      });
    });
    const outs = P.filter((q) => q.t === 'sewer-out'), g0 = Math.min(...lvs.filter((li) => li >= 0), Math.max(...lvs)), pump = P.find((q) => q.t === 'pump'); let mainX = null, noVent = '';
    cols.forEach((c, i) => {
      const X = c.x + 3, lo = Math.min(...c.s.lv, ...c.s.fix.map((f) => f.level)), nm = stNames(st)[i], below = lo < g0; // stovas – nuo savo žemiausio aukšto, ne nuo rūsio
      const only = below && !lvs.some((li) => li >= g0 && c.s.lv.has(li)), ty = only ? yl[lo] - RH + 22 : roof - 6; // rūsio stovas, kurio aukščiau esančių aukštų planuose nėra, per stogą ir nerodomas
      K.ln([[X, yl[lo] + (below ? 4 : 8)], [X, ty]], C.sewer, 0.9); K.ln([[X - 2, ty], [X + 2, ty]], C.sewer, 0.6); K.tx(X + 2, ty + 1, nm + ' Ø110', 2.3, { a: 'start', b: true, col: C.sewer }); if (only) noVent = nm;
      lvs.forEach((li) => { const f = c.s.fix.filter((q) => q.level === li); if (!f.length) return; const xe = c.x + 12 + (f.length - 1) * FW + FW / 2 - 4, near = P.filter((q) => q.k === 'ln' && q.t === 'sewer' && q.level === li && q.pts.some((v, i) => i && G.proj(q.pts[i - 1], v, [c.s.x, c.s.y]).d < 45)).map((q) => q.d), D = Math.max(...f.map((q) => q.dr), ...near); /* skersmuo prie stovo – kaip plane */ K.ln([[xe, yl[li] + 2.2], [X, yl[li] + 4]], C.sewer, 0.6); K.tx(Math.max((xe + X) / 2, X + 1.2 + 8.5), yl[li] + 6, `Ø${D}, i = ${fn(slope(p, { d: D, level: li }) * 100)} %`, 1.8, { col: C.sewer }); });
      K.rc(X - 1.4, yl[lo] - 9, 2.8, 4, C.sewer); K.tx(X - 2, yl[lo] - 7, 'R', 1.8, { a: 'end', col: C.sewer });
      if (below) { // rūsio nuotekos – žemiau išvado: siurblinė ir slėginė linija į išvadą
        if (pump) { K.rc(X - 3.4, yl[lo] + 4, 6.8, 4.6, C.sewer, '#f3ece4'); K.tx(X, yl[lo] + 6.3, 'NS', 2.2, { b: true, col: C.sewer }); K.ln([[X - 3.4, yl[lo] + 6.3], [X - 5, yl[lo] + 6.3], [X - 5, yl[g0] + 8]], C.sewer, 0.45, [1.2, 0.7]); K.tx(X - 7.6, yl[lo] - 24, 'slėginė linija', 1.8, { rot: 90, a: 'start', col: C.sewer }); c.np = X - 5; }
        return; }
      const o = outs.length ? outs.reduce((a, q) => (G.dist([q.x, q.y], [c.s.x, c.s.y]) < G.dist([a.x, a.y], [c.s.x, c.s.y]) ? q : a)) : null, y = yl[lo] + 8;
      if (o) { K.ln([[X, y], [X - 5.5, y + 0.9]], C.sewer, 0.9, [3, 1.2]); if (mainX == null) mainX = X - 5.5; K.tx(X + 1.5, y + 2.4, `Išvadas Ø110 (${/^Išvadas/.test(o.lab || '') || !o.lab ? 'į tinklus' : (o.lab[0].toLowerCase() + o.lab.slice(1)).replace('į miesto tinklus', 'į tinklus')})`, 1.8, { a: 'start', col: C.sewer }); }
    });
    cols.filter((c) => c.np != null).forEach((c) => { if (mainX != null) K.ln([[c.np, yl[g0] + 8], [mainX, yl[g0] + 9.4]], C.sewer, 0.45, [1.2, 0.7]); });
    const yb = yl[base0] + 20; ['Stovas iškeliamas virš stogo ir vėdinamas (pjūvio viršus); R – revizija (pravala) žemiausiame aukšte.' + (pump ? ' NS – nuotekų siurblinė; slėginės linijos skersmuo, atbulinis vožtuvas ir vėdinimas – pagal siurblinės pasą.' : '') + (noVent ? ` Stovo ${noVent} vėdinimo vieta tikslinama.` : ''), 'WC – klozetas, Pr – praustuvas, Dš – dušas, V – vonia, SM – skalbyklė, Pl – plautuvė, IM – indaplovė, LČ – lauko čiaupas; Ø – išorinis skersmuo, mm.', FLAG + '.'].forEach((s, i) => K.tx(1, yb + i * 3.8, s, 2.1, { a: 'start', col: C.mu }));
    return { out: K.out, info: { stacks: st.map((s) => ({ n: s.fix.length })), fixtures: st.reduce((s, q) => s + q.fix.length, 0) + taps.length } };
  }
  const heatSrc = (d) => (d.elec || []).find((q) => q.t === 'ded' && q.key === 'hp') || (d.plumb || []).find((q) => q.t === 'dhw') || null;
  /** Magistralės šaltinis–kolektorius skersmuo: d = √(4·P / (π·v·ρ·c·ΔT)); greitis 0,7 m/s – prielaida. */
  const mainD = (kW, dT, v) => Math.sqrt((4 * kW * 1000) / (Math.PI * v * 1000 * 4186 * dT)) * 1000;
  const mainTxt = (d) => { const LS = ((d.sum || {}).heat || {}).loss, kW = LS && LS.src && LS.src.size, dT = (E.HEAT_DESIGN || {}).dT || 5; return kW ? `Magistralė nuo šilumos šaltinio iki kolektoriaus: vidinis skersmuo ne mažesnis kaip ${Math.ceil(mainD(kW, dT, 0.7))} mm (${fn(kW)} kW, ΔT ${dT} °C, greitis 0,7 m/s – prielaida, tikslinama); trasa plane nerodoma.` : ''; };
  S.mepMainD = mainD;
  function schHeat(p, o) {
    const K = Sch(), d = E.view(p), H = d.heat || [], lvs = indoorLv(p), sh = (d.sum && d.sum.heat) || {}, LS = sh.loss || {}, src = LS.src || {}, HS = (N.HEATING || {})[(p.utilities || {}).heat || 'INZ-02'] || {};
    const items = (li) => H.filter((q) => q.level === li && (q.t === 'loop' || q.t === 'rad')).flatMap((q) => (q.t === 'rad' ? [{ rad: 1, room: q.room, len: q.len, lab: 'R' }] : Array.from({ length: q.n || 1 }, (_, i) => ({ room: q.room, len: q.len / (q.n || 1), sp: q.sp, lab: 'K' + (q.k0 + i) }))));
    const nm = Math.max(1, ...lvs.map((li) => items(li).length)), A4 = o && o.a4, CW = Math.max(9, Math.min(15, (A4 ? o.W - 90 : 290) / nm)), RH = A4 ? Math.max(45, Math.min(64, (o.H - 24) / lvs.length)) : Math.min(64, 190 / lvs.length), X0 = 78, X1 = X0 + nm * CW + 8, yl = levelGrid(K, p, lvs, X1, RH, 4), sl = (d.plumb || []).find((q) => q.t === 'dhw' || q.t === 'wman'), s0 = sl ? sl.level : Math.min(...lvs), ys = yl[s0] - 26;
    K.rc(4, ys, 30, 14, C.heat, '#fff3e8', 0.6); K.tx(19, ys + 4, short(HS.short || HS.name || 'Šilumos šaltinis', 20), 2.3, { b: true }); K.tx(19, ys + 8, src.size ? `${fn(src.size)} kW` : '—', 2.6, { b: true, col: C.heat }); K.tx(19, ys + 11.6, LS.flow ? `${LS.flow} / ${LS.flow - ((E.HEAT_DESIGN || {}).dT || 5)} °C` : '', 2, { col: C.mu });
    const XS = 48, XR = 52, top = Math.min(...lvs.map((li) => yl[li] - RH + 14)), low = Math.max(...lvs.map((li) => yl[li] - RH + 18), ys + 9);
    K.ln([[34, ys + 5], [XS, ys + 5]], C.hot, 0.7); K.ln([[34, ys + 9], [XR, ys + 9]], C.cold, 0.7); K.ln([[XS, Math.min(top, ys + 5)], [XS, Math.max(low - 4, ys + 5)]], C.hot, 0.7); K.ln([[XR, Math.min(top + 4, ys + 9)], [XR, Math.max(low, ys + 9)]], C.cold, 0.7);
    lvs.forEach((li) => {
      const L = items(li), y1 = yl[li] - RH + 14, y2 = y1 + 4; if (!L.length) { K.tx(X0, y1, 'Šiame aukšte šildymo prietaisų nėra', 2, { a: 'start', col: C.mu }); return; }
      const mans = H.filter((q) => q.level === li && q.t === 'hman').length;
      K.ln([[XS, y1], [X0 + L.length * CW, y1]], C.hot, 0.9); K.ln([[XR, y2], [X0 + L.length * CW, y2]], C.cold, 0.9); K.rc(X0 - 12, y1 - 4, 8, 12, C.heat, '#fff3e8'); K.tx(X0 - 8, y1 + 2, 'ŠK', 2.2, { b: true, col: C.heat }); K.tx(X0 - 8, y1 - 6, `${mans} kol.`, 1.8, { col: C.heat });
      L.forEach((q, i) => {
        const x = X0 + i * CW + CW / 2, yb = y2 + 14 + Math.max(0, Math.min(11, RH - 46)), w = Math.min(2.2, CW * 0.22);
        K.ln([[x - w, y1], [x - w, yb]], C.hot, 0.35); K.ln([[x + w, y2], [x + w, yb]], C.cold, 0.35);
        if (q.rad) K.rc(x - 3, yb, 6, 4, C.heat, '#fde3cc'); else K.ln([[x - w, yb], [x - 3, yb + 1], [x + 3, yb + 2.2], [x - 3, yb + 3.4], [x + w, yb + 4.4], [x + w, yb]], C.heat, 0.35);
        K.tx(x, yb + 7, q.lab, 2, { b: true, col: C.heat }); K.tx(x, yb + 10, q.rad ? q.len + ' cm' : fn(q.len) + ' m', 1.8); if (q.sp) K.tx(x, yb + 12.6, q.sp + ' cm', 1.6, { col: C.mu });
        K.tx(x + w + 1.6, yb - 1, rnn(p, q.room, Math.floor((yb - y2 - 1.5) / 0.95)), 1.7, { rot: 90, a: 'start', col: C.mu });
      });
    });
    const yb = Math.max(...lvs.map((li) => yl[li])) + 6; [`Po kontūro numeriu – vamzdžio ilgis ir žingsnis. Kontūrų iš viso ${lvs.reduce((s, li) => s + items(li).length, 0)}, vamzdžio ${fn(sh.loopLen)} m.`, 'Raudona – tiekiamas, mėlyna – grįžtamas šilumnešis. Balansavimo, uždaromoji ir apsauginė armatūra – pagal šaltinio gamintojo schemą (čia nerodoma).', mainTxt(d) || '', FLAG + '.'].forEach((s, i) => K.tx(1, yb + i * 3.8, s, 2.1, { a: 'start', col: C.mu }));
    return { out: K.out, info: { loops: lvs.reduce((s, li) => s + items(li).length, 0) } };
  }
  /** Šachtos ortakių skersmenys – kaip 3D: didžiausias prie šachtos prijungto ortakio skersmuo. */
  /** Stovai ir šachtos, šiame aukšte stovintys ne prie sienos (> 60 cm iki sienos ašies): sienos tarp aukštų nesutampa – lape apie tai parašoma. */
  const freeRisers = (p, li, A) => { const W = N.levelGeom(p, li).raw; return A.filter((q) => W.length && Math.min(...W.map((w) => G.proj(w.a, w.b, [q.x, q.y]).d)) > 60); };
  const FREE = (n) => `${n} šiame aukšte stovi ne prie sienos (aukštų sienos nesutampa) – apmūryti arba perkelti, reikia sprendimo.`;
  /** Kiek cm projekte pastatytas rekuperatorius (daiktas ant grindų) užstoja durų angą; 0 – neužstoja. */
  const unitOnDoor = (p, li) => Math.max(0, ...p.items.filter((i) => i.cat === 'recup' && i.level === li && (i.z || 0) < 200).flatMap((i) => { const D = N.itemDims(i), t = i.rot % 180 ? [D.d, D.w] : [D.w, D.d]; return N.levelGeom(p, li).openings.filter((o) => o.o.kind === 'door' && o.wall).map((o) => { const w = o.wall, c = N.openingFrame(o).c, L = G.dist(w.a, w.b) || 1, ux = (w.b[0] - w.a[0]) / L, uy = (w.b[1] - w.a[1]) / L, dx = i.x - c[0], dy = i.y - c[1], h = Math.abs(ux) > 0.5; return Math.abs(dy * ux - dx * uy) - t[h ? 1 : 0] / 2 < w.t / 2 + 12 ? o.o.w / 2 + t[h ? 0 : 1] / 2 - Math.abs(dx * ux + dy * uy) : 0; }); }));
  /** Vonios ir WC, kuriose projekte nėra unitazo ar praustuvo: vamzdžiai jiems nesuplanuoti – meistras turi tai žinoti prieš betonuojant. */
  const noFix = (p, li, F) => p.rooms.filter((r) => r.level === li && (r.type === 'bath' || r.type === 'wc')).flatMap((r) => { const has = (t) => F.some((f) => f.room === r.id && f.ft === t), wcAny = p.rooms.some((x) => x.type === 'wc'); return [!has('sink') && 'praustuvo', !has('wc') && (r.type === 'wc' || !wcAny) && 'unitazo'].filter(Boolean).map((w) => `${nrOf(p, r.id)} patalpoje projekte nėra ${w} – jei reikės, išvadus numatyti prieš betonuojant.`); });
  const shaftD = (d, q) => { const V = d.vent || [], un = V.find((x) => x.t === 'unit') || {}, all_ = V.filter((x) => x.t === 'vshaft' && G.dist([x.x, x.y], [q.x, q.y]) < 40).map((x) => x.level), far_ = all_.filter((li) => li !== un.level), lv_ = far_.length ? far_ : all_; /* šachta neša tik kito aukšto orą */ return [['T', 'sup'], ['Š', 'ext']].map(([n, t]) => { const a = V.filter((x) => x.k === 'ln' && x.t === t && lv_.includes(x.level) && ([x.pts[0], x.pts[x.pts.length - 1]].some((v) => Math.hypot(v[0] - q.x, v[1] - q.y) < 50) || x.pts.some((v, i) => i && G.proj(x.pts[i - 1], v, [q.x, q.y]).d < 40))).map((x) => x.d); return a.length ? n + ' Ø' + Math.max(...a) : ''; }).filter(Boolean).join(' / '); };
  function schVent(p, o) {
    const K = Sch(), d = E.view(p), V = d.vent || [], lvs = indoorLv(p), sv = (d.sum && d.sum.vent) || {}, ends = (li, t) => V.filter((q) => q.k === 'pt' && q.level === li && q.t === t);
    const nm = Math.max(1, ...lvs.map((li) => ends(li, 'sup').length + ends(li, 'ext').length + ends(li, 'shaft').length + 1)), A4 = o && o.a4, CW = Math.max(A4 ? 10 : 11, Math.min(18, (A4 ? o.W - 94 : 270) / nm)), RH = A4 ? Math.max(46, Math.min(64, (o.H - 20) / lvs.length)) : Math.min(64, 190 / lvs.length), X0 = 84, X1 = X0 + nm * CW + 6, yl = levelGrid(K, p, lvs, X1, RH, 4), un = V.find((q) => q.t === 'unit');
    if (un) {
      const y = yl[un.level] - 30, dl = (t) => { const a = [...new Set(V.filter((q) => q.k === 'ln' && q.t === t).map((q) => q.d))].sort((m, n) => n - m); return a.length ? 'Ø' + a[0] : ''; };
      K.rc(26, y, 22, 16, C.sup, '#eef7f1', 0.6); K.ln([[26, y + 16], [48, y]], C.sup, 0.3); K.ln([[26, y], [48, y + 16]], C.ext, 0.3); K.rc(30, y + 5, 14, 6, '#ffffff', '#ffffff', 0.05); K.tx(37, y + 6.6, 'REK', 2.4, { b: true, col: C.sup }); K.tx(37, y + 9.8, `${fn(sv.unitSize)} m³/h`, 1.9);
      K.ln([[8, y + 4], [26, y + 4]], C.fresh, 0.7, [2, 0.8]); K.tx(2, y + 1.4, `Lauko oras ${dl('fresh')}`, 1.9, { a: 'start', col: C.fresh }); K.ln([[8, y + 12], [26, y + 12]], C.exh, 0.7, [2, 0.8]); K.tx(2, y + 15, `Išmetamas ${dl('exh')}`, 1.9, { a: 'start', col: C.exh });
      const XS = 58, XE = 64, Y1 = lvs.map((li) => yl[li] - RH + 12), Y2 = Y1.map((q) => q + 5);
      K.ln([[48, y + 4], [XS, y + 4]], C.sup, 0.7); K.ln([[48, y + 12], [XE, y + 12]], C.ext, 0.7); K.ln([[XS, Math.min(...Y1, y + 4)], [XS, Math.max(...Y1, y + 4)]], C.sup, 0.7); K.ln([[XE, Math.min(...Y2, y + 12)], [XE, Math.max(...Y2, y + 12)]], C.ext, 0.7);
    }
    lvs.forEach((li) => {
      const s = ends(li, 'sup'), e = ends(li, 'ext'), y1 = yl[li] - RH + 12, y2 = y1 + 5, all = s.concat(e); if (!un) { ends(li, 'shaft').forEach((q, i) => { const x = X0 + i * CW + CW / 2; K.rc(x - 2.5, y1, 5, RH - 16, C.ext, '#fbf3e0'); K.tx(x - 4, yl[li] - 6, rnn(p, q.room, 22), 1.8, { rot: 90, a: 'start', col: C.mu }); }); return; }
      if (!all.length) return; const dS = Math.max(0, ...V.filter((q) => q.level === li && q.k === 'ln' && q.t === 'sup').map((q) => q.d)), dE = Math.max(0, ...V.filter((q) => q.level === li && q.k === 'ln' && q.t === 'ext').map((q) => q.d));
      if (s.length) { K.ln([[58, y1], [X0 + (s.length - 0.5) * CW, y1]], C.sup, 0.7); K.tx(68, y1 - 2, 'Ø' + dS, 1.9, { col: C.sup }); } if (e.length) { K.ln([[64, y2], [X0 + (all.length - 0.5) * CW, y2]], C.ext, 0.7); K.tx(76, y2 + 2.4, 'Ø' + dE, 1.9, { col: C.ext }); }
      all.forEach((q, i) => { const x = X0 + (i + 0.5) * CW, col = C[q.t], yb = yl[li] - 16; K.ln([[x, q.t === 'sup' ? y1 : y2], [x, yb]], col, 0.4); K.rc(x - 2, yb, 4, 2.4, col); if (q.t === 'sup') K.ln([[x - 1, yb + 4], [x, yb + 5.4], [x + 1, yb + 4]], col, 0.3); else K.ln([[x - 1, yb + 5.4], [x, yb + 4], [x + 1, yb + 5.4]], col, 0.3); K.tx(x, yb + 8, `${q.t === 'sup' ? 'T' : 'Š'} ${q.q}`, 2.1, { b: true, col }); K.tx(x - 2.4, yb - 1, rnn(p, q.room, Math.floor((RH - 36) / 0.95) + 4), 1.7, { rot: 90, a: 'start', col: C.mu }); });
    });
    const yb = Math.max(...lvs.map((li) => yl[li])) + 6; [un ? `T – tiekiama, Š – šalinama, m³/h. Iš viso: tiekiama ${fn(sv.sup)}, šalinama ${fn(sv.ext)} m³/h.` : 'Natūralus vėdinimas: atskiri kanalai iš drėgnų patalpų virš stogo.', 'Slopintuvai, uždarymo ir reguliavimo sklendės – pagal įrenginio gamintojo schemą (čia nerodoma).', FLAG + '.'].forEach((s, i) => K.tx(1, yb + i * 3.8, s, 2.1, { a: 'start', col: C.mu }));
    return { out: K.out, info: { sup: V.filter((q) => q.k === 'pt' && q.t === 'sup').reduce((s, q) => s + q.q, 0), ext: V.filter((q) => q.k === 'pt' && q.t === 'ext').reduce((s, q) => s + q.q, 0) } };
  }

  /* ---------- lapų registras ---------- */
  const hasEng = (p) => { try { return builder(p) && !!E.view(p); } catch (e) { return false; } };
  const NOSC = 'Schema be mastelio. ' + FLAG;
  Object.keys(SYS).forEach((k) => { DR.kinds[k] = { list: (p) => (hasEng(p) ? indoorLv(p) : []), title: (p, li) => SYS[k].name + ' – ' + lv(li), num: (p, li) => SYS[k].code + '-' + lvNo(li), scales: [50, 100, 150, 200, 250, 300], sub: FLAG, build: (p, li, S_, o) => planB(p, k, li, S_, o), notes: () => [] }; });
  [['mep-skydas', 'E-S', 'Elektros skydo vienlinijinė schema', schBoard], ['mep-stovai', 'VN-S', 'Vandentiekio ir nuotekų stovų schema', schWater], ['mep-sildschema', 'ŠL-S', 'Šildymo sistemos schema', schHeat], ['mep-vedschema', 'VĖ-S', 'Vėdinimo sistemos schema', schVent]].forEach(([k, num, name, f]) => {
    DR.kinds[k] = { list: (p) => (hasEng(p) ? [0] : []), title: () => name, num: () => num, scales: [55, 60, 70, 80, 90, 100, 110, 125, 150, 175, 200, 250], noScale: true, sub: NOSC, build: (p, a, S_, o) => f(p, o), notes: () => [] };
  });
  DR.kinds['mep-taskai'] = { list: (p) => (hasEng(p) ? indoorLv(p).filter((li) => setOut(p, li).length) : []), title: (p, li) => 'Taškų vietos (matavimo lentelė) – ' + lv(li), num: (p, li) => 'TL-' + lvNo(li), scales: [100, 110, 125, 150, 175, 200, 250], noScale: true, sub: 'Lentelė. ' + FLAG, build: (p, li, S_, o) => points(p, li, S_, o), notes: () => [] };
  // schemos didinamos ar mažinamos iki lapo (be mastelio) keičiant tik „S“ – primityvai piešiami tais pačiais cm
  ['mep-skydas', 'mep-stovai', 'mep-sildschema', 'mep-vedschema', 'mep-taskai'].forEach((k) => { const b = DR.kinds[k].build; DR.kinds[k].build = (p, a, S_, o) => { const r = b(p, a, S_, o); if (S_ && S_ !== 100) [r.out, r.rest].filter(Boolean).forEach((O) => { O.S = S_; O.a.forEach((e) => { ['h', 'w'].forEach((q) => { if (e[q]) e[q] = (e[q] * 100) / S_; }); if (Array.isArray(e.dash)) e.dash = e.dash.map((v) => (v * 100) / S_); }); }); return r; }; });
  const ORDER = ['mep-el1', 'mep-el2', 'mep-skydas', 'mep-vn', 'mep-stovai', 'mep-sild', 'mep-sildschema', 'mep-ved', 'mep-vedschema', 'mep-taskai'];
  const mepSheets = (p) => ORDER.flatMap((k) => DR.kinds[k].list(p).map((a) => ({ kind: k, arg: a })));

  /* ================= PDF: vektorinis, tikslaus mastelio ================= */
  const rgb = (h) => { h = String(h || '#111317'); if (h.length === 4) h = '#' + h.slice(1).split('').map((c) => c + c).join(''); return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) || 0); };
  const STW = { cut: LW.cut, view: LW.view, thin: LW.thin, dim: LW.dim, dimk: 0.35, hid: LW.hid, gr: LW.gr, cover: LW.cover, axis: 0.25, none: 0 };
  const STC = { cut: '#111317', view: '#22252a', thin: '#33373d', dim: '#22252a', dimk: '#22252a', hid: '#5d6573', gr: '#111317', cover: '#22252a', axis: '#d4351c' };
  /** Primityvai → PDF. (ox, oy) – kur lape (mm) atsiduria brėžinio taškas (x0, y1); k = 10 / S mm popieriuje viename cm. */
  function drawPrims(doc, out, ox, oy, x0, y1, k, lt) {
    const PX = (q) => [ox + (q[0] - x0) * k, oy + (y1 - q[1]) * k];
    out.a.forEach((e) => {
      if (e.dxfOnly) return;
      if (e.t === 'pl') {
        const w = e.w || STW[e.st] || 0, stroke = w > 0 && !(e.st === 'none' && !e.w), fill = e.c && e.f;
        if (!stroke && !fill) return;
        if (stroke) { doc.setDrawColor(...rgb(e.col || STC[e.st])); doc.setLineWidth(w); }
        if (fill) { let f = e.f; if (e.op != null) f = DR.lib.mix(f, 1 - e.op); doc.setFillColor(...rgb(f)); }
        const dash = Array.isArray(e.dash) ? e.dash : e.dash === true ? [1.5, 1] : e.dash === 'dot' || e.st === 'axis' ? [6, 1.5, 1, 1.5] : e.st === 'hid' ? [2, 1.2] : null;
        if (dash) doc.setLineDashPattern(dash, 0);
        const ring = (P) => { const q = P.map(PX); const L = []; for (let i = 1; i < q.length; i++) L.push([q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]]); return [q[0], L]; };
        const mode = fill && stroke ? 'FD' : fill ? 'F' : 'S';
        if (e.holes && fill) { // siena su skyle: plotas – lyginis/nelyginis užpildas
          [e.pts].concat(e.holes).forEach((P) => { const [a, L] = ring(P); doc.lines(L, a[0], a[1], [1, 1], null, true); }); doc.internal.write(stroke ? 'B*' : 'f*');
        } else { const [a, L] = ring(e.pts); if (L.length) doc.lines(L, a[0], a[1], [1, 1], mode, !!e.c); }
        if (dash) doc.setLineDashPattern([], 0);
      } else {
        const q = PX([e.x, e.y]), s = lt(e.s), o = { align: e.a === 'start' ? 'left' : e.a === 'end' ? 'right' : 'center' };
        doc.setFont('helvetica', e.b ? 'bold' : 'normal'); doc.setFontSize(e.h * 2.8346 * 1.0);
        if (e.halo) { const w = doc.getTextWidth(s), h = e.h, l = o.align === 'left' ? 0 : o.align === 'right' ? -w : -w / 2; if (!e.rot) { doc.setFillColor(255, 255, 255); doc.rect(q[0] + l - 0.2, q[1] - h * 0.8, w + 0.4, h * 0.95, 'F'); } }
        doc.setTextColor(...rgb(e.col || '#111317'));
        if (e.rot) { const a = (e.rot * Math.PI) / 180, w = doc.getTextWidth(s), l = o.align === 'left' ? 0 : o.align === 'right' ? w : w / 2; doc.text(s, q[0] - Math.cos(a) * l, q[1] + Math.sin(a) * l, { angle: e.rot }); } else doc.text(s, q[0], q[1], o);
      }
    });
  }
  const FMT = [['A3', 420, 297], ['A2', 594, 420], ['A1', 841, 594]];
  /** Vienas lapas: parenka formatą ir mastelį, braižo rėmelį, brėžinį, spaudą. o: { a4, scales, fmts }. Grąžina { S, fmt, title, num }. */
  function sheetPage(doc, p, it, lt, o) {
    o = o || {}; const KD = DR.kinds[it.kind], title = DR.titleOf(it.kind, p, it.arg), num = KD.num(p, it.arg);
    const fmts = o.a4 ? [['A4', 297, 210]] : FMT, scales = o.a4 && KD.scales && KD.scales[0] < 50 ? KD.scales.concat([30, 40]) : o.a4 ? [50, 75, 100, 125, 150, 200, 250, 300] : KD.noScale ? KD.scales : o.scales || (KD.scales && KD.scales[0] < 50 ? KD.scales : [50, 100]);
    let best = null;
    const tryFit = (S_, f, split, made) => { const mL = o.a4 ? 8 : 20, m = o.a4 ? 8 : 10, mt = o.a4 ? 11.5 : 10, mb = o.a4 ? 13.5 : 10, bh = o.a4 ? 13 : 24, W = f[1] - mL - m - 8, H = f[2] - mt - mb - bh - 6; const r = made || KD.build(p, it.arg, S_, { Hmm: H, pdf: true, split, a4: !!o.a4, W, H }), bb = r.out.bbox(), k = 10 / S_; return bb.w * k <= W && bb.h * k <= H ? { S: S_, f, r, bb, k, mL, m, mt, mb, bh, W, H } : null; };
    if (KD.noScale) { for (const f of fmts) { for (const S_ of KD.scales.filter((x) => o.a4 || x <= 125)) if ((best = tryFit(S_, f))) break; if (best) break; } if (!best) best = tryFit(400, fmts[0]); }
    else {
      // A4: žiniaraščių stulpelis nemažėja su masteliu – jei lapas netelpa iki 1:150, ženklai ir žiniaraščiai keliami į atskirą lapą (anksčiau lapas likdavo 1:400 arba dingdavo)
      const one = o.a4 && KD.scales && KD.scales[0] >= 50 ? scales.filter((x) => x <= 150) : scales;
      for (const S_ of one) { for (const f of fmts) if ((best = tryFit(S_, f))) break; if (best) break; }
      // mazgai A4: užrašai užima fiksuotą plotį, todėl lapas, sudėtas masteliu 1:20, mažinamas visas (ir užrašai, ne mažiau kaip iki 1:40) – mastelis lieka tikslus
      if (!best && o.a4 && one === scales) for (const S_ of [25, 30, 40]) {
        const W4 = tryFit(20, [fmts[0][0], (fmts[0][1] * S_) / 20 + 40, (fmts[0][2] * S_) / 20 + 80]); if (!W4) continue;
        const q = tryFit(400, fmts[0], false, W4.r), z = 20 / S_, k = 10 / S_; if (!q || W4.bb.w * k > q.W || W4.bb.h * k > q.H) continue;
        W4.r.out.a.forEach((e) => { ['h', 'w'].forEach((c) => { if (e[c]) e[c] *= z; }); if (Array.isArray(e.dash)) e.dash = e.dash.map((v) => v * z); });
        best = Object.assign(q, { S: S_, k, bb: W4.bb, r: W4.r }); break;
      }
      if (!best && one !== scales) for (const S_ of scales) if ((best = tryFit(S_, fmts[0], true))) break;
    }
    if (!best) { const f = fmts[fmts.length - 1], S_ = 400; best = tryFit(S_, f); if (!best) { if (N.reportError) N.reportError('statyb.lapas.netelpa', new Error(title)); return null; } }
    if (KD.noScale && best.r.rest) { const rb = best.r.rest.bbox(); best.k = Math.min(best.k, best.W / rb.w, best.H / rb.h); } // schema per du lapus – abu tuo pačiu dydžiu
    const { f, r, bb, k, mL, m, mt, mb, bh, W, H } = best;
    const PW = f[1], PH = f[2], X0 = mL, X1 = PW - m, Y1 = PH - mb; // A4 – tarp bendro dokumento antraštės ir poraštės
    const page = (out, bb, k, first, last) => {
    if (first && o.first) doc.setPage(1); else doc.addPage([f[1], f[2]], 'landscape');
    drawPrims(doc, out, X0 + 4 + (W - bb.w * k) / 2, mt + 3 + (first ? Math.max(0, (H - bb.h * k) / 2) : 2), bb.x0, bb.y1, k, lt);
    doc.setDrawColor(17, 19, 23); doc.setLineWidth(0.5); doc.rect(X0, mt, X1 - X0, PH - mt - mb);
    // spaudas (apatinė juosta)
    const y = Y1 - bh, T = (x, yy, s, h, b, c, al) => { doc.setFont('helvetica', b ? 'bold' : 'normal'); doc.setFontSize(h * 2.8346); doc.setTextColor(...rgb(c || C.ink)); doc.text(lt(s), x, yy, al ? { align: al } : undefined); };
    doc.setFillColor(255, 255, 255); doc.setLineWidth(0.35); doc.rect(X0, y, X1 - X0, bh, 'FD');
    const cx = [X1 - (o.a4 ? 58 : 92), X1 - (o.a4 ? 34 : 54), X1 - (o.a4 ? 16 : 26)]; cx.forEach((x) => doc.line(x, y, x, Y1));
    const z = o.a4 ? 0.62 : 1; T(X0 + 3, y + 7 * z, title + (last ? r.restName || ' (ženklai ir žiniaraščiai)' : ''), 4.4 * (o.a4 ? 0.8 : 1), true); T(X0 + 3, y + 13.5 * z, short(p.name || 'Mano namas', 60) + ' · ' + new Date().toLocaleDateString(N.LOCALE || 'lt-LT'), 2.8 * (o.a4 ? 0.8 : 1), false, C.mu); T(X0 + 3, y + 19.5 * z, FLAG + (KD.sub && !/^Neper|^Schema|^Lentel/.test(KD.sub) ? '. ' + KD.sub : '.'), 2.5 * (o.a4 ? 0.8 : 1), true, '#c0262d');
    [['Mastelis', KD.noScale ? 'be mastelio' : last ? '—' : '1:' + best.S], ['Formatas', f[0]], ['Lapas', num + (last ? 'a' : '')]].forEach(([a, b], i) => { T(cx[i] + 2, y + 6 * z, a, 2.2 * (o.a4 ? 0.85 : 1), false, C.mu); T(cx[i] + 2, y + 15 * z, b, (i === 0 && KD.noScale ? 3 : 4) * (o.a4 ? 0.7 : 1), true); });
    };
    page(r.out, bb, k, true, false);
    let rk = 1; if (r.rest) { const rb = r.rest.bbox(); rk = Math.min(1, W / (rb.w * k), H / (rb.h * k)); page(r.rest, rb, k * rk, false, true); }
    return { S: best.S, fmt: f[0], split: !!r.rest, rk, title, num, noScale: !!KD.noScale, kind: it.kind, arg: it.arg, info: r.info };
  }
  const ltPdf = (lt0) => { const asc = (s) => String(s).replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/→/g, '->').replace(/′/g, "'").replace(/Φ/g, 'F').replace(/Ψ/g, 'Psi').replace(/λ/g, 'lambda').replace(/Σ/g, 'Suma').replace(/⌈|⌉/g, '').replace(/Δ/g, 'd').replace(/[  ]/g, ' '); return (s) => { s = String(s); return (lt0 || ((x) => x))(asc(S.tr ? S.tr(s) : s)); }; };
  function sheetPages(doc, p, lt0, o) { const lt = ltPdf(lt0), done = []; ((o && o.list) || mepSheets(p)).forEach((it) => { try { const r = sheetPage(doc, p, it, lt, o); if (r) done.push(r); } catch (e) { if (N.reportError) N.reportError('statyb.lapas.' + it.kind, e); else console.error(e); } }); return done; }
  S.jsPDF = async () => { const L = N._pdfLib; if (!L || !L.loadPdf) return null; await L.loadPdf(); return window.jspdf; };
  /** Lietuviškas šriftas (ta pati programos PDF biblioteka); grąžina teksto keitiklį. */
  S.pdfFont = async (doc) => { const L = N._pdfLib; let FN = 'helvetica', lt = L.ascii || ((x) => x); try { const f = await L.loadFont(); doc.addFileToVFS('WorkSans-Regular.ttf', f.reg); doc.addFont('WorkSans-Regular.ttf', 'WorkSans', 'normal'); doc.addFileToVFS('WorkSans-Bold.ttf', f.bold); doc.addFont('WorkSans-Bold.ttf', 'WorkSans', 'bold'); FN = 'WorkSans'; lt = L.uni || ((x) => x); } catch (e) { /* be šrifto – lotyniškos raidės */ } const sf = doc.setFont.bind(doc); doc.setFont = (f, st, w) => sf(f === 'helvetica' ? FN : f, st, w); return lt; };
  /** Lapų peržiūra skirtuke: numerių mygtukai, vienas lapas (tas pats SVG kaip „Brėžiniuose“) ir atsisiuntimas. g – grupė, act – mygtuko data-sx. */
  S.sheetSel = {};
  S.sheetsHtml = (p, L, g, name, act) => { if (!L.length) return ''; const e = N.esc || ((x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;')), i = Math.min(S.sheetSel[g] || 0, L.length - 1), it = L[i]; let svg = ''; try { const r = DR.sheetSVG(p, it.kind, it.arg, {}); svg = typeof r === 'string' ? r : r.svg; } catch (x) { if (N.reportError) N.reportError('statyb.sheet', x); }
    return `<h3>${e(name)}</h3><div class="st-act" data-sheets="${g}">${L.map((q, j) => `<button type="button" class="btn sm${j === i ? ' on' : ''}" aria-pressed="${j === i}" title="${e(DR.titleOf(q.kind, p, q.arg))}" data-sx="sheet" data-g="${g}" data-i="${j}">${e(DR.kinds[q.kind].num(p, q.arg))}</button>`).join('')}<button type="button" class="btn sm" data-sx="${act}">Atsisiųsti PDF (tikslus mastelis)</button></div><p class="mu">${e(DR.titleOf(it.kind, p, it.arg))}. ${e(FLAG)}.</p><div class="st-sheet" data-sheet="${it.kind}" style="border:1px solid var(--line,#d5d9e0);background:#fff;overflow:auto">${svg.replace('<svg ', '<svg style="width:100%;height:auto;display:block" ')}</div>`; };
  /** Bendras „kuriamas PDF…“ mygtukas: pr – Promise<Blob>. */
  S.savePdf = (el, app, pr, name) => { const t = el.textContent, base = (app.fileBase ? app.fileBase() : app.p.name || 'namas').replace(/\s+/g, ' '); el.disabled = true; el.textContent = S.tr('Kuriamas PDF…');
    return pr.then((b) => { if (b) S.download(base + ' – ' + S.tr(name), b, 'application/pdf'); else if (app.toast) app.toast(S.tr('PDF sukurti nepavyko')); }, (e) => { if (N.reportError) N.reportError('statyb.pdf', e); if (app.toast) app.toast(S.tr('PDF sukurti nepavyko')); }).then(() => { el.disabled = false; el.textContent = t; }); };
  /** Atskiras lapų PDF (1:50, A3 / A2 / A1). list – pasirinktiniai lapai (mazgai naudoja tą patį). */
  async function sheetsPdf(p, list) {
    const J = await S.jsPDF(); if (!J) return null;
    const doc = new J.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a3', compress: true }); const lt = await S.pdfFont(doc); const done = sheetPages(doc, p, lt, { list: list || mepSheets(p) });
    if (done.length) doc.deletePage(1);
    sheetsPdf.last = done; return done.length ? doc.output('blob') : null;
  }
  Object.assign(S, { mepSetOut: setOut, mepSheets, sheetPage, sheetPages, sheetsPdf, ltPdf, mepPdf: (p) => sheetsPdf(p, mepSheets(p)), drawPrims, sheetKit: { Out, Sym, Column, Sch, C, FLAG, circ, scaleBar, fn, short } });
  /** Lapų rūšys ir jų pavadinimai (inžinerijos planai, schemos, mazgai) – sąrašas kitiems moduliams. */
  // Statybininko lapų sąrašas – duomenys (ne funkcija): ką galima atsispausdinti, su pavadinimais (kokybės patikra skaito šį sąrašą).
  const SHEET_NAMES = { det: 'Konstrukcijų mazgai M-1…', wsched: 'Langų ir durų žiniaraštis', fzones: 'Fasadų zonos', struct: 'Konstrukcijų schema', 'mep-el1': 'Inžinerija – elektra: apšvietimas', 'mep-el2': 'Inžinerija – elektra: rozetės, galia ir silpnos srovės', 'mep-vn': 'Inžinerija – vandentiekis ir nuotekos', 'mep-sild': 'Inžinerija – šildymas', 'mep-ved': 'Inžinerija – vėdinimas', 'mep-skydas': 'Elektros skydo vienlinijinė schema', 'mep-stovai': 'Vandentiekio ir nuotekų stovų schema', 'mep-sildschema': 'Šildymo sistemos schema', 'mep-vedschema': 'Vėdinimo sistemos schema', mz: 'Konstrukcijų mazgai iš šio namo sluoksnių' };
  Object.defineProperty(DR, 'SHEETS', { enumerable: true, configurable: true, get: () => Object.keys(DR.kinds).map((k) => ({ kind: k, name: DR.kinds[k].name || SHEET_NAMES[k] || k })) });
})();
