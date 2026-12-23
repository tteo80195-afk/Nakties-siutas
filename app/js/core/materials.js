/* ARCHITEKTURA-v2 d dalis, E7 (agentas MM). Medžiagų sistema: N.Core.materials.
   Viena medžiaga = vienas įrašas (data/materials/*.json → core/materials-data.js, node tools/materials-gen.js): vaizdas (PBR rinkinys,
   tikras mastelis mm, raštas, atspalvis) ir statyba (kainų lentelės kodas × daugiklis, λ, tankis, degumo klasė, kompleksiškumas).
   Kaina už m² niekada nesaugoma: pricePerM2 = PriceBook (m + d) × mult, todėl pasikeitus kainų lentelei pasikeičia visur.

   Duomenys ir paieška:   all(), get(id), ofLegacy(N.MAT id), legacyOf(id), forSlot(slot, opts), slots(), roles(kind), coverage()
   Vaizdas (3D, renderis): pbr(id) → {tex, set, realSizeMM, repeatMM, pattern, tint, color, rotate, lod, license};
                           atvaizdavimo kabliukai (parts3d/a-core.js, a-pbr.js, a-scan.js) gauna N.MAT objektą:
                           tileMM(mat), boardMM(mat), jointMM(mat), herringMM(mat), scanOf(mat), keyExtra(mat)
   Statyba ir kaina:       build(id), pricePerM2(id, {thicknessMM}), priceLines(id, plotas m², {thicknessMM, basis}),
                           layers(asm), assemblyFacts({asm, finish}), checkAssembly(asm, {finish}) – plonas N.Core.Rules.check('assembly')
                           kvietimas; taisyklė R-MAT-COMPLEX-INSUL (data/rules/materials), „Pataisyti“ – Rules.fixes['mat.splitComplex']
   Paletės:                palettes(kind), palette(id), paletteForStyle(key), paletteForPack(id), resolve(palId, role),
                           styleOf(palId) (N.STYLES pavidalu), packOf(palId) (data/styles pavidalu)
   Moduliams:              facade.*  – fasado zonoms (agentas MC, core/facade.js): zones, zoneSlot, options, finish, palette
                           product.* – produktų lizdams (agentas MA, core/products.js): options, finish, defaults
   Įkeliama prieš model.js; N.MAT ir N.PRICES skaitomi tik kvietimo metu. */
(function () {
  const N = (window.N = window.N || {});
  const C = (N.Core = N.Core || {});
  const D = C.MATERIALS_DATA || { sets: {}, slots: { slots: [], roles: { exterior: {}, interior: {} } }, materials: [], palettes: [], rules: [] };

  /* ================= Rodyklės ================= */
  const byId = new Map(), byLegacy = new Map(), byLayer = new Map(), bySlot = new Map();
  for (const r of D.materials) {
    byId.set(r.id, r);
    if (r.legacyId) byLegacy.set(r.legacyId, r);
    if (r.layerKey) byLayer.set(r.layerKey, r);
    for (const s of r.slots) { if (!bySlot.has(s)) bySlot.set(s, []); bySlot.get(s).push(r); }
  }
  const palById = new Map(D.palettes.map((p) => [p.id, p]));
  const DEFAULT_SET = {};
  for (const [id, s] of Object.entries(D.sets)) for (const t of s.defaultFor || []) DEFAULT_SET[t] = id;
  const recOf = (x) => (x == null ? null : typeof x === 'string' ? byId.get(x) || byLegacy.get(x) || null : x.id && byId.get(x.id) === x ? x : null);
  /** Įrašas N.MAT objektui (atvaizdavimo kabliukams). Jei objektas pakeistas (kitas tex), įrašas netaikomas – lieka senas elgesys. */
  const recOfMat = (m) => {
    if (!m || !m.id) return null;
    const r = byLegacy.get(m.id) || byId.get(m.id) || tinted(m.id);
    return r && r.pbr.tex === m.tex ? r : null;
  };
  /* --- atspalvis (dažų spalvų paletė, savas HEX): „<N.MAT id>~rrggbb“ – ta pati medžiaga ir kaina, kita spalva --- */
  const TINT = /^(.+)~([0-9a-f]{6})$/;
  const JOINT = /^(.+)\^([0-9a-f]{6})$/; // siūlių spalva: „<N.MAT id>^rrggbb“ – ta pati plytelė ir kaina, kita siūlių (glaisto) spalva
  const PAINTS = D.paints || [];
  const paintByHex = new Map(PAINTS.map((c) => [c.hex, c]));
  /** Atspalvio įrašas (kuriamas pagal poreikį, į all() nepatenka): bazės kopija su kita spalva. */
  function tinted(legacyId) {
    const j = JOINT.exec(String(legacyId || ''));
    if (j) {
      if (byLegacy.has(legacyId)) return byLegacy.get(legacyId);
      const b = byLegacy.get(j[1]) || tinted(j[1]);
      if (!b) return null;
      const r = Object.assign(JSON.parse(JSON.stringify(b)), { id: b.id + '^' + j[2], legacyId, jointColor: '#' + j[2], generated: true });
      r.name = b.name + ' – siūlės #' + j[2].toUpperCase(); delete r.sample;
      byLegacy.set(legacyId, r); byId.set(r.id, r);
      return r;
    }
    const m = TINT.exec(String(legacyId || ''));
    if (!m) return null;
    if (byLegacy.has(legacyId)) return byLegacy.get(legacyId);
    const b = byLegacy.get(m[1]);
    if (!b) return null;
    const c = paintByHex.get('#' + m[2]);
    const r = Object.assign(JSON.parse(JSON.stringify(b)), { id: b.id + '~' + m[2], legacyId, color: '#' + m[2], tint: true, tintOf: b.id, generated: true });
    r.name = b.name + ' – ' + (c ? c.name + ' (' + c.ref + ')' : '#' + m[2]);
    delete r.sample;
    byLegacy.set(legacyId, r); byId.set(r.id, r);
    return r;
  }
  /** Atspalvio id N.MAT bazei (be ankstesnio atspalvio): tintId('paint-white', '#D8E2DC') → 'paint-white~d8e2dc'. */
  const tintBase = (legacyId) => { const j = JOINT.exec(String(legacyId || '')); if (j) return tintBase(j[1]); const m = TINT.exec(String(legacyId || '')); return m ? m[1] : legacyId; };
  const tintId = (legacyId, hex) => { const h = String(hex || '').toLowerCase().replace(/^#/, ''); return /^[0-9a-f]{6}$/.test(h) ? tintBase(legacyId) + '~' + h : null; };

  /* ================= Paieška ================= */
  const all = () => D.materials;
  const get = (id) => byId.get(id) || null;
  const ofLegacy = (legacyId) => byLegacy.get(legacyId) || tinted(legacyId) || null;
  const legacyOf = (id) => { const r = recOf(id); return r ? r.legacyId : null; };
  const slotList = () => D.slots.slots.map((s) => ({ id: s.id, name: s.name, nameEn: s.nameEn, ext: !!s.ext }));
  const roles = (kind) => Object.assign({}, (D.slots.roles || {})[kind] || {});
  /** Lizdo medžiagos. opts.samples – tik pavyzdinės ir rankinės (be sugeneruotų iš N.MAT); opts.group – N.MAT grupė;
      opts.visual (numatyta true) – be nevizualinių sluoksnių medžiagų. */
  function forSlot(slot, opts = {}) {
    let L = bySlot.get(slot) || [];
    if (opts.samples) L = L.filter((r) => !r.generated);
    if (opts.group) L = L.filter((r) => r.group === opts.group || (!r.group && r.legacyId && N.MAT && N.MAT[r.legacyId] && N.MAT[r.legacyId].group === opts.group));
    if (opts.visual !== false) L = L.filter((r) => r.visual !== false);
    return L.slice();
  }
  /** Aprėptis: kiekvienas N.MAT id turi lygiai vieną įrašą (legacyId). */
  function coverage() {
    const ids = N.MAT ? Object.keys(N.MAT) : [];
    const missing = ids.filter((id) => !ofLegacy(id));
    const extra = [...byLegacy.keys()].filter((id) => (!N.MAT || !N.MAT[id]) && !TINT.test(id) && !JOINT.test(id));
    return { total: ids.length, matched: ids.length - missing.length, missing, extra };
  }

  /* ================= Vaizdas ================= */
  /** Efektyvus skenuotos tekstūros pakartojimas mm [u, v]: fit 'pattern' – lentų skaičius tekstūroje × lentos plotis. */
  function repeatMM(r) {
    const S = r.pbr.set && D.sets[r.pbr.set];
    if (!S) return null;
    if (S.tiles) {
      // plytelės sudedamos tekstūroje tinkleliu (a-core.js tileGrid, 4 išilgai trumpesnės kraštinės): pakartojimas = tinklelis × plytelė
      const t = tileOfRec(r);
      if (!t) return null;
      const a = Math.min(t[0], t[1]), g = [Math.max(1, Math.round((4 * a) / t[0])), Math.max(1, Math.round((4 * a) / t[1]))];
      return [g[0] * t[0], g[1] * t[1]];
    }
    const bw = boardOfRec(r);
    if (r.pbr.fit === 'pattern' && S.strips && bw) return [S.strips * bw, S.strips * bw];
    return S.realSize ? S.realSize.slice() : null;
  }
  const boardOfRec = (r) => (r && r.pattern && (r.pattern.type === 'boards' || r.pattern.type === 'siding') && r.pattern.w) || 0;
  const tileOfRec = (r) => (r && r.pattern && r.pattern.type === 'tiles' && r.pattern.w && r.pattern.h && (r.pbr.tex === 'tile' || r.pbr.tex === 'marble') ? [r.pattern.w, r.pattern.h] : null);
  /** PBR informacija: rinkinys, tikras mastelis mm, raštas, atspalvis, licencija. */
  function pbr(id) {
    const r = recOf(id);
    if (!r) return null;
    const S = r.pbr.set ? D.sets[r.pbr.set] : null;
    return {
      id: r.id, tex: r.pbr.tex, set: r.pbr.set, realSizeMM: r.pbr.realSize ? r.pbr.realSize.slice() : null, repeatMM: repeatMM(r), fit: r.pbr.fit,
      rotate: !!r.pbr.rotate, pattern: r.pattern ? Object.assign({}, r.pattern) : null, tint: r.tint, color: r.color, lod: Object.assign({}, r.pbr.lod),
      fallback: r.pbr.fallback, files: S ? ['color', 'normal', 'rough'].map((k) => 'assets/pbr/' + r.pbr.set + '_' + k + '.jpg') : [],
      license: r.source.license, sourceUrl: r.source.url || (S && S.url) || null, hatch: r.hatch,
    };
  }
  /* --- atvaizdavimo kabliukai (gauna N.MAT objektą; nežinomam – undefined / 0, tada lieka senas elgesys) --- */
  /** Plytelės dydis mm [u, v] iš medžiagos rašto (parts3d/a-core.js tileDims). */
  const tileMM = (m) => tileOfRec(recOfMat(m)) || undefined;
  /** Lentos / dailylentės plotis mm (a-pbr.js pbrSpec, a-scan.js) arba 0. */
  const boardMM = (m) => boardOfRec(recOfMat(m));
  /** Plytelių siūlė mm iš rašto (a-pbr.js tiles, a-scan.js scanTiles) arba undefined. */
  const isTileTex = (m) => !!m && (m.tex === 'tile' || m.tex === 'marble');
  const jointMM = (m) => {
    if (isTileTex(m) && m.tileJoint != null) return +m.tileJoint; // produkto konfigūracija (kaip tileWH) – pirmenybė prieš raštą
    const r = recOfMat(m);
    return tileOfRec(r) && r.pattern.joint != null ? r.pattern.joint : undefined;
  };
  /** Eglutės lenta [plotis, ilgis] mm (a-pbr.js herring) arba undefined. */
  const herringOfRec = (r) => (r && r.pattern && r.pattern.type === 'herringbone' && r.pattern.w && r.pattern.h && r.pbr.tex === 'herring' ? [r.pattern.w, r.pattern.h] : null);
  const herringMM = (m) => herringOfRec(recOfMat(m)) || undefined;
  /** Medžiagos raštas (kopija) atvaizdavimui (a-pbr.js: skalūnas, plokštės, falcai) arba undefined. */
  const patternOf = (m) => { const r = recOfMat(m); return r && r.pattern ? Object.assign({}, r.pattern) : undefined; };
  /** Procedūrinės tekstūros pakartojimas mm (pbr.realSize, kai skenuoto rinkinio nėra) arba undefined. */
  const procWorldMM = (m) => { const r = recOfMat(m); return r && !r.pbr.set && r.pbr.realSize ? r.pbr.realSize[0] : undefined; };
  /** Skenuotas rinkinys: undefined – įrašo nėra (a-scan.js SCAN_PBR), null – tik procedūrinė, {set, tiles} arba {set, wx, wy, rot} (m). */
  function scanOf(m) {
    const r = recOfMat(m);
    if (!r) return undefined;
    const S = r.pbr.set && D.sets[r.pbr.set];
    if (!S) return null;
    if (S.tiles) return { set: r.pbr.set, tiles: true };
    const rp = repeatMM(r);
    return rp ? { set: r.pbr.set, wx: rp[0] / 1000, wy: rp[1] / 1000, rot: !!r.pbr.rotate } : null;
  }
  /** Tekstūrų podėlio rakto priedas (a-core.js tileKey): lentos plotis ir rinkinys, jei jis kitoks nei numatytasis pagal tex. */
  function keyExtra(m) {
    const jm = isTileTex(m) ? jointMM(m) : undefined;
    const j = jm != null && jm !== (m.tex === 'marble' ? 2 : 3) ? 'j' + jm : '';
    const r = recOfMat(m);
    if (!r) return j;
    const bw = boardOfRec(r), hb = herringOfRec(r), P = r.pattern, tx = r.pbr.tex;
    const pt = P && (tx === 'stone' || tx === 'panel') && (P.type === 'tiles' || P.type === 'panels') && P.w && P.h ? 'p' + P.w + 'x' + P.h + 'j' + (P.joint != null ? P.joint : 3) : '';
    const sm = P && tx === 'seam' && P.type === 'seam' && P.w && P.w !== 500 ? 's' + P.w : '';
    const pw = procWorldMM(m) ? 'r' + procWorldMM(m) : '';
    return (bw ? 'b' + bw : '') + (hb ? 'h' + hb[0] + 'x' + hb[1] : '') + j + pt + sm + pw + (r.pbr.set !== (DEFAULT_SET[r.pbr.tex] || null) ? '@' + (r.pbr.set || '-') : '');
  }

  /* ================= Statyba ir kaina ================= */
  const build = (id) => { const r = recOf(id); return r ? JSON.parse(JSON.stringify(r.build)) : null; };
  const book = () => C.PriceBook;
  /** € / m² = (m + d) × mult iš kainyno; sluoksniui su perThicknessMM – × storis / perThicknessMM. null – be kainos (produkto / nėra). */
  function pricePerM2(id, opts = {}) {
    const r = recOf(id);
    if (!r || !r.build.price || !book()) return null;
    const p = r.build.price;
    if (!book().get(p.code)) return null;
    const k = p.perThicknessMM ? (opts.thicknessMM || p.perThicknessMM) / p.perThicknessMM : 1;
    return book().unit(p.code, p.mult).t * k;
  }
  /** Kiekių eilutės {code, qty, unit, mult, name, material, basis}: medžiagos kodas (kompleksinė – viena eilutė, šiltinimas joje). */
  function priceLines(id, area, opts = {}) {
    const r = recOf(id);
    if (!r || !r.build.price) return [];
    const p = r.build.price, pb = book() && book().get(p.code);
    const k = p.perThicknessMM ? (opts.thicknessMM || p.perThicknessMM) / p.perThicknessMM : 1;
    const qty = Math.round(area * k * 1000) / 1000;
    const basis = opts.basis || (p.perThicknessMM ? `${fmt(area)} m² × ${opts.thicknessMM || p.perThicknessMM} mm / ${p.perThicknessMM} mm` : `${fmt(area)} m²`);
    return [{ code: p.code, qty, unit: (pb && pb.u) || r.build.unit, mult: p.mult, name: (pb && pb.name) || r.name, material: r.id, basis, complex: !!r.build.complex, includes: r.build.includes || [] }];
  }
  const fmt = (v) => (Math.round(v * 100) / 100).toString().replace('.', ',');
  /** Sluoksnių rinkinio (data/assemblies) sluoksniai su medžiagų įrašais: layer.material (MAT id) arba mat raktas (eps, wool, pir). */
  function layers(asm) {
    return ((asm && asm.layers) || []).map((L) => ({ layer: L, material: (L.material && byId.get(L.material)) || byLayer.get(L.mat) || null }));
  }
  /* --- taisyklės (data/rules/materials/*.json): N.Core.Rules formatas; vertina core/rules.js, čia – tik faktai ir plonas kvietimas --- */
  const RULES = D.rules || [];
  // Taisyklės registruojamos N.RULES_DATA.materials (core/materials-data.js) – Rules.list('assembly') / check / allowed jas mato.
  /** Rinkinio faktai taisyklėms (sritis „assembly“). target = {asm, finish}: finish – išorės apdaila, pakeičia „fin-out“ sluoksnį. */
  function assemblyFacts(target) {
    const asm = (target && target.asm) || target || {}, fin = target && target.finish;
    const L = layers(asm);
    if (fin) {
      const f = recOf(fin), i = L.findIndex((x) => x.layer.id === 'fin-out');
      const e = { layer: { id: 'fin-out', name: f ? f.name : String(fin), k: 'fin', material: f ? f.id : null }, material: f };
      if (i >= 0) L[i] = e; else L.unshift(e);
    }
    return {
      id: asm.id || null, finish: fin || null,
      layers: L.map(({ layer, material: m }) => ({
        id: layer.id, name: layer.name || (m && m.name) || layer.id, k: layer.k || null, t: layer.t != null ? layer.t : null, material: m ? m.id : null,
        code: m && m.build.price ? m.build.price.code : null, complex: !!(m && m.build.complex), insulation: layer.k === 'ins' || !!(m && m.build.insulation),
      })),
    };
  }
  /** „Pataisyti“: kompleksinė apdaila → dekoratyvinis tinkas (FAS-10), šiltinimas lieka sluoksniu (kaina nesidubliuoja). */
  const SPLIT = 'MAT-PLASTER-EXT-W';
  function fixSplit(target, v) {
    if (!target) return false;
    if (target.finish && (recOf(target.finish) || {}).build && recOf(target.finish).build.complex) { target.finish = SPLIT; return true; }
    const L = target.asm && target.asm.layers, i = L ? L.findIndex((l) => l.id === (v && v.el && v.el.id)) : -1;
    if (i >= 0) { L[i] = Object.assign({}, L[i], { material: SPLIT }); return true; }
    return false;
  }
  function registerRules() {
    const R = C.Rules;
    if (!R || R.facts.assembly === assemblyFacts) return R || null;
    R.facts.assembly = assemblyFacts;
    R.fixes['mat.splitComplex'] = fixSplit;
    return R;
  }
  registerRules();
  /** Rinkinio patikra – N.Core.Rules.check('assembly', {asm, finish}). Grąžina {ok, level, violations: [{rule, level, text, a, b, material, fix}]};
      level 'block' – konfigūratorius neleidžia pasirinkti. Be core/rules.js – {ok: null, unavailable: true}. */
  function checkAssembly(asm, opts = {}) {
    const R = registerRules();
    if (!R) return { ok: null, level: null, violations: [], unavailable: true };
    const res = R.check('assembly', { asm, finish: opts.finish || null });
    const V = res.violations.map((v) => ({
      rule: v.id, level: v.level, text: v.msg, a: v.el && v.el.id, material: v.el && v.el.material, fix: v.fix,
      b: res.facts.layers.filter((l) => l.k === 'ins' && l.id !== (v.el && v.el.id)).map((l) => l.id),
    }));
    return { ok: !V.length, level: V.some((v) => v.level === 'block') ? 'block' : V.length ? 'warn' : null, violations: V };
  }

  /* ================= Paletės ================= */
  const palettes = (kind) => D.palettes.filter((p) => !kind || p.kind === kind);
  const palette = (id) => palById.get(id) || null;
  const paletteForStyle = (key) => palById.get('PAL-' + key) || null;
  const paletteForPack = (id) => palById.get('PACK-' + id) || null;
  /** Vaidmens reikšmė: {role, part, slot, mat, color, legacyId, product, material}. */
  function resolve(palId, role) {
    const P = typeof palId === 'string' ? palette(palId) : palId;
    if (!P) return null;
    for (const part of ['exterior', 'interior']) {
      const v = P[part] && P[part][role];
      if (v === undefined) continue;
      if (v === null) return { role, part, slot: roles(part)[role] || null, mat: null, color: null, legacyId: null, product: null, material: null };
      const m = v.mat ? byId.get(v.mat) : null;
      return { role, part, slot: roles(part)[role] || null, mat: v.mat || null, color: v.color || (m ? m.color : null), legacyId: m ? m.legacyId : null, product: v.product || null, qty: v.qty || null, material: m };
    }
    return null;
  }
  const lg = (P, role) => { const v = resolve(P, role); return v ? v.legacyId || v.product || null : null; };
  const cl = (P, role) => { const v = resolve(P, role); return v ? v.color : null; };
  /** Stiliaus paletė → N.STYLES pavidalas (N.applyStyle laukai). Paletė yra pilnas stiliaus aprašas – tikrinama tests/materials.node.js. */
  function styleOf(palId) {
    const P = typeof palId === 'string' ? palette(palId) : palId;
    if (!P || P.kind !== 'style') return null;
    const pr = P.products || {};
    return {
      name: P.name, note: P.note,
      floor: { day: lg(P, 'floor.day'), night: lg(P, 'floor.night'), wet: lg(P, 'floor.wet'), hall: lg(P, 'floor.hall'), tech: lg(P, 'floor.tech') },
      wall: lg(P, 'wall.in'), bed: lg(P, 'wall.in.bed'), kids: lg(P, 'wall.in.kids'), office: lg(P, 'wall.in.office'), accent: lg(P, 'wall.accent'),
      ceil: lg(P, 'ceiling'), tile: lg(P, 'wall.in.wet'), kitchen: cl(P, 'front'), worktop: lg(P, 'top'), fabric: cl(P, 'fabric'), wood: cl(P, 'carcass'),
      intDoor: pr.intDoor, door: pr.door, extDoor: pr.extDoor, extDoorColor: pr.extDoorColor, frame: cl(P, 'frame.out'),
      facade: lg(P, 'facade.main'), upper: lg(P, 'facade.accent'), plinth: cl(P, 'plinth'), roofPitched: lg(P, 'roof.cover'), roofFlat: lg(P, 'roof.cover.flat'),
      swatch: (P.swatch || []).slice(),
    };
  }
  /** Paketo paletė → data/styles/<id>.json medžiagų laukai (baldų rinkinys – P.furniture). */
  function packOf(palId) {
    const P = typeof palId === 'string' ? palette(palId) : palId;
    if (!P || P.kind !== 'pack') return null;
    const acc = resolve(P, 'wall.accent');
    return {
      walls: lg(P, 'wall.in'), accent: acc && (acc.legacyId || acc.product) ? Object.assign({ id: acc.legacyId || acc.product }, acc.qty ? { qty: acc.qty } : {}) : null,
      floor: lg(P, 'floor.day'), bath: { walls: lg(P, 'wall.in.wet'), floor: lg(P, 'floor.wet') }, kitchen: { worktop: lg(P, 'top'), splash: lg(P, 'splash'), front: lg(P, 'front') },
      furniture: P.furniture,
    };
  }

  /* ================= Fasado moduliui (agentas MC, core/facade.js) ================= */
  const ZONES = { plinth: 'plinth', main: 'facade', gable: 'facade', accent: 'facade' };
  const ZONE_ROLE = { plinth: 'plinth', main: 'facade.main', gable: 'facade.main', accent: 'facade.accent' };
  /** Kortelė zonai / produktui: viskas, ko reikia kiekiams ir kainai (kaina – tik iš kainyno). */
  function finish(id, color) {
    const r = recOf(id);
    if (!r) return null;
    const p = r.build.price;
    return {
      id: r.id, name: r.name, legacyId: r.legacyId, slots: r.slots.slice(), color: color || r.color, tint: r.tint,
      price: p ? { code: p.code, mult: p.mult, perM2: pricePerM2(r.id) } : null, pricedBy: r.build.pricedBy || (p ? 'material' : 'none'),
      complex: !!r.build.complex, includes: (r.build.includes || []).slice(), ventilated: !!r.build.ventilated, needsShelf: !!r.build.needsShelf,
      pitchDeg: r.build.pitchDeg ? r.build.pitchDeg.slice() : null, lambda: r.build.lambda || null, fireClass: r.build.fireClass || null,
      thicknessMM: r.build.thicknessMM != null ? r.build.thicknessMM : null, pbr: pbr(r.id), hatch: r.hatch,
    };
  }
  const facade = {
    zones: () => Object.keys(ZONES),
    zoneSlot: (zone) => ZONES[zone] || null,
    /** Zonai tinkančios medžiagos (opts kaip forSlot). Cokoliui – lizdas plinth. */
    options: (zone, opts) => forSlot(ZONES[zone] || zone, opts),
    finish,
    /** Stiliaus paletės zonų reikšmės: {plinth, main, gable, accent, roof, roofFlat, frame, paving, fence} → resolve() rezultatas. */
    palette: (palId) => {
      const P = typeof palId === 'string' ? palette(palId) || paletteForStyle(palId) : palId;
      if (!P) return null;
      const o = {};
      for (const z of Object.keys(ZONES)) o[z] = resolve(P, ZONE_ROLE[z]);
      Object.assign(o, { roof: resolve(P, 'roof.cover'), roofFlat: resolve(P, 'roof.cover.flat'), frame: resolve(P, 'frame.out'), paving: resolve(P, 'paving'), fence: resolve(P, 'fence') });
      return o;
    },
    /** Zonos apdaila su sienos sluoksnių rinkiniu – R-MAT-COMPLEX-INSUL (kompleksinė apdaila + atskiras šiltinimas = block). */
    check: (asm, id) => checkAssembly(asm, { finish: id }),
  };
  /* ================= Produktų lizdams (agentas MA, core/products.js) ================= */
  const product = {
    slots: () => slotList().filter((s) => ['front', 'carcass', 'top', 'fabric', 'frame.in', 'frame.out', 'floor', 'wall.in', 'ceiling'].includes(s.id)),
    options: (slot, opts) => forSlot(slot, opts),
    finish,
    /** Paletės lizdų reikšmės produktui: {slot: resolve()} pagal vidaus vaidmenis (front, carcass, top, fabric, frame.in). */
    defaults: (palId, slots) => {
      const P = typeof palId === 'string' ? palette(palId) || paletteForStyle(palId) || paletteForPack(palId) : palId;
      if (!P) return null;
      const o = {};
      for (const s of slots || ['front', 'carcass', 'top', 'fabric', 'frame.in']) { const v = resolve(P, s); if (v) o[s] = v; }
      return o;
    },
  };

  C.materials = {
    count: D.materials.length, sets: D.sets, rules: RULES,
    all, get, ofLegacy, legacyOf, forSlot, slots: slotList, roles, coverage,
    pbr, tileMM, boardMM, jointMM, herringMM, patternOf, procWorldMM, scanOf, keyExtra,
    build, pricePerM2, priceLines, layers, checkAssembly, assemblyFacts,
    palettes, palette, paletteForStyle, paletteForPack, resolve, styleOf, packOf,
    facade, product,
    paints: () => PAINTS.slice(), paintByHex: (hex) => paintByHex.get(String(hex || '').toLowerCase()) || null, tintId, tintBase,
  };
})();
