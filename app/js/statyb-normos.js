/* STATYB: statybininko lango skirtukas „Normos“ – kiekviena patikra su teisės akto punkto nuoroda ir skaičiavimu (docs/komanda/statybininkas.md).
   Patikrų NEKURIA ir normų NEVERTINA – ima N.Norms.checklist(p) (norms.js: pavadinimas, nuoroda „ref“, būsena, pagrindas, radiniai su reikšme ir riba).
   Čia tik išskleidžiama, IŠ KO būsena gauta: tikrintos reikšmės ir ribos (N.Norms.RULES, areas, roomHeights, siteInfoRows, buildingHeight), o energinei
   klasei – visa skaičiavimo grandinė iš N.Norms.energy (Htr = Σ U·A + tilteliai, Hve, nuostoliai, pritekėjimai, Qh, C1 = QPRn / QNPRn, C2, Kers).
   Paprastoje versijoje nieko nekeičiama – ten lieka vienas paprastas sakinys (norms.js „plain“).
   API: N.Statyb.norms(p) → [{ i, name, ref, plain, state, stateTxt, form: { f, inp[][] }, advice, basis, reason, items[], calc: { title, head[], rows[][], lines[] } | null }]. */
(function () {
  const N = (window.N = window.N || {});
  const S = (N.Statyb = N.Statyb || {});
  if (!S.tab) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fn = (v, d) => (v == null || !isFinite(v) ? '—' : (+v).toFixed(d == null ? 2 : d).replace('.', N.Statyb.dc));
  const vis = (s) => String(s || '').replace(/TODO-patikrinti:?\s*/g, 'prielaida – tikslinama: ');
  const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
  const indoor = (p) => (p.rooms || []).filter((r) => !(N.isOutdoor && N.isOutdoor(r)) && r.pts && r.pts.length >= 3);
  const rname = (r) => r.name || (N.ROOM_TYPES && N.ROOM_TYPES[r.type] && N.ROOM_TYPES[r.type].name) || r.type;
  const lv = (li) => (N.levelName ? N.levelName(li) : li + ' a.');

  /** Skaičiavimo išklotinės pagal patikros kodą – tik iš jau suskaičiuotų N.Norms duomenų. */
  const CALC = {
    height(p, C) {
      const R = C.RULES || {}, liv = new Set((R.strRooms || []).concat(['kitchen']));
      return { title: 'Lubų aukštis pagal patalpas', head: ['Patalpa', 'Mažiausias aukštis, m', 'Riba, m'], rows: indoor(p).map((r) => { const h = safe(() => C.roomHeights(p, r), null); return [rname(r) + ' · ' + lv(r.level), h ? fn(h.min / 100, 2) + (h.sloped ? ' (nuožulnios lubos – žr. mansardos patikrą)' : '') : '—', '≥ ' + fn((liv.has(r.type) ? R.hLiving : R.hAux) / 100, 2)]; }) };
    },
    area(p, C) {
      const R = (C.RULES || {}).minArea || {}, A = safe(() => C.areas(p), null), by = {};
      if (A) A.levels.forEach((L) => L.rooms.forEach((r) => { by[r.id] = r; }));
      const rows = indoor(p).filter((r) => R[r.type] != null).map((r) => [rname(r) + ' · ' + lv(r.level), by[r.id] ? fn(by[r.id].net, 2) : '—', '≥ ' + fn(R[r.type], 1)]);
      return { title: 'Patalpų plotai (grindų plotas, kur lubos ≥ 1,6 m)', head: ['Patalpa', 'Plotas, m²', 'Riba pagal paskirtį, m²'], rows, lines: ['Pagal 1 lentelę bent vienas gyvenamasis kambarys turi būti ≥ 16 m², kiti ≥ 9 m²; virtuvei, voniai ir WC ribos – rekomendacinės.'] };
    },
    height8(p, C) {
      const h = safe(() => C.buildingHeight(p), null), lim = (C.RULES || {}).heightTip;
      return h == null ? null : { title: 'Namo aukštis', head: ['Dydis', 'Reikšmė', 'Riba'], rows: [['Aukštis nuo žemės iki kraigo', fn(h / 100, 2) + ' m', lim ? '≤ ' + fn(lim / 100, 1) + ' m' : '—']] };
    },
    site(p, C) {
      const rows = safe(() => C.siteInfoRows(p), []);
      return rows.length ? { title: 'Sklypo rodikliai', head: ['Rodiklis', 'Reikšmė', 'Riba', ''], rows: rows.map((r) => [r[0], r[1], r[2] || '—', r[3] === true ? 'tenkina' : r[3] === false ? 'netenkina' : '—']) } : null;
    },
    energy(p, C) {
      const e = safe(() => C.energy(p), null), A = N.STR_ENERGY || C.STR_ENERGY;
      if (!e) return null;
      const E = e.el, nm = { walls: 'Išorinės sienos', roof: 'Stogas', floor: 'Grindys ant grunto (su grunto įtaka)', windows: 'Langai', doors: 'Lauko durys', garage: 'Siena į nešildomą garažą' };
      const rows = Object.keys(nm).filter((k) => E[k] && E[k].a > 0.01).map((k) => {
        // grindims U rodoma tikra (kaip sluoksnių lange), o temperatūros pataisa – atskirai: U·A = A × U × pataisa
        if (k === 'floor') { const g = e.uBaseFloor != null, one = !g || Math.abs(E.floor.ua / E.floor.a - e.uBaseFloor * e.fBaseFloor) < 5e-4, u = g ? e.uBaseFloor : e.uFloor, f = g ? e.fBaseFloor : e.fF; return [(g ? 'Rūsio grindys' + (one ? '' : ' ir grindys ant grunto') : nm.floor) + ', su temperatūros pataisa', fn(E.floor.a, 1), `${fn(u, 3)} × ${fn(f, 2)}` + (one ? '' : `; ${fn(e.uFloor, 3)} × ${fn(e.fF, 2)}`), fn(E.floor.ua, 2)]; }
        return [nm[k] + (k === 'walls' && Math.abs(E.walls.ua / E.walls.a - e.uWall) > 5e-4 ? ' (vidutinė U – skirtingos fasado zonos' + (e.uBase != null ? ' ir rūsio sienos' : '') + ')' : ''), fn(E[k].a, 1), fn(E[k].ua / E[k].a, 3), fn(E[k].ua, 2)];
      });
      if (E.edge && E.edge.ua) rows.push([`Pamato ir sienos sandūra (Ψ·l, l = ${fn(E.edge.len, 1)} m)`, '—', '—', fn(E.edge.ua, 2)]);
      rows.push(['Šiluminiai tilteliai (priedas ΔU)', '—', '—', fn(e.Hbridge, 2)]);
      rows.push(['Iš viso Htr', '', '', fn(e.Htr, 2)]);
      const lim = A.C1['A++'];
      return { title: 'Energinio naudingumo skaičiavimas (STR 2.01.02:2016, supaprastintas mėnesinis balansas)', head: ['Atitvara', 'Plotas A, m²', 'U, W/(m²·K)', 'U·A, W/K'], rows, lines: [
        `1. Atitvarų šilumos nuostolių koeficientas: Htr = Σ U·A + tilteliai = ${fn(e.Htr, 2)} W/K.`,
        `2. Vėdinimas ir infiltracija: Hve = ${fn(e.Hve, 2)} W/K (oro kiekis ${fn(e.qv, 0)} m³/h, ${e.recup ? 'rekuperatoriaus naudingumas ' + fn(e.etaRec, 2) : 'be rekuperacijos'}, n50 = ${fn(e.n50, 1)} 1/h).`,
        `3. Bendras koeficientas: H = Htr + Hve = ${fn(e.Htr, 2)} + ${fn(e.Hve, 2)} = ${fn(e.H, 2)} W/K.`,
        `4. Šilumos nuostoliai per šildymo sezoną: ${fn(e.loss, 0)} kWh; pritekėjimai: saulė ${fn(e.gSol, 0)} + vidiniai ${fn(e.gInt, 0)} = ${fn(e.gains, 0)} kWh; panaudojimo koeficientas ${fn(e.util, 3)}.`,
        `5. Šildymo poreikis: Qh = ${fn(e.loss, 0)} − ${fn(e.util, 3)} × ${fn(e.gains, 0)} = ${fn(e.Qh, 0)} kWh per metus (${fn(e.qh, 1)} kWh/m², šildomas plotas ${fn(e.Ah, 1)} m²).`,
        `6. Neatsinaujinanti pirminė energija šildymui: QPRn = ${fn(e.QPRn, 0)} kWh; norminio pastato: ${fn(e.QNPRn, 0)} kWh.`,
        `7. C1 = QPRn / QNPRn = ${fn(e.QPRn, 0)} / ${fn(e.QNPRn, 0)} = ${fn(e.C1, 3)} (A++ riba < ${fn(lim, 2)}, A+ < ${fn(A.C1['A+'], 2)}).`,
        `8. Karštas vanduo: poreikis ${fn(e.Qdhw, 0)} kWh per metus; C2 = ${fn(e.C2, 3)} (A++ riba ≤ ${fn(A.C2['A++'], 2)}).`,
        `9. Atsinaujinanti energija: Kers = ${fn(e.renP, 0)} / ${fn(e.nrenP, 0)} = ${fn(Math.min(e.Kers, 99), 2)} (A++ reikia > 1).`,
        `10. Atitvarų nuostoliai Henv = ${fn(e.Henv, 1)} W/K, A++ atskaitinė vertė ${fn(e.HenvA, 1)} W/K. Rezultatas: klasė ${e.cls}.`,
        'Preliminarus įvertinimas – ne energinio naudingumo sertifikatas.',
      ] };
    },
  };
  ['boundary', 'cover', 'reg-intens', 'reg-height', 'reg-floors', 'reg-dist', 'reg-green', 'reg-pitch'].forEach((k) => { CALC[k] = CALC.site; });

  /* ---------- 4 ratas: formulė, įvesti dydžiai ir šaltinis KIEKVIENAI patikrai ----------
     Formulė aprašo, ką lygina norms.js patikra; ribos – iš N.Norms.RULES (ne įrašytos čia), dydžiai – iš projekto modelio (N.Norms.siteReg, buildingHeight,
     energy). Tai NĖRA teisinė išvada: lange rašoma tik „pagal modelį tenkina / netenkina“ ir „patikrinkite su projektuotoju“. */
  const mm = (cm) => fn(cm / 100, 2) + ' m', TN = (t) => ((N.ROOM_TYPES || {})[t] || {}).name || t;
  const FORM = {
    height: { f: 'h ≥ h_min, kur h – mažiausias patalpos lubų aukštis', inp: (p, C, R) => [['h_min gyvenamiesiems kambariams ir virtuvei', mm(R.hLiving)], ['h_min pagalbinėms patalpoms', mm(R.hAux)]] },
    attic: { f: 'A(h ≥ h_min) / A ≥ 0,5; grindų dalis, kur h < h_0, į plotą neįskaičiuojama', inp: (p, C, R) => [['h_min mansardos gyvenamajame kambaryje', mm(R.hLivingAttic)], ['h_0', mm(R.atticMinH)]] },
    area: { f: 'A ≥ A_min(paskirtis), kur A – patalpos grindų plotas', inp: (p, C, R) => Object.entries(R.minArea || {}).map(([k, v]) => ['A_min: ' + TN(k), fn(v, 1) + ' m²']) },
    width: { f: 'b ≥ b_min(paskirtis), kur b – mažiausias patalpos plotis tarp sienų', inp: (p, C, R) => Object.entries(R.minWidth || {}).map(([k, v]) => ['b_min: ' + TN(k), mm(v)]) },
    light: { f: 'A_langų / A_grindų ≥ k', inp: (p, C, R) => (C.edition(p).old ? [['k kambariams', '1:6'], ['k virtuvei', '1:8'], ['k per stoglangius', '1:10']] : [['k (rekomenduojama riba)', '1:' + fn(1 / R.lightWarn, 0)], ['k (žemiau – per mažai šviesos)', '1:' + fn(1 / R.lightErr, 0)]]) },
    sun: { f: 'N(gyvenamųjų kambarių su langu į pietryčius–pietvakarius) ≥ N_min', inp: (p) => [['N_min', '1; name su 4 ir daugiau kambarių – 2'], ['šiaurės kryptis plane', fn((p.site && +p.site.north) || 0, 0) + '°']] },
    vent: { f: 'drėgna patalpa be atidaromo lango → reikalingas mechaninis oro šalinimas', inp: (p) => [['rekuperacija projekte', (p.utilities || {}).recup === false ? 'nėra' : 'yra']] },
    escape: { f: 'b_angos ≥ b_min ir h_angos ≥ h_min ir h_palangės ≤ h_max', inp: (p, C, R) => [['b_min', mm(R.escapeW)], ['h_min', mm(R.escapeH)], ['h_palangės max', mm(R.escapeSill)], ['matmenų šaltinis', vis(R.escapeSrc)]] },
    kitchen: { f: 'N(virtuvių arba virtuvės zonų) ≥ 1', inp: (p) => [['virtuvių', (p.rooms || []).filter((r) => r.type === 'kitchen' || r.kitchen).length]] },
    bath: { f: 'N(vonių arba dušų) ≥ 1; rekomendacija: N ≥ 2, kai miegamųjų ≥ 4', inp: (p) => [['vonių', (p.rooms || []).filter((r) => r.type === 'bath').length], ['miegamųjų', (p.rooms || []).filter((r) => ['bedroom', 'kids'].includes(r.type)).length]] },
    entrance: { f: 'N(lauko durų, pasiekiamų nuo žemės) ≥ 1', inp: (p) => [['lauko durų', (p.openings || []).filter((o) => o.kind === 'door' && o.ext).length || '—']] },
    access: { f: 'pakopų skaičius = ⌈Δh / 17 cm⌉; panduso ilgis L = Δh × 12 (nuolydis ≤ 1:12)', inp: () => [['Δh', 'įėjimo slenksčio aukštis virš žemės (iš reljefo)']] },
    doorh: { f: 'h_lauko durų ≥ h_min; b_garažo vartų ≥ b_min', inp: (p, C, R) => [['h_min', mm(R.doorH)], ['b_min vartams', mm(R.garageGateW)]] },
    winguard: { f: 'jei h_palangės < h_0 ir kritimo aukštis lauke > Δh_0 → reikalingas aptvaras ≥ 0,9 m', inp: (p, C, R) => [['h_0', mm(R.guardSill)], ['Δh_0', mm(R.guardDrop)]] },
    doorw: { f: 'b_lauko durų ≥ b_1; b_durų į gyvenamąjį kambarį ≥ b_2', inp: (p, C, R) => [['b_1', mm(R.extDoorW)], ['b_2', mm(R.intDoorW)]] },
    garage: { f: 'durys tarp garažo ir namo – EI 30; garažas nesijungia tiesiogiai su miegamuoju', inp: (p) => [['garažų', (p.rooms || []).filter((r) => r.type === 'garage').length]] },
    stairs: { f: 'kiekvienai gretimų aukštų porai N(laiptų) ≥ 1', inp: (p) => [['aukštų', (p.levels || []).length]] },
    stairw: { f: 'b ≥ b_min; h_pakopos ≤ h_max; b_pakopos ≥ b_p; s_1 ≤ 2h + b ≤ s_2; h_turėklo ≥ h_t', inp: (p, C, R) => [['b_min (patogu)', mm(R.stairW)], ['b_min (žemiau – per siauri)', mm(R.stairWErr)], ['h_max', fn(R.stairRise, 0) + ' cm'], ['b_p', fn(R.stairGoing, 0) + ' cm'], ['s_1…s_2', (R.stairStep || []).join('–') + ' cm'], ['h_t', mm(R.stairRailH)]] },
    door: { f: 'kiekviena patalpa turi duris ar angą ir yra pasiekiama nuo įėjimo (patalpų jungumo grafas)', inp: (p) => [['patalpų', (p.rooms || []).length], ['durų ir angų', (p.openings || []).filter((o) => o.kind === 'door').length]] },
    roofaccess: { f: 'terasa ant stogo turi išėjimą (duris ar laiptus)', inp: () => [] },
    site: { f: 'd ≥ 0 – namo kontūras sklypo ribose (d – mažiausias atstumas iki ribos)', inp: (p, C) => { const r = safe(() => C.siteReg(p), {}); return [['d', r.dmin != null ? fn(r.dmin, 1) + ' m' : '—']]; } },
    boundary: { f: 'd ≥ d_min; d_min = d_0 + max(0; H − H_0) × k', inp: (p, C, R) => { const r = safe(() => C.siteReg(p), {}), H = safe(() => C.buildingHeight(p), null), need = H != null ? R.siteDist + Math.max(0, H - R.heightTip) * R.siteDistK : null; return [['d (mažiausias atstumas iki ribos)', r.dmin != null ? fn(r.dmin, 1) + ' m' : '—'], ['H (namo aukštis)', H != null ? mm(H) : '—'], ['d_0', mm(R.siteDist)], ['H_0', mm(R.heightTip)], ['k', fn(R.siteDistK, 1) + ' m kiekvienam metrui'], ['d_min', need != null ? mm(need) : '—']]; } },
    fire: { f: 'd(iki kaimyninio pastato) ≥ d_min(atsparumo ugniai laipsnis)', inp: () => [['d_min', '6–15 m pagal atsparumo ugniai laipsnį (žr. šaltinį)']] },
    height8: { f: 'H ≤ H_0, kur H – namo aukštis nuo žemės iki kraigo', inp: (p, C, R) => { const H = safe(() => C.buildingHeight(p), null); return [['H (nuo žemės iki kraigo)', H != null ? mm(H) : '—'], ['H_0', mm(R.heightTip)]]; } },
    cover: { f: 'užstatymo tankis = A_užstatymo / A_sklypo ≤ riba', inp: (p, C) => { const r = safe(() => C.siteReg(p), {}); return [['A_užstatymo', fn(r.foot, 1) + ' m²'], ['A_sklypo', fn(r.plot, 1) + ' m²'], ['tankis', fn(r.cover * 100, 1) + ' %'], ['riba', fn(safe(() => C.coverSTR(p), null), 0) + ' %']]; } },
    'reg-intens': { f: 'intensyvumas = A_antžeminių aukštų / A_sklypo ≤ riba', inp: (p, C) => { const r = safe(() => C.siteReg(p), {}); return [['A_antžeminių aukštų', fn(r.gfa, 1) + ' m²'], ['A_sklypo', fn(r.plot, 1) + ' m²'], ['intensyvumas', fn(r.intens, 2)]]; } },
    'reg-height': { f: 'H_kraigo ≤ riba ir H_karnizo ≤ riba (ribos – iš sklypo reglamento)', inp: (p, C) => { const r = safe(() => C.siteReg(p), {}); return [['H_kraigo', fn(r.ridge, 2) + ' m'], ['H_karnizo', fn(r.eave, 2) + ' m']]; } },
    'reg-floors': { f: 'N_antžeminių aukštų ≤ riba (iš sklypo reglamento)', inp: (p, C) => [['N_antžeminių aukštų', safe(() => C.siteReg(p).floors, '—')]] },
    'reg-dist': { f: 'd ≥ reglamento atstumas iki sklypo ribos', inp: (p, C) => { const r = safe(() => C.siteReg(p), {}); return [['d', r.dmin != null ? fn(r.dmin, 1) + ' m' : '—']]; } },
    'reg-line': { f: 'atstumas nuo gatvės ribos iki namo = statybos linija (iš reglamento)', inp: () => [] },
    'reg-pitch': { f: 'α_min ≤ α ≤ α_max (ribos – iš reglamento)', inp: (p) => [['α (stogo nuolydis)', fn((p.roof || {}).pitch, 0) + '°']] },
    'reg-green': { f: 'želdynų dalis = A_želdynų / A_sklypo ≥ riba (iš reglamento)', inp: () => [] },
    lux: { f: 'E = Σ Φ × UF / A ≥ E_norm(paskirtis), lx', inp: () => { const L = (N.Eng && N.Eng.LUX) || {}, q = L.req || {}; return [['E_norm', ['living', 'bedroom', 'kitchen', 'office', 'bath', 'corridor'].filter((k) => q[k] != null).map((k) => TN(k).toLowerCase() + ' ' + q[k]).join(', ') + ' lx'], ['normų šaltinis', vis(L.src || '')]]; } },
    energy: { f: 'C1 = QPRn / QNPRn < riba; C2 ≤ riba; n50 ≤ riba; Kers > 1; Henv ≤ Henv(A++)', inp: (p, C) => { const e = safe(() => C.energy(p), null); return e ? [['C1', fn(e.C1, 3)], ['C2', fn(e.C2, 3)], ['n50', fn(e.n50, 1) + ' 1/h'], ['Kers', fn(Math.min(e.Kers, 99), 2)], ['Henv', fn(e.Henv, 1) + ' W/K'], ['Henv(A++)', fn(e.HenvA, 1) + ' W/K']] : []; } },
    boiler: { f: 'dujiniam ar kietojo kuro katilui – tinkama patalpa (katilinė) su vėdinimu', inp: (p) => [['šilumos šaltinis', ((N.HEATING || {})[(p.utilities || {}).heat || 'INZ-02'] || {}).name || '—']] },
    chimney: { f: 'kurą deginančiam įrenginiui – dūmtraukis ir kuro / dujų įvadas', inp: (p) => [['šilumos šaltinis', ((N.HEATING || {})[(p.utilities || {}).heat || 'INZ-02'] || {}).name || '—']] },
    'str-lintel': { f: 'L_tarpatramio ≤ L_lentelės; sąramos atrama ≥ a_min; laikančių sienų ašių poslinkis ≤ riba', inp: () => [['išklotinė', 'skirtukas „Laikantys elementai“ (tarpatramiai, sijos, kolonos, sąramos)']] },
    'str-mep': { f: 'vamzdis ar ortakis nekerta medinės sijos ar sąramos', inp: () => [['išklotinė', 'skirtukas „Inžinerija“ ir 3D kolizijos']] },
    smoke: { f: 'N(signalizatorių) ≥ 1 kiekviename miegamajame, patalpoje prieš jį ir kiekviename gyvenamajame aukšte', inp: (p) => [['aukštų', (p.levels || []).length]] },
  };
  const formOf = (c, p, C) => { const k = (c.codes || []).find((x) => FORM[x]); if (!k) return null; const F = FORM[k]; return { f: F.f, inp: (safe(() => F.inp(p, C, C.RULES || {}), []) || []).filter((x) => x && x[1] !== '' && x[1] != null).map((x) => [x[0], String(x[1])]) }; };
  const ADVICE = 'Tai ne teisinė išvada – patikrinkite su projektuotoju.';
  const STATE_TXT = { atitinka: 'pagal modelį tenkina', neatitinka: 'pagal modelį netenkina', nepatikrinta: 'programa netikrina', netaikoma: 'netaikoma' };

  /** Rekomendacinė riba (ne privaloma): nepasiekta – ne „netenkina“, o „rekomendacija“. */
  S.normSoft = (t) => /rekomendacij|patogu|be pakopų/.test(t.lim);
  function norms(p) {
    const C = N.Norms;
    if (!C || !C.checklist) return null;
    const cl = safe(() => C.checklist(p), []), TR = safe(() => C.check(p).trace, []) || [];
    return cl.map((c, i) => {
      const fnc = c.state === 'netaikoma' ? null : (c.codes || []).map((k) => CALC[k]).find(Boolean);
      const subs = c.state === 'netaikoma' ? [] : TR.filter((t) => (c.codes || []).includes(t.code));
      const hard = subs.filter((t) => !t.ok && !S.normSoft(t));
      return { i, subs, partial: c.state === 'atitinka' && hard.length ? `iš dalies – nepasiekta: ${hard[0].lim}` : '', name: c.name, ref: vis(c.ref), plain: c.plain, codes: c.codes, state: c.state, label: c.label, stateTxt: STATE_TXT[c.state] || c.state, form: formOf(c, p, C), advice: ADVICE, basis: c.basis, reason: vis(c.reason), calc: fnc ? safe(() => fnc(p, C), null) : null,
        items: (c.items || []).map((f) => ({ title: f.title, text: vis(f.text), val: f.val || '', lim: f.lim || '', fix: vis(f.fix), severity: f.severity })) };
    });
  }
  S.norms = norms;

  const CLS = { atitinka: 'ok', neatitinka: 'bad', nepatikrinta: '', netaikoma: 'ok' };
  function html(p) {
    const L = norms(p);
    if (!L) return '<p class="mu">Normų modelis neįkeltas.</p>';
    const cnt = safe(() => N.Norms.stateCounts(N.Norms.checklist(p)), null);
    let h = `<p class="mu">Kiekvienai patikrai rodoma formulė, įvesti dydžiai ir šaltinis (teisės akto punktas). Paprastoje versijoje rodomas tik vienas paaiškinantis sakinys.${cnt ? ` Taikoma patikrų: ${cnt.taikoma} – pagal modelį tenkina ${cnt.atitinka}, netenkina ${cnt.neatitinka}, programa netikrina ${cnt.nepatikrinta}; netaikoma ${cnt.netaikoma}.` : ''}</p>
      <div class="st-pre"><b>Patikra pagal projekto modelį – ne ekspertizė ir ne teisinė išvada.</b> Programa palygina modelio dydžius su ribomis iš nurodytų šaltinių; ar projektas tenkina teisės aktų reikalavimus, sprendžia projektuotojas, projekto vadovas ir ekspertizė. Kiekvieną eilutę patikrinkite su projektuotoju.</div>`;
    h += editionHtml(p);
    L.forEach((c) => {
      const open = c.state === 'neatitinka' ? ' open' : '';
      h += `<details data-norm="${c.i}" data-state="${c.state}"${open}><summary><b>${c.i + 1}. ${esc(c.name)}</b> <span class="st-flag ${CLS[c.state] || ''}">${esc(c.stateTxt)}</span>${c.partial ? ` <span class="mu" data-partial>${esc(c.partial)}</span>` : ''}</summary>
        ${c.form ? `<p><b>Formulė:</b> <span data-formula>${esc(c.form.f)}</span></p>${c.form.inp.length ? `<p data-inputs><b>Įvesti dydžiai:</b> ${c.form.inp.map((x) => `${esc(x[0])} = <b>${esc(x[1])}</b>`).join('; ')}</p>` : ''}` : ''}
        <p><b>Šaltinis:</b> <span data-ref>${esc(c.ref)}</span></p><p class="mu">${esc(c.plain)}</p>`;
      if (c.state === 'netaikoma') h += '<p class="mu">Šiam projektui netaikoma.</p>';
      else {
        h += `<p><b>Tikrinta:</b> ${esc(c.basis || '—')}${c.reason ? ` · ${esc(c.reason)}` : ''}</p>`;
        if (c.subs.length) h += `<table data-subs><thead><tr><th>Kur</th><th>Skaičiavimas (įstatyti dydžiai)</th><th>Riba</th><th></th></tr></thead><tbody>${c.subs.map((t) => `<tr data-ok="${t.ok ? 1 : 0}"><td>${esc(t.who)}</td><td>${esc(vis(t.calc))}</td><td>${esc(vis(t.lim))}</td><td><span class="st-flag ${t.ok ? 'ok' : S.normSoft(t) ? '' : 'bad'}">${t.ok ? 'tenkina' : S.normSoft(t) ? 'rekomendacija' : 'netenkina'}</span></td></tr>`).join('')}</tbody></table>`;
        if (c.calc) {
          h += `<div data-calc><p><b>Skaičiavimas:</b> ${esc(c.calc.title)}</p>`;
          if (c.calc.rows && c.calc.rows.length) h += `<table><thead><tr>${c.calc.head.map((x, j) => `<th${j ? ' class="n"' : ''}>${esc(x)}</th>`).join('')}</tr></thead><tbody>${c.calc.rows.map((r) => `<tr>${r.map((x, j) => `<td${j ? ' class="n"' : ''}>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
          if (c.calc.lines && c.calc.lines.length) h += `<pre class="st-calc">${c.calc.lines.map(esc).join('\n')}</pre>`;
          h += '</div>';
        }
        if (c.items.length) h += `<table data-finds><thead><tr><th>Radinys (pagal modelį)</th><th class="n">Reikšmė</th><th class="n">Riba</th><th>Ką galima keisti</th></tr></thead><tbody>${c.items.map((f) => `<tr><td><b>${esc(f.title)}</b><br><span class="mu">${esc(f.text)}</span></td><td class="n">${esc(f.val || '—')}</td><td class="n">${esc(f.lim || '—')}</td><td class="mu">${esc(f.fix || '')}</td></tr>`).join('')}</tbody></table>`;
        else if (!c.calc) h += `<p class="mu">${c.state === 'atitinka' ? 'Modelyje tikrintos reikšmės neperžengia šaltinyje nurodytų ribų – radinių nėra.' : 'Programa šios patikros neatlieka arba trūksta duomenų.'}</p>`;
        h += `<p class="mu" data-advice>${esc(c.advice)}</p>`;
      }
      h += '</details>';
    });
    return h;
  }
  /** Normų redakcijos blokas: data, kuri redakcija taikoma ir kas skiriasi (N.Norms.edition, EDITION_DIFF). */
  function editionHtml(p) {
    const e = N.Norms.edition(p), D = N.Norms.EDITION_DIFF;
    return `<div class="st-pre" data-edition="${e.id}"><b>${esc(e.text)}</b>
      <p><label>Specialiųjų reikalavimų išdavimo data (jei jų nėra – statybos leidimo prašymo, o jei leidimo nereikia – projektavimo sutarties data)<br><input type="date" data-sx="normDate" style="min-height:44px;min-width:180px;margin-top:6px;padding:8px 12px;border:1px solid var(--line);border-radius:10px;background:var(--card,#fff);font:inherit;color:inherit" value="${esc(e.date || '')}" min="2005-01-01" max="2099-12-31"></label>${e.date ? ' <button type="button" class="btn sm" data-sx="normDateX">Išvalyti datą</button>' : ''}</p>
      <p class="mu">Redakciją lemia ši data, o ne statybos pradžia (Statybos įstatymo 24 str. 24 d.; patikrinta privačioje įstatymo redakcijoje – tikslinama).</p>
      <details data-edition-diff><summary>Kas keičiasi nuo 2027-01-01</summary><table><thead><tr><th>Norma</th><th>Iki 2026-12-31${e.old ? ' (taikoma)' : ''}</th><th>Nuo 2027-01-01${e.old ? '' : ' (taikoma)'}</th></tr></thead><tbody>${D.map((r) => `<tr>${r.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></details></div>`;
  }
  /** Data 'YYYY-MM-DD' arba tuščia (tada – nauja redakcija). Grąžina true, jei pasikeitė. */
  S.normDateSet = (p, v) => {
    const ok = /^\d{4}-\d{2}-\d{2}$/.test(v || '') && !isNaN(Date.parse(v)), was = (p.statyb || {}).normDate || '';
    if ((ok ? v : '') === was) return false;
    if (ok) { if (!p.statyb || typeof p.statyb !== 'object') p.statyb = {}; p.statyb.normDate = v; } else { delete p.statyb.normDate; if (!Object.keys(p.statyb).length) delete p.statyb; }
    return true;
  };
  const act = (el, A, ev) => (el.dataset.sx === 'normDateX' ? S.normDateSet(A.p, '') : el.dataset.sx === 'normDate' && ev === 'change' ? S.normDateSet(A.p, el.value) : null);

  S.tab({ id: 'norms', name: 'Normos', html, act });
})();
