/* Namo konfigūratorius — „Projektiniai pasiūlymai“ (PP) statybos leidimui: JUODRAŠTIS architektui.
   Sudėtis – pagal STR 1.04.04:2017 8 priedą (bendroji dalis, sklypas, architektūra; patikrinti) ir 5 priedą (bendrieji rodikliai).
   Visi lapai A3 gulsti, kiekviename – tas pats spaudas kaip brėžiniuose, su stadija „PP“, laida „0“ ir lapo žymeniu.
   Projekto vadovo ir architekto laukai paliekami tušti – programa už juos nepasirašo.
   Skaičiai imami tiesiai iš N.Norms (siteReg, areas, energy, check, checklist), todėl sutampa su plotų ir normų ataskaitomis.
   API: N.exportPPPDF(p, view3d, opts) → Blob; N.PP.last – lapų sąrašas, TEP eilutės ir reglamento radiniai (testams). */
(function () {
  const N = (window.N = window.N || {});
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const PP = (N.PP = N.PP || { last: null });
  const nf = (v, d) => (v == null || !isFinite(v) ? '—' : N.fmtN(v, d));
  const REG_CODES = ['site', 'boundary', 'fire', 'height8', 'cover', 'reg-intens', 'reg-height', 'reg-floors', 'reg-dist', 'reg-line', 'reg-pitch', 'reg-green'];
  const FIRE_CODES = ['escape', 'garage', 'fire', 'smoke', 'chimney', 'boiler', 'firedoor'];
  const ACCESS_CODES = ['access', 'doorw'];
  const DIRN = { N: 'šiaurės', E: 'rytų', S: 'pietų', W: 'vakarų' };
  PP.REG_CODES = REG_CODES;

  /* ================= Sklypo planas (DR.kinds.site) ================= */
  const OUT_COL = { terrace: '#e9d4b2', patio: '#dcd7cd', driveway: '#cbccce', gravel: '#e3dccb', lawn: '#d6ebc8', pool: '#b5dbf0' };
  const TREES = ['tree', 'tree-small', 'conifer', 'thuja', 'bush', 'hedge'];
  /** Išorinio sienos paviršiaus kontūras: viršūnės pastumiamos per e·(n1+n2)/(1+n1·n2) (kaip N.Norms.siteReg). */
  function outerPoly(q, e) {
    const G = N.G, sg = G.area(q) > 0 ? 1 : -1;
    const nrm = (u, w) => { const l = G.dist(u, w) || 1; return [(sg * (w[1] - u[1])) / l, (-sg * (w[0] - u[0])) / l]; };
    return q.map((v, k) => {
      const w = q[(k + 1) % q.length], u = q[(k + q.length - 1) % q.length];
      const n1 = nrm(u, v), n2 = nrm(v, w), k12 = 1 + n1[0] * n2[0] + n1[1] * n2[1];
      return k12 > 0.2 ? [v[0] + (e * (n1[0] + n2[0])) / k12, v[1] + (e * (n1[1] + n2[1])) / k12] : v.slice();
    });
  }
  const groundOf = (p, x, y) => { try { const g = N.Terrain && N.Terrain.ground ? N.Terrain.ground(p, x, y) : 0; return isFinite(g) ? g : 0; } catch (e) { return 0; } };
  const lvTxt = (cm) => (Math.abs(cm) < 0.5 ? '±0,000' : (cm > 0 ? '+' : '−') + (Math.abs(cm) / 100).toFixed(3).replace('.', ','));
  /** Pastato kontūrai (išorinis sienų paviršius) antžeminiuose aukštuose. */
  function footPolys(p) {
    const e = (p.settings.extWall || 40) / 2;
    const lv = N.groundLevels(p);
    return lv.flatMap((li) => N.levelPolys(p, li).map((q) => ({ li, q: outerPoly(q, e) })));
  }
  /** Automobilių vietos: garaže (automobiliai garaže arba ~18 m² vietai), sklype (pastogės, automobiliai, įvažiavimas ~12,5 m² vietai). */
  function parking(p) {
    const G = N.G, inR = (it, r) => G.inPoly([it.x, it.y], r.pts);
    const gar = p.rooms.filter((r) => r.type === 'garage' && r.level <= 0 && r.pts.length >= 3);
    const drv = p.rooms.filter((r) => r.type === 'driveway' && r.level <= 0 && r.pts.length >= 3);
    const cars = p.items.filter((it) => it.cat === 'car' && it.level <= 0);
    const ports = p.items.filter((it) => it.cat === 'carport');
    let inG = 0;
    gar.forEach((r) => { const c = cars.filter((it) => inR(it, r)).length; inG += c || Math.max(1, Math.floor(G.absArea(r.pts) / 1e4 / 18)); });
    let out = ports.length;
    drv.forEach((r) => { const c = cars.filter((it) => inR(it, r)).length; out += c || Math.floor(G.absArea(r.pts) / 1e4 / 12.5); });
    out += cars.filter((it) => !gar.some((r) => inR(it, r)) && !drv.some((r) => inR(it, r))).length;
    return { garage: inG, outside: out, drv, gar, ports };
  }
  PP.parking = parking;

  function siteOut(p, S) {
    const D = N.Drawings, G = N.G, { Out, TXT } = D.lib;
    const out = new Out(S);
    const Y = (q) => [q[0], -q[1]];
    const u = (mm) => out.u(mm);
    const site = N.sitePolygon ? N.sitePolygon(p) : G.rectPts(p.site.x, p.site.y, p.site.w, p.site.d);
    const SR = N.Norms.siteReg(p);
    // aplinka: dangos, veja, baseinas
    p.rooms.filter((r) => N.isOutdoor(r) && r.level <= 0 && r.pts.length >= 3).forEach((r) => {
      out.pl(r.pts.map(Y), 'thin', { f: OUT_COL[r.type] || '#eeeeee', L: 'APLINKA' });
      const c = N.labelPoint ? N.labelPoint(r.pts) : G.centroid(r.pts), bb = G.bbox(r.pts);
      if (Math.min(bb.w, bb.h) > u(6)) {
        out.tx(c[0], -c[1] + u(0.6), r.name || (N.ROOM_TYPES[r.type] || {}).name || '', { h: 1.8, L: 'TEKSTAS', halo: true });
        out.tx(c[0], -c[1] - u(1.8), nf(G.absArea(r.pts) / 1e4, 1) + ' m²', { h: 1.6, L: 'TEKSTAS', col: '#5d6573', halo: true });
      }
    });
    // želdiniai
    p.items.filter((it) => TREES.includes(it.cat)).forEach((it) => {
      const r = Math.max(30, (it.w || 200) / 2), n = 18, pts = [];
      for (let k = 0; k < n; k++) pts.push([it.x + r * Math.cos((k / n) * 2 * Math.PI), -(it.y + r * Math.sin((k / n) * 2 * Math.PI))]);
      out.pl(pts, 'thin', { f: '#bcdcae', L: 'ZELDINIAI' });
    });
    // pastatas: užstatymo kontūras (užpildytas) ir stogo planas
    const fp = footPolys(p);
    // užpildas be kontūro (kambarių ribos nematomos); kontūrą duoda stogo plano linijos
    fp.filter((x) => x.li === 0 || N.groundLevels(p)[0] === x.li).forEach(({ q }) => out.pl(q.map(Y), 'thin', { f: '#d5d9df', col: '#d5d9df', L: 'PASTATAS' }));
    try {
      D.primsFor(p, 'roof', 0, S).a.forEach((e) => { if (e.t === 'pl' && e.L !== 'MATMENYS' && e.L !== 'TEKSTAS' && !/^dim/.test(e.st) && !e.dxfOnly) out.a.push(Object.assign({}, e, { L: 'STOGAS', f: undefined, pat: undefined, st: 'thin' })); });
    } catch (e) { /* be stogo plano */ }
    // sklypo riba
    out.pl(site.map(Y), 'cut', { L: 'SKLYPAS', col: '#c62828' });
    site.forEach((v, i) => { const pts = []; for (let k = 0; k < 8; k++) pts.push([v[0] + u(0.7) * Math.cos(k * Math.PI / 4), -(v[1] + u(0.7) * Math.sin(k * Math.PI / 4))]); out.pl(pts, 'thin', { f: '#c62828', L: 'SKLYPAS' }); out.tx(v[0] + u(1.6), -v[1] + u(1.2), String(i + 1), { h: 1.8, L: 'TEKSTAS', col: '#c62828', a: 'start', halo: true }); });
    // atstumai iki ribų (nuo artimiausio išorinio sienos taško)
    const verts = fp.flatMap((x) => x.q);
    SR.edges.forEach((ed) => {
      if (ed.d == null || ed.d < 0 || !verts.length) return;
      const a = site[ed.i], b = site[(ed.i + 1) % site.length];
      let best = null;
      verts.forEach((v) => { const pr = G.proj(a, b, v); if (pr.t >= 0 && pr.t <= 1 && (!best || pr.d < best.pr.d)) best = { v, pr }; });
      if (!best) return;
      const A = best.v, B = best.pr.q;
      out.ln(Y(A), Y(B), 'dim', { L: 'MATMENYS', noDxf: false });
      const ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
      [A, B].forEach((P, k) => { const s = k ? -1 : 1, al = u(1.6); out.pl([Y(P), Y([P[0] + s * al * Math.cos(ang + 0.3), P[1] + s * al * Math.sin(ang + 0.3)]), Y([P[0] + s * al * Math.cos(ang - 0.3), P[1] + s * al * Math.sin(ang - 0.3)])], 'thin', { f: '#22252a', L: 'MATMENYS' }); });
      let rot = (-ang * 180) / Math.PI; if (rot > 90) rot -= 180; if (rot < -90) rot += 180;
      const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      out.tx(m[0], -m[1] + u(0.8), nf(ed.d, 2), { h: 2.2, L: 'MATMENYS', b: true, rot, halo: true });
    });
    // statybos linija
    const L = SR.lim;
    if (L.line) {
      const se = SR.edges.find((x) => x.street);
      if (se) {
        const a = site[se.i], b = site[(se.i + 1) % site.length], len = G.dist(a, b) || 1;
        let n = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (!G.inPoly([mid[0] + n[0] * 50, mid[1] + n[1] * 50], site)) n = [-n[0], -n[1]];
        const d = L.line.v * 100;
        const A2 = [a[0] + n[0] * d, a[1] + n[1] * d], B2 = [b[0] + n[0] * d, b[1] + n[1] * d];
        out.ln(Y(A2), Y(B2), 'view', { L: 'LINIJOS', col: '#2340ff', dash: true });
        out.tx((A2[0] + B2[0]) / 2, -((A2[1] + B2[1]) / 2) - u(2.6), t('Statybos linija') + ' ' + nf(L.line.v, 2) + ' m' + (L.line.fix ? ' (' + t('privaloma') + ')' : ''), { h: 2, L: 'TEKSTAS', col: '#2340ff', halo: true });
      }
    }
    // automobilių vietos
    const pk = parking(p);
    pk.drv.forEach((r) => { const c = G.centroid(r.pts); out.tx(c[0], -c[1] - u(4.5), 'P', { h: 4, L: 'TEKSTAS', b: true, col: '#2340ff', halo: true }); });
    pk.gar.forEach((r) => { const c = G.centroid(r.pts); out.tx(c[0], -c[1] - u(4.5), 'P', { h: 4, L: 'TEKSTAS', b: true, col: '#2340ff', halo: true }); });
    // žemės paviršiaus žymės (santykinės nuo ±0,000): sklypo kampai ir pastato kampai
    const mark = (v, txt, col) => {
      out.ln(Y([v[0] - u(0.8), v[1]]), Y([v[0] + u(0.8), v[1]]), 'thin', { L: 'AUKSCIAI' });
      out.ln(Y([v[0], v[1] - u(0.8)]), Y([v[0], v[1] + u(0.8)]), 'thin', { L: 'AUKSCIAI' });
      out.tx(v[0] + u(1.2), -v[1] - u(2.2), txt, { h: 1.7, L: 'AUKSCIAI', a: 'start', col: col || '#5d6573', halo: true });
    };
    site.forEach((v) => { const c = G.centroid(site), k = 1 - u(4) / Math.max(1, G.dist(v, c)); const w = [c[0] + (v[0] - c[0]) * k, c[1] + (v[1] - c[1]) * k]; mark(w, lvTxt(groundOf(p, w[0], w[1]))); });
    const fb = verts.length ? G.bbox(verts) : G.bbox(site);
    if (verts.length) [[fb.x0, fb.y0], [fb.x1, fb.y0], [fb.x1, fb.y1], [fb.x0, fb.y1]].forEach((c) => { const v = verts.reduce((b, q) => (G.dist(q, c) < G.dist(b, c) ? q : b), verts[0]); mark(v, lvTxt(groundOf(p, v[0], v[1]))); });
    const z0 = p.site && isFinite(+p.site.z0) && p.site.z0 !== '' && p.site.z0 != null ? +p.site.z0 : null;
    out.tx((fb.x0 + fb.x1) / 2, -(fb.y0 + fb.y1) / 2, '±0,000' + (z0 != null ? ' = ' + nf(z0, 2) + ' (LAS-07)' : ''), { h: 2.4, L: 'AUKSCIAI', b: true, halo: true });
    // šiaurės rodyklė
    const sb = G.bbox(site), ar = u(7), cx = sb.x1 + u(14), cy = sb.y0 + u(8);
    const a = (((p.site && +p.site.north) || 0) * Math.PI) / 180, dir = [Math.sin(a), -Math.cos(a)], nn = [-dir[1], dir[0]];
    const tip = [cx + dir[0] * ar, cy + dir[1] * ar], tail = [cx - dir[0] * ar, cy - dir[1] * ar];
    out.pl([Y(tip), Y([tail[0] + nn[0] * ar * 0.38, tail[1] + nn[1] * ar * 0.38]), Y([cx, cy]), Y([tail[0] - nn[0] * ar * 0.38, tail[1] - nn[1] * ar * 0.38])], 'view', { f: '#111317', L: 'TEKSTAS' });
    out.tx(tip[0] + dir[0] * u(3), -(tip[1] + dir[1] * u(3)) - u(1.2), 'Š', { h: 3.2, L: 'TEKSTAS', b: true });
    // gatvė
    const se = SR.edges.find((x) => x.street);
    if (se) {
      const A = site[se.i], B = site[(se.i + 1) % site.length], mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], c = G.centroid(site);
      const dd = G.dist(mid, c) || 1, o = [mid[0] + ((mid[0] - c[0]) / dd) * u(7), mid[1] + ((mid[1] - c[1]) / dd) * u(7)];
      out.tx(o[0], -o[1], t('Gatvė') + (SR.street && SR.street.guessed ? ' (' + t('pagal įvažiavimą – patikrinti') + ')' : ''), { h: 2.4, L: 'TEKSTAS', col: '#5d6573', halo: true });
    }
    return { out, info: { parking: pk, ground: SR.ground, z0 } };
  }

  function siteNotes(p) {
    const SR = N.Norms.siteReg(p), pk = parking(p), L = SR.lim;
    const z0 = p.site && p.site.z0 != null && p.site.z0 !== '' && isFinite(+p.site.z0) ? +p.site.z0 : null;
    const fence = (N.FENCES || {})[(p.site || {}).fence] || null;
    return [
      `Sklypas ${nf(SR.plot, 1)} m², užstatymo plotas ${nf(SR.foot, 1)} m² (tankis ${nf(SR.cover * 100, 1)} %), intensyvumas ${nf(SR.intens, 2)}, želdynai ${nf(SR.greenShare * 100, 1)} %.`,
      `Atstumai (m) – nuo labiausiai išsikišusio išorinio sienos paviršiaus iki sklypo ribos${L.line ? `; statybos linija ${nf(L.line.v, 2)} m nuo gatvės ribos` : ''}. Sklypo ribų taškų koordinatės LKS-94 – iš kadastro duomenų (patikrinti).`,
      `±0,000 – 1 aukšto švarių grindų lygis${z0 != null ? ` = ${nf(z0, 2)} m (LAS-07)` : '; absoliutinis aukštis LAS-07 – pagal topografinę nuotrauką (patikrinti)'}. Žemės žymės – santykinės, iš reljefo modelio.`,
      `Automobilių vietos: garaže ${pk.garage}, sklype ${pk.outside}. Įvažiavimas iš ${DIRN[SR.street.side] || ''} pusės. Tvora: ${fence ? fence.name.toLowerCase() : 'nenumatyta'}.`,
      (() => { const F = fireAccess(p); return F.street ? `Gaisrų gesinimo automobilių privažiavimas – iš gatvės: iki pastato ${nf(F.dBuild, 1)} m${F.dEntr != null ? ', iki įėjimo ' + nf(F.dEntr, 1) + ' m' : ''} (${F.ok === false ? 'NEATITINKA – > 25 m, reikalingas privažiavimas sklype' : 'leidžiama ≤ 25 m'}, GSPR 148.2 p.); hidrantas – pagal inžinerinių tinklų planą (patikrinti).` : 'Gaisrų gesinimo automobilių privažiavimas – gatvės pusė nenustatyta (prielaida – tikslinama).'; })(),
      'Lietaus vanduo nuo stogo – lietvamzdžiais į infiltracinę sistemą sklype arba lietaus nuotekų tinklus (sprendžiama TDP; patikrinti).',
      'Situacijos planas – PP-SP-01, vertikalusis planas – PP-SP-03, sklypo sutvarkymo planas – PP-SP-04.',
    ];
  }

  /* ===== Gaisrų gesinimo automobilių privažiavimas (8 priedo 2.2.6) =====
     Gaisrinės saugos pagrindiniai reikalavimai (PAGD direktoriaus 2010-12-07 įsak. Nr. 1-338), 148.2 p.: kelias privažiuoti prie pastatų,
     kurių aukščiausio aukšto grindų altitudė ≤ 15 m, gali būti ne toliau kaip 25 m nuo pastato; 148.6 p. – kelio plotis ≥ 3,5 m, aukštis ≥ 4,5 m;
     148.7 p. – aklakelis baigiasi ≥ 12×12 m aikštele. Tikrinta 2011–2014 m. suvestinėje redakcijoje (e-seimas); galiojanti redakcija – TODO-patikrinti. */
  const FIRE_LIM = { road: 25, width: 3.5, turn: 12, hMax: 15 };
  function fireAccess(p) {
    const G = N.G, SR = N.Norms.siteReg(p), site = N.sitePolygon(p);
    const se = SR.edges.find((x) => x.street);
    const res = { street: !!se, guessed: !!(SR.street && SR.street.guessed), lim: FIRE_LIM, dBuild: null, dEntr: null, door: null, ok: null, hTop: null, drvW: null };
    if (!se) return res;
    const a = site[se.i], b = site[(se.i + 1) % site.length];
    const verts = footPolys(p).flatMap((x) => x.q);
    if (verts.length) res.dBuild = Math.min(...verts.map((v) => G.proj(a, b, v).d)) / 100;
    // įėjimas: lauko durys pirmame aukšte, artimiausios gatvei
    try {
      const g = N.levelGeom(p, 0);
      g.openings.filter((x) => x.o && x.o.kind === 'door' && (N.DOOR_TYPES[x.o.type] || {}).ext).forEach((x) => {
        const c = N.openingFrame(x).c, d = G.proj(a, b, c).d / 100;
        if (res.dEntr == null || d < res.dEntr) { res.dEntr = d; res.door = { x: c[0], y: c[1], name: (N.DOOR_TYPES[x.o.type] || {}).name || 'durys' }; }
      });
    } catch (e) { /* be durų */ }
    const lv = N.groundLevels(p), top = lv.length ? Math.max(...lv) : 0;
    res.hTop = N.levelZ(p, top) / 100; // aukščiausio aukšto grindys nuo ±0,000 (≈ nuo privažiavimo, patikrinti)
    const drv = p.rooms.filter((r) => r.type === 'driveway' && r.level <= 0 && r.pts.length >= 3);
    if (drv.length) res.drvW = Math.min(...drv.map((r) => (r.pw ? r.pw : Math.min(G.bbox(r.pts).w, G.bbox(r.pts).h)) / 100));
    res.ok = res.dBuild == null ? null : res.hTop <= FIRE_LIM.hMax ? res.dBuild <= FIRE_LIM.road : null;
    return res;
  }
  PP.fireAccess = fireAccess;
  function fireText(p) {
    const F = fireAccess(p);
    if (!F.street) return { F, lines: ['Gatvės pusė nenustatyta – gaisrų gesinimo automobilių privažiavimo atstumo apskaičiuoti negalima (prielaida – tikslinama).'], bad: false };
    const L = [];
    L.push(`Gaisrų gesinimo ir gelbėjimo automobiliai privažiuoja gatve${F.guessed ? ' (gatvės pusė nustatyta pagal įvažiavimą)' : ''}: atstumas nuo gatvės sklypo ribos iki pastato ${nf(F.dBuild, 1)} m${F.dEntr != null ? `, iki įėjimo (${String(F.door.name).toLowerCase()}) ${nf(F.dEntr, 1)} m` : ''}.`);
    const bad = F.ok === false;
    if (F.ok === true) L.push(`Atitinka: pastatui, kurio aukščiausio aukšto grindys ${nf(F.hTop, 2)} m ≤ 15 m, kelias gali būti ne toliau kaip 25 m nuo pastato (Gaisrinės saugos pagrindiniai reikalavimai, 148.2 p.).`);
    else if (bad) L.push(`NEATITINKA: ${nf(F.dBuild, 1)} m > 25 m (Gaisrinės saugos pagrindiniai reikalavimai, 148.2 p.) – sklype reikalingas privažiavimas gaisrų gesinimo automobiliams: ne siauresnis kaip 3,5 m, aukštis ne mažesnis kaip 4,5 m (148.6 p.), aklakelio gale – ne mažesnė kaip 12×12 m aikštelė (148.7 p.)${F.drvW != null ? `; įvažiavimo plotis modelyje ~${nf(F.drvW, 1)} m${F.drvW < 3.5 ? ' – per siauras' : ''}` : ''}.`);
    else L.push('Aukščiausio aukšto grindys > 15 m – privažiavimo reikalavimai pagal 148.3–148.8 p. (prielaida – tikslinama).');
    L.push('Taikyta Gaisrinės saugos pagrindinių reikalavimų (PAGD 2010-12-07 įsak. Nr. 1-338) 148 p. redakcija – galiojanti redakcija – prielaida, tikslinama; artimiausias hidrantas – pagal inžinerinių tinklų planą (patikrinti).');
    return { F, lines: L, bad };
  }
  PP.fireText = fireText;

  /* ===== Situacijos planas (8 priedo 2.2.1, M 1:1000–1:20 000) – schema be topografinio pagrindo ===== */
  function lksOf(p) {
    const L = p.site && p.site.lks && Array.isArray(p.site.lks.pts) ? p.site.lks.pts : null;
    if (!L) return null;
    const site = N.sitePolygon(p);
    const m = site.map((v) => { const q = L.reduce((b2, x) => { const d = Math.hypot(x.x - v[0], x.y - v[1]); return !b2 || d < b2.d ? { d, x } : b2; }, null); return q && q.d < 5 ? q.x : null; });
    return m.some((x) => !x) ? null : m;
  }
  PP.lksOf = lksOf;
  function situOut(p, S) {
    const D = N.Drawings, G = N.G, { Out } = D.lib;
    const out = new Out(S), Y = (q) => [q[0], -q[1]], u = (mm) => out.u(mm);
    const site = N.sitePolygon(p), sb = G.bbox(site), c = [(sb.x0 + sb.x1) / 2, (sb.y0 + sb.y1) / 2];
    const SR = N.Norms.siteReg(p);
    const R = 12000; // ~120 m aplink sklypą
    // gretimi sklypai – sklypo ribų tęsiniai (sąlyginai)
    site.forEach((v, i) => {
      const w = site[(i + 1) % site.length], L = G.dist(v, w) || 1, d = [(w[0] - v[0]) / L, (w[1] - v[1]) / L];
      out.ln(Y([w[0], w[1]]), Y([w[0] + d[0] * R * 0.5, w[1] + d[1] * R * 0.5]), 'thin', { L: 'SKLYPAI', col: '#9aa0a8', dash: true });
      out.ln(Y([v[0], v[1]]), Y([v[0] - d[0] * R * 0.5, v[1] - d[1] * R * 0.5]), 'thin', { L: 'SKLYPAI', col: '#9aa0a8', dash: true });
    });
    // gatvė – juosta už gatvės ribos
    const se = SR.edges.find((x) => x.street);
    if (se) {
      const a = site[se.i], b = site[(se.i + 1) % site.length], L = G.dist(a, b) || 1, d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      let n = [-d[1], d[0]]; const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (G.inPoly([mid[0] + n[0] * 50, mid[1] + n[1] * 50], site)) n = [-n[0], -n[1]];
      const W = 1200, A0 = [mid[0] - d[0] * R, mid[1] - d[1] * R], B0 = [mid[0] + d[0] * R, mid[1] + d[1] * R];
      const off = (q, k) => [q[0] + n[0] * k, q[1] + n[1] * k];
      out.pl([A0, B0, off(B0, W), off(A0, W)].map(Y), 'thin', { f: '#e3e5e8', col: '#9aa0a8', L: 'GATVE' });
      out.ln(Y(off(A0, W / 2)), Y(off(B0, W / 2)), 'thin', { L: 'GATVE', col: '#ffffff', dash: true });
      const ang = Math.atan2(d[1], d[0]); let rot = (-ang * 180) / Math.PI; if (rot > 90) rot -= 180; if (rot < -90) rot += 180;
      const tp = off([mid[0] + d[0] * R * 0.55, mid[1] + d[1] * R * 0.55], W / 2);
      out.tx(tp[0], -tp[1] - u(1), 'Gatvė', { h: 2.4, L: 'TEKSTAS', col: '#5d6573', rot, halo: true });
    }
    // kaimyniniai pastatai – sąlyginai (kaip 3D kontekste), kai įjungti
    if (p.site && p.site.neighbors && N.Terrain && N.Terrain.siteOf) {
      const S0 = N.Terrain.siteOf(p), side = p.site.street || 'S', cx = S0.x + S0.w / 2, cy = S0.y + S0.d / 2, sp = [];
      if (side === 'S' || side === 'N') sp.push([S0.x - 1100, cy, 'y'], [S0.x + S0.w + 1100, cy, 'y'], [cx, side === 'S' ? S0.y - 1100 : S0.y + S0.d + 1100, 'x']);
      else sp.push([cx, S0.y - 1100, 'x'], [cx, S0.y + S0.d + 1100, 'x'], [side === 'E' ? S0.x - 1100 : S0.x + S0.w + 1100, cy, 'y']);
      sp.forEach(([x, y, ax]) => { const w = ax === 'x' ? 1200 : 900, d = ax === 'x' ? 900 : 1200; out.pl(G.rectPts(x - w / 2, y - d / 2, w, d).map(Y), 'thin', { f: '#c9c6bf', col: '#8a8f97', L: 'KAIMYNAI' }); });
    }
    // sklypas ir projektuojamas pastatas
    out.pl(site.map(Y), 'thin', { f: '#fbe3e1', col: '#fbe3e1', L: 'SKLYPAS' });
    footPolys(p).filter((x) => x.li === 0 || N.groundLevels(p)[0] === x.li).forEach(({ q }) => out.pl(q.map(Y), 'thin', { f: '#2f3236', col: '#2f3236', L: 'PASTATAS' }));
    out.pl(site.map(Y), 'cut', { L: 'SKLYPAS', col: '#c62828' });
    const lks = lksOf(p);
    site.forEach((v, i) => {
      const k = 1 + u(3) / Math.max(1, G.dist(v, c)), w = [c[0] + (v[0] - c[0]) * k, c[1] + (v[1] - c[1]) * k];
      out.tx(w[0], -w[1] - u(0.8), String(i + 1), { h: 2, L: 'TEKSTAS', col: '#c62828', b: true, halo: true });
    });
    out.ln(Y([sb.x1, c[1]]), Y([sb.x1 + 2200, c[1] - 600]), 'thin', { L: 'TEKSTAS' });
    out.tx(sb.x1 + 2300, -(c[1] - 600) - u(0.7), 'Projektuojamas sklypas', { h: 2.2, L: 'TEKSTAS', b: true, a: 'start', halo: true });
    // šiaurės rodyklė
    const ar = u(7), nx = sb.x1 + R * 0.35, ny = sb.y0 - R * 0.2;
    const an = (((p.site && +p.site.north) || 0) * Math.PI) / 180, dir = [Math.sin(an), -Math.cos(an)], nn = [-dir[1], dir[0]];
    const tip = [nx + dir[0] * ar, ny + dir[1] * ar], tail = [nx - dir[0] * ar, ny - dir[1] * ar];
    out.pl([Y(tip), Y([tail[0] + nn[0] * ar * 0.38, tail[1] + nn[1] * ar * 0.38]), Y([nx, ny]), Y([tail[0] - nn[0] * ar * 0.38, tail[1] - nn[1] * ar * 0.38])], 'view', { f: '#111317', L: 'TEKSTAS' });
    out.tx(tip[0] + dir[0] * u(3), -(tip[1] + dir[1] * u(3)) - u(1.2), 'Š', { h: 3.2, L: 'TEKSTAS', b: true });
    // mastelio liniuotė 0–20–40 m
    const bx = sb.x0 - R * 0.35, by = sb.y1 + R * 0.3;
    [0, 1, 2, 3, 4].forEach((k) => { if (k < 4) out.rect(bx + k * 1000, -(by), bx + (k + 1) * 1000, -(by) - u(1.2), 'thin', { f: k % 2 ? '#ffffff' : '#111317', L: 'TEKSTAS' }); out.tx(bx + k * 1000, -by + u(1.2), String(k * 10), { h: 1.8, L: 'TEKSTAS' }); });
    out.tx(bx + 4000 + u(4), -by - u(0.6), 'm', { h: 1.8, L: 'TEKSTAS', a: 'start' });
    // be topografinio pagrindo – įspėjimas
    out.tx(c[0], -(sb.y1 + R * 0.42), 'Be topografinio pagrindo – papildyti iš REGIA / Geoportal', { h: 3, L: 'TEKSTAS', col: '#c62828', b: true, halo: true });
    return { out, info: { lks: lks ? lks.map((q) => [q.X, q.Y]) : null, n: site.length } };
  }
  function situNotes(p, info) {
    const I = info || {}, SR = N.Norms.siteReg(p);
    const lines = [
      'Situacijos planas – schema be topografinio pagrindo: papildyti iš REGIA / Geoportal (ortofotografinis ar topografinis pagrindas, gatvių pavadinimai, gretimi sklypai ir pastatai).',
      `Sklypo plotas ${nf(SR.plot, 1)} m²; gatvė – ${DIRN[SR.street.side] || '—'} pusėje${SR.street.guessed ? ' (nustatyta pagal įvažiavimą)' : ''}; gretimų sklypų ribos ir pastatai pavaizduoti sąlyginai.`,
    ];
    if (I.lks) lines.push('Sklypo ribų taškai LKS-94 (X – šiaurė, Y – rytai, m): ' + I.lks.map((q, i) => `${i + 1}: ${q[0].toFixed(2)}; ${q[1].toFixed(2)}`).join(' · ') + '.');
    else lines.push('LKS-94 koordinačių nėra – importuokite sklypo ribų taškus (Sklypas → Ribų taškai LKS-94) arba papildykite iš kadastro duomenų.');
    return lines;
  }

  /* ===== Vertikalusis planas ir sklypo sutvarkymo planas (8 priedo 2.2) ===== */
  const z0Of = (p) => (p.site && p.site.z0 != null && p.site.z0 !== '' && isFinite(+p.site.z0) ? +p.site.z0 : null);
  const natOf = (p, x, y) => { try { const g = N.Terrain && N.Terrain.natural ? N.Terrain.natural(p, x, y) : 0; return isFinite(g) ? g : 0; } catch (e) { return 0; } };
  /** Aukščio užrašas: absoliutus (LAS-07), kai žinomas ±0,000, kitaip santykinis. */
  const hTxt = (p, cm) => { const z0 = z0Of(p); return z0 != null ? nf(z0 + cm / 100, 2) : lvTxt(cm); };
  /** Bendras pagrindas: sklypo riba, pastatas, dangos (op – permatomumas), želdiniai. */
  function baseOut(p, S, o) {
    const D = N.Drawings, G = N.G, { Out } = D.lib;
    const out = new Out(S), Y = (q) => [q[0], -q[1]], u = (mm) => out.u(mm);
    const site = N.sitePolygon ? N.sitePolygon(p) : G.rectPts(p.site.x, p.site.y, p.site.w, p.site.d);
    const zones = p.rooms.filter((r) => N.isOutdoor(r) && r.level <= 0 && r.pts.length >= 3);
    if (o.lawn) out.pl(site.map(Y), 'thin', { f: '#e6f2dc', col: '#e6f2dc', L: 'ZELDINIAI' }); // veja – visa neužstatyta sklypo dalis
    zones.forEach((r) => out.pl(r.pts.map(Y), 'thin', Object.assign({ f: OUT_COL[r.type] || '#eeeeee', L: 'APLINKA' }, o.op != null ? { op: o.op } : {})));
    const trees = p.items.filter((it) => TREES.includes(it.cat));
    if (o.trees) trees.forEach((it) => {
      const r = Math.max(30, (it.w || 200) / 2), pts = [];
      for (let k = 0; k < 18; k++) pts.push([it.x + r * Math.cos((k / 18) * 2 * Math.PI), -(it.y + r * Math.sin((k / 18) * 2 * Math.PI))]);
      out.pl(pts, 'thin', { f: '#bcdcae', L: 'ZELDINIAI' });
    });
    const fp = footPolys(p);
    fp.filter((x) => x.li === 0 || N.groundLevels(p)[0] === x.li).forEach(({ q }) => out.pl(q.map(Y), 'thin', { f: '#d5d9df', col: '#d5d9df', L: 'PASTATAS' }));
    try { D.primsFor(p, 'roof', 0, S).a.forEach((e) => { if (e.t === 'pl' && e.L !== 'MATMENYS' && e.L !== 'TEKSTAS' && !/^dim/.test(e.st) && !e.dxfOnly) out.a.push(Object.assign({}, e, { L: 'STOGAS', f: undefined, pat: undefined, st: 'thin' })); }); } catch (e) { /* be stogo plano */ }
    out.pl(site.map(Y), 'cut', { L: 'SKLYPAS', col: '#c62828' });
    // šiaurės rodyklė
    const sb = G.bbox(site), ar = u(7), cx = sb.x1 + u(14), cy = sb.y0 + u(8);
    const a = (((p.site && +p.site.north) || 0) * Math.PI) / 180, dir = [Math.sin(a), -Math.cos(a)], nn = [-dir[1], dir[0]];
    const tip = [cx + dir[0] * ar, cy + dir[1] * ar], tail = [cx - dir[0] * ar, cy - dir[1] * ar];
    out.pl([Y(tip), Y([tail[0] + nn[0] * ar * 0.38, tail[1] + nn[1] * ar * 0.38]), Y([cx, cy]), Y([tail[0] - nn[0] * ar * 0.38, tail[1] - nn[1] * ar * 0.38])], 'view', { f: '#111317', L: 'TEKSTAS' });
    out.tx(tip[0] + dir[0] * u(3), -(tip[1] + dir[1] * u(3)) - u(1.2), 'Š', { h: 3.2, L: 'TEKSTAS', b: true });
    return { out, Y, u, site, zones, trees, fp, G };
  }

  /** Vertikalusis planas: esamo reljefo horizontalės, projektinės / esamos žemės žymės, nuolydžiai, atraminės sienutės, ±0,000. */
  function vertOut(p, S) {
    const B = baseOut(p, S, { op: 0.35, trees: false }), { out, Y, u, site, fp, G } = B;
    const T = N.Terrain;
    // esamo reljefo horizontalės
    let cont = { step: 0, segs: [] };
    try { cont = T && T.contours ? T.contours(p) : cont; } catch (e) { /* lygus */ }
    const labeled = new Set();
    cont.segs.forEach(([a, b, lv]) => {
      out.ln(Y(a), Y(b), 'thin', { L: 'RELJEFAS', col: '#a0794f', dash: true });
      if (!labeled.has(lv) && G.dist(a, b) > 20) {
        labeled.add(lv);
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        out.tx(m[0], -m[1] + u(0.6), hTxt(p, lv), { h: 1.5, L: 'RELJEFAS', col: '#a0794f', halo: true });
      }
    });
    // žymių tinklelis: projektinė (viršuje, juoda) / esama (apačioje, pilka)
    const sb = G.bbox(site), hr = T && T.houseRect ? T.houseRect(p) : null;
    const nx = Math.max(3, Math.min(7, Math.round(sb.w / 600))), ny = Math.max(3, Math.min(7, Math.round(sb.h / 600)));
    const spot = (q) => {
      const ng = groundOf(p, q[0], q[1]), ne = natOf(p, q[0], q[1]);
      out.ln(Y([q[0] - u(0.8), q[1]]), Y([q[0] + u(0.8), q[1]]), 'thin', { L: 'AUKSCIAI' });
      out.ln(Y([q[0], q[1] - u(0.8)]), Y([q[0], q[1] + u(0.8)]), 'thin', { L: 'AUKSCIAI' });
      out.tx(q[0] + u(1.1), -q[1] + u(0.5), hTxt(p, ng), { h: 1.6, L: 'AUKSCIAI', a: 'start', b: true, halo: true });
      out.ln(Y([q[0] + u(1.1), q[1] + u(0.25)]), Y([q[0] + u(8.6), q[1] + u(0.25)]), 'thin', { L: 'AUKSCIAI' });
      out.tx(q[0] + u(1.1), -q[1] - u(2.3), hTxt(p, ne), { h: 1.6, L: 'AUKSCIAI', a: 'start', col: '#6b7280', halo: true });
    };
    let nSpots = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const q = [sb.x0 + ((i + 0.5) * sb.w) / nx, sb.y0 + ((j + 0.5) * sb.h) / ny];
      if (!G.inPoly(q, site)) continue;
      if (hr && q[0] > hr.x0 - 150 && q[0] < hr.x1 + 150 && q[1] > hr.y0 - 150 && q[1] < hr.y1 + 150) continue;
      spot(q); nSpots++;
    }
    // pastato kampai
    const verts = fp.flatMap((x) => x.q), fb = verts.length ? G.bbox(verts) : sb;
    if (verts.length) [[fb.x0, fb.y0], [fb.x1, fb.y0], [fb.x1, fb.y1], [fb.x0, fb.y1]].forEach((c) => { const v = verts.reduce((b, q) => (G.dist(q, c) < G.dist(b, c) ? q : b), verts[0]); const d = [Math.sign(v[0] - (fb.x0 + fb.x1) / 2), Math.sign(v[1] - (fb.y0 + fb.y1) / 2)]; spot([v[0] + d[0] * 60, v[1] + d[1] * 60]); nSpots++; });
    // nuolydžiai nuo pastato: projektinė žemė 0,6 m ir 3,6 m nuo sienos kiekvienoje pusėje
    const slopes = [];
    if (verts.length) {
      const cxm = (fb.x0 + fb.x1) / 2, cym = (fb.y0 + fb.y1) / 2;
      [[[cxm, fb.y1], [0, 1]], [[cxm, fb.y0], [0, -1]], [[fb.x1, cym], [1, 0]], [[fb.x0, cym], [-1, 0]]].forEach(([c, d]) => {
        const A = [c[0] + d[0] * 60, c[1] + d[1] * 60], Bq = [c[0] + d[0] * 360, c[1] + d[1] * 360];
        if (!G.inPoly(Bq, site)) return;
        const za = groundOf(p, A[0], A[1]), zb = groundOf(p, Bq[0], Bq[1]), i = ((za - zb) / 300) * 100;
        slopes.push(i);
        const down = i >= 0 ? [A, Bq] : [Bq, A], ang = Math.atan2(down[1][1] - down[0][1], down[1][0] - down[0][0]), al = u(1.6);
        out.ln(Y(down[0]), Y(down[1]), 'thin', { L: 'NUOLYDZIAI', col: '#2340ff' });
        const P = down[1];
        out.pl([Y(P), Y([P[0] - al * Math.cos(ang + 0.35), P[1] - al * Math.sin(ang + 0.35)]), Y([P[0] - al * Math.cos(ang - 0.35), P[1] - al * Math.sin(ang - 0.35)])], 'thin', { f: '#2340ff', L: 'NUOLYDZIAI' });
        const m = [(A[0] + Bq[0]) / 2 + Math.abs(d[1]) * u(2.5), (A[1] + Bq[1]) / 2 + Math.abs(d[0]) * u(2.5)];
        out.tx(m[0], -m[1], 'i = ' + nf(Math.abs(i), 1) + ' %', { h: 1.6, L: 'NUOLYDZIAI', col: '#2340ff', halo: true, a: 'start' });
      });
    }
    // atraminės sienutės
    let rw = [];
    try { rw = T && T.retainingWalls ? T.retainingWalls(p) || [] : []; } catch (e) { rw = []; }
    rw = rw.filter((w) => w.a && w.b);
    rw.forEach((w) => out.ln(Y(w.a), Y(w.b), 'cut', { L: 'ATRAMINES', col: '#5d4037' }));
    const rwLen = rw.reduce((s2, w) => s2 + (w.L || G.dist(w.a, w.b)), 0) / 100, rwH = rw.reduce((m, w) => Math.max(m, w.h || 0), 0) / 100;
    if (rw.length) { const w = rw.reduce((a2, b2) => ((b2.h || 0) > (a2.h || 0) ? b2 : a2)); out.tx((w.a[0] + w.b[0]) / 2, -((w.a[1] + w.b[1]) / 2) + u(1.6), 'atraminė sienutė, h iki ' + nf(rwH, 2) + ' m', { h: 1.6, L: 'TEKSTAS', col: '#5d4037', halo: true }); }
    const z0 = z0Of(p);
    out.tx((fb.x0 + fb.x1) / 2, -(fb.y0 + fb.y1) / 2 + u(1), '±0,000', { h: 2.6, L: 'AUKSCIAI', b: true, halo: true });
    out.tx((fb.x0 + fb.x1) / 2, -(fb.y0 + fb.y1) / 2 - u(2.6), z0 != null ? '= ' + nf(z0, 2) + ' (LAS-07)' : '(absoliutinis – pagal topo nuotrauką)', { h: 1.7, L: 'AUKSCIAI', col: '#5d6573', halo: true });
    let ew = null;
    try { ew = T && T.earthworks ? T.earthworks(p) : null; } catch (e) { ew = null; }
    return { out, info: { spots: nSpots, contours: cont.segs.length, step: cont.step, slopes, retaining: rw.length, rwLen, rwH, ew, z0 } };
  }
  function vertNotes(p, info) {
    const z0 = z0Of(p), I = info || {}, ew = I.ew;
    return [
      `Žymės: viršuje – projektinis žemės paviršius (juoda), apačioje – esamas (pilka); ${z0 != null ? 'absoliutiniai aukščiai LAS-07, ±0,000 = ' + nf(z0, 2) + ' m' : 'santykiniai aukščiai nuo ±0,000 (absoliutinis aukštis – pagal topografinę nuotrauką, patikrinti)'}.`,
      I.contours ? `Esamo reljefo horizontalės kas ${nf((I.step || 0) / 100, 2)} m (rudas punktyras) – iš reljefo modelio taškų; tikslios – pagal topografinę nuotrauką (patikrinti).` : 'Sklypas modelyje lygus – horizontalių nėra; esamas reljefas – pagal topografinę nuotrauką (patikrinti).',
      `Nuolydžiai nuo pastato (mėlyna rodyklė – vandens nuotėkio kryptis): ${(I.slopes || []).length ? (I.slopes || []).map((v) => nf(Math.abs(v), 1) + ' %').join(', ') : '—'}; rekomenduojama ne mažiau kaip 2 % nuo pastato (patikrinti).`,
      `Atraminės sienutės: ${I.retaining ? 'ilgis ~' + nf(I.rwLen || 0, 1) + ' m, aukštis iki ' + nf(I.rwH || 0, 2) + ' m' : 'nėra'}.${ew ? ` Žemės darbai (apytiksliai): iškasa ${nf(ew.cutAll != null ? ew.cutAll : ew.cut || 0, 1)} m³, pylimas ${nf(ew.fillAll != null ? ew.fillAll : ew.fill || 0, 1)} m³ (patikrinti).` : ''}`,
      'Lietaus vanduo – paviršiumi nuo pastato į vejas / infiltraciją sklype; ant kaimyninių sklypų nenukreipiamas (sprendžiama TDP; patikrinti).',
    ];
  }

  /** Sklypo sutvarkymo (želdinimo) planas: dangos, vejos, želdiniai su kiekių suvestine.
      V2-E8: piešiama iš tų pačių aplinkos objektų kaip sąmata ir 3D (N.Core.site.derive): poligonai, linijos (tvora su stulpais ir vartais,
      gyvatvorės, sienutės), taškai (augalai Ž1…, šviestuvai, lauko baldai); kiekių suvestinė – iš tų pačių kiekių. */
  const SITE_COL = { lawn: '#d6ebc8', bed: '#e7d3b5', paving: '#dcd7cd', deck: '#e9d4b2', pool: '#b5dbf0' };
  function landOut(p, S) {
    const B = baseOut(p, S, { trees: false, lawn: true }), { out, u, zones, G } = B;
    const Y = (q) => [q[0], -q[1]];
    const sum = {};
    zones.forEach((r) => {
      const nm = (N.ROOM_TYPES[r.type] || {}).name || r.name || r.type, a = G.absArea(r.pts) / 1e4;
      sum[nm] = (sum[nm] || 0) + a;
      const c = N.labelPoint ? N.labelPoint(r.pts) : G.centroid(r.pts), bb = G.bbox(r.pts);
      if (Math.min(bb.w, bb.h) > u(6)) {
        out.tx(c[0], -c[1] + u(0.6), r.name || nm, { h: 1.8, L: 'TEKSTAS', halo: true });
        out.tx(c[0], -c[1] - u(1.8), nf(a, 1) + ' m²', { h: 1.6, L: 'TEKSTAS', col: '#5d6573', halo: true });
      }
    });
    const SD = N.Core && N.Core.site ? N.Core.site.derive(p) : { objs: [] }, drawn = [], cnt = {}, qty = {};
    const circle = (c, r, k = 18) => { const pts = []; for (let i = 0; i < k; i++) pts.push([c[0] + r * Math.cos((i / k) * 2 * Math.PI), -(c[1] + r * Math.sin((i / k) * 2 * Math.PI))]); return pts; };
    const addQ = (k, v) => { if (v > 0) qty[k] = (qty[k] || 0) + v; };
    let zn = 0;
    SD.objs.forEach((o) => {
      const pts = o.geom.pts, q = o.q || {};
      if (o.cfg && o.cfg.rest) { addQ('veja (likusi), m²', q.area); drawn.push(o.id); return; } // likusi veja – visas sklypo fonas (baseOut)
      if (o.geom.t === 'polygon') {
        if (!o.linked || o.item) {
          out.pl(pts.map(Y), 'thin', { f: SITE_COL[o.kind] || '#eeeeee', L: 'APLINKA' });
          if (!o.linked) { const nm = (N.Core.site.KINDS[o.kind] || {}).name || o.kind; sum[nm] = (sum[nm] || 0) + (q.area || 0); const c = G.centroid(pts); out.tx(c[0], -c[1], nf(q.area || 0, 1) + ' m²', { h: 1.5, L: 'TEKSTAS', col: '#5d6573', halo: true }); }
        }
        if (o.kind === 'paving') { addQ('dangos, m²', q.area); addQ('skalda, m³', q.gravel); addQ('smėlis, m³', q.sand); addQ('iškasa, m³', q.excavation); addQ('bortai, m', q.border); }
        if (o.kind === 'deck') { addQ('terasos, m²', q.area); addQ('terasos sijos, m', q.joists); addQ('terasos poliai, vnt.', q.piles); }
        if (o.kind === 'lawn') { addQ('vejos zonos, m²', q.area); addQ('derlingas gruntas, m³', q.topsoil); }
        if (o.kind === 'bed') { addQ('gėlynai, m²', q.area); addQ('gėlynų augalai, vnt.', q.plants); }
        if (o.kind === 'pool') { addQ('baseinai, m²', q.area); addQ('baseino iškasa, m³', q.excavation); }
      } else if (o.geom.t === 'line') {
        const closed = !!o.geom.closed, segs = [];
        for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) segs.push([pts[i], pts[(i + 1) % pts.length]]);
        if (o.kind === 'fence') {
          // tvora – tik ruožai be vartų; stulpai – taškai
          const L = (q.len || 0) * 100;
          (q.runs || []).forEach(([s0, s1]) => {
            const n = Math.max(2, Math.ceil((s1 - s0) / 100));
            const pl = []; for (let k = 0; k <= n; k++) { const sx = s0 + ((s1 - s0) * k) / n; pl.push(Y(N.Core.site.pointAt(pts, closed, ((sx % L) + L) % L))); }
            out.pl(pl, 'thin', { c: false, L: 'TVORA', col: '#37474f', dash: true });
          });
          (q.postsAt || []).forEach((v) => out.pl(circle(v, u(0.35), 8), 'thin', { f: '#37474f', L: 'TVORA' }));
          addQ('tvora, m', q.fence); addQ('tvoros stulpai, vnt.', q.posts); addQ('vartai, vnt.', q.gates); addQ('varteliai, vnt.', q.wickets);
        } else {
          segs.forEach(([a2, b2]) => out.ln(Y(a2), Y(b2), o.kind === 'wall' ? 'cut' : 'view', { L: o.kind === 'wall' ? 'ATRAMINES' : 'ZELDINIAI', col: o.kind === 'wall' ? '#5d4037' : '#2e6b2e' }));
          if (o.kind === 'hedge') { addQ('gyvatvorės, m', q.len); addQ('gyvatvorės augalai, vnt.', q.plants); }
          if (o.kind === 'wall') addQ('atraminės sienutės, m', q.len);
        }
      } else {
        const v = pts[0], c = o.item ? N.ITEMS[o.item.cat] || {} : N.ITEMS[o.cfg.cat] || {};
        if (o.kind === 'plant') {
          const w = N.Core.site.plantDims(p, o).w; // laja pagal rodomus metus (Modulis B)
          out.pl(circle(v, Math.max(30, (w || 200) / 2)), 'thin', { f: '#bcdcae', L: 'ZELDINIAI' });
          zn++; out.tx(v[0], -v[1] - u(0.8), 'Ž' + zn, { h: 1.4, L: 'TEKSTAS', col: '#2e6b2e', halo: true });
          const nm = (q.species || c.name || o.cfg.cat) + (q.plantH ? ` (sodinant ~${nf(q.plantH / 100, 1)} m, brandus ~${nf(q.matureH / 100, 1)} m)` : ''); cnt[nm] = (cnt[nm] || 0) + 1;
        } else if (o.kind === 'light') {
          out.pl(circle(v, u(0.6), 10), 'thin', { f: '#ffd54f', L: 'APSVIETIMAS' });
          addQ('lauko šviestuvai, vnt.', 1); addQ('šviestuvų kabelis, m', q.cable);
        } else {
          const r = u(0.6); out.pl([Y([v[0] - r, v[1] - r]), Y([v[0] + r, v[1] - r]), Y([v[0] + r, v[1] + r]), Y([v[0] - r, v[1] + r])], 'thin', { f: '#cfd8dc', L: 'MAZOJI' });
          addQ('mažoji architektūra ir lauko baldai, vnt.', 1);
        }
      }
      drawn.push(o.id);
    });
    const SR = N.Norms.siteReg(p);
    return { out, info: { zones: sum, plants: cnt, qty, drawn, objects: SD.objs.length, green: SR.green, greenShare: SR.greenShare } };
  }
  function landNotes(p, info) {
    const I = info || {}, fence = (N.FENCES || {})[(p.site || {}).fence] || null;
    const z = Object.entries(I.zones || {}).map(([k, v]) => k + ' ' + nf(v, 1) + ' m²').join(', ');
    const pl = Object.entries(I.plants || {}).map(([k, v]) => k + ' ' + v + ' vnt.').join(', ');
    return [
      `Dangos ir aikštelės: ${z || '—'}.`,
      `Želdynai ${nf(I.green || 0, 1)} m² (${nf((I.greenShare || 0) * 100, 1)} % sklypo): veja ir želdiniai; ${pl ? 'želdiniai (Ž1…): ' + pl : 'naujų želdinių modelyje nėra'}`.replace(/\.?$/, '.'),
      `Tvora: ${fence ? fence.name.toLowerCase() : 'nenumatyta'}; vartai ir varteliai – įvažiavimo vietoje (patikrinti).`,
      ...(Object.keys(I.qty || {}).length ? [`Kiekiai (tie patys kaip sąmatoje): ${Object.entries(I.qty).map(([k, v]) => k + ' ' + nf(v, /vnt/.test(k) ? 0 : 1)).join('; ')}.`] : []),
      ...(N.Core && N.Core.site && N.Core.site.plantFindings ? N.Core.site.plantFindings(p) : []).slice(0, 4).map((f) => `Želdiniai: ${f.text} (prielaida – tikslinama).`),
      'Esami medžiai, jų kirtimas ar persodinimas – pagal topografinę nuotrauką ir savivaldybės leidimą (patikrinti).',
      'Želdinių rūšys, dangų konstrukcijos ir mažoji architektūra – sprendžiama TDP (patikrinti).',
    ];
  }

  function register() {
    const D = N.Drawings;
    if (!D || !D.kinds || D.kinds.site) return;
    D.kinds.site = {
      build: (p, arg, S) => siteOut(p, S),
      title: () => 'Sklypo planas',
      num: () => 'PP-SP-02',
      notes: (p) => siteNotes(p),
      list: () => [], // tik PP pakete (brėžinių komplektas ir DXF nekeičiami)
      scales: [500, 1000],
      sub: 'Atstumai metrais, aukščiai metrais nuo ±0,000',
    };
    D.kinds.situ = { build: (p, arg, S) => situOut(p, S), title: () => 'Situacijos planas', num: () => 'PP-SP-01', notes: (p, a, info) => situNotes(p, info), list: () => [], scales: [2000], sub: 'Schema be topografinio pagrindo' };
    D.kinds.vert = { build: (p, arg, S) => vertOut(p, S), title: () => 'Vertikalusis planas', num: () => 'PP-SP-03', notes: (p, a, info) => vertNotes(p, info), list: () => [], scales: [200, 500, 1000], sub: 'Aukščiai metrais' };
    D.kinds.land = { build: (p, arg, S) => landOut(p, S), title: () => 'Sklypo sutvarkymo planas', num: () => 'PP-SP-04', notes: (p, a, info) => landNotes(p, info), list: () => [], scales: [200, 500], sub: 'Plotai m²' };
  }
  PP.register = register;
  if (N.Drawings) register(); else document.addEventListener('DOMContentLoaded', register);

  /* ================= Duomenys iš modelio ================= */
  const MAT = (id) => (id && N.MAT && N.MAT[id]) || null;
  const matTxt = (id) => { const m = MAT(id); return m ? m.name + (m.code ? ' (' + m.code + ')' : '') + (m.color ? ', ' + String(m.color).toUpperCase() : '') : '—'; };
  function grossVolume(p, A) {
    // išorinis tūris: Σ aukšto statybinis plotas (N.Norms.areas, išorinis kontūras) × (aukštis + perdanga) + ½ · užstatymas · (kraigas − karnizas)
    let v = 0;
    A.levels.forEach((l) => { const L = N.getLevel(p, l.li); if (L && l.gross) v += l.gross * ((L.height || 280) + (L.slab || 30)) / 100; });
    const SR = N.Norms.siteReg(p), rt = N.ROOF_TYPES[p.roof.type] || {};
    if (!rt.flat) v += 0.5 * A.footprint * Math.max(0, SR.ridge - SR.eave);
    return v;
  }
  /** Bendrieji statinio rodikliai (5 priedas). src – kelias N.Norms rezultate (testas palygina), 'calc' – PP modulio įvertis. */
  function tepRows(p) {
    const C = N.Norms.cached || N.Norms, A = C.areas(p), E = C.energy(p), SR = N.Norms.siteReg(p);
    const under = A.levels.filter((l) => l.li < 0 && l.all > 0).length;
    const R = (key, label, unit, value, digits, src) => ({ key, label, unit, value, digits, src, txt: typeof value === 'number' ? nf(value, digits) : String(value) });
    return [
      R('plot', 'Sklypo plotas', 'm²', SR.plot, 1, 'siteReg.plot'),
      R('foot', 'Užstatymo plotas', 'm²', SR.foot, 1, 'siteReg.foot'),
      R('cover', 'Užstatymo tankis', '%', SR.cover * 100, 1, 'siteReg.cover*100'),
      R('intens', 'Užstatymo intensyvumas', '–', SR.intens, 2, 'siteReg.intens'),
      R('green', 'Priklausomųjų želdynų plotas', 'm²', SR.green, 1, 'siteReg.green'),
      R('bend', 'Bendrasis plotas', 'm²', A.bend, 1, 'areas.bend'),
      R('naud', 'Naudingasis plotas', 'm²', A.naud, 1, 'areas.naud'),
      R('gyv', 'Gyvenamasis plotas', 'm²', A.gyv, 1, 'areas.gyv'),
      R('neg', 'Negyvenamųjų patalpų plotas', 'm²', A.neg, 1, 'areas.neg'),
      R('Ah', 'Šildomas plotas', 'm²', E ? E.Ah : null, 1, 'energy.Ah'),
      R('V', 'Šildomas vidaus tūris', 'm³', E ? E.V : null, 0, 'energy.V'),
      R('vol', 'Pastato tūris (išorinis, apytiksliai)', 'm³', grossVolume(p, A), 0, 'calc'),
      R('floors', 'Antžeminių aukštų skaičius', 'vnt.', SR.floors, 0, 'siteReg.floors'),
      R('under', 'Požeminių aukštų skaičius', 'vnt.', under, 0, 'calc'),
      R('ridge', 'Pastato aukštis (iki kraigo nuo žemiausios žemės)', 'm', SR.ridge, 2, 'siteReg.ridge'),
      R('eave', 'Aukštis iki karnizo', 'm', SR.eave, 2, 'siteReg.eave'),
      R('flats', 'Butų skaičius', 'vnt.', 1, 0, 'calc'),
      R('cls', 'Energinio naudingumo klasė (projektinė)', '–', E ? E.cls : '—', 0, 'energy.cls'),
    ];
  }
  PP.tepRows = tepRows;

  /* ================= Dokumentas ================= */
  /* STR 1.04.04:2017 8 priedo kontrolinis sąrašas (punktų redakcija – patikrinti). Būsena: yra | dalinai | trūksta;
     ref – PP lapų žymenys (tik tie, kurie tikrai sugeneruoti). */
  PP.annex8 = function (p, pages) {
    const by = (k) => pages.filter((g) => g.kind === k).map((g) => g.num);
    const ref = (...k) => k.flatMap(by);
    const z0 = p.site && p.site.z0 !== '' && p.site.z0 != null && isFinite(+p.site.z0);
    const flat = !N.Terrain || !N.Terrain.isFlat || N.Terrain.isFlat(p);
    const it = (pt, name, st, r, why) => ({ pt, name, st: r && !r.length && st !== 'trūksta' ? 'trūksta' : st, ref: r || [], why: why || '' });
    const lks = !!lksOf(p), F = fireAccess(p);
    return [
      it('2.1.1', 'Dokumentų sudėties žiniaraštis', 'yra', ref('list')),
      it('2.1.2', 'Bendrieji statinio rodikliai (TEP)', 'yra', ref('tep'), '5 priedo lentelės forma – patikrinti'),
      it('2.1.3', 'Bendrasis aiškinamasis raštas (2.1.3.1–2.1.3.14)', 'dalinai', ref('text'), 'kategorijos pagrindimas, TPD Nr. (2.1.3.14) – pildo PV'),
      it('2.1.4–6', 'Viešinimas, pritarimai, prisijungimo sąlygos', 'trūksta', null, 'IS „Infostatyba“ duomenys – PV'),
      it('2.2.1', 'Situacijos planas M 1:1000–1:20 000', 'dalinai', ref('situ'), 'schema M 1:2000 be topografinio pagrindo' + (lks ? '' : ', be LKS-94')),
      it('2.2.2', 'Sklypo planas M 1:500–1:1000: ribos, šiaurė, atstumai, P, tvoros', 'dalinai', ref('site'), 'topografinis pagrindas ir koordinatės – geodezininkas'),
      it('2.2.3', 'Vertikalusis planas M 1:200–1:1000', z0 && !flat ? 'yra' : 'dalinai', ref('vert'), z0 ? (flat ? 'esamas reljefas – pagal topografinę nuotrauką' : '') : 'absoliutiniai aukščiai – kai įvestas ±0,000 aukštis'),
      it('2.2.4', 'Sklypo sutvarkymo (želdinimo) planas M 1:200–1:500', 'yra', ref('land'), 'rūšys ir dangų konstrukcijos – TDP'),
      it('2.2.5', 'Specialiųjų žemės naudojimo sąlygų planas', 'trūksta', null, 'pagal NTR / TPDRIS – PV'),
      it('2.2.6', 'Gaisrų gesinimo automobilių privažiavimas, hidrantai', F.ok === false ? 'dalinai' : 'dalinai', ref('text', 'site'), F.street ? 'atstumas ' + nf(F.dBuild, 1) + ' m' + (F.ok === false ? ' > 25 m – NEATITINKA' : ' ≤ 25 m') + '; hidrantai – tinklų planas' : 'gatvė nenustatyta'),
      it('2.2.7', 'Lietaus vandens tvarkymo principai', 'dalinai', ref('text', 'vert'), 'principas tekste ir nuolydžiai vert. plane'),
      it('2.3.1.1', 'Aukštų planai M 1:100–1:200: ašys, eksplikacija, pjūvių žymos', 'yra', ref('plan')),
      it('2.3.1.11', 'Architektūriniai pjūviai', 'yra', ref('sect', 'stairs', 'persp')),
      it('2.3.1.12', 'Fasadai: apdaila, spalvos, aukščiai, esama / nauja žemė, vid. altitudė, ±0,000', z0 ? 'yra' : 'dalinai', ref('elev'), z0 ? '' : 'altitudė LAS-07 – kai įvestas ±0,000 aukštis'),
      it('2.3.1.13', 'Stogo planas su nuolydžiais', 'yra', ref('roof')),
      it('2.3.1.14', 'Vizualizacijos', 'yra', ref('vis')),
      // A7 (Statybos įstatymo 27 str. 5 d. 6 p.): pažymėjus „Bus kaimyno sutikimas“ – sutikimas ar servitutas pridedamas prie prašymo
      ...(p.site && p.site.consent ? [it('A7', 'Kaimyno sutikimas arba servitutas (Statybos įst. 27 str. 5 d. 6 p.)', 'trūksta', null, 'pažymėta „Bus kaimyno sutikimas“ – rašytinį sutikimą prideda statytojas')] : []),
    ];
  };

  N.exportPPPDF = async (p, view3d, opts = {}) => {
    register();
    const L = N._pdfLib, D = N.Drawings;
    const t0 = performance.now();
    await L.loadPdf();
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a3', orientation: 'landscape', compress: true });
    const W = 420, H = 297;
    let FN = 'helvetica', lt = L.ascii;
    try {
      const f = await L.loadFont();
      doc.addFileToVFS('WorkSans-Regular.ttf', f.reg); doc.addFont('WorkSans-Regular.ttf', 'WorkSans', 'normal');
      doc.addFileToVFS('WorkSans-Bold.ttf', f.bold); doc.addFont('WorkSans-Bold.ttf', 'WorkSans', 'bold');
      FN = 'WorkSans'; lt = L.uni;
    } catch (e) { console.warn('PDF šriftas', e); }
    const clean = (s) => lt(String(s).replace(/≈/g, '~').replace(/Ψ/g, 'psi').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/−/g, '-').replace(/–/g, '-').replace(/„|“/g, '"'));
    const PT = 2.835; // pt viename mm
    const setF = (mm, bold, col) => { doc.setFont(FN, bold ? 'bold' : 'normal'); doc.setFontSize(mm * PT); doc.setTextColor(...(col || INK)); };
    const T = (s, x, y, o) => doc.text(clean(s), x, y, o);
    const INK = [17, 19, 23], MUT = [93, 101, 115], BLUE = [35, 64, 255], ACC = [255, 90, 31], LINE = [205, 209, 216], RED = [198, 40, 40], GREEN = [27, 138, 58];
    const pname = p.name || t('Mano namas');
    const date = new Date().toLocaleDateString(N.LOCALE || 'lt-LT');
    const C = N.Norms.cached || N.Norms;
    const A = C.areas(p), E = C.energy(p), SR = N.Norms.siteReg(p), checks = C.check(p), CL = N.Norms.checklist(p);
    const addr = (p.client && p.client.address) || '';
    const pages = []; // {num, title, kind, page}
    let first = true;
    const newPage = () => { if (first) first = false; else doc.addPage('a3', 'landscape'); return doc.internal.getNumberOfPages(); };
    const frame = () => { doc.setDrawColor(...INK); doc.setLineWidth(0.5); doc.rect(20, 10, 390, 277); };

    /* --- spaudas: tas pats kaip brėžiniuose (drawings.js titleBlock), su stadija PP, laida 0 ir PV/architekto langeliu --- */
    function stamp(title, sub, num, scale) {
      const x = 245, y = 247, w = 165, h = 40;
      doc.setFillColor(255, 255, 255); doc.setDrawColor(...INK); doc.setLineWidth(0.5); doc.rect(x, y, w, h, 'FD');
      doc.setLineWidth(0.25);
      doc.line(x, y + 10, x + w, y + 10); doc.line(x, y + 26, x + w, y + 26);
      [62, 100, 115, 140].forEach((dx) => doc.line(x + dx, y + 26, x + dx, y + h));
      doc.setFillColor(...BLUE); doc.rect(x, y, 5, 10, 'F'); doc.setFillColor(...ACC); doc.rect(x + 5, y, 2, 10, 'F');
      setF(3.4, true); T((t('Namo konfigūratorius') + ' · ' + pname).slice(0, 60), x + 10, y + 6.6);
      setF(2.4, false, MUT); T(date, x + w - 2, y + 6.6, { align: 'right' });
      setF(title.length > 46 ? 3.6 : 4.4, true); T(title.slice(0, 64), x + 4, y + 17);
      setF(2.3, false, MUT); T(sub || t('Projektiniai pasiūlymai – juodraštis architektui'), x + 4, y + 23);
      const cell = (dx, lab, val, sz, b) => { setF(2, false, MUT); T(lab, x + dx + 3, y + 31); setF(sz || 3.2, b !== false); T(val, x + dx + 3, y + 36.5); };
      cell(0, t('Projektas'), pname.slice(0, 30), 2.9);
      setF(2, false, MUT); T(t('Projekto vadovas (PV)'), x + 65, y + 31); doc.setDrawColor(...MUT); doc.line(x + 65, y + 37, x + 97, y + 37);
      cell(100, t('Stadija'), 'PP', 3.2);
      cell(115, t('Mastelis'), scale ? '1:' + scale : '—', 3.2);
      cell(140, t('Lapas'), num, 3, true);
      setF(1.8, false, MUT); T(t('Laida') + ' 0', x + 162, y + 39, { align: 'right' });
    }
    const addPage = (num, title, kind, scale, sub) => { const pg = newPage(); frame(); pages.push({ num, title, kind, page: pg, scale: scale || null }); return { pg, stamp: () => stamp(title, sub, num, scale) }; };

    /* --- teksto rašytojas stulpeliais (aiškinamasis raštas) --- */
    function Writer(numBase, title) {
      const COLS = [24, 154, 284], CW = 122, Y0 = 30, Y1 = 240, LH = 3.7;
      let col = 0, y = Y0, n = 0, cur = null;
      const open = () => { n++; cur = addPage(numBase + '-' + String(n).padStart(2, '0'), title + (n > 1 ? ' (tęsinys)' : ''), 'text'); setF(5, true); T(title + (n > 1 ? ' (tęsinys)' : ''), 24, 21); cur.stamp(); col = 0; y = Y0; };
      const need = (h) => { if (y + h <= Y1) return; if (col < 2) { col++; y = Y0; } else open(); };
      const W = {
        h(s) { need(LH * 3); y += 2; setF(3.3, true, BLUE); T(s, COLS[col], y); y += LH + 0.8; },
        p(s, o = {}) {
          setF(o.size || 2.75, !!o.b, o.col);
          const lines = doc.splitTextToSize(clean(s), CW - (o.ind || 0));
          if (lines.length <= 8) need(lines.length * LH); // trumpa pastraipa neskaidoma per stulpelius (skaitomumas, teksto ištraukimas)
          lines.forEach((ln) => { need(LH); doc.text(ln, COLS[col] + (o.ind || 0), y); y += LH; });
          y += o.gap != null ? o.gap : 1;
        },
        kv(k, v) { setF(2.75, false, MUT); const kl = doc.splitTextToSize(clean(k), 44), vl = doc.splitTextToSize(clean(v), CW - 47); const hh = Math.max(kl.length, vl.length) * LH; need(hh); kl.forEach((s, i) => doc.text(s, COLS[col], y + i * LH)); setF(2.75, false, INK); vl.forEach((s, i) => doc.text(s, COLS[col] + 47, y + i * LH)); y += hh + 0.6; },
        table(head, rows, ws, o = {}) {
          const row = (r, b) => {
            const cells = r.map((c, i) => doc.splitTextToSize(clean(c == null ? '' : c), ws[i] - 1.5));
            const hh = Math.max(...cells.map((c) => c.length)) * (LH - 0.3) + 1;
            need(hh);
            let xx = COLS[col];
            cells.forEach((c, i) => { setF(2.5, b, b ? MUT : (o.color && o.color(r, i)) || INK); c.forEach((s, k) => doc.text(s, xx + (i && o.right && o.right.includes(i) ? ws[i] - 1.5 : 0), y + k * (LH - 0.3), i && o.right && o.right.includes(i) ? { align: 'right' } : undefined)); xx += ws[i]; });
            y += hh; doc.setDrawColor(...LINE); doc.setLineWidth(0.15); doc.line(COLS[col], y - (LH - 0.3) + 0.6, COLS[col] + CW, y - (LH - 0.3) + 0.6);
          };
          row(head, true); rows.forEach((r) => row(r)); y += 1.5;
        },
        space(h) { y += h; },
        get page() { return n; },
      };
      open();
      return W;
    }

    /* --- brėžinio lapas (drawings.js) su vektoriniu spaudu --- */
    const PXMM = opts.pxPerMm || 4.4;
    const XO = (kind) => (kind === 'plan' ? { axes: true } : kind === 'elev' ? { groundProfile: true } : {}); // PP: ašys planuose, žemės paviršius fasaduose
    function fitScale(kind, arg, list) {
      for (const S of list) {
        // tas pats turinys kaip lape (contentSVG be paraščių, 1 px = 1 cm) → mm popieriuje
        try { const r = D.contentSVG(p, kind, arg, Object.assign({ S, pxPerCm: 1, padMm: 0, color: false }, XO(kind))); if ((r.w * 10) / S <= 380 && (r.h * 10) / S <= 224) return S; } catch (e) { return list[0]; }
      }
      return list[list.length - 1];
    }
    async function sheet(kind, arg, num, title, scales, extra) {
      const S = fitScale(kind, arg, scales);
      const own = kind === 'plan' || kind === 'elev'; // šių lapų pastabas (eksplikaciją, apdailą) piešiame vektoriškai
      const r = D.sheetSVG(p, kind, arg, Object.assign({ S, num, title, noTitleBlock: true, noNotes: own, color: kind === 'elev' }, XO(kind)));
      const png = await L.svgToPng(r.svg, Math.round(W * PXMM), Math.round(H * PXMM), 0.86);
      const pg = addPage(num, title, kind, S, kind === 'site' ? t('Atstumai metrais, aukščiai metrais nuo ±0,000') : kind === 'situ' ? t('Schema be topografinio pagrindo') : kind === 'vert' ? (p.site && p.site.z0 != null && p.site.z0 !== '' ? t('Aukščiai metrais LAS-07') : t('Aukščiai metrais nuo ±0,000')) : kind === 'land' ? t('Plotai m²') : kind === 'plan' ? t('Matmenys milimetrais, plotai m²') : t('Matmenys milimetrais, aukščiai metrais nuo ±0,000'));
      if (png) doc.addImage(png, 'JPEG', 0, 0, W, H, undefined, 'FAST');
      frame();
      if (extra) extra(r);
      pg.stamp();
      // testams: santrauka, kas nubraižyta (ašys, žymės, žemės profilis)
      const I = r.info || {};
      pages[pages.length - 1].info = { axes: I.axes || null, spots: I.spots, contours: I.contours, zones: I.zones ? Object.keys(I.zones).length : undefined, lks: I.lks ? I.lks.length : undefined, gMean: I.gMean != null ? Math.round(I.gMean * 10) / 10 : undefined };
      return r;
    }

    /* --- 3D vaizdai --- */
    const shots = [];
    async function renders() {
      const v3 = view3d;
      if (!v3 || !v3.orbit || N._pdfFast) {
        const own = ((N.App && N.App.p === p && N.App.renders) || []).filter((r) => r.url && r.w && r.h).slice(0, 3);
        for (const r of own) shots.push(Object.assign({}, r, { cap: r.label || t('Vizualizacija') }));
        return;
      }
      const ob = v3.orbit, saved = { theta: ob.theta, phi: ob.phi, radius: ob.radius, target: ob.target && ob.target.clone ? ob.target.clone() : null };
      const wasWalk = v3.mode === 'walk';
      const fr = opts.frames || 10, Wp = opts.renderW || 1800, Hp = Math.round(Wp * 0.6);
      const side = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 }[SR.street.side] || 0;
      const views = [
        [side + 0.55, 1.22, 'diena', t('Vaizdas iš gatvės pusės')],
        [side + Math.PI - 0.6, 1.25, 'saulelydis', t('Vaizdas iš kiemo pusės')],
        [side - 0.7, 0.95, 'diena', t('Vaizdas iš viršaus – sklypas')],
      ].slice(0, opts.views || 3);
      try {
        if (wasWalk) v3.setMode('orbit');
        if (v3.fitView) v3.fitView();
        const r0 = ob.radius;
        for (const [th, ph, preset, cap] of views) {
          ob.theta = th; ob.phi = ph; ob.radius = r0 * (ph < 1.1 ? 1.25 : 1); v3._applyOrbit();
          let url = null;
          try { url = v3.renderPhoto && !v3._busy ? await v3.renderPhoto({ w: Wp, h: Hp, frames: fr, quality: 0.86, preset, ao: fr >= 10 ? undefined : false }) : null; } catch (e) { url = null; }
          if (!url) { try { url = v3.snapshot(Wp, Hp); } catch (e) { url = null; } }
          const j = url ? await L.toJpeg(url, Wp, 0.85) : null;
          if (j) shots.push(Object.assign(j, { cap }));
        }
      } finally {
        if (saved.target) { ob.theta = saved.theta; ob.phi = saved.phi; ob.radius = saved.radius; ob.target.copy(saved.target); v3._applyOrbit && v3._applyOrbit(); }
        if (wasWalk) v3.setMode('walk');
        v3.dirty = true;
      }
    }
    await renders();
    const tR = performance.now();

    /* ===== 1. Titulinis lapas ===== */
    {
      const pg = addPage('PP-BD-01', t('Titulinis lapas'), 'title');
      setF(3, true, ACC); T(t('PROJEKTINIAI PASIŪLYMAI (PP) · JUODRAŠTIS ARCHITEKTUI'), 30, 30);
      setF(8.2, true); doc.text(doc.splitTextToSize(clean(t('Vienbučio gyvenamojo namo') + ', ' + (addr || '______________________') + ', ' + t('statybos projektas')), 190), 30, 44);
      const cat = A.gross <= 80 && SR.ridge <= 8.5 && A.levels.filter((l) => l.li < 0 && l.all > 0).length <= 1 ? t('nesudėtingasis statinys (supaprastintas projektas; patikrinti)') : t('neypatingasis statinys (patikrinti)');
      const rows = [
        [t('Statinio paskirtis'), t('Gyvenamasis (vieno buto pastatas)')],
        [t('Statinio kategorija'), cat],
        [t('Statybos rūšis'), t('Nauja statyba')],
        [t('Adresas'), addr || '________________________________'],
        [t('Žemės sklypo kadastro Nr.'), (p.site && p.site.cadastre) || '________________________________'],
        [t('Statytojas (užsakovas)'), '________________________________'],
        [t('Projekto vadovas (PV), atestato Nr.'), '________________________________'],
        [t('Architektas, atestato Nr.'), '________________________________'],
        [t('Projekto stadija, laida'), 'PP, 0'],
        [t('Data'), date],
      ];
      let y = 80;
      rows.forEach(([k, v]) => { setF(2.8, false, MUT); T(k, 30, y); setF(3.4, true); T(v, 98, y); doc.setDrawColor(...LINE); doc.setLineWidth(0.15); doc.line(30, y + 2.4, 222, y + 2.4); y += 10; });
      doc.setFillColor(255, 243, 236); doc.setDrawColor(...ACC); doc.roundedRect(30, y + 2, 192, 30, 2, 2, 'FD');
      setF(3.2, true, [150, 50, 10]); doc.text(doc.splitTextToSize(clean(t('Tai projektinių pasiūlymų juodraštis. Jį turi peržiūrėti ir pasirašyti atestuotas projekto vadovas.')), 184), 34, y + 9);
      setF(2.5, false, MUT); doc.text(doc.splitTextToSize(clean(t('Sugeneruota iš 3D modelio programa „Namo konfigūratorius“. Programa nepasirašo už projektuotoją; skaičiavimai – projektiniai įverčiai. Žr. aiškinamojo rašto skyrių „Ką dar turi atlikti architektas“.')), 184), 34, y + 21);
      const hero = shots[0];
      if (hero) { const c = (await L.cropJpeg(hero.url, 170 / 200)) || hero; doc.addImage(c.url, 'JPEG', 232, 20, 170, 200, 'pp-hero', 'FAST'); }
      pg.stamp();
    }
    /* ===== 2. Dokumentų sudėties žiniaraštis (užpildomas pabaigoje) ===== */
    const listPg = addPage('PP-BD-02', t('Dokumentų sudėties žiniaraštis'), 'list');

    /* ===== 3. Bendrieji statinio rodikliai ===== */
    const tep = tepRows(p);
    {
      const pg = addPage('PP-BD-03', t('Bendrieji statinio rodikliai'), 'tep');
      setF(5, true); T(t('Bendrieji statinio rodikliai'), 24, 21);
      setF(2.6, false, MUT); T(t('STR 1.04.04:2017 5 priedas (lentelės forma – patikrinti). Reikšmės – iš modelio (N.Norms), tos pačios kaip plotų ir normų ataskaitose.'), 24, 27);
      let y = 38;
      const cx = [24, 36, 150, 168, 200];
      setF(2.7, true, MUT); [['Nr.', 0], [t('Rodiklis'), 1], [t('Mato vnt.'), 2], [t('Kiekis'), 3], [t('Pastaba'), 4]].forEach(([s, i]) => T(s, cx[i], y));
      y += 2; doc.setDrawColor(...INK); doc.setLineWidth(0.3); doc.line(24, y, 300, y); y += 6;
      tep.forEach((r, i) => {
        setF(3, false); T(String(i + 1), cx[0], y); T(t(r.label), cx[1], y); T(r.unit, cx[2], y);
        setF(3.2, true); T(r.txt, cx[3] + 24, y, { align: 'right' });
        setF(2.5, false, MUT); T(r.src === 'calc' ? (r.key === 'vol' ? t('apytiksliai: aukštų plotas × aukštis + stogo tūris (patikrinti)') : r.key === 'flats' ? t('vieno buto pastatas') : t('iš modelio')) : r.key === 'cls' ? t('projektinis įvertis, ne sertifikatas') : r.key === 'ridge' ? t('nuo žemiausios žemės prie namo') : '', cx[4], y);
        doc.setDrawColor(...LINE); doc.setLineWidth(0.15); doc.line(24, y + 2.6, 300, y + 2.6);
        y += 9.6;
      });
      setF(2.5, false, MUT);
      doc.text(doc.splitTextToSize(clean(t('Plotai – pagal STR 2.02.01 skaičiavimo taisykles (patalpų dalys žemesnės nei 1,6 m neįskaičiuojamos). Užstatymo tankis ir intensyvumas – kaip normų patikroje. Kadastriniai matavimai po statybos gali skirtis.')), 270), 24, y + 6);
      pg.stamp();
    }

    /* ===== 4. Aiškinamasis raštas ===== */
    const regF = checks.filter((f) => REG_CODES.includes(f.code));
    const printed = [];
    {
      const w = Writer('PP-AR', t('Aiškinamasis raštas'));
      w.p(t('Struktūra – pagal STR 1.04.04:2017 8 priedo 2.1.3 punktą (bendrasis aiškinamasis raštas; redakcija pagal 2024-07-10 įsak. Nr. D1-231, galioja nuo 2024-11-01). Skliausteliuose – 8 priedo punktai. Tekstas sugeneruotas iš modelio; architektas jį peržiūri ir papildo.'), { col: MUT, size: 2.5 });
      w.h('1. ' + t('Statybos vieta, rūšis, paskirtis, kategorija') + ' (2.1.3.1)');
      w.kv(t('Objektas'), t('Vienbučio gyvenamojo namo statyba') + (addr ? ', ' + addr : ''));
      w.kv(t('Statybos rūšis'), t('Nauja statyba'));
      w.kv(t('Statinio paskirtis'), t('Gyvenamasis (vieno buto pastatas)'));
      w.kv(t('Statinio kategorija'), t('neypatingasis arba nesudėtingasis – pagal STR 1.01.03:2017 kriterijus (plotas, aukštis); pagrindimą pateikia PV (patikrinti)'));
      w.kv(t('Projekto vadovas, atestato Nr.'), '__________________ (' + t('pildo PV') + ')');
      w.kv(t('Projektavimo pagrindas'), t('Žemės sklypo dokumentai, detalusis planas ar PP rengimo užduotis (jei išduota), topografinė nuotrauka – pridedama (architektas, patikrinti).'));
      w.p(t('Normatyviniai dokumentai') + ':', { b: true, gap: 0.4 });
      const refs = [...new Set(CL.filter((c) => c.status !== 'Netaikoma').flatMap((c) => [...String(c.ref).matchAll(/STR [0-9.]+:[0-9]{4}|Gaisrinės saugos pagrindiniai reikalavimai[^;)]*\)?|Bendrosios gaisrinės saugos taisyklės/g)].map((m) => m[0].trim())))].sort();
      ['Statybos įstatymas', 'STR 1.04.04:2017 „Statinio projektavimas, projekto ekspertizė“ (8 priedas; 5 priedo lentelės forma – patikrinti)', 'Gaisrinės saugos pagrindiniai reikalavimai (PAGD 2010-12-07 įsak. Nr. 1-338)'].concat(refs).filter((v, i, a) => a.indexOf(v) === i).forEach((r) => w.p('• ' + r, { gap: 0.2 }));
      w.space(1);

      w.p(t('Netaikoma vienbučiam naujai statomam namui: 2.1.3.3 (rekonstrukcija, remontas), 2.1.3.4 (keli statiniai), 2.1.3.11 (poveikio aplinkai vertinimas – neatliekamas); 2.1.3.10 – griaunamų statinių sklype nenumatyta (jei yra – papildo PV).'), { col: MUT, size: 2.5 });
      w.h('2. ' + t('Statybos sklypas ir atitiktis teritorijų planavimo dokumentams') + ' (2.1.3.2, 2.1.3.13, 2.1.3.14)');
      w.p(t('Sklypo plotas {a} m². Gatvės pusė – {s}{g}. Žemiausia žemė prie namo – {z} m nuo ±0,000.', { a: nf(SR.plot, 1), s: DIRN[SR.street.side] || '', g: SR.street.guessed ? ' (' + t('nustatyta pagal įvažiavimą, patikrinti') + ')' : '', z: nf(SR.ground / 100, 2) }));
      const rows = N.Norms.siteInfoRows(p, (s) => '(' + s + ')').map((r) => [r[0], r[1], r[2], r[3] == null ? '–' : r[3] ? t('atitinka') : t('NEATITINKA')]);
      w.table([t('Rodiklis'), t('Projekte'), t('Riba (reglamentas / STR)'), t('Būsena')], rows, [38, 26, 38, 20], { color: (r, i) => (i === 3 && r[3] === t('NEATITINKA') ? RED : null) });
      w.p(t('Sklypo reglamento ir bendrųjų normų patikra') + ':', { b: true, gap: 0.4 });
      if (!regF.length) { const s = t('Reglamento ir atstumų pažeidimų nenustatyta.'); w.p(s); printed.push(s); }
      regF.forEach((f) => {
        const s = (f.severity === 'klaida' ? t('Klaida') : f.severity === 'įspėjimas' ? t('Įspėjimas') : t('Patarimas')) + '. ' + f.title + ': ' + f.text;
        w.p('• ' + s, { col: f.severity === 'klaida' ? RED : INK, gap: 0.3 });
        if (f.fix) w.p(t('Siūloma') + ': ' + f.fix, { ind: 3, col: MUT, size: 2.5 });
        printed.push({ code: f.code, title: f.title, text: f.text });
      });
      const pk = parking(p);
      w.p(t('Automobilių stovėjimo vietos: garaže {g}, sklype {o} (normatyvinis skaičius – pagal savivaldybės reikalavimus, patikrinti).', { g: pk.garage, o: pk.outside }));
      const near = SR.edges.filter((x) => x.d != null && x.d < 3 && x.d >= 0);
      if (near.length) w.p(t('Arčiau nei 3 m nuo sklypo ribos – reikalingas gretimo sklypo savininko rašytinis sutikimas (Statybos įstatymo 27 str. 5 d. 6 p.; patikrinti).'), { col: RED });
      w.kv(t('Teritorijų planavimo dokumentas'), '__________________ (' + t('TPDRIS registracijos Nr. ir data – pildo PV') + ')');

      w.h('3. ' + t('Architektūriniai sprendiniai') + ' (2.1.3.7)');
      const rt = N.ROOF_TYPES[p.roof.type] || {};
      const ex = p.exterior || {};
      w.p(t('Vieno buto gyvenamasis namas, antžeminių aukštų – {f}, požeminių – {u}. Aukštis iki kraigo ~{r} m, iki karnizo ~{e} m (nuo žemiausios žemės prie namo).', { f: SR.floors, u: tep.find((r) => r.key === 'under').value, r: nf(SR.ridge, 2), e: nf(SR.eave, 2) }));
      A.levels.filter((l) => l.all > 0).forEach((l) => w.p(`• ${l.name}: ${t('patalpų')} ${l.rooms.length}, ${t('naudingasis plotas')} ${nf(l.naud, 1)} m², ${t('aukštis')} ${N.getLevel(p, l.li).height} cm`, { gap: 0.2 }));
      w.kv(t('Stogas'), (rt.name || '') + (rt.flat ? '' : ', ' + t('nuolydis') + ' ' + p.roof.pitch + '°') + '; ' + t('danga') + ': ' + (rt.flat ? (p.roof.type === 'green' ? t('žalias stogas') : t('PVC / bituminė membrana')) : matTxt(p.roof.cover)));
      w.kv(t('Fasado apdaila'), matTxt(ex.facade) + (ex.upper ? '; ' + t('viršutinė dalis') + ': ' + matTxt(ex.upper) : '') + (ex.accent && MAT(ex.accent) ? '; ' + t('akcentai') + ': ' + matTxt(ex.accent) : ''));
      w.kv(t('Cokolis'), t('spalva') + ' ' + String(ex.plinth || '#55595f').toUpperCase());
      const win = p.openings.filter((o) => o.kind === 'window');
      w.kv(t('Langai'), `${win.length} ${t('vnt.')}, ${nf(win.reduce((s, o) => s + (o.w * o.h) / 1e4, 0), 1)} m²; ${t('rėmų spalva')} ${String(ex.frame || '#2f3338').toUpperCase()}`);
      w.kv(t('Lauko durys'), p.openings.filter((o) => o.kind === 'door' && (N.DOOR_TYPES[o.type] || {}).ext).length + ' ' + t('vnt.'));
      if (A.terrace) w.kv(t('Terasos'), nf(A.terrace, 1) + ' m²');

      w.h('4. ' + t('Atitvarų tipai ir medžiagos') + ' (2.1.3.7.4)');
      w.kv(t('Pamatai'), (N.FOUNDATIONS || {})[ex.foundation || 'PAM-01'] || '—');
      const lay = (arr) => arr.filter((x) => x.t > 0 || x.k === 'mem').map((x) => x.n + (x.t ? ' ' + nf(x.t * 10, 0) + ' mm' : '')).join('; ');
      try { w.kv(t('Išorinė siena (iš lauko)'), lay(N.Layers.wall(p, 0))); } catch (e) { w.kv(t('Išorinė siena'), (N.STRUCTURES || {})[ex.structure] || '—'); }
      try { w.kv(t('Grindys ant grunto'), lay(N.Layers.floor(p))); } catch (e) { N.reportError('pdfPP.grindys', e); }
      if (A.levels.filter((l) => l.li >= 0 && l.all > 0).length > 1) { try { w.kv(t('Perdanga'), lay(N.Layers.slab(p, 0))); } catch (e) { w.kv(t('Perdanga'), (N.SLABS || {})[ex.slabType] || '—'); } }
      try { w.kv(t('Stogas (iš viršaus)'), lay(N.Layers.roof(p))); } catch (e) { N.reportError('pdfPP.stogas', e); }
      w.kv(t('Pertvaros'), ((N.PARTITIONS || {})[ex.partition] || t('Gipso kartono pertvaros')) + ' (' + p.settings.intWall + ' cm)');
      w.p(t('Konstrukcijų skaičiavimai, geologiniai tyrimai ir mazgai – TDP etape (patikrinti).'), { col: MUT, size: 2.5 });

      w.h('5. ' + t('Energinis aprūpinimas, vanduo, nuotekos') + ' (2.1.3.5)');
      const U = Object.assign({ water: 'city', sewer: 'city', solar: 0, recup: true }, p.utilities || {});
      const heat = (N.HEATING || {})[U.heat || 'INZ-02'];
      w.kv(t('Šildymas'), heat ? heat.name : '—');
      w.kv(t('Vėdinimas'), U.recup === false ? t('natūralus vėdinimas') : t('mechaninis su šilumos atgavimu (rekuperacija)'));
      w.kv(t('Vandentiekis'), U.water === 'well' ? t('vietinis gręžinys') : t('prisijungimas prie miesto tinklų (pagal prisijungimo sąlygas)'));
      w.kv(t('Nuotekos'), U.sewer === 'local' || U.sewer === 'septic' ? t('vietiniai nuotekų valymo įrenginiai') : t('prisijungimas prie miesto tinklų (pagal prisijungimo sąlygas)'));
      w.kv(t('Elektra'), t('pagal ESO prisijungimo sąlygas') + (+U.solar ? '; ' + t('saulės elektrinė') + ' ' + nf(+U.solar, 1) + ' kW' : ''));
      w.kv(t('Lietaus vanduo'), t('nuo stogo lietvamzdžiais į infiltracinę sistemą sklype ar tinklus (TDP; patikrinti)'));

      w.h('6. ' + t('Energinis naudingumas ir atsinaujinantys ištekliai') + ' (2.1.3.5)');
      if (E) w.p(t('Projektinė energinio naudingumo klasė {c} (C1 = {c1}; atsinaujinančios energijos dalis {r} %; šildomas plotas {a} m²). Tai projektinis įvertis pagal STR 2.01.02:2016 supaprastintą metodą; sertifikatą išduoda sertifikavimo ekspertas baigus statybą.', { c: E.cls, c1: nf(E.C1, 2), r: nf((E.renewShare || 0) * 100, 0), a: nf(E.Ah, 1) }));
      const en = CL.find((c) => c.codes.includes('energy'));
      if (en) w.p(`${en.name}: ${en.label || en.status}` + (en.reason ? ' – ' + en.reason : '') + (en.items.length ? ' – ' + en.items.map((f) => f.title).join('; ') : ''));

      w.h('7. ' + t('Susisiekimas ir gaisrų gesinimo automobilių privažiavimas') + ' (2.1.3.6, 2.2.6)');
      const pk2 = parking(p), FT = fireText(p);
      w.p(t('Įvažiavimas į sklypą – iš gatvės ({s} pusė); automobilių vietos: garaže {g}, sklype {o}. Pėsčiųjų takas – nuo gatvės iki pagrindinio įėjimo.', { s: DIRN[SR.street.side] || '—', g: pk2.garage, o: pk2.outside }));
      FT.lines.forEach((s2, i) => w.p(s2, { col: i === 1 && FT.bad ? RED : i === 2 ? MUT : INK, size: i === 2 ? 2.5 : undefined }));
      const section = (n, title, codes, extra) => {
        w.h(n + '. ' + title);
        const rows = CL.filter((c) => c.codes.some((k) => codes.includes(k)) && c.status !== 'Netaikoma');
        if (!rows.length) w.p(t('Šiam projektui taikomų reikalavimų modelyje nenustatyta (patikrinti).'));
        rows.forEach((c) => {
          w.p(`• ${c.name} – ${c.label || c.status}`, { b: true, gap: 0.2, col: c.sev === 'klaida' ? RED : INK });
          w.p(c.ref, { ind: 3, size: 2.4, col: MUT, gap: 0.2 });
          if (c.reason) w.p(c.reason, { ind: 3, size: 2.5, gap: 0.3, col: MUT }); // N1: nepatikrinta – trūkstami duomenys
          c.items.forEach((f) => w.p(f.title + ': ' + f.text, { ind: 3, size: 2.5, gap: 0.3 }));
        });
        if (extra) extra();
      };
      section('8', t('Gaisrinė sauga') + ' (2.1.3.8)', FIRE_CODES, () => w.p(t('Atsparumo ugniai laipsnis, gaisrinis skyrius ir evakuacija – tikslinami TDP gaisrinės saugos dalyje (patikrinti).'), { col: MUT, size: 2.5 }));
      section('9', t('Universalus dizainas ir prieinamumas') + ' (2.1.3.9)', ACCESS_CODES, () => w.p(t('Vienbučiam namui specialiųjų prieinamumo reikalavimų paprastai netaikoma, jei užsakovas nenurodo kitaip (STR 2.03.01:2019 taikymo sritis – patikrinti).'), { col: MUT, size: 2.5 }));
      const used = new Set([...REG_CODES, ...FIRE_CODES, ...ACCESS_CODES, 'energy']);
      w.h('10. ' + t('Visuomenės sveikatos saugos reikalavimai') + ' (2.1.3.12)');
      CL.filter((c) => !c.codes.some((k) => used.has(k)) && c.status !== 'Netaikoma').forEach((c) => {
        w.p(`• ${c.name} – ${c.label || c.status}` + (c.reason ? ' (' + c.reason + ')' : '') + (c.items.length ? ': ' + c.items.map((f) => f.title).join('; ') : ''), { gap: 0.3, col: c.sev === 'klaida' ? RED : INK, size: 2.6 });
      });
      if (N.Norms.stateCounts) { const k = N.Norms.stateCounts(CL); w.p(t('Normų taisyklių suvestinė: taikoma {n}, atitinka {a}, neatitinka {b}, nepatikrinta (trūksta duomenų) {u}.', { n: k.taikoma, a: k.atitinka, b: k.neatitinka, u: k.nepatikrinta }), { gap: 0.3, size: 2.6, col: MUT }); }
      w.h('11. ' + t('Sklypo sutvarkymas ir želdynai') + ' (2.2.4)');
      const cover = {};
      p.rooms.filter((r) => N.isOutdoor(r) && r.level <= 0 && r.pts.length >= 3).forEach((r) => { const k = (N.ROOM_TYPES[r.type] || {}).name || r.type; cover[k] = (cover[k] || 0) + N.G.absArea(r.pts) / 1e4; });
      w.p(Object.keys(cover).length ? Object.entries(cover).map(([k, v]) => `${k} ${nf(v, 1)} m²`).join('; ') + '.' : t('Dangų modelyje nėra.'));
      w.p(t('Želdynai {g} m² ({s} % sklypo). Medžių ir krūmų modelyje: {n}. Tvora: {f}.', { g: nf(SR.green, 1), s: nf(SR.greenShare * 100, 1), n: p.items.filter((it) => TREES.includes(it.cat)).length, f: ((N.FENCES || {})[(p.site || {}).fence] || { name: '—' }).name.toLowerCase() }));
      w.h('12. ' + t('Ką dar turi atlikti architektas'));
      [
        t('Peržiūrėti ir pataisyti visus sprendinius, pasirašyti kaip projekto vadovas (kvalifikacinis atestatas) ir įkelti į IS „Infostatyba“.'),
        t('Gauti topografinę nuotrauką (geodezininkas, LKS-94 / LAS-07): sklypo ribų koordinatės, esamas reljefas, ±0,000 absoliutinis aukštis, esami tinklai ir želdiniai.'),
        t('Situacijos planą (PP-SP-01, schema M 1:2000) papildyti topografiniu pagrindu iš REGIA / Geoportal; sklypo planą pateikti ant ne senesnio kaip 3 metų topografinio plano (8 priedo 2.2.2).'),
        t('Patikrinti sklypo reglamentą pagal galiojantį detalųjį planą ar PP rengimo užduotį; specialiąsias žemės naudojimo sąlygas, paveldo apribojimus.'),
        t('Gauti prisijungimo sąlygas (ESO, vandens tiekėjas) arba spręsti gręžinį ir vietinius valymo įrenginius.'),
        t('Jei atstumas iki ribos mažesnis už normatyvinį – gauti gretimo sklypo savininko sutikimą; jei sklypas bendrosios nuosavybės – bendraturčių sutikimą.'),
        t('Geologiniai tyrimai, konstrukcijų skaičiavimai, gaisrinė sauga, energinis naudingumas – TDP dalyse; ekspertizė – kai privaloma pagal statinio kategoriją.'),
        t('Užpildyti 2.1.3.14 (teritorijų planavimo dokumentas), 2.1.4–2.1.6 (viešinimas, pritarimai, prisijungimo sąlygos) ir statinio kategorijos pagrindimą; patikrinti visus punktus, pažymėtus „patikrinti“.'),
      ].forEach((s, i) => w.p(`${i + 1}. ${s}`, { gap: 0.6 }));
    }

    /* ===== 5. Sklypo planas ===== */
    if (D) {
      await sheet('situ', 0, 'PP-SP-01', t('Situacijos planas'), [2000]);
      await sheet('site', 0, 'PP-SP-02', t('Sklypo planas'), [500, 1000], () => {
        // užstatymo rodiklių lentelė (tie patys skaičiai kaip normų patikroje)
        const rows = N.Norms.siteInfoRows(p, (s) => '(' + s + ')');
        let y = 24; const x = 292;
        setF(3, true); T(t('Sklypo ir užstatymo rodikliai'), x, y); y += 5;
        setF(2.2, true, MUT); T(t('Rodiklis'), x, y); T(t('Projekte'), x + 46, y); T(t('Riba'), x + 74, y); y += 1.5;
        doc.setDrawColor(...INK); doc.setLineWidth(0.25); doc.line(x, y, x + 114, y); y += 3.8;
        rows.forEach((r) => {
          setF(2.3, false); T(String(r[0]).slice(0, 30), x, y); setF(2.3, true, r[3] === false ? RED : INK); T(String(r[1]), x + 46, y);
          setF(2.1, false, MUT); T(String(r[2]).slice(0, 26), x + 74, y);
          if (r[3] != null) { setF(2.3, true, r[3] ? GREEN : RED); T(r[3] ? '+' : 'x', x + 112, y, { align: 'right' }); }
          doc.setDrawColor(...LINE); doc.setLineWidth(0.12); doc.line(x, y + 1.4, x + 114, y + 1.4); y += 4.4;
        });
      });
      await sheet('vert', 0, 'PP-SP-03', t('Vertikalusis planas'), [200, 500, 1000]);
      await sheet('land', 0, 'PP-SP-04', t('Sklypo sutvarkymo planas'), [200, 500]);
      /* ===== 6. Architektūra: planai, stogas, fasadai, pjūviai ===== */
      let k = 0;
      const nA = () => 'PP-A-' + String(++k).padStart(2, '0');
      const lvls = A.levels.filter((l) => l.all > 0).map((l) => l.li).sort((a, b) => a - b);
      const purpose = { gyv: t('gyvenamoji'), pag: t('pagalbinė'), neg: t('negyvenamoji') };
      for (const li of lvls) {
        const lv = A.levels.find((l) => l.li === li);
        await sheet('plan', li, nA(), N.levelName(li) + ' – ' + t('planas'), [100, 200], (r) => {
          const tab = (r.info && r.info.table) || [];
          const clsOf = (id) => { const q = lv.rooms.find((x) => x.id === id); return q ? q : null; };
          const n = tab.length, cols = 3, per = Math.max(1, Math.ceil(n / cols)), lh = Math.min(3.6, 31 / per), cw = 72;
          setF(3, true); T(t('Patalpų eksplikacija') + ` – ${t('naudingasis plotas')} ${nf(lv.naud, 2)} m², ${t('bendrasis')} ${nf(lv.all, 2)} m²`, 24, 251);
          tab.forEach((x, i) => {
            const c = Math.floor(i / per), rr = i % per, x0 = 24 + c * cw, y0 = 256 + rr * lh, q = clsOf(x.id);
            setF(Math.min(2.4, lh * 0.7), true, BLUE); T(x.nr, x0, y0);
            setF(Math.min(2.4, lh * 0.7), false); T(String(x.name).slice(0, 22), x0 + 9, y0);
            setF(Math.min(2.2, lh * 0.65), false, MUT); T(q ? purpose[q.cls] || '' : '', x0 + 44, y0);
            setF(Math.min(2.4, lh * 0.7), true); T(nf(x.area, 2), x0 + cw - 4, y0, { align: 'right' });
          });
        });
      }
      await sheet('roof', 0, nA(), t('Stogo planas'), [100, 200]);
      const fac = (r, side) => {
        const ex = p.exterior || {};
        const items = [[t('Fasadas'), MAT(ex.facade)], ex.upper ? [t('Viršutinė dalis'), MAT(ex.upper)] : null, ex.accent && MAT(ex.accent) ? [t('Akcentai'), MAT(ex.accent)] : null,
          [t('Cokolis'), { name: t('dažytas cokolis / klinkeris'), color: ex.plinth || '#55595f' }], [t('Stogo danga'), (N.ROOF_TYPES[p.roof.type] || {}).flat ? { name: t('membrana'), color: '#4b4f55' } : MAT(p.roof.cover)],
          [t('Langų ir durų rėmai'), { name: t('rėmai'), color: ex.frame || '#2f3338' }]].filter((x) => x && x[1]);
        setF(3, true); T(t('Apdaila ir spalvos'), 24, 251);
        items.forEach(([lab, m], i) => {
          const c = Math.floor(i / 4), rr = i % 4, x0 = 24 + c * 110, y0 = 255 + rr * 6;
          try { doc.setFillColor(m.color || '#cccccc'); } catch (e) { doc.setFillColor(200, 200, 200); }
          doc.setDrawColor(...INK); doc.setLineWidth(0.15); doc.rect(x0, y0 - 3, 8, 4, 'FD');
          setF(2.4, false, MUT); T(lab + ':', x0 + 10, y0);
          setF(2.4, false); T(`${m.name}${m.code ? ' (' + m.code + ')' : ''} ${String(m.color || '').toUpperCase()}`.slice(0, 52), x0 + 38, y0);
        });
        const gz = footPolys(p).flatMap((x) => x.q), gm = gz.length ? gz.reduce((s, v) => s + groundOf(p, v[0], v[1]), 0) / gz.length : SR.ground;
        const z0 = p.site && p.site.z0 != null && p.site.z0 !== '' && isFinite(+p.site.z0) ? +p.site.z0 : null;
        setF(2.3, false, MUT);
        T(`±0,000 = ${t('1 aukšto švarių grindų lygis')}${z0 != null ? ' = ' + nf(z0, 2) + ' m LAS-07' : ' (' + t('absoliutinis aukštis – pagal topografinę nuotrauką, patikrinti') + ')'}. ${t('Vidutinė statinio zonos žemės altitudė')}: ${z0 != null ? nf(z0 + gm / 100, 2) + ' m LAS-07' : lvTxt(gm) + ' (' + t('santykinė') + ')'}.`, 24, 281);
        T(t('Esamas ir projektinis žemės paviršius – pagal reljefo modelį; esamo paviršiaus linija – pagal topografinę nuotrauką (patikrinti).'), 24, 285);
      };
      for (const s of D.SIDES) await sheet('elev', s, nA(), (D.sideName ? D.sideName(s) : s), [100, 200], (r) => fac(r, s));
      for (const sec of D.sectionsFor(p)) await sheet('sect', sec, nA(), t('Pjūvis') + ' ' + sec.name + '–' + sec.name, [100, 200]);
      if (D.kinds.stairs && D.kinds.stairs.list(p).length) await sheet('stairs', 0, nA(), t('Laiptų pjūvis L–L'), [50, 75, 100]); // pakopos, h/b, prošvaisa, turėklas
      // pjūvio perspektyva
      if (view3d && N.PerspSection && !N._pdfFast && opts.persp !== false) {
        try {
          const ps = await N.PerspSection.render(view3d, p, { w: opts.renderW || 1800, h: Math.round((opts.renderW || 1800) * 0.6), frames: opts.frames || 10, ao: (opts.frames || 10) >= 10 ? undefined : false });
          const j = ps && ps.url ? await L.toJpeg(ps.url, opts.renderW || 1800, 0.86) : null;
          if (j) {
            const num = nA(), cap = N.PerspSection.caption(p);
            const pg = addPage(num, cap, 'persp', null, t('Vaizdas informacinis, be mastelio'));
            setF(5, true); T(cap, 24, 21);
            const bw = 382, bh = 208, ar = j.w / j.h; let iw = bw, ih = bw / ar; if (ih > bh) { ih = bh; iw = bh * ar; }
            doc.addImage(j.url, 'JPEG', 24 + (bw - iw) / 2, 27 + (bh - ih) / 2, iw, ih, undefined, 'FAST');
            setF(2.6, false, MUT); T(t('Pjūvio plokštuma – brėžinio pjūvio linijoje. Pjūvio spalvos ir brūkšniuotė – pagal brėžinių legendą; žmonių figūros – masteliui.'), 24, 251);
            pg.stamp();
          }
        } catch (e) { console.warn('PP pjūvio perspektyva', e); }
      }
      // vizualizacijos
      for (const s of shots.slice(0, 3)) {
        const num = nA();
        const pg = addPage(num, t('Vizualizacija') + ' – ' + s.cap, 'vis', null, t('Vaizdas informacinis, be mastelio'));
        setF(5, true); T(t('Vizualizacija') + ' – ' + s.cap, 24, 21);
        const c = (await L.cropJpeg(s.url, 382 / 214)) || s;
        doc.addImage(c.url, 'JPEG', 24, 26, 382, 214, undefined, 'FAST');
        setF(2.6, false, MUT); T(t('Vizualizacija – informacinio pobūdžio; galutinės medžiagos ir spalvos – pagal apdailos žiniaraštį.'), 24, 251);
        pg.stamp();
      }
    }

    /* ===== Dokumentų sudėties žiniaraštis ===== */
    doc.setPage(listPg.pg);
    setF(5, true); T(t('Dokumentų sudėties žiniaraštis'), 24, 21);
    setF(2.6, false, MUT); T(t('Projektinių pasiūlymų sudėtis – pagal STR 1.04.04:2017 8 priedą (bendroji dalis, sklypas, architektūra; patikrinti).'), 24, 27);
    {
      let y = 38, x = 24;
      const head = () => { setF(2.6, true, MUT); T(t('Žymuo'), x, y); T(t('Pavadinimas'), x + 26, y); T(t('Mastelis'), x + 150, y); T(t('Psl.'), x + 172, y); y += 2; doc.setDrawColor(...INK); doc.setLineWidth(0.25); doc.line(x, y, x + 180, y); y += 5; };
      head();
      const all = pages.map((g) => [g.num, g.title, g.scale ? '1:' + g.scale : '—', String(g.page)]).concat([
        ['—', t('Topografinis planas (≤ 3 m.), NTR išrašas, sklypo ribų koordinatės'), '', t('trūksta')],
        ['—', t('Detalusis planas / PP rengimo užduotis (jei yra)'), '', t('trūksta')],
      ].concat(p.site && p.site.consent ? [['A7', t('Kaimyno sutikimas arba servitutas (statyti arčiau sklypo ribos)'), '', t('trūksta')]] : []));
      all.forEach((r) => {
        setF(2.8, r[0] !== '—'); T(r[0], x, y); setF(2.8, false, r[0] === '—' ? MUT : INK); T(doc.splitTextToSize(clean(r[1]), 120)[0], x + 26, y); T(r[2], x + 150, y); T(r[3], x + 172, y);
        doc.setDrawColor(...LINE); doc.setLineWidth(0.15); doc.line(x, y + 2, x + 180, y + 2); y += all.length > 30 ? 6.4 * 30 / all.length : 6.4;
      });
    }
    const annex = PP.annex8(p, pages);
    {
      const x = 214; let y = 32;
      setF(3.6, true); T(t('8 priedo kontrolinis sąrašas'), x, y); y += 6;
      setF(2.6, true, MUT); T(t('Punktas'), x, y); T(t('Sudėtis'), x + 14, y); T(t('Būsena'), x + 118, y); T(t('Lapai / pastaba'), x + 136, y); y += 2;
      doc.setDrawColor(...INK); doc.setLineWidth(0.25); doc.line(x, y, x + 190, y); y += 5;
      const COL = { yra: [30, 130, 60], dalinai: [190, 120, 0], 'trūksta': [200, 40, 40] };
      annex.forEach((a) => {
        setF(2.6, false, MUT); T(a.pt, x, y);
        setF(2.6, false, INK); T(doc.splitTextToSize(clean(t(a.name)), 102)[0], x + 14, y);
        setF(2.6, true, COL[a.st]); T(t(a.st), x + 118, y);
        const rf = a.ref.length ? (a.ref.length > 3 ? a.ref[0] + '…' + a.ref[a.ref.length - 1] : a.ref.join(', ')) : '';
        setF(2.4, false, MUT); T(rf || '—', x + 136, y);
        if (a.why) { setF(2.2, false, MUT); doc.splitTextToSize(clean(t(a.why)), 54).slice(0, 2).forEach((ln, i) => T(ln, x + 136, y + 3.2 + i * 2.9)); }
        const base = a.why ? (doc.splitTextToSize(clean(t(a.why)), 54).length > 1 ? 6.1 : 3.2) : 0;
        doc.setDrawColor(...LINE); doc.setLineWidth(0.15); doc.line(x, y + base + 1.8, x + 190, y + base + 1.8); y += base + 6.2;
      });
      y += 2; setF(2.4, false, MUT);
      T(t('Yra – sugeneruota iš modelio; dalinai – sugeneruota, bet reikia architekto duomenų; trūksta – pridedama atskirai. Visa – patikrinti.'), x, y);
    }
    listPg.stamp();

    const n = doc.internal.getNumberOfPages();
    for (let i = 1; i <= n; i++) { doc.setPage(i); setF(2.2, false, MUT); T(`${i} / ${n}`, 410, 293, { align: 'right' }); }
    PP.last = { pages: pages.map((g) => ({ num: g.num, title: g.title, kind: g.kind, page: g.page, scale: g.scale, info: g.info || null })), n, tep: tep.map((r) => ({ key: r.key, label: r.label, unit: r.unit, value: r.value, txt: r.txt, src: r.src })), findings: printed, regCount: regF.length, annex, ms: Math.round(performance.now() - t0), rendersMs: Math.round(tR - t0), shots: shots.length };
    return doc.output('blob');
  };
})();
