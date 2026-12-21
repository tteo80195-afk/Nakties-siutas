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
  const fn = (v, d) => (v == null || !isFinite(v) ? '—' : (+v).toFixed(d == null ? 0 : d).replace('.', ','));
  const eur = (v) => (N.fmtMoney ? N.fmtMoney(v) : Math.round(v) + ' €');
  const FIX = { ksink: 'virtuvės plautuvė', sink: 'praustuvas', wc: 'klozetas', shower: 'dušas', bath: 'vonia', wm: 'skalbimo mašina', dw: 'indaplovė', tap: 'lauko čiaupas', boiler: 'katilas' };

  function mep(p) {
    const E = N.Eng;
    if (!E || !E.view) return null;
    let d, q = null, B = null;
    try { d = E.view(p); } catch (e) { return null; }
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
      row('Kabeliai', Object.values(cab).reduce((s, v) => s + v, 0), 'm', Object.entries(cab).map(([k, v]) => `${k.replace('x', '×').replace('.', ',')} – ${fn(v, 0)} m`).join(', ')),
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
    return { systems, rooms, est, edited: !!d.edited, auto: !!d.auto, saved: !!(p.eng && p.eng.v), stale: E.stale ? E.stale(p) : false };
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
      if (s.groups && s.groups.length) h += `<details><summary>Grupės skyde (${s.groups.length})</summary><table><thead><tr><th>Nr.</th><th>Grupė</th><th class="n">Automatas, A</th><th>Kabelis</th><th class="n">Taškų</th></tr></thead><tbody>${s.groups.map((g) => `<tr><td>${g.n}</td><td>${esc(g.name)}</td><td class="n">${g.a}</td><td>${esc(String(g.cab || '').replace('x', '×').replace('.', ','))}</td><td class="n">${g.pts}</td></tr>`).join('')}</tbody></table></details>`;
      if (s.notes.length) h += `<details><summary>Pastabos ir taisyklės (${s.notes.length})</summary><ul>${s.notes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>`;
    });
    const lv = (li) => (N.levelName ? N.levelName(li) : li + ' a.');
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
