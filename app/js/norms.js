/* Normos, plotai ir energija.
   Supaprastinta patikra pagal Lietuvos statybos techninius reglamentus (STR) individualiam namui.
   Tai ne oficiali ekspertizė: skaičiavimai apytiksliai, skirti klaidoms pastebėti dar projektuojant.
   API: N.Norms.areas(p), N.Norms.check(p), N.Norms.energy(p), N.Norms.improve(p), N.Norms.pdfPage(doc, p, lt),
        N.Norms.ui.block(app), N.Norms.ui.panel(app), N.Norms.ui.badge(app), N.Norms.ui.click(app, btn). */
(function () {
  const N = (window.N = window.N || {});
  const G = N.G;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const f1 = (v) => N.fmtN(v, 1);

  /* ---------- Patalpų klasifikacija (Nekilnojamojo turto kadastro ir STR sąvokos) ---------- */
  // gyvenamosios – gyventi skirti kambariai; pagalbinės – šildomos, bet ne gyvenamosios; negyvenamosios – nešildomos
  const ROOM_CLASS = {
    living: 'gyv', dining: 'gyv', bedroom: 'gyv', kids: 'gyv', office: 'gyv', cinema: 'gyv', gym: 'gyv',
    kitchen: 'pag', bath: 'pag', wc: 'pag', hall: 'pag', corridor: 'pag', wardrobe: 'pag', laundry: 'pag',
    tech: 'pag', storage: 'pag', sauna: 'pag', room: 'pag',
    garage: 'neg',
  };
  const classOf = (r) => ROOM_CLASS[r.type] || 'pag';
  const SLEEP = ['bedroom', 'kids'];
  const LIGHT = ['living', 'dining', 'bedroom', 'kids', 'office', 'kitchen'];

  /* ---------- Ribinės vertės (V2 galės papildyti) ---------- */
  const R = (N.NORM_RULES = {
    hLiving: 250, // cm, gyvenamųjų kambarių ir virtuvės aukštis (STR 2.02.01)
    hLivingAttic: 230, // cm, mansardoje
    hAux: 220, // cm, pagalbinės patalpos
    minArea: { bedroom: 8, kids: 8, living: 16, kitchen: 6, wc: 1.2, bath: 3 }, // m²
    minWidth: { bedroom: 240, kids: 240, living: 320, kitchen: 170, wc: 80, bath: 150, corridor: 90, hall: 110 }, // cm, grynasis
    lightErr: 1 / 10, lightWarn: 1 / 8, // langų ir grindų plotų santykis
    escapeW: 50, escapeH: 80, escapeSill: 120, // cm, evakuacinis langas
    extDoorW: 100, // cm, nominalus įėjimo durų plotis (~0,9 m laisvas)
    intDoorW: 80, // cm, gyvenamųjų kambarių durys
    stairW: 90, stairWErr: 80, stairRise: 20, stairGoing: 22, // cm
    siteDist: 300, // cm, iki sklypo ribos be kaimyno sutikimo
    heightTip: 850, // cm, dažna detaliųjų planų riba
    coverTip: 0.3, // užstatymo tankis
    atticMinH: 160, // cm, žemesnės dalys į naudingą plotą neįskaičiuojamos
  });

  /* ---------- Pagalbinės funkcijos ---------- */
  const lvl = (p, i) => N.getLevel(p, i) || { height: 280, slab: 30 };
  const allLevels = (p) => p.levels.map((l) => l.idx).filter((i) => N.levelPolys(p, i).length).sort((a, b) => a - b);
  const indoor = (p, li) => p.rooms.filter((r) => (li == null || r.level === li) && !N.isOutdoor(r) && r.pts.length >= 3);
  const roomAt = (p, li, pt) => indoor(p, li).find((r) => G.inPoly(pt, r.pts));
  const roomName = (r) => r.name || (N.ROOM_TYPES[r.type] || {}).name || 'Patalpa';
  const isPitched = (p) => !!(N.ROOF_TYPES[p.roof && p.roof.type] || {}).pitched;
  const rnm = (r) => '„' + roomName(r) + '“';

  /** Aukšto išorinis kontūras: patalpų plotas + pusė išorinės sienos aplink (m²). */
  function levelGross(p, li) {
    const g = N.levelGeom(p, li);
    const d = (p.settings.extWall || 40) / 2;
    let a = indoor(p, li).reduce((s, r) => s + G.absArea(r.pts), 0);
    g.loops.forEach((L, k) => {
      const hole = g.loops.some((M, j) => j !== k && G.absArea(M) > G.absArea(L) && G.inPoly(G.centroid(L), M));
      a += G.perimeter(L) * d + (hole ? -4 : 4) * d * d;
    });
    return a / 1e4;
  }

  /** Grynasis kambario plotis (trumpiausia gabarito kraštinė atėmus sienas), cm. */
  function netWidth(p, r) {
    const b = G.bbox(r.pts);
    const t = p.settings.intWall || 12;
    return Math.min(b.w, b.h) - t;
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
  // mansardos gyvenamajame kambaryje ≥ 2,3 m aukštis turi būti bent pusėje grindų ploto (STR 2.02.01).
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
    try { if (N.Terrain && N.Terrain.ground) gz = N.Terrain.ground(p, ox, oy); } catch (e) {}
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

  /* ---------- 1. Plotai ---------- */
  function areas(p) {
    const levels = allLevels(p).map((li) => {
      const L = lvl(p, li);
      const o = { li, name: N.levelName(li), gross: levelGross(p, li), gyv: 0, pag: 0, neg: 0, excluded: 0, rooms: [] };
      indoor(p, li).forEach((r) => {
        const a = N.roomNetArea(p, r);
        const cls = classOf(r);
        // Patalpų dalys, žemesnės nei 1,6 m, į plotą neįskaičiuojamos (mansardos pakraščiai)
        const counted = a * (1 - roomHeights(p, r).low);
        o.excluded += a - counted;
        o[cls] += counted;
        o.rooms.push({ id: r.id, name: roomName(r), type: r.type, cls, area: counted, low: a - counted });
      });
      o.naud = o.gyv + o.pag;
      o.all = o.naud + o.neg;
      return o;
    });
    const sum = (k) => levels.reduce((s, l) => s + l[k], 0);
    const g0 = levels.find((l) => l.li === 0);
    const terrace = p.rooms.filter((r) => r.type === 'terrace').reduce((s, r) => s + G.absArea(r.pts) / 1e4, 0);
    let roofTer = 0;
    const rt = N.ROOF_TYPES[p.roof && p.roof.type] || {};
    const ground = N.groundLevels(p);
    if (ground.length) {
      const top = N.topLevel(p);
      if (rt.terrace) roofTer += N.levelPolys(p, top).reduce((s, q) => s + G.absArea(q), 0) / 1e4 * 0.85;
      if (p.roof.exposed === 'terrace') ground.forEach((i) => {
        if (i === top) return;
        N.coverRects(N.levelPolys(p, i), N.levelPolys(p, i + 1)).forEach((q) => (roofTer += ((q[2] - q[0]) * (q[3] - q[1])) / 1e4));
      });
    }
    const site = p.site ? (p.site.w * p.site.d) / 1e4 : 0;
    const foot = g0 ? g0.gross : 0;
    return {
      levels,
      gyv: sum('gyv'), pag: sum('pag'), naud: sum('naud'), neg: sum('neg'), all: sum('all'), gross: sum('gross'), excluded: sum('excluded'),
      terrace, roofTerrace: roofTer, footprint: foot, site, cover: site ? foot / site : 0,
    };
  }

  /* ---------- 2. Normų patikra ---------- */
  function check(p) {
    const out = [];
    const add = (severity, code, title, text, fix, level = null, roomId = null) => out.push({ severity, code, title, text, fix, level, roomId });
    const U = Object.assign({ recup: true }, p.utilities || {});
    const levels = allLevels(p);
    const rooms = indoor(p);
    if (!rooms.length) return out;
    const top = N.topLevel(p);

    // --- aukščiai, plotai, pločiai, šviesa ---
    rooms.forEach((r) => {
      const L = lvl(p, r.level);
      const cls = classOf(r);
      const a = N.roomNetArea(p, r);
      const w = netWidth(p, r);
      const attic = r.level === top && r.level > 0 && isPitched(p);
      const isLivingH = cls === 'gyv' || r.type === 'kitchen';
      if (isLivingH) {
        const need = attic ? R.hLivingAttic : R.hLiving;
        if (L.height < need) add('klaida', 'height', 'Per žemos lubos: ' + roomName(r),
          `Gyvenamųjų kambarių ir virtuvės aukštis turi būti ne mažesnis kaip ${f1(need / 100)} m${attic ? ' (mansardoje)' : ''}, dabar ${f1(L.height / 100)} m (STR 2.02.01).`,
          `Padidinkite ${N.levelName(r.level).toLowerCase()} lubų aukštį iki ${need} cm.`, r.level, r.id);
      } else if (cls !== 'neg' && L.height < R.hAux) {
        add('įspėjimas', 'height', 'Žemos lubos: ' + roomName(r), `Pagalbinių patalpų aukštis rekomenduojamas ne mažesnis kaip ${f1(R.hAux / 100)} m, dabar ${f1(L.height / 100)} m.`, `Padidinkite lubų aukštį iki ${R.hAux} cm.`, r.level, r.id);
      }
      const rh = roomHeights(p, r);
      if (isLivingH && rh.sloped && rh.okLiving < 0.5) add('klaida', 'attic', 'Per mažai aukščio mansardoje: ' + roomName(r),
        `Mansardos gyvenamajame kambaryje ne mažesnis kaip ${f1(R.hLivingAttic / 100)} m aukštis turi būti bent pusėje grindų ploto, dabar – ${Math.round(rh.okLiving * 100)} % (STR 2.02.01).`,
        'Padidinkite pusaukštės sienelės aukštį ar stogo nuolydį, sumažinkite kambarį iki aukštesnės dalies arba skirkite jį pagalbinei paskirčiai.', r.level, r.id);
      const minA = R.minArea[r.type];
      if (minA && a * (1 - rh.low) < minA - 0.05) add('įspėjimas', 'area', 'Maža patalpa: ' + roomName(r),
        `${(N.ROOM_TYPES[r.type] || {}).name} rekomenduojama ne mažesnė kaip ${f1(minA)} m², dabar ${f1(a * (1 - rh.low))} m²${rh.low > 0.005 ? ' (be dalies, žemesnės nei 1,6 m)' : ''} (STR 2.02.01 rekomendacija).`,
        'Padidinkite patalpą: patraukite sieną pele.', r.level, r.id);
      const minW = R.minWidth[r.type];
      if (minW && w < minW - 2) add('įspėjimas', 'width', 'Siaura patalpa: ' + roomName(r),
        `${(N.ROOM_TYPES[r.type] || {}).name} rekomenduojama ne siauresnė kaip ${f1(minW / 100)} m, dabar ~${f1(w / 100)} m.`,
        'Patraukite sieną, kad patalpa būtų platesnė.', r.level, r.id);
      // natūrali šviesa
      const ops = roomOpenings(p, r);
      const wins = ops.filter((x) => x.o.kind === 'window' && x.ext);
      if (LIGHT.includes(r.type) && a > 2) {
        const wa = wins.reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);
        const ratio = wa / a;
        if (!wins.length) {
          const base = r.level < 0;
          add('klaida', 'light', 'Nėra lango: ' + roomName(r),
            (SLEEP.includes(r.type) && base ? 'Rūsyje be langų miegamojo įrengti negalima. ' : '') + 'Gyvenamuosiuose kambariuose ir virtuvėje privalo būti natūrali šviesa – langas išorinėje sienoje (STR 2.02.01).',
            base ? 'Pakeiskite patalpos paskirtį (pvz., į sandėlį ar kino kambarį) arba perkelkite ją į antžeminį aukštą.' : 'Pridėkite langą išorinėje sienoje.', r.level, r.id);
        } else if (ratio < R.lightErr) {
          add('klaida', 'light', 'Per mažai šviesos: ' + roomName(r), `Langų plotas ${f1(wa)} m² – tik 1:${Math.round(1 / ratio)} grindų ploto. Reikia bent 1:8 (STR 2.02.01).`, `Padidinkite langus arba pridėkite dar vieną: reikia ~${f1(a / 8)} m² langų.`, r.level, r.id);
        } else if (ratio < R.lightWarn) {
          add('įspėjimas', 'light', 'Mažoka šviesos: ' + roomName(r), `Langų plotas ${f1(wa)} m² – 1:${Math.round(1 / ratio)} grindų ploto. Rekomenduojama bent 1:8.`, `Padidinkite langus iki ~${f1(a / 8)} m².`, r.level, r.id);
        }
      }
      // vėdinimas
      const wet = (N.ROOM_TYPES[r.type] || {}).wet || r.type === 'kitchen';
      if (wet && !wins.length && !U.recup) add('įspėjimas', 'vent', 'Vėdinimas: ' + roomName(r),
        'Patalpa be lango, o rekuperacijos nėra. Vonioms, WC, skalbykloms ir virtuvėms būtina ištraukiamoji ventiliacija (STR 2.09.02).',
        'Įjunkite rekuperaciją skiltyje „Išorė ir aplinka → Inžinerija“ arba pridėkite langą.', r.level, r.id);
      // evakuacinis langas miegamajame virš 1 aukšto
      if (SLEEP.includes(r.type) && r.level >= 1 && wins.length) {
        const ok = wins.some((x) => {
          const st = N.WIN_STYLES[x.o.style] || N.WIN_STYLES.single;
          return st.opens > 0 && x.o.w / Math.max(1, st.cols) >= R.escapeW && x.o.h / Math.max(1, st.rows) >= R.escapeH && (x.o.sill || 0) <= R.escapeSill;
        });
        if (!ok) add('įspėjimas', 'escape', 'Evakuacinis langas: ' + roomName(r),
          'Miegamajame aukštesniame aukšte turi būti bent vienas atidaromas langas, pro kurį gaisro metu galima išlipti: varčia ne mažesnė kaip 0,5 × 0,8 m, palangė ne aukščiau 1,2 m (priešgaisrinės taisyklės).',
          'Pažymėkite langą ir pasirinkite atidaromą tipą (vienvėris ar dvivėris) arba padidinkite jį.', r.level, r.id);
      }
    });

    // --- insoliacija: bent vienas gyvenamasis kambarys su langu į PR–PV ---
    const SUNT = ['living', 'dining', 'bedroom', 'kids'];
    const sunR = rooms.filter((r) => SUNT.includes(r.type) && r.level >= 0);
    const sunWins = sunR.flatMap((r) => roomOpenings(p, r).filter((x) => x.o.kind === 'window' && x.ext).map((x) => ((windowAz(p, x) % 360) + 360) % 360));
    if (sunR.length && !sunWins.some((az) => sunny(az))) {
      const ew = sunWins.some((az) => az >= 67.5 && az <= 292.5); // rytų ar vakarų saulė yra
      add(ew ? 'patarimas' : 'įspėjimas', 'sun', ew ? 'Tik rytų ar vakarų saulė' : 'Nėra tiesioginės saulės',
        (ew ? 'Gyvenamųjų kambarių ir miegamųjų langai žiūri tik į rytus ar vakarus – saulė bus tik rytais ar vakarais.' : 'Nė vienas gyvenamasis kambarys ar miegamasis neturi lango į pietų pusę.') + ' Bent vienoje gyvenamojoje patalpoje rekomenduojama tiesioginė saulė iš pietryčių–pietvakarių (insoliacija, STR 2.02.01).',
        `Pridėkite langą pietų pusėje svetainėje ar miegamajame${(p.site && +p.site.north) ? '' : ' arba nurodykite tikrąją šiaurės kryptį (dabar laikoma, kad šiaurė – plano viršus)'}.`, sunR[0].level, sunR[0].id);
    }

    // --- būtinos patalpos ---
    const has = (t) => rooms.some((r) => r.type === t);
    const kitchenItems = p.items.some((it) => (N.ITEMS[it.cat] || {}).grp === 'Virtuvė');
    if (!has('kitchen') && !kitchenItems) add('klaida', 'kitchen', 'Nėra virtuvės', 'Gyvenamajame name turi būti virtuvė ar virtuvės zona (STR 2.02.01).', 'Pridėkite virtuvę arba įdėkite virtuvės spinteles į svetainę.');
    if (!has('bath') && !p.items.some((it) => ['shower', 'shower-sq', 'bathtub'].includes(it.cat))) add('klaida', 'bath', 'Nėra vonios', 'Name turi būti vonia ar dušas (STR 2.02.01).', 'Pridėkite vonios kambarį.');
    const beds = rooms.filter((r) => SLEEP.includes(r.type)).length;
    const baths = rooms.filter((r) => r.type === 'bath').length;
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
          if (dt.style !== 'garage' && rs[0].type !== 'garage' && x.o.w < R.extDoorW && li === 0 && classOf(rs[0]) !== 'neg')
            add('patarimas', 'doorw', 'Siauros lauko durys: ' + roomName(rs[0]), `Lauko durų plotis ${x.o.w} cm – laisvas praėjimas apie ${x.o.w - 10} cm. Rekomenduojama ne mažiau kaip 0,9 m laisvo pločio (baldams įnešti, prieinamumui).`, 'Pažymėkite duris ir padidinkite plotį iki 100 cm.', li, rs[0].id);
        } else if (rs.length === 2) {
          const liv = rs.find((r) => classOf(r) === 'gyv');
          if (liv && dt.style !== 'opening' && x.o.w < R.intDoorW) add('patarimas', 'doorw', 'Siauros durys: ' + roomName(liv), `Durys į gyvenamąjį kambarį ${x.o.w} cm. Rekomenduojama ne siauresnės kaip ${R.intDoorW} cm.`, 'Pažymėkite duris ir padidinkite plotį.', li, liv.id);
          const gar = rs.find((r) => r.type === 'garage');
          const other = rs.find((r) => r.type !== 'garage');
          if (gar && other && dt.style !== 'garage') {
            if (SLEEP.includes(other.type)) add('įspėjimas', 'garage', 'Garažas jungiasi su miegamuoju', `Durys iš garažo veda tiesiai į ${rnm(other)}. Garažas turi būti atskirtas nuo miegamųjų – įėjimas per prieškambarį, koridorių ar techninę patalpą (priešgaisrinės taisyklės).`, 'Perkelkite duris į koridorių ar prieškambarį.', li, other.id);
            else add('patarimas', 'garage', 'Durys iš garažo', `Durys tarp garažo ir ${rnm(other)} turi būti priešgaisrinės (EI 30), sandarios ir savaime užsidarančios, kad į namą nepatektų dūmai ir išmetamosios dujos; siena tarp garažo ir namo – ne mažiau kaip REI 30 (priešgaisrinės taisyklės).`, 'Užsakykite priešgaisrines EI 30 duris su durų pritraukėju.', li, other.id);
          }
        }
      });
    });
    const mainEntrance = extDoors.some(({ r }) => r.level >= 0 && r.type !== 'garage');
    const mainDoor = extDoors.find(({ r }) => r.level === 0 && r.type !== 'garage') || extDoors.find(({ r }) => r.level >= 0 && r.type !== 'garage');
    if (mainDoor) {
      const step = entranceStep(p, mainDoor.x);
      if (step > 2) {
        const n = Math.ceil(step / 17), ramp = (step * 12) / 100;
        add('patarimas', 'access', 'Įėjimo prieinamumas', `Įėjimo durų slenkstis ~${Math.round(step)} cm virš žemės – reikės ${n} ${n === 1 ? 'pakopos' : 'pakopų'} (iki 17 cm). Neįgaliojo vežimėliui ar vaikiškam vežimui patogu be laiptų: pandusas su nuolydžiu ne didesniu kaip 1:12 (STR 2.03.01) būtų ~${f1(ramp)} m ilgio.`,
          step > 30 ? `Planuokite ~${f1(ramp)} m pandusą arba žemesnį cokolį (šiltinta pamatų plokštė leidžia ~15–20 cm).` : 'Žemas slenkstis – užtenka nuožulnaus tako ar vienos pakopos.', mainDoor.r.level, mainDoor.r.id);
      }
    }
    if (!mainEntrance) add('klaida', 'entrance', 'Nėra įėjimo į namą', 'Name nėra lauko durų į gyvenamąją dalį.', 'Įrankiu „Durys“ pridėkite lauko duris išorinėje sienoje, geriausia prieškambaryje.', 0);

    // --- laiptai ir pasiekiamumas ---
    const stairs = p.items.filter((it) => (N.ITEMS[it.cat] || {}).stairs);
    for (let k = 0; k < levels.length - 1; k++) {
      const a = levels[k], b = levels[k + 1];
      if (b !== a + 1) continue;
      if (!stairs.some((s) => s.level === a)) add('klaida', 'stairs', 'Nėra laiptų: ' + N.levelName(a) + ' → ' + N.levelName(b),
        'Tarp aukštų turi būti laiptai. Laiptai dedami apatiniame aukšte ir veda į viršutinį.',
        `Atidarykite ${N.levelName(a).toLowerCase()}, „Baldai“ → „Laiptai“ ir padėkite laiptus koridoriuje.`, a);
    }
    stairs.forEach((s) => {
      const c = N.ITEMS[s.cat];
      const d = N.itemDims(s);
      const H = lvl(p, s.level).height + lvl(p, s.level).slab;
      if (c.stairs === 'straight') {
        if (d.w < R.stairWErr) add('klaida', 'stairw', 'Per siauri laiptai', `Laiptų plotis ${d.w} cm. Individualaus namo vidaus laiptai turi būti ne siauresni kaip 0,8 m (STR 2.02.01).`, 'Pažymėkite laiptus ir padidinkite plotį iki 90–100 cm.', s.level);
        else if (d.w < R.stairW) add('patarimas', 'stairw', 'Siauri laiptai', `Laiptų plotis ${d.w} cm. Patogiau – bent 90 cm.`, 'Padidinkite laiptų plotį.', s.level);
        const steps = Math.ceil(H / R.stairRise);
        const going = d.d / Math.max(1, steps - 1);
        if (going < R.stairGoing) add('įspėjimas', 'steep', 'Per statūs laiptai', `Aukščiui ${f1(H / 100)} m įveikti reikia ~${steps} pakopų, o laiptų ilgis ${f1(d.d / 100)} m – pakopa tik ${Math.round(going)} cm gylio. Rekomenduojama pakopa ne aukštesnė kaip 20 cm ir ne siauresnė kaip 22 cm.`, `Pailginkite laiptus iki ~${Math.ceil(((steps - 1) * 25) / 10) * 10} cm arba rinkitės L ar U formos laiptus.`, s.level);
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
    });
    const seen = new Set(['OUT']);
    const q = ['OUT'];
    while (q.length) { const n = q.shift(); (adj.get(n) || []).forEach((m) => { if (!seen.has(m)) { seen.add(m); q.push(m); } }); }
    if (mainEntrance) rooms.forEach((r) => {
      if (seen.has(r.id) || N.roomNetArea(p, r) < 0.5) return;
      if (!doorsOf.get(r.id)) add('klaida', 'door', 'Į patalpą nėra durų: ' + roomName(r), 'Į kiekvieną patalpą turi vesti durys ar anga.', 'Įrankiu „Durys“ pridėkite duris tarp šios patalpos ir koridoriaus ar gretimo kambario.', r.level, r.id);
      else add('klaida', 'reach', 'Nepasiekiama patalpa: ' + roomName(r), 'Ši patalpa turi duris, bet iš įėjimo į ją nueiti negalima – trūksta durų ar laiptų pakeliui.', 'Patikrinkite, ar gretimos patalpos sujungtos durimis ir ar yra laiptai tarp aukštų.', r.level, r.id);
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
        const ex = N.coverRects(N.levelPolys(p, i), N.levelPolys(p, i + 1));
        const a = ex.reduce((s, r) => s + ((r[2] - r[0]) * (r[3] - r[1])) / 1e4, 0);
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
      const dmin = Math.min(b.x0 - e - S.x, S.x + S.w - (b.x1 + e), b.y0 - e - S.y, S.y + S.d - (b.y1 + e));
      if (dmin < 0) add('klaida', 'site', 'Namas netelpa sklype', 'Namo dalis išeina už sklypo ribos.', 'Padidinkite sklypą skiltyje „Išorė ir aplinka → Sklypas“ arba perkelkite namą.', 0);
      else {
        // atstumas iki sklypo ribos pagal aukštį: iki 8,5 m – 3 m, aukštesniam +1 m kiekvienam metrui (prielaida pagal teritorijų planavimo normas)
        const hb = buildingHeight(p), need = R.siteDist + Math.max(0, hb - R.heightTip);
        if (dmin < need) add('įspėjimas', 'boundary', 'Arti sklypo ribos', `Namas (~${f1(hb / 100)} m aukščio) tik ${f1(dmin / 100)} m nuo sklypo ribos. Reikia ne mažiau kaip ${f1(need / 100)} m${hb > R.heightTip ? ' (aukštesniems nei 8,5 m – daugiau)' : ''}; arčiau statyti galima tik su kaimyno raštišku sutikimu.`, `Patraukite namą toliau nuo ribos (dar ~${f1((need - dmin) / 100)} m) arba padidinkite sklypą.`, 0);
      }
      // priešgaisriniai atstumai iki kaimynų namų (kai rodomi kaimynų tūriai – jų vieta kaip plane ir 3D)
      if (S.neighbors) {
        const comb = p.exterior.structure === 'SIE-04' || /^FAS-02$/.test((N.MAT[p.exterior.facade] || {}).price || '');
        const needF = comb ? 800 : 600;
        const hb2 = { x0: b.x0 - e, x1: b.x1 + e, y0: b.y0 - e, y1: b.y1 + e };
        const dn = Math.min(...neighborRects(p).map((q) => Math.hypot(Math.max(0, q.x0 - hb2.x1, hb2.x0 - q.x1), Math.max(0, q.y0 - hb2.y1, hb2.y0 - q.y1))));
        if (dn < needF) add('įspėjimas', 'fire', 'Arti kaimynų namo', `Iki kaimynų namo ~${f1(dn / 100)} m. Priešgaisrinis atstumas tarp gyvenamųjų namų – ne mažiau kaip ${needF / 100} m${comb ? ' (medinė konstrukcija ar apdaila)' : ''} (gaisrinės saugos reikalavimai, prielaida).`, 'Patraukite namą arba numatykite priešgaisrinę sieną (REI 60) kaimyno pusėje.', 0);
      }
    }
    const h = buildingHeight(p);
    if (h > R.heightTip) add('patarimas', 'height8', 'Aukštas namas', `Namo aukštis ~${f1(h / 100)} m. Daugelis detaliųjų planų individualiems namams leidžia iki 8,5 m – pasitikrinkite savo sklypo reglamentą.`, 'Mažinkite stogo nuolydį ar aukštų skaičių, jei reglamentas griežtesnis.');
    const A = areas(p);
    if (A.cover > R.coverTip) add('patarimas', 'cover', 'Didelis užstatymo tankis', `Namas užima ${Math.round(A.cover * 100)} % sklypo. Detalieji planai dažnai leidžia 20–40 % – pasitikrinkite.`, 'Padidinkite sklypą arba mažinkite namo užstatymą.');
    // energinė klasė (nuo 2021 m. naujiems namams privaloma A++)
    const en = C.energy(p);
    if (en && !en.passA) {
      const best = C.improve(p).find((x) => x.to === 'A++') || C.improve(p)[0];
      add(en.cls === 'A+' ? 'įspėjimas' : 'klaida', 'energy', 'Energinė klasė ' + en.cls + ' – reikia A++',
        `Nuo 2021 m. nauji namai Lietuvoje turi būti A++ klasės (STR 2.01.02). Pagal mūsų skaičiavimą šis namas – ${en.cls} klasės${en.blocks.length ? ': ' + en.blocks.join('; ') : ''}.`,
        best ? best.name + ' (' + (best.cost >= 0 ? '+' : '−') + N.fmtT(Math.abs(best.cost)) + (best.to !== en.cls ? ', klasė ' + en.cls + ' → ' + best.to : '') + '). Daugiau – skiltyje „Energinis naudingumas“.' : 'Žr. skiltį „Energinis naudingumas“.');
    }
    // katilinė ir dūmtraukis dujiniam ar granulių katilui
    const heat = (p.utilities || {}).heat;
    if (heat === 'INZ-22' || heat === 'INZ-33') {
      const pel = heat === 'INZ-33';
      const needV = pel ? 8 : 7.5;
      const okTypes = pel ? ['tech'] : ['tech', 'laundry', 'kitchen'];
      const cand = rooms.filter((r) => okTypes.includes(r.type)).map((r) => ({ r, v: N.roomNetArea(p, r) * (lvl(p, r.level).height / 100), ext: N.levelGeom(p, r.level).raw.some((w) => w.ext && (w.rooms || []).includes(r.id)) }));
      const good = cand.find((c) => c.v >= needV && c.ext);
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
    add('patarimas', 'smoke', 'Dūmų detektoriai', 'Gyvenamajame name privaloma įrengti autonominius dūmų detektorius – bent po vieną kiekviename aukšte (priešgaisrinės taisyklės).', `Reikės ~${levels.length} vnt. (~15 € vnt.).`);

    const ord = { klaida: 0, 'įspėjimas': 1, patarimas: 2 };
    out.sort((a, b) => ord[a.severity] - ord[b.severity] || (a.level == null ? 99 : a.level) - (b.level == null ? 99 : b.level));
    return out;
  }

  /** Apytikslis namo aukštis nuo žemės iki kraigo, cm. */
  function buildingHeight(p) {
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

  /* ---------- 3. Energinis naudingumas (supaprastintai pagal STR 2.01.02:2016) ---------- */
  // Šilumos perdavimo koeficientai U, W/(m²·K)
  const U_WALL = { 'SIE-01': 0.125, 'SIE-02': 0.105, 'SIE-03': 0.15, 'SIE-04': 0.09 };
  const U_WIN = { pvc: 0.9, pvcl: 0.9, pvcAnt: 0.9, pvc2: 1.2, pvcA: 0.75, woodal: 0.8, alu: 1.0, wood: 0.9 };
  const U_DOOR = (t) => {
    const dt = N.DOOR_TYPES[t] || {};
    if (t === 'ext-steel') return 1.2;
    if (t === 'ext-pivot' || t === 'ext-alu-side' || t === 'ext-anthracite') return 0.85;
    if (dt.style === 'double') return 1.1;
    return 1.0;
  };
  const U_FLOOR = { 'PAM-01': 0.15, 'PAM-02': 0.1, 'PAM-03': 0.17 };
  const FLOOR_F = { 'PAM-01': 0.6, 'PAM-02': 0.6, 'PAM-03': 0.8 }; // grunto/vėdinamo pogrindžio pataisa
  const HDD = 4000; // laipsniadieniai (K·d), Lietuvos vidutinis klimatas
  const SEASON_H = 225 * 24;
  const DT_BRIDGE = 0.02; // šiluminių tiltelių priedas (be pamatų mazgo – jis skaičiuojamas atskirai), W/(m²·K)
  const CLASSES = [
    ['A++', 0.25, '#1b8a3a'], ['A+', 0.375, '#3aa346'], ['A', 0.5, '#78b83c'], ['B', 0.75, '#c3cf2c'],
    ['C', 1.0, '#f2d22e'], ['D', 1.5, '#f5a623'], ['E', 2.0, '#ee7a22'], ['F', 2.5, '#e2501f'], ['G', Infinity, '#c62828'],
  ];
  N.ENERGY_CLASSES = CLASSES;

  // pamatų mazgo linijinis šilumos tiltelis Ψ, W/(m·K): ŠPP – ištisinis šiltinimas, juostiniai – sienos ir pamato sandūra
  const PSI_FOUND = { 'PAM-01': 0.1, 'PAM-02': 0.02, 'PAM-03': 0.05, basement: 0.08 };
  // šildymo sezono saulės spinduliuotė vertikaliam paviršiui, kWh/m² (Lietuva), kas 45° nuo šiaurės pagal laikrodžio rodyklę
  const SOLAR = [100, 125, 230, 320, 380, 320, 230, 125];
  const solarAt = (az) => { az = ((az % 360) + 360) % 360; const k = Math.floor(az / 45), t = (az - k * 45) / 45; return SOLAR[k] * (1 - t) + SOLAR[(k + 1) % 8] * t; };
  const LAM_ROOF = 0.037, LAM_FLOOR = 0.035;
  /** Sienos U pagal konstrukciją, fasadą ir šiltinimą (numatytasis 20 cm = ankstesnės reikšmės). */
  function uWallOf(p, facPrice) {
    const ex = p.exterior || {};
    const I = N.insulOf(p, facPrice);
    const u0 = (U_WALL[ex.structure || 'SIE-01'] || 0.125) * (I.defType === 'wool' ? 1.06 : 1);
    const Rb = 1 / u0 - I.wall0 / 100 / N.INSUL_TYPES[I.defType].lam;
    return 1 / (Rb + I.wall / 100 / N.INSUL_TYPES[I.type].lam);
  }
  const scaleU = (u0, t0, t, lam) => 1 / (1 / u0 - t0 / 100 / lam + t / 100 / lam);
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

  function energy(p) {
    const ex = p.exterior || {};
    const U = Object.assign({ water: 'city', sewer: 'city', solar: 0, heat: 'INZ-02', recup: true }, p.utilities || {});
    const ground = N.groundLevels(p);
    const levels = allLevels(p);
    if (!ground.length) return null;
    const garageIds = new Set(p.rooms.filter((r) => r.type === 'garage').map((r) => r.id));
    const heatedRooms = indoor(p).filter((r) => !garageIds.has(r.id));
    const Ah = heatedRooms.reduce((s, r) => s + N.roomNetArea(p, r), 0);
    if (Ah < 5) return null;
    const V = heatedRooms.reduce((s, r) => s + N.roomNetArea(p, r) * (lvl(p, r.level).height / 100), 0);
    const ins = N.insulOf(p);
    const facOf = (i) => { const m = (i >= 1 && ex.upper && N.MAT[ex.upper]) || N.MAT[ex.facade] || {}; return m.price || 'FAS-01'; };
    const uWall = uWallOf(p, facOf(0));
    const rt = N.ROOF_TYPES[p.roof.type] || {};
    const uRoof = scaleU(rt.green ? 0.11 : p.roof.type === 'mansard' ? 0.13 : 0.12, ins.roof0, ins.roof, LAM_ROOF);
    const uRoofLow = scaleU(0.12, ins.roof0, ins.roof, LAM_ROOF);
    const fnd = ex.foundation || 'PAM-01';
    const hasBase = levels[0] < 0;
    const uFloor = scaleU(U_FLOOR[fnd] || 0.15, ins.floor0, ins.floor, LAM_FLOOR), fF = FLOOR_F[fnd] || 0.6;

    const el = { walls: { a: 0, ua: 0 }, roof: { a: 0, ua: 0 }, floor: { a: 0, ua: 0 }, edge: { a: 0, ua: 0, len: 0 }, windows: { a: 0, ua: 0 }, doors: { a: 0, ua: 0 }, garage: { a: 0, ua: 0 } };
    const put = (k, a, u) => { el[k].a += a; el[k].ua += a * u; };
    const polyA = (polys) => polys.reduce((s, q) => s + G.absArea(q), 0) / 1e4;
    const heatedPolys = (i) => heatedRooms.filter((r) => r.level === i).map((r) => r.pts);
    const sol = {}; let gSol = 0;
    levels.forEach((i, k) => {
      const L = lvl(p, i);
      const g = N.levelGeom(p, i);
      const below = i < 0;
      const h = (L.height + L.slab) / 100;
      const uW = below ? 0.2 * 0.6 : uWallOf(p, facOf(i));
      // pastogė (attic.js): išorinės sienos žemesnės – mažiname plotą tuo pačiu santykiu kaip sąmatoje
      const AKn = N.Attic && N.Attic.info(p);
      const extLenAll = g.walls.filter((w) => w.ext).reduce((s2, w) => s2 + G.dist(w.a, w.b) / 100, 0);
      const kAtt = AKn && AKn.li === i && extLenAll > 0 ? Math.min(1, N.Attic.extAreas(p, L.height + L.slab).wall / (extLenAll * h)) : 1;
      g.raw.forEach((w) => {
        const len = G.dist(w.a, w.b) / 100;
        const rs = w.rooms || [];
        if (w.ext) {
          if (garageIds.has(rs[0])) return;
          put('walls', len * h * kAtt, uW);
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
        if (x.o.kind === 'window') {
          const st = N.WIN_STYLES[x.o.style] || {};
          put('windows', a, (U_WIN[x.o.frame] || 0.9) + (st.price === 'LAN-05' ? 0.05 : 0) - (st.opens === 0 ? 0.05 : 0));
          // saulės pritekėjimas pagal lango kryptį: g 0,5 × rėmo dalis 0,7 × šešėliavimas 0,8 (rūsyje – 0,5)
          const az = windowAz(p, x), I = solarAt(az);
          const gs = a * 0.5 * 0.7 * (below ? 0.5 : 0.8) * I;
          gSol += gs;
          const d = dirOf(az);
          sol[d] = sol[d] || { a: 0, kwh: 0 };
          sol[d].a += a; sol[d].kwh += gs;
        } else put('doors', a, U_DOOR(x.o.type));
      });
      // grindys žemiausiame aukšte + pamatų mazgas
      if (k === 0) {
        put('floor', polyA(heatedPolys(i)), below ? 0.25 * 0.4 : uFloor * fF);
        el.edge.ua = el.edge.len * (below ? PSI_FOUND.basement : PSI_FOUND[fnd] || 0.1);
      } else {
        // virš nešildomo garažo ar lauko esančios grindys
        const prev = levels[k - 1];
        if (prev === i - 1) {
          const out = N.coverRects(heatedPolys(i), heatedPolys(prev));
          const a = out.reduce((s, r) => s + ((r[2] - r[0]) * (r[3] - r[1])) / 1e4, 0);
          if (a > 0.3) put('floor', a, 0.15);
        }
      }
      // stogas: dalis, virš kurios nėra šildomo aukšto
      if (i >= 0) {
        const up = levels.includes(i + 1) ? heatedPolys(i + 1) : [];
        const exp = N.coverRects(heatedPolys(i), up);
        const a = exp.reduce((s, r) => s + ((r[2] - r[0]) * (r[3] - r[1])) / 1e4, 0);
        // pastogėje šiltinamas šlaitas (didesnis plotas), kitaip – perdanga po šaltu stogu (~1,1)
        const fRoof = AKn && AKn.li === i ? Math.min(1.6, 1 / Math.cos(((p.roof.type === 'mansard' ? 45 : AKn.pitch) * Math.PI) / 180)) : 1.1;
        if (a > 0.3) put('roof', a * (rt.pitched && i === N.topLevel(p) ? fRoof : 1), rt.pitched && i === N.topLevel(p) ? uRoof : uRoofLow);
        // stoglangiai: langų šilumos nuostoliai ir saulės pritekėjimas (Uw ~1,1)
        if (i === N.topLevel(p) && rt.pitched) heatedRooms.filter((r) => r.level === i).forEach((r) => roofWins(p, r).forEach((x) => {
          const aw = (x.o.w * x.o.h) / 1e4;
          el.roof.a -= aw; el.roof.ua -= aw * uRoof;
          put('windows', aw, 1.1);
          const az = windowAz(p, x), gs = aw * 0.5 * 0.7 * 0.9 * solarAt(az);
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
    // vėdinimas: oro kaita 0,5 1/h; su rekuperacija grąžinama 80 % šilumos; infiltracija pagal sandarumą
    const nVent = 0.5, eta = U.recup ? 0.8 : 0, nInf = U.recup ? 0.6 / 20 : 3 / 20;
    const Hve = 0.34 * (nVent * (1 - eta) + nInf) * V;
    const H = Htr + Hve;
    const kwhOf = (h) => (h * HDD * 24) / 1000;
    const loss = kwhOf(H); // kWh
    const gInt = (2.5 * Ah * SEASON_H) / 1000;
    const gains = gInt + gSol;
    const gam = gains / Math.max(1, loss);
    const aT = 4;
    const util = Math.abs(gam - 1) < 1e-3 ? aT / (aT + 1) : (1 - Math.pow(gam, aT)) / (1 - Math.pow(gam, aT + 1));
    const Qh = Math.max(0, loss - util * gains);
    const qh = Qh / Ah;
    const compact = Aenv / Math.max(1, Ah);
    const qRef = 60 + 40 * compact; // palyginamojo pastato poreikis, kWh/m²
    const C1 = qh / qRef;
    // karštas vanduo: ~800 kWh žmogui
    const persons = Math.max(2, indoor(p).filter((r) => SLEEP.includes(r.type)).length + 1);
    const Qdhw = persons * 800;
    // šildymo sistema
    const heatId = N.HEATING[U.heat] ? U.heat : 'INZ-02';
    const HS = N.HEATING[heatId], F = N.FUELS[HS.fuel];
    const hp = !!HS.ambient;
    const aux = U.recup ? 0.45 * V : 0; // ventiliatorių elektra, kWh
    const delivered = Qh / HS.eff + Qdhw / HS.effW;
    const fuel = HS.fuel === 'el' ? 0 : delivered; // dujos ar granulės, kWh
    const elec = (HS.fuel === 'el' ? delivered : 0.02 * delivered) + aux;
    const pv = (U.solar || 0) * 950;
    const pvUsed = Math.min(pv, elec);
    const renew = (hp ? Qh * (1 - 1 / HS.eff) + (HS.effW > 1 ? Qdhw * (1 - 1 / HS.effW) : 0) : 0) + (F.ren ? Qh + Qdhw : 0) + pvUsed;
    const need = Qh + Qdhw + aux;
    const renewShare = need ? Math.min(1, renew / need) : 0;
    // neatsinaujinanti pirminė energija, kWh/m² per metus
    const ep = ((elec - pvUsed) * N.FUELS.el.fp + fuel * F.fp) / Ah;
    let cls = CLASSES.find((c) => C1 <= c[1]);
    const blocks = [];
    if (cls[0] === 'A++') {
      if (renewShare < 0.5) blocks.push('atsinaujinanti energija sudaro mažiau nei 50 %' + (HS.fuel === 'gas' ? ' (dujinis katilas)' : ''));
      if (!U.recup) blocks.push('nėra rekuperacijos (A++ reikia sandarumo n50 ≤ 0,6 ir vėdinimo su šilumos atgavimu)');
      if (blocks.length) cls = CLASSES[1];
    }
    // saulės elektrinė: metinis balansas per tinklą (gaminantis vartotojas); ~60 % energijos eina per tinklą už ~0,065 €/kWh
    const netElec = elec - pvUsed;
    const pvFee = pvUsed * 0.6 * 0.065;
    const Hfound = el.floor.ua + el.edge.ua;
    return {
      cls: cls[0], color: cls[2], C1, qh, qRef, Qh, Qdhw, elec, fuel, pv, renewShare, ep, Ah, V, Aenv, compact,
      Htr, Hve, Hbridge, H, loss, gains, gSol, gInt, sol, el, uWall, uRoof, uFloor, recup: !!U.recup, hp, heat: heatId, heatName: HS.short,
      found: { id: hasBase ? 'basement' : fnd, H: Hfound, kwh: kwhOf(Hfound), psi: el.edge.len ? el.edge.ua / el.edge.len : 0 },
      ins, passA: cls[0] === 'A++', blocks, costYear: netElec * N.FUELS.el.price + pvFee + fuel * F.price,
    };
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
    const pv = N.PV_SIZES.find((k) => k >= 5 && k > (U.solar || 0));
    if (pv) c.push(['pv', `Saulės elektrinė ${pv} kW ant stogo${U.solar ? ` (vietoj ${U.solar} kW)` : ''}`, (q) => setU(q, { solar: pv })]);
    return c;
  }

  /* ---------- Patobulinimai su kainos pokyčiu ---------- */
  function improve(p, base) {
    base = base || energy(p);
    if (!base) return [];
    const total0 = N.estimate(p).total;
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
    const H = base ? e0.found.H : P * (Hh / 100) * 0.2 * 0.6 + A * 0.25 * 0.4 + P * PSI_FOUND.basement;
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
  const memo = new WeakMap();
  function cached(p, key, fn) {
    let m = memo.get(p);
    if (!m || m.rev !== (p._rev || 0)) { m = { rev: p._rev || 0 }; memo.set(p, m); }
    if (!(key in m)) m[key] = fn();
    return m[key];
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
  const has3 = (p, t) => indoor(p).some((r) => r.type === t);
  const CHECKS = [
    ['Patalpų aukštis', ['height'], 'STR 2.02.01', () => true],
    ['Mansardos aukštis ir plotas žemiau 1,6 m', ['attic'], 'STR 2.02.01; kadastriniai matavimai', (p) => N.topLevel(p) > 0 && isPitched(p)],
    ['Mažiausi patalpų plotai', ['area'], 'STR 2.02.01 rekomendacija', () => true],
    ['Mažiausi patalpų pločiai', ['width'], 'STR 2.02.01 rekomendacija', () => true],
    ['Natūrali šviesa (langai ≥ 1:8 grindų)', ['light'], 'STR 2.02.01', () => true],
    ['Insoliacija (langai į PR–PV)', ['sun'], 'STR 2.02.01', () => true],
    ['Vėdinimas be langų esančiose patalpose', ['vent'], 'STR 2.09.02', () => true],
    ['Evakuaciniai langai miegamuosiuose', ['escape'], 'Gaisrinės saugos reikalavimai', (p) => indoor(p).some((r) => SLEEP.includes(r.type) && r.level >= 1)],
    ['Virtuvė', ['kitchen'], 'STR 2.02.01', () => true],
    ['Vonia ir jų skaičius', ['bath', 'baths'], 'STR 2.02.01', () => true],
    ['Įėjimas į namą', ['entrance'], 'STR 2.02.01', () => true],
    ['Įėjimo prieinamumas (slenkstis, pandusas)', ['access'], 'STR 2.03.01 rekomendacija', () => true],
    ['Durų pločiai', ['doorw'], 'STR 2.02.01', () => true],
    ['Garažo atskyrimas (EI 30 durys)', ['garage'], 'Gaisrinės saugos reikalavimai', (p) => has3(p, 'garage')],
    ['Laiptai tarp aukštų', ['stairs'], 'STR 2.02.01', (p) => allLevels(p).length > 1],
    ['Laiptų plotis ir statumas', ['stairw', 'steep'], 'STR 2.02.01', (p) => p.items.some((it) => (N.ITEMS[it.cat] || {}).stairs)],
    ['Patekimas į visas patalpas', ['door', 'reach'], 'STR 2.02.01', () => true],
    ['Išėjimas į terasą ant stogo', ['roofaccess', 'teraccess'], 'STR 2.02.01', (p) => !!(N.ROOF_TYPES[p.roof.type] || {}).terrace || p.roof.exposed === 'terrace'],
    ['Namas sklype', ['site'], 'Sklypo ribos', (p) => !!p.site],
    ['Atstumas iki sklypo ribos pagal aukštį', ['boundary'], 'Teritorijų planavimo normos (prielaida)', (p) => !!p.site],
    ['Priešgaisriniai atstumai iki kaimynų', ['fire'], 'Gaisrinės saugos reikalavimai (prielaida)', (p) => !!(p.site && p.site.neighbors)],
    ['Namo aukštis (≤ 8,5 m)', ['height8'], 'Detalusis planas', () => true],
    ['Užstatymo tankis', ['cover'], 'Detalusis planas', () => true],
    ['Energinė klasė A++', ['energy'], 'STR 2.01.02', () => true],
    ['Katilinė (dujos ar granulės)', ['boiler'], 'Gaisrinės saugos ir dujų įrenginių taisyklės', (p) => ['INZ-22', 'INZ-33'].includes((p.utilities || {}).heat)],
    ['Dūmtraukis ir kuras', ['chimney'], 'Gaisrinės saugos reikalavimai', (p) => ['INZ-22', 'INZ-33'].includes((p.utilities || {}).heat)],
    ['Dūmų detektoriai', ['smoke'], 'Gaisrinės saugos reikalavimai', () => true],
  ];
  const ST = { klaida: 'Klaida', 'įspėjimas': 'Įspėjimas', patarimas: 'Patarimas' };
  /** [{name, ref, status, sev, items: [radiniai]}] */
  function checklist(p) {
    const list = C.check(p);
    const ord = ['klaida', 'įspėjimas', 'patarimas'];
    return CHECKS.map(([name, codes, ref, applies]) => {
      const items = list.filter((f) => codes.includes(f.code));
      const sev = ord.find((s) => items.some((f) => f.severity === s)) || null;
      const on = items.length || applies(p);
      return { name, ref, sev, status: sev ? ST[sev] : on ? 'Atitinka' : 'Netaikoma', items };
    });
  }
  const csvCell = (v) => { const t = String(v == null ? '' : v); return /[;"\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  function reportCSV(p) {
    const rows = [['Normų ataskaita', p.name || ''], ['Data', new Date().toLocaleDateString('lt-LT')], ['Pastaba', 'Supaprastinta patikra pagal STR, ne oficiali ekspertizė'], [],
      ['Nr.', 'Taisyklė', 'Nuoroda', 'Būsena', 'Pastabos', 'Ką daryti']];
    checklist(p).forEach((c, i) => rows.push([i + 1, c.name, c.ref, c.status, c.items.map((f) => f.title + ': ' + f.text).join(' | '), c.items.map((f) => f.fix).join(' | ')]));
    return '﻿' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n');
  }
  function reportHTML(p) {
    const A = C.areas(p), e = C.energy(p), cl = checklist(p);
    const col = { Klaida: '#c62828', 'Įspėjimas': '#b26a00', Patarimas: '#5d6573', Atitinka: '#1b8a3a', Netaikoma: '#9aa0a8' };
    const n = (s) => cl.filter((c) => c.status === s).length;
    let h = `<!DOCTYPE html><html lang="lt"><head><meta charset="utf-8"><title>Normų ataskaita – ${esc(p.name || '')}</title><style>
      body{font:13px/1.45 system-ui,sans-serif;color:#111317;margin:28px}h1{font-size:20px;margin:0 0 4px}p.m{color:#5d6573;margin:0 0 14px}
      table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #dfe2e6;padding:6px 6px;text-align:left;vertical-align:top}th{font-weight:600;font-size:12px;color:#5d6573}
      td b{white-space:nowrap}small{display:block;color:#5d6573}.k{display:flex;gap:18px;margin:10px 0 16px}.k div{border:1px solid #dfe2e6;border-radius:8px;padding:8px 12px}.k b{display:block;font-size:16px}
      @media print{body{margin:12mm}button{display:none}}</style></head><body>
      <button onclick="print()" style="float:right;padding:8px 14px">Spausdinti</button><h1>Normų ataskaita</h1>
      <p class="m">${esc(p.name || 'Projektas')} · ${new Date().toLocaleDateString('lt-LT')} · Supaprastinta patikra pagal Lietuvos statybos techninius reglamentus. Tai ne oficiali ekspertizė – projektą tikrina architektas.</p>
      <div class="k"><div><b>${f1(A.naud)} m²</b>naudingas plotas</div><div><b>${f1(A.gross)} m²</b>bendras plotas</div>${e ? `<div><b>${e.cls}</b>energinė klasė</div>` : ''}<div><b>${n('Atitinka')} / ${cl.length - n('Netaikoma')}</b>taisyklių atitinka</div><div><b>${n('Klaida')}</b>klaidų</div><div><b>${n('Įspėjimas')}</b>įspėjimų</div></div>
      <table><tr><th>Nr.</th><th>Taisyklė</th><th>Būsena</th><th>Pastabos ir ką daryti</th></tr>`;
    cl.forEach((c, i) => {
      h += `<tr><td>${i + 1}</td><td>${esc(c.name)}<small>${esc(c.ref)}</small></td><td><b style="color:${col[c.status]}">${c.status}</b></td><td>${c.items.map((f) => `<div><b>${esc(f.title)}</b> – ${esc(f.text)}<small>${esc(f.fix)}</small></div>`).join('') || (c.status === 'Atitinka' ? 'Pažeidimų nerasta.' : '')}</td></tr>`;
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

  /* ---------- UI ---------- */
  const SEV = { klaida: ['Klaida', 'nk-e'], 'įspėjimas': ['Įspėjimas', 'nk-w'], patarimas: ['Patarimas', 'nk-t'] };
  const count = (list, s) => list.filter((x) => x.severity === s).length;
  const plural = (n, a, b, c) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 9 && (n % 100 < 10 || n % 100 >= 20) ? b : c);
  const badgeHTML = (e) => (e ? `<span class="ecls" style="background:${e.color}">${e.cls}</span>` : '<span class="ecls" style="background:#9aa0a8">–</span>');

  function areaTable(A, compact) {
    const row = (n, v, hint, cls = '') => `<tr class="${cls}"><td>${n}${hint ? `<small>${hint}</small>` : ''}</td><td>${f1(v)} m²</td></tr>`;
    let h = '<table class="atab">';
    h += row('Gyvenamasis plotas', A.gyv, compact ? '' : 'svetainė, valgomasis, miegamieji, kabinetai', 'hi');
    h += row('Pagalbinės patalpos', A.pag, compact ? '' : 'virtuvė, vonios, koridoriai, techninė, sandėliai');
    h += row('Naudingas plotas', A.naud, compact ? '' : 'visos šildomos patalpos', 'hi');
    if (A.excluded > 0.05) h += row('Neįskaičiuota: žemesnė nei 1,6 m', A.excluded, compact ? '' : 'mansardos pakraščiai po šlaitu');
    if (A.neg > 0.05) h += row('Negyvenamosios patalpos', A.neg, compact ? '' : 'garažas');
    h += row('Bendras plotas', A.gross, compact ? '' : 'pagal išorinį sienų kontūrą');
    if (!compact) {
      h += row('Užstatymo plotas', A.footprint, Math.round(A.cover * 100) + ' % sklypo');
      if (A.terrace + A.roofTerrace > 0.05) h += row('Terasos', A.terrace + A.roofTerrace, A.roofTerrace > 0.05 ? 'iš jų ant stogo ' + f1(A.roofTerrace) + ' m²' : '');
    }
    return h + '</table>';
  }

  const opt = (v, cur, label) => `<option value="${v}"${String(v) === String(cur) ? ' selected' : ''}>${label}</option>`;
  const SUIT_CLS = { ok: 'fs-ok', mid: 'fs-mid', bad: 'fs-bad' };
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
      const hs = C.heatings(p);
      if (hs) {
        h += `<table class="atab ftab"><tr><th>Šaltinis</th><th>Kaina*</th><th>Per metus</th><th>AEI</th><th>Klasė</th></tr>`;
        h += hs.map((r) => `<tr class="${r.cur ? 'hi' : ''}"><td>${esc(r.name)}</td><td>${N.fmtT(r.price)}</td><td>${N.fmtE(r.year)}</td><td>${Math.round(r.ren * 100)} %</td><td><span class="ecls sm" style="background:${(CLASSES.find((c) => c[0] === r.cls) || CLASSES[8])[2]}">${r.cls}</span></td></tr>`).join('');
        h += `</table><p class="mu" style="font-size:12px">* visa inžinerijos dalis (su grindiniu šildymu, rekuperacija, saulės elektrine). AEI – atsinaujinanti energija; A++ reikia ≥ 50 %. ${esc((N.HEATING[e ? e.heat : 'INZ-02'] || {}).note || '')}</p>`;
      }
      const fd = C.foundations(p);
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
      const wa = wins.reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);
      const need = LIGHT.includes(r.type);
      const ratio = a > 0 ? wa / a : 0;
      const cls = !need ? '' : ratio >= R.lightWarn ? 'ok' : ratio >= R.lightErr ? 'mid' : 'bad';
      const dirs = [...new Set(wins.map((x) => dirOf(windowAz(p, x))))];
      const sun = wins.some((x) => sunny(windowAz(p, x)));
      let h = `<div class="nroom"><h2>Normos</h2>`;
      h += `<div class="nri"><span>Langų ir grindų santykis</span><b class="${cls}">${wa > 0 ? '1:' + N.fmtN(1 / ratio, 1) : 'langų nėra'}</b><small>${f1(wa)} m² langų / ${f1(a)} m² grindų${need ? ' · reikia ≥ 1:8' : ''}</small></div>`;
      if (wins.length) h += `<div class="nri"><span>Langų kryptys</span><b class="${sun ? 'ok' : ''}">${dirs.join(', ')}</b><small>${sun ? 'tiesioginė saulė (PR–PV)' : 'be tiesioginės saulės'}</small></div>`;
      if (rh.sloped) h += `<div class="nri"><span>Laisvas aukštis</span><b>${f1(rh.min / 100)}–${f1(rh.max / 100)} m</b><small>iš jų žemesnė nei 1,6 m – ${f1(a * rh.low)} m² (į plotą neįskaičiuojama)${classOf(r) === 'gyv' ? ` · ≥ 2,3 m – ${Math.round(rh.okLiving * 100)} % ploto` : ''}</small></div>`;
      const mine = C.check(p).filter((f) => f.roomId === r.id);
      if (mine.length) h += `<div class="nlist">${mine.map((f) => `<div class="nf ${SEV[f.severity][1]}"><em>${SEV[f.severity][0]}</em><b>${esc(f.title)}</b><small>${esc(f.fix)}</small></div>`).join('')}</div>`;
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
      const ne = count(list, 'klaida'), nw = count(list, 'įspėjimas');
      let h = `<div class="nrm"><h2>Normos ir energija</h2>`;
      if (e) h += `<div class="erow">${badgeHTML(e)}<div><b>Energinė klasė ${e.cls}${e.passA ? '' : ' – reikia A++'}</b><span>Šildymui ~${Math.round(e.qh)} kWh/m² per metus · ~${N.fmtE(e.costYear)} per metus šildymui ir karštam vandeniui</span></div></div>`;
      h += areaTable(A, true);
      h += `<button class="btn w ${ne ? 'nerr' : ''}" data-act="norms">${ne ? plural(ne, 'klaida', 'klaidos', 'klaidų') + ', ' : ''}${nw ? plural(nw, 'įspėjimas', 'įspėjimai', 'įspėjimų') : ne ? '' : 'Klaidų nerasta'} · Plačiau</button></div>`;
      return h;
    },
    panel(app) {
      const p = app.p;
      const e = C.energy(p), list = C.check(p), A = C.areas(p);
      app._nf = list;
      let h = `<div><button class="btn sm" data-act="normsback">← Sąmata</button><h2 style="margin-top:12px">Normos ir energija</h2><p class="mu">Supaprastinta patikra pagal Lietuvos statybos reglamentus (STR). Tai ne oficiali ekspertizė – prieš statant projektą tikrina architektas.</p></div>`;
      if (e) {
        h += `<div><h2>Energinis naudingumas</h2><div class="erow">${badgeHTML(e)}<div><b>Klasė ${e.cls}</b><span>${e.passA ? 'Atitinka naujų namų reikalavimą (nuo 2021 m. – A++).' : 'Nuo 2021 m. nauji namai Lietuvoje turi būti A++ klasės. Šis projektas dar neatitinka.'}</span></div></div>`;
        if (e.blocks.length) h += `<div class="warn">Šilumos poreikis atitiktų A++, bet ${e.blocks.join('; ')}.</div>`;
        h += `<div class="kpi"><div class="hi"><b>${Math.round(e.qh)} kWh/m²</b><span>šildymo poreikis per metus</span></div><div><b>${N.fmtE(e.costYear)}</b><span>per metus šildymui ir karštam vandeniui</span></div><div><b>${Math.round(e.renewShare * 100)} %</b><span>atsinaujinanti energija</span></div><div><b>${N.fmtN(e.C1, 2)}</b><span>C1 rodiklis (A++ ≤ 0,25)</span></div></div>`;
        const parts = [['Sienos', e.el.walls.ua], ['Langai', e.el.windows.ua], ['Stogas', e.el.roof.ua], ['Grindys ir pamatai', e.el.floor.ua + e.el.edge.ua], ['Durys', e.el.doors.ua + e.el.garage.ua], ['Šiluminiai tilteliai', e.Hbridge], ['Vėdinimas', e.Hve]];
        const mx = Math.max(...parts.map((x) => x[1]));
        h += `<p class="mu" style="margin-top:10px">Kur namas praranda šilumą:</p><div class="eloss">${parts.map(([n, v]) => `<div><span>${n}</span><i><b style="width:${(v / mx) * 100}%"></b></i><em>${Math.round((v / e.H) * 100)} %</em></div>`).join('')}</div>`;
        const imp = C.improve(p);
        if (imp.length) h += `<p class="mu" style="margin-top:10px">Kaip pagerinti:</p><div class="eimp">${imp.map((x) => `<div><button class="btn sm" data-nimp="${x.key}">Taikyti</button><b>${esc(x.name)}</b><span>${x.cost >= 0 ? '+' : '−'}${N.fmtT(Math.abs(x.cost))}${x.gain > 0 ? ` · klasė ${x.from} → ${x.to}` : ''}${x.dYear > 30 ? ` · −${N.fmtE(x.dYear)} per metus` : ''}</span></div>`).join('')}</div>`;
        h += `<p class="mu" style="font-size:12px">Skaičiuota: sienų U = ${N.fmtN(e.uWall, 3)} (${e.ins.wall} cm), stogo ${N.fmtN(e.uRoof, 3)} (${e.ins.roof} cm), grindų ${N.fmtN(e.uFloor, 3)} W/(m²·K); ${esc(N.HEATING[e.heat].name.toLowerCase())}; ${e.recup ? 'rekuperacija 80 %' : 'natūralus vėdinimas'}; saulės pritekėjimas pagal langų kryptis (${Object.entries(e.sol).sort((a, b) => b[1].a - a[1].a).map(([k, v]) => k + ' ' + f1(v.a) + ' m²').join(', ')}); neatsinaujinanti pirminė energija ~${Math.round(e.ep)} kWh/m²; ~4000 laipsniadienių; elektra 0,25 €/kWh.</p></div>`;
      }
      h += `<div><h2>Plotai</h2>${areaTable(A, false)}${A.levels.length > 1 ? `<table class="atab sm"><tr><th></th><th>Naudingas</th><th>Bendras</th></tr>${A.levels.map((l) => `<tr><td>${esc(l.name)}</td><td>${f1(l.naud)}</td><td>${f1(l.gross)}</td></tr>`).join('')}</table>` : ''}<p class="mu" style="font-size:12px">Naudingas plotas – šildomų patalpų grindų plotas be sienų. Patalpų dalys, žemesnės nei 1,6 m, neįskaičiuojamos.</p></div>`;
      const ne = count(list, 'klaida'), nw = count(list, 'įspėjimas'), nt = count(list, 'patarimas');
      h += `<div><h2>Normų patikra</h2><p class="mu">${plural(ne, 'klaida', 'klaidos', 'klaidų')}, ${plural(nw, 'įspėjimas', 'įspėjimai', 'įspėjimų')}, ${plural(nt, 'patarimas', 'patarimai', 'patarimų')}. Spustelėkite eilutę – parodysime vietą plane.</p>`;
      const groups = new Map();
      list.forEach((f, i) => { const k = f.level == null ? 'all' : f.level; if (!groups.has(k)) groups.set(k, []); groups.get(k).push([f, i]); });
      [...groups.keys()].sort((a, b) => (a === 'all' ? 99 : a) - (b === 'all' ? 99 : b)).forEach((k) => {
        h += `<p class="ngh">${k === 'all' ? 'Visam namui' : esc(N.levelName(k))}</p><div class="nlist">`;
        groups.get(k).forEach(([f, i]) => {
          const [lab, cls] = SEV[f.severity];
          h += `<button class="nf ${cls}${app.sel && f.roomId && app.sel.id === f.roomId ? ' on' : ''}" data-nf="${i}"><em>${lab}</em><b>${esc(f.title)}</b><span>${esc(f.text)}</span><small>${esc(f.fix)}</small></button>`;
        });
        h += '</div>';
      });
      if (!list.length) h += '<p class="mu">Klaidų nerasta.</p>';
      const cl = checklist(p), ok = cl.filter((c) => c.status === 'Atitinka').length, app2 = cl.filter((c) => c.status !== 'Netaikoma').length;
      h += `</div><div><h2>Normų ataskaita</h2><p class="mu">Patikrinta ${app2} taisyklių, ${ok} atitinka. Ataskaitą su visų taisyklių būsena galite pridėti prie užklausos statybininkui ar architektui.</p><div class="row"><button class="btn" data-act="nrep-print">Spausdinti ataskaitą</button><button class="btn" data-act="nrep-csv">Atsisiųsti CSV</button></div>`;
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
        const n = indoor(p).length ? count(C.check(p), 'klaida') : 0;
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
      if (d.act === 'nrep-csv') { download(fileBase(app.p) + '.csv', reportCSV(app.p), 'text/csv;charset=utf-8'); return true; }
      if (d.act === 'nrep-print') {
        const url = URL.createObjectURL(new Blob([reportHTML(app.p)], { type: 'text/html;charset=utf-8' }));
        const w = window.open(url, '_blank');
        if (!w) download(fileBase(app.p) + '.html', reportHTML(app.p), 'text/html;charset=utf-8');
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        return true;
      }
      if (d.nfnd && !app.locked) { app.p.exterior.foundation = d.nfnd; app.commit(); return true; }
      if (d.nf != null && app._nf) {
        const f = app._nf[+d.nf];
        if (!f) return true;
        if (f.level != null && f.level !== app.level) app.setLevel(f.level);
        if (f.roomId) app.select({ kind: 'room', id: f.roomId }); else app.renderPanel();
        return true;
      }
      return false;
    },
  };

  /* ---------- PDF puslapis ---------- */
  function pdfPage(doc, p, lt0) {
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
    const ar = [['Gyvenamasis plotas', A.gyv], ['Pagalbinės patalpos', A.pag], ['Naudingas plotas', A.naud], ...(A.excluded > 0.05 ? [['Neįskaičiuota (< 1,6 m)', A.excluded]] : []), ...(A.neg > 0.05 ? [['Negyvenamosios (garažas)', A.neg]] : []), ['Bendras plotas', A.gross], ['Užstatymo plotas', A.footprint], ...(A.terrace + A.roofTerrace > 0.05 ? [['Terasos', A.terrace + A.roofTerrace]] : [])];
    ar.forEach(([n, v]) => { doc.text(lt(n), 14, y); doc.text(lt(N.fmtN(v, 1) + ' m²'), 92, y, { align: 'right' }); y += 5.6; });
    y += 2; doc.setFontSize(8.5); doc.setTextColor(93, 101, 115);
    A.levels.forEach((l) => { y = para(l.name + ': naudingas ' + N.fmtN(l.naud, 1) + ' m², bendras ' + N.fmtN(l.gross, 1) + ' m²', 14, y, 78); });
    y += 2;
    y = para('Bendras plotas skaičiuojamas pagal išorinį sienų kontūrą. Naudingas – šildomų patalpų grindų plotas be sienų. Užstatymo plotas sudaro ' + Math.round(A.cover * 100) + ' % sklypo.', 14, y, 78, 3.8);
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
      ty = para(`Šildymo poreikis ~${Math.round(e.qh)} kWh/m² per metus, C1 = ${N.fmtN(e.C1, 2)}.`, x + 28, ty, w - 28);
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
        imp.forEach((q) => { yy = para('• ' + q.name + ': ' + (q.cost >= 0 ? '+' : '−') + N.fmtT(Math.abs(q.cost)) + (q.gain > 0 ? ', klasė ' + q.from + ' → ' + q.to : ''), x, yy, w, 3.8) + 1; });
      }
    }
    // 3 stulpelis: patikra (x 210–283)
    const x2 = 210, w2 = W - 14 - x2;
    let y2 = 32;
    head('Normų patikra', x2, y2);
    y2 += 6; doc.setFontSize(8.5);
    const ne = count(list, 'klaida'), nw = count(list, 'įspėjimas');
    doc.setTextColor(93, 101, 115); doc.text(lt(`Klaidų: ${ne}, įspėjimų: ${nw}`), x2, y2); y2 += 6;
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
    pdfChecklist(doc, p, lt, para, head);
  }

  /** Antras puslapis: visų taisyklių sąrašas su būsena (tas pats kaip „Normų ataskaita“). */
  function pdfChecklist(doc, p, lt, para, head) {
    const cl = checklist(p);
    const col = { Klaida: [198, 40, 40], 'Įspėjimas': [178, 106, 0], Patarimas: [93, 101, 115], Atitinka: [27, 138, 58], Netaikoma: [154, 160, 168] };
    doc.addPage();
    doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.setTextColor(17, 19, 23);
    doc.text(lt('Normų ataskaita'), 14, 16);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(93, 101, 115);
    const ok = cl.filter((c) => c.status === 'Atitinka').length, on = cl.filter((c) => c.status !== 'Netaikoma').length;
    doc.text(lt(`Patikrinta ${on} taisyklių, ${ok} atitinka. Supaprastinta patikra pagal STR, ne oficiali ekspertizė.`), 14, 22);
    let y = 30;
    doc.setFontSize(8); doc.setTextColor(93, 101, 115);
    doc.text('Nr.', 14, y); doc.text(lt('Taisyklė'), 22, y); doc.text(lt('Būsena'), 104, y); doc.text(lt('Pastabos'), 128, y);
    y += 2; doc.setDrawColor(223, 226, 230); doc.line(14, y, 283, y); y += 4.5;
    cl.forEach((c, i) => {
      if (y > 196) { doc.addPage(); y = 18; }
      const y0 = y;
      doc.setFontSize(8.5); doc.setTextColor(17, 19, 23);
      doc.text(String(i + 1), 14, y);
      let yl = para(c.name, 22, y, 78, 3.7);
      doc.setFontSize(7.2); doc.setTextColor(93, 101, 115); yl = para(c.ref, 22, yl, 78, 3.2);
      doc.setFontSize(8.5); doc.setFont('helvetica', 'bold'); doc.setTextColor(...col[c.status]); doc.text(lt(c.status), 104, y0); doc.setFont('helvetica', 'normal');
      doc.setTextColor(93, 101, 115); doc.setFontSize(7.8);
      let yr = y0;
      c.items.slice(0, 3).forEach((f) => { yr = para(f.title + ' – ' + f.fix, 128, yr, 155, 3.4); });
      if (c.items.length > 3) yr = para(`… ir dar ${c.items.length - 3}`, 128, yr, 155, 3.4);
      y = Math.max(yl, yr) + 1.6;
      doc.line(14, y - 1.8, 283, y - 1.8); y += 2;
    });
  }

  N.Norms = { areas, check, checklist, reportCSV, reportHTML, roomHeights, energy, improve, improveCands, applyImprove, foundations, buildingHeight, pdfPage, ui, cached: C, classOf, RULES: R };
})();
