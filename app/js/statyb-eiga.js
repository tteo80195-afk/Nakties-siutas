/* Namo konfigūratorius – STATYB 8 ratas: STATYBOS EIGA 3D (tik statybininko versijoje).
   Slankiklis ir „Paleisti“ pagal tą patį grafiką kaip darbų žiniaraštis (N.Schedule.simulate – KAINŲ modelis, čia nedubliuojamas):
   3D namas statomas etapais (pamatai → sienos → perdangos → stogas → langai → apdaila), pjūvyje matyti jau įrengti konstrukcijų
   sluoksniai, šalia – tos savaitės brigada, medžiagos ir atliktų darbų vertė iki šios dienos.
   Šaltiniai (tik skaitoma): etapai, trukmės, brigados, kaina – N.Schedule.simulate(p, est, pradžia, { events: false }) ir animPlan;
   medžiagos – N.Statyb.orderList (N.BOM), priskiriamos grafiko etapui pagal sąmatos eilutės kodą; sluoksniai – N.Statyb.get / MATS.
   3D – tik per esamą view3d API: v3.setBuildAnim({ plan, day, speed, total }) (K, parts3d/g-statyba.js) ir v3.statybSet (pjūvis).
   Projekto duomenų nekeičia (jokio p.* lauko). API: N.Statyb.progress(p), progressAt(P, diena), layersAt(p, P, rūšis, diena),
   N.Statyb.eiga.open(app) / set(diena) / play() / pause() / close() / state(). */
(function () {
  'use strict';
  const N = (window.N = window.N || {});
  const S = (N.Statyb = N.Statyb || {});
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fn = (v, d) => (v == null || !isFinite(v) ? '—' : (+v).toFixed(d == null ? 0 : d).replace('.', N.Statyb.dc || ','));
  const eur = (v) => (N.fmtMoney ? N.fmtMoney(v) : Math.round(v) + ' €');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dstr = (ms) => { const d = new Date(ms); return isNaN(d) ? '' : d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const WEEK = 5; // darbo dienų savaitėje

  /* Grafiko etapo rūšis (K: schedule-data anim.kind) → žingsnio pavadinimas, pjūvyje rodoma konstrukcija, spalva juostoje. */
  const STEP = {
    prep: ['Sklypo paruošimas', null, '#9a8a6a'], found: ['Pamatai', 'found', '#8d949b'], walls: ['Sienos', 'wall', '#c8693f'], frame: ['Karkasas ir stogas', 'wall', '#c99a62'],
    ring: ['Perdangos', 'slab', '#a2a9af'], roof: ['Stogas', 'roof', '#5d5753'], openings: ['Langai ir durys', 'wall', '#6f9fc0'], insul: ['Šiltinimas', 'wall', '#d9c36a'],
    facade: ['Fasadas', 'wall', '#b9a98a'], mep: ['Inžinerija', null, '#4f86c6'], test: ['Sandarumo bandymas', null, '#7fa7a0'], plaster: ['Vidaus tinkas', 'wall', '#d8d2c4'],
    screed: ['Grindų pagrindas', 'floor', '#b4b7ba'], interior: ['Vidaus apdaila', 'floor', '#b98d5b'], landscape: ['Aplinka', null, '#6fa56a'], final: ['Baigiamieji darbai', null, '#8a8f98'],
  };
  const stepOf = (kind) => STEP[kind] || ['Etapas', null, '#8a8f98'];

  /* ---------- Duomenys: grafikas + medžiagos pagal etapą ---------- */
  const PREFIX = { PAR: 'prep', PAM: 'found', SIE: 'shell', SIJ: 'shell', PER: 'shell', KOL: 'shell', SHS: 'shell', STO: 'roof', STD: 'roof', STK: 'roof', LAN: 'openings', DUR: 'openings', ELE: 'mep', INZ: 'mep',
    FAS: 'facade', SIL: 'facade', GRI: 'interior', SAP: 'interior', LUB: 'interior', VON: 'interior', LAI: 'interior', BAL: 'furniture', VIR: 'furniture', APL: 'landscape', TVR: 'landscape', TER: 'landscape', DNG: 'landscape', AUG: 'landscape' };
  /** Kai vieną sąmatos etapą grafike vykdo keli etapai – kuriam priskirti medžiagą (pagal kodą ir pavadinimą). */
  function pick(cands, ek, code, name) {
    if (cands.length <= 1) return cands[0] || null;
    const by = (k) => cands.find((s) => s.kind === k);
    if (ek === 'shell') {
      if (/^(PER|KOL|SHS)-/.test(code) && by('ring')) return by('ring');
      if (by('insul') && /vata|plėvel|izoliac|membran|juost/i.test(name) && !/garso/i.test(name)) return by('insul');
      return by('walls') || by('frame') || cands[0];
    }
    if (ek === 'interior') {
      if (by('plaster') && /tink/i.test(name) && !/dekorat/i.test(name)) return by('plaster');
      if (by('screed') && /lyginam|grindinio šildymo|polietileno|kraštinė juosta|grindų šiltin|EPS 100/i.test(name)) return by('screed');
      return by('interior') || cands[cands.length - 1];
    }
    if (ek === 'prep') return (/sertifikat|deklarac|sandarumo|kadastr|baigiam/i.test(name) && by('final')) || by('prep') || cands[0];
    if (ek === 'found') return by('found') || cands[0];
    if (ek === 'mep') return by('mep') || cands[0];
    if (ek === 'roof') return by('roof') || by('frame') || cands[0];
    return cands.slice().sort((a, b) => (b.hours || 0) - (a.hours || 0))[0];
  }
  S.stagePick = pick; // etapų kortelės (statyb-kontrole.js) darbus skirsto ta pačia taisykle
  let cache = null;
  /** Statybos eigos planas: etapai (darbo dienomis ir datomis), brigados, kaina ir medžiagos kiekvienam etapui. */
  function progress(p) {
    if (!p || !N.estimate || !N.Schedule || !N.Schedule.simulate || !N.Schedule.animPlan) return null;
    const sig = (p._rev || 0) + '|' + (N.PRICES_REV || 0) + '|' + JSON.stringify(p.schedule || null) + '|' + JSON.stringify((p.statyb && p.statyb.order) || null);
    if (cache && cache.p === p && cache.sig === sig) return cache.P;
    let est, sim, plan;
    try { est = N.estimate(p); sim = N.Schedule.simulate(p, est, N.Core.Price.startOf(p), Object.assign({ events: false }, N.Core.Price.argsOf ? N.Core.Price.argsOf(p) : {})); plan = N.Schedule.animPlan(sim); } catch (e) { if (N.reportError) N.reportError('statyb.eiga.progress', e); return null; }
    if (!sim || !sim.stages || !sim.stages.length) return null;
    // etapų kainos – sveikais eurais, bet suapvalintos kartu (didžiausių liekanų būdu), kad jų suma būtų sąmatos suma: atskirai apvalinant 13 etapų suma nukrypdavo 1–3 €
    const exact = {}; ((sim.detail || {}).stages || []).forEach((x) => { exact[x.id] = x.cost; });
    const ex = sim.stages.map((x) => (exact[x.key] != null && Math.abs(exact[x.key] - (x.cost || 0)) <= 0.51 ? exact[x.key] : x.cost || 0)), whole = ex.map(Math.floor);
    let left = Math.round(ex.reduce((a, v) => a + v, 0)) - whole.reduce((a, v) => a + v, 0);
    ex.map((v, i) => [v - whole[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach((q) => { if (left > 0) { whole[q[1]]++; left--; } });
    const single = sim.stages.map((x) => x.cost || 0);
    sim = Object.defineProperties({}, Object.getOwnPropertyDescriptors(sim)); sim.stages = sim.stages.map((s, i) => Object.assign({}, s, { cost: whole[i], cost1: single[i] }));
    const date = (wd) => { try { return dstr(N.Schedule.wdDate(sim.startDate, Math.round(wd))); } catch (e) { return ''; } };
    const stages = plan.map((a) => {
      const s = sim.stages.find((x) => x.key === a.key) || {}, st = stepOf(a.kind), pour = a.kind === 'found' && (a.phases || []).find((f) => f.id === 'pour');
      // rep – būdinga etapo diena (rodoma paspaudus etapą): pamatams – betonavimo vidurys (iki tol – tik klojiniai), kitiems – etapo vidurys
      return { rep: pour ? (pour.t0 + pour.t1) / 2 : (a.t0 + a.t1) / 2, key: a.key, name: a.name, kind: a.kind, step: st[0], layer: st[1], col: st[2], t0: a.t0, t1: a.t1, release: Math.max(a.release || a.t1, a.t1), d0: date(a.t0), d1: date(a.t1),
        crew: s.crew || null, workers: a.workers || null, machines: (a.machines || []).slice(), hours: s.hrs || 0, cost: s.cost1 || 0, costX: s.cost || 0, extra: s.extra || 0, phases: a.phases || [], est: s.est || [], view: s.view || [], wait: s.waitKind || null, mats: [], matCost: 0, matEst: [], matLines: [] };
    });
    // sąmatos eilutės kodas → sąmatos etapas → grafiko etapas
    const lineStage = {};
    (est.stages || []).forEach((g) => (g.lines || []).forEach((l) => { if (!(l.id in lineStage)) lineStage[l.id] = g.key; }));
    let unassigned = 0;
    const O = S.orderList ? S.orderList(p) : null;
    ((O && O.groups) || []).forEach((g) => g.rows.forEach((r) => {
      const code = String(r.from || '').split(/,\s*/)[0] || '', ek = lineStage[code] || PREFIX[code.split('-')[0]] || null;
      const st = pick(stages.filter((s) => s.est.includes(ek)), ek, code, r.name);
      if (!st) { unassigned++; return; }
      st.mats.push({ name: r.name, unit: r.unit, need: r.need, order: r.order, pack: r.pack || '', code });
    }));
    // medžiagų vertė pagal etapą (sąmatos eilučių medžiagų dalis, tas pats priskyrimas kaip kiekiams) – mokėjimų grafikui (10 ratas)
    let matUn = 0;
    (est.lines || []).forEach((l) => {
      if (!(l.m > 0.005) || l.tag === 'extras') return;
      const lt = (N.PRICES && N.PRICES[l.id] && N.PRICES[l.id].name) || ''; // lietuviškas kainyno pavadinimas – priskyrimas nepriklauso nuo sąsajos kalbos (EN sąmatos eilutės išverstos)
      const st = pick(stages.filter((s) => s.est.includes(l.stage)), l.stage, String(l.id || ''), lt + ' ' + String(l.name || ''));
      if (!st) { matUn += l.m; return; }
      st.matCost += l.m; if (!st.matEst.includes(l.stage)) st.matEst.push(l.stage);
      st.matLines.push({ id: String(l.id || ''), name: String(l.name || ''), lt, m: l.m, est: l.stage });
    });
    const total = sim.total, cost = stages.reduce((a, s) => a + s.costX, 0);
    const P = { sim, est, plan, stages, total, weeks: Math.ceil(total / WEEK), cost, extra: stages.reduce((a, s) => a + s.extra, 0), start: date(0), end: date(total), date, startDate: sim.startDate, system: sim.system, unassigned, matUn, rev: sig };
    P.slots = slots(P);
    cache = { p, sig, P };
    return P;
  }

  /* ---------- Sluoksnis → kada jis įrengiamas (grafiko fazė) ---------- */
  function slots(P) {
    const st = (k) => P.stages.find((s) => s.kind === k);
    const span = (s, ids) => {
      if (!s) return null;
      const f = (ids || []).map((id) => s.phases.find((x) => x.id === id)).filter(Boolean);
      return f.length ? { t0: Math.min(...f.map((x) => x.t0)), t1: Math.max(...f.map((x) => x.t1)), s } : { t0: s.t0, t1: s.t1, s };
    };
    const found = st('found'), walls = st('walls'), frame = st('frame'), ring = st('ring'), roof = st('roof'), fac = st('facade'), ins = st('insul'), pl = st('plaster'), scr = st('screed'), int = st('interior');
    const R = {};
    R.found = span(found, ['pour']);
    R.walls = walls ? span(walls, ['walls', 'lintels']) : span(frame, ['walls']);
    R.slab = ring ? span(ring, ['pour']) : frame ? span(frame, ['slab']) : null;
    R.truss = roof ? span(roof, ['truss']) : span(frame, ['roof']);
    R.cover = roof ? span(roof, ['cover']) : span(frame, ['roof']);
    R.roofins = ins ? span(ins, ['wool', 'vapor']) : R.cover ? { t0: (R.cover.t0 + R.cover.t1) / 2, t1: R.cover.t1, s: R.cover.s } : null;
    R.cavity = ins ? span(ins, ['wool']) : R.walls;
    R.insul = span(fac, ['insul']);
    R.finish = span(fac, ['finish']);
    R.plaster = pl ? span(pl) : span(int, ['gk']);
    R.gk = span(int, ['gk']);
    R.screed = span(scr);
    R.floor = span(int, ['floor']);
    R.ground = found ? { t0: found.t1, t1: Math.max(found.release, found.t1 + 1), s: found } : null;
    const end = { t0: P.total, t1: P.total, s: null };
    Object.keys(R).forEach((k) => { if (!R[k]) R[k] = (k === 'slab' && R.walls) ? { t0: R.walls.t1, t1: R.walls.t1, s: R.walls.s } : end; });
    ['found', 'walls', 'cover', 'insul', 'finish'].forEach((k) => { R[k] = Object.assign({ rise: true }, R[k]); });
    return R;
  }
  const INNER = { 'tinkas-vid': 1, gk: 1, 'garo-izol': 1 };
  /** rel: −1 – į vidų nuo laikančio sluoksnio, 0 – laikantis, +1 – į išorę, null – nežinoma. */
  function slotOf(kind, id, rel, frac) {
    const mk = ((S.MATS || {})[id] || {}).kind;
    const struct = mk === 'mas' || mk === 'con' || mk === 'wood';
    if (kind === 'rafter') return 'truss';
    if (kind === 'found' || kind === 'base') return struct ? 'found' : mk === 'fin' ? 'finish' : 'ground'; // betonas / blokai → hidroizoliacija, šiltinimas, užpilas (betonui sukietėjus) → cokolio apdaila su fasadu
    if (kind === 'wall' || kind === 'iwall') {
      if (frac && mk === 'ins') return 'cavity';
      if (struct || rel === 0 || frac || id === 'osb') return 'walls';
      if (kind === 'iwall') return mk === 'ins' ? 'walls' : 'plaster';
      if (INNER[id] || rel < 0) return 'plaster';
      if (mk === 'ins' || mk === 'mem') return 'insul';
      return 'finish';
    }
    if (kind === 'roof') {
      if (struct || id === 'osb') return 'truss';
      if (id === 'gk' || id === 'tinkas-vid') return 'gk';
      if (mk === 'ins' || id === 'garo-izol') return 'roofins';
      return 'cover';
    }
    if (kind === 'slab') {
      if (frac) return 'slab';
      if (id === 'grindu-danga') return 'floor';
      if (id === 'islyg' || mk === 'ins') return 'screed';
      if (id === 'tinkas-vid' || id === 'gk') return 'plaster';
      return 'slab';
    }
    if (kind === 'floor') { if (id === 'grindu-danga') return 'floor'; if (id === 'islyg') return 'screed'; return 'ground'; }
    return 'walls';
  }
  /** Konstrukcijos sluoksniai su įrengimo faze: [{ name, t, col, id, slot, t0, t1, stage, step }] (iš vidaus į išorę, kaip redaktoriuje). */
  function layerPlan(p, P, kind) {
    if (!S.get || !S.KINDS || !S.KINDS[kind]) return [];
    const ls = S.get(p, kind).layers.filter((l) => +l.t > 0 || ((S.MATS[l.m] || {}).kind === 'mem'));
    const isStruct = (l) => { const k = (S.MATS[l.m] || {}).kind; return (k === 'mas' || k === 'con' || k === 'wood') && l.m !== 'islyg'; };
    let mi = ls.findIndex((l) => l.main && isStruct(l)); if (mi < 0) mi = ls.findIndex(isStruct);
    return ls.map((l, i) => {
      const m = S.MATS[l.m] || {}, slot = slotOf(kind, l.m, mi < 0 ? null : Math.sign(i - mi), !!l.frac), r = P.slots[slot] || { t0: P.total, t1: P.total, s: null };
      return { name: m.name || l.m, id: l.m, t: +l.t || 0, col: m.col || '#999999', slot, t0: r.t0, t1: r.t1, rise: !!r.rise, stage: r.s ? r.s.key : null, step: r.s ? r.s.step : null, date: P.date(r.t0) };
    });
  }
  function layersAt(p, P, kind, day) {
    return layerPlan(p, P, kind).map((l) => Object.assign({}, l, { state: day >= l.t1 - 1e-6 ? 'done' : day >= l.t0 - 1e-6 ? 'now' : 'later' }));
  }

  /* ---------- Būsena pasirinktą darbo dieną ---------- */
  function progressAt(P, day) {
    day = clamp(+day || 0, 0, P.total);
    const wk = Math.min(P.weeks - 1, Math.floor(day / WEEK)), w0 = wk * WEEK, w1 = Math.min(P.total, w0 + WEEK);
    const frac = (s) => clamp((day - s.t0) / Math.max(1e-6, s.t1 - s.t0), 0, 1);
    const active = P.stages.filter((s) => day >= s.t0 && day < s.t1).map((s) => {
      const ph = s.phases.find((f) => day >= f.t0 && day < f.t1) || s.phases[s.phases.length - 1] || null;
      return { key: s.key, name: s.name, kind: s.kind, step: s.step, col: s.col, frac: frac(s), phase: ph ? ph.label : '', phaseId: ph ? ph.id : '', d0: s.d0, d1: s.d1 };
    });
    const done = P.stages.filter((s) => day >= s.t1).map((s) => s.key);
    const curing = P.stages.filter((s) => day >= s.t1 && day < s.release && s.wait === 'concrete').map((s) => ({ key: s.key, step: s.step, until: P.date(s.release) }));
    const next = P.stages.filter((s) => s.t0 > day).sort((a, b) => a.t0 - b.t0)[0] || null;
    const cost = P.stages.reduce((a, s) => a + s.costX * frac(s), 0);
    // savaitė: etapai, kurie persidengia su [w0, w1)
    const week = P.stages.map((s) => ({ s, ov: Math.max(0, Math.min(w1, s.t1) - Math.max(w0, s.t0)) })).filter((x) => x.ov > 1e-6).map(({ s, ov }) => {
      const share = ov / Math.max(1e-6, s.t1 - s.t0);
      return { key: s.key, name: s.name, step: s.step, kind: s.kind, col: s.col, days: ov, share, crew: s.crew, workers: s.workers, machines: s.machines, hours: s.hours * share,
        mats: s.mats.map((m) => ({ name: m.name, unit: m.unit, qty: m.need * share, total: m.need, code: m.code })) };
    });
    // pjūvyje rodoma konstrukcija: vėliausiai pradėtas vykstantis etapas su konstrukcija, kitaip – paskutinis baigtas
    const withL = (a) => a.filter((s) => s.layer).sort((x, y) => y.t0 - x.t0)[0];
    const cur = withL(P.stages.filter((s) => day >= s.t0 && day < s.t1)) || withL(P.stages.filter((s) => day >= s.t1));
    return { day, week: wk + 1, w0, w1, d0: P.date(w0), d1: P.date(Math.max(w0, w1 - 1)), date: P.date(day), active, done, curing, next: next ? { key: next.key, step: next.step, name: next.name, d0: next.d0, t0: next.t0 } : null,
      cost, share: P.cost > 0 ? cost / P.cost : 0, total: P.cost, crewWeek: week, hoursWeek: week.reduce((a, x) => a + x.hours, 0), layer: cur ? cur.layer : null, layerStage: cur ? cur.key : null, finished: day >= P.total - 1e-6 };
  }
  Object.assign(S, { progress, progressAt, layersAt, layerPlan });

  /* ---------- 3D: namas pagal dieną + pjūvio sluoksniai pagal įrengimo fazę ---------- */
  let E = null; // atidarytos eigos būsena
  const T3 = () => window.THREE;
  function nameIds() { const m = {}; Object.keys(S.MATS || {}).forEach((id) => { if (!(S.MATS[id].name in m)) m[S.MATS[id].name] = id; }); return m; }
  /** Pjūvio sluoksnių (parts3d/f-statyb-pjuvis.js grupė „statyb-pjuvis“) rodymas pagal dieną: dar neįrengti – slepiami, įrengiami – „kyla“. */
  function syncSection(v) {
    if (!E || !v || !v.scene) return;
    const T = T3(), g = v.scene.getObjectByName('statyb-pjuvis');
    if (!T || !g || !g.visible) return;
    const p = E.app.p, P = E.P, day = E.day;
    if (g.userData._eN !== g.children.length || g.userData._eRev !== P.rev || g.userData._e0 !== g.children[0]) { // pjūvis perkurtas – sluoksniai priskiriami fazėms iš naujo
      const ids = nameIds(), plans = {}, box = {};
      const planOf = (k) => plans[k] || (plans[k] = layerPlan(p, P, k));
      g.children.forEach((m) => {
        const u = m.userData.statyb;
        if (!u) return;
        let slot;
        if (u.kind === 'rafter') slot = 'truss';
        else if (u.kind === 'iwall' && !ids[u.name]) slot = /gipso karton|karkas|vata/i.test(u.name) ? 'gk' : /tink|glaist|daž/i.test(u.name) ? 'plaster' : 'walls'; // sienų rinkinio (P) pavadinimai
        else if (u.kind === 'iwall' || !S.KINDS[u.kind]) slot = slotOf(u.kind, ids[u.name], null, false);
        else { const row = planOf(u.kind).find((r) => r.name === u.name); slot = row ? row.slot : slotOf(u.kind, ids[u.name], null, false); }
        m.userData._eSlot = slot;
        const bb = new T.Box3().setFromObject(m);
        const b = box[slot] || (box[slot] = { y0: Infinity, y1: -Infinity });
        b.y0 = Math.min(b.y0, bb.min.y); b.y1 = Math.max(b.y1, bb.max.y);
      });
      g.userData._eN = g.children.length; g.userData._e0 = g.children[0]; g.userData._eRev = P.rev; g.userData._eBox = box; g.userData._ePl = {};
    }
    const box = g.userData._eBox, planes = g.userData._ePl;
    const clipM = (o, pl) => { // sluoksnio medžiaga bendra visiems – „kylančiam“ sluoksniui daroma sava kopija su kirpimo plokštuma
      if (pl) { if (!o.userData._eM) { o.userData._eM0 = o.material; o.userData._eM = o.material.clone(); } o.userData._eM.clippingPlanes = [pl]; o.material = o.userData._eM; } else if (o.userData._eM0 && o.material !== o.userData._eM0) o.material = o.userData._eM0;
    };
    g.children.forEach((m) => {
      const of = m.userData.statybOf, src = of || m, slot = src.userData._eSlot;
      if (!slot) return;
      const r = P.slots[slot] || { t0: P.total, t1: P.total }, u = src.userData.statyb || {};
      let vis = day >= r.t0 - 1e-6;
      if (vis && v.cutaway && (u.kind === 'roof' || u.kind === 'rafter')) vis = false; // vidaus darbų etape stogas nuimtas – ir pjūvyje
      m.visible = vis;
      if (!vis) return;
      if (r.rise && day < r.t1 - 1e-6 && box[slot] && isFinite(box[slot].y0)) {
        const f = clamp((day - r.t0) / Math.max(1e-6, r.t1 - r.t0), 0, 1), b = box[slot];
        const pl = planes[slot] || (planes[slot] = new T.Plane(new T.Vector3(0, -1, 0), 0));
        pl.constant = b.y0 + Math.max(0.02, f) * (b.y1 - b.y0);
        clipM(m, pl);
      } else clipM(m, null);
    });
    v.dirty = true;
  }
  function apply3d(force) {
    if (!E) return;
    const v = E.app.v3;
    if (!v || !v.setBuildAnim) return;
    v.setBuildAnim({ plan: E.P.plan, day: E.day, speed: E.playing ? E.rate : 0, total: E.P.total });
    if (v.statybSet) {
      const st = v._statyb, kind = E.at && E.at.layer;
      if (force || !st || !st.cut || (kind && st.kind !== kind)) v.statybSet({ cut: true, only: false, open: false, kind: kind || undefined });
      if (v._statyb) v._statyb.after = syncSection;
    }
    syncSection(v);
  }

  /* ---------- Skydelis 3D lange ---------- */
  const SPEEDS = [[2, 'lėtai'], [5, 'vidutiniškai'], [12, 'greitai']];
  const KIND_NAME = { wall: 'Išorinė siena', roof: 'Stogas', floor: 'Grindys ant grunto', slab: 'Perdanga', found: 'Pamatai', base: 'Rūsio siena' };
  function css() {
    if (document.getElementById('v3eiga-css')) return;
    const st = document.createElement('style'); st.id = 'v3eiga-css';
    st.textContent = `.v3eiga{position:absolute;inset:0;z-index:4;pointer-events:none;font-size:12.5px;color:var(--ink)}
.v3eiga>*{pointer-events:auto}
.ve-card{position:absolute;right:8px;top:52px;width:318px;max-height:calc(100% - 178px);overflow:auto;display:flex;flex-direction:column;gap:8px;padding:11px 12px;background:var(--card);border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.2)}
.ve-h{display:flex;align-items:center;justify-content:space-between;gap:8px}.ve-h b{font-size:14px}.ve-x{border:0;background:none;font-size:20px;line-height:1;cursor:pointer;color:var(--mut);padding:0 4px}
.ve-now{color:var(--mut)}.ve-now b{color:var(--ink);font-size:13.5px}
.ve-sec{border-top:1px solid var(--line);padding-top:7px}.ve-sec h4{margin:0 0 4px;font-size:12px;font-weight:600;color:var(--mut);text-transform:none}
.ve-st{display:flex;flex-direction:column;gap:4px}.ve-st div{display:flex;gap:6px;align-items:baseline;flex-wrap:wrap}.ve-st div b{white-space:nowrap}.ve-st i,.ve-l i{flex:none;width:10px;height:10px;border-radius:3px;border:1px solid rgba(0,0,0,.25);display:inline-block;align-self:center}
.ve-st span{color:var(--mut)}.ve-cost b{font-size:16px}.ve-cost progress{width:100%;height:8px;margin-top:3px}
.ve-t{width:100%;border-collapse:collapse}.ve-t td,.ve-t th{padding:2px 4px 2px 0;text-align:left;vertical-align:top;font-weight:400}.ve-t th{color:var(--mut);font-size:11.5px}.ve-t td.n,.ve-t th.n{text-align:right;white-space:nowrap}
.ve-l{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px}.ve-l li{display:flex;gap:6px;align-items:baseline}.ve-l li span{flex:1}.ve-l li em{font-style:normal;color:var(--mut);font-size:11.5px;white-space:nowrap}
.ve-l li.later{opacity:.5}.ve-l li.now span{font-weight:600}
.ve-m{color:var(--mut);font-size:11.5px;margin:0}.ve-card .lnk{border:0;background:none;color:var(--acc);cursor:pointer;padding:0;font:inherit;text-decoration:underline}
.ve-bar{position:absolute;left:8px;right:8px;bottom:8px;padding:9px 12px 10px;background:var(--card);border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.2);display:flex;flex-direction:column;gap:6px}
.ve-ctl{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.ve-ctl .btn{min-height:32px;padding:0 12px}.ve-ctl select{min-height:32px}.ve-ctl .ve-d{margin-left:auto;color:var(--mut);white-space:nowrap}.ve-ctl .ve-d b{color:var(--ink)}
.ve-g{position:relative;height:34px;border-radius:6px;background:var(--line)}.ve-g button{position:absolute;height:9px;border:0;border-radius:3px;padding:0;cursor:pointer;min-width:3px;opacity:.9}.ve-g button:hover,.ve-g button:focus-visible{opacity:1;outline:2px solid var(--acc)}
.ve-g .ve-p{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--acc);pointer-events:none}
.ve-bar input[type=range]{width:100%;margin:0}
.ve-steps{display:flex;gap:4px;overflow-x:auto;white-space:nowrap;padding-bottom:2px}.ve-steps .chip{flex:none}.ve-steps .chip{min-height:26px;padding:0 9px;font-size:12px;cursor:pointer;color:var(--ink)}.ve-steps .chip.on{border-color:var(--acc);background:var(--acc);color:#fff}.ve-steps .chip.done{opacity:.75}
@media (max-width:900px){.ve-card{width:260px}}`;
    document.head.appendChild(st);
  }
  /** Juosta (mini Gantt): etapai eilėmis taip, kad nepersidengtų. */
  function lanes(P) {
    const ends = [], out = [];
    P.stages.slice().sort((a, b) => a.t0 - b.t0).forEach((s) => { let i = ends.findIndex((e) => e <= s.t0 + 1e-6); if (i < 0) { i = ends.length; ends.push(0); } ends[i] = s.t1; out.push({ s, lane: i }); });
    return { rows: out, n: Math.max(1, ends.length) };
  }
  function barHtml() {
    const P = E.P, L = lanes(P), h = Math.min(9, Math.floor(30 / L.n) - 1);
    const seg = L.rows.map(({ s, lane }) => `<button type="button" data-ve="stage" data-key="${esc(s.key)}" style="left:${(s.t0 / P.total * 100).toFixed(2)}%;width:${((s.t1 - s.t0) / P.total * 100).toFixed(2)}%;top:${2 + lane * (h + 2)}px;height:${h}px;background:${s.col}" title="${esc(s.step + ': ' + s.name + ' · ' + s.d0 + ' – ' + s.d1)}" aria-label="${esc(s.step + ': ' + s.d0 + ' – ' + s.d1)}"></button>`).join('');
    const steps = P.stages.map((s) => `<button type="button" class="chip" data-ve="stage" data-key="${esc(s.key)}" title="${esc(s.name + ' · ' + s.d0 + ' – ' + s.d1)}">${esc(s.step)}</button>`).join('');
    return `<div class="ve-ctl"><button type="button" class="btn" data-ve="prev" title="Ankstesnis etapas" aria-label="Ankstesnis etapas">⏮</button><button type="button" class="btn pri" data-ve="play">Paleisti</button><button type="button" class="btn" data-ve="next" title="Kitas etapas" aria-label="Kitas etapas">⏭</button>
      <label>Greitis <select data-ve="speed" aria-label="Greitis">${SPEEDS.map(([v, n]) => `<option value="${v}"${v === E.speed ? ' selected' : ''}>${n}</option>`).join('')}</select></label><span class="ve-d" data-ve-d></span></div>
      <div class="ve-g" data-ve-g>${seg}<span class="ve-p" data-ve-p></span></div>
      <input type="range" min="0" max="${Math.ceil(P.total)}" step="1" value="${Math.round(E.day)}" data-ve="day" aria-label="Statybos diena">
      <div class="ve-steps" data-ve-steps>${steps}</div>`;
  }
  function cardHtml() {
    const P = E.P, A = E.at, p = E.app.p;
    let h = `<div class="ve-h"><b>Statybos eiga</b><button type="button" class="ve-x" data-ve="close" title="Uždaryti" aria-label="Uždaryti">×</button></div>
      <div class="ve-now"><b>${A.week} savaitė iš ${P.weeks}</b> · ${esc(A.d0)} – ${esc(A.d1)}</div>`;
    // kas vyksta
    h += '<div class="ve-sec ve-st" data-ve-act><h4>Kas vyksta</h4>';
    if (A.finished) h += '<div><span>Namas pastatytas – visi grafiko etapai baigti.</span></div>';
    else if (A.active.length) h += A.active.map((s) => `<div><i style="background:${s.col}"></i><b>${esc(s.step)}</b><span>${esc(s.phase || s.name)} · ${fn(s.frac * 100)} %</span></div>`).join('');
    else h += `<div><span>Darbai nevyksta – pertrauka pagal grafiką (sezonas arba technologinis laukimas).${A.next ? ' Toliau: ' + esc(A.next.step) + ' nuo ' + esc(A.next.d0) + '.' : ''}</span></div>`;
    A.curing.forEach((c) => { h += `<div><span>${esc(c.step)}: betonas kietėja iki ${esc(c.until)}.</span></div>`; });
    h += '</div>';
    // kokybės kontrolė (9 ratas): vykstančių etapų patikros
    if (S.qc) {
      const Q = S.qc(p), rows = Q ? A.active.map((s) => Q.stages.find((x) => x.key === s.key)).filter(Boolean) : [];
      if (rows.length) h += `<div class="ve-sec" data-ve-qc><h4>Kokybės kontrolė</h4>${rows.map((r) => `<div>${esc(r.step)}: atlikta ${r.done} iš ${r.n} patikrų</div>`).join('')}<button type="button" class="lnk" data-ve="qc">Atidaryti kontrolės sąrašą</button></div>`;
    }
    // kaina
    h += `<div class="ve-sec ve-cost"><h4>Kaina iki šiol</h4><b data-ve-cost>${esc(eur(A.cost))}</b> iš ${esc(eur(A.total))} (<span data-ve-share>${fn(A.share * 100)}</span> %)<progress max="1" value="${A.share.toFixed(4)}" data-ve-pr aria-label="Atliktų darbų dalis"></progress>
      <p class="ve-m">Atliktų darbų vertė pagal sąmatą, tolygiai per etapo trukmę${P.extra > 0 ? '; žiemos darbų priedai (' + esc(eur(P.extra)) + ') neįskaičiuoti' : ''}. Mokėjimų grafikas – skiltyje „Statyti“.</p></div>`;
    // brigada
    h += '<div class="ve-sec"><h4>Šios savaitės brigada</h4>';
    if (A.crewWeek.length) h += `<table class="ve-t"><thead><tr><th>Etapas</th><th class="n">Žm.</th><th class="n">Val.</th></tr></thead><tbody>${A.crewWeek.map((c) => `<tr><td>${esc(c.step)}${c.machines.length ? '<br><span class="ve-m">technika: ' + esc(c.machines.join(', ')) + '</span>' : ''}</td><td class="n">${c.crew != null ? fn(c.crew, 1) : c.workers != null ? fn(c.workers) : '—'}</td><td class="n">${fn(c.hours)}</td></tr>`).join('')}</tbody></table>`;
    else h += '<p class="ve-m">Šią savaitę darbų nėra.</p>';
    h += '</div>';
    // sluoksniai pjūvyje
    if (A.layer) {
      const rows = layersAt(p, P, A.layer, A.day);
      h += `<div class="ve-sec"><h4>Pjūvyje – sluoksniai: ${esc(KIND_NAME[A.layer] || A.layer)}</h4><ol class="ve-l">${rows.map((r) => `<li class="${r.state}"><i style="background:${r.col}"></i><span>${esc(r.name)}${r.t ? ' ' + fn(r.t, r.t % 1 ? 1 : 0) + ' mm' : ''}</span><em>${r.state === 'done' ? 'įrengta' : r.state === 'now' ? 'įrengiama dabar' : A.active.some((s) => s.key === r.stage) ? 'vėliau šiame etape' : 'vėliau: ' + esc(r.step || '—')}</em></li>`).join('')}</ol></div>`;
    }
    // medžiagos
    const mats = A.crewWeek.flatMap((c) => c.mats.map((m) => Object.assign({ step: c.step }, m))).filter((m) => m.qty > 1e-6);
    h += '<div class="ve-sec"><h4>Šios savaitės medžiagos</h4>';
    if (mats.length) {
      const row = (m) => `<tr><td>${esc(m.name)}</td><td class="n">${fn(m.qty, m.qty >= 100 || m.unit === 'vnt' ? 0 : 1)} ${esc(m.unit)}</td><td class="n ve-m">iš ${fn(m.total, m.total >= 100 || m.unit === 'vnt' ? 0 : 1)}</td></tr>`;
      h += `<table class="ve-t"><tbody>${mats.slice(0, 8).map(row).join('')}</tbody></table>`;
      if (mats.length > 8) h += `<details><summary>Dar ${mats.length - 8} medžiagos</summary><table class="ve-t"><tbody>${mats.slice(8).map(row).join('')}</tbody></table></details>`;
      h += '<p class="ve-m">Kiekis – etapo medžiagų dalis pagal savaitės darbo dienas (prielaida – tikslinama); visas sąrašas – skirtuke „Brigadai“.</p>';
    } else h += '<p class="ve-m">Šią savaitę medžiagų nereikia.</p>';
    h += '</div>';
    return h;
  }
  const cardSig = (A) => [A.week, A.active.map((s) => s.key + s.phaseId).join(','), A.curing.length, A.layer, A.finished, A.next && A.next.key, A.layer ? layersAt(E.app.p, E.P, A.layer, A.day).map((r) => r.state[0]).join('') : '', S.qc && A.active.length ? (S.qc(E.app.p) || {}).done : 0].join('|');
  function paint(full) {
    if (!E || !E.el) return;
    const P = E.P, A = (E.at = progressAt(P, E.day)), el = E.el;
    const card = el.querySelector('.ve-card'), sig = cardSig(A);
    if (full || sig !== E.sig) {
      E.sig = sig;
      const open = card.querySelector('details') && card.querySelector('details').open, sc = card.scrollTop;
      card.innerHTML = cardHtml();
      if (open && card.querySelector('details')) card.querySelector('details').open = true;
      card.scrollTop = sc;
      S.trDom(card);
    } else {
      const c = card.querySelector('[data-ve-cost]'), sh = card.querySelector('[data-ve-share]'), pr = card.querySelector('[data-ve-pr]');
      if (c) c.textContent = eur(A.cost); if (sh) sh.textContent = fn(A.share * 100); if (pr) pr.value = A.share;
      const act = card.querySelectorAll('[data-ve-act] div');
      A.active.forEach((s, i) => { const sp = act[i] && act[i].querySelector('span'); if (sp) sp.textContent = S.tr(s.phase || s.name) + ' · ' + fn(s.frac * 100) + ' %'; });
    }
    const d = el.querySelector('[data-ve-d]');
    if (d) { d.innerHTML = `<b>${esc(A.date)}</b> · ${esc(S.tr('darbo diena'))} ${Math.round(A.day)} / ${Math.round(P.total)}`; }
    const rng = el.querySelector('[data-ve="day"]'); if (rng && document.activeElement !== rng) rng.value = Math.round(E.day);
    const ph = el.querySelector('[data-ve-p]'); if (ph) ph.style.left = (E.day / P.total * 100).toFixed(2) + '%';
    const pb = el.querySelector('[data-ve="play"]'); if (pb) { const t = E.playing ? 'Sustabdyti' : A.finished ? 'Iš naujo' : 'Paleisti'; if (pb.dataset.t !== t) { pb.dataset.t = t; pb.textContent = S.tr(t); } }
    el.querySelectorAll('[data-ve-steps] .chip').forEach((b) => { const k = b.dataset.key; b.classList.toggle('on', A.active.some((s) => s.key === k)); b.classList.toggle('done', A.done.includes(k)); });
  }
  /** Juosta nedengia 2D plano langelio (EKRANO išdėstymas: planas – langelis 3D vaizdo kampe). */
  function place() {
    if (!E || !E.el) return;
    const host = E.el.parentNode, bar = E.el.querySelector('.ve-bar'), cv = document.getElementById('cv');
    if (!host || !bar) return;
    const h = host.getBoundingClientRect();
    let left = 8, right = 8;
    if (cv) {
      const c = cv.getBoundingClientRect();
      const over = c.width > 40 && c.height > 40 && c.width < h.width * 0.7 && c.bottom > h.bottom - 150 && c.top < h.bottom && c.right > h.left && c.left < h.right;
      if (over) { if (c.left - h.left < h.right - c.right) left = Math.round(c.right - h.left + 8); else right = Math.round(h.right - c.left + 8); }
    }
    const k = left + '|' + right;
    if (E.placed !== k) { E.placed = k; bar.style.left = left + 'px'; bar.style.right = right + 'px'; }
  }
  function setDay(day, opts) {
    if (!E) return null;
    E.day = clamp(+day || 0, 0, E.P.total);
    E.at = progressAt(E.P, E.day);
    apply3d(opts && opts.force);
    paint(opts && opts.force);
    return E.at;
  }
  function jump(dir) {
    const P = E.P, ts = P.stages.map((s) => s.t0).sort((a, b) => a - b);
    const t = dir > 0 ? ts.find((x) => x > E.day + 0.01) : ts.slice().reverse().find((x) => x < E.day - 0.01);
    setDay(t == null ? (dir > 0 ? P.total : 0) : t);
  }
  function tick() {
    if (!E) return;
    const app = E.app, p = app.p, now = performance.now(), dt = Math.min(1, (now - E.last) / 1000);
    E.last = now;
    if (!p || !S.isBuilder(p) || simBusy(p)) return close(); // paprasta versija ar pradėta statybų simuliacija – eiga uždaroma
    place();
    if (p !== E.p || E.P !== progress(p)) { const P = progress(p); if (!P) return close(); E.p = p; E.P = P; E.day = clamp(E.day, 0, P.total); E.el.querySelector('.ve-bar').innerHTML = barHtml(); S.trDom(E.el.querySelector('.ve-bar')); return setDay(E.day, { force: true }); }
    if (E.playing) {
      const idle = !E.at.active.length && !E.at.finished;
      E.rate = E.speed * (idle ? 6 : 1); // pertraukos (žiema, kietėjimas) prasukamos greičiau
      const d = E.day + dt * E.rate;
      if (d >= E.P.total) { E.playing = false; setDay(E.P.total); } else setDay(d);
    } else if (app.v3 && !app.v3.bAnim) apply3d(true); // kitas modulis išjungė animaciją (pvz. pakeistas žingsnis) – grąžinama
  }
  const simBusy = (p) => { const s = p && p.sim; return !!(s && s.status && s.status !== 'idle' && s.status !== 'done'); };
  function open(app, day) {
    app = app || N.App;
    if (!app || !app.p || !S.isBuilder || !S.isBuilder(app.p)) return false;
    if (E) { if (day != null) setDay(day); return true; }
    const toast = (m) => { if (app.toast) app.toast(S.tr(m)); };
    if (simBusy(app.p)) { toast('Vyksta statybų simuliacija (skiltis „Statyti“) – eiga rodoma ten.'); return false; }
    const host = document.getElementById('v3'), v = app.v3;
    if (!host || !v || !v.setBuildAnim) { toast('3D vaizdas dar neparuoštas.'); return false; }
    const P = progress(app.p);
    if (!P) { toast('Statybų grafiko duomenų nėra.'); return false; }
    const dl = document.getElementById('dlg'); if (dl && dl.open && dl.querySelector('.statyb')) dl.close('ok');
    css();
    const el = document.createElement('div');
    el.className = 'v3eiga builder-only'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Statybos eiga');
    el.innerHTML = '<div class="ve-card"></div><div class="ve-bar"></div>';
    host.appendChild(el);
    E = { app, p: app.p, P, el, day: 0, playing: false, speed: 5, rate: 5, last: performance.now(), sig: null, prev: v.statybState ? v.statybState() : null, view: v.viewState && v.mode !== 'walk' ? v.viewState() : null }; // kameros vaizdas grąžinamas uždarius (animacija namą perkadruoja)
    el.querySelector('.ve-bar').innerHTML = barHtml(); S.trDom(el.querySelector('.ve-bar'));
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ve]'); if (!b || !E) return;
      const k = b.dataset.ve;
      if (k === 'close') return close();
      if (k === 'play') return E.playing ? pause() : play();
      if (k === 'qc' && S.open) return S.open(E.app, 'qc');
      if (k === 'prev') return jump(-1);
      if (k === 'next') return jump(1);
      if (k === 'stage') { const s = E.P.stages.find((x) => x.key === b.dataset.key); if (s) { E.playing = false; setDay(s.rep); } }
    });
    el.addEventListener('input', (e) => { const b = e.target.closest('[data-ve="day"]'); if (b && E) { E.playing = false; setDay(+b.value); } });
    el.addEventListener('change', (e) => { const b = e.target.closest('[data-ve="speed"]'); if (b && E) E.speed = +b.value || 5; });
    place();
    setDay(day != null ? day : P.stages[0].t0, { force: true });
    E.timer = setInterval(tick, 200);
    return true;
  }
  function close() {
    if (!E) return;
    const X = E; E = null;
    clearInterval(X.timer);
    if (X.el && X.el.parentNode) X.el.parentNode.removeChild(X.el);
    const v = X.app.v3;
    if (v) {
      if (v._statyb) v._statyb.after = null;
      if (v.setBuildAnim) v.setBuildAnim(null);
      if (X.app.applyStage) { try { X.app.applyStage(); } catch (e) { if (N.reportError) N.reportError('statyb.eiga.close', e); } } else if (v.setStage) v.setStage(null);
      if (v.statybSet && X.prev) v.statybSet({ cut: !!X.prev.cut, only: !!X.prev.only, kind: X.prev.kind });
      if (X.view && v.goView && v.mode !== 'walk') { try { v.goView(X.view); } catch (e) { /* kameros grąžinimas neprivalomas */ } }
      v.dirty = true;
    }
  }
  function play() { if (!E) return; if (E.at && E.at.finished) E.day = 0; E.playing = true; E.last = performance.now(); setDay(E.day); }
  function pause() { if (!E) return; E.playing = false; setDay(E.day); }
  S.eiga = { open, close, play, pause, set: (d) => setDay(d), state: () => (E ? { open: true, day: E.day, playing: E.playing, speed: E.speed, total: E.P.total, at: E.at } : { open: false }) };
})();
