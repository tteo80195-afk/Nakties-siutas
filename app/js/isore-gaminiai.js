/* N.Isore.products / N.Isore.facade / N.Isore.roofs.setCover – išorės gaminiai (X / Išorė). Duomenys: data/isore/{fasadai,stogai-dangos,lauko-dangos}.json (→ isore-data.js).
   Gaminys (eilutė) → N.MAT įrašas (tingiai, pagal poreikį; dyn:true – kad nepatektų į senuosius sąrašus), kurio kaina = bazinis kainyno kodas × daugiklis:
     fasadas – FAS-xx (tinkas: FAS-01 komplekso kaina, kurioje keičiamas tik apdailos sluoksnis), stogas – STD-xx, lauko danga – DNG-xx / TER-xx.
   Kaina = gaminio medžiaga + įrengimas; kur įrengimo kainos šaltinio nėra – bazinio kodo darbas (price.assumed = true → „prielaida – tikslinama“).
   API (be UI; skydelis jungiamas vėliau):
     products.rows(kind) / products.get(rowId) / products.price(rowId) → {total, code, mult, assumed, basis}
     products.ensure(rowId, colorIdx) → N.MAT id (registruoja)
     facade.zoneList(p) / facade.setZone(p, zone, ref, opts) – zone: main | upper | accent | plinth | wall:<raktas>; ref – N.MAT id arba gaminio id
     delta.form / delta.cover / delta.zone (p, …) → { ok, delta € } – kainos pokytis prieš pritaikant (klonas + N.estimate)
     products.ready(kind) → Promise (duomenys kraunami tingiai); products.restore(p) → Promise: atkuria išsaugoto projekto iso:… medžiagas (kviesti po projekto įkėlimo)
     roofs.setCover(p, ref, opts) – tikrina dangos nuolydžio ribas (N.Core.facade.coverOk); netinkamai dangai grąžina { ok:false, reason, suggest } */
(function () {
  const N = (window.N = window.N || {});
  const I = (N.Isore = N.Isore || {});
  const D = () => N.ISORE_DATA || {};
  const SETS = { facade: () => (D().fasadai || {}).rows || [], roof: () => (D().stogaiDangos || {}).rows || [], outdoor: () => (D().laukoDangos || {}).rows || [] };
  const BASE = {
    facade: { plaster: 'FAS-01', wood: 'FAS-02', thermowood: 'FAS-08', clinker: 'FAS-03', 'fibre-cement': 'FAS-04', stone: 'FAS-07', metal: 'FAS-04', hpl: 'FAS-04' },
    roof: { concrete: 'STD-01', ceramic: 'STD-02', 'standing-seam': 'STD-03', profile: 'STD-04', 'metal-tile': 'STD-12', 'bitumen-shingle': 'STD-11', 'fibre-cement': 'STD-13', membrane: 'STD-06', green: 'STD-07' },
    outdoor: { paver: 'DNG-01', 'stone-paver': 'DNG-03', slab: 'DNG-01', tile: 'DNG-01', 'deck-wood': 'TER-01', 'deck-composite': 'TER-03', gravel: 'DNG-04', grid: 'DNG-04', edge: 'DNG-05' },
  };
  const GROUP = { facade: 'facade', roof: 'roof', outdoor: 'out' };
  // spalva, kai gaminio eilutėje hex nėra (neutrali, pažymima colorAssumed – ne gamintojo spalva)
  const NEUTRAL = { facade: '#c9c3b8', roof: '#6d6a66', outdoor: '#a8a49c' };
  const kindOf = (id) => (/^ISO-FAS-/.test(id) ? 'facade' : /^ISO-STG-/.test(id) ? 'roof' : /^ISO-LAU-/.test(id) ? 'outdoor' : null);
  const all = () => ['facade', 'roof', 'outdoor'].reduce((a, k) => a.concat(SETS[k]().map((r) => ({ set: k, row: r }))), []);
  const rows = (kind) => SETS[kind]();
  const get = (id) => { const k = kindOf(id); return k ? (SETS[k]().find((r) => r.id === id) || null) : null; };
  const PB = () => (N.Core && N.Core.PriceBook) || null;
  const MK = () => { const pb = PB(); return pb && pb.market ? pb.market.price : 1; }; // 2026-12-20: rinka +10 % – PriceBook kainos jau × 1,1; gaminio (parduotuvės) kaina lyginama su lapo kaina, todėl dalijame, o sąmatos eilutė (mult × PriceBook) vėl gauna × 1,1
  const unitT = (code) => { const pb = PB(); const u = pb && pb.get(code) ? pb.unit(code, 1) : null; return u ? u.t / MK() : null; };
  const labour = (code) => { const pb = PB(), g = pb && pb.get(code); return g ? g.d / MK() : null; };

  /* ---------- Tikras tekstūros mastelis (X / Išorė): gaminio matmenys → 3D rašto dydis ----------
     Klinkeris: m.tile (cm) = plytos ilgis → plytų raštas tikro dydžio (a-pbr.js 'brick'); lentos: boardMM (plotis); tinkas: grūdelio dydis → procWorldMM;
     akmens plytelės ir plokštės: patternOf {type:'tiles'|'panels', w, h, joint}. Kabliukai papildo N.Core.materials (core/materials.js) tik gaminiams (m.iso), kuriems įrašo nėra. */
  const mmOf = (v) => { const m = String(v == null ? '' : v).match(/(\d+(?:[.,]\d+)?)/); return m ? +m[1].replace(',', '.') : null; };
  const fmtOf = (s) => { const m = String(s || '').match(/(\d{2,4})\s*[x×]\s*(\d{2,4})/); return m ? [+m[1], +m[2]] : null; };
  function realScale(r) {
    const o = {}, d = r.dims || {};
    if (r.kind === 'clinker') { const f = fmtOf(d.formatas || d.formatas_mm); if (f && f[0] >= 100 && f[0] <= 400) o.tile = Math.round(f[0] / 10); }
    return o;
  }
  function boardW(r) { const d = r.dims || {}; return ['wood', 'thermowood', 'fibre-cement'].includes(r.kind) ? mmOf(d.plotis_mm) : null; }
  function grainMM(r) { const g = (r.dims || {}).grudelis_mm; return r.kind === 'plaster' ? (Array.isArray(g) ? g[Math.min(1, g.length - 1)] : mmOf(g)) : null; }
  function patternFor(r) {
    const d = r.dims || {};
    if (r.kind === 'stone') { const f = fmtOf(d.formatas_mm); return f ? { type: 'tiles', w: Math.max(f[0], f[1]), h: Math.min(f[0], f[1]), joint: 3 } : null; }
    if (r.kind === 'hpl') { const f = fmtOf(Array.isArray(d.formatai_mm) ? d.formatai_mm[0] : d.formatai_mm); return f ? { type: 'panels', w: f[0], h: f[1], joint: 8 } : null; }
    if (r.kind === 'fibre-cement') { const w = mmOf(d.plotis_mm), L = mmOf(d.ilgis_mm); return w && L ? { type: 'panels', w: Math.min(L, 3600), h: w, joint: 3 } : null; }
    return null;
  }
  (function patchHooks() {
    const M = N.Core && N.Core.materials;
    if (!M || M.__iso) return;
    M.__iso = true;
    const rowOf = (m) => (m && m.iso ? get(m.iso) : null);
    const wrap = (fn, f) => { const o = M[fn]; M[fn] = function (m) { const r = typeof o === 'function' ? o.apply(this, arguments) : undefined; if (r) return r; const row = rowOf(m); const v = row ? f(row, m) : undefined; return v == null ? r : v; }; };
    wrap('boardMM', (r) => boardW(r) || undefined);
    wrap('procWorldMM', (r) => { const g = grainMM(r); return g ? Math.round(g * 220) : undefined; }); // 220 grūdelių langelių vienam pasaulio ilgiui (a-pbr.js plaster)
    wrap('patternOf', (r) => patternFor(r) || undefined);
    wrap('keyExtra', (r) => { const b = boardW(r), g = grainMM(r), pt = patternFor(r); return (b ? 'b' + b : '') + (g ? 'g' + g : '') + (pt ? 'p' + pt.w + 'x' + pt.h : ''); });
  })();

  /** Gaminio vieneto kaina ir daugiklis bazinio kodo atžvilgiu. null – jei kainos nėra. */
  function price(rowId) {
    const r = get(rowId), k = kindOf(rowId);
    if (!r || !k) return null;
    const code = BASE[k][r.kind];
    const baseT = code ? unitT(code) : null;
    const P = r.price || {};
    if (!code || !baseT || P.material == null) return null;
    let assumed = !P.verified, basis, total;
    const hasInstall = P.install != null;
    const inst = hasInstall ? P.install : labour(code);
    if (!hasInstall) assumed = true;
    if (k === 'outdoor' && r.kind !== 'edge') total = P.material + (inst == null ? 0 : inst); // pagrindą (DNG-02) skaičiuoja core/site.js atskirai
    else total = P.material + (inst == null ? 0 : inst);
    basis = 'medžiaga ' + P.material + (hasInstall ? ' + įrengimas ' + P.install : ' + bazinio kodo darbas ' + (inst == null ? 0 : inst) + ' (prielaida)') + ' €';
    let sys = total;
    if (k === 'facade' && r.kind === 'plaster') { // FAS-01 apima šiltinimą: keičiame tik apdailos sluoksnį (FAS-10 – dekoratyvinis tinkas)
      const fin = unitT('FAS-10') != null ? unitT('FAS-10') : 23;
      sys = baseT - fin + total; basis += '; sistema = FAS-01 − apdaila ' + fin + ' + gaminys';
    }
    return { total: Math.round(sys * 100) / 100, product: Math.round(total * 100) / 100, code, mult: sys / baseT, assumed, basis };
  }
  const slug = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);
  const FLATS = { membrane: 1, green: 1 };
  /** Registruoja gaminį (ir spalvą) kaip N.MAT įrašą; grąžina id arba null (be kainos). */
  function ensure(rowId, colorIdx) {
    const r = get(rowId), k = kindOf(rowId), pr = price(rowId);
    if (!r || !pr || !N.MAT) return null;
    const cols = (r.colors || []);
    const ci = colorIdx != null && cols[colorIdx] ? colorIdx : Math.max(0, cols.findIndex((c) => c.hex));
    const c = cols[ci] || null;
    const id = 'iso:' + rowId.replace(/^ISO-/, '').toLowerCase() + (c ? ':' + slug(c.name) : '');
    if (N.MAT[id]) { N.MAT[id].mult = pr.mult; return id; } // kaina atnaujinama (kainynas galėjo pasikeisti)
    const name = (r.maker && !/nenurodytas/.test(r.maker) ? r.maker + ' ' : '') + (r.series || r.name) + (c ? ' – ' + c.name : '');
    N.MAT[id] = Object.assign({ id, group: GROUP[k], name, short: name.length > 34 ? name.slice(0, 33) + '…' : name, tex: r.render.tex, color: (c && c.hex) || NEUTRAL[k], price: pr.code, mult: pr.mult, flat: !!FLATS[r.kind], dyn: true, iso: rowId, colorAssumed: !(c && c.hex), priceAssumed: pr.assumed }, realScale(r));
    return id;
  }
  const resolve = (ref) => (ref && N.MAT && N.MAT[ref] ? ref : kindOf(String(ref || '')) ? ensure(ref) : null);

  /* ---------- Fasadas ---------- */
  const ZONES = { main: 'facade', upper: 'upper', accent: 'accent', plinth: 'plinthMat' };
  function zoneList(p) {
    const ex = p.exterior || {};
    const Z = (N.Core && N.Core.facade && N.Core.facade.zones) ? N.Core.facade.zones(p) : null;
    const out = Object.keys(ZONES).map((z) => ({ zone: z, mat: ex[ZONES[z]] || null, area: null }));
    if (Z && Z.byRole) out.forEach((o) => { o.area = (Z.byRole[o.zone === 'main' ? 'main' : o.zone] || {}).area || null; });
    return out;
  }
  function setZone(p, zone, ref, opts) {
    opts = opts || {};
    const id = ref == null ? null : resolve(ref);
    if (ref != null && !id) return { ok: false, why: 'nežinoma medžiaga / gaminys: ' + ref };
    p.exterior = p.exterior || {};
    if (/^wall:/.test(zone)) {
      const key = zone.slice(5);
      p.wallProps = p.wallProps || {};
      const w = (p.wallProps[key] = p.wallProps[key] || {});
      if (id) w.fac = id; else delete w.fac;
    } else if (/^level:\d+$/.test(zone)) {
      const li = zone.slice(6), lv = (p.exterior.levels = p.exterior.levels || {});
      if (id) lv[li] = id; else delete lv[li];
      if (!Object.keys(lv).length) delete p.exterior.levels;
    } else if (ZONES[zone]) {
      if (id) p.exterior[ZONES[zone]] = id; else delete p.exterior[ZONES[zone]];
      if (zone === 'accent' && id && opts.accentOn) p.exterior.accentOn = opts.accentOn;
      if (zone === 'plinth' && id && opts.plinthH) p.exterior.plinthH = opts.plinthH;
    } else return { ok: false, why: 'nežinoma zona: ' + zone };
    p._rev = (p._rev || 0) + 1;
    if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p);
    return { ok: true, mat: id };
  }
  I.facade = { zoneList, setZone };

  /* ---------- Stogo danga ---------- */
  function setCover(p, ref, opts) {
    opts = opts || {};
    const id = resolve(ref);
    if (!id) return { ok: false, reason: 'nežinoma danga: ' + ref };
    const R = opts.roofId && opts.roofId !== 'main' ? (p.roofs || []).find((x) => x.id === opts.roofId) : p.roof;
    if (!R) return { ok: false, reason: 'stogo nėra' };
    const F = N.Core && N.Core.facade, chk = F && F.coverOk ? F.coverOk(p, id, R) : { ok: true };
    if (!chk.ok && !opts.force) return { ok: false, reason: chk.reason, pitch: chk.pitch, min: chk.min, max: chk.max, suggest: F && F.suggestCover ? F.suggestCover(p, R, id) : null };
    R.cover = id;
    p._rev = (p._rev || 0) + 1;
    if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p);
    return { ok: true, cover: id, pitch: chk.pitch };
  }
  I.roofs = Object.assign(I.roofs || {}, { setCover });

  /* ---------- Kainos pokytis iš anksto (klonas + N.estimate; tas pats skaičius, kaip pritaikius) ---------- */
  let seq = 0;
  function delta(p, fn) {
    const q = N.clone(p); q._rev = (p._rev || 0) + 700000 + ++seq;
    const base = N.estimate(p).total;
    const r = fn(q);
    if (r && r.ok === false) return { ok: false, why: r.why || r.reason, delta: null };
    q._rev = (q._rev || 0) + 1;
    return { ok: true, delta: Math.round((N.estimate(q).total - base) * 100) / 100 };
  }
  I.delta = {
    form: (p, formId, opts) => delta(p, (q) => I.roofs.applyForm(q, formId, opts)),
    cover: (p, ref, opts) => delta(p, (q) => setCover(q, ref, opts)),
    zone: (p, zone, ref, opts) => delta(p, (q) => setZone(q, zone, ref, opts)),
    fn: (p, fn) => delta(p, fn), // bet koks pakeitimas: fn(klonas) → { ok } – kainos pokytis prieš taikant
  };
  /* ---------- Turėklai (3D stilius + gaminių duomenys; kaina į sąmatą – K) ---------- */
  const RAIL_STYLE = { glass: ['rail-glass'], steel: ['rail-steel', 'rail-inox'], wood: ['rail-wood', 'rail-composite'], cable: ['rail-inox'] };
  I.railings = {
    styles: () => Object.keys(RAIL_STYLE),
    rows: () => (D().turekliai || {}).rows || [],
    /** Orientacinė kaina €/m pagal stilių (mediana iš duomenų eilučių su €/m ir šaltiniu; null jei duomenų nėra). */
    medianPerM(style) {
      const kinds = RAIL_STYLE[style] || [];
      const v = this.rows().filter((r) => kinds.includes(r.kind) && /€\/m(?!²)/.test((r.price || {}).unit || '') && (r.price.installed || r.price.material)).map((r) => r.price.installed || r.price.material).sort((a, b) => a - b);
      return v.length ? v[Math.floor(v.length / 2)] : null;
    },
    /** 3D stilius (c-roof.js drawRailStyle): p.exterior.railing / railColor. style=null – grąžina į stiklą. */
    setStyle(p, style, color) {
      if (style && !RAIL_STYLE[style]) return { ok: false, why: 'nežinomas turėklo stilius: ' + style };
      p.exterior = p.exterior || {};
      if (!style || style === 'glass') delete p.exterior.railing; else p.exterior.railing = style;
      if (color) p.exterior.railColor = color; else delete p.exterior.railColor;
      p._rev = (p._rev || 0) + 1;
      if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p);
      return { ok: true, style: style || 'glass' };
    },
  };

  /** Duomenys kraunami tingiai (isore-data/*.js): ready('facade'|'roof'|'outdoor'|…) → Promise, po kurio products.* grąžina eilutes. */
  const ready = (kind) => (I.load ? I.load(kind == null ? ['facade', 'roof', 'outdoor'] : kind) : Promise.resolve(N.ISORE_DATA));
  /** Atkuria išsaugoto projekto „iso:…“ medžiagas (N.MAT įrašai gyvena tik sesijoje). Kviesti po projekto įkėlimo / atšaukimo. Promise → registruotų skaičius. */
  function restore(p) {
    const ids = Array.from(new Set((JSON.stringify(p || {}).match(/iso:[a-z0-9-]+(?::[a-z0-9-]+)?/g) || [])));
    const need = ids.filter((id) => !(N.MAT && N.MAT[id]));
    if (!need.length) return Promise.resolve(0);
    const kinds = {}; need.forEach((id) => { const m = /^iso:(fas|stg|lau)-/.exec(id); if (m) kinds[{ fas: 'facade', stg: 'roof', lau: 'outdoor' }[m[1]]] = 1; });
    return ready(Object.keys(kinds)).then(() => {
      let n = 0;
      const byId = {}; all().forEach((x) => { byId[x.row.id.toLowerCase()] = x.row; });
      need.forEach((id) => {
        const parts = id.split(':'), row = byId[('iso-' + parts[1])];
        if (!row) return;
        const ci = parts[2] ? (row.colors || []).findIndex((c) => slug(c.name) === parts[2]) : null;
        if (ensure(row.id, ci != null && ci >= 0 ? ci : null) === id) n++;
      });
      return n;
    });
  }
  I.products = { rows, get, all, price, ensure, resolve, kindOf, BASE, ready, restore };
})();
