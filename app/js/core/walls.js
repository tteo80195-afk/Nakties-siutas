/* N.Core.walls (ARCHITEKTURA-v2, E3 „Schema v2 ir stabilios sienos“, agentas E3): sienų raktai, wallProps, storis iš sluoksnių.
   Sienos ir toliau išvedamos iš kambarių kraštinių (N.levelGeom, model.js; sprendimas S1), bet kiekviena gauna stabilų raktą:
     w:<kambarysA>|<kambarysB arba ext>:<n>  – kambarių id surikiuoti, „ext“ visada paskutinis, n – poros atkarpos eilės numeris.
   Raktas priklauso tik nuo to, kurie kambariai ribojasi, ir nuo inkarinio (pirmo pagal id) kambario kraštinės numerio,
   todėl perkėlus viršūnę jis išlieka, kol tie patys kambariai ribojasi. Rankinės sienos (p.walls) – m:<id>.
   levelGeom kolinearias atkarpas sujungia į vieną sieną (kaip v1, kad kiekiai nesikeistų): siena turi key (pirmos atkarpos raktas)
   ir keys (visų sujungtų atkarpų raktai). Atkarpos su skirtingais wallProps nesujungiamos.
   p.wallProps[raktas] = { asm?: 'ASM-…', set?: { sluoksnioId: mm }, bearing?: true } – autoriaus sprendimai sienai.
   Storis = Σ sluoksnių (mm → cm). Sienai be wallProps – numatytasis projekto rinkinys pagal v1 laukus
   (exterior.structure / exterior.partition), kurio „fit“ sluoksnis derinamas prie settings.extWall / intWall
   (iki E4 pabaigos tai migracijos šaltinis), todėl numatytieji storiai lieka 40 / 12 cm ir kiekiai nesikeičia.
   Biblioteka – N.Core.ASSEMBLIES (core/assemblies-data.js, sugeneruota iš data/assemblies/*.json).
   API: keyOf, assignKeys(segs), asm(id), defaultAsmId(p, ext), resolve(asmId, set, targetMM), defaultType(p, ext),
        propsOf(p, key), sig(p, key), segT(p, key, ext), segAsm(p, key, ext), apply(p, w), layers(p, w),
        keys(p, li), byKey(p, key, li), setProps(p, key, props).
   Įkeliamas PRIEŠ model.js: N.levelGeom naudojamas tik kviečiant. */
(function () {
  const N = (window.N = window.N || {});
  const Core = (N.Core = N.Core || {});
  const LIB = () => Core.ASSEMBLIES || {};
  const KEY_RE = /^(w:[^:|]+(\|[^:|]+)+:\d+|m:.+)$/;
  const num = (v) => typeof v === 'number' && isFinite(v);
  const sumT = (L) => L.reduce((s, l) => s + (+l.t || 0), 0);

  /** Atkarpos poros eilutė: surikiuoti kambarių id, išorinei – „|ext“ gale. */
  const pairOf = (rooms, ext) => rooms.slice().sort().join('|') + (ext ? '|ext' : '');

  /**
   * Priskiria raktus levelGeom atkarpoms (prieš kolinearų sujungimą). segs: [{ rooms, ext, at: { roomId: [kraštinė, t0, t1] } }].
   * n – poros atkarpų eilė pagal inkarinio kambario kraštinės numerį ir padėtį joje; gretimos tos pačios kraštinės atkarpos
   * (padalytos trečio kambario viršūnės) gauna tą patį n.
   */
  function assignKeys(segs) {
    const groups = new Map();
    for (const s of segs) {
      const ids = s.rooms.slice().sort();
      const pair = ids.join('|') + (s.ext ? '|ext' : '');
      const pos = (s.at && s.at[ids[0]]) || [0, 0, 0];
      if (!groups.has(pair)) groups.set(pair, []);
      groups.get(pair).push({ s, pos });
    }
    for (const [pair, arr] of groups) {
      arr.sort((x, y) => x.pos[0] - y.pos[0] || x.pos[1] - y.pos[1]);
      let n = -1, prev = null;
      for (const it of arr) {
        if (!(prev && prev.pos[0] === it.pos[0] && Math.abs(prev.pos[2] - it.pos[1]) < 1e-6)) n++;
        it.s.key = 'w:' + pair + ':' + n;
        prev = it;
      }
    }
    return segs;
  }

  const asm = (id) => LIB()[id] || null;
  /** Numatytasis rinkinys pagal v1 laukus: išorinė – exterior.structure (SIE-01…04), vidinė – exterior.partition (SIE-05/06). */
  function defaultAsmId(p, ext) {
    const ex = (p && p.exterior) || {}, L = LIB();
    if (ext) {
      const st = ex.structure || 'SIE-01';
      const hit = Object.keys(L).find((k) => L[k].role === 'ext' && L[k].structure === st);
      return hit || 'ASM-EXT-SIE01';
    }
    const pt = ex.partition || 'SIE-05';
    const hit = Object.keys(L).find((k) => L[k].role === 'int' && L[k].partition === pt);
    return hit || 'ASM-INT-GK100';
  }

  /**
   * Rinkinio sluoksniai su perrašymais (set: { sluoksnioId: mm }) ir, jei duota, suderinti su targetMM:
   * keičiamas „fit“ sluoksnis; jei jo neužtenka (būtų < 0) – visi sluoksniai proporcingai.
   * → { id, name, layers: [{ id, name, t (mm), mat, k, lambda }], mm: Σ, fitted, bearing }
   */
  function resolve(asmId, set, targetMM) {
    const A = asm(asmId);
    if (!A) return null;
    const layers = A.layers.map((l) => Object.assign({}, l, set && num(set[l.id]) ? { t: set[l.id] } : null));
    let fitted = false;
    const S0 = sumT(layers);
    if (num(targetMM) && targetMM > 0 && Math.abs(S0 - targetMM) > 1e-9) {
      fitted = true;
      const f = layers.find((l) => l.id === A.fit);
      const nt = f ? targetMM - (S0 - f.t) : -1;
      if (f && nt >= 0) f.t = nt;
      else if (S0 > 0) layers.forEach((l) => (l.t = (l.t * targetMM) / S0));
    }
    return { id: A.id, name: A.name, layers, mm: sumT(layers), fitted, bearing: !!A.bearing };
  }

  /** Numatytasis projekto sienos tipas (be wallProps): rinkinys pagal v1 laukus, suderintas su settings.extWall / intWall.
   *  Atmintinė pagal projekto objektą ir v1 laukus (levelGeom kviečia kiekvienai sienai); grąžinama kopija. */
  const dmemo = new WeakMap();
  function defaultType0(p, ext) {
    const S = (p && p.settings) || {}, ex = (p && p.exterior) || {};
    const sg = [S.extWall, S.intWall, ex.structure, ex.partition, Object.keys(LIB()).length].join('|');
    let m = p && typeof p === 'object' ? dmemo.get(p) : null;
    if (!m || m.sg !== sg) { m = { sg }; if (p && typeof p === 'object') dmemo.set(p, m); }
    const k = ext ? 'e' : 'i';
    if (!(k in m)) {
      const cm = ext ? S.extWall : S.intWall;
      const r = resolve(defaultAsmId(p, ext), null, num(cm) ? cm * 10 : null);
      if (r) r.t = num(cm) ? cm : r.mm / 10; // v1 plano storis – tiksliai tas pats skaičius (kiekiai nesikeičia)
      m[k] = r;
    }
    return m[k];
  }
  const defaultType = (p, ext) => { const r = defaultType0(p, ext); return r && Object.assign({}, r, { layers: r.layers.map((l) => Object.assign({}, l)) }); };

  /** Autoriaus sprendimai sienai: p.wallProps[key] arba null (tuščias įrašas = nėra). */
  function propsOf(p, key) {
    const P = p && p.wallProps && key ? p.wallProps[key] : null;
    if (!P || typeof P !== 'object') return null;
    const has = (P.asm && asm(P.asm)) || (P.set && typeof P.set === 'object' && Object.keys(P.set).length) || P.bearing === true;
    return has ? P : null;
  }
  /** Sujungimo parašas: atkarpos su skirtingais wallProps levelGeom nesujungia (be wallProps – tuščias, kaip v1). */
  function sig(p, key) {
    const P = propsOf(p, key);
    return P ? JSON.stringify([P.asm || '', P.set || null, P.bearing === true]) : '';
  }
  /** Atkarpos rinkinys: wallProps.asm arba numatytasis. */
  const segAsm = (p, key, ext) => { const P = propsOf(p, key); return (P && P.asm && asm(P.asm) && P.asm) || defaultAsmId(p, ext); };
  /** Atkarpos storis, cm: su wallProps (asm / set) – Σ sluoksnių be derinimo; be jų – numatytasis (v1 plano storis). */
  function segT(p, key, ext) {
    const P = propsOf(p, key);
    if (P && (P.asm || P.set)) { const r = resolve(segAsm(p, key, ext), P.set, null); if (r) return r.mm / 10; }
    const d = defaultType0(p, ext);
    return d ? d.t : ext ? 40 : 12;
  }

  /** levelGeom sienai pritaiko raktą ir wallProps (storis = Σ sluoksnių, bearing). w.keys – sujungtų atkarpų raktai. */
  function apply(p, w) {
    const key = w.key || (w.keys && w.keys[0]);
    if (!key) return w;
    w.key = key;
    if (w.derived) {
      w.t = segT(p, key, w.ext);
      w.asm = segAsm(p, key, w.ext);
    }
    const P = propsOf(p, key);
    if (P) {
      if (!w.derived && (P.asm || P.set)) { const r = resolve(P.asm || defaultAsmId(p, false), P.set, null); if (r) { w.t = r.mm / 10; w.asm = r.id; } }
      if (P.bearing === true && w.kind !== 'fence') w.bearing = true;
    }
    return w;
  }

  /** levelGeom sienos sluoksniai (mm): wallProps arba numatytasis tipas; rankinei sienai be wallProps – pertvaros rinkinys pagal jos storį. */
  function layers(p, w) {
    if (!w || w.kind === 'fence') return null;
    const P = propsOf(p, w.key);
    if (P && (P.asm || P.set)) return resolve(P.asm || defaultAsmId(p, w.ext), P.set, null);
    if (w.derived) return defaultType(p, w.ext);
    return resolve(defaultAsmId(p, !!w.ext), null, (w.t || 0) * 10);
  }

  /** Aukšto (ar visų aukštų, li == null) sienų raktų aibė (surikiuota): visų sujungtų atkarpų ir rankinių sienų raktai. */
  function keys(p, li) {
    const lv = li == null ? (p.levels || []).map((l) => l.idx) : [li];
    const out = new Set();
    lv.forEach((i) => N.levelGeom(p, i).walls.forEach((w) => (w.keys || (w.key ? [w.key] : [])).forEach((k) => out.add(k))));
    return [...out].sort();
  }
  /** Siena (levelGeom objektas), kurios key arba keys turi raktą. */
  function byKey(p, key, li) {
    const lv = li == null ? (p.levels || []).map((l) => l.idx) : [li];
    for (const i of lv) {
      const w = N.levelGeom(p, i).walls.find((q) => q.key === key || (q.keys && q.keys.includes(key)));
      if (w) return w;
    }
    return null;
  }
  /** Įrašo wallProps (be commit – kvietėjas kviečia N.App.commit()). props = null – pašalina. */
  function setProps(p, key, props) {
    if (!KEY_RE.test(key)) throw new Error('Netinkamas sienos raktas: ' + key);
    p.wallProps = p.wallProps || {};
    if (props == null) delete p.wallProps[key];
    else p.wallProps[key] = props;
    return p;
  }

  Core.walls = { KEY_RE, pairOf, assignKeys, asm, defaultAsmId, resolve, defaultType, propsOf, sig, segT, segAsm, apply, layers, keys, byKey, setProps, keyOf: (w) => (w && w.key) || null };
})();
