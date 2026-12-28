/* STATYB: sluoksniai KIEKVIENAI SIENAI atskirai (docs/komanda/statybininkas.md, 3 ratas).
   Sienos ir jų stabilūs raktai – P branduolio (N.levelGeom(p, li).walls: key / keys, ext, bearing, asm; core/walls.js). Čia tik šiluminiai sluoksniai:
     - išorinė siena be savo sluoksnių → viso namo sienos sluoksniai (N.Statyb.get(p, 'wall')) – taip paprastoje versijoje ir lieka;
     - vidinė siena / pertvara be savo sluoksnių → P sienų rinkinys (N.Core.walls.layers: fin-a / core / fin-b), medžiagos susietos su mano biblioteka;
       λ imama iš P duomenų, jei ji ten yra, kitaip – iš mano bibliotekos ir rodoma „prielaida“ (→ P: N.Core.ASSEMBLIES sluoksniams trūksta lambda);
     - savi sluoksniai sienai: p.statyb.w[raktas] = { preset, sig, layers } (įrašoma visiems sujungtos sienos raktams – energijos skaičiavimas eina per atkarpas).
   Energija: N.Statyb.uAdjWall(p, atkarpa, u) – tos sienos U = 1 / (1/u + R(sienos sluoksniai) − R(namo sienos sluoksniai)); be p.statyb.w – tas pats u.
   Kaina: sienos sluoksnių pakeitimas sąmatos nekeičia (KAINŲ kodai – visam namui) – lange tai parašyta.
   API: N.Statyb.walls(p) → [{ key, keys, li, ext, bearing, len, label, src, custom, layers, U, R, t }], wallFind(p, key), wallGet(p, w), wallSet(p, w, layers, preset),
        wallReset(p, w), wallApplyPreset(p, w, id), wallToAll(p, w), uAdjWall(p, seg, u). */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const N = (root.N = root.N || {});
  const S = (N.Statyb = N.Statyb || {});
  if (!S.calc) return;
  const L = (m, t, o) => Object.assign({ m, t }, o || {});
  // vidinė siena: abiejose pusėse – patalpos oras (Rsi abiem pusėms)
  S.KINDS.iwall = { name: 'Vidinė siena / pertvara', rsi: 0.13, rse: 0.13, flow: 'h', env: false, note: 'Vidinei sienai U nenormuojama – rodoma palyginimui (svarbu tik tarp šildomos ir nešildomos patalpos).' };
  S.PRESETS.iwall = [
    { id: 'gk100', name: 'Gipso kartono pertvara ant karkaso CW100 su vata', layers: () => [L('gk', 12.5), L('vata-kark', 100), L('gk', 12.5)] },
    { id: 'gk100x2', name: 'Gipso kartono pertvara, dvigubas apkalimas (geresnė garso izoliacija)', layers: () => [L('gk', 25), L('vata-kark', 100), L('gk', 25)] },
    { id: 'silik175', name: 'Silikatiniai blokeliai 175 mm, tinkuota (laikanti)', layers: () => [L('tinkas-vid', 15), L('silikat', 175), L('tinkas-vid', 15)] },
    { id: 'keram120', name: 'Keraminiai blokeliai 120 mm, tinkuota', layers: () => [L('tinkas-vid', 15), L('keram-blok', 120), L('tinkas-vid', 15)] },
    { id: 'akyt100', name: 'Akytojo betono blokeliai 100 mm, tinkuota', layers: () => [L('tinkas-vid', 10), L('akyt-bet', 100), L('tinkas-vid', 10)] },
    { id: 'gb200', name: 'Monolitinė g/b siena 200 mm, tinkuota (laikanti)', layers: () => [L('tinkas-vid', 10), L('gb', 200), L('tinkas-vid', 10)] },
  ];
  /** P rinkinių medžiagos (assemblies-data.js „mat“) → mano bibliotekos medžiaga (λ – prielaida, kol P duomenyse jos nėra). */
  const MAP = { render: 'tinkas-fas', eps: 'eps-graf', cer: 'keram-blok', aer: 'akyt-bet', sil: 'silikat', wool: 'vata', wood: 'osb', mem: 'garo-izol', gk: 'gk', plaster: 'tinkas-vid', rc: 'gb', tile: 'stogo-danga', air: 'oro-tarpas' };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const keysOf = (w) => (w.keys && w.keys.length ? w.keys : w.key ? [w.key] : []);
  const bump = (p) => { p._rev = (p._rev || 0) + 1; if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p); };
  const kindOf = (w) => (w.ext ? 'wall' : 'iwall');
  const sigW = (p, w) => (w.ext ? S.sigOf(p, 'wall') : 'int|' + (w.asm || ''));

  /** Sluoksniai iš P sienų rinkinio (vidaus → išorės); assume – λ iš mano bibliotekos (prielaida). */
  function fromAsm(p, w) {
    let A = null;
    try { A = N.Core && N.Core.walls && N.Core.walls.layers ? N.Core.walls.layers(p, w) : null; } catch (e) { A = null; }
    if (!A || !A.layers || !A.layers.length) return null;
    const ls = (w.ext ? A.layers.slice().reverse() : A.layers).map((l) => {
      const m = MAP[l.mat] || (l.k === 'ins' ? 'vata' : l.k === 'str' ? 'silikat' : 'tinkas-vid'), o = { m, t: +l.t || 0, name: l.name };
      if (+l.lambda > 0) o.lam = +l.lambda; else if (!['mem', 'air', 'vent', 'gr'].includes((S.MATS[m] || {}).kind)) o.assume = true;
      return o;
    });
    return { layers: ls, asm: A.id, asmName: A.name };
  }
  function stored(p, w) {
    const W = p && p.statyb && p.statyb.w;
    if (!W) return null;
    const k = keysOf(w).find((x) => W[x] && Array.isArray(W[x].layers) && W[x].layers.length);
    return k ? W[k] : null;
  }
  /** Galiojantys sienos sluoksniai: savi → (vidinei arba su aiškiai P priskirtu rinkiniu) P rinkinys → viso namo sienos sluoksniai. */
  function wallGet(p, w) {
    const o = stored(p, w);
    if (o && o.sig === sigW(p, w)) return { layers: JSON.parse(JSON.stringify(o.layers)), custom: true, src: 'own', preset: o.preset || null };
    const explicit = w.ext && keysOf(w).some((k) => ((p.wallProps || {})[k] || {}).asm);
    if (!w.ext || explicit) { const a = fromAsm(p, w); if (a) return { layers: a.layers, custom: false, src: 'asm', preset: null, asmName: a.asmName }; }
    const g = S.get(p, 'wall');
    return { layers: g.layers, custom: false, src: 'house', preset: g.preset };
  }
  const norm = (l) => {
    const M = S.MATS[l.m] || {}, o = { m: String(l.m), t: Math.max(0, Math.min(2000, +l.t || 0)) };
    if (+l.lam > 0 && Math.abs(+l.lam - M.lam) > 1e-9) o.lam = Math.max(0.005, Math.min(5, +l.lam));
    if (+l.frac > 0) { o.frac = Math.min(0.9, +l.frac); o.m2 = l.m2 || 'mediena'; }
    if (l.name && l.name !== M.name) o.name = String(l.name).slice(0, 80);
    if (l.assume && !o.lam) o.assume = true;
    if (l.main) o.main = true;
    return o;
  };
  function wallSet(p, w, layers, preset) {
    const ls = (layers || []).filter((l) => l && l.m).map(norm);
    if (!ls.length) return null;
    const e = { preset: preset || null, sig: sigW(p, w), layers: ls };
    p.statyb = Object.assign({}, p.statyb);
    p.statyb.w = Object.assign({}, p.statyb.w);
    keysOf(w).forEach((k) => { p.statyb.w[k] = e; });
    bump(p);
    return wallGet(p, w);
  }
  function wallReset(p, w) {
    if (!(p.statyb && p.statyb.w)) return false;
    p.statyb = Object.assign({}, p.statyb, { w: Object.assign({}, p.statyb.w) });
    let n = 0;
    keysOf(w).forEach((k) => { if (p.statyb.w[k]) { delete p.statyb.w[k]; n++; } });
    if (!Object.keys(p.statyb.w).length) delete p.statyb.w;
    if (n) bump(p);
    return n > 0;
  }
  function wallApplyPreset(p, w, id) {
    const P = S.presetOf(kindOf(w), id);
    if (!P) return { ok: false, why: 'nežinomas sprendimas' };
    wallSet(p, w, P.layers(S.insul(p)), id);
    return { ok: true, near: !!P.near };
  }
  /** Šios (išorinės) sienos sluoksniai → visoms išorinėms sienoms (viso namo sienos sluoksniai); sienos savi sluoksniai nuimami. */
  function wallToAll(p, w) {
    if (!w.ext) return false;
    const g = wallGet(p, w);
    S.set(p, 'wall', g.layers.map((l) => { const o = Object.assign({}, l); delete o.name; delete o.assume; return o; }), g.preset);
    wallReset(p, w);
    return true;
  }
  const lvName = (li) => (N.levelName ? N.levelName(li) : li + ' aukštas');
  const DIRS = ['šiaurės', 'šiaurės rytų', 'rytų', 'pietryčių', 'pietų', 'pietvakarių', 'vakarų', 'šiaurės vakarų'];
  /** Išorinės sienos pusė pagal išorinę normalę ir p.site.north (0 – plano viršus). */
  function sideOf(p, w, polys) {
    const Lw = dist(w.a, w.b) || 1, dx = (w.b[0] - w.a[0]) / Lw, dy = (w.b[1] - w.a[1]) / Lw, mid = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
    let n = [-dy, dx];
    const inP = (q) => polys.some((pts) => N.G && N.G.inPoly && N.G.inPoly(q, pts));
    if (inP([mid[0] + n[0] * 30, mid[1] + n[1] * 30])) n = [dy, -dx];
    const az = ((((Math.atan2(n[0], -n[1]) * 180) / Math.PI - ((p.site && +p.site.north) || 0)) % 360) + 360) % 360;
    return DIRS[Math.round(az / 45) % 8];
  }
  function walls(p) {
    const out = [];
    (p.levels || []).map((l) => (l.idx != null ? l.idx : l.level)).filter((x) => x != null).sort((a, b) => a - b).forEach((li) => {
      let g;
      try { g = N.levelGeom(p, li); } catch (e) { return; }
      const rooms = (p.rooms || []).filter((r) => r.level === li && r.pts && r.pts.length >= 3), polys = rooms.filter((r) => !(N.isOutdoor && N.isOutdoor(r))).map((r) => r.pts);
      (g.walls || []).filter((w) => w.kind !== 'fence' && (w.key || (w.keys || []).length)).forEach((w) => {
        const G0 = wallGet(p, w), c = S.calcP(p, G0.layers, kindOf(w)), len = dist(w.a, w.b) / 100, bearing = N.isBearingWall ? N.isBearingWall(w) : !!w.ext;
        const near = (w.rooms || []).map((id) => rooms.find((r) => r.id === id)).filter(Boolean).map((r) => r.name || ((N.ROOM_TYPES || {})[r.type] || {}).name || r.type).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3);
        const kind = w.ext ? 'išorinė' : bearing ? 'vidinė laikanti' : 'pertvara';
        out.push({ key: w.key || w.keys[0], keys: keysOf(w), li, ext: !!w.ext, bearing, len, a: w.a, b: w.b, tPlan: w.t, asm: w.asm, wall: w, src: G0.src, custom: G0.custom, preset: G0.preset, layers: G0.layers, U: c.U, R: c.R, t: c.t,
          assume: G0.layers.some((l) => l.assume), label: `${lvName(li)} · ${kind}${w.ext ? ' (' + sideOf(p, w, polys) + ' pusė)' : ''} · ${len.toFixed(1).replace('.', N.Statyb.dc)} m${near.length ? ' · ' + near.join(', ') : ''}` });
      });
    });
    return out;
  }
  const wallFind = (p, key) => walls(p).find((w) => w.keys.includes(key)) || null;
  /** Energijos skaičiavimui (norms.js kabliukas): sienos atkarpos U pagal jos savus sluoksnius. u – namo sienų U (jau su namo sluoksnių pataisa). */
  function uAdjWall(p, seg, u) {
    const W = p && p.statyb && p.statyb.w;
    if (!W || !seg || !seg.ext || !(u > 0)) return u;
    const o = W[seg.key];
    if (!o || !Array.isArray(o.layers) || o.sig !== S.sigOf(p, 'wall')) return u;
    const a = S.calc(o.layers, 'wall'), b = S.calc(S.get(p, 'wall').layers, 'wall');
    return a.ok && b.ok ? 1 / Math.max(0.05, 1 / u + (a.R - b.R)) : u;
  }
  Object.assign(S, { walls, wallFind, wallGet, wallSet, wallReset, wallApplyPreset, wallToAll, uAdjWall, wallKind: kindOf });
})();
