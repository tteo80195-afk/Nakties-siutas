/* Normos, plotai ir energija.
   Supaprastinta patikra pagal Lietuvos statybos techninius reglamentus (STR) individualiam namui.
   Tai ne oficiali ekspertizė: skaičiavimai apytiksliai, skirti klaidoms pastebėti dar projektuojant.
   API: N.Norms.areas(p), N.Norms.check(p), N.Norms.energy(p), N.Norms.improve(p), N.Norms.pdfPage(doc, p, lt),
        N.Norms.ui.block(app), N.Norms.ui.panel(app), N.Norms.ui.badge(app), N.Norms.ui.click(app, btn). */
(function () {
  const N = (window.N = window.N || {});
  const G = N.G;
  const tr = (s, v) => (N.t ? N.t(s, v) : s); // vertimas (i18n.js); lietuviškai – tas pats tekstas
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const f1 = (v) => N.fmtN(v, 1);

  /* ---------- Patalpų klasifikacija – core/areas.js (V2-E2) ---------- */
  const CA = N.Core.areas;
  const classOf = CA.classOf;
  const SLEEP = ['bedroom', 'kids'];
  const LIGHT = ['living', 'dining', 'bedroom', 'kids', 'office', 'kitchen'];

  /* ---------- Ribinės vertės (V2 galės papildyti) ---------- */
  const R = (N.NORM_RULES = {
    hLiving: 250, // cm, gyvenamųjų kambarių ir virtuvės aukštis
    hLivingAttic: 230, // cm, mansardoje
    hAux: 220, // cm, pagalbinės patalpos
    // STR 2.02.12:2026 43 p. 1 lentelė: vienas kambarys ≥ 16 m², kiti ≥ 9 m²; svetainė ≥ 3,3 m, kiti kambariai ≥ 2,6 m pločio
    // (mansardiniam aukštui netaikoma). Virtuvei, voniai, WC, koridoriui – rekomendacijos, ne STR.
    minArea: { bedroom: 9, kids: 9, office: 9, living: 16, kitchen: 6, wc: 1.2, bath: 3 }, // m²
    minWidth: { bedroom: 260, kids: 260, office: 260, living: 330, kitchen: 170, wc: 80, bath: 150, corridor: 90, hall: 110 }, // cm, grynasis
    strRooms: ['bedroom', 'kids', 'office', 'living'], // kambariai, kuriems taikoma STR 2.02.12:2026 1 lentelė
    lightErr: 1 / 10, lightWarn: 1 / 8, // langų ir grindų plotų santykis
    escapeW: 50, escapeH: 80, escapeSill: 120, // cm, evakuacinis langas (varčia ir palangė)
    // TODO-patikrinti: evakuacinio lango matmenys 0,5 × 0,8 m ir palangė ≤ 1,2 m – Gyvenamųjų pastatų gaisrinės saugos taisyklės
    // (PAGD 2011-02-22 Nr. 1-64) punktas nepatvirtintas; vartotojui rodoma „prielaida – tikslinama“ (N1)
    escapeSrc: 'TODO-patikrinti: PAGD 2011-02-22 Nr. 1-64 – evakuacinio lango matmenys ir palangės aukštis',
    extDoorW: 100, // cm, nominalus įėjimo durų plotis (~0,9 m laisvas)
    intDoorW: 80, // cm, gyvenamųjų kambarių durys
    stairW: 90, stairWErr: 80, stairRise: 20, stairGoing: 25, // cm; pakopa ≤ 20 cm, gylis ≥ 25 cm (STR 2.02.09:2005 47.4 p.)
    stairRailH: 90, // STR 2.02.12:2026 71.1 p.
    doorH: 200, garageGateW: 230, guardSill: 90, guardDrop: 150, // STR 2.02.12:2026 35.6, 59, 35.1 p.
    stairStep: [60, 65], // cm, 2h + b – patogaus žingsnio taisyklė (STR 2.02.01:2004 11 lentelė: p = 0,65 − 2h; vienbučiams – rekomendacija)
    siteDist: 300, siteDistK: 0.5, // cm iki sklypo ribos be kaimyno sutikimo; aukštesniems nei 8,5 m – +0,5 m kiekvienam metrui (STR 2.02.12:2026 10 p.)
    heightTip: 850, // cm, dažna detaliųjų planų riba
    coverTip: 0.3, // užstatymo tankis
    atticMinH: 160, // cm, žemesnės dalys į naudingą plotą neįskaičiuojamos
  });

  /* ---------- Normų redakcija (e1230): iki 2026-12-31 – STR 2.02.09:2005, nuo 2027-01-01 – STR 2.02.12:2026 ----------
     Lemia specialiųjų reikalavimų išdavimo data; jei jie neišduoti – leidimo (SLD) prašymo, jei leidimo nereikia – projektavimo sutarties data
     (Statybos įstatymo 24 str. 24 d.; privati redakcija – tikslinama), NE statybos pradžia. Data – p.statyb.normDate ('YYYY-MM-DD');
     nenurodyta – nauja redakcija (naujas projektas; rezultatas nepriklauso nuo šiandienos datos). Šaltinis – ŽINIOS docs/zinios/01-str-2027.md. */
  const ED_CUT = '2027-01-01';
  const edDate = (p) => { const d = p && p.statyb && p.statyb.normDate; return /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(Date.parse(d)) ? d : null; };
  function edition(p) {
    const date = edDate(p), old = !!date && date < ED_CUT;
    return { id: old ? 'old' : 'new', old, date, str: old ? 'STR 2.02.09:2005' : 'STR 2.02.12:2026',
      text: old ? `Taikoma redakcija, galiojusi iki 2026-12-31: STR 2.02.09:2005 (nurodyta data ${date}).`
        : date ? `Taikoma redakcija nuo 2027-01-01: STR 2.02.12:2026 „Pastatai“ (nurodyta data ${date}).`
          : 'Taikoma redakcija nuo 2027-01-01: STR 2.02.12:2026 „Pastatai“ (specialiųjų reikalavimų ar leidimo prašymo data nenurodyta).' };
  }
  /** Langų ir grindų santykio riba patalpai: senoji redakcija – kambariai 1:6, virtuvė 1:8, stoglangiai 1:10; naujoji santykio nenustato – 1:8 rekomendacija. */
  const lightK = (p, type, allRoof) => (allRoof ? 10 : edition(p).old && type !== 'kitchen' ? 6 : 8);
  /** Pagalbinės patalpos aukštis, cm: senoji (4 priedas) – sanitariniai mazgai ir koridoriai 2,5 m (pastogėje 2,3), techninės ir garažas 2,1 m; naujoji – 2,2 m. */
  const auxH = (p, r, attic) => (!edition(p).old || r.level < 0 ? R.hAux : ['bath', 'wc', 'corridor', 'hall'].includes(r.type) ? (attic ? 230 : 250) : ['garage', 'tech'].includes(r.type) ? 210 : R.hAux);

  /* ---------- Pagalbinės funkcijos ---------- */
  const lvl = (p, i) => N.getLevel(p, i) || { height: 280, slab: 30 };
  const allLevels = (p) => p.levels.map((l) => l.idx).filter((i) => N.levelPolys(p, i).length).sort((a, b) => a - b);
  // E13b: tuštuma ir neįrengta pastogė (p-erdves.js) – ne patalpos: normos joms netaikomos
  const indoor = (p, li) => p.rooms.filter((r) => (li == null || r.level === li) && !N.isOutdoor(r) && r.pts.length >= 3 && !(N.isSpace && N.isSpace(r)));
  const roomAt = (p, li, pt) => indoor(p, li).find((r) => G.inPoly(pt, r.pts));
  const roomName = (r) => r.name || (N.ROOM_TYPES[r.type] || {}).name || 'Patalpa';
  const isPitched = (p) => !!(N.ROOF_TYPES[p.roof && p.roof.type] || {}).pitched;
  const rnm = (r) => '„' + roomName(r) + '“';

  // T32 / V2-E2: statybinis plotas (levelGross) – core/areas.js
  /** Grynasis kambario plotis, cm (T68): trumpiausia grynojo kontūro (vidiniai sienų paviršiai – core/areas.js netPolygon;
   *  išorinė siena atimama per pusę išorinės, vidinė – per pusę vidinės storio) gabarito kraštinė. Išsigimusiam kontūrui – kaip anksčiau. */
  /** T65: grynojo kontūro vidinio ilgio mediana kertant jį 41 linija statmenai ašiai ax (0 – ilgis x kryptimi). Kontūre su
   *  laipteliu (kraštinė dalinai prie storesnės sienos) gabaritas būtų platesnis už daugumą patalpos – mediana rodo tikrąjį plotį. */
  function scanMedian(q, b, ax) {
    const lo = ax ? b.x0 : b.y0, span = ax ? b.w : b.h, L = [];
    for (let k = 1; k <= 41; k++) {
      const c = lo + (span * k) / 42, xs = [];
      q.forEach((A, i) => {
        const B = q[(i + 1) % q.length], a = ax ? A[0] : A[1], bb = ax ? B[0] : B[1];
        if ((a <= c) !== (bb <= c)) { const t = (c - a) / (bb - a); xs.push(ax ? A[1] + (B[1] - A[1]) * t : A[0] + (B[0] - A[0]) * t); }
      });
      xs.sort((u, v) => u - v);
      let s = 0; for (let j = 0; j + 1 < xs.length; j += 2) s += xs[j + 1] - xs[j];
      L.push(s);
    }
    L.sort((u, v) => u - v);
    return L[20];
  }
  function netWidth(p, r) {
    const q = CA.netPolygon ? CA.netPolygon(p, r) : null;
    if (q && q.length >= 3) { const bq = G.bbox(q); return q.length > 4 ? Math.min(scanMedian(q, bq, 0), scanMedian(q, bq, 1)) : Math.min(bq.w, bq.h); }
    const b = G.bbox(r.pts);
    return Math.min(b.w, b.h) - (p.settings.intWall || 12);
  }

  /** Angos centras ant sienos ašies. */
  function openingPt(x) {
    const w = x.wall, L = G.dist(w.a, w.b) || 1;
    const t = x.along / L;
    return [w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t];
  }
  /** Patalpos abipus angos (sujungtos kolinearios sienos turi kelių patalpų sąrašą, todėl tikriname geometriją). */
  function openingRooms(p, x) {
    if (!x.wall) return [];
    const q = openingPt(x);
    return indoor(p, x.o.level).filter((r) => r.pts.some((a, i) => G.proj(a, r.pts[(i + 1) % r.pts.length], q).d < 2));
  }
  /** Angos su informacija apie patalpas: {o, wall, rooms, ext}. */
  function levelOpenings(p, li) {
    return cached(p, 'op' + li, () => N.levelGeom(p, li).openings.filter((x) => x.wall && x.wall.kind !== 'fence').map((x) => {
      const rooms = openingRooms(p, x);
      return { o: x.o, wall: x.wall, along: x.along, rooms, ext: !!x.wall.ext && rooms.length === 1 };
    }));
  }
  /** Langai ir durys kambario sienose. */
  function roomOpenings(p, r) {
    return levelOpenings(p, r.level).filter((x) => x.rooms.some((q) => q.id === r.id)).concat(roofWins(p, r));
  }
  /** Stoglangiai virš kambario – kaip langai (šviesa, kryptis, evakuacija); palangė – lubų aukštis ties apatiniu kraštu. */
  function roofWins(p, r) {
    if (!N.roofWindows || r.level !== N.topLevel(p) || !(N.ROOF_TYPES[(p.roof || {}).type] || {}).pitched) return [];
    return N.roofWindows(p).filter((w) => G.inPoly([w.x, w.y], r.pts)).map((w) => {
      const d = N.ROOF_WIN[w.preset] || {};
      const ww = +w.w || d.w || 78, hh = d.kind === 'dormer' ? 115 : +w.h || d.h || 118;
      // kryptis žemyn šlaitu: lubų (stogo) aukščio gradientas
      let dir = null, sill = 90;
      if (N.Attic && N.Attic.info(p)) {
        const f = (x, y) => N.Attic.under(p, x, y);
        const gx = f(w.x + 10, w.y) - f(w.x - 10, w.y), gy = f(w.x, w.y + 10) - f(w.x, w.y - 10), gl = Math.hypot(gx, gy);
        if (gl > 0.01 && isFinite(gl)) dir = [-gx / gl, -gy / gl];
        const I = N.Attic.info(p), pitch = p.roof.type === 'mansard' ? 70 : I.pitch;
        if (dir && d.kind !== 'dormer') sill = Math.round(Math.max(0, N.Attic.ceilAt(p, w.x + dir[0] * (hh / 2) * Math.cos((pitch * Math.PI) / 180), w.y + dir[1] * (hh / 2) * Math.cos((pitch * Math.PI) / 180))));
      } else if (N.roofSlopeDir) dir = N.roofSlopeDir(p, w.x, w.y);
      return { o: { kind: 'window', w: ww, h: hh, sill, style: 'single', level: r.level, roof: true }, wall: null, along: 0, rooms: [r], ext: true, roof: true, dir };
    });
  }

  /* ---------- Laisvas aukštis po šlaitiniu stogu ---------- */
  // Prielaida: aukščio dalys < 1,6 m į naudingą plotą neįskaičiuojamos (kadastrinių matavimų taisyklės);
  // mansardos gyvenamajame kambaryje ≥ 2,3 m aukštis turi būti bent pusėje grindų ploto.
  // Stogo geometrija – kaip 3D ir sąmatoje: šlaitas nuo išorinės sienos, mansardos apatinis šlaitas 72° iki h1 ≤ 1,7 m, viršus 18°.
  // Šlaito pradžia: viršutinio aukšto pusaukštės sienelės aukštis level.knee (cm, vidinis); jei jo nėra – stogas
  // remiasi į pilno aukščio sienas, todėl lubos visur lygios. Geometrija – N.Attic (attic.js), ta pati kaip 3D.
  function ceilingFn(p, li) {
    // bendra geometrija su 3D ir sąmata (attic.js); −1 – išorinės sienos storyje
    const I = N.Attic && N.Attic.info(p);
    if (!I || I.li !== li) return null;
    return (x, y) => (N.Attic.inWall(p, x, y) ? -1 : Math.max(0, N.Attic.ceilAt(p, x, y)));
  }
  /** Kambario aukščių pasiskirstymas: {min, max, low (dalis < 1,6 m), okLiving (dalis ≥ 2,3 m), sloped}. */
  function roomHeights(p, r) {
    return cached(p, 'rh' + r.id, () => {
      const L = lvl(p, r.level);
      const fn = ceilingFn(p, r.level);
      if (!fn) { const low = L.height < R.atticMinH ? 1 : 0; return { min: L.height, max: L.height, low, okLiving: L.height >= R.hLivingAttic ? 1 : 0, sloped: false }; }
      const b = G.bbox(r.pts), st = Math.max(10, Math.min(25, Math.sqrt((b.w * b.h) / 900)));
      let n = 0, low = 0, ok = 0, mn = Infinity, mx = 0;
      for (let x = b.x0 + st / 2; x < b.x1; x += st) for (let y = b.y0 + st / 2; y < b.y1; y += st) {
        if (!G.inPoly([x, y], r.pts)) continue;
        const h = fn(x, y);
        if (h < 0) continue;
        n++; if (h < R.atticMinH) low++; if (h >= R.hLivingAttic) ok++;
        mn = Math.min(mn, h); mx = Math.max(mx, h);
      }
      if (!n) return { min: L.height, max: L.height, low: 0, okLiving: 1, sloped: false };
      return { min: mn, max: mx, low: low / n, okLiving: ok / n, sloped: mn < L.height - 1 };
    });
  }
  /** Įėjimo slenksčio aukštis virš žemės prie durų (cm): grindų lygis − žemė 1,2 m nuo durų (terrain.js). */
  function entranceStep(p, x) {
    const w = x.wall, L = G.dist(w.a, w.b) || 1;
    const dx = (w.b[0] - w.a[0]) / L, dy = (w.b[1] - w.a[1]) / L;
    const q = openingPt(x), r = x.rooms[0];
    let n = [-dy, dx];
    if (r && G.inPoly([q[0] + n[0] * 25, q[1] + n[1] * 25], r.pts)) n = [dy, -dx];
    const ox = q[0] + n[0] * 120, oy = q[1] + n[1] * 120;
    let gz = -45;
    try { if (N.Terrain && N.Terrain.ground) gz = N.Terrain.ground(p, ox, oy); } catch (e) { N.reportError('norms.reljefas', e); }
    return N.levelZ(p, x.o.level) - gz;
  }
  /** Kaimynų namų stačiakampiai – tie patys, kuriuos rodo planas ir 3D (siteui.js, view3d.js). */
  function neighborRects(p) {
    const S = (N.Terrain && N.Terrain.siteOf ? N.Terrain.siteOf(p) : null) || p.site;
    const side = p.site.street || 'S', cx = S.x + S.w / 2, cy = S.y + S.d / 2;
    const spots = side === 'S' || side === 'N' ? [[S.x - 1100, cy, 'y'], [S.x + S.w + 1100, cy, 'y'], [cx, side === 'S' ? S.y - 1100 : S.y + S.d + 1100, 'x']] : [[cx, S.y - 1100, 'x'], [cx, S.y + S.d + 1100, 'x'], [side === 'E' ? S.x - 1100 : S.x + S.w + 1100, cy, 'y']];
    return spots.map(([x, y, ax]) => { const w = ax === 'x' ? 1200 : 900, d = ax === 'x' ? 900 : 1200; return { x0: x - w / 2, x1: x + w / 2, y0: y - d / 2, y1: y + d / 2 }; });
  }
  /** Lango azimuto sektorius tiesioginei saulei (PR–PV, 112,5°–247,5°). */
  const sunny = (az) => { const a = ((az % 360) + 360) % 360; return a >= 112.5 && a <= 247.5; };

  /* ---------- Tikslūs plotai (grynasis kontūras, dalis žemiau 1,6 m) – core/areas.js (V2-E2) ---------- */
  const netArea = CA.netArea, lowPart = CA.lowPart, lowArea = CA.lowArea, ceilGrid = CA.ceilGrid;

  /* ---------- 1. Plotai – core/areas.js (V2-E2): N.Norms.areas – plonas apvalkalas ---------- */
  const areas = (p) => CA(p);

  /* ---------- 2a. Patalpų patikros (greitos: naudojamos ir pilnoje patikroje, ir gyvai plane) ---------- */
  function roomChecks(p, li) {
    return cached(p, 'rc' + li, () => {
      const out = [];
      const add = (severity, code, title, text, fix, level, roomId, ex) => out.push(Object.assign({ severity, code, title, text, fix, level, roomId }, ex || {}));
      // e1228: skaičiavimo išklotinė su įstatytais dydžiais – rašoma ten pat, kur priimamas sprendimas (statybininko „Normos“, N.Norms.trace)
      const tr = [], T = (code, who, calc, lim, ok) => tr.push({ code, who, calc, lim, ok: !!ok }), m2 = (cm) => N.fmtN(cm / 100, 2), n2 = (v) => N.fmtN(v, 2);
      Object.defineProperty(out, 'trace', { value: tr, enumerable: false });
      const U = Object.assign({ recup: true }, p.utilities || {});
      const top = N.topLevel(p);
      indoor(p, li).forEach((r) => {
        const L = lvl(p, r.level);
        const cls = classOf(r);
        const a = netArea(p, r);
        const w = netWidth(p, r);
        const attic = r.level === top && r.level > 0 && isPitched(p);
        const isLivingH = cls === 'gyv' || r.type === 'kitchen';
        const tnm = (N.ROOM_TYPES[r.type] || {}).name || 'Patalpa';
        const LH = N.roomCeilH ? N.roomCeilH(p, r) : L.height; // E13b: patalpos lubų aukštis r.ceilH (≤ aukšto)
        const hA = auxH(p, r, attic), ED = edition(p);
        if (isLivingH) {
          const need = attic ? R.hLivingAttic : R.hLiving;
          T('height', roomName(r), `h = ${m2(LH)} m`, `≥ ${m2(need)} m${attic && !ED.old ? ' (mansardai – rekomendacija)' : ''}`, LH >= need);
          if (LH < need) add('klaida', 'height', 'Per žemos lubos: ' + roomName(r),
            `Gyvenamųjų kambarių ir virtuvės aukštis turi būti ne mažesnis kaip ${f1(need / 100)} m${attic ? ' (mansardoje)' : ''}, dabar ${f1(LH / 100)} m.`,
            `Padidinkite ${N.levelName(r.level).toLowerCase()} lubų aukštį iki ${need} cm.`, r.level, r.id, { val: f1(LH / 100) + ' m', lim: '≥ ' + f1(need / 100) + ' m', fx: LH === L.height ? { k: 'height', li: r.level, cm: need } : undefined });
        } else if (cls !== 'neg' && LH < hA) {
          add('įspėjimas', 'height', 'Žemos lubos: ' + roomName(r), `Pagalbinių patalpų aukštis turi būti ne mažesnis kaip ${f1(hA / 100)} m, dabar ${f1(LH / 100)} m.`, `Padidinkite lubų aukštį iki ${hA} cm.`, r.level, r.id, { val: f1(LH / 100) + ' m', lim: '≥ ' + f1(hA / 100) + ' m', fx: { k: 'height', li: r.level, cm: hA } });
        }
        if (!isLivingH && cls !== 'neg') T('height', roomName(r), `h = ${m2(LH)} m`, `≥ ${m2(hA)} m`, LH >= hA);
        const rh = roomHeights(p, r);
        const low = lowArea(p, r);
        if (isLivingH && rh.sloped) T('attic', roomName(r), `A(h ≥ ${m2(R.hLivingAttic)} m) / A = ${n2(rh.okLiving * a)} / ${n2(a)} = ${n2(rh.okLiving)}`, ED.old ? '≥ 0,50' : '≥ 0,50 (rekomendacija)', rh.okLiving >= 0.5);
        if (isLivingH && rh.sloped && rh.okLiving < 0.5) add('klaida', 'attic', 'Per mažai aukščio mansardoje: ' + roomName(r),
          `Mansardos gyvenamajame kambaryje ne mažesnis kaip ${f1(R.hLivingAttic / 100)} m aukštis turėtų būti bent pusėje grindų ploto, dabar – ${Math.round(rh.okLiving * 100)} %.`,
          'Padidinkite pusaukštės sienelės aukštį ar stogo nuolydį, sumažinkite kambarį iki aukštesnės dalies arba skirkite jį pagalbinei paskirčiai.', r.level, r.id, { val: Math.round(rh.okLiving * 100) + ' % ploto ≥ 2,3 m', lim: '≥ 50 %' });
        const minA = R.minArea[r.type];
        const strRoom = !ED.old && R.strRooms.includes(r.type); // senojoje redakcijoje mažiausių plotų ir pločių nerasta – rekomendacija
        const cnt = a - low;
        if (minA && !(attic && R.strRooms.includes(r.type))) T('area', roomName(r), low > 0.005 ? `A = ${n2(a)} − ${n2(low)} (h < 1,6 m) = ${n2(cnt)} m²` : `A = ${n2(cnt)} m²`, `≥ ${n2(minA)} m²${strRoom ? '' : ' (rekomendacija)'}`, cnt >= minA - 0.05);
        // STR 2.02.12:2026 1 lentelė mansardiniam aukštui netaikoma
        if (minA && !(attic && R.strRooms.includes(r.type)) && cnt < minA - 0.05) add('įspėjimas', 'area', 'Maža patalpa: ' + roomName(r),
          `${tnm}: plotas ${strRoom ? 'turi būti' : 'rekomenduojamas'} ne mažesnis kaip ${f1(minA)} m², dabar ${f1(cnt)} m²${low > 0.005 ? ' (be dalies, žemesnės nei 1,6 m)' : ''}.`,
          'Padidinkite patalpą: patraukite sieną pele.', r.level, r.id, { val: f1(cnt) + ' m²', lim: '≥ ' + f1(minA) + ' m²' });
        const minW = R.minWidth[r.type];
        if (minW && !(attic && R.strRooms.includes(r.type))) T('width', roomName(r), `b = ${m2(w)} m`, `≥ ${m2(minW)} m${strRoom ? '' : ' (rekomendacija)'}`, w >= minW - 2);
        if (minW && !(attic && R.strRooms.includes(r.type)) && w < minW - 2) add('įspėjimas', 'width', 'Siaura patalpa: ' + roomName(r),
          `${tnm}: plotis ${strRoom ? 'turi būti' : 'rekomenduojamas'} ne mažesnis kaip ${f1(minW / 100)} m, dabar ~${f1(w / 100)} m.`,
          'Patraukite sieną, kad patalpa būtų platesnė.', r.level, r.id, { val: '~' + f1(w / 100) + ' m', lim: '≥ ' + f1(minW / 100) + ' m' });
        // natūrali šviesa
        const ops = roomOpenings(p, r);
        const wins = ops.filter((x) => x.o.kind === 'window' && x.ext);
        // FABLE-B (S40, kritika-2320 – perimta iš P): stiklinės lauko durys (balkono / terasos, DOOR_TYPES style 'glass') – ir natūrali šviesa, ir išėjimas;
        // stiklo plotas – 70 % durų angos (prielaida – tikslinama: rėmas ir apatinė dalis)
        const gdoors = ops.filter((x) => x.o.kind === 'door' && x.ext && ((N.DOOR_TYPES || {})[x.o.type] || {}).style === 'glass');
        const clash = attic && N.Attic && N.Attic.windowClash ? wins.filter((x) => !x.roof && N.Attic.windowClash(p, x.o)) : [];
        const clashFx = clash.length ? { k: 'roofwin', ids: clash.map((x) => x.o.id) } : null;
        if (LIGHT.includes(r.type) && a > 2) {
          const wa = wins.reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0) + gdoors.reduce((s, x) => s + (0.7 * x.o.w * x.o.h) / 1e4, 0);
          const ratio = wa / a;
          const allRoof = wins.length && wins.every((x) => x.roof) && !gdoors.length;
          const kL = lightK(p, r.type, allRoof), req = 1 / kL, lim = '1:' + kL, soft = !ED.old;
          const need = a * req;
          T('light', roomName(r), `A_l / A_g = ${n2(wa)} / ${n2(a)} = ${N.fmtN(ratio, 3)}${ratio > 0 ? ` (1:${N.fmtN(1 / ratio, 1)})` : ''}`, `≥ ${N.fmtN(req, 3)} (${lim}${soft ? ', rekomendacija' : ''})`, ratio >= req);
          const fxL = clashFx || (wins.some((x) => !x.roof) ? { k: 'light', room: r.id, m2: Math.ceil(need * 100) / 100 } : null);
          if (!wins.length && !gdoors.length) {
            const base = r.level < 0;
            add('klaida', 'light', 'Nėra lango: ' + roomName(r),
              (SLEEP.includes(r.type) && base ? 'Rūsyje be langų miegamojo įrengti negalima. ' : '') + 'Gyvenamuosiuose kambariuose ir virtuvėje privalo būti natūrali šviesa – langas išorinėje sienoje ar stoglangis.',
              base ? 'Pakeiskite patalpos paskirtį (pvz., į sandėlį ar kino kambarį) arba perkelkite ją į antžeminį aukštą.' : 'Pridėkite langą išorinėje sienoje.', r.level, r.id, { val: 'langų nėra', lim: lim, fx: base ? null : { k: 'addwin', room: r.id } });
          } else if (ratio < req * 0.8) {
            add(soft ? 'įspėjimas' : 'klaida', 'light', 'Per mažai šviesos: ' + roomName(r), `Langų plotas ${f1(wa)} m² – tik 1:${Math.round(1 / ratio)} grindų ploto. ${soft ? 'Rekomenduojama' : 'Reikia'} bent ${lim}.`, clashFx ? 'Paverskite į stogą įsirėžiančius langus stoglangiais.' : `Padidinkite langus arba pridėkite dar vieną: reikia ~${f1(need)} m² langų.`, r.level, r.id, { val: '1:' + N.fmtN(1 / ratio, 1), lim: '≥ ' + lim, fx: fxL });
          } else if (ratio < req) {
            add('įspėjimas', 'light', 'Mažoka šviesos: ' + roomName(r), `Langų plotas ${f1(wa)} m² – 1:${Math.round(1 / ratio)} grindų ploto. ${soft ? 'Rekomenduojama' : 'Reikia'} bent ${lim}.`, `Padidinkite langus iki ~${f1(need)} m².`, r.level, r.id, { val: '1:' + N.fmtN(1 / ratio, 1), lim: '≥ ' + lim, fx: fxL });
          }
        }
        // vėdinimas
        const wet = (N.ROOM_TYPES[r.type] || {}).wet || r.type === 'kitchen';
        if (wet) T('vent', roomName(r), `langų = ${wins.length}, rekuperacija = ${U.recup ? 'yra' : 'nėra'}`, 'langas arba mechaninis šalinimas', wins.length || U.recup);
        if (wet && !wins.length && !U.recup) add('įspėjimas', 'vent', 'Vėdinimas: ' + roomName(r),
          'Patalpa be lango, o rekuperacijos nėra. Vonioms, WC, skalbykloms ir virtuvėms būtina ištraukiamoji ventiliacija.',
          'Įjunkite rekuperaciją skiltyje „Išorė ir aplinka → Inžinerija“ arba pridėkite langą.', r.level, r.id, { val: 'be lango ir rekuperacijos', lim: 'ištraukiamoji ventiliacija', fx: { k: 'recup' } });
        if (SLEEP.includes(r.type) && r.level >= 1) { const B = wins.map((x) => { const st = N.WIN_STYLES[x.o.style] || N.WIN_STYLES.single; return { b: x.o.w / Math.max(1, st.cols), h: x.o.h / Math.max(1, st.rows), s: +x.o.sill || 0, op: st.opens > 0 }; }).sort((m, n) => n.op - m.op || n.b * n.h - m.b * m.h), ok1 = (q) => q.op && q.b >= R.escapeW && q.h >= R.escapeH && q.s <= R.escapeSill, q = B.find(ok1) || B[0];
          T('escape', roomName(r), gdoors.length ? 'stiklinės lauko durys' : q ? `b × h = ${m2(q.b)} × ${m2(q.h)} m, palangė = ${m2(q.s)} m${q.op ? '' : ', neatidaromas'}` : 'langų = 0', `≥ ${m2(R.escapeW)} × ${m2(R.escapeH)} m, palangė ≤ ${m2(R.escapeSill)} m (prielaida – tikslinama)`, gdoors.length || B.some(ok1)); }
        // evakuacinis langas miegamajame virš 1 aukšto (N1: be langų – neatitinka, ne „atitinka“ tuščiai aibei)
        if (SLEEP.includes(r.type) && r.level >= 1 && gdoors.length) { /* S40: stiklinės lauko durys į balkoną – išėjimas gaisro atveju */ }
        else if (SLEEP.includes(r.type) && r.level >= 1 && !wins.length) {
          add('klaida', 'escape', 'Nėra evakuacinio lango: ' + roomName(r),
            'Miegamajame aukštesniame aukšte turi būti bent vienas atidaromas langas, pro kurį gaisro metu galima išlipti: varčia ne mažesnė kaip 0,5 × 0,8 m, palangė ne aukščiau 1,2 m (matmenys: prielaida – tikslinama). Šiame miegamajame langų išorinėje sienoje ar stoge nėra.',
            'Pridėkite atidaromą langą išorinėje sienoje (vienvėrį ar dvivėrį, palangė ≤ 1,2 m) arba evakuacinį stoglangį.', r.level, r.id,
            { val: 'langų nėra', lim: 'varčia ≥ 0,5 × 0,8 m, palangė ≤ 1,2 m', fx: { k: 'addwin', room: r.id } });
        } else if (SLEEP.includes(r.type) && r.level >= 1) {
          const sash = (x) => { const st = N.WIN_STYLES[x.o.style] || N.WIN_STYLES.single; return st.opens > 0 && x.o.w / Math.max(1, st.cols) >= R.escapeW && x.o.h / Math.max(1, st.rows) >= R.escapeH && (x.o.sill || 0) <= R.escapeSill; };
          if (!wins.some(sash)) {
            const big = wins.filter((x) => !x.roof && !(clashFx && clashFx.ids.includes(x.o.id))).sort((m, n) => n.o.w * n.o.h - m.o.w * m.o.h)[0];
            add('įspėjimas', 'escape', 'Evakuacinis langas: ' + roomName(r),
              'Miegamajame aukštesniame aukšte turi būti bent vienas atidaromas langas, pro kurį gaisro metu galima išlipti: varčia ne mažesnė kaip 0,5 × 0,8 m, palangė ne aukščiau 1,2 m (matmenys: prielaida – tikslinama).',
              clashFx ? 'Paverskite į stogą įsirėžiančius langus stoglangiais (evakuaciniais).' : 'Pažymėkite langą ir pasirinkite atidaromą tipą (vienvėris ar dvivėris) arba padidinkite jį.', r.level, r.id,
              { val: 'nėra tinkamo lango', lim: 'varčia ≥ 0,5 × 0,8 m, palangė ≤ 1,2 m', fx: clashFx || (big ? { k: 'escape', id: big.o.id } : null) });
          }
        }
      });
      // durų pločiai
      levelOpenings(p, li).forEach((x) => {
        if (x.o.kind !== 'door') return;
        const dt = N.DOOR_TYPES[x.o.type] || {};
        const rs = x.rooms;
        if (x.ext && rs[0]) {
          if (dt.style !== 'garage') T('doorh', roomName(rs[0]), `h = ${m2(x.o.h)} m`, `≥ ${m2(R.doorH)} m`, x.o.h >= R.doorH); else T('doorh', 'Garažo vartai', `b = ${m2(x.o.w)} m`, `≥ ${m2(R.garageGateW)} m`, x.o.w >= R.garageGateW);
          if (dt.style !== 'garage' && rs[0].type !== 'garage' && li === 0 && classOf(rs[0]) !== 'neg') T('doorw', 'Lauko durys: ' + roomName(rs[0]), `b = ${m2(x.o.w)} m, laisvas praėjimas ${m2(x.o.w)} − 0,10 = ${m2(x.o.w - 10)} m`, `≥ ${m2(R.extDoorW)} m`, x.o.w >= R.extDoorW);
          // STR 2.02.12:2026 35.6 p. (STR 2.02.09:2005 47.12 p.): bekliūtis durų aukštis ≥ 2 m; 59 p.: garažo vartai ≥ 2,3 m pločio
          if (dt.style !== 'garage' && x.o.h < R.doorH) add('įspėjimas', 'doorh', 'Per žemos lauko durys: ' + roomName(rs[0]), `Lauko durų aukštis ${x.o.h} cm. Bekliūtis durų aukštis turi būti ne mažesnis kaip 2 m.`, `Padidinkite durų aukštį iki ${R.doorH + 10} cm.`, li, rs[0].id,
            { val: x.o.h + ' cm', lim: '≥ ' + R.doorH + ' cm', fx: { k: 'doorh', id: x.o.id, h: R.doorH + 10 } });
          if (dt.style === 'garage' && x.o.w < R.garageGateW) add('įspėjimas', 'garagegate', 'Siauri garažo vartai', `Garažo vartų plotis ${x.o.w} cm, o turi būti ne mažesnis kaip 2,3 m.`, `Padidinkite vartų plotį iki ${R.garageGateW + 20} cm.`, li, rs[0].id,
            { val: x.o.w + ' cm', lim: '≥ ' + R.garageGateW + ' cm', fx: { k: 'doorw', id: x.o.id, w: R.garageGateW + 20 } });
          if (dt.style !== 'garage' && rs[0].type !== 'garage' && x.o.w < R.extDoorW && li === 0 && classOf(rs[0]) !== 'neg') {
            const clear = x.o.w - 10, bad = clear < 85;
            add(bad ? 'įspėjimas' : 'patarimas', 'doorw', 'Siauros lauko durys: ' + roomName(rs[0]), `Lauko durų plotis ${x.o.w} cm – laisvas praėjimas apie ${clear} cm. ${bad ? 'Bekliūtis durų plotis turi būti ne mažesnis kaip 0,85 m.' : 'Rekomenduojama ~0,9 m laisvo pločio (baldams įnešti, prieinamumui).'}`, `Padidinkite durų plotį iki ${R.extDoorW} cm.`, li, rs[0].id,
              { val: x.o.w + ' cm', lim: '≥ ' + R.extDoorW + ' cm (0,85 m laisvo)', fx: { k: 'doorw', id: x.o.id, w: R.extDoorW } });
          }
        } else if (rs.length === 2) {
          const liv = rs.find((r) => classOf(r) === 'gyv');
          if (liv && dt.style !== 'opening') T('doorw', roomName(liv), `b = ${m2(x.o.w)} m`, `≥ ${m2(R.intDoorW)} m (rekomendacija)`, x.o.w >= R.intDoorW);
          if (liv && dt.style !== 'opening' && x.o.w < R.intDoorW) add('patarimas', 'doorw', 'Siauros durys: ' + roomName(liv), `Durys į gyvenamąjį kambarį ${x.o.w} cm. Rekomenduojama ne siauresnės kaip ${R.intDoorW} cm.`, `Padidinkite durų plotį iki ${R.intDoorW} cm.`, li, liv.id,
            { val: x.o.w + ' cm', lim: '≥ ' + R.intDoorW + ' cm', fx: { k: 'doorw', id: x.o.id, w: R.intDoorW } });
        }
      });
      // STR 2.02.12:2026 35.1 p. (STR 2.02.09:2005 47.2 p.): atidaromas langas, kurio palangė < 0,9 m, o lauke paviršius > 1,5 m žemiau grindų – reikia aptvaro ≥ 0,9 m
      const zUp = N.levelZ(p, li) - N.levelZ(p, 0);
      if (zUp > R.guardDrop) levelOpenings(p, li).forEach((x) => {
        if (x.o.kind !== 'window' || !x.ext) return;
        const st = N.WIN_STYLES[x.o.style] || {};
        if (st.opens) T('winguard', x.rooms[0] ? roomName(x.rooms[0]) : N.levelName(li), `palangė = ${m2(+x.o.sill || 0)} m, kritimas lauke = ${m2(zUp)} m${x.o.guard ? ', aptvaras yra' : ''}`, `palangė ≥ ${m2(R.guardSill)} m arba aptvaras`, (+x.o.sill || 0) >= R.guardSill || x.o.guard);
        if (!st.opens || !((+x.o.sill || 0) < R.guardSill) || x.o.guard) return;
        const r0 = x.rooms[0];
        add('įspėjimas', 'winguard', 'Žema palangė be aptvaro: ' + (r0 ? roomName(r0) : N.levelName(li)), `Atidaromo lango palangė ${Math.round(+x.o.sill || 0)} cm virš grindų, o lauke paviršius ~${f1(zUp / 100)} m žemiau. Toks langas privalo turėti įtvirtintą aptvarą (turėklą), ne žemesnį kaip 0,9 m nuo rėmo apačios.`,
          'Numatykite aptvarą (prancūzišką balkoną), pakelkite palangę iki 90 cm arba rinkitės neatidaromą langą.', li, r0 ? r0.id : null, { val: Math.round(+x.o.sill || 0) + ' cm', lim: 'palangė ≥ 90 cm arba aptvaras', fx: (+x.o.sill || 0) >= 50 ? { k: 'sill', id: x.o.id, sill: R.guardSill } : { k: 'guard', id: x.o.id } });
      });
      // E13b: tuštuma (antresolė) – po ja turi būti patalpa (kitaip – kiaurymė į niekur); švelnus įspėjimas su „Pataisyti“ (pažymima tuštuma)
      p.rooms.filter((v) => v.level === li && N.isVoid && N.isVoid(v) && v.pts.length >= 3).forEach((v) => {
        const c = N.labelPoint ? N.labelPoint(v.pts) : G.centroid(v.pts);
        if (!indoor(p, li - 1).some((q) => G.inPoly(c, q.pts))) add('įspėjimas', 'voidbelow', 'Po tuštuma nėra patalpos: ' + roomName(v),
          'Tuštuma (antresolė) – tai atvira erdvė virš žemesnio aukšto patalpos. Po šia tuštuma patalpos nėra.',
          'Perkelkite tuštumą virš apatinio aukšto patalpos (pvz. svetainės) arba pakeiskite jos tipą.', li, v.id);
      });
      return out;
    });
  }

  /* ---------- 2. Normų patikra ---------- */
  function check(p) {
    const out = [];
    const add = (severity, code, title, text, fix, level = null, roomId = null, ex = null) => out.push(Object.assign({ severity, code, title, text, fix, level, roomId }, ex || {}));
    // N1: ko patikrinti nepavyko (skaičiavimo klaida) – taisyklių būsena „Nepatikrinta“, ne „Atitinka“ (checklist)
    const miss = {};
    Object.defineProperty(out, 'miss', { value: miss, enumerable: false });
    const levels = allLevels(p);
    const rooms = indoor(p);
    if (!rooms.length) return out;
    const top = N.topLevel(p);

    // --- aukščiai, plotai, pločiai, šviesa, vėdinimas, evakuacija, durų pločiai (tos pačios patikros rodomos plane gyvai) ---
    const tr = [], T = (code, who, calc, lim, ok) => tr.push({ code, who, calc, lim, ok: !!ok }), m2 = (cm) => N.fmtN(cm / 100, 2);
    Object.defineProperty(out, 'trace', { value: tr, enumerable: false });
    levels.forEach((li) => { const rc = roomChecks(p, li); rc.forEach((f) => out.push(f)); tr.push(...(rc.trace || [])); });

    // --- insoliacija: bent vienas gyvenamasis kambarys su langu į PR–PV ---
    const SUNT = ['living', 'dining', 'bedroom', 'kids'];
    const sunR = rooms.filter((r) => SUNT.includes(r.type) && r.level >= 0);
    const sunWins = sunR.flatMap((r) => roomOpenings(p, r).filter((x) => x.o.kind === 'window' && x.ext).map((x) => ((windowAz(p, x) % 360) + 360) % 360));
    if (sunR.length) T('sun', 'Gyvenamieji kambariai ir miegamieji', `langų į PR–PV = ${sunWins.filter((az) => sunny(az)).length} iš ${sunWins.length}`, '≥ 1', sunWins.some((az) => sunny(az)));
    if (sunR.length && !sunWins.some((az) => sunny(az))) {
      const ew = sunWins.some((az) => az >= 67.5 && az <= 292.5); // rytų ar vakarų saulė yra
      const nn = sunWins.some((az) => az < 67.5 || az > 292.5); // naujokas R33: dalis langų – į šiaurę
      add(ew ? 'patarimas' : 'įspėjimas', 'sun', ew ? 'Tik rytų ar vakarų saulė' : 'Nėra tiesioginės saulės',
        (ew ? (nn ? 'Gyvenamųjų kambarių ir miegamųjų langai žiūri į rytus, vakarus ar šiaurę, nė vienas – į pietus: saulė bus tik rytais ar vakarais.' : 'Gyvenamųjų kambarių ir miegamųjų langai žiūri tik į rytus ar vakarus – saulė bus tik rytais ar vakarais.') : 'Nė vienas gyvenamasis kambarys ar miegamasis neturi lango į pietų pusę.') + ' Bent vienoje gyvenamojoje patalpoje rekomenduojama tiesioginė saulė iš pietryčių–pietvakarių (insoliacija).',
        `Pridėkite langą pietų pusėje svetainėje ar miegamajame${(p.site && +p.site.north) ? '' : ' arba nurodykite tikrąją šiaurės kryptį (dabar laikoma, kad šiaurė – plano viršus)'}.`, sunR[0].level, sunR[0].id);
    }

    // --- T40: pertvara už namo ribų (pvz., patalpą sumažinus ar seną projektą įkėlus) – pasiūlymas ištrinti arba perkelti ---
    (p.walls || []).forEach((w) => {
      const o = N.partitionOutside ? N.partitionOutside(p, w) : 0;
      if (o <= 5) return;
      add('įspėjimas', 'partout', 'Pertvara už namo ribų', `Pertvaros (${f1(G.dist(w.a, w.b) / 100)} m) ${f1(o / 100)} m yra už išorinių sienų – 3D ji stovėtų kieme, sąmatoje būtų nereikalinga siena.`, 'Ištrinkite pertvarą arba perkelkite ją į namo vidų (tempkite pele).', w.level, null, { fx: { k: 'delwall', id: w.id } });
    });

    // --- D3: persidengiančios angos toje pačioje sienoje; baldas kiaurai sienos ---
    levels.forEach((li) => {
      let g = null;
      try { g = N.levelGeom(p, li); } catch (e) { return; }
      const byWall = new Map();
      for (const at of g.openings) { if (!at.wall) continue; const k = at.wall; if (!byWall.has(k)) byWall.set(k, []); byWall.get(k).push(at); }
      const seenOp = new Set();
      byWall.forEach((list) => {
        list.sort((a, b) => a.along - b.along);
        for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
          const a = list[i], b = list[j], ov = Math.min(a.along + a.o.w / 2, b.along + b.o.w / 2) - Math.max(a.along - a.o.w / 2, b.along - b.o.w / 2);
          if (ov <= 2) continue;
          const key = [a.o.id, b.o.id].sort().join('|');
          if (seenOp.has(key)) continue;
          seenOp.add(key);
          const nm = (o) => (o.kind === 'door' ? 'durys' : 'langas');
          add('klaida', 'opover', 'Angos persidengia', `Toje pačioje sienoje ${nm(a.o)} ir ${nm(b.o)} užlipa vienas ant kito (${f1(ov / 100)} m) – tokių angų pastatyti neįmanoma, o sąmatoje skaičiuojamos abi.`, 'Perkelkite vieną angą į laisvą sienos vietą arba ištrinkite.', li, null, { openingId: b.o.id });
        }
      });
      for (const it of p.items) {
        if (it.level !== li) continue;
        const def = N.ITEMS[it.cat];
        if (!def || def.stairs || def.outdoor || def.ceiling || it.cat === 'rug') continue;
        const dd = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a), hw = dd.w / 2 - 3, hd = dd.d / 2 - 3;
        if (hw <= 0 || hd <= 0) continue;
        const inside = (q) => { const dx = q[0] - it.x, dy = q[1] - it.y, lx = dx * ux + dy * uy, ly = -dx * uy + dy * ux; return Math.abs(lx) < hw && Math.abs(ly) < hd; };
        const hit = g.walls.some((w) => { const L = G.dist(w.a, w.b), n = Math.max(2, Math.ceil(L / 5)); for (let k = 0; k <= n; k++) { const t = k / n; if (inside([w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t])) return true; } return false; });
        if (hit) add('įspėjimas', 'furnwall', 'Baldas kiaurai sienos', `„${def.name}“ stovi per sieną – realiai jo taip pastatyti negalima.`, 'Perkelkite baldą į kambarį (dukart spustelėkite ir tempkite) arba pasukite.', li, null, { itemId: it.id });
      }
    });

    // --- būtinos patalpos ---
    const has = (t) => rooms.some((r) => r.type === t);
    const kitchenItems = p.items.some((it) => (N.ITEMS[it.cat] || {}).grp === 'Virtuvė');
    if (!has('kitchen') && !kitchenItems) add('klaida', 'kitchen', 'Nėra virtuvės', 'Gyvenamajame name turi būti virtuvė ar virtuvės zona.', 'Pridėkite virtuvę arba įdėkite virtuvės spinteles į svetainę.', null, null, { fx: { k: 'kitchen' } });
    if (!has('bath') && !p.items.some((it) => ['shower', 'shower-sq', 'bathtub'].includes(it.cat))) add('klaida', 'bath', 'Nėra vonios', 'Name turi būti vonia ar dušas.', 'Pridėkite vonios kambarį arba dušą WC.');
    const beds = rooms.filter((r) => SLEEP.includes(r.type)).length;
    const baths = rooms.filter((r) => r.type === 'bath').length;
    { const kN = rooms.filter((r) => r.type === 'kitchen').length, sN = p.items.filter((it) => ['shower', 'shower-sq', 'bathtub'].includes(it.cat)).length;
      T('kitchen', 'Namas', `virtuvės patalpų = ${kN}${kN ? '' : `, virtuvės baldų = ${kitchenItems ? 'yra' : 'nėra'}`}`, '≥ 1', kN || kitchenItems);
      T('bath', 'Namas', `vonios patalpų = ${baths}, dušų ir vonių = ${sN}`, '≥ 1', baths || sN);
      if (beds >= 4) T('bath', 'Namas', `miegamųjų = ${beds}, vonių = ${baths}`, '≥ 2 vonios (rekomendacija)', baths >= 2); }
    if (beds >= 4 && baths < 2) add('patarimas', 'baths', 'Viena vonia daugeliui miegamųjų', `Name ${beds} miegamieji, bet ${baths} vonia. Patogumui rekomenduojama antra vonia ar dušas.`, 'Pridėkite antrą vonią arba WC su dušu.');

    // --- durys ---
    const extDoors = [];
    levels.forEach((li) => {
      levelOpenings(p, li).forEach((x) => {
        if (x.o.kind !== 'door') return;
        const dt = N.DOOR_TYPES[x.o.type] || {};
        const rs = x.rooms;
        if (x.ext && rs[0]) {
          if (dt.style !== 'garage') extDoors.push({ x, r: rs[0] });
        } else if (rs.length === 2) {
          const gar = rs.find((r) => r.type === 'garage');
          const other = rs.find((r) => r.type !== 'garage');
          if (gar && other && dt.style !== 'garage') T('garage', 'Garažas – ' + rnm(other), `durys = ${dt.fire ? 'EI 30' : 'be atsparumo ugniai'}`, 'EI 30, ne į miegamąjį', dt.fire && !SLEEP.includes(other.type));
          if (gar && other && dt.style !== 'garage') {
            if (SLEEP.includes(other.type)) add('įspėjimas', 'garage', 'Garažas jungiasi su miegamuoju', `Durys iš garažo veda tiesiai į ${rnm(other)}. Garažas turi būti atskirtas nuo miegamųjų – įėjimas per prieškambarį, koridorių ar techninę patalpą (priešgaisrinės taisyklės).`, 'Perkelkite duris į koridorių ar prieškambarį.', li, other.id);
            else if (!dt.fire) add('patarimas', 'garage', 'Durys iš garažo', `Durys tarp garažo ir ${rnm(other)} turi būti priešgaisrinės (EI 30), sandarios ir savaime užsidarančios, kad į namą nepatektų dūmai ir išmetamosios dujos; siena tarp garažo ir namo – ne mažiau kaip REI 30 (priešgaisrinės taisyklės).`, 'Užsakykite priešgaisrines EI 30 duris su durų pritraukėju.', li, other.id, { fx: { k: 'firedoor', id: x.o.id } });
          }
        }
      });
    });
    // T70: įėjimas – lauko durys, pasiekiamos nuo žemės: 1 aukšte (level 0) arba kitame aukšte, kai žemė prie durų ≤ 60 cm nuo grindų
    // (rūsys su išėjimu į šlaitą); antro aukšto lauko durys (balkonas, terasa) – ne įėjimas
    const fromGround = ({ x, r }) => r.type !== 'garage' && (r.level === 0 || Math.abs(entranceStep(p, x)) <= 60);
    const entries = extDoors.filter(fromGround);
    const mainEntrance = entries.length > 0;
    const mainDoor = entries.find(({ r }) => r.level === 0) || entries[0];
    if (mainDoor) {
      const step = entranceStep(p, mainDoor.x);
      { const n = Math.max(0, Math.ceil(step / 17)); T('access', 'Pagrindinis įėjimas', `Δh = ${m2(step)} m; pakopų n = ⌈${N.fmtN(step, 1)} / 17⌉ = ${n}; panduso L = ${m2(step)} × 12 = ${m2(step * 12)} m`, 'Δh ≤ 0,02 m be pakopų', step <= 2); }
      if (step > 2) {
        const n = Math.ceil(step / 17), ramp = (step * 12) / 100;
        add('patarimas', 'access', 'Įėjimo prieinamumas', `Įėjimo durų slenkstis ~${Math.round(step)} cm virš žemės – reikės ${n} ${n === 1 ? 'pakopos' : 'pakopų'} (iki 17 cm). Neįgaliojo vežimėliui ar vaikiškam vežimui patogu be laiptų: pandusas su nuolydžiu ne didesniu kaip 1:12 (STR 2.03.01) būtų ~${f1(ramp)} m ilgio.`,
          step > 30 ? `Planuokite ~${f1(ramp)} m pandusą arba žemesnį cokolį (šiltinta pamatų plokštė leidžia ~15–20 cm).` : 'Žemas slenkstis – užtenka nuožulnaus tako ar vienos pakopos.', mainDoor.r.level, mainDoor.r.id);
      }
    }
    const upDoors = extDoors.filter(({ r }) => r.type !== 'garage'); // be įėjimo – visos jos ne 1 aukšte ir nepasiekiamos nuo žemės
    T('entrance', 'Namas', `lauko durų nuo žemės = ${entries.length}`, '≥ 1', mainEntrance);
    if (!mainEntrance) add('klaida', 'entrance', 'Nėra įėjimo į namą', upDoors.length ? `Name nėra lauko durų, pasiekiamų nuo žemės: lauko durys yra tik ${[...new Set(upDoors.map(({ r }) => (r.level < 0 ? 'rūsyje' : r.level + 1 + ' aukšte')))].join(', ')} – jos nėra įėjimas į namą.` : 'Name nėra lauko durų į gyvenamąją dalį.', 'Įrankiu „Durys“ pridėkite lauko duris išorinėje sienoje, geriausia prieškambaryje.', 0, null, { fx: { k: 'doors' } });

    // --- laiptai ir pasiekiamumas ---
    const stairs = p.items.filter((it) => (N.ITEMS[it.cat] || {}).stairs);
    for (let k = 0; k < levels.length - 1; k++) {
      const a = levels[k], b = levels[k + 1];
      if (b !== a + 1) continue;
      { const n = stairs.filter((s) => s.level === a && (!N.stairLinks || N.stairLinks(p, s))).length; T('stairs', `${N.levelName(a)} → ${N.levelName(b)}`, `laiptų = ${n}`, '≥ 1', n); }
      // kritika 31 L3: laiptai pievoje ar į niekur – ne jungtis (N.stairLinks: stovi name ir viršuje patenkama į patalpą)
      if (!stairs.some((s) => s.level === a && (!N.stairLinks || N.stairLinks(p, s)))) add('klaida', 'stairs', (b > 0 ? N.levelName(b) : N.levelName(a)) + ' nepasiekiamas – nėra laiptų',
        'Tarp aukštų turi būti laiptai. Laiptai dedami apatiniame aukšte ir veda į viršutinį.',
        `Spauskite „Pridėti laiptus“ arba atidarykite ${N.levelName(a).toLowerCase()}, „Baldai“ → „Laiptai“ ir padėkite laiptus koridoriuje.`, a, null, { fx: { k: 'addstair', li: a } });
    }
    stairs.forEach((s) => {
      const c = N.ITEMS[s.cat];
      const d = N.itemDims(s);
      const H = lvl(p, s.level).height + lvl(p, s.level).slab;
      if (c.stairs === 'straight') {
        const fxw = { fx: { k: 'stairw', id: s.id, w: R.stairW } };
        if (d.w < R.stairWErr) add('klaida', 'stairw', 'Per siauri laiptai', `Laiptų plotis ${d.w} cm. Vidaus laiptai turėtų būti ne siauresni kaip 0,8 m.`, 'Pažymėkite laiptus ir padidinkite plotį iki 90–100 cm.', s.level, null, fxw);
        else if (d.w < R.stairW) add('patarimas', 'stairw', 'Siauri laiptai', `Laiptų plotis ${d.w} cm. Patogiau – bent 90 cm.`, 'Padidinkite laiptų plotį.', s.level, null, fxw);
      }
      // pakopų aukštis ir gylis: N.stairGeom (stairs.js) – aukštis = aukštas + perdanga, pakopų skaičius pagal 2h + b ≈ 62 cm
      const sg = N.stairGeom ? N.stairGeom(s, p) : null;
      if (sg) {
        const n1 = (v) => N.fmtN(v, 1);
        { const w0 = N.levelName(s.level) + ', laiptai', stS = edition(p).old ? '' : ' (rekomendacija)';
          T('stairw', w0, `h = H / n = ${n1(sg.H)} / ${sg.n} = ${n1(sg.h)} cm`, `≤ ${R.stairRise} cm${stS}`, sg.h <= R.stairRise + 0.05);
          T('stairw', w0, `b = ${n1(sg.b)} cm`, `≥ ${R.stairGoing} cm${stS}`, sg.b >= R.stairGoing - 0.05);
          T('stairw', w0, `2h + b = 2 × ${n1(sg.h)} + ${n1(sg.b)} = ${n1(sg.rule)} cm`, `${R.stairStep.join('–')} cm (patogu)`, sg.rule >= R.stairStep[0] - 0.05 && sg.rule <= R.stairStep[1] + 0.05);
          if (c.stairs === 'straight') T('stairw', w0, `plotis = ${m2(d.w)} m`, `≥ ${m2(R.stairWErr)} m (patogu ≥ ${m2(R.stairW)} m)`, d.w >= R.stairWErr);
          if (sg.rail && sg.rail.need) T('stairw', w0, `turėklų = ${sg.rail.rails.length}, h_t = ${sg.rail.rails.length ? m2(sg.rail.h) + ' m' : '—'}`, `≥ 0,90 m, atviri šonai aptverti`, sg.rail.ok); }
        const fitOk = c.stairs !== 'spiral' && sg.fitD && Math.abs(sg.fitD - d.d) >= 5;
        const fx = fitOk ? { fx: { k: 'stairfit', id: s.id, d: sg.fitD } } : {};
        const geo = `Laiptai įveikia ${f1(sg.H / 100)} m (aukštis + perdanga): ${sg.n} pakopos po ${n1(sg.h)} cm, pakopos gylis ${n1(sg.b)} cm`;
        if (sg.h > R.stairRise + 0.05 || sg.b < R.stairGoing - 0.05) {
          // sraigtiniai: gylis – apytikslis (kelio linija), STR 2.02.01:2004 11 lent. pastaba – 0,25 m matuojama 0,4 m nuo turėklo → įspėjimas
          const spiral = c.stairs === 'spiral';
          // nauja redakcija pakopos ribų nenustato: nedidelis nuokrypis – įspėjimas; statesni nei 22 / 22 cm – klaida dėl saugos (prielaida – tikslinama)
          add(spiral || (!edition(p).old && sg.h <= 22 && sg.b >= 22) ? 'įspėjimas' : 'klaida', spiral ? 'stairspiral' : 'steep', spiral ? 'Statūs sraigtiniai laiptai' : 'Per statūs laiptai', `${geo}. ${edition(p).old ? 'Namo vidaus laiptų pakopa turi būti' : 'Saugi vidaus laiptų pakopa –'} ne aukštesnė kaip 20 cm, o gylis – ne mažesnis kaip 25 cm${spiral ? ' (sraigtiniams – 0,4 m atstumu nuo turėklo; patikrinkite pagal gamintojo brėžinį)' : ''}.`,
            fitOk ? `Pakeiskite laiptų ilgį į ~${sg.fitD} cm (tada ~${sg.n} pakopos ir 2h + b ≈ 62 cm) arba rinkitės L ar U formos laiptus.` : 'Rinkitės didesnius arba L ar U formos laiptus.', s.level, null,
            Object.assign({ val: `h ${n1(sg.h)} cm, b ${n1(sg.b)} cm`, lim: 'h ≤ 20 cm, b ≥ 25 cm' }, fx));
        } else if (sg.rule < R.stairStep[0] - 0.05 || sg.rule > R.stairStep[1] + 0.05) {
          add('įspėjimas', 'stairrule', 'Nepatogus laiptų žingsnis', `${geo}; 2h + b = ${n1(sg.rule)} cm. Patogu, kai 2h + b = 60–65 cm (vidutinis žmogaus žingsnis) – kitaip ${sg.rule < R.stairStep[0] ? 'žingsnis per trumpas, lengva užkliūti' : 'pakopos per ilgos, žingsnis nepatogus'}.`,
            fitOk ? `Pakeiskite laiptų ilgį į ~${sg.fitD} cm.` : 'Keiskite laiptų formą ar matmenis.', s.level, null,
            Object.assign({ val: `2h + b = ${n1(sg.rule)} cm`, lim: '60–65 cm' }, fx));
        }
        // pasukamos pakopos (Lw, Uw; stairs.js N.stairWinder): siauriausias pakopos galas ≥ 10 cm (prielaida – tikslinama), gylis ėjimo linijoje – kaip tiesių
        if (sg.winder && !sg.winder.ok) add('įspėjimas', 'stairwinder', 'Per siauros pasukamos pakopos', `${geo}; pasukamų pakopų siauriausias galas ${n1(sg.winder.narrow)} cm. Pasukamų pakopų siaurasis galas turėtų būti ne mažesnis kaip ${sg.winder.bMin} cm, kad pėda neslystų.`,
          'Platinkite laiptus arba rinkitės L ar U formos laiptus su aikštele.', s.level, null, { val: `${n1(sg.winder.narrow)} cm`, lim: `≥ ${sg.winder.bMin} cm` });
        // turėklai: STR 2.02.12:2026 35.3 p. (laiptai ≥ 0,9 m aukščio – su turėklu), 71.1 p. (≥ 0,90 m); STR 2.02.09:2005 47.6 p.
        const RL = sg.rail;
        if (RL && RL.need && !RL.ok) {
          const why = [!RL.rails.length ? 'turėklų nėra' : '', RL.rails.length && RL.h < RL.hMin - 0.5 ? `turėklo aukštis ${RL.h} cm` : '', !RL.guardOk ? 'atvira pusė neaptverta' : ''].filter(Boolean).join(', ');
          add('klaida', 'stairrail', 'Laiptai be turėklo', `${geo}; ${why}. Laiptai turi turėti turėklą, ne žemesnį kaip 0,9 m, o atviri šonai – aptvarą.`,
            'Įrenkite turėklą (atvirose pusėse) ir aptvarą, ne žemesnį kaip 90 cm.', s.level, null, { val: why, lim: 'turėklas ≥ 90 cm, atviri šonai aptverti', fx: { k: 'rail', id: s.id } });
        }
      } else if (c.stairs === 'straight') {
        const steps = Math.ceil(H / R.stairRise);
        const going = d.d / Math.max(1, steps - 1);
        if (going < R.stairGoing) add(!edition(p).old && going >= 22 ? 'įspėjimas' : 'klaida', 'steep', 'Per statūs laiptai', `Aukščiui ${f1(H / 100)} m įveikti reikia ~${steps} pakopų, o laiptų ilgis ${f1(d.d / 100)} m – pakopa tik ${Math.round(going)} cm gylio. Pakopa turi būti ne aukštesnė kaip 20 cm ir ne siauresnė kaip 25 cm.`, `Pailginkite laiptus iki ~${Math.ceil(((steps - 1) * R.stairGoing) / 10) * 10} cm arba rinkitės L ar U formos laiptus.`, s.level, null, { fx: { k: 'steep', id: s.id, d: Math.ceil(((steps - 1) * R.stairGoing) / 10) * 10 } });
      }
    });

    // pasiekiamumas: grafas nuo įėjimo
    const adj = new Map();
    const link = (a, b) => { if (!adj.has(a)) adj.set(a, new Set()); if (!adj.has(b)) adj.set(b, new Set()); adj.get(a).add(b); adj.get(b).add(a); };
    const doorsOf = new Map();
    levels.forEach((li) => levelOpenings(p, li).forEach((x) => {
      if (x.o.kind !== 'door') return;
      const ids = x.rooms.map((r) => r.id);
      ids.forEach((id) => doorsOf.set(id, (doorsOf.get(id) || 0) + 1));
      if (x.ext && ids[0]) link('OUT', ids[0]);
      else if (ids.length >= 2) link(ids[0], ids[1]);
    }));
    // trūkstant laiptų sujungiame aukštus per didžiausius holus, kad nebūtų dešimčių pasekminių klaidų
    const hub = (li) => indoor(p, li).slice().sort((a, b) => (['hall', 'corridor'].includes(b.type) - ['hall', 'corridor'].includes(a.type)) || G.absArea(b.pts) - G.absArea(a.pts))[0];
    for (let k = 0; k < levels.length - 1; k++) {
      const a = levels[k], b = levels[k + 1];
      if (b === a + 1 && !stairs.some((s) => s.level === a)) { const ha = hub(a), hb = hub(b); if (ha && hb) link(ha.id, hb.id); }
    }
    stairs.forEach((s) => {
      const d = N.itemDims(s);
      const pts = [[s.x, s.y], ...G.itemPts(s, d.w * 0.8, d.d * 0.8)];
      const lo = pts.map((q) => roomAt(p, s.level, q)).find(Boolean);
      const hi = pts.map((q) => roomAt(p, s.level + 1, q)).find(Boolean);
      if (lo && hi) link(lo.id, hi.id);
      if (lo && s.level === top) link(lo.id, 'ROOF');
      // FABLE-B (S39, kritika-2320 – perimta iš P): pusaukščio laiptai (split-level) jungia patalpas TAME PAČIAME aukšte – skirtinguose grindų lygiuose (N.Arch.halfLevelRooms)
      { const hl = N.Arch && N.Arch.halfLevelRooms ? N.Arch.halfLevelRooms(p, s) : []; hl.slice(1).forEach((r) => link(hl[0].id, r.id)); }
    });
    const seen = new Set(['OUT']);
    const q = ['OUT'];
    while (q.length) { const n = q.shift(); (adj.get(n) || []).forEach((m) => { if (!seen.has(m)) { seen.add(m); q.push(m); } }); }
    if (mainEntrance) { const RR = rooms.filter((r) => N.roomNetArea(p, r) >= 0.5), ok = RR.filter((r) => seen.has(r.id)).length; T('door', 'Namas', `pasiekiamų patalpų = ${ok} iš ${RR.length}`, `= ${RR.length}`, ok === RR.length); }
    if (mainEntrance) rooms.forEach((r) => {
      if (seen.has(r.id) || N.roomNetArea(p, r) < 0.5) return;
      if (!doorsOf.get(r.id)) add('klaida', 'door', 'Į patalpą nėra durų: ' + roomName(r), 'Į kiekvieną patalpą turi vesti durys ar anga.', 'Įrankiu „Durys“ pridėkite duris tarp šios patalpos ir koridoriaus ar gretimo kambario.', r.level, r.id, { fx: { k: 'doors' } });
      else add('klaida', 'reach', 'Nepasiekiama patalpa: ' + roomName(r), 'Ši patalpa turi duris, bet iš įėjimo į ją nueiti negalima – trūksta durų ar laiptų pakeliui.', 'Patikrinkite, ar gretimos patalpos sujungtos durimis ir ar yra laiptai tarp aukštų.', r.level, r.id, { fx: { k: 'doors' } });
    });

    // --- stogo terasa ---
    const rt = N.ROOF_TYPES[p.roof.type] || {};
    if (rt.terrace && !seen.has('ROOF') && !stairs.some((s) => s.level === top))
      add('klaida', 'roofaccess', 'Į stogo terasą nėra laiptų', 'Eksploatuojamas stogas turi būti pasiekiamas laiptais iš namo.', `Viršutiniame aukšte (${N.levelName(top).toLowerCase()}) padėkite laiptus – jie nuves į stogo terasą.`, top);
    if (rt.terrace || p.roof.exposed === 'terrace') {
      // turėklai įtraukiami automatiškai (sąmatoje „Stogo terasos turėklai“)
    }
    if (p.roof.exposed === 'terrace') {
      N.groundLevels(p).forEach((i) => {
        if (i === top) return;
        // V2-E9: terasos plotas – ta pati atvira dalis kaip 3D ir sąmatoje (N.RoofGeo.exposed; be patalpų po atskirais stogais)
        const E = N.RoofGeo && N.RoofGeo.exposed ? N.RoofGeo.exposed(p, i)[0] : null;
        const a = E ? E.area : N.coverRects(N.levelPolys(p, i), N.levelPolys(p, i + 1)).reduce((s, r) => s + ((r[2] - r[0]) * (r[3] - r[1])) / 1e4, 0);
        if (a < 2) return;
        const exit = levelOpenings(p, i + 1).some((x) => x.ext && (x.o.kind === 'door' || (N.WIN_STYLES[x.o.style] || {}).floor));
        if (!exit) add('įspėjimas', 'teraccess', 'Į terasą nėra išėjimo', `Ant ${N.levelName(i).toLowerCase()} stogo yra ${f1(a)} m² terasa, bet iš ${N.levelName(i + 1).toLowerCase()} į ją neišeinama.`, 'Pridėkite lauko duris ar langą iki grindų (pvz., HST) į terasos pusę.', i + 1);
      });
    }

    // --- sklypas, aukštis ---
    const S = p.site;
    if (S) {
      const pts = [];
      rooms.forEach((r) => r.pts.forEach((v) => pts.push(v)));
      const b = G.bbox(pts);
      const e = (p.settings.extWall || 40) / 2;
      let dmin = Math.min(b.x0 - e - S.x, S.x + S.w - (b.x1 + e), b.y0 - e - S.y, S.y + S.d - (b.y1 + e));
      T('site', 'Sklypas', `d = ${m2(dmin)} m`, '≥ 0 m', dmin >= 0);
      if (dmin < 0) add('klaida', 'site', 'Namas netelpa sklype', 'Namo dalis išeina už sklypo ribos.', 'Padidinkite sklypą skiltyje „Išorė ir aplinka → Sklypas“ arba perkelkite namą.', 0);
      else {
        // atstumas iki sklypo ribos pagal aukštį: iki 8,5 m – 3 m, aukštesniam +0,5 m kiekvienam metrui (STR 2.02.12:2026 10 p.)
        const hb = buildingHeight(p), need = R.siteDist + Math.max(0, hb - R.heightTip) * R.siteDistK;
        if (N.siteIsPoly && N.siteIsPoly(p)) { const sr = siteReg(p); if (sr.dmin != null) dmin = sr.dmin * 100; } // laisvos formos sklypas – atstumas iki kiekvienos kraštinės
        T('boundary', 'Sklypo riba', `d = ${m2(dmin)} m; d_min = ${m2(R.siteDist)} + max(0; ${m2(hb)} − ${m2(R.heightTip)}) × ${N.fmtN(R.siteDistK, 1)} = ${m2(need)} m`, `≥ ${m2(need)} m`, dmin >= need);
        if (dmin < need) {
          // SCN-07: be kaimyno sutikimo – klaida (raudona) su šaltiniu ir dviem pasiūlymais; pažymėjus sutikimą – patarimas (sutikimas – leidimo dokumentuose)
          const consent = !!S.consent;
          add(consent ? 'patarimas' : 'klaida', 'boundary', consent ? 'Arti sklypo ribos – su kaimyno sutikimu' : 'Arti sklypo ribos', `Namas (~${f1(hb / 100)} m aukščio) tik ${f1(dmin / 100)} m nuo sklypo ribos. Reikia ne mažiau kaip ${f1(need / 100)} m${hb > R.heightTip ? ' (aukštesniems nei 8,5 m – +0,5 m kiekvienam metrui)' : ''}; arčiau statyti galima tik su kaimyno raštišku sutikimu. (STR 2.02.12:2026 10 p.)`, consent ? 'Kaimyno raštiškas sutikimas pažymėtas – pridėkite jį prie statybos leidimo dokumentų.' : `Patraukite namą toliau nuo ribos (dar ~${f1((need - dmin) / 100)} m) arba padidinkite sklypą.`, 0, null, consent ? null : { val: f1(dmin / 100) + ' m', lim: '≥ ' + f1(need / 100) + ' m', fx: { k: 'siteFit', need }, fx2: { k: 'consent' } });
        }
      }
      // priešgaisriniai atstumai iki kaimynų namų (kai rodomi kaimynų tūriai – jų vieta kaip plane ir 3D)
      if (S.neighbors) {
        const comb = p.exterior.structure === 'SIE-04' || /^FAS-02$/.test((N.MAT[p.exterior.facade] || {}).price || '');
        const needF = comb ? 800 : 600;
        const hb2 = { x0: b.x0 - e, x1: b.x1 + e, y0: b.y0 - e, y1: b.y1 + e };
        const dn = Math.min(...neighborRects(p).map((q) => Math.hypot(Math.max(0, q.x0 - hb2.x1, hb2.x0 - q.x1), Math.max(0, q.y0 - hb2.y1, hb2.y0 - q.y1))));
        T('fire', 'Kaimynų namas (sąlyginis tūris)', `d = ${m2(dn)} m`, `≥ ${m2(needF)} m (prielaida – tikslinama)`, dn >= needF);
        if (dn < needF) add('įspėjimas', 'fire', 'Arti kaimynų namo', `Iki kaimynų namo ~${f1(dn / 100)} m. Priešgaisrinis atstumas tarp gyvenamųjų namų – ne mažiau kaip ${needF / 100} m${comb ? ' (medinė konstrukcija ar apdaila)' : ''} (gaisrinės saugos reikalavimai, prielaida).`, 'Patraukite namą arba numatykite priešgaisrinę sieną (REI 60) kaimyno pusėje.', 0);
      }
    }
    const h = buildingHeight(p);
    T('height8', 'Namas', `H = ${m2(h)} m`, `≤ ${m2(R.heightTip)} m (rekomendacija, kai reglamentas nenustato)`, h <= R.heightTip);
    if (h > R.heightTip && regNum(regOf(p).hRidge) == null) add('patarimas', 'height8', 'Aukštas namas', `Namo aukštis ~${f1(h / 100)} m. Daugelis detaliųjų planų individualiems namams leidžia iki 8,5 m – pasitikrinkite savo sklypo reglamentą.`, 'Mažinkite stogo nuolydį ar aukštų skaičių, jei reglamentas griežtesnis.');
    // sklypo reglamentas (tankis, intensyvumas, aukštis, aukštai, atstumai, statybos linija, nuolydis, želdynai)
    if (p.site) regChecks(p, add, T);
    // energinė klasė (nuo 2021 m. naujiems namams privaloma A++)
    // dirbtinė apšvieta (T25): kai inžineriniai planai sugeneruoti – N.Eng.lux (šviesos srauto metodas, agentas E)
    if (N.Eng && N.Eng.lux && p.eng && p.eng.v) {
      let LX = [];
      try { const all = N.Eng.lux(p, p.eng) || []; miss.luxN = all.length; all.forEach((x) => T('lux', x.name, `E = ${Math.round(x.E)} lx; iki šviestuvo ${m2(x.dmax || 0)} m`, `≥ ${x.req} lx; ≤ 4 m`, x.ok)); LX = all.filter((x) => !x.ok); } catch (e) { LX = []; miss.lux = 'apšvietos skaičiavimas nepavyko'; }
      LX.forEach((x) => {
        const why = [x.dark ? `vidutinė apšvieta ~${Math.round(x.E)} lx, reikia ≥ ${x.req} lx` : '', x.farBad ? (x.n ? `iki artimiausio šviestuvo ${f1(x.dmax / 100)} m (≤ 4 m)` : 'šviestuvų nėra') : ''].filter(Boolean).join('; ');
        add('įspėjimas', 'lux', 'Per tamsu: ' + x.name, `${x.name}: ${why}.`, 'Padidinkite šviestuvų srautą arba pridėkite šviestuvų (Inžinerija → Elektros patikra).', x.level, x.room,
          { val: x.dark ? Math.round(x.E) + ' lx' : f1(x.dmax / 100) + ' m', lim: x.dark ? '≥ ' + x.req + ' lx' : '≤ 4 m', fx: { k: 'lux', room: x.room } });
      });
    }
    const en = C.energy(p);
    if (en) { const A = N.STR_ENERGY || C.STR_ENERGY || {}, l1 = ((A.C1 || {})['A++']), l2 = ((A.C2 || {})['A++']); T('energy', 'Namas', `C1 = QPRn / QNPRn = ${Math.round(en.QPRn)} / ${Math.round(en.QNPRn)} = ${N.fmtN(en.C1, 3)}`, `< ${N.fmtN(l1, 2)}`, en.C1 < l1); T('energy', 'Namas', `C2 = ${N.fmtN(en.C2, 3)}`, `≤ ${N.fmtN(l2, 2)}`, en.C2 <= l2); }
    if (en && !en.passA) {
      // Sparta: pigiausias patobulinimas (C.improve – iki 10 sąmatų projekto kopijose) skaičiuojamas tingiai – tik kai kas nors
      // perskaito radinio „fix“ arba „fx“ (normų skydelis, PDF, ataskaita), ne kiekvieno app.commit() metu. Rezultatas tas pats.
      const bestOf = () => {
        let best = C.improve(p).find((x) => x.to === 'A++') || C.improve(p)[0];
        // Kers < 1 → pirmiausia siūloma saulės elektrinė („Pridėti ~3 kW saulės elektrinę (+X T)“)
        if (en.failA.includes('aei') && !(+(p.utilities || {}).solar > 0)) { const pvI = C.improve(p).find((x) => x.key === 'pv'); if (pvI && (pvI.to === 'A++' || !best || best.to !== 'A++')) best = pvI; }
        return best;
      };
      add(en.cls === 'A+' ? 'įspėjimas' : 'klaida', 'energy', 'Energinė klasė ' + en.cls + ' – reikia A++',
        `Nuo 2021 m. nauji namai Lietuvoje turi būti A++ klasės (STR 2.01.02). Pagal mūsų skaičiavimą šis namas – ${en.cls} klasės${en.blocks.length ? ': ' + en.blocks.join('; ') : ''}.`,
        '', null, null);
      lazyFix(out[out.length - 1], p, () => {
        const best = bestOf();
        return {
          fix: best ? best.name + ' (' + (best.cost >= 0 ? '+' : '−') + N.fmtT(Math.abs(best.cost)) + (best.to !== en.cls ? ', klasė ' + en.cls + ' → ' + best.to : '') + '). Daugiau – skiltyje „Energinis naudingumas“.' : 'Žr. skiltį „Energinis naudingumas“.',
          fx: best ? { k: 'improve', key: best.key, name: best.key === 'pv' ? `${best.name} (${best.cost >= 0 ? '+' : '−'}${N.fmtT(Math.abs(best.cost))})` : best.name } : undefined,
        };
      }, 'improve');
    }
    // katilinė ir dūmtraukis dujiniam ar granulių katilui
    const heat = (p.utilities || {}).heat;
    if (heat === 'INZ-22' || heat === 'INZ-33') {
      const pel = heat === 'INZ-33';
      const needV = pel ? 8 : 7.5;
      const okTypes = pel ? ['tech'] : ['tech', 'laundry', 'kitchen'];
      const cand = rooms.filter((r) => okTypes.includes(r.type)).map((r) => ({ r, v: N.roomNetArea(p, r) * (lvl(p, r.level).height / 100), ext: N.levelGeom(p, r.level).raw.some((w) => w.ext && (w.rooms || []).includes(r.id)) }));
      const good = cand.find((c) => c.v >= needV && c.ext);
      { const q = good || cand.slice().sort((a, b) => b.v - a.v)[0]; T('boiler', q ? roomName(q.r) : 'Katilinė', q ? `V = ${N.fmtN(q.v, 1)} m³, išorinė siena = ${q.ext ? 'yra' : 'nėra'}` : 'tinkamos patalpos = 0', `≥ ${N.fmtN(needV, 1)} m³ prie išorinės sienos`, good); }
      if (!good) {
        const best = cand.sort((a, b) => b.v - a.v)[0];
        add('įspėjimas', 'boiler', pel ? 'Reikia katilinės' : 'Vieta dujiniam katilui',
          (pel ? 'Granulių katilui reikia atskiros katilinės (techninės patalpos)' : 'Dujiniam katilui reikia techninės patalpos, skalbyklos ar virtuvės') + ` ne mažesnio kaip ${f1(needV)} m³ tūrio su išorine siena (oro padavimui ir dūmtraukiui)${pel ? ', durys EI 30' : ''}. ` + (best ? `Dabar tinkamiausia – ${rnm(best.r)}: ${f1(best.v)} m³${best.ext ? '' : ', be išorinės sienos'}.` : 'Tokios patalpos name nėra.'),
          pel ? 'Pridėkite ar padidinkite techninę patalpą prie išorinės sienos (~2×3 m su kuro bunkeriu).' : 'Padidinkite techninę patalpą ar perkelkite ją prie išorinės sienos.', best ? best.r.level : 0, best ? best.r.id : null);
      }
      const t = en ? Math.round(((en.fuel || 0) / 4800) * 10) / 10 : 0;
      add('patarimas', 'chimney', pel ? 'Dūmtraukis ir kuro sandėlis' : 'Dūmtraukis ir dujų įvadas',
        pel ? `Granulių katilui reikia mūrinio ar plieninio izoliuoto dūmtraukio, iškilusio ne mažiau kaip 0,5 m virš kraigo (jei arčiau nei 1,5 m nuo jo), ir kuro sandėlio – per metus ~${f1(t)} t granulių.` : 'Kondensaciniam katilui pakanka koaksialinio dūmtraukio per sieną ar stogą; reikės dujų įvado, dujų detektoriaus ir projekto dujų tiekimo įmonei.',
        pel ? 'Dūmtraukis ir bunkeris įskaičiuoti sąmatoje (INZ-33); numatykite vietą maišams ar silosui.' : 'Dujų įvadas ir dūmtraukis įskaičiuoti sąmatoje (INZ-35).');
    }
    // dūmų signalizatoriai: baldų sąraše (cat smoke) arba inžinerijos plane (elektra). PAGD taisyklių (1-66, 2016) 52 p.: visose patalpose, kuriose miegama,
    // ir patalpose prieš jas (e1228 – anksčiau tikrinta tik „bent vienas aukšte“); aukštas be miegamųjų – bent vienas.
    const det = new Set(p.items.filter((it) => it.cat === 'smoke').map((it) => it.level)), detR = new Set(p.items.filter((it) => it.cat === 'smoke').map((it) => { const r = roomAt(p, it.level, [it.x, it.y]); return r ? r.id : ''; }));
    try { const ev = N.Eng && N.Eng.view(p); ((ev && ev.elec) || []).forEach((q) => { if (q.t === 'smoke' || q.t === 'smokeco') { det.add(q.level); if (q.room) detR.add(q.room); } }); } catch (e) { N.reportError('norms.dumuDavikliai', e); }
    const noDet = levels.filter((li) => li >= 0 || indoor(p, li).some((r) => classOf(r) === 'gyv')).filter((li) => !det.has(li));
    if (noDet.length) add('įspėjimas', 'smoke', 'Dūmų detektoriai', `Gyvenamajame name privaloma įrengti autonominius dūmų detektorius – bent po vieną kiekviename aukšte. Nėra: ${noDet.map((li) => N.levelName(li).toLowerCase()).join(', ')}.`, `Reikės ${noDet.length} vnt. (~15 € vnt.) – geriausia koridoriuje ar holle.`, noDet.length === 1 ? noDet[0] : null, null, { fx: { k: 'smoke', levels: noDet } });

    levels.filter((li) => li >= 0 || indoor(p, li).some((r) => classOf(r) === 'gyv')).forEach((li) => T('smoke', N.levelName(li), `signalizatorių aukšte = ${det.has(li) ? '≥ 1' : '0'}`, '≥ 1', det.has(li)));
    const bedNo = rooms.filter((r) => SLEEP.includes(r.type) && !noDet.includes(r.level) && !detR.has(r.id));
    rooms.filter((r) => SLEEP.includes(r.type)).forEach((r) => T('smoke', roomName(r), `signalizatorius = ${detR.has(r.id) ? 'yra' : 'nėra'}`, 'yra (52 p.)', detR.has(r.id)));
    if (bedNo.length) add('įspėjimas', 'smoke', 'Dūmų detektoriai miegamuosiuose', `Dūmų signalizatorius turi būti kiekvienoje patalpoje, kurioje miegama, ir patalpoje prieš ją. Nėra: ${bedNo.map(roomName).join(', ')}.`, `Reikės ${bedNo.length} vnt. – lubų viduryje, ne arčiau kaip 20 cm nuo sienų.`, bedNo.length === 1 ? bedNo[0].level : null, bedNo.length === 1 ? bedNo[0].id : null, { fx: { k: 'smoke', levels: [], rooms: bedNo.map((r) => r.id) } });

    // GRK-14: paprasta konstrukcijų patikra – įspėjimai su žyma „Patikrinti konstruktoriui“ (structcheck.js)
    if (N.Struct && N.Struct.check) { try { N.Struct.check(p).forEach((f) => out.push(f)); } catch (e) { console.warn('konstrukcijų patikra', e); miss.struct = 'konstrukcijų patikra nepavyko (skaičiavimo klaida)'; } }
    else miss.struct = 'konstrukcijų patikros modulis neįkeltas';

    out.forEach((f) => { if (f.val && !f.calc) f.calc = `reikšmė = ${f.val}${f.lim ? `; riba = ${f.lim}` : ''}`; });
    const ord = { klaida: 0, 'įspėjimas': 1, patarimas: 2 };
    out.sort((a, b) => ord[a.severity] - ord[b.severity] || (a.level == null ? 99 : a.level) - (b.level == null ? 99 : b.level));
    return out;
  }

  /** T69: pastato aukštis nuo žemiausios žemės prie namo iki aukščiausio stogo taško, cm – viena funkcija normoms (atstumas iki
   *  sklypo ribos, „Aukštas namas“) ir sklypo reglamentui (siteReg().ridge): stogo geometrija N.RoofGeo (roofZ) ir reljefas (heightOf). */
  function buildingHeight(p) {
    if (!N.groundLevels(p).length) return 0;
    const H = heightOf(p);
    return H.ridge - H.ground;
  }
  /** Apytikslis namo aukštis nuo −0,30 iki kraigo, cm – tik stogams be geometrijos modelio (mansardinis, drugelio: roofZ atsarginis kelias). */
  function approxHeight(p) {
    const ground = N.groundLevels(p);
    if (!ground.length) return 0;
    let h = 30;
    ground.forEach((i, k) => { const L = lvl(p, i); h += L.height + (k < ground.length - 1 ? L.slab : 30); });
    const top = N.topLevel(p);
    const rects = N.coverRects(N.levelPolys(p, top));
    const R0 = p.roof || {};
    const rt = N.ROOF_TYPES[R0.type] || {};
    let span = 0;
    rects.forEach((r) => { span = Math.max(span, Math.min(r[2] - r[0], r[3] - r[1])); });
    let pitch = +R0.pitch || 35;
    if (R0.type === 'barn') pitch = Math.max(pitch, 40);
    if (R0.type === 'shed') pitch = Math.min(pitch, 22);
    if (R0.type === 'butterfly') pitch = Math.min(pitch, 15);
    const tan = Math.tan((pitch * Math.PI) / 180);
    if (rt.flat) h += rt.terrace ? 110 : 60;
    else if (R0.type === 'shed') h += span * tan;
    else if (R0.type === 'butterfly') h += (span / 2) * tan;
    else if (R0.type === 'mansard') h += 170 + (span / 2 - 55) * Math.tan((18 * Math.PI) / 180);
    else h += (span / 2) * tan + 25;
    return h;
  }

  /* ---------- 2c. Sklypo reglamentas (CED-03): rodikliai iš modelio ir ribos iš detaliojo plano ---------- */
  // p.site.reg = {cover %, intens, hRidge m, hEave m, floors, dist m, line m, lineFix, pitchMin °, pitchMax °, green %}; tuščia – nenustatyta
  const REG_FIELDS = [
    ['cover', 'Max užstatymo tankis, %', 1, 100], ['intens', 'Max užstatymo intensyvumas', 0.01, 5],
    ['hRidge', 'Max aukštis iki kraigo, m', 0.1, 60], ['hEave', 'Max aukštis iki karnizo, m', 0.1, 60], ['floors', 'Max aukštų skaičius', 1, 20],
    ['dist', 'Min atstumas iki sklypo ribos, m', 0.1, 50], ['line', 'Statybos linija nuo gatvės ribos, m', 0, 100],
    ['pitchMin', 'Stogo nuolydis nuo, °', 0, 70], ['pitchMax', 'Stogo nuolydis iki, °', 0, 70], ['green', 'Priklausomųjų želdynų min, %', 1, 100],
  ];
  const HARD = ['terrace', 'patio', 'driveway', 'gravel', 'pool']; // kietosios dangos ir vandens telkiniai – ne želdynai
  const regOf = (p) => (p.site && p.site.reg) || {};
  const regNum = (v) => (v === '' || v == null || !isFinite(+v) ? null : +v);
  // STR 2.02.12:2026 1 priedo 1 lentelė: vienbučio ar dvibučio namo sklypo užstatymo tankis, kai TPD nenustatyta
  const cover26 = (m2) => (m2 <= 400 ? 45 : m2 <= 600 ? 40 : m2 <= 900 ? 35 : m2 <= 1500 ? 30 : m2 <= 2500 ? 25 : 20);
  // STR 2.02.09:2005 9 priedas (D1-800, 2015): 40…15 %; tarp reikšmių senoji redakcija leidžia interpoliuoti – čia imama griežtesnė pakopa (interpoliacija – tikslinama)
  const cover09 = (m2) => (m2 <= 400 ? 40 : m2 <= 600 ? 35 : m2 <= 900 ? 30 : m2 <= 1500 ? 25 : m2 <= 2500 ? 20 : 15);
  /** Riba, %: (sklypo m², projektas) – pagal projekto redakciją; (projektas) – jo sklypui galiojanti riba. */
  const coverSTR = (m2, p) => (m2 && typeof m2 === 'object' ? siteReg(m2).lim.cover.v : p && edition(p).old ? cover09(m2) : cover26(m2));
  const INTENS_STR = 0.4; // ten pat, 3 p.
  const DIRN = { N: 'šiaurės', E: 'rytų', S: 'pietų', W: 'vakarų' };
  const regDir = (nx, ny) => (Math.abs(nx) > Math.abs(ny) ? (nx > 0 ? 'E' : 'W') : ny > 0 ? 'S' : 'N');
  // Sutherland–Hodgman: poligono dalis sklype (tikslu iškiliam sklypui)
  function clipTo(poly, clip) {
    let out = poly.slice();
    const c = G.area(clip) < 0 ? clip.slice().reverse() : clip;
    for (let i = 0; i < c.length && out.length; i++) {
      const a = c[i], b = c[(i + 1) % c.length];
      const inside = (q) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) >= 0;
      const X = (q, r) => { const t = G.segInter(q, r, a, b); if (t) return t; const dx = r[0] - q[0], dy = r[1] - q[1], ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex; const u = den ? ((a[0] - q[0]) * ey - (a[1] - q[1]) * ex) / den : 0; return [q[0] + dx * u, q[1] + dy * u]; };
      const inp = out; out = [];
      inp.forEach((q, k) => { const r = inp[(k + 1) % inp.length], qi = inside(q), ri = inside(r); if (qi) { out.push(q); if (!ri) out.push(X(q, r)); } else if (ri) out.push(X(q, r)); });
    }
    return out;
  }
  // Stogo aukščiausias taškas ir pagrindinio stogo karnizas (cm nuo ±0,00)
  function roofZ(p) {
    let ridge = null, eave = null;
    try {
      N.RoofGeo.model(p).roofs.forEach((r) => {
        if (r.legacy) return;
        let lo = Infinity, hi = -Infinity;
        (r.faces || []).forEach((f) => f.pts.forEach((q) => { lo = Math.min(lo, q[2]); hi = Math.max(hi, q[2]); }));
        (r.slabs || []).forEach((sl) => { const t = sl.z + (sl.thick || 0); lo = Math.min(lo, t); hi = Math.max(hi, t); });
        (r.parapets || []).forEach((pa) => { hi = Math.max(hi, pa.z1); lo = Math.max(lo === Infinity ? -Infinity : lo, pa.z1); });
        if (hi === -Infinity) return;
        ridge = Math.max(ridge == null ? -Infinity : ridge, hi);
        if (r.id === 'main') eave = r.flat ? hi : lo;
      });
    } catch (e) { ridge = null; }
    const top = N.topLevel(p), L = lvl(p, top), rt = (p.roof && p.roof.type) || '';
    if (ridge == null) ridge = approxHeight(p) - 30; // senieji stogai (mansardinis, drugelio): approxHeight skaičiuoja nuo −0,30
    if (eave == null) eave = rt === 'butterfly' ? ridge : N.levelZ(p, top) + (rt === 'mansard' ? 30 : L.height + 30);
    return { ridge, eave: Math.min(eave, ridge) };
  }
  // Gatvės pusė: p.site.street, kitaip – pagal įvažiavimą (artimiausias kraštas), kitaip – pietūs (kaip engineering.js)
  function streetDir(p) {
    const s = p.site && p.site.street;
    if (s && 'SNEW'.includes(s)) return { side: s, guessed: false };
    const S = (N.Terrain && N.Terrain.siteOf ? N.Terrain.siteOf(p) : null) || p.site;
    const dr = p.rooms.find((r) => r.level === 0 && r.type === 'driveway' && r.pts.length >= 3);
    if (dr && S) {
      let best = null;
      dr.pts.forEach((v) => [['N', v[1] - S.y], ['S', S.y + S.d - v[1]], ['W', v[0] - S.x], ['E', S.x + S.w - v[0]]].forEach(([k, dd]) => { if (!best || dd < best.d) best = { k, d: dd }; }));
      if (best) return { side: best.k, guessed: true };
    }
    return { side: 'S', guessed: true };
  }
  /** T69: žemiausia žemė prie namo (8 taškai 1 m nuo kontūro, terrain.js) ir stogo aukščiai (roofZ), cm nuo ±0,00. */
  function heightOf(p) {
    return cached(p, 'hgt', () => {
      const pts = [];
      N.groundLevels(p).forEach((li) => N.levelPolys(p, li).forEach((q) => q.forEach((v) => pts.push(v))));
      const e = ((p.settings && p.settings.extWall) || 40) / 2;
      let gmin = -45;
      if (pts.length) {
        const b = G.bbox(pts), m = e + 100, xs = [b.x0 - m, (b.x0 + b.x1) / 2, b.x1 + m], ys = [b.y0 - m, (b.y0 + b.y1) / 2, b.y1 + m];
        const gs = [];
        xs.forEach((x, i) => ys.forEach((y, j) => { if (i === 1 && j === 1) return; try { gs.push(N.Terrain && N.Terrain.ground ? N.Terrain.ground(p, x, y) : -45); } catch (er) { gs.push(-45); } }));
        if (gs.length) gmin = Math.min(...gs.filter((g) => isFinite(g)));
        if (!isFinite(gmin)) gmin = -45;
      }
      const z = roofZ(p);
      return { ground: gmin, ridge: z.ridge, eave: z.eave };
    });
  }
  /** Sklypo rodikliai ir taikomos ribos. Plotai m², aukščiai ir atstumai m. */
  function siteReg(p) {
    return cached(p, 'sreg', () => {
      const R0 = regOf(p), A = C.areas(p), num = (k) => regNum(R0[k]);
      const plot = N.siteArea ? N.siteArea(p) : A.site;
      const foot = A.footprint;
      const gfa = A.levels.filter((l) => l.li >= 0).reduce((s, l) => s + l.bend, 0);
      const floors = N.groundLevels(p).length;
      const lv = N.groundLevels(p), e = (p.settings.extWall || 40) / 2;
      // aukštis (T69 – ta pati funkcija kaip buildingHeight): nuo žemiausios žemės prie namo iki stogo geometrijos viršaus
      const H = heightOf(p), gmin = H.ground;
      const ridge = (H.ridge - gmin) / 100, eave = (H.eave - gmin) / 100;
      // atstumai iki kiekvienos sklypo kraštinės (iki sienos išorinio paviršiaus)
      const site = N.sitePolygon ? N.sitePolygon(p) : G.rectPts(p.site.x, p.site.y, p.site.w, p.site.d);
      const cw = G.area(site) > 0; // y žemyn: teigiamas plotas – pagal laikrodžio rodyklę ekrane
      const polys = lv.flatMap((li) => N.levelPolys(p, li));
      const st = streetDir(p), SV = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }[st.side];
      let streetEdge = -1, best = -2;
      const edges = site.map((a, i) => {
        const b = site[(i + 1) % site.length], L = G.dist(a, b) || 1;
        let nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L; // normalė
        if (!cw) { nx = -nx; ny = -ny; }
        const c = G.centroid(site), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if ((mid[0] - c[0]) * nx + (mid[1] - c[1]) * ny < 0) { nx = -nx; ny = -ny; } // į išorę
        // sienos išorinis paviršius: kampas pastumiamas per e·(n1+n2)/(1+n1·n2) (tikslu bet kokiam iškiliam kampui), kraštinė – per e
        let d = Infinity;
        polys.forEach((q) => {
          const sg = G.area(q) > 0 ? 1 : -1, nrm = (u, w) => { const l = G.dist(u, w) || 1; return [sg * (w[1] - u[1]) / l, -sg * (w[0] - u[0]) / l]; };
          q.forEach((v, k) => {
            const w = q[(k + 1) % q.length], u = q[(k + q.length - 1) % q.length];
            const n1 = nrm(u, v), n2 = nrm(v, w), k12 = 1 + n1[0] * n2[0] + n1[1] * n2[1];
            const off = k12 > 0.2 ? [(e * (n1[0] + n2[0])) / k12, (e * (n1[1] + n2[1])) / k12] : [0, 0];
            const vo = [v[0] + off[0], v[1] + off[1]];
            // kritikas K2: taškas už sklypo neigiamas tik tai ribai, už kurios tiesės jis yra (ne visoms keturioms)
            const so = (vo[0] - a[0]) * nx + (vo[1] - a[1]) * ny;
            d = Math.min(d, !G.inPoly(vo, site) && so > 0 ? -so : G.proj(a, b, vo).d);
            d = Math.min(d, G.proj(v, w, a).d - e, G.proj(v, w, b).d - e);
          });
        });
        const dot = nx * SV[0] + ny * SV[1];
        if (dot > best) { best = dot; streetEdge = i; }
        return { i, dir: regDir(nx, ny), len: L / 100, d: polys.length ? Math.max(-9, d / 100) : null };
      });
      edges.forEach((x) => (x.street = x.i === streetEdge));
      const dmin = edges.reduce((m, x) => (x.d == null ? m : Math.min(m, x.d)), Infinity);
      // stogo nuolydžiai
      const rt = N.ROOF_TYPES[p.roof.type] || {}, pitches = [];
      if (rt.pitched) {
        pitches.push(+p.roof.pitch || 0);
        (p.roof.edges || []).forEach((x) => { if (x.mode !== 'gable' && x.pitch) pitches.push(+x.pitch); });
      }
      (p.roofs || []).forEach((r) => { if (r.type && r.type !== 'flat' && r.pitch) pitches.push(+r.pitch); });
      // želdynai: sklypas − užstatymas − kietosios dangos (tik sklypo viduje)
      const hard = p.rooms.filter((r) => N.isOutdoor(r) && r.level <= 0 && HARD.includes(r.type) && r.pts.length >= 3).reduce((s, r) => s + G.absArea(clipTo(r.pts, site)) / 1e4, 0);
      const green = Math.max(0, plot - foot - hard);
      const lim = {
        cover: num('cover') != null ? { v: num('cover'), src: 'reg' } : { v: coverSTR(plot, p), src: 'str' },
        intens: num('intens') != null ? { v: num('intens'), src: 'reg' } : { v: INTENS_STR, src: 'str' },
        hRidge: num('hRidge') != null ? { v: num('hRidge'), src: 'reg' } : null,
        hEave: num('hEave') != null ? { v: num('hEave'), src: 'reg' } : null,
        floors: num('floors') != null ? { v: num('floors'), src: 'reg' } : null,
        dist: num('dist') != null ? { v: num('dist'), src: 'reg' } : { v: R.siteDist / 100, src: 'str' },
        line: num('line') != null ? { v: num('line'), fix: !!R0.lineFix, src: 'reg' } : null,
        pitch: num('pitchMin') != null || num('pitchMax') != null ? { min: num('pitchMin'), max: num('pitchMax'), src: 'reg' } : null,
        green: num('green') != null ? { v: num('green'), src: 'reg' } : null,
      };
      return { plot, foot, cover: plot ? foot / plot : 0, gfa, intens: plot ? gfa / plot : 0, floors, ridge, eave, ground: gmin, edges, dmin: isFinite(dmin) ? dmin : null, street: st, streetD: streetEdge >= 0 ? edges[streetEdge].d : null, pitches, flatRoof: !!rt.flat, hard, green, greenShare: plot ? green / plot : 0, lim, reg: R0 };
    });
  }
  /** Reglamento patikros (kviečiama iš check). */
  function regChecks(p, add, T) {
    const S = siteReg(p), L = S.lim, pc = (v) => N.fmtN(v * 100, 1) + ' %';
    if (T) { const n2 = (v) => N.fmtN(v, 2), sr = (l) => (l.src === 'reg' ? '' : ' (STR, kai reglamentas nenustato)'), si = L.intens.src === 'str' && edition(p).old ? ' (rekomendacija – senojoje redakcijoje riba nerasta, tikslinama)' : sr(L.intens);
      if (S.foot > 0) T('cover', 'Sklypas', `${n2(S.foot)} / ${n2(S.plot)} = ${n2(S.cover * 100)} %`, `≤ ${n2(L.cover.v)} %${sr(L.cover)}`, S.cover * 100 <= L.cover.v + 1e-6);
      if (S.gfa > 0) T('reg-intens', 'Sklypas', `${n2(S.gfa)} / ${n2(S.plot)} = ${N.fmtN(S.intens, 3)}`, `≤ ${n2(L.intens.v)}${si}`, S.intens <= L.intens.v + 1e-6);
      if (L.hRidge) T('reg-height', 'Kraigas', `H = ${n2(S.ridge)} m`, `≤ ${n2(L.hRidge.v)} m`, S.ridge <= L.hRidge.v + 0.005);
      if (L.hEave) T('reg-height', 'Karnizas', `H = ${n2(S.eave)} m`, `≤ ${n2(L.hEave.v)} m`, S.eave <= L.hEave.v + 0.005);
      if (L.floors) T('reg-floors', 'Namas', `aukštų = ${S.floors}`, `≤ ${L.floors.v}`, S.floors <= L.floors.v);
      if (L.dist.src === 'reg') S.edges.forEach((x) => { if (x.d != null) T('reg-dist', `${DIRN[x.dir]} riba`, `d = ${n2(x.d)} m`, `≥ ${n2(L.dist.v)} m`, x.d >= L.dist.v - 0.005); });
      if (L.line && S.streetD != null) T('reg-line', 'Gatvės riba', `d = ${n2(S.streetD)} m`, `${L.line.fix ? '=' : '≥'} ${n2(L.line.v)} m`, S.streetD >= L.line.v - 0.005 && !(L.line.fix && S.streetD > L.line.v + 0.5));
      if (L.pitch) { const lo = L.pitch.min == null ? 0 : L.pitch.min, hi = L.pitch.max == null ? 90 : L.pitch.max; T('reg-pitch', 'Stogas', `α = ${[...new Set(S.pitches.map((a) => N.fmtN(a, 1)))].join('°; ')}°`, `${lo}–${hi}°`, !(S.flatRoof && lo > 5) && S.pitches.every((a) => a >= lo - 0.01 && a <= hi + 0.01)); }
      if (L.green) T('reg-green', 'Sklypas', `${n2(S.green)} / ${n2(S.plot)} = ${n2(S.greenShare * 100)} %`, `≥ ${n2(L.green.v)} %`, S.greenShare * 100 >= L.green.v - 1e-6); }
    const who = (l) => (l.src === 'reg' ? 'sklypo reglamentas leidžia' : 'bendroji STR norma (kai detalusis planas nenustato) –');
    const sev = (l) => (l.src === 'reg' ? 'klaida' : 'įspėjimas'); // STR riba taikoma tik kai TPD nenustato – įspėjimas
    if (S.foot > 0 && S.cover * 100 > L.cover.v + 1e-6) add(sev(L.cover), 'cover', 'Viršytas užstatymo tankis', `Užstatymo tankis ${pc(S.cover)} (${f1(S.foot)} m² iš ${f1(S.plot)} m² sklypo), o ${who(L.cover)} ne daugiau kaip ${L.cover.v} %.`, `Sumažinkite namo užstatymo plotą iki ${f1((L.cover.v / 100) * S.plot)} m² arba padidinkite sklypą.`, 0);
    if (S.gfa > 0 && S.intens > L.intens.v + 1e-6) add(sev(L.intens), 'reg-intens', 'Viršytas užstatymo intensyvumas', `Užstatymo intensyvumas ${N.fmtN(S.intens, 2)} (antžeminių aukštų bendrasis plotas ${f1(S.gfa)} m² / sklypas ${f1(S.plot)} m²), o ${who(L.intens)} ne daugiau kaip ${N.fmtN(L.intens.v, 2)}.`, `Sumažinkite antžeminių aukštų bendrąjį plotą iki ${f1(L.intens.v * S.plot)} m² arba padidinkite sklypą${L.intens.src === 'reg' ? '' : '; jei sklypui galioja detalusis planas, įveskite jo intensyvumą „Išorė ir aplinka → Sklypo reglamentas“'}.`, 0);
    if (L.hRidge && S.ridge > L.hRidge.v + 0.005) add('klaida', 'reg-height', 'Viršytas leistinas aukštis', `Namo aukštis iki kraigo ~${N.fmtN(S.ridge, 2)} m (nuo žemiausios žemės prie namo), o reglamentas leidžia ne daugiau kaip ${N.fmtN(L.hRidge.v, 2)} m.`, 'Mažinkite stogo nuolydį, aukštų aukštį ar aukštų skaičių, arba nuleiskite grindų lygį.', 0);
    if (L.hEave && S.eave > L.hEave.v + 0.005) add('klaida', 'reg-height', 'Viršytas karnizo aukštis', `Karnizo aukštis ~${N.fmtN(S.eave, 2)} m, o reglamentas leidžia ne daugiau kaip ${N.fmtN(L.hEave.v, 2)} m.`, 'Mažinkite sienų aukštį (aukštų aukštį) arba nuleiskite grindų lygį.', 0);
    if (L.floors && S.floors > L.floors.v) add('klaida', 'reg-floors', 'Per daug aukštų', `Name ${S.floors} antžeminiai aukštai (su mansarda), o reglamentas leidžia ne daugiau kaip ${L.floors.v}.`, 'Sumažinkite aukštų skaičių arba pakeiskite antrą aukštą mansarda, jei reglamentas ją leidžia.', 0);
    if (L.dist.src === 'reg') S.edges.forEach((x) => {
      if (x.d != null && x.d >= 0 && x.d < L.dist.v - 0.005) add('klaida', 'reg-dist', `Arti ${DIRN[x.dir]} sklypo ribos`, `Iki ${DIRN[x.dir]} ribos${x.street ? ' (gatvės pusė)' : ''} ${N.fmtN(x.d, 2)} m, o reglamentas reikalauja ne mažiau kaip ${N.fmtN(L.dist.v, 2)} m.`, `Patraukite namą nuo ${DIRN[x.dir]} ribos dar ~${N.fmtN(L.dist.v - x.d, 2)} m.`, 0);
    });
    if (L.line && S.streetD != null) {
      const d = S.streetD, v = L.line.v;
      if (d < v - 0.005) add('klaida', 'reg-line', 'Namas peržengia statybos liniją', `Iki gatvės ribos ${N.fmtN(d, 2)} m, o statybos linija nustatyta ${N.fmtN(v, 2)} m atstumu${S.street.guessed ? ' (gatvės pusė nustatyta pagal įvažiavimą – patikrinkite)' : ''}.`, `Patraukite namą nuo gatvės dar ~${N.fmtN(v - d, 2)} m.`, 0);
      else if (L.line.fix && d > v + 0.5) add('klaida', 'reg-line', 'Fasadas ne ant privalomos statybos linijos', `Gatvės fasadas ${N.fmtN(d, 2)} m nuo gatvės ribos, o privaloma statybos linija – ${N.fmtN(v, 2)} m (leidžiama paklaida 0,5 m – prielaida).`, `Priartinkite namą prie gatvės ~${N.fmtN(d - v, 2)} m.`, 0);
    }
    if (L.pitch) {
      const lo = L.pitch.min == null ? 0 : L.pitch.min, hi = L.pitch.max == null ? 90 : L.pitch.max, rng = `${L.pitch.min == null ? '' : 'nuo ' + lo + '° '}${L.pitch.max == null ? '' : 'iki ' + hi + '°'}`.trim();
      if (S.flatRoof && lo > 5) add('klaida', 'reg-pitch', 'Plokščias stogas neleidžiamas', `Reglamentas leidžia stogo nuolydį ${rng}, o name plokščias stogas.`, 'Pasirinkite šlaitinį stogą (Išorė → Stogas) leistino nuolydžio.', 0);
      const bad = S.pitches.filter((a) => a < lo - 0.01 || a > hi + 0.01);
      if (bad.length) {
        const to = N.clamp(bad[0], lo, hi);
        add('klaida', 'reg-pitch', 'Stogo nuolydis už leistinų ribų', `Stogo nuolydis ${[...new Set(bad.map((a) => Math.round(a * 10) / 10))].join('°, ')}°, o reglamentas leidžia ${rng}.`, `Pakeiskite nuolydį į ${rng} (Išorė → Stogas).`, 0, null, { fx: { k: 'regpitch', lo, hi, to } });
      }
    }
    if (L.green && S.greenShare * 100 < L.green.v - 1e-6) add('klaida', 'reg-green', 'Per mažai želdynų', `Želdynų plotas ${pc(S.greenShare)} sklypo (${f1(S.green)} m²: sklypas ${f1(S.plot)} − užstatymas ${f1(S.foot)} − kietosios dangos ${f1(S.hard)} m²), o reglamentas reikalauja ne mažiau kaip ${L.green.v} %.`, `Sumažinkite kietųjų dangų (terasų, trinkelių, įvažiavimo) plotą ~${f1((L.green.v / 100) * S.plot - S.green)} m² arba keiskite žvyrą veja.`, 0);
  }

  /* ---------- 3. Energinis naudingumas (supaprastintai pagal STR 2.01.02:2016) ---------- */
  // Šilumos perdavimo koeficientai U, W/(m²·K)
  const U_WALL = { 'SIE-01': 0.125, 'SIE-02': 0.105, 'SIE-03': 0.15, 'SIE-04': 0.09 };
  const U_WIN = N.Core.U_WIN; // S5: rėmų Uw lentelė – core/openings.js
  const U_DOOR = (t) => {
    const dt = N.DOOR_TYPES[t] || {};
    if (t === 'ext-steel') return 1.2;
    if (t === 'ext-pivot' || t === 'ext-alu-side' || t === 'ext-anthracite') return 0.85;
    if (dt.style === 'double') return 1.1;
    return 1.0;
  };
  const U_WIN_OF = N.Core.winU; // S5: lango Uw – viena funkcija (core/openings.js): energija, šilumos nuostoliai, angų žiniaraštis
  const U_FLOOR = { 'PAM-01': 0.15, 'PAM-02': 0.1, 'PAM-03': 0.17 };
  // šildomo rūsio sienos ir grindys: U = U(A++) gruntui (STR 2.01.02:2016 6 lentelė, 0,12; anksčiau 0,20 / 0,25) – šiltinimas įskaičiuotas rūsio sprendinio kainoje
  const U_BASE = 0.12;
  const FLOOR_F = { 'PAM-01': 0.6, 'PAM-02': 0.6, 'PAM-03': 0.8 }; // grunto/vėdinamo pogrindžio pataisa
  const HDD = 4000; // laipsniadieniai (K·d), Lietuvos vidutinis klimatas
  const SEASON_H = 225 * 24;
  const DT_BRIDGE = 0.02; // šiluminių tiltelių priedas (be pamatų mazgo – jis skaičiuojamas atskirai), W/(m²·K)
  /* Klasių ribos pagal STR 2.01.02:2016 „Pastatų energinio naudingumo projektavimas ir sertifikavimas“
     (suvestinė redakcija nuo 2026-01-01; ribos galioja nuo 2019-02-01, Nr. D1-23 ir vėlesni pakeitimai):
     15 p. – C1 < riba ir C2 ≤ riba; 1 lentelė (14 p.) – papildomi reikalavimai klasei; 38 p. ir 10 lentelė – sandarumas n50;
     1 lentelės 5.3, 6.3, 7.3 p. – rekuperatoriaus naudingumo koeficientas; 2 priedo 89 p. – A++: didžioji sunaudojamos
     energijos dalis iš atsinaujinančių išteklių (Kers > 1; programoje – AEI dalis > 50 %); 6 lentelė – U(A++) gyvenamiesiems;
     2 priedo 82 p. ir (2.132) – C2 = skaičiuojamosios / norminės karšto vandens neatsinaujinančios pirminės energijos sąnaudos
     (norminė įranga: 2.20 lentelė η = 0,90; 2.18 lentelės 54 eil. f = 1,3); 2.18 lentelė – fPRn (elektra 2,3; dujos 1,1; biokuras 0,2). */
  const STR_A = {
    src: 'STR 2.01.02:2016',
    C1: { 'A++': 0.30, 'A+': 0.50, A: 0.70, B: 1.00, C: 1.50, D: 2.00, E: 2.50, F: 3.00 },
    C2: { 'A++': 0.70, 'A+': 0.80, A: 0.85, B: 0.99 },
    n50: { 'A++': 0.6, 'A+': 0.6, A: 1.0, B: 1.5, C: 2.0 },
    etaRec: { 'A++': 0.80, 'A+': 0.75, A: 0.65 },
    renewA: 0.5,
    U: { wall: 0.11, roof: 0.10, floor: 0.12, win: 0.8, door: 1.2 },
    fp: { el: 2.3, gas: 1.1, pellet: 0.2, pv: 0.01, dh: 0.62, norm: 1.3 }, // 2.18 lentelė fPRn (10, 8, 7, 11 eil.; šilumos tinklai – vidurkis; 54 eil.)
    fpr: { el: 0.2, gas: 0, pellet: 1, pv: 1, dh: 0.63, norm: 0.26 }, // 2.18 lentelė fPRr
    hwRef: { eta: 0.90, fp: 1.3 },
    vo: 0.7, psiHw: 10, // 2.4 lentelė (vienbučiai): išorės oro kiekis m³/(h·m²), karšto vandens poreikis kWh/(m²·metai)
    fanMax: { 'A++': 0.45, 'A+': 0.55, A: 0.75 }, fanModel: 0.45, // Wh/m³ (1 lentelės 5.3, 6.3, 7.3 p.)
    psi: { fw: 0.10, op: 0.05 }, // 7 lentelė Ψ(A++): pamatai–sienos, aplink langų ir durų angas, W/(m·K)
    kers: 1, // 2 priedo 89 p.: Kers > 1
    kersGate: true, // savininko sprendimas (2026-12-14): Kers > 1 – privaloma A++ sąlyga (2.613 formulė – paveikslas, skaičiuojama apytiksliai)
    // klimatas: 2 priedo 2.6 lentelė (D1-209, 2025-12-23), θe,m °C ir dienų skaičius; θiH 20 °C (2.4 lentelė)
    climate: { T: [-5.1, -4.4, -0.7, 5.5, 11.9, 15.4, 16.7, 16.2, 11.9, 7.2, 2.0, -2.4], days: [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], ti: 20 },
    // saulė: 2 priedo 2.33–2.35 lentelės – vidutinis per parą srauto tankis W/m² = a·γ² + b·γ + c (γ – pasvirimas nuo horizonto),
    // [mėnuo][kryptis Š, ŠR, R, PR, P, PV, V, ŠV] → [a, b, c]
    sol: [[[0.001,-0.163,22.3],[0.001,-0.162,22.3],[-0.0004,0.013,22.4],[-0.0022,0.299,22.4],[-0.0027,0.406,22.4],[-0.002,0.256,22.4],[-0.0002,-0.028,22.4],[0.001,-0.163,22.3]],[[0.0037,-0.533,51.4],[0.0032,-0.487,51.4],[-0.0003,-0.076,51.6],[-0.0039,0.461,51.6],[-0.0053,0.716,51.6],[-0.0041,0.488,51.6],[-0.0005,-0.005,51.6],[0.0031,-0.479,51.4]],[[0.0094,-1.36,98.1],[0.0057,-0.994,98.6],[-0.0013,-0.162,98.8],[-0.0075,0.655,98.9],[-0.0096,0.996,98.8],[-0.0073,0.631,98.9],[-0.0012,-0.185,98.8],[0.0058,-1.01,98.6]],[[0.0101,-1.95,149.0],[0.0032,-1.19,149.0],[-0.0052,-0.163,149.0],[-0.0118,0.627,149.0],[-0.0145,0.907,149.0],[-0.011,0.504,149.0],[-0.0039,-0.325,149.0],[0.0042,-1.3,149.0]],[[0.0085,-2.26,213.0],[0.0023,-1.43,212.0],[-0.0068,-0.301,212.0],[-0.0137,0.407,212.0],[-0.0167,0.594,212.0],[-0.0123,0.222,212.0],[-0.0048,-0.56,212.0],[0.0041,-1.64,212.0]],[[0.003,-1.82,230.0],[0.0,-1.25,228.0],[-0.008,-0.251,228.0],[-0.0139,0.271,228.0],[-0.0164,0.356,228.0],[-0.0127,0.12,228.0],[-0.0062,-0.481,228.0],[0.0016,-1.45,228.0]],[[0.0047,-1.87,213.0],[0.0006,-1.22,211.0],[-0.0069,-0.271,211.0],[-0.0124,0.241,211.0],[-0.0145,0.306,211.0],[-0.0107,0.013,211.0],[-0.0043,-0.603,211.0],[0.003,-1.49,211.0]],[[0.0107,-2.23,178.0],[0.0029,-1.28,177.0],[-0.0067,-0.097,177.0],[-0.0138,0.691,177.0],[-0.0165,0.889,177.0],[-0.0118,0.407,177.0],[-0.0038,-0.483,177.0],[0.0054,-1.58,177.0]],[[0.0106,-1.7,112.0],[0.0042,-1.08,113.0],[-0.0036,-0.126,113.0],[-0.0105,0.736,113.0],[-0.013,1.08,113.0],[-0.0103,0.698,113.0],[-0.0033,-0.173,113.0],[0.0045,-1.11,113.0]],[[0.0044,-0.75,56.3],[0.0032,-0.64,56.5],[-0.0013,-0.115,56.7],[-0.0057,0.493,56.7],[-0.0075,0.811,56.7],[-0.0062,0.586,56.7],[-0.002,-0.014,56.7],[0.0028,-0.6,56.5]],[[0.0011,-0.218,22.6],[0.001,-0.211,22.7],[-0.0005,-0.035,22.7],[-0.0022,0.235,22.7],[-0.0028,0.358,22.7],[-0.0022,0.235,22.7],[-0.0005,-0.034,22.7],[0.001,-0.212,22.7]],[[0.0005,-0.101,14.1],[0.0005,-0.101,14.1],[-0.0004,0.017,14.2],[-0.0017,0.242,14.2],[-0.0022,0.339,14.1],[-0.0017,0.229,14.2],[-0.0003,0.007,14.2],[0.0005,-0.101,14.1]]],
    people: { area: 60, w: 70, h: 12 }, psiE: 20, fE: 0.9, // 2.4 lentelė: vidiniai išsiskyrimai – žmonės + prietaisų elektra
    Cm: 165, // kJ/(m²·K) – šiluminė talpa (pavyzdinis skaičiavimas kainų pokalbio dokumente; STR lentelė nepatikrinta)
    light: 3, // kWh/(m²·metai) apšvietimas (kainų pokalbio pavyzdys; STR 36 p. formulė nepatikrinta)
    // atskaitinis (norminis) pastatas C1 vardikliui: 3 lentelė, C klasė, gyvenamieji (kainų pokalbio „Teisės aktų patikra“), ΔU_tb 0,05, n50 2,0 (10 lent.), be rekuperacijos;
    // šildymo energija × fN.PRn 1,3 (2.18 lent. 54 eil.) / ηN.hs 0,90 (2 priedo 2.48 lentelės 1 eil., vienbučiai; 71 p. (2.567)); norminis pastatas – U(C,B) iš 3 lentelės (2 priedo 6 p.), apšvietimas × 2,3
    refC: { wall: 0.20, roof: 0.16, floor: 0.25, win: 1.6, door: 1.6, dU: 0.05, n50: 2.0, eta: 0.90 },
    n50Model: { recup: 0.6, natural: 1.0 }, // programos prielaida: su rekuperacija – sandarus namas, be jos – natūralus vėdinimas
  };
  const CLASSES = [
    ['A++', STR_A.C1['A++'], '#1b8a3a'], ['A+', STR_A.C1['A+'], '#3aa346'], ['A', STR_A.C1.A, '#78b83c'], ['B', STR_A.C1.B, '#c3cf2c'],
    ['C', STR_A.C1.C, '#f2d22e'], ['D', STR_A.C1.D, '#f5a623'], ['E', STR_A.C1.E, '#ee7a22'], ['F', STR_A.C1.F, '#e2501f'], ['G', Infinity, '#c62828'],
  ];
  N.ENERGY_CLASSES = CLASSES;
  N.STR_ENERGY = STR_A;

  // pamatų mazgo linijinis šilumos tiltelis Ψ, W/(m·K): ŠPP – ištisinis šiltinimas, juostiniai – sienos ir pamato sandūra
  const PSI_FOUND = { 'PAM-01': 0.1, 'PAM-02': 0.02, 'PAM-03': 0.05, basement: 0.08 };
  // šildymo sezono saulės spinduliuotė vertikaliam paviršiui, kWh/m² (Lietuva), kas 45° nuo šiaurės pagal laikrodžio rodyklę
  const SOLAR = [100, 125, 230, 320, 380, 320, 230, 125];
  const solarAt = (az) => { az = ((az % 360) + 360) % 360; const k = Math.floor(az / 45), t = (az - k * 45) / 45; return SOLAR[k] * (1 - t) + SOLAR[(k + 1) % 8] * t; };
  const LAM_ROOF = 0.037, LAM_FLOOR = 0.035;
  /** Vienas U šaltinis: tikri projekto sluoksniai (N.Statyb.uEnv – statyb-konstrukcijos.js: LST EN ISO 6946, gruntui – 13370). Lentelės žemiau – tik kai sluoksnių modulio nėra (branduolys be naršyklės). */
  const uLay = (p, kind, o) => { const f = N.Statyb && N.Statyb.uEnv; const u = f ? f(p, kind, o) : null; return u > 0 ? u : null; };
  /** Sienos U pagal konstrukciją, fasadą ir šiltinimą (numatytasis 20 cm = ankstesnės reikšmės). */
  function uWallOf(p, facPrice) {
    const uL = uLay(p, 'wall', { fac: facPrice || ((N.MAT[(p.exterior || {}).facade] || {}).price || 'FAS-01') });
    if (uL) return uL;
    const ex = p.exterior || {};
    const I = N.insulOf(p, facPrice);
    const u0 = (U_WALL[ex.structure || 'SIE-01'] || 0.125) * (I.defType === 'wool' ? 1.06 : 1);
    const Rb = 1 / u0 - I.wall0 / 100 / N.INSUL_TYPES[I.defType].lam;
    const u = 1 / (Rb + I.wall / 100 / N.INSUL_TYPES[I.type].lam);
    return N.Statyb && N.Statyb.uAdj ? N.Statyb.uAdj(p, 'wall', u) : u; // STATYB kabliukas: statybininko pakeisti sluoksniai (statyb-konstrukcijos.js); be p.statyb – tas pats u
  }
  const scaleU = (u0, t0, t, lam) => 1 / (1 / u0 - t0 / 100 / lam + t / 100 / lam);
  /** Numatytieji šiltinimo storiai (cm): mažiausi iš standartinių sąrašų, kuriems sienų, stogo ir grindų U ≤ U(A++)
      (STR 2.01.02:2016 6 lentelė, gyvenamieji: 0,11 / 0,10 / 0,12). I – N.insulOf rezultatas (tipai ir baziniai storiai). */
  function insulAuto(p, I) {
    const ex = p.exterior || {}, T = N.INSUL_TYPES, uA = STR_A.U;
    const pick = (list, t0, uOf, lim) => { const l = list.filter((t) => t >= t0); return l.find((t) => uOf(t) <= lim + 1e-9) || l[l.length - 1] || t0; };
    const u0w = (U_WALL[ex.structure || 'SIE-01'] || 0.125) * (I.defType === 'wool' ? 1.06 : 1);
    const Rb = 1 / u0w - I.wall0 / 100 / T[I.defType].lam;
    const wall = pick(N.INSUL_WALL, I.wall0, (t) => 1 / (Rb + t / 100 / T[I.type].lam), uA.wall);
    const rt = N.ROOF_TYPES[(p.roof || {}).type] || {};
    const r0 = Math.max(rt.green ? 0.11 : (p.roof || {}).type === 'mansard' ? 0.13 : 0.12, 0.12); // žemesni stogai – 0,12
    const roof = pick(N.INSUL_ROOF, I.roof0, (t) => scaleU(r0, I.roof0, t, LAM_ROOF), uA.roof);
    const f0 = U_FLOOR[ex.foundation || 'PAM-01'] || 0.15;
    const floor = pick(N.INSUL_FLOOR, I.floor0, (t) => scaleU(f0, I.floor0, t, LAM_FLOOR), uA.floor);
    const up = (kind, t, list, lim) => { try { return N.Statyb && N.Statyb.autoT ? N.Statyb.autoT(p, kind, I, list, t, lim) : t; } catch (e) { return t; } }; // tikri sluoksniai (statyb-konstrukcijos.js): storis tik didinamas, jei lentelės U buvo per optimistinė
    return { wall: up('wall', wall, N.INSUL_WALL, uA.wall), roof: up('roof', roof, N.INSUL_ROOF, uA.roof), floor: up('floor', floor, N.INSUL_FLOOR, uA.floor) };
  }
  /** Lango azimutas (0 – šiaurė, 90 – rytai) pagal išorinę sienos normalę ir p.site.north. */
  function windowAz(p, x) {
    if (x.roof) return x.dir ? (Math.atan2(x.dir[0], -x.dir[1]) * 180) / Math.PI - ((p.site && +p.site.north) || 0) : 180;
    const w = x.wall, L = G.dist(w.a, w.b) || 1;
    const dx = (w.b[0] - w.a[0]) / L, dy = (w.b[1] - w.a[1]) / L;
    const q = openingPt(x), r = x.rooms[0];
    let n = [-dy, dx];
    if (r && G.inPoly([q[0] + n[0] * 25, q[1] + n[1] * 25], r.pts)) n = [dy, -dx];
    const bearing = (Math.atan2(n[0], -n[1]) * 180) / Math.PI; // nuo plano viršaus pagal laikrodžio rodyklę
    return bearing - ((p.site && +p.site.north) || 0);
  }
  const DIRS = ['Š', 'ŠR', 'R', 'PR', 'P', 'PV', 'V', 'ŠV'];
  const dirOf = (az) => DIRS[Math.round((((az % 360) + 360) % 360) / 45) % 8];

  /** Klasė pagal STR 2.01.02:2016: aukščiausia, kurios visi reikalavimai tenkinami (C1, C2, n50, rekuperatorius, ventiliatoriai; A++ – ir AEI, Henv).
      m = {C1, C2, n50, etaRec (null – be rekuperacijos), fanW, Kers, renewShare, Henv, HenvA}. Grąžina {cls (CLASSES eilutė), failA – kodėl ne A++}. */
  function classify(m) {
    const fails = (c) => {
      const k = c[0], r = [];
      if (!(m.C1 < c[1])) r.push('c1');
      if (STR_A.C2[k] != null && m.C2 > STR_A.C2[k] + 1e-9) r.push('c2');
      if (STR_A.n50[k] != null && m.n50 > STR_A.n50[k] + 1e-9) r.push('n50');
      if (m.etaRec != null && STR_A.etaRec[k] != null && m.etaRec < STR_A.etaRec[k] - 1e-9) r.push('eta');
      if (m.fanW && STR_A.fanMax[k] != null && m.fanW > STR_A.fanMax[k] + 1e-9) r.push('fan');
      if (k === 'A++' && !(STR_A.kersGate ? m.Kers > STR_A.kers : m.renewShare > STR_A.renewA)) r.push('aei');
      if (k === 'A++' && m.Henv != null && m.Henv > m.HenvA + 1e-6) r.push('henv');
      return r;
    };
    return { cls: CLASSES.find((c) => !fails(c).length), failA: fails(CLASSES[0]) };
  }
  /** Tikslus srities ∪inc − ∪exc plotas, m² (TK-104: ne N.coverRects langelių centrai – įstrižos sienos nenumeta langelių).
      Juostos tarp visų viršūnių ir kraštinių susikirtimų y: juostoje pjūvio ilgis tiesinis, todėl plotas = ilgis(y vidurio) × aukštis. */
  function regionArea(inc, exc) {
    exc = exc || [];
    const all = inc.concat(exc), E = [], ys = new Set();
    all.forEach((q) => q.forEach((a, i) => { const b = q[(i + 1) % q.length]; ys.add(a[1]); if (a[1] !== b[1]) E.push([a, b]); }));
    for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) {
      const [a, b] = E[i], [c, d] = E[j], r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0];
      if (Math.abs(den) < 1e-9) continue;
      const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
      if (t > 1e-9 && t < 1 - 1e-9 && u > 1e-9 && u < 1 - 1e-9) ys.add(a[1] + r[1] * t);
    }
    const Y = [...ys].sort((a, b) => a - b);
    const cuts = (q, y) => { const xs = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])); }); return xs.sort((m, n) => m - n); };
    const inAny = (iv, x) => iv.some((xs) => { let k = 0; while (k < xs.length && xs[k] < x) k++; return k % 2 === 1; });
    let A = 0;
    for (let k = 0; k + 1 < Y.length; k++) {
      const h = Y[k + 1] - Y[k];
      if (h < 1e-9) continue;
      const y = (Y[k] + Y[k + 1]) / 2, ci = inc.map((q) => cuts(q, y)), ce = exc.map((q) => cuts(q, y));
      const X = [...new Set(ci.flat().concat(ce.flat()))].sort((m, n) => m - n);
      for (let m = 0; m + 1 < X.length; m++) { const x = (X[m] + X[m + 1]) / 2; if (inAny(ci, x) && !inAny(ce, x)) A += (X[m + 1] - X[m]) * h; }
    }
    return A / 1e4;
  }
  /** Σ f(langelio centras) × langelio plotas (cm²) per daugiakampius; langeliai ≤ 10 cm, gaubiantis stačiakampis padalytas tolygiai
      (stačiakampėms patalpoms kraštai sutampa su langelių kraštais). */
  function cellSum(polys, f) {
    const b = G.bbox(polys.flat()), nx = Math.max(1, Math.ceil((b.x1 - b.x0) / 10)), ny = Math.max(1, Math.ceil((b.y1 - b.y0) / 10));
    const sx = (b.x1 - b.x0) / nx, sy = (b.y1 - b.y0) / ny;
    let s = 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const x = b.x0 + (i + 0.5) * sx, y = b.y0 + (j + 0.5) * sy;
      if (polys.some((q) => G.inPoly([x, y], q))) s += sx * sy * f(x, y);
    }
    return s;
  }
  /** Pastogės lubų aukštis ir nuolydis iš core/areas.js lubų tinklelio (mazgai kas 20 cm, ceilAt) – bilinijinė interpoliacija
      (šlaitai plokšti, todėl tiksli visur, išskyrus langelius su lūžiu). null – aukštas ne pastogė. */
  function ceilField(p, li) {
    const cg = ceilGrid(p, li);
    if (!cg) return null;
    const { x0, y0, nx, ny, f } = cg, S = 20, h0 = R.atticMinH;
    const at = (x, y) => {
      const i = Math.max(0, Math.min(nx - 2, Math.floor((x - x0) / S))), j = Math.max(0, Math.min(ny - 2, Math.floor((y - y0) / S)));
      const tx = (x - x0) / S - i, ty = (y - y0) / S - j;
      return { a: f[j * nx + i], b: f[j * nx + i + 1], c: f[(j + 1) * nx + i + 1], d: f[(j + 1) * nx + i], tx, ty };
    };
    return {
      h: (x, y) => { const q = at(x, y); return h0 + q.a * (1 - q.tx) * (1 - q.ty) + q.b * q.tx * (1 - q.ty) + q.c * q.tx * q.ty + q.d * (1 - q.tx) * q.ty; },
      g: (x, y) => { const q = at(x, y); return [((q.b - q.a) * (1 - q.ty) + (q.c - q.d) * q.ty) / S, ((q.d - q.a) * (1 - q.tx) + (q.c - q.b) * q.tx) / S]; },
    };
  }
  /** TK-256: pastogės šildomų patalpų viršutinis gaubtas (m²) – lubų paviršius virš patalpų kontūrų (ašimis): nuožulnos / cos α,
      plokščios sąvarų lubos – plotas plane (STR 2.01.02:2016 7 priedo 10–11 p.: stogo plotas – tik virš šildomų patalpų). */
  function atticCeilArea(p, li, polys) {
    const F = ceilField(p, li);
    if (!polys.length || !F) return polyA0(polys);
    return cellSum(polys, (x, y) => { const g = F.g(x, y); return Math.sqrt(1 + g[0] * g[0] + g[1] * g[1]); }) / 1e4;
  }
  const polyA0 = (polys) => polys.reduce((s, q) => s + G.absArea(q), 0) / 1e4;
  /** TK-257: patalpos tūris pagal vidinius matmenis (STR 2.01.02:2016 7 priedo 4 p.), m³: grynasis kontūras (laiptų anga perdangoje
      patalpos tūrio nemažina) × aukštis; pastogėje – ∫ lubų aukščio (nuožulnios lubos). */
  function roomVolume(p, r, h) {
    const q = CA.netPolygon(p, r);
    if (!q) return netArea(p, r) * h;
    const F = ceilField(p, r.level);
    if (!F) return (G.absArea(q) / 1e4) * h;
    return cellSum([q], (x, y) => Math.max(0, Math.min(h * 100, F.h(x, y)))) / 1e6;
  }
  /** TK-112: išorinių sienų ilgis (m), po kuriomis nėra žemesnio aukšto (pvz. rūsio) – ten pamatų mazgas. g – aukšto levelGeom. */
  function edgeOff(g, polys, below, skip) {
    let len = 0;
    g.raw.forEach((w) => {
      if (!w.ext || skip.has((w.rooms || [])[0])) return;
      const L = G.dist(w.a, w.b), n = Math.max(1, Math.ceil(L / 5)), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L];
      let nv = [-u[1], u[0]];
      const m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
      if (!polys.some((q) => G.inPoly([m[0] + nv[0] * 5, m[1] + nv[1] * 5], q))) nv = [-nv[0], -nv[1]];
      for (let k = 0; k < n; k++) {
        const t = ((k + 0.5) * L) / n, q = [w.a[0] + u[0] * t + nv[0] * 5, w.a[1] + u[1] * t + nv[1] * 5];
        if (!below.some((b) => G.inPoly(q, b))) len += L / n / 100;
      }
    });
    return len;
  }
  function energy(p) {
    const ex = p.exterior || {};
    const U = Object.assign({ water: 'city', sewer: 'city', solar: 0, heat: 'INZ-02', recup: true }, p.utilities || {});
    const ground = N.groundLevels(p);
    const levels = allLevels(p);
    if (!ground.length) return null;
    const garageIds = new Set(p.rooms.filter((r) => r.type === 'garage').map((r) => r.id));
    const heatedRooms = indoor(p).filter((r) => !garageIds.has(r.id));
    // grynasis plotas tarp sienų paviršių (tas pats kaip plotų lentelėje; roomNetArea kampus atima du kartus, ~0,3–0,5 %)
    const netA = new Map(heatedRooms.map((r) => [r.id, netArea(p, r)]));
    const Ah = heatedRooms.reduce((s, r) => s + netA.get(r.id), 0);
    if (Ah < 5) return null;
    const V = heatedRooms.reduce((s, r) => s + roomVolume(p, r, lvl(p, r.level).height / 100), 0); // TK-257
    const ins = N.insulOf(p);
    const facOf = (i) => { const m = (i >= 1 && ex.upper && N.MAT[ex.upper]) || N.MAT[ex.facade] || {}; return m.price || 'FAS-01'; };
    const uWall = uWallOf(p, facOf(0));
    const rt = N.ROOF_TYPES[p.roof.type] || {};
    const sAdj = (k, u) => (N.Statyb && N.Statyb.uAdj ? N.Statyb.uAdj(p, k, u) : u); // STATYB kabliukas: stogo ir grindų sluoksniai (be p.statyb – nekeičia)
    const uRL = uLay(p, 'roof');
    const uRoof = uRL || sAdj('roof', scaleU(rt.green ? 0.11 : p.roof.type === 'mansard' ? 0.13 : 0.12, ins.roof0, ins.roof, LAM_ROOF));
    const uRoofLow = uRL || sAdj('roof', scaleU(0.12, ins.roof0, ins.roof, LAM_ROOF));
    const fnd = ex.foundation || 'PAM-01';
    const hasBase = levels[0] < 0;
    const uFloor = uLay(p, 'floor') || sAdj('floor', scaleU(U_FLOOR[fnd] || 0.15, ins.floor0, ins.floor, LAM_FLOOR)), fF = FLOOR_F[fnd] || 0.6;
    const uBase = hasBase ? uLay(p, 'base') || sAdj('base', U_BASE) : null, uBaseFloor = hasBase ? uLay(p, 'floor') || sAdj('floor', U_BASE) : null; // rūsys: siena ir grindys grunte (temperatūros pataisos 0,6 ir 0,4)

    const el = { walls: { a: 0, ua: 0 }, roof: { a: 0, ua: 0 }, floor: { a: 0, ua: 0 }, edge: { a: 0, ua: 0, len: 0 }, windows: { a: 0, ua: 0 }, doors: { a: 0, ua: 0 }, garage: { a: 0, ua: 0 } };
    // ur – norminis U(A++) tai pačiai atitvarai (STR 2.01.02:2016 6 lentelė) Henv(A++) palyginimui (2 priedo 88 p.)
    const put = (k, a, u, ur) => { el[k].a += a; el[k].ua += a * u; el[k].ur = (el[k].ur || 0) + a * (ur == null ? u : ur); };
    let perOp = 0; // langų ir durų angų perimetras, m – Ψ(A++) 0,05 (7 lentelė)
    const polyA = (polys) => polys.reduce((s, q) => s + G.absArea(q), 0) / 1e4;
    const heatedPolys = (i) => heatedRooms.filter((r) => r.level === i).map((r) => r.pts);
    const sol = {}; let gSol = 0;
    const solW = []; // [azimutas, efektyvus plotas g·F·Fsh·A] – mėnesiniam metodui (engineering.js)
    levels.forEach((i, k) => {
      const L = lvl(p, i);
      const g = N.levelGeom(p, i);
      const below = i < 0;
      const h = (L.height + L.slab) / 100;
      const uW = below ? uBase * 0.6 : N.Core && N.Core.facade && N.Core.facade.uLevel ? N.Core.facade.uLevel(p, i, (code) => uWallOf(p, code), facOf(i)) : uWallOf(p, facOf(i)); // Modulis C: U pagal fasado zonų dalis (akcentai)
      // pastogė (attic.js): išorinės sienos žemesnės – mažiname plotą tuo pačiu santykiu kaip sąmatoje
      const AKn = N.Attic && N.Attic.info(p);
      const extLenAll = g.walls.filter((w) => w.ext).reduce((s2, w) => s2 + G.dist(w.a, w.b) / 100, 0);
      const kAtt = AKn && AKn.li === i && extLenAll > 0 ? Math.min(1, N.Attic.extAreas(p, L.height + L.slab).wall / (extLenAll * h)) : 1;
      g.raw.forEach((w) => {
        const len = G.dist(w.a, w.b) / 100;
        const rs = w.rooms || [];
        if (w.ext) {
          if (garageIds.has(rs[0])) return;
          put('walls', len * h * kAtt, !below && N.Statyb && N.Statyb.uAdjWall ? N.Statyb.uAdjWall(p, w, uW) : uW, below ? STR_A.U.floor * 0.6 : STR_A.U.wall); // STATYB kabliukas: savi sienos sluoksniai (statyb-sienos.js; be p.statyb.w – tas pats uW)
          if (k === 0) el.edge.len += len;
        } else if (rs.length === 2 && garageIds.has(rs[0]) !== garageIds.has(rs[1])) {
          put('garage', len * (L.height / 100), 0.3 * 0.5);
        }
      });
      levelOpenings(p, i).forEach((x) => {
        if (!x.ext || garageIds.has(x.rooms[0].id)) return;
        const a = (x.o.w * x.o.h) / 1e4;
        el.walls.a -= a;
        el.walls.ua -= a * uW;
        el.walls.ur -= a * (below ? STR_A.U.floor * 0.6 : STR_A.U.wall);
        perOp += (2 * (x.o.w + x.o.h)) / 100;
        if (x.o.kind === 'window') {
          put('windows', a, U_WIN_OF(x.o), STR_A.U.win);
          // saulės pritekėjimas pagal lango kryptį: g 0,5 × rėmo dalis 0,7 × šešėliavimas 0,8 (rūsyje – 0,5)
          const az = windowAz(p, x), I = solarAt(az);
          const gs = a * 0.5 * 0.7 * (below ? 0.5 : 0.8) * I;
          solW.push([az, a * 0.5 * 0.7 * (below ? 0.5 : 0.8), 90]);
          gSol += gs;
          const d = dirOf(az);
          sol[d] = sol[d] || { a: 0, kwh: 0 };
          sol[d].a += a; sol[d].kwh += gs;
        } else put('doors', a, U_DOOR(x.o.type), STR_A.U.door);
      });
      // grindys žemiausiame aukšte + pamatų mazgas
      if (k === 0) {
        put('floor', polyA(heatedPolys(i)), below ? uBaseFloor * 0.4 : uFloor * fF, STR_A.U.floor * (below ? 0.4 : fF));
        el.edge.ua = el.edge.len * (below ? PSI_FOUND.basement : PSI_FOUND[fnd] || 0.1);
      } else {
        // virš nešildomo garažo ar lauko esančios grindys
        const prev = levels[k - 1];
        if (prev === i - 1) {
          // TK-112: pirmo aukšto dalis be rūsio po apačia – grindys ant grunto (U × grunto pataisa) ir jų pamatų mazgas Ψ
          const gnd = i === ground[0] && prev < 0 ? regionArea(heatedPolys(i), N.levelPolys(p, prev)) : 0;
          const a = regionArea(heatedPolys(i), heatedPolys(prev)) - gnd; // TK-104: tikslus daugiakampių plotas
          if (gnd > 0.3) {
            const lg = edgeOff(g, heatedPolys(i), N.levelPolys(p, prev), garageIds);
            put('floor', gnd, (uLay(p, 'floor', { geo: { A: gnd, P: Math.max(1, lg), z: 0 } }) || uFloor) * fF, STR_A.U.floor * fF);
            el.edge.len += lg; el.edge.ua += lg * (PSI_FOUND[fnd] || 0.1);
          }
          if (a > 0.3) put('floor', a, 0.15, STR_A.U.floor);
        }
      }
      // stogas: dalis, virš kurios nėra šildomo aukšto
      if (i >= 0) {
        const up = levels.includes(i + 1) ? heatedPolys(i + 1) : [];
        const a = regionArea(heatedPolys(i), up); // TK-104: tikslus daugiakampių plotas (ne coverRects langeliai)
        // pastogėje (TK-256) – lubų paviršius: nuožulnos / cos α, plokščios sąvarų lubos – plane; kitaip – perdanga po šaltu stogu (~1,1)
        const top = rt.pitched && i === N.topLevel(p), att = top && AKn && AKn.li === i;
        if (a > 0.3) put('roof', att ? atticCeilArea(p, i, heatedPolys(i)) : a * (top ? 1.1 : 1), top ? uRoof : uRoofLow, STR_A.U.roof);
        // stoglangiai: langų šilumos nuostoliai ir saulės pritekėjimas (Uw ~1,1)
        if (i === N.topLevel(p) && rt.pitched) heatedRooms.filter((r) => r.level === i).forEach((r) => roofWins(p, r).forEach((x) => {
          const aw = (x.o.w * x.o.h) / 1e4;
          el.roof.a -= aw; el.roof.ua -= aw * uRoof; el.roof.ur -= aw * STR_A.U.roof;
          perOp += (2 * (x.o.w + x.o.h)) / 100;
          put('windows', aw, 1.1, STR_A.U.win);
          const az = windowAz(p, x), gs = aw * 0.5 * 0.7 * 0.9 * solarAt(az);
          solW.push([az, aw * 0.5 * 0.7 * 0.9, p.roof.type === 'mansard' ? 45 : (AKn && AKn.pitch) || +p.roof.pitch || 35]);
          gSol += gs;
          const d = dirOf(az);
          sol[d] = sol[d] || { a: 0, kwh: 0 };
          sol[d].a += aw; sol[d].kwh += gs;
        }));
      }
    });
    const Aenv = Object.values(el).reduce((s, e) => s + e.a, 0);
    const Hbridge = Aenv * DT_BRIDGE;
    const Htr = Object.values(el).reduce((s, e) => s + e.ua, 0) + Hbridge;
    // Henv ir Henv(A++) (2 priedo 83, 88 p.): tos pačios atitvaros su U(A++) ir Ψ(A++); pertvara su garažu – abiejose pusėse neįskaičiuojama
    // šiluminiai tilteliai: projektuojant A++ mazgus laikoma Ψ = Ψ(A++) (7 lentelė), todėl abiejose pusėse – angų perimetras × 0,05 ir pamatų mazgas
    const Henv = ['walls', 'roof', 'floor', 'windows', 'doors'].reduce((s, k) => s + el[k].ua, 0) + el.edge.ua + perOp * STR_A.psi.op;
    const HenvA = ['walls', 'roof', 'floor', 'windows', 'doors'].reduce((s, k) => s + (el[k].ur || 0), 0) + el.edge.len * STR_A.psi.fw + perOp * STR_A.psi.op;
    // vėdinimas: oro kaita 0,5 1/h; su rekuperacija grąžinama 80 % šilumos; infiltracija pagal sandarumą
    const n50 = +U.n50 > 0 ? +U.n50 : U.recup ? STR_A.n50Model.recup : STR_A.n50Model.natural;
    // vėdinimas: išorės oro kiekis vo = 0,7 m³/(h·m²) (2.4 lentelė); su rekuperacija grąžinama 80 % šilumos; infiltracija n50 / 20
    const qv = STR_A.vo * Ah, eta = U.recup ? 0.8 : 0, nInf = n50 / 20;
    const Hve = 0.34 * (qv * (1 - eta) + nInf * V);
    const H = Htr + Hve;
    const kwhOf = (h) => (h * HDD * 24) / 1000; // metinis įvertis (pamatų palyginimui)
    // mėnesinis balansas (STR 2 priedas): klimatas – 2.6 lentelė, saulė – 2.33–2.35 lentelės, vidiniai išsiskyrimai – 2.4 lentelė,
    // pritekėjimų panaudojimas η = (1 − γ^a) / (1 − γ^(a+1)), a = 1 + τ/15, τ = Cm / H
    const CLM = STR_A.climate;
    const qIntW = (STR_A.people.w * STR_A.people.h) / 24 / STR_A.people.area + (STR_A.psiE * STR_A.fE * 1000) / 8760; // W/m²
    const solI = (az, tilt, m) => {
      az = ((az % 360) + 360) % 360;
      const k = Math.floor(az / 45) % 8, t = (az - k * 45) / 45;
      const I = (d) => { const c = STR_A.sol[m][d]; return Math.max(0, c[0] * tilt * tilt + c[1] * tilt + c[2]); };
      return I(k) * (1 - t) + I((k + 1) % 8) * t;
    };
    const solMonth = CLM.T.map((_, m) => (solW.reduce((s2, w) => s2 + w[1] * solI(w[0], w[2] == null ? 90 : w[2], m), 0) * 24 * CLM.days[m]) / 1000);
    const balance = (Hx) => {
      const a = 1 + (STR_A.Cm * Ah) / 3.6 / Math.max(1e-6, Hx) / 15;
      const r = { Q: 0, L: 0, Gi: 0, Gs: 0, a, months: [] };
      CLM.T.forEach((Te, m) => {
        const hrs = 24 * CLM.days[m];
        const Ql = (Hx * (CLM.ti - Te) * hrs) / 1000, Qi = (qIntW * Ah * hrs) / 1000, Qs = solMonth[m];
        const g = (Qi + Qs) / Math.max(1e-6, Ql);
        const et = Ql <= 0 ? 0 : Math.abs(g - 1) < 1e-6 ? a / (a + 1) : (1 - Math.pow(g, a)) / (1 - Math.pow(g, a + 1));
        const Qm = Math.max(0, Ql - et * (Qi + Qs));
        if (Qm > 0) { r.L += Ql; r.Gi += Qi; r.Gs += Qs; }
        r.Q += Qm; r.months.push(Qm);
      });
      return r;
    };
    const B = balance(H);
    const loss = B.L, gInt = B.Gi;
    gSol = B.Gs;
    const gains = gInt + gSol;
    const util = gains > 0 ? (loss - B.Q) / gains : 0;
    const Qh = B.Q;
    const qh = Qh / Ah;
    const compact = Aenv / Math.max(1, Ah);
    // atskaitinis (norminis) pastatas: ta pati geometrija ir langai, C klasės U (3 lentelė), ΔU_tb 0,05, n50 2,0, be rekuperacijos
    const RC = STR_A.refC, rat = { walls: RC.wall / STR_A.U.wall, roof: RC.roof / STR_A.U.roof, floor: RC.floor / STR_A.U.floor, windows: RC.win / STR_A.U.win, doors: RC.door / STR_A.U.door };
    const HtrRef = Object.keys(rat).reduce((s2, k) => s2 + (el[k].ur || 0) * rat[k], 0) + el.garage.ua + (Aenv - el.garage.a) * RC.dU;
    const HRef = HtrRef + 0.34 * (qv + (RC.n50 / 20) * V);
    const BR = balance(HRef);
    // karštas vanduo: ~800 kWh žmogui
    const persons = Math.max(2, indoor(p).filter((r) => SLEEP.includes(r.type)).length + 1);
    const Qdhw = persons * 800;
    // šildymo sistema
    const heatId = N.HEATING[U.heat] ? U.heat : 'INZ-02';
    const HS = N.HEATING[heatId], F = N.FUELS[HS.fuel];
    const hp = !!HS.ambient;
    const fanW = U.recup ? (+U.fanW > 0 ? +U.fanW : STR_A.fanModel) : 0; // Wh/m³
    const aux = (fanW * qv * 8760) / 1000; // ventiliatorių elektra, kWh per metus
    const delivered = Qh / HS.eff + Qdhw / HS.effW;
    const fuel = HS.fuel === 'el' ? 0 : delivered; // dujos ar granulės, kWh
    const elec = (HS.fuel === 'el' ? delivered : 0.02 * delivered) + aux;
    const pv = (U.solar || 0) * 950;
    const pvUsed = Math.min(pv, elec);
    const renew = (hp ? Qh * (1 - 1 / HS.eff) + (HS.effW > 1 ? Qdhw * (1 - 1 / HS.effW) : 0) : 0) + (F.ren ? Qh + Qdhw : 0) + pvUsed;
    const need = Qh + Qdhw + aux;
    const renewShare = need ? Math.min(1, renew / need) : 0;
    // neatsinaujinanti pirminė energija, kWh/m² per metus (metinis saulės elektrinės balansas – kaip sąnaudose)
    const ep = ((elec - pvUsed) * N.FUELS.el.fp + fuel * F.fp) / Ah;
    const etaRec = U.recup ? eta : null;
    /* STR rodikliai C1, C2, Kers – mėnesiniu balansu: kiekvieną mėnesį saulės elektrinės gamyba (pasiskirstymas pagal 2.33–2.35 lent.,
       P kryptis, 35°) dengia to mėnesio elektrą proporcingai visiems vartotojams; faktoriai – 2.18 lentelė. */
    const lightE = STR_A.light * Ah, QhwS = STR_A.psiHw * Ah, isEl = HS.fuel === 'el';
    const fpF = isEl ? STR_A.fp.el : STR_A.fp[HS.fuel] != null ? STR_A.fp[HS.fuel] : F.fp, frF = isEl ? STR_A.fpr.el : STR_A.fpr[HS.fuel] || 0;
    const pvW = CLM.T.map((_, m) => solI(180, 35, m) * CLM.days[m]), pvWs = pvW.reduce((s2, w) => s2 + w, 0) || 1;
    const elOf = (q, e) => (isEl ? q / e : (0.02 * q) / e);
    let pHVL = 0, pW = 0, gridK = 0, pvK = 0, pvUsedM = 0;
    CLM.T.forEach((_, m) => {
      const f = CLM.days[m] / 365, pvm = (pv * pvW[m]) / pvWs;
      const eH = elOf(B.months[m], HS.eff), eW = elOf(QhwS, HS.effW) * f, eF = aux * f, eL = lightE * f, tot = eH + eW + eF + eL;
      const sh = tot > 0 ? Math.min(1, pvm / tot) : 0, fE = STR_A.fp.el * (1 - sh) + STR_A.fp.pv * sh;
      pHVL += (eH + eF + eL) * fE; pW += eW * fE; pvUsedM += tot * sh;
      gridK += (eH + eW + eF) * (1 - sh); pvK += (eH + eW + eF) * sh;
    });
    // C1 = Q_PRn(H+V+L) / Q_N.PRn(H+V+L) (2 priedo 81 p.)
    // TK-501: 81 p. (2.600)–(2.604) – santykis su norminiu pastatu galioja tik kai jis ≤ 1 (A++…B); C1 > 1 STR skaičiuoja per atskaitinį
    // pastatą (2 lentelės U_R, ηR.hs 0,80, fR.PRn.H 1,2 – 2.48 lentelė): C1 = 1 + (Q − Q_N) / (Q_R.H − Q_N.H). Programoje – tas pats santykis (prielaida – tikslinama).
    const QPRn = pHVL + (isEl ? 0 : (Qh / HS.eff) * fpF);
    const QNPRn = (BR.Q / RC.eta) * STR_A.fp.norm + lightE * STR_A.fp.el;
    const C1 = QPRn / Math.max(1e-6, QNPRn);
    const qRef = QNPRn / Ah; // norminė pirminė energija, kWh/m²
    // C2 = Q_PRn(karštas vanduo) / Q_N.PRn(karštas vanduo) (82 p., 2.132: norminė įranga η 0,90, f 1,3)
    const C2 = (pW + (isEl ? 0 : (QhwS / HS.effW) * fpF)) / ((QhwS / STR_A.hwRef.eta) * STR_A.hwRef.fp);
    // Kers (89 p., 2.613 – paveikslas; apytiksliai): atsinaujinanti / neatsinaujinanti pirminė energija šildymui, karštam vandeniui ir ventiliatoriams
    // TK-502: (2.613) vardiklis – tik šildymo ΣQ_PRn.H, vėdinimo elektros (be AEI dalies) ir vėsinimo neatsinaujinanti energija; karšto vandens
    // čia neturėtų būti, o skaitiklis mažinamas „nenaudingai“ sunaudota AEI Q_PRr(H) (2.614). Programoje vardiklyje yra ir karštas vanduo – Kers mažesnis (atsargu).
    const fuK = isEl ? 0 : Qh / HS.eff + QhwS / HS.effW;
    const ambK = hp ? Qh * (1 - 1 / HS.eff) + (HS.effW > 1 ? QhwS * (1 - 1 / HS.effW) : 0) : 0;
    const renP = ambK + gridK * STR_A.fpr.el + pvK * STR_A.fpr.pv + fuK * frF;
    const nrenP = gridK * STR_A.fp.el + pvK * STR_A.fp.pv + fuK * fpF;
    const Kers = nrenP > 1e-6 ? renP / nrenP : 99;
    const { cls, failA } = classify({ C1, C2, n50, etaRec, fanW, Kers, renewShare, Henv, HenvA });
    const blocks = [];
    if (!failA.includes('c1')) {
      const f2 = (v) => v.toFixed(2).replace('.', ',');
      if (failA.includes('c2')) blocks.push(`karštam vandeniui ruošti sunaudojama per daug neatsinaujinančios energijos: C2 = ${f2(C2)}, o A++ reikia ≤ ${f2(STR_A.C2['A++'])}` + (HS.effW < 1 && HS.fuel === 'el' ? ' (elektrinis boileris)' : HS.fuel === 'gas' ? ' (dujinis katilas)' : ''));
      if (failA.includes('aei')) blocks.push(STR_A.kersGate ? `atsinaujinančios energijos per mažai: Kers = ${f2(Math.min(Kers, 9.99))}, o A++ reikia daugiau nei 1 (atsinaujinanti pirminė energija turi viršyti neatsinaujinančią)` + (HS.fuel === 'gas' ? ' (dujinis katilas)' : hp && !(+U.solar >= 3) ? ' – padėtų ~3 kW saulės elektrinė' : '') : 'atsinaujinanti energija sudaro ne daugiau kaip 50 %' + (HS.fuel === 'gas' ? ' (dujinis katilas)' : ''));
      if (failA.includes('henv')) blocks.push(`atitvarų šilumos nuostoliai Henv = ${Math.round(Henv)} W/K viršija A++ normą ${Math.round(HenvA)} W/K (U(A++): sienos 0,11, stogas 0,10, grindys 0,12, langai 0,8, durys 1,2)`);
      if (failA.includes('fan')) blocks.push(`rekuperatoriaus ventiliatoriai naudoja ${N.fmtN(fanW, 2)} Wh/m³, o A++ leidžia ≤ 0,45`);
      if (failA.includes('n50')) blocks.push(U.recup ? `sandarumas n50 = ${N.fmtN(n50, 1)} 1/h, o A++ reikia ≤ ${N.fmtN(STR_A.n50['A++'], 1)}` : 'nėra rekuperacijos: be mechaninio vėdinimo su šilumos atgavimu laikome sandarumą n50 ≈ 1,0 1/h, o A++ reikia ≤ 0,6');
      if (failA.includes('eta')) blocks.push(`rekuperatoriaus naudingumo koeficientas ${N.fmtN(etaRec, 2)}, o A++ reikia ≥ ${N.fmtN(STR_A.etaRec['A++'], 2)}`);
    }
    const uA = STR_A.U, uOk = { wall: uWall <= uA.wall + 1e-9, roof: (rt.pitched ? Math.max(uRoof, uRoofLow) : uRoofLow) <= uA.roof + 1e-9, floor: hasBase || uFloor <= uA.floor + 1e-9 };
    // saulės elektrinė: metinis balansas per tinklą (gaminantis vartotojas); ~60 % energijos eina per tinklą už ~0,065 €/kWh
    const netElec = elec - pvUsed;
    const pvFee = pvUsed * 0.6 * 0.065;
    const Hfound = el.floor.ua + el.edge.ua;
    return {
      cls: cls[0], color: cls[2], C1, qh, qRef, QPRn, QNPRn, QhRef: BR.Q, HRef, months: B.months, aGain: B.a, lightE, pvUsedM, Qh, Qdhw, elec, fuel, pv, renewShare, ep, Ah, V, Aenv, compact,
      Htr, Hve, Hbridge, H, loss, gains, util, gSol, gInt, sol, solW, el, uWall, uRoof, uRoofLow, uFloor, fF, uBase, uBaseFloor, fBase: 0.6, fBaseFloor: 0.4, recup: !!U.recup, hp, heat: heatId, heatName: HS.short,
      found: { id: hasBase ? 'basement' : fnd, H: Hfound, kwh: kwhOf(Hfound), psi: el.edge.len ? el.edge.ua / el.edge.len : 0 },
      ins, passA: cls[0] === 'A++', blocks, C2, n50, etaRec, failA, uA, uOk, Kers, renP, nrenP, Henv, HenvA, qv, fanW, QhwS, costYear: netElec * N.FUELS.el.price + pvFee + fuel * F.price,
    };
  }

  /* ---------- Paruošto namo šiltinimas iki privalomos A++ (e1228) ---------- */
  /** Šablonui ir vedlio namui: jei vienintelė kliūtis A++ – atitvarų nuostoliai Henv > Henv(A++) (langų Uw ~1,0 vietoj normos 0,8), parenkamas mažiausias
      standartinis storesnis grindų, sienų ar abiejų šiltinimas, o kai storiai jau didžiausi – PIR (N.INSUL_TYPES). Ribos ir skaičiavimas nekeičiami;
      kviečiama tik kuriant namą (naudotojas dar nieko nepasirinko), storiai tik didinami. Grąžina true, jei šiltinimas pakeistas. */
  function fitHenv(p) {
    const ex = p.exterior || (p.exterior = {});
    const e = energy(p);
    if (!e || e.failA.length !== 1 || e.failA[0] !== 'henv') return false;
    const I = e.ins, F = N.INSUL_FLOOR.filter((t) => t > I.floor), W = N.INSUL_WALL.filter((t) => t > I.wall), T = [];
    F.forEach((t) => T.push({ insFloor: t })); W.forEach((t) => T.push({ insWall: t }));
    W.forEach((w) => F.forEach((t) => T.push({ insWall: w, insFloor: t })));
    if (I.type !== 'pir' && I.types.includes('pir')) [I.wall].concat(W).forEach((w) => [I.floor].concat(F).forEach((t) => T.push({ insType: 'pir', insWall: w, insFloor: t })));
    for (const o of T) {
      const q = Object.assign({}, p, { exterior: Object.assign({}, ex, o), _rev: (p._rev || 0) + 1 }), E = energy(q); // tik šiltinimas – kita dalis bendra, energy() projekto nekeičia
      if (E && !E.failA.length) { Object.assign(ex, o); p._rev = (p._rev || 0) + 1; return true; }
    }
    return false;
  }

  /* ---------- Patobulinimai su kainos pokyčiu ---------- */
  /** Patobulinimų kandidatai: [raktas, pavadinimas, pakeitimas(q)]. Tas pats pakeitimas taikomas ir „Taikyti“ mygtuku. */
  function improveCands(p) {
    const ex = p.exterior || {};
    const U = Object.assign({ recup: true, solar: 0, heat: 'INZ-02' }, p.utilities || {});
    const I = N.insulOf(p);
    const hasBase = p.levels.some((l) => l.idx < 0 && N.levelPolys(p, l.idx).length);
    const setU = (q, o) => { q.utilities = Object.assign({}, q.utilities, o); };
    const c = [];
    if (!U.recup) c.push(['recup', 'Įrenkite rekuperaciją', (q) => setU(q, { recup: true })]);
    if (p.openings.some((o) => o.kind === 'window' && o.frame !== 'pvcA' && o.frame !== 'woodal')) c.push(['win', 'Pakeiskite langus į A++ (PVC 82 mm)', (q) => { q.openings.forEach((o) => { if (o.kind === 'window' && o.frame !== 'woodal') o.frame = 'pvcA'; }); }]);
    if (I.wall < 30) { const t = Math.min(30, I.wall + 10); c.push(['wall', `Storesnis sienų šiltinimas: ${I.wall} → ${t} cm`, (q) => { q.exterior.insWall = t; }]); }
    if (I.roof < 40) { const t = Math.min(40, I.roof + 10); c.push(['roof', `Storesnis stogo šiltinimas: ${I.roof} → ${t} cm`, (q) => { q.exterior.insRoof = t; }]); }
    if (!hasBase && I.floor < 30) c.push(['floor', `Storesnis grindų šiltinimas: ${I.floor} → 30 cm`, (q) => { q.exterior.insFloor = 30; }]);
    if ((ex.foundation || 'PAM-01') !== 'PAM-02' && !hasBase) c.push(['found', 'Rinkitės šiltintą pamatų plokštę', (q) => { q.exterior.foundation = 'PAM-02'; }]);
    if (['SIE-01', 'SIE-03'].includes(ex.structure || 'SIE-01')) c.push(['struct', 'Sienos iš akytojo betono (šiltesnės)', (q) => { q.exterior.structure = 'SIE-02'; }]);
    const heat = N.HEATING[U.heat] ? U.heat : 'INZ-02';
    if (heat !== 'INZ-02' && heat !== 'INZ-31') c.push(['heat', `Šilumos siurblys oras–vanduo vietoj: ${N.HEATING[heat].short.toLowerCase()}`, (q) => setU(q, { heat: 'INZ-02' })]);
    if (heat !== 'INZ-31') c.push(['geo', 'Geoterminis šilumos siurblys', (q) => setU(q, { heat: 'INZ-31' })]);
    const pv = N.PV_SIZES.find((k) => k >= 3 && k > (U.solar || 0));
    if (pv) c.push(['pv', U.solar ? `Saulės elektrinė ${pv} kW ant stogo (vietoj ${U.solar} kW)` : `Pridėti ~${pv} kW saulės elektrinę`, (q) => setU(q, { solar: pv })]);
    return c;
  }

  /* ---------- Patobulinimai su kainos pokyčiu ---------- */
  function improve(p, base) {
    base = base || energy(p);
    if (!base) return [];
    const total0 = (N.Core && N.Core.derive ? N.Core.derive(p).cost : N.estimate(p)).total; // sparta: dabartinė sąmata – iš D (talpykla)
    const rank = (c) => CLASSES.findIndex((x) => x[0] === c);
    const out = improveCands(p).map(([key, name, fn]) => {
      const q = N.clone(p);
      fn(q);
      q._rev = (q._rev || 0) + 1;
      const e = energy(q);
      const cost = N.estimate(q).total - total0;
      return { key, name, cost, from: base.cls, to: e.cls, dC1: base.C1 - e.C1, dYear: base.costYear - e.costYear, gain: rank(base.cls) - rank(e.cls) };
    }).filter((x) => x.gain > 0 || x.dC1 > 0.004 || x.dYear > 30);
    out.sort((a, b) => b.gain - a.gain || (b.dYear * 10 + b.dC1 * 1e5) / Math.max(500, b.cost) - (a.dYear * 10 + a.dC1 * 1e5) / Math.max(500, a.cost));
    return out.slice(0, 4);
  }
  /** Pritaiko patobulinimą projektui (vienas atšaukimo žingsnis per app.commit). */
  function applyImprove(app, key) {
    const c = improveCands(app.p).find((x) => x[0] === key);
    if (!c || app.locked) return false;
    c[2](app.p);
    app.commit();
    if (app.toast) app.toast('Pritaikyta: ' + c[1] + '. Atšaukti – Ctrl+Z.');
    return true;
  }

  /* ---------- Pamatų ir šildymo palyginimas (eksterjero žingsniui) ---------- */
  const hasBasement = (p) => p.levels.some((l) => l.idx < 0 && N.levelPolys(p, l.idx).length);
  const variant = (p, fn) => { const q = N.clone(p); fn(q); q._rev = (q._rev || 0) + 1; return q; };
  const stageCost = (est, key) => (est.stages.find((s) => s.key === key) || {}).cost || 0;
  /** Aukščių skirtumas po namu pagal reljefą (terrain.js), cm. */
  function siteDz(p) {
    if (!N.Terrain || !N.Terrain.info) return 0;
    try {
      const I = N.Terrain.info(p);
      if (!I.rect || I.flat) return 0;
      const r = I.rect;
      const zs = [[r.x0, r.y0], [r.x1, r.y0], [r.x0, r.y1], [r.x1, r.y1], [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2]].map(([x, y]) => N.Terrain.natural(p, x, y));
      return Math.max(...zs) - Math.min(...zs);
    } catch (e) { return 0; }
  }
  const FSUIT = {
    'PAM-02': [['ok', 'Tinka lygiam sklypui'], ['mid', 'Reikia aikštelės: pylimas ar iškasa'], ['bad', 'Nerekomenduojama – dideli žemės darbai']],
    'PAM-01': [['ok', 'Tinka'], ['ok', 'Tinka – laiptuoti pamatai'], ['mid', 'Aukštas cokolis, laiptuoti pamatai']],
    'PAM-03': [['ok', 'Tinka ir silpnam gruntui'], ['ok', 'Tinka – skirtingo ilgio poliai'], ['ok', 'Tinka geriausiai']],
    basement: [['mid', 'Brangu; reikia gruntinio vandens tyrimo'], ['ok', 'Tinka – išėjimas į kiemą'], ['ok', 'Rekomenduojama – šlaitas išnaudojamas']],
  };
  function foundations(p) {
    const e0 = C.energy(p);
    if (!e0) return null;
    const HS = N.HEATING[e0.heat], F = N.FUELS[HS.fuel];
    const eurKwh = F.price / HS.eff; // šilumos kWh kaina
    const dz = siteDz(p), lvlS = dz >= 120 ? 2 : dz >= 50 ? 1 : 0;
    const base = hasBasement(p);
    const rows = Object.keys(N.FOUNDATIONS).map((id) => {
      const q = id === (p.exterior.foundation || 'PAM-01') ? p : variant(p, (x) => { x.exterior.foundation = id; });
      const e = q === p ? e0 : energy(q), est = q === p ? N.estimate(p) : N.estimate(q);
      return { id, name: N.FOUNDATIONS[id], cur: q === p, price: stageCost(est, 'found'), total: est.total, kwh: e.found.kwh, eur: e.found.kwh * eurKwh, cls: e.cls, suit: FSUIT[id][lvlS] };
    });
    // rūsys: esamas arba orientacinis (po visu pirmu aukštu)
    const A = C.areas(p).footprint, P = e0.el.edge.len, Hh = 270;
    const up = (id) => N.unitPrice(id).t;
    const H = base ? e0.found.H : P * (Hh / 100) * U_BASE * 0.6 + A * U_BASE * 0.4 + P * PSI_FOUND.basement;
    const est0 = N.estimate(p);
    rows.push({
      id: 'basement', name: base ? 'Su rūsiu (esamas)' : 'Rūsys po namu', cur: base, indicative: !base,
      price: base ? stageCost(est0, 'found') : A * 3.1 * up('PAM-04') + P * (Hh / 100) * (up('PAM-05') + up('PAM-06')) + A * up('PAM-07') + P * up('PAM-01'),
      kwh: (H * HDD * 24) / 1000, eur: ((H * HDD * 24) / 1000) * eurKwh, suit: FSUIT.basement[lvlS], extra: base ? 0 : A,
    });
    return { rows, dz, base };
  }
  function heatings(p) {
    const e0 = C.energy(p);
    if (!e0) return null;
    return Object.keys(N.HEATING).map((id) => {
      const q = id === e0.heat ? p : variant(p, (x) => { x.utilities = Object.assign({}, x.utilities, { heat: id }); });
      const e = q === p ? e0 : energy(q);
      return { id, name: N.HEATING[id].short, cur: q === p, price: stageCost(q === p ? N.estimate(p) : N.estimate(q), 'mep'), year: e.costYear, ren: e.renewShare, ep: e.ep, cls: e.cls };
    });
  }

  /* ---------- Talpykla pagal projekto versiją ---------- */
  // raktas – projekto _rev ir kainų versija (N.PRICES_REV: statybininko įkainiai keičia kainas nedidindami _rev → patobulinimų kainos)
  const memo = new WeakMap();
  const revOf = (p) => (p._rev || 0) + '|' + (N.PRICES_REV || 0);
  function cached(p, key, fn) {
    let m = memo.get(p);
    if (!m || m.rev !== revOf(p)) { m = { rev: revOf(p) }; memo.set(p, m); }
    if (!(key in m)) m[key] = fn();
    return m[key];
  }
  /** Ar talpykloje jau yra šios projekto versijos rezultatas (neskaičiuojant). */
  function ready(p, key) { const m = memo.get(p); return !!m && m.rev === revOf(p) && key in m; }
  /** Tingus radinio „fix“ / „fx“ (brangūs „kas būtų jei“ skaičiavimai): calc() kviečiamas tik perskaičius lauką, vieną kartą.
   *  Priskyrimas (f.fix = …) paverčia lauką paprastu. f._lazyReady() – ar jau galima skaityti be brangaus skaičiavimo. */
  function lazyFix(f, p, calc, fxK, need) {
    let v = null;
    const val = () => v || (v = calc());
    ['fix', 'fx'].forEach((k) => Object.defineProperty(f, k, {
      enumerable: true, configurable: true,
      get() { return val()[k]; },
      set(x) { Object.defineProperty(f, k, { value: x, writable: true, enumerable: true, configurable: true }); },
    }));
    Object.defineProperty(f, '_lazyReady', { value: () => v != null || ready(p, need || 'i'), enumerable: false, configurable: true });
    if (fxK) Object.defineProperty(f, '_fxK', { value: fxK, enumerable: false, configurable: true }); // „fx.k“, jei fx bus
  }
  /** Brangus skaičiavimas fone: po paskutinio keitimo palaukiama ~600 ms (ir naršyklės laisvo laiko), tada fn(). Tas pats raktas –
   *  ankstesnis laukiantis iškvietimas atšaukiamas (debounce). Naudojama skydeliams: „Skaičiuojama…“ → rezultatas. */
  const idleT = {};
  function later(key, fn, ms) {
    clearTimeout(idleT[key]);
    idleT[key] = setTimeout(() => {
      const go = () => { delete idleT[key]; try { fn(); } catch (e) { console.warn(e); } };
      if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 1500 }); else go();
    }, ms == null ? 600 : ms);
  }
  const C = {
    areas: (p) => cached(p, 'a', () => areas(p)),
    check: (p) => cached(p, 'c', () => check(p)),
    energy: (p) => cached(p, 'e', () => energy(p)),
    improve: (p) => cached(p, 'i', () => improve(p, C.energy(p))),
    foundations: (p) => cached(p, 'f', () => foundations(p)),
    heatings: (p) => cached(p, 'h', () => heatings(p)),
  };

  /* ---------- Normų ataskaita: visos taisyklės su būsena ---------- */
  const REFS = (() => {
    const A = 'STR 2.02.09:2005', B = 'STR 2.02.12:2026', no = (what) => `${B} – ${what} nenustato (galiojo iki 2026-12-31: `;
    // [pirmas kodas]: [iki 2026-12-31, nuo 2027-01-01]
    return {
      height: [`${A} 14 p., 4 priedas (kambariai, virtuvė, sanitariniai mazgai, koridoriai 2,5 m; techninės patalpos ir garažas 2,1 m; rūsys 2,2 m)`, `${B} 43 p. 1 lentelė (kambarys ≥ 2,5 m, pagalbinės ≥ 2,2 m)`],
      attic: [`${A} 4 priedas 3–4 eil. (pastogėje 2,3 m, po nuožulniomis lubomis 2,0 m); STR 2.02.01:2004 4.24 p. (žemiau 1,6 m – neįskaičiuojama)`, `${B} 43 p. 1 lentelė mansardai netaikoma – 2,3 m ant pusės ploto yra rekomendacija (iki 2026-12-31 – ${A} 4 priedas)`],
      area: [`${A} – mažiausių plotų nerasta; 16 ir 9 m² – rekomendacija (norma nuo 2027-01-01, ${B} 43 p.)`, `${B} 43 p. 1 lentelė (vienas kambarys ≥ 16 m², kiti ≥ 9 m²; mansardai netaikoma); virtuvei, voniai, WC – rekomendacija`],
      width: [`${A} – mažiausių pločių nerasta; 3,3 ir 2,6 m – rekomendacija (norma nuo 2027-01-01, ${B} 43 p.)`, `${B} 43 p. 1 lentelė (svetainė ≥ 3,3 m, kiti kambariai ≥ 2,6 m; mansardai netaikoma); kitoms patalpoms – rekomendacija`],
      light: [`${A} 18 p., 5 priedas (kambariai 1:6, virtuvė 1:8, per stoglangius 1:10)`, `${no('langų ir grindų ploto santykio')}${A} 5 priedas, 1:6 / 1:8 / 1:10); 1:8 – rekomendacija`],
      sun: [`${A} 19 p. (≥ 2,5 val. kovo 22 ir rugsėjo 22 d.; 4+ kambarių – 2 kambariuose)`, `${B} 36.3 p. (≥ 2 val. lygiadieniais; 4+ kambarių – 2 kambariuose; tekstas kalba apie butą, ar taikoma vienbučiui – tikslinama)`],
      kitchen: [`${A} 12.2 p.`, `${B} 42.2 p.`], bath: [`${A} 12.3–12.4 p.; antra vonia – rekomendacija`, `${B} 42.3–42.4 p.; antra vonia – rekomendacija`],
      access: [`${A} 47.7 p. (slenkstis ≤ 2,5 cm); pandusas – rekomendacija`, `${B} 70 p. → STR 2.03.01:2019 (pandusai); slenksčio ribos nėra – rekomendacija`],
      doorh: [`${A} 47.12 p. (durų anga ≥ 2,0 m); garažo vartai 2,3 m – rekomendacija (norma nuo 2027-01-01)`, `${B} 35.6 p. (bekliūtis durų aukštis ≥ 2 m), 59 p. (garažo vartai ≥ 2,3 m)`],
      winguard: [`${A} 47.2 p. (palangė < 0,9 m, iki žemės ≥ 1,5 m – aptvaras)`, `${B} 35.1 p. (palangė < 0,9 m, lauke > 1,5 m žemiau – aptvaras ≥ 0,9 m)`],
      doorw: [`${A} 47.12 p. (varčios anga ≥ 0,85 m); kambarių durims 80 cm – rekomendacija`, `${B} 35.6 p. (bekliūtis durų plotis ≥ 0,85 m); kambarių durims 80 cm – rekomendacija`],
      stairw: [`${A} 47.4 p. (vidaus laiptų pakopa ≤ 0,20 m, gylis ≥ 0,25 m), 47.6 p. (turėklas ≥ 0,9 m); 2h + b ≈ 0,60–0,65 m ir plotis – patogumo rekomendacija`, `${B} 35.3 p., 71.1 p. (laiptai ≥ 0,9 m aukščio – turėklas ≥ 0,90 m); pakopos aukščio ir gylio ribų nėra – 0,20 / 0,25 m yra rekomendacija (iki 2026-12-31 – ${A} 47.4 p.); 2h + b ≈ 0,60–0,65 m ir plotis – patogumo rekomendacija`],
      boundary: [`${A} 9 priedas (3 m; aukštesniems nei 8,5 m – +0,5 m kiekvienam metrui)`, `${B} 10 p. (3 m; aukštesniems nei 8,5 m – +0,5 m kiekvienam metrui; arčiau – su kaimyno rašytiniu sutikimu)`],
      cover: [`Detalusis planas (sklypo reglamentas); kai nenustatyta – ${A} 9 priedas (40–15 % pagal sklypo plotą; tarpinių plotų interpoliacija – tikslinama)`, `Detalusis planas (sklypo reglamentas); kai nenustatyta – ${B} 23 p., 1 priedo 1 lentelė (45–20 % pagal sklypo plotą)`],
      'reg-intens': [`Detalusis planas; senojoje redakcijoje bendra riba nerasta – 0,4 yra rekomendacija (norma nuo 2027-01-01, ${B} 1 priedo 3 p.)`, `Detalusis planas; kai nenustatyta – ${B} 1 priedo 3 p. (0,4; blokuotam namui atskirame sklype – 0,8)`],
      'reg-green': [`Detalusis planas; ${A} 9.4 p. (≥ 25 % neužstatyto ploto); Priklausomųjų želdynų normos (D1-694; punktas tikslinamas)`, `Detalusis planas; ${B} 24 p. (pagal kitus teisės aktus; procento STR nenustato); Priklausomųjų želdynų normos (D1-694; punktas tikslinamas)`],
      lux: ['STR 2.02.01:2004 215 p., 15 lentelė (svetainė 150, miegamasis ir virtuvė 100, kabinetas 300 lx), 216.1 p. (iki šviestuvo ≤ 4 m); galioja iki 2026-12-31', `STR 2.02.01:2004 215 p., 15 lentelė (150 / 100 / 300 lx), 216.1 p. galiojo iki 2026-12-31; ${B} tokios lentelės neturi – rekomendacija`],
    };
  })();
  /** Taisyklės šaltinis pagal projekto redakciją. Kur senosios redakcijos punktas nesurinktas – taip ir parašoma. */
  function refOf(rule, ed) {
    const m = REFS[rule[1][0]];
    if (m) return m[ed.old ? 0 : 1];
    return ed.old && /2\.02\.12:2026/.test(rule[2]) ? `${rule[2]}; senosios redakcijos (${ed.str}) punktas tikslinamas` : rule[2];
  }
  /** Kas skiriasi: [norma, iki 2026-12-31, nuo 2027-01-01]. */
  const ED_DIFF = [
    ['Langų ir grindų plotų santykis', 'kambariai 1:6, virtuvė 1:8, stoglangiai 1:10', 'nenustatytas; 1:8 – rekomendacija'],
    ['Insoliacija', '≥ 2,5 val.', '≥ 2 val. (vienbučiui – tikslinama)'],
    ['Kambarių plotas ir plotis', 'ribų nerasta – rekomendacija', '≥ 16 / 9 m², plotis ≥ 3,3 / 2,6 m'],
    ['Pagalbinių patalpų aukštis', 'vonia, koridorius 2,5 m; techninė, garažas 2,1 m', '2,2 m'],
    ['Vidaus laiptų pakopa', 'aukštis ≤ 0,20 m, gylis ≥ 0,25 m', 'nenustatyta – rekomendacija'],
    ['Užstatymo tankis, kai planas nenustato', '40–15 % pagal sklypą', '45–20 % pagal sklypą'],
    ['Užstatymo intensyvumas', 'riba nerasta – tikslinama', '0,4 (blokuotam namui 0,8)'],
    ['Želdynai', '≥ 25 % neužstatyto ploto', 'pagal kitus teisės aktus'],
    ['Sklypo vartai', '≥ 3,5 m', '≥ 2,4 m'],
  ];
  const has3 = (p, t) => indoor(p).some((r) => r.type === t);
  // [pavadinimas, radinių kodai, šaltinis (STR ir punktas), ar taikoma, paaiškinimas paprastai]
  const S12 = 'STR 2.02.12:2026', S09 = 'STR 2.02.09:2005', GSPR = 'Gaisrinės saugos pagrindiniai reikalavimai (PAGD 2010-12-07 Nr. 1-338)';
  const CHECKS = [
    ['Patalpų aukštis', ['height'], `${S12} 43 p. 1 lentelė (kambarys ≥ 2,5 m, pagalbinės ≥ 2,2 m); ${S09} 14 p., 4 priedas`, () => true,
      'Lubos turi būti pakankamai aukštos, kad kambaryje būtų patogu ir užtektų oro: gyvenamuosiuose kambariuose ir virtuvėje – bent 2,5 m, pagalbinėse patalpose – bent 2,2 m.'],
    ['Mansardos aukštis ir plotas žemiau 1,6 m', ['attic'], `${S09} 4 priedas 3–4 eil. (pastogėje 2,3 m, po nuožulniomis lubomis 2,0 m); STR 2.02.01:2004 4.24 p. (žemiau 1,6 m – neįskaičiuojama); 50 % ploto ≥ 2,3 m – rekomendacija`, (p) => N.topLevel(p) > 0 && isPitched(p) && !!(N.Attic && N.Attic.info(p)), // be pastogės (pilno aukščio sienos) lubos lygios – netaikoma
      'Po šlaitu lubos žemėja. Grindų dalis, virš kurios lubos žemesnės nei 1,6 m, į plotą neskaičiuojama. Kad mansardos kambaryje būtų patogu, bent pusėje jo grindų lubos turėtų būti ne žemesnės kaip 2,3 m.'],
    ['Mažiausi patalpų plotai', ['area'], `${S12} 43 p. 1 lentelė (vienas kambarys ≥ 16 m², kiti ≥ 9 m²; mansardai netaikoma); virtuvei, voniai, WC – rekomendacija`, () => true,
      'Per mažame kambaryje nebetelpa reikalingi baldai. Svetainė turi būti bent 16 m², kiti kambariai (miegamieji, kabinetai) – bent 9 m².'],
    ['Mažiausi patalpų pločiai', ['width'], `${S12} 43 p. 1 lentelė (svetainė ≥ 3,3 m, kiti kambariai ≥ 2,6 m; mansardai netaikoma); kitoms patalpoms – rekomendacija`, () => true,
      'Net didelis, bet siauras kambarys nepatogus: lova ar sofa turi tilpti skersai. Svetainė turi būti bent 3,3 m, kiti kambariai – bent 2,6 m pločio (tarp sienų).'],
    ['Natūrali šviesa (langai ≥ 1:8 grindų)', ['light'], `${S09} 18 p., 5 priedas (kambariai 1:6, virtuvė 1:8, per stoglangius 1:10; galioja iki 2026-12-31); nuo 2027 m. – ${S12} 49 p. (ISO/CIE 10916)`, () => true,
      'Kambaryje turi būti pakankamai dienos šviesos: langų plotas – bent aštuntadalis grindų ploto (per stoglangius – dešimtadalis). Skaičiuojame pagal angos dydį; tikslų įstiklintą plotą tikrina architektas.'],
    ['Insoliacija (langai į PR–PV)', ['sun'], `${S12} 36.3 p. (≥ 2 val. lygiadieniais; 4+ kambarių name – 2 kambariuose); ${S09} 19 p.`, () => true,
      'Bent į vieną gyvenamąjį kambarį (didesniame name – į du) turi patekti tiesioginė saulė. Tikriname, ar yra langų į pietryčius–pietvakarius.'],
    ['Vėdinimas be langų esančiose patalpose', ['vent'], `${S12} 27 p. → STR 2.09.02:2005; HN 42:2009`, () => true,
      'Vonioje, WC, virtuvėje ir skalbykloje susidaro drėgmė ir kvapai. Jei nėra lango, juos turi šalinti ventiliacija, pvz., rekuperatorius.'],
    ['Evakuaciniai langai miegamuosiuose', ['escape'], 'Gyvenamųjų pastatų gaisrinės saugos taisyklės (PAGD 2011-02-22 Nr. 1-64; punktas tikslinamas); evakuacinio lango matmenys – rekomendacija', (p) => indoor(p).some((r) => SLEEP.includes(r.type) && r.level >= 1),
      'Jei gaisras užtvers laiptus, iš antro aukšto miegamojo turi būti galima išlipti pro langą: atidaroma varčia bent 0,5 × 0,8 m, palangė ne aukščiau 1,2 m.'],
    ['Virtuvė', ['kitchen'], `${S12} 42.2 p.; ${S09} 12.2 p.`, () => true,
      'Gyvenamajame name turi būti virtuvė arba virtuvės zona svetainėje.'],
    ['Vonia ir jų skaičius', ['bath', 'baths'], `${S12} 42.3–42.4 p.; ${S09} 12.3–12.4 p.; antra vonia – rekomendacija`, () => true,
      'Name turi būti vonia ar dušas ir tualetas. Kai miegamųjų daug, patogu turėti antrą vonią.'],
    ['Įėjimas į namą', ['entrance'], `${S12} 34 p. (sauga ir patekimas į statinį)`, () => true,
      'Į gyvenamąją namo dalį turi vesti lauko durys.'],
    ['Įėjimo prieinamumas (slenkstis, pandusas)', ['access'], `${S12} 70 p. → STR 2.03.01:2019 (pandusai); ${S09} 47.7 p. (slenkstis ≤ 2,5 cm); rekomendacija`, () => true,
      'Aukštas cokolis reiškia laiptelius prie įėjimo. Vežimėliui ar riedančiam lagaminui patogiau, kai įėjimas žemas arba yra pandusas.'],
    ['Lauko durų aukštis ir garažo vartai', ['doorh', 'garagegate'], `${S12} 35.6 p. (bekliūtis durų aukštis ≥ 2 m); ${S12} 59 p. (garažo vartai ≥ 2,3 m); ${S09} 47.12 p.`, () => true,
      'Pro duris turi būti galima praeiti nepasilenkus – bent 2 m aukščio. Garažo vartai – bent 2,3 m pločio, kad automobilis įvažiuotų saugiai.'],
    ['Aptvarai prie žemų palangių', ['winguard'], `${S12} 35.1 p. (palangė < 0,9 m, lauke > 1,5 m žemiau – aptvaras ≥ 0,9 m); ${S09} 47.2 p.`, (p) => allLevels(p).some((li) => N.levelZ(p, li) - N.levelZ(p, 0) > R.guardDrop),
      'Antrame aukšte ar mansardoje pro žemą atidaromą langą galima iškristi. Toks langas turi turėti tvirtą aptvarą (prancūzišką balkoną) arba aukštesnę palangę.'],
    ['Durų pločiai', ['doorw'], `${S12} 35.6 p. (bekliūtis durų plotis ≥ 0,85 m); ${S09} 47.12 p.; kambarių durims 80 cm – rekomendacija`, () => true,
      'Pro siauras duris sunku įnešti baldus ir pravažiuoti vežimėliu. Lauko durų laisvas praėjimas turi būti bent 0,85 m (durys ~95–100 cm), kambarių durys – bent 80 cm.'],
    ['Garažo atskyrimas (EI 30 durys)', ['garage'], `${S12} 56–57 p. (garažas gyvenamajame pastate, vėdinimas); ${GSPR}; EI 30 durys ir REI 30 siena – Gyvenamųjų pastatų gaisrinės saugos taisyklės (PAGD 2011-02-22 Nr. 1-64; punktas tikslinamas)`, (p) => has3(p, 'garage'),
      'Garaže gali kilti gaisras, kaupiasi išmetamosios dujos. Durys į namą turi būti priešgaisrinės ir sandarios, o miegamasis neturi jungtis tiesiai su garažu.'],
    ['Laiptai tarp aukštų', ['stairs'], `${S12} 34 p. (patekimas)`, (p) => allLevels(p).length > 1,
      'Į kiekvieną aukštą turi vesti laiptai.'],
    ['Laiptų plotis ir statumas', ['stairw', 'steep', 'stairrule', 'stairspiral', 'stairrail'], `${S09} 47.4 p. (vidaus laiptų pakopa ≤ 0,20 m, gylis ≥ 0,25 m), 47.6 p. (turėklas ≥ 0,9 m); ${S12} 35.3 p., 71.1 p. (laiptai ≥ 0,9 m aukščio – turėklas ≥ 0,90 m); STR 2.02.01:2004 11 lentelė (p = 0,65 − 2h, t. y. 2h + b ≈ 0,60–0,65 m – patogumo rekomendacija); plotis ≥ 0,8–0,9 m – rekomendacija`, (p) => allLevels(p).length > 1 || p.items.some((it) => (N.ITEMS[it.cat] || {}).stairs),
      'Per statūs ar siauri laiptai pavojingi. Pakopa turi būti ne aukštesnė kaip 20 cm ir ne siauresnė kaip 25 cm, laiptai – bent 80–90 cm pločio.'],
    ['Patekimas į visas patalpas', ['door', 'reach'], `${S12} 34 p. (patekimas)`, () => true,
      'Į kiekvieną patalpą turi būti galima nueiti nuo įėjimo pro duris ar angas.'],
    ['Išėjimas į terasą ant stogo', ['roofaccess', 'teraccess'], `${S12} 34 p., 52 p.`, (p) => !!(N.ROOF_TYPES[p.roof.type] || {}).terrace || p.roof.exposed === 'terrace',
      'Į naudojamą stogo terasą turi vesti laiptai ar durys.'],
    ['Namas sklype', ['site'], `${S12} 10 p. (statoma savo sklype, ≥ 3 m iki ribos be kaimyno sutikimo); sklypo ribos – Nekilnojamojo turto kadastro duomenys`, (p) => !!p.site,
      'Namas turi visas tilpti savo sklype.'],
    ['Atstumas iki sklypo ribos pagal aukštį', ['boundary'], `${S12} 10 p. (3 m; aukštesniems nei 8,5 m – +0,5 m kiekvienam metrui); STR 1.05.01:2017`, (p) => !!p.site,
      'Arčiau nei 3 m nuo kaimyno sklypo ribos statyti galima tik su jo raštišku sutikimu; aukštesniam nei 8,5 m namui atstumas didėja.'],
    ['Priešgaisriniai atstumai iki kaimynų', ['fire'], `${GSPR} 92 p., 6 lentelė (6–15 m pagal atsparumo ugniai laipsnį); 93.2–93.3 p. (vienbučiams viename sklype nenormuojama; skirtinguose – galima neišlaikyti, jei neviršijamas gaisrinio skyriaus plotas)`, (p) => !!p.site,
      'Kad gaisras neperšoktų į kaimyno namą, tarp namų turi būti pakankamas atstumas arba priešgaisrinė siena.'],
    ['Namo aukštis (≤ 8,5 m)', ['height8'], `Detalusis planas; ${S12} 10 p.`, (p) => regNum(regOf(p).hRidge) == null,
      'Daugelis detaliųjų planų leidžia individualų namą iki 8,5 m aukščio. Savo sklypo ribą rasite sklypo reglamente.'],
    ['Užstatymo tankis', ['cover'], `Detalusis planas (sklypo reglamentas); kai nenustatyta – ${S12} 23 p., 1 priedo 1 lentelė (vienbutis, dvibutis: 45–20 % pagal sklypo plotą)`, () => true,
      'Užstatymo tankis – kokią sklypo dalį užima namas (užstatymo plotas / sklypo plotas). Ribą nustato detalusis planas; jei nenustatyta, taikoma STR lentelė pagal sklypo dydį.'],
    ['Užstatymo intensyvumas', ['reg-intens'], `Detalusis planas; kai nenustatyta – ${S12} 1 priedo 3 p. (0,4; blokuotam namui atskirame sklype – 0,8); sąvoka – Teritorijų planavimo įstatymas (punktas tikslinamas)`, () => true,
      'Užstatymo intensyvumas – visų antžeminių aukštų bendrasis plotas, padalytas iš sklypo ploto. Jis riboja, kiek kvadratinių metrų galima pastatyti sklype.'],
    ['Aukštis pagal sklypo reglamentą', ['reg-height'], 'Detalusis planas ar specialieji architektūros reikalavimai; aukštis matuojamas nuo žemiausios žemės prie namo iki kraigo ar karnizo (prielaida – tikslinama)', (p) => regNum(regOf(p).hRidge) != null || regNum(regOf(p).hEave) != null,
      'Detalusis planas dažnai riboja namo aukštį iki kraigo ir (ar) iki karnizo. Aukštį skaičiuojame iš modelio: nuo žemiausios žemės prie namo iki aukščiausio stogo taško ir karnizo.'],
    ['Aukštų skaičius', ['reg-floors'], 'Detalusis planas; aukštų skaičiavimas (mansarda laikoma aukštu) – prielaida, tikslinama', (p) => regNum(regOf(p).floors) != null,
      'Reglamentas gali riboti aukštų skaičių. Skaičiuojame antžeminius aukštus su patalpomis, įskaitant mansardą; rūsys neįskaičiuojamas.'],
    ['Atstumas iki ribų pagal reglamentą', ['reg-dist'], `Detalusis planas; bendroji norma – ${S12} 10 p. (3 m)`, (p) => regNum(regOf(p).dist) != null,
      'Detalusis planas gali nustatyti didesnį atstumą iki sklypo ribų nei bendrieji 3 m. Tikriname atstumą nuo sienų iki kiekvienos sklypo kraštinės atskirai.'],
    ['Statybos linija', ['reg-line'], 'Detalusis planas (užstatymo linija nuo gatvės); STR 1.04.04:2017 – projektas atitinka TPD sprendinius (punktas tikslinamas)', (p) => regNum(regOf(p).line) != null,
      'Statybos linija – riba nuo gatvės, kurios namas negali peržengti. Jei linija privaloma, gatvės fasadas turi stovėti ant jos.'],
    ['Stogo nuolydis pagal reglamentą', ['reg-pitch'], 'Detalusis planas ar specialieji architektūros reikalavimai (leistinas stogo nuolydžio intervalas; punktas tikslinamas)', (p) => regNum(regOf(p).pitchMin) != null || regNum(regOf(p).pitchMax) != null,
      'Detalusis planas gali nustatyti leistiną stogo nuolydį, pvz., 30–45°. Jei nuolydis už ribų, mygtukas „Pataisyti“ jį pakeičia į artimiausią leistiną.'],
    ['Priklausomieji želdynai', ['reg-green'], `Detalusis planas; Priklausomųjų želdynų normos (aplinkos ministro 2007-12-21 įsakymas Nr. D1-694; punktas tikslinamas); ${S12} 24 p.`, (p) => regNum(regOf(p).green) != null,
      'Dalis sklypo turi likti žalia. Želdynai = sklypas − namo užstatymas − kietosios dangos (terasos, trinkelės, įvažiavimas, žvyras, baseinas).'],
    ['Dirbtinė apšvieta', ['lux'], 'STR 2.02.01:2004 215 p., 15 lentelė (svetainė 150, miegamasis ir virtuvė 100, kabinetas 300 lx), 216.1 p. (iki šviestuvo ≤ 4 m); galioja iki 2026-12-31 – STR 2.02.12:2026 tokios lentelės neturi, nuo 2027 m. – rekomendacija', () => true,
      'Kad būtų patogu ir saugu, kiekviena patalpa turi būti pakankamai apšviesta: svetainėje bent 150 lx, miegamajame ir virtuvėje – 100 lx, darbo kambaryje – 300 lx, o iki artimiausio šviestuvo – ne daugiau kaip 4 m.'],
    ['Energinė klasė A++', ['energy'], `${S12} 40 p. → STR 2.01.02:2016 21 p. (nauji namai – A++); 15.1 p. (C1 < 0,30, C2 ≤ 0,70), 10 lentelė (n50 ≤ 0,6), 1 lentelės 7.3 p. (rekuperatorius ≥ 0,80), 2 priedo 89 p. (didžioji energijos dalis – atsinaujinanti)`, () => true,
      'Nauji namai turi būti A++ klasės: gerai apšiltinti, sandarūs ir didelę energijos dalį gauti iš atsinaujinančių šaltinių (šilumos siurblio, saulės).'],
    ['Katilinė (dujos ar granulės)', ['boiler'], `${S12} 38 p. → Dujų sistemų pastatuose įrengimo taisyklės; granulėms – gaisrinės saugos reikalavimai (punktas tikslinamas)`, (p) => ['INZ-22', 'INZ-33'].includes((p.utilities || {}).heat),
      'Dujiniam ar granulių katilui reikia pakankamai erdvios patalpos prie išorinės sienos – orui įtekėti ir dūmtraukiui.'],
    ['Dūmtraukis ir kuras', ['chimney'], `${GSPR} 38.3 p. (židiniai, krosnys, jų dūmtraukiai ir šildymo prietaisai neturi kelti gaisro pavojaus); išsamiau – Bendrosios gaisrinės saugos taisyklės`, (p) => ['INZ-22', 'INZ-33'].includes((p.utilities || {}).heat),
      'Katilui reikia tinkamo dūmtraukio, o granulėms – vietos kurui laikyti.'],
    ['Konstrukcijos – patikrinti konstruktoriui', ['str-lintel', 'str-span', 'str-offset', 'str-beam', 'str-thick', 'str-nosupport', 'str-dir', 'str-rafter', 'str-col', 'str-bigopen'], 'STR 2.01.01(1):2005 (mechaninis atsparumas ir pastovumas) → LST EN 1992-1-1, LST EN 1995-1-1, LST EN 1996-1-1, LST EN 845-2, LST EN 1168; ribos – data/rules/structure (prielaida, tikslinama)', () => true,
      'Paprasta patikra, ne skaičiavimas: ar sąramos turi pakankamai atramos, ar perdangos tarpatramis neviršija tipinio jos tipui ir storiui, ar viršutinė laikanti siena remiasi į apatinę ir ar vamzdžiai nekerta sijų ar sąramų. Kiekvieną radinį turi įvertinti konstruktorius.'],
    ['Vamzdžiai ir ortakiai per sijas ir sąramas', ['str-mep'], 'STR 2.01.01(1):2005 (mechaninis atsparumas ir pastovumas) → LST EN 1995-1-1 (medinių sijų susilpninimas), LST EN 845-2 (sąramos); ribos – data/rules/structure (prielaida, tikslinama)', () => true,
      'Vamzdis ar ortakis, prakirstas per medinę siją ar sąramą, ją susilpnina. Tikriname inžinerinių tinklų trasas, kai inžineriniai planai sugeneruoti; kiekvieną susikirtimą turi įvertinti konstruktorius.'],
    ['Dūmų detektoriai', ['smoke'], 'Gaisro aptikimo ir signalizavimo sistemų projektavimo ir įrengimo taisyklės (PAGD, Nr. 1-66) 30 p. (autonominiai dūmų signalizatoriai), 52 p. (visose patalpose, kuriose miegama, ir patalpose prieš jas), 53–54 p. (vienas – iki 60 m²; lubų viduryje, ≥ 20 cm nuo sienų), 58 p. (keisti ne rečiau kaip kas 10 metų); patikrinti galiojančią redakciją e-tar.lt', () => true,
      'Dūmų detektorius pažadina, kai kyla gaisras. Jo reikia kiekviename miegamajame ir koridoriuje prieš miegamuosius, o aukšte be miegamųjų – bent vieno.'],
  ];
  const ST = { klaida: 'Klaida', 'įspėjimas': 'Įspėjimas', patarimas: 'Patarimas' };
  /* ---------- N1: trys taisyklės būsenos – atitinka / neatitinka / nepatikrinta (+ netaikoma, kai taisyklė šiam namui negalioja) ----------
     „Atitinka“ – tik kai yra ką tikrinti (įrodymas: kiek elementų patikrinta) ir tam reikalingi duomenys yra.
     Tuščia aibė (nėra langų, kambarių, durų, inžinerinių planų, sklypo duomenų) – „Nepatikrinta“ su priežastimi „trūksta duomenų: …“. */
  const STATE = { atitinka: 'Atitinka', neatitinka: 'Neatitinka', nepatikrinta: 'Nepatikrinta', netaikoma: 'Netaikoma' };
  const MISS = 'trūksta duomenų: ';
  const SITE_DEF = { w: 3000, d: 2400 }; // numatytasis sklypas (model.js newProject) – ne naudotojo duomenys
  /** Ar sklypo duomenys įvesti (ne numatytasis 30 × 24 m stačiakampis): laisvos formos riba, kitas dydis, reglamentas ar matavimai.
   *  Schema 2: sklypo duomenys įvesti (N.Core.migrate.siteEntered – ta pati taisyklė, iš kurios migrate nustato p.site.confirmed)
   *  arba autorius patvirtino numatytąjį sklypą („Numatytasis tinka“: confirmed true, confirmedBy 'user'). Migracijos nustatytas
   *  confirmed: true be confirmedBy reiškia „duomenys buvo įvesti“ – grąžinus sklypą į numatytąjį jis nebegalioja. */
  function siteKnown(p) {
    const S = p.site;
    if (!S) return false;
    if (S.confirmed === true && S.confirmedBy === 'user') return true;
    if (N.Core && N.Core.migrate && N.Core.migrate.siteEntered) return N.Core.migrate.siteEntered(p);
    if (N.siteIsPoly && N.siteIsPoly(p)) return true;
    if (+S.w !== SITE_DEF.w || +S.d !== SITE_DEF.d) return true;
    if (Array.isArray(S.points) && S.points.length) return true;
    return Object.values(regOf(p)).some((v) => regNum(v) != null);
  }
  const SITE_MISS = 'sklypo dydis ir ribos neįvesti (naudojamas numatytasis 30 × 24 m sklypas)';
  const NORTH_MISS = 'nenurodyta šiaurės kryptis';
  /** „Nepatikrinta“ eilutės veiksmai (schema 2): trūkstama šiaurė – „Nurodyti šiaurę“ (atidaro lauką) / „Šiaurė – plano viršus“;
   *  sklypo duomenys – „Patvirtinti sklypą“ (atidaro sklypo matmenis) / „Numatytasis tinka“ (p.site.confirmed = true). */
  function uncAct(c, shown) {
    const r = String(c.reason || ''), k = r.includes(NORTH_MISS) ? 'north' : r.includes(SITE_MISS) ? 'site' : null;
    if (!k || (shown && shown.has(k))) return '';
    if (shown) shown.add(k);
    const btn = (k, t, title) => `<button class="btn sm" data-ngo="${k}"${title ? ` title="${esc(tr(title))}"` : ''}>${esc(tr(t))}</button>`;
    if (r.includes(NORTH_MISS)) return `<div class="row">${btn('north', 'Nurodyti šiaurę')}${btn('north0', 'Šiaurė – plano viršus', 'Šiaurės kryptis 0° – plano viršus')}</div>`;
    if (r.includes(SITE_MISS)) return `<div class="row">${btn('site', 'Patvirtinti sklypą')}${btn('site-ok', 'Numatytasis tinka', 'Sklypas 30 × 24 m atitinka tikrąjį – patvirtinti')}</div>`;
    return '';
  }
  /** Taisyklių kontekstas: patalpos, angos, durys (vieną kartą kiekvienai projekto versijai). */
  function ruleCtx(p) {
    return cached(p, 'rx', () => {
      const rooms = indoor(p), levels = allLevels(p), top = N.topLevel(p);
      const ops = levels.flatMap((li) => levelOpenings(p, li));
      const extDoors = ops.filter((x) => x.o.kind === 'door' && x.ext && x.rooms[0] && (N.DOOR_TYPES[x.o.type] || {}).style !== 'garage');
      const mainDoor = extDoors.find((x) => x.rooms[0].level >= 0 && x.rooms[0].type !== 'garage');
      const stairs = p.items.filter((it) => (N.ITEMS[it.cat] || {}).stairs);
      return { rooms, levels, top, ops, extDoors, mainDoor, stairs };
    });
  }
  /** n > 0 – patikrinta n elementų (įrodymas); n = 0 – nepatikrinta su priežastimi ({miss}); {na} – netaikoma su priežastimi. */
  const E = (n, what, miss) => (n > 0 ? { n, what } : { miss });
  // Kiekvienos taisyklės (pagal pirmą kodą) įrodymas arba trūkstami duomenys: (p, x – ruleCtx, items – radiniai, list – visi radiniai)
  const EV = {
    height: (p, x) => E(x.rooms.length, 'patalpos', 'nėra patalpų'),
    attic: (p, x) => E(x.rooms.filter((r) => r.level === x.top).length, 'mansardos patalpos', 'mansardoje nėra patalpų'),
    area: (p, x) => E(x.rooms.filter((r) => R.minArea[r.type]).length, 'patalpos su mažiausio ploto riba', 'nėra patalpų, kurioms nustatytas mažiausias plotas'),
    width: (p, x) => E(x.rooms.filter((r) => R.minWidth[r.type]).length, 'patalpos su mažiausio pločio riba', 'nėra patalpų, kurioms nustatytas mažiausias plotis'),
    light: (p, x) => E(x.rooms.filter((r) => LIGHT.includes(r.type) && netArea(p, r) > 2).length, 'gyvenamieji kambariai ir virtuvė', 'nėra gyvenamųjų kambarių ar virtuvės'),
    sun: (p, x) => {
      const n = x.rooms.filter((r) => ['living', 'dining', 'bedroom', 'kids'].includes(r.type) && r.level >= 0).length;
      if (!n) return { miss: 'nėra gyvenamųjų kambarių ar miegamųjų' };
      const north = p.site && p.site.north;
      if (north == null || north === '' || !isFinite(+north)) return { miss: 'nenurodyta šiaurės kryptis (laikoma, kad šiaurė – plano viršus)' };
      return E(n, 'gyvenamieji kambariai ir miegamieji');
    },
    vent: (p, x) => E(x.rooms.filter((r) => (N.ROOM_TYPES[r.type] || {}).wet || r.type === 'kitchen').length, 'drėgnos patalpos', 'nėra drėgnų patalpų (vonios, WC, virtuvės, skalbyklos)'),
    escape: (p, x) => E(x.rooms.filter((r) => SLEEP.includes(r.type) && r.level >= 1).length, 'miegamieji aukštesniuose aukštuose', 'nėra miegamųjų aukštesniuose aukštuose'),
    kitchen: (p, x) => E(x.rooms.length, 'patalpos', 'nėra patalpų'),
    bath: (p, x) => E(x.rooms.length, 'patalpos', 'nėra patalpų'),
    entrance: (p, x) => E(x.rooms.length, 'patalpos', 'nėra patalpų'),
    access: (p, x) => E(x.mainDoor ? 1 : 0, 'įėjimo durys', 'nėra įėjimo durų – slenksčio aukščio nustatyti negalima'),
    doorh: (p, x) => E(x.ops.filter((o) => o.o.kind === 'door' && o.ext && o.rooms[0]).length, 'lauko durys ir vartai', 'nėra lauko durų'),
    // draudžianti taisyklė (žema palangė be aptvaro): kai sienose langų nėra, pavojaus nėra – netaikoma (ne „atitinka“)
    winguard: (p, x) => { const n = x.ops.filter((o) => o.o.kind === 'window' && o.ext && N.levelZ(p, o.o.level) - N.levelZ(p, 0) > R.guardDrop).length; return n ? E(n, 'langai aukštesniuose aukštuose') : { na: 'aukštesniuose aukštuose sienose langų nėra' }; },
    doorw: (p, x) => E(x.ops.filter((o) => o.o.kind === 'door').length, 'durys', 'nėra durų'),
    garage: (p, x) => E(x.rooms.filter((r) => r.type === 'garage').length, 'garažai'),
    stairs: (p, x) => E(Math.max(0, x.levels.length - 1), 'aukštų poros', 'vienas aukštas'),
    stairw: (p, x) => E(x.stairs.length, 'laiptai', 'nėra laiptų – jų geometrijos patikrinti negalima'),
    door: (p, x, items, list) => (!list.some((f) => f.code === 'entrance') ? E(x.rooms.length, 'patalpos', 'nėra patalpų') : { miss: 'nėra įėjimo į namą – pasiekiamumo nuo įėjimo patikrinti negalima' }),
    roofaccess: () => E(1, 'stogo terasa'),
    site: (p) => (siteKnown(p) ? E(1, 'sklypas') : { miss: SITE_MISS }),
    boundary: (p, x, items, list) => (!siteKnown(p) ? { miss: SITE_MISS } : list.some((f) => f.code === 'site') ? { miss: 'namas netelpa sklype – atstumo iki ribos nustatyti negalima' } : E(1, 'sklypo ribos')),
    fire: (p) => (!siteKnown(p) ? { miss: SITE_MISS } : !p.site.neighbors ? { miss: 'kaimynų namų padėtis nenurodyta (įjunkite kaimyninius namus sklype)' } : E(1, 'kaimynų namai')),
    height8: (p, x, items) => (items.length ? { miss: 'namas aukštesnis nei 8,5 m, o sklypo reglamento aukščio riba neįvesta' } : E(1, 'namo aukštis')),
    cover: (p) => (!siteKnown(p) ? { miss: SITE_MISS } : E(siteReg(p).foot > 0 ? 1 : 0, 'užstatymo plotas', 'užstatymo plotas lygus nuliui')),
    'reg-intens': (p) => (!siteKnown(p) ? { miss: SITE_MISS } : E(siteReg(p).gfa > 0 ? 1 : 0, 'antžeminių aukštų plotas', 'antžeminių aukštų plotas lygus nuliui')),
    lux: (p, x, items, list) => (!(p.eng && p.eng.v) ? { miss: 'nesugeneruoti inžineriniai planai (šviestuvai)' } : list.miss && list.miss.lux ? { miss: list.miss.lux } : E(list.miss ? list.miss.luxN || 0 : 0, 'patalpos su apšvietos skaičiavimu', 'apšvietos skaičiavimas negrąžino patalpų')),
    energy: (p) => {
      const e = C.energy(p);
      if (!e) return { miss: 'šildomas plotas per mažas arba nėra antžeminių aukštų' };
      const ex = p.exterior || {}, U = p.utilities || {}, bad = [];
      if (ex.structure && !U_WALL[ex.structure]) bad.push('sienų konstrukcija ' + ex.structure);
      if (ex.foundation && !U_FLOOR[ex.foundation]) bad.push('pamatai ' + ex.foundation);
      if (ex.facade && !N.MAT[ex.facade]) bad.push('fasado apdaila ' + ex.facade);
      if (!N.ROOF_TYPES[(p.roof || {}).type]) bad.push('stogo tipas ' + (p.roof || {}).type);
      if (U.heat && !N.HEATING[U.heat]) bad.push('šildymo būdas ' + U.heat);
      return bad.length ? { miss: 'nežinoma medžiaga ar sistema (U ir energija skaičiuota pagal numatytąją): ' + bad.join(', ') } : E(1, 'energijos balansas');
    },
    'reg-height': () => E(1, 'reglamento aukščio riba'), 'reg-floors': () => E(1, 'reglamento aukštų riba'), 'reg-dist': () => E(1, 'reglamento atstumas iki ribų'),
    'reg-line': () => E(1, 'statybos linija'), 'reg-pitch': () => E(1, 'reglamento nuolydžio ribos'), 'reg-green': () => E(1, 'reglamento želdynų dalis'),
    boiler: () => E(1, 'katilinė'),
    chimney: () => ({ miss: 'dūmtraukio vieta, aukštis virš kraigo ir kuro sandėlis modelyje nebraižomi – tikrina projektuotojas' }),
    'str-lintel': (p, x, items, list) => {
      if (list.miss && list.miss.struct) return { miss: list.miss.struct };
      if (!N.STRUCT_RULES) return { miss: 'nėra konstrukcijų ribų lentelės (data/rules/structure)' };
      const st = (p.exterior || {}).slabType, CS = N.Core && N.Core.Structure;
      if (st && CS && CS.slabRow && !CS.slabRow(st, 1000)) return { miss: 'perdangos tipui ' + st + ' nėra tarpatramių lentelės' };
      return E(x.levels.length, 'aukštai', 'nėra aukštų su patalpomis');
    },
    'str-mep': (p, x, items, list) => (list.miss && list.miss.struct ? { miss: list.miss.struct } : !(p.eng && p.eng.v) ? { miss: 'nesugeneruoti inžineriniai planai (vamzdžių ir ortakių trasos)' } : E(1, 'inžinerinių tinklų trasos')),
    smoke: (p, x) => E(x.levels.length, 'aukštai', 'nėra aukštų su patalpomis'),
  };
  // Radiniai „patarimas“ paprastai reiškia rekomendaciją (taisyklė atitinka); šioms taisyklėms patarimas – privalomo reikalavimo neatitiktis
  const ADVICE_FAILS = ['garage']; // durys iš garažo be EI 30 (priešgaisrinės taisyklės)
  /** Vienos taisyklės būsena: { state, reason, basis }. */
  function ruleState(p, rule, items, list, x) {
    const [, codes, , applies] = rule;
    if (!x.rooms.length) return { state: 'nepatikrinta', reason: MISS + 'projekte nėra patalpų' };
    if (items.some((f) => f.severity === 'klaida' || f.severity === 'įspėjimas')) return { state: 'neatitinka' };
    if (items.length && codes.some((k) => ADVICE_FAILS.includes(k))) return { state: 'neatitinka' };
    if (!items.length && !applies(p)) return { state: 'netaikoma' };
    // TIKSLUMAS (T67): radiniai su unverified (pvz. str-dir – perdangos klojimo kryptis nenurodyta) – sąlyga nepatikrinta, ne „Atitinka“
    const unv = items.filter((f) => f.unverified);
    if (unv.length) return { state: 'nepatikrinta', reason: MISS + unv.map((f) => f.title || f.text || f.code).join('; ') };
    const ev = EV[codes[0]];
    let r = { n: 1, what: 'taisyklė' };
    if (ev) { try { r = ev(p, x, items, list) || r; } catch (e) { r = { miss: 'patikra nepavyko (' + (e && e.message ? e.message : 'klaida') + ')' }; } }
    if (r.miss != null) return { state: 'nepatikrinta', reason: MISS + r.miss };
    if (r.na != null) return { state: 'netaikoma', reason: r.na };
    return { state: 'atitinka', basis: r.what ? r.what + ': ' + r.n : '' };
  }
  /** Rodomas būsenos tekstas: „Neatitinka – klaida“, „Atitinka – su patarimu“, „Nepatikrinta“, „Netaikoma“. */
  function stateLabel(c) {
    if (c.state === 'neatitinka') return tr('Neatitinka') + ' – ' + tr((ST[c.sev] || 'Klaida').toLowerCase());
    if (c.state === 'atitinka' && c.items.length) return tr('Atitinka') + ' – ' + tr('su patarimu');
    return tr(STATE[c.state]);
  }
  /** [{name, ref, plain, codes, sev, state (atitinka | neatitinka | nepatikrinta | netaikoma), reason, basis, status, label, items}]
      status – suderinamumui: neatitinka → „Klaida“ / „Įspėjimas“ / „Patarimas“, kitaip – STATE tekstas. */
  function checklist(p) { return cached(p, 'cl' + (N.LANG || ''), () => checklist0(p)); }
  function checklist0(p) {
    const list = C.check(p), x = ruleCtx(p);
    const ord = ['klaida', 'įspėjimas', 'patarimas'];
    return CHECKS.map((rule) => {
      const [name, codes, , , plain] = rule, ref = refOf(rule, edition(p));
      const items = list.filter((f) => codes.includes(f.code));
      const sev = ord.find((s) => items.some((f) => f.severity === s)) || null;
      const st = ruleState(p, rule, items, list, x);
      const six = codes[0] === 'light' && edition(p).old; // senoji redakcija: kambariams 1:6
      const c = { name: six ? tr(name).replace('1:8', '1:6') : tr(name), ref, plain: six ? tr('Kambaryje turi būti pakankamai dienos šviesos: langų plotas – bent šeštadalis grindų ploto (virtuvėje – aštuntadalis, per stoglangius – dešimtadalis).') : tr(plain), codes, sev, state: st.state, reason: st.reason || '', basis: st.basis || '', items };
      c.status = st.state === 'neatitinka' ? ST[sev] : STATE[st.state];
      c.label = stateLabel(c);
      return c;
    });
  }
  /** Taisyklių suvestinė: { atitinka, neatitinka, nepatikrinta, netaikoma, taikoma (= pirmų trijų suma), viso }. */
  function stateCounts(cl) {
    const c = { atitinka: 0, neatitinka: 0, nepatikrinta: 0, netaikoma: 0 };
    cl.forEach((r) => { c[r.state]++; });
    c.taikoma = c.atitinka + c.neatitinka + c.nepatikrinta;
    c.viso = cl.length;
    return c;
  }
  const stateSumTxt = (k) => `${tr('Taikoma')} ${k.taikoma} ${N.plural(k.taikoma, 'taisyklė', 'taisyklės', 'taisyklių')}: ${tr('atitinka')} ${k.atitinka}, ${tr('neatitinka')} ${k.neatitinka}, ${tr('nepatikrinta')} ${k.nepatikrinta}` + (k.netaikoma ? `; ${tr('netaikoma')} ${k.netaikoma}` : '');
  const csvCell = (v) => { const t = String(v == null ? '' : v); return /[;"\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  function reportCSV(p) {
    const rows = [['Normų ataskaita', p.name || ''], ['Data', new Date().toLocaleDateString('lt-LT')], ['Pastaba', 'Supaprastinta patikra pagal STR, ne oficiali ekspertizė'], ['Normų redakcija', edition(p).text], [],
      ['Nr.', 'Taisyklė', 'Nuoroda', 'Paaiškinimas', 'Būsena', 'Pastabos', 'Ką daryti']];
    const cl = checklist(p);
    cl.forEach((c, i) => rows.push([i + 1, c.name, c.ref, c.plain, c.label, [c.reason, ...c.items.map((f) => f.title + ': ' + f.text)].filter(Boolean).join(' | '), c.items.map((f) => f.fix).join(' | ')]));
    rows.push([], ['Suvestinė', stateSumTxt(stateCounts(cl))]);
    return '﻿' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n');
  }
  function reportHTML(p) {
    const A = C.areas(p), e = C.energy(p), cl = checklist(p);
    const col = { neatitinka: '#c62828', atitinka: '#1b8a3a', nepatikrinta: '#6a4bc4', netaikoma: '#9aa0a8' };
    const k = stateCounts(cl);
    let h = `<!DOCTYPE html><html lang="lt"><head><meta charset="utf-8"><title>Normų ataskaita – ${esc(p.name || '')}</title><style>
      body{font:13px/1.45 system-ui,sans-serif;color:#111317;margin:28px}h1{font-size:20px;margin:0 0 4px}p.m{color:#5d6573;margin:0 0 14px}
      table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #dfe2e6;padding:6px 6px;text-align:left;vertical-align:top}th{font-weight:600;font-size:12px;color:#5d6573}
      td b{white-space:nowrap}small{display:block;color:#5d6573}.k{display:flex;gap:18px;margin:10px 0 16px}.k div{border:1px solid #dfe2e6;border-radius:8px;padding:8px 12px}.k b{display:block;font-size:16px}
      @media print{body{margin:12mm}button{display:none}}</style></head><body>
      <button onclick="print()" style="float:right;padding:8px 14px">Spausdinti</button><h1>Normų ataskaita</h1>
      <p class="m">${esc(p.name || 'Projektas')} · ${new Date().toLocaleDateString('lt-LT')} · Supaprastinta patikra pagal Lietuvos statybos techninius reglamentus. Tai ne oficiali ekspertizė – projektą tikrina architektas.<br><b>${esc(edition(p).text)}</b></p>
      <div class="k"><div><b>${f1(A.naud)} m²</b>naudingasis plotas</div><div><b>${f1(A.bend)} m²</b>bendrasis plotas</div><div><b>${f1(A.gross)} m²</b>statybinis plotas</div>${e ? `<div><b>${e.cls}</b>energinė klasė</div>` : ''}<div><b>${k.atitinka} / ${k.taikoma}</b>taisyklių atitinka</div><div><b>${k.neatitinka}</b>neatitinka</div><div><b>${k.nepatikrinta}</b>nepatikrinta</div></div><p class="m" data-nstate="${k.taikoma}">${esc(stateSumTxt(k))}. „Nepatikrinta“ – trūksta duomenų, todėl taisyklė nelaikoma atitinkančia.</p>
      <table><tr><th>Nr.</th><th>Taisyklė</th><th>Būsena</th><th>Pastabos ir ką daryti</th></tr>`;
    cl.forEach((c, i) => {
      h += `<tr><td>${i + 1}</td><td>${esc(c.name)}<small>${esc(c.plain)}</small><small><i>${esc(c.ref)}</i></small></td><td><b style="color:${col[c.state]}" data-state="${c.state}">${esc(c.label)}</b></td><td>${c.reason ? `<div><b>${esc(c.reason)}</b></div>` : ''}${c.items.map((f) => `<div><b>${esc(f.title)}</b> – ${esc(f.text)}<small>${esc(f.fix)}</small></div>`).join('') || (c.state === 'atitinka' ? 'Pažeidimų nerasta' + (c.basis ? ' (patikrinta – ' + esc(c.basis) + ')' : '') + '.' : '')}</td></tr>`;
    });
    return h + '</table></body></html>';
  }
  function download(name, text, type) {
    const blob = new Blob([text], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  const fileBase = (p) => 'normu-ataskaita-' + String(p.name || 'projektas').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  /* ---------- Taisyklių paaiškinimai ir „Pataisyti“ ---------- */
  // Kiekvienai taisyklei: paprastas paaiškinimas ir šaltinis (STR numeris ir punktas). STR 2.02.09:2005 galioja iki 2026-12-31,
  // nuo 2027-01-01 – STR 2.02.12:2026 „Pastatai“ (TAR 2026-07-08, Nr. 2026-11645). „Patikrinti“ – punkto nepavyko patvirtinti.
  /** Laisvas angos plotis sienoje (cm), išlaikant centrą: iki sienos galų ir kitų angų po 20 cm. */
  function freeWidth(p, o) {
    const x = N.levelGeom(p, o.level).openings.find((y) => y.o.id === o.id);
    if (!x || !x.wall) return o.w;
    const len = G.dist(x.wall.a, x.wall.b);
    let lo = 20, hi = len - 20;
    N.levelGeom(p, o.level).openings.forEach((y) => {
      if (y.wall !== x.wall || y.o.id === o.id) return;
      if (y.along < x.along) lo = Math.max(lo, y.along + y.o.w / 2 + 20); else hi = Math.min(hi, y.along - y.o.w / 2 - 20);
    });
    return Math.max(o.w, Math.floor((2 * Math.min(x.along - lo, hi - x.along)) / 5) * 5);
  }
  const opById = (p, id) => p.openings.find((o) => o.id === id);
  /** Langų padidinimo planas: [{o, w, h}] iki reikiamo ploto m2 arba null, jei neįmanoma. */
  function lightPlan(p, roomId, m2) {
    const r = p.rooms.find((q) => q.id === roomId);
    if (!r) return null;
    const L = lvl(p, r.level);
    const wins = roomOpenings(p, r).filter((x) => x.o.kind === 'window' && x.ext);
    let have = wins.reduce((s, x) => s + x.o.w * x.o.h, 0);
    const need = m2 * 1e4, plan = [];
    for (const x of wins.filter((y) => !y.roof).sort((a, b) => b.o.w * b.o.h - a.o.w * a.o.h)) {
      if (have >= need) break;
      const o = x.o, mw = Math.min(freeWidth(p, o), 300), mh = Math.max(o.h, L.height - (o.sill || 0) - 20);
      let w = o.w, h = o.h;
      const rest = need - have + o.w * o.h;
      w = Math.min(mw, Math.max(w, Math.ceil(rest / h / 10) * 10));
      if (w * h < rest) h = Math.min(mh, Math.max(h, Math.ceil(rest / w / 10) * 10));
      have += w * h - o.w * o.h;
      if (w !== o.w || h !== o.h) plan.push({ o, w, h });
    }
    return have >= need - 1 && plan.length ? plan : null;
  }
  function escapePlan(p, id) {
    const o = opById(p, id);
    if (!o) return null;
    const L = lvl(p, o.level);
    const style = o.w >= 130 ? 'double' : 'single', st = N.WIN_STYLES[style];
    const w = Math.max(o.w, st.cols * 60), sill = Math.min(o.sill || 0, 110);
    const h = Math.max(o.h, 100);
    if (w > freeWidth(p, o) || sill + h > L.height - 15) return null;
    return { o, style, w, h, sill };
  }
  /** SCN-07: mažiausias sklypo poslinkis (namas lieka vietoje), kad iki visų ribų būtų ≥ need cm; null – nepavyksta. */
  function shiftSite(p, dx, dy) {
    const s = p.site;
    if (s.poly) s.poly = s.poly.map((v) => [v[0] + dx, v[1] + dy]);
    else { s.x += dx; s.y += dy; }
    if (Array.isArray(s.points)) s.points.forEach((q) => { q.x += dx; q.y += dy; });
    // LKS-94 ribų taškai pririšti prie sklypo kampų (plano x, y ↔ X, Y): pasislenka kartu, kitaip situacijos planas PP pakete netektų koordinačių
    if (s.lks && Array.isArray(s.lks.pts)) s.lks.pts.forEach((q) => { q.x += dx; q.y += dy; });
    if (s.poly && N.siteSync) N.siteSync(p);
  }
  function siteFitPlan(p, need) {
    const s = p.site;
    if (!s || !N.siteBoundaryDist) return null;
    // tas pats atstumas, kaip tikrinant (laisvos formos sklypui – iki kiekvienos kraštinės, siteReg)
    const dist = () => { if (N.siteIsPoly && N.siteIsPoly(p)) { memo.delete(p); const sr = siteReg(p); memo.delete(p); if (sr.dmin != null) return sr.dmin * 100; } return N.siteBoundaryDist(p); }; // be atmintinės – sklypas laikinai pastumtas
    const d0 = dist();
    if (d0 == null || d0 < 0) return null;
    if (d0 >= need) return null;
    const save = s.poly ? s.poly : null, sx = s.x, sy = s.y;
    const at = (dx, dy) => { if (save) s.poly = save.map((v) => [v[0] + dx, v[1] + dy]); else { s.x = sx + dx; s.y = sy + dy; } const d = dist(); if (save) s.poly = save; else { s.x = sx; s.y = sy; } return d; };
    // pirmiausia – nuo artimiausios kraštinės (statmenai), tada – žiedinė paieška
    const poly = N.sitePolygon(p), hp = []; p.levels.forEach((l) => N.levelPolys(p, l.idx).forEach((q) => hp.push(...q)));
    let near = null;
    for (let i = 0; i < poly.length; i++) { const A0 = poly[i], B0 = poly[(i + 1) % poly.length]; hp.forEach((v) => { const pr = G.proj(A0, B0, v); if (!near || pr.d < near.d) near = { d: pr.d, v, q: pr.q }; }); }
    if (near && near.d > 1) {
      const ux = (near.q[0] - near.v[0]) / near.d, uy = (near.q[1] - near.v[1]) / near.d;
      for (const add of [5, 20, 50]) { const r = need - d0 + add, dx = Math.round(ux * r), dy = Math.round(uy * r); const d = at(dx, dy); if (d != null && d >= need - 0.5) return [dx, dy, d]; }
    }
    const R = Math.ceil((need - d0) / 20) * 20 + 200;
    for (let r = 20; r <= R; r += 20) {
      let best = null;
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2, dx = Math.round(Math.cos(a) * r), dy = Math.round(Math.sin(a) * r);
        const d = at(dx, dy);
        if (d != null && d >= need - 0.5 && (!best || d > best[2])) best = [dx, dy, d];
      }
      if (best) return best;
    }
    return null;
  }
  /** Ar radinį galima pataisyti vienu paspaudimu. Grąžina mygtuko tekstą arba null. */
  function fixLabel(p, f) {
    const x = f && f.fx;
    if (!x) return null;
    if (x.k === 'height') return `Pakelti lubas iki ${f1(x.cm / 100)} m`;
    if (x.k === 'doorw') { const o = opById(p, x.id); return o && freeWidth(p, o) >= x.w ? `Praplatinti duris iki ${x.w} cm` : null; }
    if (x.k === 'doorh') return opById(p, x.id) ? `Durų aukštis ${x.h} cm` : null;
    if (x.k === 'guard') return opById(p, x.id) ? 'Įrengti aptvarą (prancūzišką balkoną)' : null;
    if (x.k === 'sill') { const o = opById(p, x.id); return o && o.sill + o.h > x.sill + 30 ? `Pakelti palangę iki ${x.sill} cm` : null; }
    if (x.k === 'light') return lightPlan(p, x.room, x.m2) ? `Padidinti langus iki ${f1(x.m2)} m²` : null;
    if (x.k === 'roofwin') return N.Attic && N.Attic.convertWindows ? (x.ids.length > 1 ? 'Paversti langus stoglangiais' : 'Paversti langą stoglangiu') : null;
    if (x.k === 'escape') return escapePlan(p, x.id) ? 'Padaryti langą evakuaciniu' : null;
    if (x.k === 'recup') return 'Įjungti rekuperaciją';
    if (x.k === 'stairw') return `Praplatinti laiptus iki ${x.w} cm`;
    if (x.k === 'steep') return `Pailginti laiptus iki ${x.d} cm`;
    if (x.k === 'lux') return p.rooms.some((r) => r.id === x.room) && N.Eng && N.Eng.fixLux ? 'Pataisyti apšvietimą (šviestuvai)' : null;
    if (x.k === 'rail') return p.items.some((it) => it.id === x.id) ? 'Įrengti turėklą 90 cm atvirose pusėse' : null;
    if (x.k === 'stairfit') return `Laiptų ilgis ${x.d} cm (2h + b ≈ 62 cm)`;
    if (x.k === 'improve') return improveCands(p).some((c) => c[0] === x.key) ? 'Taikyti: ' + x.name : null;
    if (x.k === 'firedoor') return opById(p, x.id) && N.DOOR_TYPES['int-fire'] ? 'Pakeisti į EI 30 duris' : null;
    if (x.k === 'regpitch') return `Nustatyti stogo nuolydį ${Math.round(x.to * 10) / 10}°`;
    if (x.k === 'smoke') { const n = x.levels.length + (x.rooms || []).length; return n > 1 ? `Pridėti ${n} dūmų detektorius` : 'Pridėti dūmų detektorių'; }
    if (x.k === 'siteFit') return siteFitPlan(p, x.need) ? 'Pastumti iki normos' : null;
    if (x.k === 'consent') return p.site ? 'Bus kaimyno sutikimas' : null;
    if (x.k === 'doors') { const P = doorPlan(p); if (!P.length) return null; const e = P.filter((q) => N.DOOR_TYPES[q.o.type].ext).length; return P.length === 1 ? (e ? 'Pridėti lauko duris' : 'Pridėti trūkstamas duris') : `Pridėti trūkstamas duris (${P.length})`; }
    if (x.k === 'addwin') { const o = winPlan(p, x.room); return o ? `Pridėti langą ${o.w}×${o.h}` : null; }
    if (x.k === 'addstair') return N.autoStair && N.autoStair(p, x.li) ? 'Pridėti laiptus' : null;
    if (x.k === 'kitchen') return kitchenPlan(p) ? 'Svetainę paversti virtuve su svetaine' : null;
    if (x.k === 'delwall') return (p.walls || []).some((w) => w.id === x.id) ? 'Ištrinti pertvarą' : null;
    return null;
  }
  /** Pritaiko pataisymą: vienas app.commit() – vienas atšaukimo žingsnis. */
  function applyFix(app, f) {
    const p = app.p, x = f && f.fx;
    if (!x || app.locked || !fixLabel(p, f)) return false;
    if (x.k === 'improve') return applyImprove(app, x.key);
    if (x.k === 'height') { const L = N.getLevel(p, x.li); if (!L) return false; L.height = x.cm; }
    else if (x.k === 'doorw') opById(p, x.id).w = x.w;
    else if (x.k === 'doorh') opById(p, x.id).h = x.h;
    else if (x.k === 'guard') opById(p, x.id).guard = true;
    else if (x.k === 'sill') { const o = opById(p, x.id); const top = o.sill + o.h; o.sill = x.sill; o.h = Math.max(30, top - x.sill); }
    else if (x.k === 'light') lightPlan(p, x.room, x.m2).forEach((q) => { q.o.w = q.w; q.o.h = q.h; });
    else if (x.k === 'roofwin') x.ids.forEach((id) => N.Attic.convertWindows(p, id));
    else if (x.k === 'escape') { const q = escapePlan(p, x.id); Object.assign(q.o, { style: q.style, w: q.w, h: q.h, sill: q.sill }); }
    else if (x.k === 'recup') p.utilities = Object.assign({}, p.utilities || {}, { recup: true });
    else if (x.k === 'siteFit') { const v = siteFitPlan(p, x.need); if (!v) return false; shiftSite(p, v[0], v[1]); }
    else if (x.k === 'consent') p.site.consent = true;
    else if (x.k === 'doors') doorPlan(p).forEach((q) => p.openings.push(q.o));
    else if (x.k === 'addwin') p.openings.push(winPlan(p, x.room));
    else if (x.k === 'addstair') { const it = N.autoStair(p, x.li); if (!it) return false; p.items.push(it); }
    else if (x.k === 'kitchen') {
      const r = kitchenPlan(p), T = N.ROOM_TYPES.kitchen, old = N.ROOM_TYPES[r.type] || {};
      if (!r.name || r.name === old.name || r.name.startsWith(old.name + ' ')) r.name = 'Virtuvė su svetaine';
      if (r.floor === old.floor) delete r.floor;
      r.type = 'kitchen';
      if (T && T.wet && !r.tile) r.tile = { mat: 'tile-white-big', h: 'full' };
    }
    else if (x.k === 'lux') { if (!N.Eng || !N.Eng.fixLux || !N.Eng.fixLux(p, x.room)) return false; }
    else if (x.k === 'rail') { const s = p.items.find((it) => it.id === x.id); if (!s) return false; const R0 = s.rail || {}; s.rail = Object.assign({}, R0, { sides: !R0.sides || R0.sides === 'none' ? 'open' : R0.sides, h: Math.max(R.stairRailH, +R0.h || 0) }); }
    else if (x.k === 'stairw' || x.k === 'steep' || x.k === 'stairfit') { const s = p.items.find((it) => it.id === x.id); if (!s) return false; if (x.k === 'stairw') s.w = x.w; else s.d = x.d; }
    else if (x.k === 'firedoor') opById(p, x.id).type = 'int-fire';
    else if (x.k === 'delwall') p.walls = p.walls.filter((w) => w.id !== x.id); // T40
    else if (x.k === 'regpitch') {
      const cl = (v) => Math.round(N.clamp(+v || 0, x.lo, x.hi) * 10) / 10;
      const rt = N.ROOF_TYPES[p.roof.type] || {};
      if (rt.pitched) p.roof.pitch = cl(p.roof.pitch);
      (p.roof.edges || []).forEach((e) => { if (e.pitch) e.pitch = cl(e.pitch); });
      (p.roofs || []).forEach((r) => { if (r.type && r.type !== 'flat' && r.pitch) r.pitch = cl(r.pitch); });
    }
    else if (x.k === 'smoke' && x.rooms && x.rooms.length) x.rooms.forEach((id) => {
      const r = p.rooms.find((q) => q.id === id); if (!r) return;
      const c = N.labelPoint ? N.labelPoint(r.pts) : G.centroid(r.pts);
      p.items.push({ id: N.uid('i'), level: r.level, cat: 'smoke', x: Math.round(c[0]), y: Math.round(c[1] + 60), rot: 0 });
    });
    else if (x.k === 'smoke') x.levels.forEach((li) => {
      const rs = indoor(p, li).slice().sort((a, b) => (['hall', 'corridor'].includes(b.type) - ['hall', 'corridor'].includes(a.type)) || G.absArea(b.pts) - G.absArea(a.pts));
      if (!rs.length) return;
      const c = G.centroid(rs[0].pts);
      p.items.push({ id: N.uid('i'), level: li, cat: 'smoke', x: Math.round(c[0]), y: Math.round(c[1]), rot: 0 });
    });
    app.commit();
    if (app.toast) app.toast('Pataisyta: ' + f.title + '. Atšaukti – Ctrl+Z.');
    return true;
  }

  /* ---------- „Pataisyti visus“, trūkstamos durys ir langai (agentas B2, SCN-01) ---------- */
  // Bendros patalpų sienų atkarpos aukšte: [{a, b, ids, ext}] – iš levelGeom.raw, gretimos kolinearios sujungtos (kiekvienai patalpų porai atskirai)
  function wallRuns(p, li) {
    return cached(p, 'wr' + li, () => {
      const groups = new Map();
      N.levelGeom(p, li).raw.forEach((s) => { const k = s.rooms.slice().sort().join('|'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push({ a: s.a, b: s.b }); });
      const out = [];
      groups.forEach((segs, k) => {
        const left = segs.slice();
        while (left.length) {
          let cur = left.shift(), grown = true;
          while (grown) {
            grown = false;
            for (let i = 0; i < left.length && !grown; i++) {
              const s = left[i];
              for (const [e, x, y, side] of [[cur.b, s.a, s.b, 1], [cur.b, s.b, s.a, 1], [cur.a, s.b, s.a, 0], [cur.a, s.a, s.b, 0]]) {
                if (G.dist(e, x) < 1 && G.lineDist(cur.a, cur.b, y) < 1) { cur = side ? { a: cur.a, b: y } : { a: y, b: cur.b }; left.splice(i, 1); grown = true; break; }
              }
            }
          }
          const ids = k.split('|');
          out.push({ a: cur.a, b: cur.b, ids, ext: ids.length === 1 });
        }
      });
      return out;
    });
  }
  /** Laisvi atkarpos intervalai angai (cm nuo a): be kitų angų (±15 cm) ir be kampų (25 cm). extra – suplanuotos angos {x, y, w, level}. */
  function freeSpans(p, li, run, extra) {
    const L = G.dist(run.a, run.b), M = 25, block = [];
    p.openings.concat(extra || []).forEach((o) => {
      if (o.level !== li) return;
      const pr = G.proj(run.a, run.b, [o.x, o.y]);
      if (pr.d > 25 || pr.t < -0.05 || pr.t > 1.05) return;
      block.push([pr.t * L - o.w / 2 - 15, pr.t * L + o.w / 2 + 15]);
    });
    block.sort((u, v) => u[0] - v[0]);
    const out = [];
    let s = M;
    block.forEach(([b0, b1]) => { if (b0 > s) out.push([s, Math.min(b0, L - M)]); s = Math.max(s, b1); });
    if (L - M > s) out.push([s, L - M]);
    return out.filter((q) => q[1] - q[0] > 1);
  }
  const atRun = (run, d) => { const L = G.dist(run.a, run.b) || 1; return [Math.round(run.a[0] + ((run.b[0] - run.a[0]) * d) / L), Math.round(run.a[1] + ((run.b[1] - run.a[1]) * d) / L)]; };
  /** Durų varstymo pusė: į patalpą „into“ (kaip įrankis „Durys“ – pagal sienos, prie kurios anga prisikabins, kryptį). */
  function swingInto(p, li, pt, into) {
    let best = null;
    N.levelGeom(p, li).walls.forEach((w) => { const pr = G.proj(w.a, w.b, pt); if (!best || pr.d < best.d) best = { w, d: pr.d }; });
    if (!best || !into) return false;
    const w = best.w, L = G.dist(w.a, w.b) || 1, n = [-(w.b[1] - w.a[1]) / L, (w.b[0] - w.a[0]) / L], c = G.centroid(into.pts);
    return (c[0] - pt[0]) * n[0] + (c[1] - pt[1]) * n[1] < 0;
  }
  const ENTRY = { hall: 6, corridor: 5, living: 3, kitchen: 3, dining: 3, room: 2, tech: 1, laundry: 1, storage: 0, office: 0, cinema: 0, gym: 0, wardrobe: -1 };
  /** Pasiekiamumo grafas (kaip check()): {seen, doorsOf, main}. */
  function accessGraph(p) {
    const levels = allLevels(p), top = levels.length ? levels[levels.length - 1] : 0;
    const adj = new Map(), doorsOf = new Map();
    const link = (a, b) => { if (!adj.has(a)) adj.set(a, new Set()); if (!adj.has(b)) adj.set(b, new Set()); adj.get(a).add(b); adj.get(b).add(a); };
    let main = false;
    levels.forEach((li) => levelOpenings(p, li).forEach((x) => {
      if (x.o.kind !== 'door') return;
      const ids = x.rooms.map((r) => r.id);
      ids.forEach((id) => doorsOf.set(id, (doorsOf.get(id) || 0) + 1));
      if (x.ext && ids[0]) { link('OUT', ids[0]); if (x.rooms[0].level >= 0 && x.rooms[0].type !== 'garage') main = true; } else if (ids.length >= 2) link(ids[0], ids[1]);
    }));
    const stairs = p.items.filter((it) => (N.ITEMS[it.cat] || {}).stairs);
    const hub = (li) => indoor(p, li).slice().sort((a, b) => (['hall', 'corridor'].includes(b.type) - ['hall', 'corridor'].includes(a.type)) || G.absArea(b.pts) - G.absArea(a.pts))[0];
    for (let k = 0; k < levels.length - 1; k++) { const a = levels[k], b = levels[k + 1]; if (b === a + 1 && !stairs.some((s) => s.level === a)) { const ha = hub(a), hb = hub(b); if (ha && hb) link(ha.id, hb.id); } }
    stairs.forEach((s) => {
      const d = N.itemDims(s), pts = [[s.x, s.y], ...G.itemPts(s, d.w * 0.8, d.d * 0.8)];
      const lo = pts.map((q) => roomAt(p, s.level, q)).find(Boolean), hi = pts.map((q) => roomAt(p, s.level + 1, q)).find(Boolean);
      if (lo && hi) link(lo.id, hi.id);
      if (lo && s.level === top) link(lo.id, 'ROOF');
      // FABLE-B (S39, kritika-2320 – perimta iš P): pusaukščio laiptai (split-level) jungia patalpas TAME PAČIAME aukšte – skirtinguose grindų lygiuose (N.Arch.halfLevelRooms)
      { const hl = N.Arch && N.Arch.halfLevelRooms ? N.Arch.halfLevelRooms(p, s) : []; hl.slice(1).forEach((r) => link(hl[0].id, r.id)); }
    });
    const seen = new Set(['OUT']), q = ['OUT'];
    while (q.length) { const n = q.shift(); (adj.get(n) || []).forEach((m) => { if (!seen.has(m)) { seen.add(m); q.push(m); } }); }
    return { seen, adj, doorsOf, main };
  }
  /** Trūkstamų durų planas: lauko durys (jei nėra įėjimo) ir vidaus durys į nepasiekiamas patalpas. [{o, why}] – angos dar nepridėtos.
      Pigiausi keliai (Dijkstra) nuo jau pasiekiamų patalpų: nauja anga – 10, praėjimas per patalpą – pagal jos paskirtį (per holą, koridorių – 0,
      per miegamąjį ar vonią – brangu), todėl į kambarius einama iš holo ar bendrų erdvių. Jau pasiekiamoms patalpoms durų nepridedama. */
  function doorPlan(p) {
    return cached(p, 'dplan', () => {
      const out = [], extra = [], A = accessGraph(p);
      const rooms = indoor(p).filter((r) => N.roomNetArea(p, r) >= 0.5);
      const byId = new Map(rooms.map((r) => [r.id, r]));
      if (!rooms.length) return out;
      const intType = (() => { const c = {}; p.openings.forEach((o) => { const t = N.DOOR_TYPES[o.type]; if (o.kind === 'door' && t && !t.ext && !t.fire && t.style !== 'opening' && t.style !== 'sliding') c[o.type] = (c[o.type] || 0) + 1; }); return Object.keys(c).sort((a, b) => c[b] - c[a])[0] || 'int-flat'; })();
      const SMALL = ['bath', 'wc', 'storage', 'wardrobe', 'sauna'];
      const span = (li, run, need) => { const sp = freeSpans(p, li, run, extra).filter((q) => q[1] - q[0] >= need); return sp.sort((u, v) => v[1] - v[0] - (u[1] - u[0]))[0] || null; };
      // galimos naujos jungtys: [{from, to, li, run, cost, kind}]
      const E = [], g = N.groundLevels(p)[0] || 0;
      const levels = [...new Set(rooms.map((r) => r.level))];
      levels.forEach((li) => wallRuns(p, li).forEach((run) => {
        if (run.ext) {
          const r = byId.get(run.ids[0]);
          if (!r) return;
          if (!A.main && r.level === g && ENTRY[r.type] != null && span(li, run, 100)) E.push({ from: 'OUT', to: r.id, li, run, cost: 10 + (6 - ENTRY[r.type]) * 4, kind: 'entry' });
          if (['garage', 'storage', 'tech', 'sauna'].includes(r.type) && r.level >= 0 && span(li, run, 90)) E.push({ from: 'OUT', to: r.id, li, run, cost: 40, kind: 'ext' });
          return;
        }
        if (run.ids.length !== 2) return;
        const [a, b] = run.ids.map((id) => byId.get(id));
        if (!a || !b || a.level !== b.level) return;
        if ((a.type === 'garage' && SLEEP.includes(b.type)) || (b.type === 'garage' && SLEEP.includes(a.type))) return; // garažas – ne į miegamąjį
        const need = SMALL.includes(a.type) || SMALL.includes(b.type) ? 70 : 80;
        if (!span(li, run, need)) return;
        const gar = a.type === 'garage' || b.type === 'garage' ? 20 : 0;
        E.push({ from: a.id, to: b.id, li, run, cost: 10 + gar, kind: 'int' }, { from: b.id, to: a.id, li, run, cost: 10 + gar, kind: 'int' });
      }));
      // vienas įėjimas: geriausia (pigiausia) lauko durų vieta; ji tampa pasiekiamumo šaltiniu
      const seen0 = new Set(A.seen);
      const ent = E.filter((e) => e.kind === 'entry').sort((x, y) => x.cost - y.cost || G.dist(y.run.a, y.run.b) - G.dist(x.run.a, x.run.b))[0];
      if (ent) {
        const into = byId.get(ent.to), sp = span(ent.li, ent.run, 100);
        const pt = atRun(ent.run, (sp[0] + sp[1]) / 2), dt = N.DOOR_TYPES['ext-classic'];
        const o = { id: N.uid('o'), level: ent.li, kind: 'door', type: 'ext-classic', x: pt[0], y: pt[1], w: 100, h: dt.h, sill: 0, hinge: 'l', flip: swingInto(p, ent.li, pt, into), color: '#2f3338', handle: 'lever', auto: 'fix' };
        extra.push(o);
        out.push({ o, why: 'Lauko durys – ' + roomName(into) });
        const q = [into.id]; seen0.add(into.id);
        while (q.length) { const n = q.shift(); (A.adj.get(n) || []).forEach((m) => { if (!seen0.has(m)) { seen0.add(m); q.push(m); } }); }
      }
      A.seen = seen0;
      for (let k = E.length - 1; k >= 0; k--) if (E[k].kind === 'entry') E.splice(k, 1);
      const T = (id) => { const r = byId.get(id); if (!r) return 0; return { hall: 0, corridor: 0, living: 2, kitchen: 2, dining: 2, room: 4, tech: 4, laundry: 4, storage: 8, wardrobe: 8, office: 30, cinema: 30, gym: 30, bedroom: 100, kids: 100, bath: 60, wc: 60, sauna: 60, garage: 80 }[r.type] || 10; };
      // Dijkstra: šaltiniai – jau pasiekiamos patalpos (ir lauko pusė)
      const dist = new Map(), pred = new Map(), done = new Set();
      A.seen.forEach((id) => { if (id === 'OUT' || byId.has(id)) dist.set(id, 0); });
      for (let guard = 0; guard < 500; guard++) {
        let u = null;
        dist.forEach((d, id) => { if (!done.has(id) && (u == null || d < dist.get(u))) u = id; });
        if (u == null) break;
        done.add(u);
        const du = dist.get(u) + (u === 'OUT' ? 0 : T(u));
        const step = (to, c, e) => { if (A.seen.has(to)) return; const nd = du + c; if (!dist.has(to) || nd < dist.get(to)) { dist.set(to, nd); pred.set(to, e ? Object.assign({}, e) : { from: u, old: true }); } };
        (A.adj.get(u) || []).forEach((m) => { if (byId.has(m)) step(m, 0, null); });
        E.forEach((e) => { if (e.from === u) step(e.to, e.cost, e); });
      }
      // naujos jungtys pigiausių kelių grandinėse (pirmiausia artimiausios patalpos)
      const used = new Set();
      rooms.filter((r) => !A.seen.has(r.id) && pred.has(r.id)).sort((a, b) => dist.get(a.id) - dist.get(b.id)).forEach((r) => {
        for (let id = r.id, k = 0; id && !A.seen.has(id) && k < 40; k++) {
          const e = pred.get(id);
          if (!e) break;
          if (!e.old) {
            const key = e.kind === 'int' ? [e.from, e.to].sort().join('|') : e.kind + e.to;
            if (!used.has(key)) {
              used.add(key);
              const into = byId.get(e.to), via = byId.get(e.from);
              const ext = e.kind !== 'int';
              const fire = !ext && (into.type === 'garage' || via.type === 'garage');
              const type = e.kind === 'entry' ? 'ext-classic' : e.kind === 'ext' ? 'ext-steel' : fire ? 'int-fire' : intType;
              const small = SMALL.includes(into.type) || (!!via && SMALL.includes(via.type));
              const sp = span(e.li, e.run, ext ? (e.kind === 'entry' ? 100 : 90) : small ? 70 : 80);
              if (sp) {
                const dt = N.DOOR_TYPES[type], w = Math.min(ext ? 100 : fire ? 90 : 80, Math.floor((sp[1] - sp[0]) / 5) * 5);
                const pt = atRun(e.run, (sp[0] + sp[1]) / 2);
                const o = { id: N.uid('o'), level: e.li, kind: 'door', type, x: pt[0], y: pt[1], w, h: dt.h, sill: 0, hinge: 'l', flip: swingInto(p, e.li, pt, into), color: dt.ext ? '#2f3338' : '#f5f5f2', handle: 'lever', auto: 'fix' };
                extra.push(o);
                out.push({ o, why: ext ? 'Lauko durys – ' + roomName(into) : roomName(via) + ' → ' + roomName(into) });
              }
            }
          }
          id = e.from;
        }
      });
      return out;
    });
  }
  /** Lango dydis šviesos poreikiui need (cm²): standartiniai dydžiai, tada platesnis ir aukštesnis. {w, h, sill, style}. */
  function winFit(p, li, need, maxW, sill0) {
    const L = lvl(p, li), sill = li >= 1 ? Math.max(90, sill0 || 0) : sill0 == null ? 90 : sill0;
    const maxH = Math.max(60, Math.min(N.WIN_MAX.h, L.height - sill - 20));
    const style = (w) => (w >= 220 ? 'triple' : w >= 130 ? 'double' : 'single');
    for (const [w, h0] of [[90, 140], [150, 150], [240, 150]]) { const h = Math.min(h0, maxH); if (w <= maxW && w * h >= need) return { w, h, sill, style: style(w) }; }
    let w = Math.max(60, Math.min(maxW, 300)), h = Math.min(maxH, Math.max(150, Math.ceil(need / w / 10) * 10));
    w = Math.max(60, Math.min(w, Math.ceil(need / h / 10) * 10));
    return { w, h, sill, style: style(w) };
  }
  /** Langų plotas, kurio trūksta patalpai iki 1:8 (cm²), arba 0. */
  function lightNeed(p, r) {
    if (!LIGHT.includes(r.type) || r.level < 0) return 0;
    const a = N.roomNetArea(p, r);
    if (a <= 2) return 0;
    const have = roomOpenings(p, r).filter((x) => x.o.kind === 'window' && x.ext).reduce((s, x) => s + x.o.w * x.o.h, 0);
    return Math.max(0, (a / lightK(p, r.type, false)) * 1e4 - have);
  }
  /** Langas patalpai be langų: ilgiausioje laisvoje išorinės sienos atkarpoje, dydis – pagal šviesos poreikį. */
  function winPlan(p, roomId) {
    return cached(p, 'wp' + roomId, () => {
      const r = p.rooms.find((q) => q.id === roomId);
      if (!r || r.level < 0) return null;
      const need = lightNeed(p, r);
      if (!need) return null;
      let pick = null;
      wallRuns(p, r.level).forEach((run) => {
        if (!run.ext || run.ids[0] !== r.id) return;
        freeSpans(p, r.level, run).forEach((sp) => { if (sp[1] - sp[0] >= 60 && (!pick || sp[1] - sp[0] > pick.sp[1] - pick.sp[0])) pick = { run, sp }; });
      });
      if (!pick) return null;
      const f = winFit(p, r.level, need, Math.min(300, Math.floor((pick.sp[1] - pick.sp[0]) / 10) * 10), 90);
      const pt = atRun(pick.run, (pick.sp[0] + pick.sp[1]) / 2);
      const o = { id: N.uid('o'), level: r.level, kind: 'window', x: pt[0], y: pt[1], w: f.w, h: f.h, sill: f.sill, style: f.style, frame: 'pvc', auto: 'fix' };
      if (N.Attic && N.Attic.windowClash && N.Attic.windowClash(p, o)) return null;
      return o;
    });
  }
  /** Įrankiu „Langas“ dedamas numatytasis langas padidinamas iki patalpos šviesos poreikio (1:8), jei telpa sienoje. Grąžina true, jei pakeista. */
  function fitWindow(p, o, wall) {
    if (!wall || !wall.ext || o.level < 0) return false;
    const pt = [o.x, o.y];
    const rs = indoor(p, o.level).filter((r) => r.pts.some((a, i) => G.proj(a, r.pts[(i + 1) % r.pts.length], pt).d < 2));
    if (rs.length !== 1) return false;
    const need = lightNeed(p, rs[0]);
    if (!need || o.w * o.h >= need) return false;
    // laisvas plotis aplink spustelėtą vietą
    const run = { a: wall.a, b: wall.b }, L = G.dist(wall.a, wall.b), c = G.proj(wall.a, wall.b, pt).tc * L;
    const sp = freeSpans(p, o.level, run).find((q) => q[0] <= c + 1 && q[1] >= c - 1);
    if (!sp) return false;
    const maxW = Math.min(300, Math.floor((2 * Math.min(c - sp[0], sp[1] - c)) / 10) * 10);
    if (maxW < o.w) return false;
    const f = winFit(p, o.level, need, maxW, o.sill);
    if (f.w * f.h <= o.w * o.h) return false;
    Object.assign(o, { w: f.w, h: f.h, sill: f.sill, style: f.style });
    return true;
  }
  /** Virtuvė: didžiausia svetainė (≥ 20 m²) paverčiama virtuve su svetaine. */
  function kitchenPlan(p) {
    const g = N.groundLevels(p)[0] || 0;
    return indoor(p).filter((r) => (r.type === 'living' || r.type === 'dining') && r.level >= g && N.roomNetArea(p, r) >= 20).sort((a, b) => N.roomNetArea(p, b) - N.roomNetArea(p, a))[0] || null;
  }
  // „Pataisyti visus“: tik saugūs pataisymai – be išlaidų energijai (improve), be sklypo ir kaimyno sutikimo, be stogo nuolydžio ir laiptų ilgio keitimo
  const SAFE = ['kitchen', 'doors', 'addwin', 'light', 'roofwin', 'escape', 'sill', 'guard', 'doorw', 'doorh', 'height', 'recup', 'stairw', 'rail', 'firedoor', 'smoke', 'lux'];
  const fixable = (p, list) => list.filter((f) => (!f._fxK || SAFE.includes(f._fxK)) && f.fx && SAFE.includes(f.fx.k) && fixLabel(p, f)); // _fxK – tingaus radinio pataisymo rūšis (neskaičiuojant)
  /** Visi saugūs pataisymai vienu kartu: keli praėjimai (pataisymas gali atverti kitą), vienas app.commit() – vienas atšaukimo žingsnis. */
  function applyAll(app) {
    const p = app.p;
    if (!p || app.locked) return null;
    const before = C.check(p).filter((f) => f.severity !== 'patarimas').length;
    const fake = { p, locked: false, commit() { p._rev = (p._rev || 0) + 1; }, toast() {} };
    const done = [];
    for (let pass = 0; pass < 4; pass++) {
      const todo = fixable(p, C.check(p)).sort((a, b) => SAFE.indexOf(a.fx.k) - SAFE.indexOf(b.fx.k));
      if (!todo.length) break;
      let n = 0;
      const once = new Set();
      for (const f of todo) {
        const key = ['doors', 'recup', 'smoke', 'kitchen'].includes(f.fx.k) ? f.fx.k : null; // visam namui – vieną kartą per praėjimą
        if (key && once.has(key)) continue;
        const lab = fixLabel(p, f);
        if (!lab) continue;
        if (applyFix(fake, f)) { n++; if (key) once.add(key); done.push({ title: f.title, lab }); }
      }
      if (!n) break;
    }
    if (!done.length) { if (app.toast) app.toast(tr('Saugiai pataisomų radinių nėra.')); return { done, left: before }; }
    app.commit();
    const left = C.check(p).filter((f) => f.severity !== 'patarimas');
    app._fixAll = { rev: p._rev, done, left: left.length, before };
    if (app.renderPanel) app.renderPanel();
    if (app.toast) app.toast(tr('Pataisyta: {n}. Liko: {k}. Atšaukti – Ctrl+Z (vienas žingsnis).', { n: done.length, k: left.length }));
    return { done, left: left.length };
  }
  function fixAllHTML(app, list) {
    const p = app.p, S = app._fixAll && app._fixAll.rev === p._rev ? app._fixAll : null;
    let h = '';
    if (S) {
      h += `<div class="nfixsum" role="status"><b>${esc(tr('Pataisyta vienu kartu: {n}', { n: S.done.length }))}</b><ul>${S.done.slice(0, 12).map((d) => `<li>${esc(tr(d.lab))} <small>${esc(d.title)}</small></li>`).join('')}${S.done.length > 12 ? `<li>… +${S.done.length - 12}</li>` : ''}</ul>`;
      h += `<span>${esc(S.left ? tr('Klaidų ir įspėjimų buvo {a}, liko {b} – juos reikia spręsti rankiniu būdu.', { a: S.before, b: S.left }) : tr('Klaidų ir įspėjimų neliko.'))}</span> <button class="btn sm" data-act="nfixall-undo">${esc(tr('Atšaukti (Ctrl+Z)'))}</button></div>`;
    }
    const n = fixable(p, list).length;
    if (n >= 1) h += `<button class="btn pri w" data-act="nfixall" title="${esc(tr('Pritaikomi visi saugūs pataisymai; vienas atšaukimo žingsnis (Ctrl+Z)'))}">${esc(tr('Pataisyti visus ({n})', { n }))}</button>`;
    return h;
  }

  /* ---------- Gyvas normų sluoksnis plane: raudonas kontūras, ⚠ ženklas, 1,6 m linija mansardoje ---------- */
  const LIVE_CODES = ['height', 'attic', 'area', 'width', 'light', 'doorw', 'escape', 'vent'];
  /** Aukšto patalpų pažeidimai: Map(roomId → radiniai). Tik greitos patalpų patikros (be energijos ir pan.). */
  function liveIssues(p, li) {
    return cached(p, 'li' + li, () => {
      const m = new Map();
      roomChecks(p, li).forEach((f) => {
        if (!f.roomId || !LIVE_CODES.includes(f.code) || (f.severity === 'patarimas' && f.code !== 'doorw')) return;
        if (!m.has(f.roomId)) m.set(f.roomId, []);
        m.get(f.roomId).push(f);
      });
      return m;
    });
  }
  const ruleOf = (code) => CHECKS.find((c) => c[1].includes(code)) || null;
  /** Mansardos žemos dalies (< 1,6 m) figūros ir 1,6 m linijos grandinės aukštui. */
  function lowShapes(p, li) {
    return cached(p, 'ls' + li, () => {
      if (!ceilGrid(p, li)) return null;
      let d = '';
      const segs = [];
      indoor(p, li).forEach((r) => {
        const lp = lowPart(p, r);
        lp.polys.forEach((q) => { d += 'M' + q.map((v) => v[0].toFixed(1) + ' ' + v[1].toFixed(1)).join('L') + 'Z'; });
        lp.segs.forEach((s) => segs.push(s));
      });
      // atkarpos → grandinės (brūkšninė linija turi būti ištisinė)
      const key = (v) => Math.round(v[0] * 10) + ',' + Math.round(v[1] * 10);
      const ends = new Map();
      segs.forEach((s, i) => [0, 1].forEach((k) => { const kk = key(s[k]); if (!ends.has(kk)) ends.set(kk, []); ends.get(kk).push(i); }));
      const used = new Uint8Array(segs.length), chains = [];
      segs.forEach((s0, i0) => {
        if (used[i0]) return;
        used[i0] = 1;
        const ch = [s0[0], s0[1]];
        for (const dir of [1, 0]) {
          for (;;) {
            const tip = dir ? ch[ch.length - 1] : ch[0];
            const nx = (ends.get(key(tip)) || []).find((j) => !used[j]);
            if (nx == null) break;
            used[nx] = 1;
            const s = segs[nx], far = key(s[0]) === key(tip) ? s[1] : s[0];
            if (dir) ch.push(far); else ch.unshift(far);
          }
        }
        chains.push(ch);
      });
      const lens = chains.map((c) => c.reduce((s, v, i) => (i ? s + G.dist(c[i - 1], v) : 0), 0));
      return { d, chains: chains.filter((c, i) => lens[i] > 15), lens: lens.filter((l) => l > 15) };
    });
  }
  /** SVG sluoksnis plano pasauliui (cm koordinatės). s – mastelis px/cm. */
  function planOverlay(p, li, s, opt) {
    if (!p || !p.rooms || !p.rooms.length) return '';
    let h = '';
    const px = (v) => (v / s).toFixed(2);
    const LS = lowShapes(p, li);
    if (LS && LS.d) {
      const st = 9 / s;
      h += `<defs><pattern id="nlowh" width="${st.toFixed(2)}" height="${st.toFixed(2)}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${st.toFixed(2)}" height="${st.toFixed(2)}" class="nlowbg"/><line x1="0" y1="0" x2="0" y2="${st.toFixed(2)}" class="nlowl" style="stroke-width:${px(1.2)}"/></pattern></defs>`;
      h += `<g class="nlow" pointer-events="none"><path d="${LS.d}" fill="url(#nlowh)" class="nlowf"/>`;
      LS.chains.forEach((c) => { h += `<polyline points="${c.map((v) => v[0].toFixed(1) + ',' + v[1].toFixed(1)).join(' ')}" class="nlowc" style="stroke-width:${px(1.6)};stroke-dasharray:${px(7)} ${px(4)}"/>`; });
      // užrašas ant ilgiausios linijos
      const order = LS.chains.map((c, i) => [LS.lens[i], c]).sort((a, b) => b[0] - a[0]).slice(0, 1);
      order.forEach(([len, c]) => {
        if (len * s < 60) return;
        let acc = 0, k = 1;
        for (; k < c.length; k++) { acc += G.dist(c[k - 1], c[k]); if (acc >= len / 2) break; }
        const a = c[k - 1], b = c[Math.min(k, c.length - 1)];
        let ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
        if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        h += `<text class="nlowt" x="${m[0].toFixed(1)}" y="${m[1].toFixed(1)}" dy="${px(-4)}" transform="rotate(${ang.toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)})" style="font-size:${px(10.5)}px;stroke-width:${px(3)}">h = 1,6 m · žemiau neįskaičiuojama</text>`;
      });
      h += '</g>';
    }
    if (opt && opt.live === false) return h;
    installTip();
    const iss = liveIssues(p, li);
    if (!iss.size) return h;
    const r0 = px(9);
    iss.forEach((list0, id) => {
      const r = p.rooms.find((q) => q.id === id);
      if (!r || r.level !== li) return;
      const list = list0.filter((f) => !softOf(f)); // kritikas 2 (12): patalpa dar be lango – pasiūlymas skydelyje, ne raudonas kontūras plane
      if (!list.length) return;
      const pts = r.pts.map((v) => v[0].toFixed(1) + ',' + v[1].toFixed(1)).join(' ');
      const tip = JSON.stringify(list.map((f) => { const ru = ruleOf(f.code); return [f.severity, f.title, ru ? tr(ru[0]) : '', f.val || '', f.lim || '', ru ? refOf(ru, edition(p)) : '']; }));
      const c = G.centroid(r.pts), b = G.bbox(r.pts);
      // ženklas – kairiajame viršutiniame patalpos kampe, kad neuždengtų pavadinimo
      const bx = Math.min(c[0], b.x0 + 26 / s + 6), by = Math.min(c[1], b.y0 + 26 / s + 6);
      const q = G.inPoly([bx, by], r.pts) ? [bx, by] : c;
      const err = list.some((f) => f.severity === 'klaida');
      // kritikas 4 (5): ženklas paaiškintas – žmogui skaitomas aria-label ir <title> (ne JSON), paspaudus – skydelyje „Normos“ su „Pataisyti“
      const say = (err ? tr('Klaida') : tr('Įspėjimas')) + ': ' + list.map((f) => f.title).join('; ') + '. ' + tr('Spustelėkite – paaiškinimas ir „Pataisyti“ skydelyje.');
      h += `<g class="nlive${err ? ' e' : ''}" data-k="r" data-id="${esc(id)}" data-ntip="${esc(tip)}" aria-label="${esc(say)}"><polygon points="${pts}" class="nlo" style="stroke-width:${px(2.5)}"/>`;
      h += `<g class="nlbg" data-nb="1" role="button" aria-label="${esc(say)}" transform="translate(${q[0].toFixed(1)} ${q[1].toFixed(1)})"><title>${esc(say)}</title><circle r="${r0}" class="nlb"/><text class="nlbt" dy="${px(3.6)}" style="font-size:${px(11)}px">⚠</text>${list.length > 1 ? `<text class="nlbn" x="${px(8)}" y="${px(-6)}" style="font-size:${px(9)}px">${list.length}</text>` : ''}</g></g>`;
    });
    return h;
  }

  /** Užvedus pelę ant ⚠ plane – patarimas: taisyklė, reikšmė, riba ir šaltinis. */
  function installTip() {
    if (typeof document === 'undefined' || installTip.on) return;
    installTip.on = true;
    let tip = null;
    const hide = () => { if (tip) tip.style.display = 'none'; };
    document.addEventListener('pointerover', (e) => {
      const g = e.target && e.target.closest && e.target.closest('.nlive');
      if (!g) return hide();
      let list;
      try { list = JSON.parse(g.dataset.ntip || '[]'); } catch (x) { return; }
      if (!tip) { tip = document.createElement('div'); tip.className = 'ntip'; document.body.appendChild(tip); }
      tip.innerHTML = list.map(([sev, title, rule, val, lim, src]) => `<div class="${sev === 'klaida' ? 'e' : 'w'}"><b>⚠ ${esc(title)}</b><span>${esc(rule)}: <em>${esc(val)}</em>${lim ? `, riba <em>${esc(lim)}</em>` : ''}</span><small>${esc(src)}</small></div>`).join('') + '<i>Spustelėkite – plačiau ir „Pataisyti“ patalpos skydelyje</i>';
      tip.style.display = 'block';
      const W = innerWidth, H = innerHeight, r = tip.getBoundingClientRect();
      tip.style.left = Math.min(W - r.width - 8, e.clientX + 14) + 'px';
      tip.style.top = Math.min(H - r.height - 8, e.clientY + 14) + 'px';
    });
    document.addEventListener('pointerdown', hide, true);
    // kritikas 4 (5): paspaudus ⚠ – patalpa pažymima (plan2d), skydelyje parodomas „Normos“ blokas su paaiškinimu ir „Pataisyti“
    document.addEventListener('pointerdown', (e) => { // planas perpiešiamas paspaudus – „click“ gali nebeatkeliauti, todėl pointerdown (capture)
      if (!(e.target && e.target.closest && e.target.closest('.nlive [data-nb]'))) return;
      const go = (fl) => { const b = document.querySelector('#panel .nroom .nwarnwhy') || document.querySelector('#panel .nroom'); if (!b) return; b.scrollIntoView({ block: 'center' }); if (!fl) return; const r = b.closest('.nroom'); r.classList.remove('nflash'); void r.offsetWidth; r.classList.add('nflash'); };
      setTimeout(() => go(true), 250); setTimeout(() => go(false), 800); // skydelis gali būti perpieštas dar kartą (baldų, virtuvės blokai)
    }, true);
  }

  /* ---------- UI ---------- */
  /** Baldų patikros (furncheck.js) rezultatai – atskira grupė „Baldai ir praėjimai“, tik patarimai.
      Plane jų nežymime: FurnCheck pats piešia savo kontūrus. */
  const FC_KIND = { wall: 'Baldas kerta sieną', item: 'Baldai susiduria', door: 'Užstotos durys', pass: 'Siauras praėjimas', reach: 'Neprieinamas baldas' };
  function furnItems(p) {
    if (!N.FurnCheck || !N.FurnCheck.run) return [];
    const out = [];
    // T38: aukšto indeksas lv.idx (su rūsiu masyvo eilės nr. ≠ idx)
    (p.levels || []).forEach((lv) => { const li = lv.idx; let r = []; try { r = N.FurnCheck.run(p, li) || []; } catch (e) { r = []; } const seen = new Set();
      r.forEach((x) => { // susidūrimas rodomas abiejuose baldų skydeliuose, bet normų sąraše – vieną kartą
        if (x.kind === 'item' && x.other) { const k = [x.id, x.other].sort().join('|'); if (seen.has(k)) return; seen.add(k); }
        out.push(Object.assign({ li }, x));
      }); });
    return out;
  }
  function furnGroup(app, L) {
    L = L || furnItems(app.p);
    app._nfc = L;
    if (!N.FurnCheck) return '';
    const pass = N.FurnCheck.PASS || 75, reach = N.FurnCheck.REACH || 60;
    let h = `<p class="ngh">Baldai ir praėjimai</p>`;
    if (!L.length) return h + `<p class="mu">Baldai nekerta sienų, durys neužstotos, praėjimai ≥ ${pass} cm, prie baldų prieinama (≥ ${reach} cm).</p>`;
    h += '<div class="nlist">';
    L.forEach((x, i) => { // T38: rodomi visi – tiek, kiek suskaičiuota suvestinėje (summaryCounts)
      h += `<button class="nf nk-t" data-nfc="${i}"><em>Patarimas</em><b>${esc(FC_KIND[x.kind] || 'Baldai')}${app.p.levels.length > 1 ? ' · ' + esc(N.levelName(x.li)) : ''}</b><span>${esc(x.msg)}</span><small>${x.id ? 'Patraukite ar pasukite baldą (Alt – laisvas statymas).' : 'Perstatykite baldus, kad liktų laisvas praėjimas.'}</small></button>`;
    });
    return h + `</div><p class="mu builder-only" style="font-size:12px">Ergonominės rekomendacijos, ne STR reikalavimas: praėjimas tarp durų ≥ ${pass} cm, priėjimas prie baldų ≥ ${reach} cm, durų varstymo zona laisva. Plane tokie baldai apvesti raudonu punktyru.</p>`;
  }
  const SEV = { klaida: ['Klaida', 'nk-e'], 'įspėjimas': ['Įspėjimas', 'nk-w'], patarimas: ['Patarimas', 'nk-t'] };
  /** Kritikas 2 (12): projektas dar kuriamas – patalpa, kurioje dar nėra nė vieno lango, redaguojant rodoma kaip švelnus pasiūlymas
   *  („Pasiūlymas: pridėkite langą“ su „Pataisyti“), ne klaida. Radinio sunkumas nekeičiamas: galutinėje patikroje (Sąmata → Normų patikra),
   *  normų ataskaitoje, PDF ir eksportuose – klaida. Rūsio patalpa be lango (pataisymo nėra) – lieka klaida. */
  const softOf = (f) => !!(f && (f.code === 'light' || f.code === 'escape') && f.val === 'langų nėra' && f.fx && f.fx.k === 'addwin');
  const SOFT = ['Pasiūlymas', 'nk-t nk-s'];
  const sevUI = (f) => (softOf(f) ? SOFT : SEV[f.severity]);
  const titleUI = (f) => {
    if (!softOf(f)) return f.title;
    const r = String(f.title || '').replace(/^[^:]*:\s*/, '');
    return (f.code === 'escape' ? tr('Pridėkite evakuacinį langą') : tr('Pridėkite langą')) + (r ? ' – ' + r : '');
  };
  const count = (list, s) => list.filter((x) => x.severity === s).length;
  /** T38: vienas skaičiavimas normų suvestinei ir rodomam sąrašui. Baldų patikros radiniai rodomi tame pačiame skydelyje
   *  kaip „Patarimas“ (furnGroup), todėl įskaičiuojami į patarimų skaičių. Grąžina ir rodomų eilučių skaičių (shown). */
  function summaryCounts(p, list, furn) {
    list = list || C.check(p); furn = furn || furnItems(p);
    const c = { klaida: count(list, 'klaida'), 'įspėjimas': count(list, 'įspėjimas'), patarimas: count(list, 'patarimas') + furn.length, furn: furn.length };
    // N1: nepatikrintos taisyklės (trūksta duomenų) rodomos atskira grupe ir skaičiuojamos – niekada kaip atitinkančios
    c.nepatikrinta = checklist(p).filter((r) => r.state === 'nepatikrinta').length;
    c.shown = list.length + furn.length + c.nepatikrinta;
    return c;
  }
  const SUM_FORMS = { klaida: ['{n} klaida', '{n} klaidos', '{n} klaidų'], 'įspėjimas': ['{n} įspėjimas', '{n} įspėjimai', '{n} įspėjimų'], patarimas: ['{n} patarimas', '{n} patarimai', '{n} patarimų'], nepatikrinta: ['{n} nepatikrinta taisyklė', '{n} nepatikrintos taisyklės', '{n} nepatikrintų taisyklių'] };
  const sumTxt = (c, keys) => keys.map((k) => N.tp(c[k], SUM_FORMS[k], { n: c[k] })).join(', ');
  const plural = (n, a, b, c) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 9 && (n % 100 < 10 || n % 100 >= 20) ? b : c);
  const badgeHTML = (e) => (e ? `<span class="ecls" style="background:${e.color}">${e.cls}</span>` : '<span class="ecls" style="background:#9aa0a8">–</span>');

  /* ---------- Plotų lentelė pagal LT sąvokas – core/areas.js (V2-E2) ---------- */
  const areaRows = CA.table, areaTable = CA.tableHTML;

  /** Sklypo rodikliai: reikšmė iš modelio, taikoma riba ir būsena (rodoma ir be ribų – informacijai). */
  function siteInfoHTML(p) {
    const S = siteReg(p), ok = (b) => (b == null ? '' : b ? '<b class="rg-ok">✓</b>' : '<b class="rg-bad">✕</b>');
    const rows = siteInfoRows(p, (t) => `<small>${t}</small>`);
    return `<table class="atab rgtab"><tr><th>Rodiklis</th><th>Projekte</th><th>Riba</th><th></th></tr>${rows.map((r) => `<tr${r[4] ? ` class="${r[4]}"` : ''}><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${ok(r[3])}</td></tr>`).join('')}</table>
      <p class="mu builder-only" style="font-size:12px">Ribos – iš „Išorė ir aplinka → Sklypo reglamentas“; „STR“ – bendroji norma, kai detalusis planas nenustato (STR 2.02.12:2026 1 priedas, 10 p.). Aukštis – nuo žemiausios žemės prie namo (${N.fmtN(S.ground / 100, 2)} m nuo ±0,00); kietosios dangos ${f1(S.hard)} m².</p>`;
  }
  /** Sklypo rodiklių eilutės [pavadinimas, reikšmė, riba, atitinka|null]; sm – smulkaus teksto žymė (HTML arba PDF). */
  function siteInfoRows(p, sm) {
    const S = siteReg(p), L = S.lim, n2 = (v) => N.fmtN(v, 2);
    const lim = (l, f) => (l ? (l.src === 'reg' ? f(l) : f(l) + ' ' + sm('STR')) : sm('nenustatyta'));
    const rows = [
      ['Sklypo plotas', f1(S.plot) + ' m²', '', null],
      ['Užstatymo tankis', N.fmtN(S.cover * 100, 1) + ' %', lim(L.cover, (l) => '≤ ' + l.v + ' %'), S.cover * 100 <= L.cover.v + 1e-6],
      ['Užstatymo intensyvumas', n2(S.intens), lim(L.intens, (l) => '≤ ' + n2(l.v)), S.intens <= L.intens.v + 1e-6, 'builder-only'], // E1.3: žargonas – tik „Statybininkams“
      ['Aukštis iki kraigo', n2(S.ridge) + ' m', lim(L.hRidge, (l) => '≤ ' + n2(l.v) + ' m'), L.hRidge ? S.ridge <= L.hRidge.v + 0.005 : null],
      ['Aukštis iki karnizo', n2(S.eave) + ' m', lim(L.hEave, (l) => '≤ ' + n2(l.v) + ' m'), L.hEave ? S.eave <= L.hEave.v + 0.005 : null],
      ['Antžeminių aukštų', String(S.floors), lim(L.floors, (l) => '≤ ' + l.v), L.floors ? S.floors <= L.floors.v : null],
      ...S.edges.map((x) => [`Iki ${DIRN[x.dir]} ribos${x.street ? ' (gatvė)' : ''}`, x.d == null ? '—' : n2(x.d) + ' m', lim(L.dist, (l) => '≥ ' + n2(l.v) + ' m') + (x.street && L.line ? ' ' + sm(`linija ${n2(L.line.v)} m${L.line.fix ? ', privaloma' : ''}`) : ''), x.d == null ? null : x.d >= L.dist.v - 0.005 && (!x.street || !L.line || (x.d >= L.line.v - 0.005 && (!L.line.fix || x.d <= L.line.v + 0.5)))]),
      ['Stogo nuolydis', S.flatRoof && !S.pitches.length ? 'plokščias' : [...new Set(S.pitches.map((a) => Math.round(a * 10) / 10))].join(', ') + '°', L.pitch ? `${L.pitch.min == null ? '' : L.pitch.min}–${L.pitch.max == null ? '' : L.pitch.max}°` : sm('nenustatyta'), L.pitch ? !(S.flatRoof && (L.pitch.min || 0) > 5) && S.pitches.every((a) => a >= (L.pitch.min == null ? 0 : L.pitch.min) - 0.01 && a <= (L.pitch.max == null ? 90 : L.pitch.max) + 0.01) : null],
      ['Želdynai', N.fmtN(S.greenShare * 100, 1) + ' % (' + f1(S.green) + ' m²)', lim(L.green, (l) => '≥ ' + l.v + ' %'), L.green ? S.greenShare * 100 >= L.green.v - 1e-6 : null],
    ];
    return rows;
  }
  /** S4: „Paprastoje“ versijoje – vienas sakinys (be formulių ir skaičiavimų); visas tekstas – po „Kodėl?“. */
  function shortText(t) {
    t = String(t || '');
    const simple = typeof document !== 'undefined' && document.body && document.body.dataset.ver !== 'builder';
    if (!simple) return t;
    const tech = /[=·³]|kNm|kN\b|cm³|W_?req|M_?Ed|S\d{3}\b|HEB|IPE|q_?d/;
    if (!tech.test(t) && t.length <= 160) return t;
    const sents = t.split(/(?<=[.!?])\s+/);
    const one = sents.find((x) => !tech.test(x)) || sents[0].replace(/\s*\(.*?\)/g, '');
    return one.length > 180 ? one.slice(0, 177).replace(/\s+\S*$/, '') + '…' : one;
  }
  /** Po radiniu: „Pataisyti“ mygtukas (jei taisymas vienareikšmis) ir paaiškinimas su šaltiniu. */
  function findingExtra(p, f, attr) {
    const ru = ruleOf(f.code), lab = fixLabel(p, f);
    let h = '<div class="nfx">';
    // „Taikyti: …“ jau yra veiksmažodis – be „Pataisyti:“ priešdėlio (kitaip „Pataisyti: Taikyti: …“)
    if (lab) h += `<button class="btn sm nfix" ${attr} title="${esc(tr('Vienas atšaukimo žingsnis (Ctrl+Z)'))}">${/^Taikyti: /.test(lab) ? esc(tr('Taikyti:')) + ' ' + esc(tr(lab.slice(9))) : esc(tr('Pataisyti:')) + ' ' + esc(tr(lab))}</button>`;
    if (f.fx2) { const l2 = fixLabel(p, Object.assign({}, f, { fx: f.fx2 })); if (l2) h += `<button class="btn sm nfix" ${attr.replace(/data-nfix(r?)=/, 'data-nfix$1-2=')}>${esc(tr(l2))}</button>`; }
    if (f.bay && N.Span && N.Span.buttonsHTML) { const m = /data-nfix(r?)="(\d+)"/.exec(attr); if (m) h += N.Span.buttonsHTML(p, f, m[1] ? 'nfr' : 'nf', +m[2]); } // T34: tarpatramio pasiūlymai
    const full = f.text && shortText(f.text) !== f.text ? `<p class="nfull">${esc(f.text)}</p>` : ''; // S4: skaičiavimai – po „Kodėl?“
    if (ru || full) h += `<details class="nwhy"><summary>${esc(tr('Kodėl?'))}</summary>${ru ? `<p>${esc(tr(ru[4]))}</p>` : ''}${full}${ru ? `<small class="builder-only">${esc(tr('Šaltinis:'))} ${esc(refOf(ru, edition(p)))}</small>` : ''}</details>`;
    return h + '</div>';
  }
  const opt = (v, cur, label) => `<option value="${v}"${String(v) === String(cur) ? ' selected' : ''}>${label}</option>`;
  const SUIT_CLS = { ok: 'fs-ok', mid: 'fs-mid', bad: 'fs-bad' };
  /** Henv ir Kers eilutė energijos skydeliui: Henv – tikrinama A++ sąlyga; Kers – apytikslis rodiklis (2.613 formulė e-seime – paveikslas). */
  function kersHTML(p, e) {
    if (!e || e.Kers == null) return '';
    const okH = e.Henv <= e.HenvA + 1e-6;
    let h = `<p class="mu builder-only" style="font-size:12.5px;margin-top:8px">Sandarumas n50 = ${N.fmtN(e.n50, 1)} 1/h (A++ ≤ 0,6), rekuperatorius η = ${e.etaRec != null ? N.fmtN(e.etaRec, 2) : '—'} (A++ ≥ 0,80). Atitvarų šilumos nuostoliai Henv = <b>${Math.round(e.Henv)} W/K</b> (A++ norma ${Math.round(e.HenvA)} W/K – ${okH ? 'atitinka' : 'viršija'}; STR 2.01.02:2016 2 priedo 88 p., 6–7 lentelės). `;
    h += `Atsinaujinančios energijos rodiklis Kers ≈ <b>${N.fmtN(Math.min(e.Kers, 9.99), 2)}</b> (A++ reikia > 1 – ${e.Kers > 1 ? 'atitinka' : 'neatitinka'}; apytikslis įvertis, tikslinama)`;
    if (e.Kers <= 1 && !(p.utilities && +p.utilities.solar >= 3)) {
      const e3 = energy(variant(p, (q) => { q.utilities = Object.assign({}, q.utilities || {}, { solar: 3 }); }));
      h += e3 && e3.Kers > 1 ? '; su ~3 kW saulės elektrine Kers > 1' : '; Kers > 1 reikėtų didesnės saulės elektrinės ar efektyvesnio šildymo';
    }
    return h + '.</p>';
  }
  const ui = {
    /** Eksterjero žingsnio blokas: šiltinimas, šildymas, pamatų palyginimas. */
    extBlock(app) {
      const p = app.p, ex = p.exterior || {};
      const U = Object.assign({ solar: 0, heat: 'INZ-02', recup: true }, p.utilities || {});
      const I = N.insulOf(p), e = C.energy(p);
      const base = hasBasement(p);
      const T = N.INSUL_TYPES;
      let h = `<div class="eext"><h2>Šiltinimas</h2>`;
      h += `<div class="g2"><label class="f">Sienos<select id="fe-insw">${N.INSUL_WALL.map((t) => opt(t, I.wall, t + ' cm')).join('')}</select></label>`;
      h += `<label class="f">Medžiaga<select id="fe-inst">${I.types.map((k) => opt(k, I.type, T[k].name)).join('')}</select></label></div>`;
      h += `<div class="g2"><label class="f">Stogas<select id="fe-insr">${N.INSUL_ROOF.map((t) => opt(t, I.roof, t + ' cm')).join('')}</select></label>`;
      h += `<label class="f">Grindys ant grunto<select id="fe-insf"${base ? ' disabled title="Su rūsiu – pagal rūsio sprendinį"' : ''}>${N.INSUL_FLOOR.map((t) => opt(t, I.floor, t + ' cm')).join('')}</select></label></div>`;
      const why = [];
      if (!I.plaster) why.push('ventiliuojamam fasadui EPS netinka (degumas)');
      if (ex.structure === 'SIE-04') why.push('mediniam karkasui PIR netinka (garų izoliacija iš lauko pusės)');
      if (e) h += `<p class="mu" style="font-size:12px">U, W/(m²·K): sienos ${N.fmtN(e.uWall, 3)} · stogas ${N.fmtN(e.uRoof, 3)} · grindys ${N.fmtN(e.uFloor, 3)}${why.length ? '. ' + why.join('; ').replace(/^./, (c) => c.toUpperCase()) : ''}.</p>`;
      h += `</div><div class="eext"><h2>Šildymas</h2>`;
      h += `<div class="g2"><label class="f">Šilumos šaltinis<select id="fe-heat">${Object.entries(N.HEATING).map(([k, v]) => opt(k, e ? e.heat : U.heat, v.short)).join('')}</select></label>`;
      const pvs = N.PV_SIZES.includes(+U.solar || 0) ? N.PV_SIZES : [...N.PV_SIZES, +U.solar].sort((a, b) => a - b);
      h += `<label class="f">Saulės elektrinė<select id="fe-pv">${pvs.map((k) => opt(k, +U.solar || 0, k ? k + ' kW' : 'Nėra')).join('')}</select></label></div>`;
      // Sparta: šildymo ir pamatų palyginimai – ~10 sąmatų projekto kopijose; skaičiuojami ne per commit, o fone (~600 ms po
      // paskutinio keitimo), tada skydelis perpiešiamas. Jau suskaičiuoti (ta pati _rev ir kainų versija) – rodomi iškart.
      const cmpReady = ready(p, 'h') && ready(p, 'f');
      if (!cmpReady) {
        h += `<p class="mu" data-nwait="ext" style="font-size:12px">${esc(tr('Skaičiuojamas šildymo ir pamatų palyginimas…'))}</p>`;
        const rv = revOf(p);
        let waitN = 0;
        const run = () => later('ext', () => {
          if (app.p !== p || revOf(p) !== rv || !document.querySelector('#pb [data-nwait="ext"]')) return; // skydelis jau kitas
          const a = document.activeElement;
          if (a && a.closest && a.closest('#pb') && /^(SELECT|INPUT|TEXTAREA)$/.test(a.tagName) && waitN++ < 3) return run(); // vartotojas renkasi – dar palaukti
          C.heatings(p); C.foundations(p);
          app.renderPanel();
        });
        run();
      }
      const hs = cmpReady ? C.heatings(p) : null;
      if (hs) {
        h += `<table class="atab ftab"><tr><th>Šaltinis</th><th>Kaina*</th><th>Per metus</th><th>AEI</th><th>Klasė</th></tr>`;
        h += hs.map((r) => `<tr class="${r.cur ? 'hi' : ''}"><td>${esc(r.name)}</td><td>${N.fmtT(r.price)}</td><td>${N.fmtE(r.year)}</td><td>${Math.round(r.ren * 100)} %</td><td><span class="ecls sm" style="background:${(CLASSES.find((c) => c[0] === r.cls) || CLASSES[8])[2]}">${r.cls}</span></td></tr>`).join('');
        h += `</table><p class="mu" style="font-size:12px">* visa inžinerijos dalis (su grindiniu šildymu, rekuperacija, saulės elektrine). AEI – atsinaujinanti energija; A++ reikia daugiau nei 50 %. ${esc((N.HEATING[e ? e.heat : 'INZ-02'] || {}).note || '')}</p>`;
      }
      const fd = cmpReady ? C.foundations(p) : null;
      if (fd) {
        h += `</div><div class="eext"><h2>Pamatų palyginimas</h2>`;
        h += `<table class="atab ftab"><tr><th>Pamatai</th><th>Kaina</th><th>Nuostoliai</th><th>Sklypui</th></tr>`;
        h += fd.rows.map((r) => `<tr class="${r.cur ? 'hi' : ''}"><td>${r.id !== 'basement' && !r.cur ? `<button class="lnk" data-nfnd="${r.id}">${esc(r.name)}</button>` : esc(r.name)}${r.indicative ? `<small>orientacinė kaina, +${f1(r.extra)} m² ploto</small>` : ''}</td><td>${N.fmtT(r.price)}</td><td>${N.fmtN(Math.round(r.kwh), 0)} kWh<small>~${N.fmtE(r.eur)} / m.</small></td><td><i class="${SUIT_CLS[r.suit[0]]}"></i>${esc(r.suit[1])}</td></tr>`).join('');
        h += `</table><p class="mu" style="font-size:12px">Nuostoliai – per grindis ir pamatų mazgą per metus. ${fd.dz > 0 ? `Aukščių skirtumas po namu ~${f1(fd.dz / 100)} m (pagal sklypo reljefą).` : 'Sklypas lygus. Reljefą galite nurodyti įrankiu „Aukščio taškas“.'}${fd.base ? ' Su rūsiu grindų nuostoliai skaičiuojami per rūsio grindis ir sienas.' : ''}</p>`;
      }
      return h + '</div>';
    },
    /** Patalpos skydelio blokas: šviesa, langų kryptys, aukštis po šlaitu, šios patalpos pastabos. */
    roomInfo(app, r) {
      const p = app.p;
      if (N.isOutdoor(r) || r.pts.length < 3) return '';
      const a = N.roomNetArea(p, r), rh = roomHeights(p, r);
      const wins = roomOpenings(p, r).filter((x) => x.o.kind === 'window' && x.ext);
      const wa = wins.reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0) + roomOpenings(p, r).filter((x) => x.o.kind === 'door' && x.ext && ((N.DOOR_TYPES || {})[x.o.type] || {}).style === 'glass').reduce((s, x) => s + (0.7 * x.o.w * x.o.h) / 1e4, 0); // FABLE-B (S40): stiklinės lauko durys – šviesa
      const need = LIGHT.includes(r.type);
      const ratio = a > 0 ? wa / a : 0;
      const cls = !need ? '' : ratio >= 1 / lightK(p, r.type, false) ? 'ok' : ratio >= R.lightErr ? 'mid' : 'bad';
      const dirs = [...new Set(wins.map((x) => dirOf(windowAz(p, x))))];
      const sun = wins.some((x) => sunny(windowAz(p, x)));
      let h = `<div class="nroom"><h2>Normos</h2>`;
      h += `<div class="nri"><span>Langų ir grindų santykis</span><b class="${cls}">${wa > 0 ? '1:' + N.fmtN(1 / ratio, 1) : 'langų nėra'}</b><small>${f1(wa)} m² langų / ${f1(a)} m² grindų${need ? ` · ${edition(p).old ? 'reikia' : 'rekomenduojama'} ≥ 1:${lightK(p, r.type, false)}` : ''}</small></div>`;
      if (wins.length) h += `<div class="nri"><span>Langų kryptys</span><b class="${sun ? 'ok' : ''}">${dirs.join(', ')}</b><small>${sun ? 'tiesioginė saulė (PR–PV)' : 'be tiesioginės saulės'}</small></div>`;
      if (rh.sloped) h += `<div class="nri"><span>Laisvas aukštis</span><b>${f1(rh.min / 100)}–${f1(rh.max / 100)} m</b><small>iš jų žemesnė nei 1,6 m – ${f1(a * rh.low)} m² (į plotą neįskaičiuojama)${classOf(r) === 'gyv' ? ` · ≥ 2,3 m – ${Math.round(rh.okLiving * 100)} % ploto` : ''}</small></div>`;
      const mine = C.check(p).filter((f) => f.roomId === r.id);
      app._nfr = mine;
      // kritikas 4 (5): ką reiškia ⚠ ženklas plane (oranžinis – įspėjimas, raudonas – klaida) ir kaip pataisyti
      const live = (liveIssues(p, r.level).get(r.id) || []).filter((f) => !softOf(f));
      if (live.length) { const er = live.some((f) => f.severity === 'klaida'); h += `<p class="nwarnwhy ${er ? 'e' : 'w'}"><b>⚠ ${esc(er ? tr('Raudonas ženklas plane – klaida') : tr('Oranžinis ženklas plane – įspėjimas'))}</b> ${esc(tr('Patalpa neatitinka normos (pvz. per maža ar per siaura po sienos tempimo). Žemiau – kas negerai ir kaip pataisyti: mygtukas „Pataisyti“ (jei yra) arba patraukite sieną atgal (Ctrl+Z – atšaukti).'))}</p>`; }
      if (mine.length) h += `<div class="nlist">${mine.map((f, k) => `<div class="nf ${sevUI(f)[1]}"${softOf(f) ? ' data-nsoft="1"' : ''}><em>${esc(tr(sevUI(f)[0]))}</em><b>${esc(titleUI(f))}</b><small>${esc(f.fix)}</small></div>` + findingExtra(p, f, 'data-nfixr="' + k + '"')).join('')}</div>`;
      return h + '</div>';
    },
    /** Eksterjero laukų pakeitimai. Grąžina true, jei laukas mūsų. */
    input(app, id, v, live) {
      if (!/^fe-/.test(id)) return false;
      if (live) return true;
      const p = app.p, ex = p.exterior;
      const U = (p.utilities = Object.assign({ water: 'city', sewer: 'city', solar: 0, recup: true }, p.utilities || {}));
      if (id === 'fe-insw') ex.insWall = +v;
      else if (id === 'fe-inst') ex.insType = v;
      else if (id === 'fe-insr') ex.insRoof = +v;
      else if (id === 'fe-insf') ex.insFloor = +v;
      else if (id === 'fe-heat') U.heat = v;
      else if (id === 'fe-pv') U.solar = +v;
      app.commit();
      return true;
    },
    block(app) {
      const p = app.p;
      const e = C.energy(p), list = C.check(p), A = C.areas(p);
      const sc = summaryCounts(p, list, []), ne = sc.klaida, nw = sc['įspėjimas'], nu = sc.nepatikrinta;
      let h = `<div class="nrm"><h2>Normos ir energija</h2>`;
      if (e) h += `<div class="erow">${badgeHTML(e)}<div><b>Energinė klasė ${e.cls}${e.passA ? '' : ' – reikia A++'}</b><span>Šildymui ~${Math.round(e.qh)} kWh/m² per metus · ~${N.fmtE(e.costYear)} per metus šildymui ir karštam vandeniui</span></div></div>`;
      h += areaTable(A, true, p);
      { const nfx = fixable(p, list).length; if (nfx) h += `<button class="btn pri w" data-act="nfixall" style="margin-bottom:6px" title="${esc(tr('Pritaikomi visi saugūs pataisymai; vienas atšaukimo žingsnis (Ctrl+Z)'))}">${esc(tr('Pataisyti visus ({n})', { n: nfx }))}</button>`; }
      h += `<button class="btn w ${ne ? 'nerr' : ''}" data-act="norms">${ne ? sumTxt(sc, ['klaida']) + (nw ? ', ' : '') : ''}${nw ? sumTxt(sc, ['įspėjimas']) : ne ? '' : 'Klaidų nerasta'}${nu ? ', ' + sumTxt(sc, ['nepatikrinta']) : ''} · Plačiau</button></div>`;
      return h;
    },
    panel(app) {
      const p = app.p;
      const e = C.energy(p), list = C.check(p), A = C.areas(p);
      app._nf = list;
      let h = `<div><button class="btn sm" data-act="normsback">← Sąmata</button><h2 style="margin-top:12px">Normos ir energija</h2><p class="mu">Supaprastinta patikra pagal Lietuvos statybos reglamentus (STR). Tai ne oficiali ekspertizė – prieš statant projektą tikrina architektas.</p></div>`;
      if (e) {
        h += `<div><h2>Energinis naudingumas</h2><div class="erow">${badgeHTML(e)}<div><b>Klasė ${e.cls} (projektinis įvertis)</b><span>${e.passA ? 'Atitinka naujų namų reikalavimą (nuo 2021 m. – A++).' : 'Nuo 2021 m. nauji namai Lietuvoje turi būti A++ klasės. Šis projektas dar neatitinka.'}</span></div></div>`;
        if (e.blocks.length) h += `<div class="warn">Šilumos poreikis atitiktų A++, bet ${e.blocks.join('; ')}.</div>`;
        h += `<div class="kpi"><div class="hi"><b>${Math.round(e.qh)} kWh/m²</b><span>šildymo poreikis per metus</span></div><div><b>${N.fmtE(e.costYear)}</b><span>per metus šildymui ir karštam vandeniui</span></div><div><b>${Math.round(e.renewShare * 100)} %</b><span>atsinaujinanti energija</span></div><div><b>${N.fmtN(e.C1, 2)} / ${N.fmtN(e.C2, 2)}</b><span>C1 / C2 rodikliai (A++: C1 < 0,30, C2 ≤ 0,70)</span></div></div>`;
        h += kersHTML(p, e);
        const parts = [['Sienos', e.el.walls.ua], ['Langai', e.el.windows.ua], ['Stogas', e.el.roof.ua], ['Grindys ir pamatai', e.el.floor.ua + e.el.edge.ua], ['Durys', e.el.doors.ua + e.el.garage.ua], ['Šiluminiai tilteliai', e.Hbridge], ['Vėdinimas', e.Hve]];
        const mx = Math.max(...parts.map((x) => x[1]));
        h += `<p class="mu" style="margin-top:10px">Kur namas praranda šilumą:</p><div class="eloss">${parts.map(([n, v]) => `<div><span>${n}</span><i><b style="width:${(v / mx) * 100}%"></b></i><em>${Math.round((v / e.H) * 100)} %</em></div>`).join('')}</div>`;
        if (N.Eng && N.Eng.monthlyHTML) h += N.Eng.monthlyHTML(p, e); // mėnesinis metodas ir diagrama (engineering.js)
        const imp = C.improve(p);
        if (imp.length) h += `<p class="mu" style="margin-top:10px">Kaip pagerinti:</p><div class="eimp">${imp.map((x) => `<div><button class="btn sm" data-nimp="${x.key}">Taikyti</button><b>${esc(x.name)}</b><span>${x.cost >= 0 ? '+' : '−'}${N.fmtT(Math.abs(x.cost))}${x.gain > 0 ? ` · klasė ${x.from} → ${x.to}` : ''}${x.dYear > 30 ? ` · −${N.fmtE(x.dYear)} per metus` : ''}</span></div>`).join('')}</div>`;
        h += `<p class="mu builder-only" style="font-size:12px">Skaičiuota: sienų U = ${N.fmtN(e.uWall, 3)} (${e.ins.wall} cm), stogo ${N.fmtN(e.uRoof, 3)} (${e.ins.roof} cm), grindų ${N.fmtN(e.uFloor, 3)} W/(m²·K); ${esc(N.HEATING[e.heat].name.toLowerCase())}; ${e.recup ? 'rekuperacija 80 %' : 'natūralus vėdinimas'}; sandarumas n50 = ${N.fmtN(e.n50, 1)} 1/h; vėdinimas ${N.fmtN(STR_A.vo, 1)} m³/(h·m²) (${Math.round(e.qv)} m³/h), ventiliatoriai ${N.fmtN(e.fanW || 0, 2)} Wh/m³; A++ ribos (STR 2.01.02:2016 15 p., 1, 6, 7 ir 10 lentelės): C1 < 0,30, C2 ≤ 0,70, Henv ≤ Henv(A++), U sienų ≤ 0,11, stogo ≤ 0,10, grindų ≤ 0,12, langų ≤ 0,8, n50 ≤ 0,6, rekuperatorius ≥ 0,80, ventiliatoriai ≤ 0,45 Wh/m³, Kers > 1; saulės pritekėjimas pagal langų kryptis (${Object.entries(e.sol).sort((a, b) => b[1].a - a[1].a).map(([k, v]) => k + ' ' + f1(v.a) + ' m²').join(', ')}); neatsinaujinanti pirminė energija ~${Math.round(e.ep)} kWh/m² (fPRn: elektra 2,3, dujos 1,1, biokuras 0,2 – 2.18 lentelė); mėnesinis balansas pagal STR klimatą (2.6 lentelė, D1-209) ir saulės spinduliuotę (2.33–2.35 lentelės); C1 – palyginus su atskaitiniu C klasės pastatu (norminė pirminė ~${Math.round(e.qRef)} kWh/m²); elektra 0,25 €/kWh.</p></div>`;
      }
      h += `<div><h2>Plotai</h2>${areaTable(A, false, p)}</div>`;
      if (p.site) h += `<div><h2>Sklypo rodikliai</h2>${siteInfoHTML(p)}</div>`;
      // V2 (S3): suvestinė ir baldų radiniai – iš išvesties objekto D (N.Core.derive → D.norms: tas pats check, furnItems, summaryCounts)
      const DN = N.Core && N.Core.derive ? N.Core.derive(p).norms : null;
      const furn = DN ? DN.furn : furnItems(p), sc = DN ? DN.counts : summaryCounts(p, list, furn);
      h += `<div><h2>Normų patikra</h2><p class="mu" data-nsum="${sc.shown}">${sumTxt(sc, ['klaida', 'įspėjimas', 'patarimas'])}${sc.nepatikrinta ? ', ' + sumTxt(sc, ['nepatikrinta']) : ''}. Spustelėkite eilutę – parodysime vietą plane.</p>` + fixAllHTML(app, list);
      const groups = new Map();
      list.forEach((f, i) => { const k = f.level == null ? 'all' : f.level; if (!groups.has(k)) groups.set(k, []); groups.get(k).push([f, i]); });
      [...groups.keys()].sort((a, b) => (a === 'all' ? 99 : a) - (b === 'all' ? 99 : b)).forEach((k) => {
        h += `<p class="ngh">${k === 'all' ? 'Visam namui' : esc(N.levelName(k))}</p><div class="nlist">`;
        groups.get(k).forEach(([f, i]) => {
          const [lab, cls] = SEV[f.severity];
          h += `<button class="nf ${cls}${app.sel && f.roomId && app.sel.id === f.roomId ? ' on' : ''}" data-nf="${i}" title="${esc(f.text)}"><em>${lab}</em><b>${esc(f.title)}</b><span>${esc(shortText(f.text))}</span><small>${esc(f.fix)}</small></button>` + findingExtra(p, f, 'data-nfix="' + i + '"');
        });
        h += '</div>';
      });
      const cl = checklist(p), unc = cl.filter((c) => c.state === 'nepatikrinta'), kst = stateCounts(cl);
      if (!list.length) h += `<p class="mu">${unc.length ? 'Klaidų nerasta, bet dalis taisyklių nepatikrinta (žr. žemiau).' : 'Klaidų nerasta.'}</p>`;
      if (unc.length) { // N1: trūksta duomenų – „Nepatikrinta“, ne „Atitinka“
        h += `<p class="ngh">${esc(tr('Nepatikrinta – trūksta duomenų'))}</p><div class="nlist">`;
        const shown = new Set(); // veiksmų mygtukai – tik pirmoje tos rūšies eilutėje
        unc.forEach((c) => { h += `<div class="nf nk-u" data-nunc="${esc(c.codes[0])}">${N.UI ? N.UI.badge('unchecked') + (/patikrinti|prielaida|tikslinam/i.test(c.ref) ? ' ' + N.UI.badge('assume') : '') : `<em>${esc(tr('Nepatikrinta'))}</em>`}<b>${esc(c.name)}</b><span>${esc(c.reason)}</span>${uncAct(c, shown)}</div>`; });
        h += '</div>';
      }
      h += furnGroup(app, furn);
      h += `</div><div><h2>Normų ataskaita</h2><p class="mu" data-nstate="${kst.taikoma}">${esc(stateSumTxt(kst))}. Ataskaitą su visų taisyklių būsena galite pridėti prie užklausos statybininkui ar architektui.</p><div class="row"><button class="btn" data-act="nrep-print">Spausdinti ataskaitą</button><button class="btn" data-act="nrep-csv">Atsisiųsti CSV</button></div>`;
      return h + '</div>';
    },
    /** Kviečiama po kiekvieno skydelio perpiešimo: ženkliukas ant „Sąmata“ žingsnio ir plano žymėjimas. */
    badge(app) {
      const p = app.p;
      if (!p) return;
      const li = document.querySelector('#steps li[data-step="cost"]');
      const open = app.step === 'cost' && app.normsOpen;
      if (app.plan) {
        const nf = open ? new Set(C.check(p).filter((f) => f.roomId && f.severity !== 'patarimas').map((f) => f.roomId)) : null;
        const prev = app.plan.flag;
        app.plan.flag = nf && nf.size ? nf : null;
        if (!!prev !== !!app.plan.flag) app.plan.renderSoon ? app.plan.renderSoon() : app.plan.render();
      }
      if (!li) return;
      clearTimeout(ui._bt);
      ui._bt = setTimeout(() => {
        const n = indoor(p).length ? count(C.check(p).filter((f) => !softOf(f)), 'klaida') : 0; // kritikas 2 (12): patalpa be lango – pasiūlymas
        let b = li.querySelector('.nbad');
        if (!n) { if (b) b.remove(); return; }
        if (!b) { b = document.createElement('b'); b.className = 'nbad'; li.appendChild(b); }
        b.textContent = n;
        b.title = plural(n, 'normų klaida', 'normų klaidos', 'normų klaidų');
      }, 250);
    },
    /** Skydelio mygtukai. Grąžina true, jei paspaudimas apdorotas. */
    click(app, b) {
      const d = b.dataset;
      if (d.act === 'norms') { app.normsOpen = true; app.renderPanel(); document.getElementById('pb').scrollTop = 0; return true; }
      if (d.act === 'normsback') { app.normsOpen = false; app.renderPanel(); return true; }
      if (d.nimp) { applyImprove(app, d.nimp); return true; }
      if (d.act === 'nfixall') { applyAll(app); return true; }
      if (d.ngo) { // schema 2: šiaurė ir sklypo patvirtinimas – „Išorė ir aplinka“ skydelio laukas arba tiesioginis patvirtinimas
        const S = app.p.site = app.p.site || {};
        if (d.ngo === 'north0') { S.north = 0; app.commit(); return true; }
        if (d.ngo === 'site-ok') { S.confirmed = true; S.confirmedBy = 'user'; app.commit(); return true; }
        const id = d.ngo === 'north' ? 'f-north' : 'f-sw';
        app.normsOpen = false;
        if (app.step !== 'ext') app.setStep('ext'); else app.renderPanel();
        setTimeout(() => { const el = document.getElementById(id); if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); } }, 80);
        return true;
      }
      if (d.act === 'nfixall-undo') { app._fixAll = null; if (app.undo) app.undo(); return true; }
      if (d.nfix != null) { if (app._nf) applyFix(app, app._nf[+d.nfix]); return true; }
      if (d['nfix-2'] != null || d.nfix2 != null) { const f = app._nf && app._nf[+(d.nfix2 != null ? d.nfix2 : d['nfix-2'])]; if (f && f.fx2) applyFix(app, Object.assign({}, f, { fx: f.fx2 })); return true; }
      if (d.nfixr != null) { if (app._nfr) applyFix(app, app._nfr[+d.nfixr]); return true; }
      if ((d.nspan != null || d.nspansec != null) && N.Span) return N.Span.click(app, d); // T34: pasiūlymas ar pjūvis
      if (d.act === 'nrep-csv') { download(fileBase(app.p) + '.csv', reportCSV(app.p), 'text/csv;charset=utf-8'); return true; }
      if (d.act === 'nrep-print') {
        const url = URL.createObjectURL(new Blob([reportHTML(app.p)], { type: 'text/html;charset=utf-8' }));
        const w = window.open(url, '_blank');
        if (!w) download(fileBase(app.p) + '.html', reportHTML(app.p), 'text/html;charset=utf-8');
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        return true;
      }
      if (d.nfnd && !app.locked) { app.p.exterior.foundation = d.nfnd; app.commit(); return true; }
      if (d.nfc != null && app._nfc) {
        const x = app._nfc[+d.nfc];
        if (!x) return true;
        if (x.li !== app.level) app.setLevel(x.li);
        if (x.id) app.select({ kind: 'item', id: x.id }); else if (x.room) app.select({ kind: 'room', id: x.room }); else app.renderPanel();
        return true;
      }
      if (d.nf != null && app._nf) {
        const f = app._nf[+d.nf];
        if (!f) return true;
        if (f.str && N.Struct) { N.Struct.focus(app, f); return true; } // GRK-14: vieta plane ir 3D
        if (f.level != null && f.level !== app.level) app.setLevel(f.level);
        if (f.roomId) app.select({ kind: 'room', id: f.roomId }); else app.renderPanel();
        return true;
      }
      return false;
    },
  };

  /* ---------- PDF puslapis ---------- */
  function pdfPage(doc, p, lt0, o) {
    const money = (o && o.money) || N.fmtMoney; // T33: kainų formatas (su antkainiu – export.js perduoda o.money), be globalaus N.fmtT keitimo
    const lt = (t) => lt0(String(t).replace(/→/g, '->').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/[  ]/g, ' '));
    const e = C.energy(p), list = C.check(p), A = C.areas(p);
    const W = 297;
    // tekstas su laužymu: grąžina naują y
    const para = (txt, x, y, w, lh = 4) => { doc.splitTextToSize(lt(txt), w).forEach((ln) => { doc.text(ln, x, y); y += lh; }); return y; };
    const head = (t, x, y) => { doc.setTextColor(17, 19, 23); doc.setFontSize(11); doc.setFont('helvetica', 'bold'); doc.text(lt(t), x, y); doc.setFont('helvetica', 'normal'); };
    doc.addPage();
    doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23);
    doc.text(lt('Plotai, energija ir normų patikra'), 14, 16);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(93, 101, 115);
    doc.text(lt('Supaprastinta patikra pagal Lietuvos statybos techninius reglamentus (STR). Tai ne oficiali ekspertizė.'), 14, 22);
    // 1 stulpelis: plotai (x 14–92)
    let y = 32;
    head('Plotai', 14, y);
    y += 7; doc.setFontSize(9.5); doc.setTextColor(17, 19, 23);
    const ar = areaRows(p).rows.filter((r) => r.kind === 'total').map((r) => [r.cells[0].replace(' (išorinis kontūras)', '').replace(' (atskirai)', ''), r.raw != null ? r.raw : r.area]).concat /* TK-302: neapvalinta reikšmė – apvalinama tik rodant (buvo 103,548 → 103,55 → „103,6“) */([['Užstatymo plotas', A.footprint]]);
    ar.forEach(([n, v]) => { doc.text(lt(n), 14, y); doc.text(lt(N.fmtN(v, 1) + ' m²'), 92, y, { align: 'right' }); y += 5.6; });
    y += 2; doc.setFontSize(8.5); doc.setTextColor(93, 101, 115);
    A.levels.forEach((l) => { y = para(l.name + ': naudingasis ' + N.fmtN(l.naud, 1) + ' m², bendrasis ' + N.fmtN(l.bend, 1) + ' m²', 14, y, 78); });
    y += 2;
    y = para('Plotai – tarp vidinių sienų paviršių; dalys žemiau 1,6 m neįskaičiuojamos (STR 2.02.01:2004 4.24 p.). Bendrasis = naudingasis + negyvenamosios; terasos atskirai. Statybinis – pagal išorinį kontūrą. Užstatymo plotas sudaro ' + Math.round(A.cover * 100) + ' % sklypo.', 14, y, 78, 3.8);
    // sklypo rodikliai (CED-03): jei netelpa po plotais – atskirame puslapyje po šio
    let siteRows = null;
    if (p.site) { try { siteRows = siteInfoRows(p, (t) => '(' + t + ')'); } catch (er) { siteRows = null; } }
    const siteTable = (x0, yy, w) => {
      head('Sklypo rodikliai', x0, yy); yy += 6; doc.setFontSize(7.8);
      siteRows.forEach((r) => {
        doc.setTextColor(17, 19, 23); doc.text(lt(r[0]), x0, yy);
        doc.text(lt(String(r[1]).replace(/ \(.*\)$/, '')), x0 + w * 0.6, yy, { align: 'right' });
        doc.setTextColor(93, 101, 115); doc.text(lt(String(r[2]).replace(/\s+/g, ' ')), x0 + w * 0.64, yy);
        if (r[3] != null) { doc.setTextColor(...(r[3] ? [27, 138, 58] : [198, 40, 40])); doc.setFont('helvetica', 'bold'); doc.text(r[3] ? 'OK' : 'X', x0 + w, yy, { align: 'right' }); doc.setFont('helvetica', 'normal'); }
        yy += 4.2;
      });
      doc.setFontSize(7.5); doc.setTextColor(93, 101, 115);
      return para('(STR) – bendroji norma, kai detalusis planas nenustato (STR 2.02.12:2026 1 priedas, 10 p.). Ribos – „Sklypo reglamentas“ projekte.', x0, yy + 1, w, 3.4);
    };
    let siteLater = false;
    if (siteRows) { if (y + 10 + siteRows.length * 4.2 + 8 < 200) y = siteTable(14, y + 6, 78); else siteLater = true; }
    // 2 stulpelis: energija (x 104–200)
    if (e) {
      const x = 104, w = 96;
      let yy = 32;
      head('Energinis naudingumas', x, yy);
      yy += 4;
      const hex = e.color.replace('#', '');
      doc.setFillColor(parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16));
      doc.roundedRect(x, yy, 24, 13, 2, 2, 'F');
      doc.setTextColor(255, 255, 255); doc.setFontSize(15); doc.setFont('helvetica', 'bold'); doc.text(e.cls, x + 12, yy + 9, { align: 'center' }); doc.setFont('helvetica', 'normal');
      doc.setTextColor(17, 19, 23); doc.setFontSize(9);
      let ty = para(e.passA ? 'Atitinka A++ reikalavimą naujiems namams.' : 'Neatitinka A++ – nuo 2021 m. privaloma naujiems namams.', x + 28, yy + 4.5, w - 28);
      ty = para(`Šildymo poreikis ~${Math.round(e.qh)} kWh/m² per metus, C1 = ${N.fmtN(e.C1, 2)} (A++ < 0,30), C2 = ${N.fmtN(e.C2, 2)} (A++ ≤ 0,70).`, x + 28, ty, w - 28);
      yy = Math.max(yy + 19, ty + 2);
      doc.setTextColor(93, 101, 115); doc.setFontSize(8.5);
      yy = para(`Atsinaujinanti energija ${Math.round(e.renewShare * 100)} %. Šildymas ir karštas vanduo ~${N.fmtE(e.costYear)} per metus.`, x, yy, w);
      yy = para(`${N.HEATING[e.heat].name}${e.pv ? ', saulės elektrinė ' + Math.round(e.pv / 950) + ' kW' : ''}. Šiltinimas: sienos ${e.ins.wall} cm (${N.INSUL_TYPES[e.ins.type].name.toLowerCase()}), stogas ${e.ins.roof} cm, grindys ${e.ins.floor} cm. ${e.found.id === 'basement' ? 'Rūsys' : N.FOUNDATIONS[e.found.id]}: per grindis ir pamatus ~${N.fmtN(Math.round(e.found.kwh), 0)} kWh per metus.`, x, yy, w, 3.8) + 2;
      doc.setTextColor(17, 19, 23); doc.text(lt('Kur namas praranda šilumą:'), x, yy); yy += 5;
      const parts = [['Sienos', e.el.walls.ua], ['Langai', e.el.windows.ua], ['Stogas', e.el.roof.ua], ['Grindys ir pamatai', e.el.floor.ua + e.el.edge.ua], ['Durys', e.el.doors.ua + e.el.garage.ua], ['Šiluminiai tilteliai', e.Hbridge], ['Vėdinimas', e.Hve]];
      const mx = Math.max(...parts.map((q) => q[1]));
      parts.forEach(([n, v]) => {
        doc.setTextColor(93, 101, 115); doc.text(lt(n), x, yy);
        doc.setFillColor(35, 64, 255); doc.rect(x + 32, yy - 2.6, Math.max(0.5, (v / mx) * 42), 3, 'F');
        doc.text(Math.round((v / e.H) * 100) + ' %', x + 90, yy, { align: 'right' });
        yy += 5;
      });
      const imp = C.improve(p);
      if (imp.length) {
        yy += 2; doc.setTextColor(17, 19, 23); doc.text(lt('Kaip pagerinti:'), x, yy); yy += 5;
        doc.setTextColor(93, 101, 115);
        imp.forEach((q) => { yy = para('• ' + q.name + ': ' + (q.cost >= 0 ? '+' : '−') + money(Math.abs(q.cost)) + (q.gain > 0 ? ', klasė ' + q.from + ' → ' + q.to : ''), x, yy, w, 3.8) + 1; });
      }
    }
    // 3 stulpelis: patikra (x 210–283)
    const x2 = 210, w2 = W - 14 - x2;
    let y2 = 32;
    head('Normų patikra', x2, y2);
    y2 += 6; doc.setFontSize(8.5);
    const ne = count(list, 'klaida'), nw = count(list, 'įspėjimas'), nu = checklist(p).filter((c) => c.state === 'nepatikrinta').length;
    doc.setTextColor(93, 101, 115); doc.text(lt(`Klaidų: ${ne}, įspėjimų: ${nw}, nepatikrinta taisyklių: ${nu}`), x2, y2); y2 += 6;
    const col = { klaida: [198, 40, 40], 'įspėjimas': [194, 116, 0], patarimas: [93, 101, 115] };
    for (const f of list) {
      if (y2 > 196) { doc.text('…', x2, y2); break; }
      doc.setTextColor(...col[f.severity]); doc.setFont('helvetica', 'bold');
      y2 = para(f.title, x2, y2, w2, 3.8);
      doc.setFont('helvetica', 'normal'); doc.setTextColor(93, 101, 115);
      const s = doc.splitTextToSize(lt(f.fix), w2).slice(0, 3);
      s.forEach((ln) => { doc.text(ln, x2, y2); y2 += 3.6; });
      y2 += 2.4;
    }
    if (siteLater) {
      doc.addPage();
      doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23); doc.text(lt('Sklypo rodikliai ir reglamentas'), 14, 16); doc.setFont('helvetica', 'normal');
      siteTable(14, 30, 130);
    }
    pdfChecklist(doc, p, lt, para, head);
  }

  /** Antras puslapis: visų taisyklių sąrašas su būsena (tas pats kaip „Normų ataskaita“). */
  function pdfChecklist(doc, p, lt, para, head) {
    const cl = checklist(p);
    const col = { neatitinka: [198, 40, 40], atitinka: [27, 138, 58], nepatikrinta: [106, 75, 196], netaikoma: [154, 160, 168] };
    doc.addPage();
    doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23);
    doc.text(lt('Normų ataskaita'), 14, 16);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(93, 101, 115);
    doc.text(lt(`${stateSumTxt(stateCounts(cl))}.`), 14, 22);
    doc.text(lt('„Nepatikrinta“ – trūksta duomenų, taisyklė nelaikoma atitinkančia. Supaprastinta patikra pagal STR, ne oficiali ekspertizė.'), 14, 26);
    let y = 33;
    const cols = () => {
      doc.setFontSize(8); doc.setTextColor(93, 101, 115);
      doc.text('Nr.', 14, y); doc.text(lt('Taisyklė'), 22, y); doc.text(lt('Būsena'), 104, y); doc.text(lt('Pastabos'), 128, y);
      y += 2; doc.setDrawColor(223, 226, 230); doc.line(14, y, 283, y); y += 4.5;
    };
    cols();
    // R23: eilutės aukštis suskaičiuojamas prieš piešiant – netelpanti eilutė visa keliama į kitą lapą (poraštės linija – 201 mm)
    const nl = (txt, w, sz) => { doc.setFontSize(sz); return doc.splitTextToSize(lt(txt), w).length; };
    const rowH = (c) => {
      const l = nl(c.name, 78, 8.5) * 3.7 + nl(c.ref, 78, 7.2) * 3.2;
      doc.setFont('helvetica', 'bold'); const m = nl(c.label, 23, 8.5) * 3.6; doc.setFont('helvetica', 'normal');
      let r = c.reason ? nl(c.reason, 155, 7.8) * 3.4 : 0;
      c.items.slice(0, 3).forEach((f) => { r += nl(f.title + ' – ' + f.fix, 155, 7.8) * 3.4; });
      if (c.items.length > 3) r += 3.4;
      return Math.max(l, r, m);
    };
    cl.forEach((c, i) => {
      if (y + rowH(c) > 201.5) {
        doc.addPage(); doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23); doc.text(lt('Normų ataskaita (tęsinys)'), 14, 16); doc.setFont('helvetica', 'normal');
        y = 25; cols();
      }
      const y0 = y;
      doc.setFontSize(8.5); doc.setTextColor(17, 19, 23);
      doc.text(String(i + 1), 14, y);
      let yl = para(c.name, 22, y, 78, 3.7);
      doc.setFontSize(7.2); doc.setTextColor(93, 101, 115); yl = para(c.ref, 22, yl, 78, 3.2);
      doc.setFontSize(8.5); doc.setFont('helvetica', 'bold'); doc.setTextColor(...col[c.state]);
      let ys = y0; doc.splitTextToSize(lt(c.label), 23).forEach((ln) => { doc.text(ln, 104, ys); ys += 3.6; }); doc.setFont('helvetica', 'normal');
      doc.setTextColor(93, 101, 115); doc.setFontSize(7.8);
      let yr = y0;
      if (c.reason) yr = para(c.reason, 128, yr, 155, 3.4);
      c.items.slice(0, 3).forEach((f) => { yr = para(f.title + ' – ' + f.fix, 128, yr, 155, 3.4); });
      if (c.items.length > 3) yr = para(`… ir dar ${c.items.length - 3}`, 128, yr, 155, 3.4);
      y = Math.max(yl, yr, ys) + 1.6;
      doc.line(14, y - 1.8, 283, y - 1.8); y += 2;
    });
  }

  N.areaTable = areaRows;
  N.Norms = { siteFit: { plan: (p, need) => siteFitPlan(p, need), shift: shiftSite }, siteReg: (p) => siteReg(p), REG_FIELDS, coverSTR, edition, lightK, EDITION_CUT: ED_CUT, EDITION_DIFF: ED_DIFF, refOf: (code, p) => { const u = ruleOf(code); return u ? refOf(u, edition(p)) : ''; }, siteInfoHTML: (p) => siteInfoHTML(p), siteInfoRows: (p, sm) => siteInfoRows(p, sm || ((t) => t)), areaTable: areaRows, planOverlay, liveIssues, roomChecks, applyFix, fixLabel, applyAll, fixable: (p) => fixable(p, C.check(p)), doorPlan, winPlan, fitWindow, netArea, lowPart, RULE_LIST: CHECKS, areas,
    /** Rodomas patalpos plotas (be žemesnių nei 1,6 m dalių) – sumos sutampa su naudinguoju / bendruoju plotu. */
    roomArea: CA.roomArea,
    /** Aukšto plotai iš N.Norms.areas: {naud, bend, gyv, pag, neg, gross}. */
    summaryCounts, furnItems, // furnItems – baldų patikros radiniai normų skydeliui (N.Core.derive → D.norms.furn)
    levelArea: CA.levelArea, check, checklist, stateCounts, STATES: STATE, siteKnown, reportCSV, reportHTML, roomHeights, energy, classify: (m) => { const r = classify(m); return { cls: r.cls[0], failA: r.failA }; }, insulAuto, STR_ENERGY: STR_A, fitHenv, improve, improveCands, applyImprove, foundations, buildingHeight, pdfPage, ui, cached: C, classOf, RULES: R };
  // U lentelės šilumos nuostoliams pagal patalpas (engineering.js, EN 12831) – tos pačios reikšmės kaip energiniame naudingume
  N.Norms.U = { win: U_WIN, winOf: U_WIN_OF, door: U_DOOR, floorF: FLOOR_F, psiFound: PSI_FOUND, bridge: DT_BRIDGE, vo: STR_A.vo, fanW: STR_A.fanModel, eta: 0.8, nInf: (recup) => (recup ? STR_A.n50Model.recup : STR_A.n50Model.natural) / 20, str: STR_A, hdd: HDD, seasonH: SEASON_H, qInt: 2.5, aT: 4 };
  /** Sparta: šildymo ir pamatų palyginimai skaičiuojami fone (extBlock „Skaičiuojama…“); testams ir eksportui – suskaičiuoti iškart. */
  N.Norms.primeExt = (p) => { C.heatings(p); C.foundations(p); };
})();
