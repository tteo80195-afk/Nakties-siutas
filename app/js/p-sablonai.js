/* E5 (KELIONE 3): papildomi šablonai – realūs namai (informatorių CSV, tools/sablonai-import.js) ir generatoriumi
   sukurti deriniai (tools/sablonai-gen.js). Aprašai – N.TPL_INF ir N.TPL_GEN (app/js/p-sablonai-inf.js, p-sablonai-gen.js):
   aukštai (fl: '1' | '1.5' | '2' | '3'), rūsiai (bas 0–2), miegamieji, tikslinis plotas, plano forma
   (rect | row | L | T | U | atrium), stogas, stilius, garažas, išdėstymas ir iš anksto apskaičiuotas mastelis k bei
   filtrui reikalingi duomenys (meta: plotas, miegamieji, aukštai, rūsiai – iš sugeneruoto projekto).
   Namas kuriamas tingiai (build() – tik paspaudus) tuo pačiu kūrėju kaip šablonai ir generatorius (N.Gen.spec → N._house).
   Esami 29 šablonai (N.TEMPLATES) nekeičiami; šablonų langas rodo N.TEMPLATES ir N.TEMPLATES_PLUS.
   API: N.TplPlus.build(d), N.TplPlus.find(id), N.TplPlus.all(), N.TplPlus.meta(t), N.TplPlus.stripFurniture(p),
        N.TplPlus.wizard(o) – pradžios vedlio namas (forma + dydis + aukštai + rūsiai + miegamieji). */
(function () {
  const N = (window.N = window.N || {});
  const R = (v, k, min) => Math.max(min || 0, Math.round((v * k) / 10) * 10);
  const isNum = (x) => typeof x === 'number';
  const sumFixed = (l) => l.reduce((s, q) => s + (isNum(q[2]) ? q[2] : 0), 0);

  const FORM_NAME = { rect: 'Stačiakampis', row: 'Ilgas stačiakampis', L: 'L formos', T: 'T formos', U: 'U formos', atrium: 'Su atriumu' };
  const ROOF = {
    gable: { type: 'gable', pitch: 38, overhang: 50, cover: 'roof-concrete-graphite' },
    hip: { type: 'hip', pitch: 28, overhang: 60, cover: 'roof-ceramic-engobe' },
    flat: { type: 'flat', pitch: 2, overhang: 30, cover: 'roof-pvc-grey' },
    green: { type: 'green', pitch: 2, overhang: 30, cover: 'roof-pvc-grey' },
    shed: { type: 'shed', pitch: 12, overhang: 50, cover: 'roof-seam-graphite' },
    mansard: { type: 'mansard', pitch: 45, overhang: 40, cover: 'roof-ceramic-engobe' },
    barn: { type: 'barn', pitch: 45, overhang: 0, cover: 'roof-seam-black' },
    butterfly: { type: 'butterfly', pitch: 10, overhang: 40, cover: 'roof-seam-graphite' },
  };
  const ROOF_NAME = { gable: 'dvišlaitis', hip: 'keturšlaitis', flat: 'plokščias', green: 'žalias plokščias', shed: 'vienšlaitis', mansard: 'mansardinis (laužtinis)', barn: 'barnhouse', butterfly: 'drugelio (V)', terrace: 'plokščias su terasa' };
  const FL_NAME = { 1: 'Vieno aukšto', 1.5: '1 aukštas + mansarda', 2: 'Dviejų aukštų', 3: 'Trijų aukštų' };

  /** Juostos plotis (be '*'): '*' elementas užima likutį; jei likutis per mažas – grąžina, kiek trūksta. */
  function starDeficit(list, width, min = 260) {
    if (!list.some((q) => q[2] === '*')) return 0;
    return Math.max(0, min - (width - sumFixed(list)));
  }

  /** Rūsio patalpos (be langų): įvairovė pagal variantą. */
  function basementBands(v, two) {
    const B = [
      { top: [['tech', 'Techninė patalpa', 300, { win: false }], ['storage', 'Sandėlis', '*', { win: false }]], bottom: [['gym', 'Sporto salė', '*', { win: false }], ['laundry', 'Skalbykla', 240, { win: false }]] },
      { top: [['sauna', 'Pirtis', 240, { win: false }], ['bath', 'Dušas', 200, { win: false, via: 'prev' }], ['cinema', 'Kino kambarys', '*', { win: false }]], bottom: [['tech', 'Techninė patalpa', 280, { win: false }], ['storage', 'Sandėlis', '*', { win: false }]] },
      { top: [['storage', 'Vyno rūsys', 260, { win: false }], ['gym', 'Sporto salė', '*', { win: false }]], bottom: [['tech', 'Techninė patalpa', '*', { win: false }], ['wc', 'WC', 150, { win: false }]] },
    ];
    const b = B[v % B.length];
    return { top: b.top.map((q) => q.slice()), bottom: b.bottom.map((q) => q.slice()) };
  }
  const basement2Bands = () => ({ top: [['storage', 'Sandėlis', '*', { win: false }], ['tech', 'Šilumos punktas', 260, { win: false }]], bottom: [['cinema', 'Kino kambarys', '*', { win: false }]] });

  // Mažiems namams (realūs 55–90 m² projektai): patalpos siaurinamos iki šių ribų (cm), kad plotas atitiktų projektą
  const MINW = { bedroom: 290, kids: 270, office: 240, kitchen: 230, bath: 190, wc: 110, hall: 170, tech: 150, laundry: 160, storage: 110, wardrobe: 130, corridor: 120, living: 330 };
  /** Suspaudžia N.Gen.spec rezultatą koeficientu s (0,7–1): juostų pločiai, gyliai, dienos zona, sparnas. */
  function shrink(o, s) {
    const sc = (v, t) => Math.max(MINW[t] || 150, Math.round((v * s) / 10) * 10);
    const total = (list, width) => { const f0 = sumFixed(list), st = list.some((q) => q[2] === '*'); list.forEach((q) => { if (isNum(q[2]) && !(q[3] && q[3].fixed)) q[2] = sc(q[2], q[0]); }); return sumFixed(list) + (st ? Math.max(260, Math.round(((width - f0) * s) / 10) * 10) : 0); };
    const g = Math.max(total(o.top, o.W - o.Lw), total(o.bottom, o.W - o.Lw));
    const Lw = Math.max(MINW.living, Math.round((o.Lw * s) / 10) * 10);
    let W = Lw + g;
    if (o.upper) {
      const x0 = o.upper.x0 || 0, u = Math.max(total(o.upper.top, o.W - x0), total(o.upper.bottom, o.W - x0));
      const x1 = x0 ? Math.round((x0 * s) / 10) * 10 : 0;
      W = Math.max(W, x1 + u);
      o.upper.x0 = x0 ? Math.max(0, Math.min(x1, W - u)) : 0;
    }
    o.Lw = Lw; o.W = W;
    o.Ht = Math.max(300, Math.round((o.Ht * s) / 10) * 10);
    o.Hb = Math.max(280, Math.round((o.Hb * s) / 10) * 10);
    if (o.Cw < 200) o.Cw = Math.max(130, Math.round((o.Cw * s) / 10) * 10);
    if (o.dayExt) o.dayExt = Math.max(260, Math.round((o.dayExt * s) / 10) * 10);
    if (o.wing) { o.wing.w = Math.max(320, Math.round((o.wing.w * s) / 10) * 10); o.wing.rooms.forEach((q) => { if (q[0] !== 'garage') q[2] = Math.max(300, Math.round((q[2] * s) / 10) * 10); }); }
  }

  /** Kompaktiškas mažo namo išdėstymas (vedlys, maži realūs projektai): svetainė su virtuve, miegamieji, nedidelė vonia ir
      prieškambaris – be drabužinės, skalbyklos, techninės ir kabineto, siauras koridorius (vieno aukšto – 1,2 m).
      g – mastelis nuo mažiausių išmatavimų (0,85–1,6). Tik formoms rect / row / L (kitų formų mažas namas – vedlio siūloma forma). */
  const MINC = { bedroom: 280, kids: 260, hall: 150, bath: 190, living: 330, office: 260 };
  function compact(o, g, bed, three, tiny) {
    const r10 = (v) => Math.round(v / 10) * 10;
    const w = (t, min) => Math.max(min || 0, r10((MINC[t] || 200) * g));
    const two = !!o.upper;
    const nb = Math.max(1, bed - (three && bed >= 3 ? Math.min(2, bed - 2) : 0)); // trečiame aukšte – 1–2 miegamieji (specOf)
    const bedR = (i, name) => (i === 0 ? ['bedroom', name || 'Miegamasis', w('bedroom', 250)] : ['kids', 'Kambarys ' + (i + 1), w('kids', 240)]);
    o.Lw = w('living', 300);
    o.dayName = 'Virtuvė su svetaine';
    o.Ht = Math.max(270, r10(300 * g));
    o.Hb = Math.max(200, r10(230 * g));
    delete o.wing; delete o.garage; delete o.after;
    let top, bot;
    if (tiny && two && nb <= 2) {
      // labai mažas namas su mansarda ar keliais aukštais (vasarnamis ~40 m², 2 aukštai ~50 m²): apačioje svetainė su
      // virtuvėle, vonia ir prieškambaris, sraigtiniai laiptai siaurame hole; viršuje – 1–2 miegamieji (vienam – ir sandėliukas)
      o.Lw = Math.max(280, r10(330 * g));
      o.Cw = 180; o.Ht = Math.max(190, r10(230 * g)); o.Hb = Math.max(150, r10(190 * g));
      o.upper.stairs = 'stairs-spiral';
      top = [['bath', 'Vonia', '*']];
      bot = [['hall', 'Prieškambaris', '*', { ext: {} }]];
      o.W = o.Lw + Math.max(180, r10(210 * g));
      o.upper.top = [['bedroom', 'Miegamasis', '*']];
      o.upper.bottom = nb > 1 ? [['kids', 'Kambarys 2', '*']] : [['storage', 'Sandėliukas', '*', { win: false }]];
      if (nb > 1) o.Hb = Math.max(o.Hb, 250);
      o.upper.x0 = 0;
    } else if (!two) {
      o.Cw = 120;
      top = []; for (let i = 0; i < nb; i++) top.push(bedR(i));
      bot = [['hall', 'Prieškambaris', w('hall', 130), { ext: {} }], ['bath', 'Vonia', w('bath', 170)]];
      // išlyginimas: vaikų kambarys į pietinę juostą (tada ji gilesnė – miegamajam)
      const sum = (l) => l.reduce((a, q) => a + q[2], 0);
      while (top.length > 1 && sum(top) - sum(bot) > top[top.length - 1][2]) { bot.push(top.pop()); o.Hb = Math.max(o.Hb, o.Ht); }
      o.W = o.Lw + Math.max(sum(top), sum(bot));
    } else {
      o.Cw = 240;
      const guest = nb >= 4;
      top = [['bath', 'Vonia', w('bath', 170)]];
      if (guest) top.push(['bedroom', 'Svečių kambarys', w('kids', 240)]);
      bot = [['hall', 'Prieškambaris', w('hall', 130), { ext: {} }]];
      const up = nb - (guest ? 1 : 0);
      const ut = [], ub = [];
      for (let i = 0; i < up; i++) (i % 2 ? ub : ut).push(bedR(i));
      if (up >= 3) ub.push(['bath', 'Vonia', w('bath', 170)]);
      else if (!ub.length) ub.push(['storage', 'Sandėliukas', 120, { win: false }]);
      const sum = (l) => l.reduce((a, q) => a + q[2], 0);
      const rw = Math.max(o.rwMin || 300, sum(top), sum(bot));
      o.W = Math.max(o.Lw + rw, sum(ut), sum(ub));
      o.upper.top = ut; o.upper.bottom = ub; o.upper.x0 = 0;
    }
    o.top.splice(0, o.top.length, ...top); o.bottom.splice(0, o.bottom.length, ...bot); // tie patys masyvai (specOf laiko nuorodas)
    [o.top, o.bottom].concat(two ? [o.upper.top, o.upper.bottom] : []).forEach((l) => { if (!l.length) return; const big = l.reduce((a, b) => (b[2] > a[2] ? b : a)); big[2] = '*'; });
    if (o.dayExt) o.dayExt = Math.max(260, r10(300 * g));
  }

  /** Aprašas → N._house parametrai. */
  function specOf(d) {
    const fl = d.fl === '1.5' ? 1.5 : d.fl === '1' ? 1 : 2;
    const three = d.fl === '3';
    const wingForm = d.form === 'T' || d.form === 'U' || d.form === 'atrium';
    const gform = d.form === 'L' ? 'L' : d.form === 'row' && fl === 1 && !d.bas ? 'row' : wingForm ? 'wing' : 'compact';
    const q = N.Gen.norm({ area: [d.area, d.area], bed: Math.min(5, Math.max(1, d.bed)), bath: d.bath || (d.bed >= 3 ? 2 : 1), storeys: String(fl), open: d.open !== false, garage: wingForm ? 0 : d.garage || 0, office: !!d.office, utility: d.utility !== false, style: d.style || 'modern' });
    const up2Beds = three ? (d.bed >= 3 ? Math.min(2, d.bed - 2) : 0) : 0; // 1–2 miegamųjų namas: trečiame aukšte – poilsio kambarys ir kabinetas
    q.bed = Math.max(1, d.bed - up2Beds); // 6 miegamieji (norm riboja iki 5) ir 3 aukštai – dalis miegamųjų trečiame aukšte
    const k = d.k || 1;
    const o = N.Gen.spec(q, gform, fl, k);
    o.id = d.id; o.name = d.name;
    const bot = o.bottom, top = o.top;
    // T forma: sparnas iš apatinės juostos vidurio (holas į sparną – sparno pločio)
    if (d.form === 'T' && o.wing) {
      const i0 = bot.findIndex((x) => x[0] === 'corridor' && /sparn/i.test(x[1]));
      if (i0 >= 0) bot.splice(i0, 1);
      bot.forEach((x) => { if (x[3] && x[3].win === false && ['tech', 'laundry', 'wc', 'bath', 'storage'].includes(x[0])) { x[3] = Object.assign({}, x[3]); delete x[3].win; } });
      const at = Math.max(1, Math.ceil(bot.length / 2));
      bot.splice(at, 0, ['corridor', 'Holas į sparną', o.wing.w, { win: false, fixed: true }]);
    }
    if (d.compact && !wingForm) compact(o, d.compact, d.bed, three, d.tiny);
    // gar: pavadinime ar apraše žadėtas garažas – compact() jį išmeta, todėl priglaudžiamas šone (kambarių planas nesikeičia)
    if (d.gar && d.garage && d.compact && !wingForm) o.garage = { w: d.garage === 2 ? 620 : 400, d: 600, cars: d.garage };
    else if (d.s && d.s < 1) shrink(o, d.s);
    // K3: mažiausi patalpų pločiai pagal tipą ir juostų gylis depth (d.mw, ašimis, cm) – kad kambariai atitiktų normų plotį ir plotą (tools/sablonai-lib.js)
    const MW = d.mw || {};
    if (d.mw) {
      if (MW.living) o.Lw = Math.max(o.Lw, MW.living);
      if (MW.depth) { o.Ht = Math.max(o.Ht, MW.depth); o.Hb = Math.max(o.Hb, MW.depth); } // sekli juosta (kompaktiškas namas)
      // sparnas: jo plotis – sparno patalpų plotis (T formos „Holas į sparną“ – tokio pat pločio)
      const wm = o.wing ? o.wing.rooms.reduce((m, q) => (q[0] !== 'garage' && MW[q[0]] ? Math.max(m, MW[q[0]]) : m), 0) : 0;
      // tik T formoje (holas į sparną – to paties pločio); U / atriume platesnis sparnas užlipa ant garažo
      if (o.wing && wm > o.wing.w && d.form === 'T') { o.wing.w = wm; bot.forEach((q) => { if (q[0] === 'corridor' && /sparn/i.test(q[1])) q[2] = wm; }); }
      [o.top, o.bottom].concat(o.upper ? [o.upper.top, o.upper.bottom] : []).forEach((l) => l.forEach((q) => { if (isNum(q[2]) && MW[q[0]] && !(q[3] && q[3].fixed)) q[2] = Math.max(q[2], MW[q[0]]); }));
      // sparno patalpos ilgis (išilgai sparno) – su atsarga: plotas didėja ilginant sparną, ne platinant (plotis riboja holą / durų sieną)
      if (o.wing) o.wing.rooms.forEach((q) => { if (isNum(q[2]) && MW[q[0]] && q[0] !== 'garage') q[2] = Math.max(q[2], MW[q[0]] + 60); });
    }
    const smin = (l) => l.reduce((m, q) => (q[2] === '*' && MW[q[0]] ? Math.max(m, MW[q[0]]) : m), 260);
    // plotis: '*' patalpoms turi likti vietos
    const width = () => o.W - o.Lw;
    let def = Math.max(starDeficit(top, width(), smin(top)), starDeficit(bot, width(), smin(bot)));
    if (o.upper) def = Math.max(def, starDeficit(o.upper.top, o.W - (o.upper.x0 || 0), smin(o.upper.top)), starDeficit(o.upper.bottom, o.W - (o.upper.x0 || 0), smin(o.upper.bottom)));
    if (def > 0) o.W += Math.ceil(def / 10) * 10;
    if (d.wx) o.W += d.wx; // Kokybė: ilgesnis koridorius / holas – laiptai telpa šalia durų (tools/sablonai-lib.js fitOne)
    if (d.form === 'T' && o.wing) {
      let x = o.Lw;
      const fixed = sumFixed(bot), nstar = bot.filter((q2) => q2[2] === '*').length;
      for (const q2 of bot) { if (q2[0] === 'corridor' && /sparn/i.test(q2[1])) break; x += Math.round(q2[2] === '*' ? (width() - fixed) / nstar : q2[2]); }
      o.wing.x = x;
    }
    if ((d.form === 'U' || d.form === 'atrium') && o.wing) {
      const wd = o.wing.rooms.reduce((s, r) => s + r[2], 0);
      o.dayExt = d.form === 'atrium' ? Math.max(wd, 560) : Math.max(o.dayExt || 0, R(380, Math.sqrt(k), 300));
      if (d.form === 'atrium' && wd < o.dayExt) o.wing.rooms[o.wing.rooms.length - 1][2] += o.dayExt - wd;
      if (d.form === 'atrium') o.gallery = { w: 160, name: 'Galerija' };
    }
    // e1228 7: vedlio L forma turi atrodyti kaip L – pietų sparnas kyšo ne 3 m (~25 % gylio), o per pusę namo gylio, ir kiek siauresnis (šablonų aprašams d.wz nėra)
    if (d.wz && d.form === 'L' && o.dayExt) {
      const D0 = o.Ht + o.Cw + o.Hb, L0 = o.Lw;
      o.dayExt = Math.max(o.dayExt, Math.round((D0 * 0.55) / 10) * 10);
      o.Lw = Math.max(Math.min(L0, MW.living || 400), Math.round((L0 * 0.88) / 10) * 10);
      o.W -= L0 - o.Lw;
    }
    if (wingForm && d.garage) o.garage = { w: d.garage === 2 ? 620 : 400, d: 600, cars: d.garage };
    // trečias aukštas
    if (three && o.upper) {
      const t = [['bedroom', 'Miegamasis', '*'], ['bath', 'Vonia', 280]];
      if (!up2Beds) t[0] = ['office', 'Kabinetas', '*'];
      const b = up2Beds > 1 ? [['kids', 'Kambarys', '*'], ['storage', 'Sandėliukas', 160, { win: false }]] : [['office', 'Poilsio kambarys', '*'], ['storage', 'Sandėliukas', 160, { win: false }]];
      o.upper2 = { height: 270, top: t, bottom: b };
      if (d.tiny && d.compact) o.upper2 = { height: 270, top: [t[0]], bottom: [b[0]] }; // labai mažas triaukštis – be antros vonios ir sandėliuko
      delete o.knee;
    }
    // rūsiai
    if (d.bas >= 1 && o.Ht > 0) {
      o.Cw = Math.max(o.Cw || 0, 240);
      o.basement = basementBands(d.v || 0, fl > 1);
      if (d.bas >= 2) o.basement2 = basement2Bands();
      if (d.compact) { // mažas namas: nedidelis rūsys tik po kambarių dalimi (techninė ir sandėlis)
        o.basement = { top: [['tech', 'Techninė patalpa', '*', { win: false }]], bottom: [['storage', 'Sandėlis', '*', { win: false }]] };
        if (d.bas >= 2) o.basement2 = { top: [['storage', 'Sandėlis', '*', { win: false }]], bottom: [['gym', 'Sporto salė', '*', { win: false }]] };
      }
      // rūsys po dešiniąja dalimi; jei ji per siaura rūsio patalpoms – ir po dienos zona
      const need = Math.max(sumFixed(o.basement.top), sumFixed(o.basement.bottom)) + 300;
      if (o.W - o.Lw < need) o.basement.x0 = Math.max(0, Math.round((o.W - need) / 10) * 10);
    }
    if (d.cw && o.upper && !d.bas) o.Cw = d.cw; // K3: siauresnis koridorius / holas mažame dviaukščiame (daugiau ploto kambariams)
    o.D = o.Ht + o.Cw + o.Hb;
    // stogas
    if (d.roof) {
      const base = ROOF[d.roof.type] || {};
      o.roof = Object.assign({}, base, d.roof);
      if (o.roof.type === 'green') o.roof.green = true;
      delete o.roof.ends; delete o.roof.guess; // aprašo žymės (pusvalmis taikomas build(), guess – importo), ne p.roof laukai
    }
    if (d.knee && o.knee) o.knee = d.knee; // aukštesnė pusaukštė sienelė (normų „attic“ pataisa, kaip generatoriuje)
    if (o.knee && !['gable', 'hip', 'barn', 'mansard'].includes(o.roof.type)) o.roof = Object.assign({}, ROOF.gable, { pitch: 40 });
    // K4: išorės paletė (app/js/p-sablonai-isore.js): fasadas, viršutinis aukštas, akcentai, cokolis, rėmų spalva, stogo danga
    const X = d.ext && N.TplExt && N.TplExt.EXT[d.ext];
    if (X) {
      o.exterior = Object.assign({}, X.ex);
      o.theme = Object.assign({}, o.theme, { frameColor: X.frame, extDoorColor: X.door });
      if (!(d.roof && d.roof.cover)) o.roof.cover = o.roof.type === 'green' ? 'roof-pvc-grey' : ['flat', 'terrace'].includes(o.roof.type) ? X.flat : X.cover;
    }
    if (d.terrace === false) o.terrace = { d: 0 };
    if (d.h0) o.h0 = d.h0;
    if (d.spiralD) o.spiralD = d.spiralD; // sraigtinių laiptų skersmuo (pakopos gylis ≥ 25 cm) // K3: žemesnis 1 aukštas (sraigtinių laiptų pakopa ≤ 20 cm)
    if (d.stairs && o.upper) o.upper.stairs = d.stairs; // B3: laiptų tipas (U formos – visu koridoriaus pločiu)
    return o;
  }

  /** Veidrodinė kopija rytai ↔ vakarai (išdėstymo variantas „dienos zona dešinėje“). */
  function mirror(p) {
    const S = p.site, ax = S ? S.x + S.w / 2 : 0;
    const mx = (x) => Math.round((2 * ax - x) * 10) / 10;
    p.rooms.forEach((r) => { r.pts = r.pts.map((v) => [mx(v[0]), v[1]]).reverse(); });
    p.openings.forEach((q) => { q.x = mx(q.x); if (q.kind === 'door') q.hinge = q.hinge === 'l' ? 'r' : 'l'; });
    p.items.forEach((it) => { it.x = mx(it.x); it.rot = (360 - (it.rot || 0)) % 360; });
    (p.walls || []).forEach((w) => { ['a', 'b'].forEach((k) => { if (Array.isArray(w[k])) w[k] = [mx(w[k][0]), w[k][1]]; }); });
    p._rev = (p._rev || 0) + 1;
    return p;
  }

  /** K3 (kritikas: „paruoštas šablonas jau turi konstrukcinių problemų“): šablono pataisos, apskaičiuotos įrankiu
      (tools/sablonai-lib.js polish) ir saugomos apraše d.fix – build() jas tik pritaiko (deterministiškai, be paieškos):
      open – angos > 2,4 m laikančiose sienose gauna plieninę sąramą o.lintel (HEB pagal apkrovą, N.Core.Structure.bigOpenings); tik jei
      profilio nėra – siaurinama iki open cm (platesnė nei 3 m – dvi angos su ≥ 40 cm mūro stulpu);
      ex / ut / frame – energinės klasės A++ sprendimai (šiltinimas, inžinerija, langų rėmai; kaip generatoriaus energize);
      roof – stogo laukai (gegnių žingsnis, tarpiniai gulekšniai purlins); ops – angų pakeitimai pagal vietą (evakuacinis langas,
      šviesa: N.Norms pataisos); bear – sienos, padarytos laikančiomis (atkarpos → p.wallProps raktai), sup – sijos ir kolonos
      (p.supports; N.Core.Structure.auto rezultatas: perdangos tarpatramis ≤ ribos, 2 aukšto sienos ant atramų). */
  function capOpenings(p, lim) {
    const S = N.Core && N.Core.Structure;
    if (!S || !S.bigOpenings) return;
    p._rev = (p._rev || 0) + 1;
    const big = S.bigOpenings(p).filter((q) => !q.lintOk);
    big.forEach((q) => {
      const o = q.o, w = q.wall, L = N.G.dist(w.a, w.b) || 1, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L];
      // pirmiausia – plieninė sąrama virš angos (o.lintel, N.Core.Structure: profilis pagal apkrovą); tik jei profilio lentelėje nėra – siaurinama
      if (q.heb) { o.lintel = q.heb.id; return; }
      if (o.w <= 300 || o.type === 'garage') { o.w = lim; return; }
      const half = Math.min(lim, Math.floor((o.w - 40) / 20) * 10), pier = o.w - 2 * half, sh = (half + pier) / 2;
      const o2 = Object.assign({}, o, { id: N.uid('o') });
      o.w = half; o2.w = half;
      o.x = Math.round((o.x - u[0] * sh) * 10) / 10; o.y = Math.round((o.y - u[1] * sh) * 10) / 10;
      o2.x = Math.round((o2.x + u[0] * sh) * 10) / 10; o2.y = Math.round((o2.y + u[1] * sh) * 10) / 10;
      p.openings.push(o2);
    });
    p._rev = (p._rev || 0) + 1;
  }
  /** K3 / kritikas 31 B2: mansardos baldai, kurie aukštesni už nuožulnias lubas toje vietoje (N.Attic.ceilAt) – „išlenda per stogą“.
      Tikrinami pastogės aukšto daiktai (be šviestuvų, kilimų, laiptų, langų/durų priedų): viršus = z + aukštis, lubos – mažiausios
      daikto pagrindo kampuose ir centre. Grąžina [{ it, top, ceil }] (ceil < top − tol). */
  const ROOF_SKIP = /light|lamp|chandelier|rug|carpet|stairs|curtain|blind|smoke|detector|socket|switch|sconce|spot|pendant/i;
  function roofClash(p, tol = 1) {
    const A = N.Attic && N.Attic.info ? N.Attic.info(p) : null;
    if (!A) return [];
    const out = [];
    p.items.forEach((it) => {
      if (it.level !== A.li || ROOF_SKIP.test(it.cat)) return;
      const D = N.ITEMS[it.cat] || {};
      if (D.stairs || D.ceiling || D.outdoor) return;
      const dm = N.itemDims(it), z = it.z != null ? it.z : D.z || 0, top = z + dm.h;
      const P = N.G.itemPts(it, dm.w, dm.d).concat([[it.x, it.y]]);
      const ceil = Math.min(...P.map((q) => N.Attic.ceilAt(p, q[0], q[1])).filter((v) => isFinite(v)));
      if (isFinite(ceil) && ceil < top - tol) out.push({ it, top, ceil });
    });
    return out;
  }
  /** K3 / Kokybė (laiptai užtveria duris): prieš kiekvienas duris iš abiejų pusių – laisvas ≥ 90 × 90 cm plotas (durų pločio, jei jos
      platesnės), kuris nesikerta su laiptų pėdsaku tame aukšte (N.stairHoleParts) ir su laiptų anga iš žemesnio aukšto.
      Grąžina [{ x (levelGeom anga), it (laiptai), side }]. */
  const convexHit = (A, B) => {
    const axes = (P) => P.map((q, i) => { const r = P[(i + 1) % P.length]; return [r[1] - q[1], q[0] - r[0]]; });
    return axes(A).concat(axes(B)).every((n) => {
      const pr = (P) => P.map((q) => q[0] * n[0] + q[1] * n[1]);
      const a = pr(A), b = pr(B);
      return Math.max(...a) > Math.min(...b) + 1 && Math.max(...b) > Math.min(...a) + 1;
    });
  };
  function doorZones(x) {
    const w = x.wall, L = N.G.dist(w.a, w.b) || 1, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]];
    // ≥ 90 × 90 cm ir durų varčios mostas (plotis × plotis): gylis – max(90, plotis)
    const c = [w.a[0] + u[0] * x.along, w.a[1] + u[1] * x.along], hw = Math.max(90, x.o.w) / 2, t = (w.t || 12) / 2, dp = Math.max(90, x.o.w);
    return [1, -1].map((sg) => { const q = (a, b) => [c[0] + u[0] * a + n[0] * sg * b, c[1] + u[1] * a + n[1] * sg * b]; return [q(-hw, t), q(hw, t), q(hw, t + dp), q(-hw, t + dp)]; });
  }
  /** Durų abiejų pusių patalpos (taškai ± (pusė sienos + 20 cm) nuo durų centro); along – kita vieta toje pačioje sienoje. */
  function doorSides(p, li, x, along) {
    const w = x.wall, L = N.G.dist(w.a, w.b) || 1, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]], t = (w.t || 12) / 2 + 20;
    const s = along == null ? x.along : along, c = [w.a[0] + u[0] * s, w.a[1] + u[1] * s];
    return [1, -1].map((sg) => { const q = [c[0] + n[0] * sg * t, c[1] + n[1] * sg * t]; return p.rooms.find((r) => r.level === li && r.pts && r.pts.length >= 3 && N.G.inPoly(q, r.pts)) || null; });
  }
  function doorBlock(p) {
    const out = [];
    const ST = p.items.filter((it) => (N.ITEMS[it.cat] || {}).stairs);
    if (!ST.length) return out;
    (p.levels || []).map((l) => l.idx).forEach((li) => {
      const parts = ST.filter((it) => it.level === li || it.level === li - 1).map((it) => ({ it, P: N.stairHoleParts(it, 0) }));
      if (!parts.length) return;
      N.levelGeom(p, li).openings.forEach((x) => {
        if (x.o.kind !== 'door' || !x.wall || x.wall.kind === 'fence' || x.wall.kind === 'rail') return;
        doorZones(x).forEach((Z, k) => { if (x.wall.ext && !N.levelPolys(p, li).some((pp) => N.G.inPoly([(Z[2][0] + Z[3][0]) / 2, (Z[2][1] + Z[3][1]) / 2], pp))) return; // lauko pusė
          parts.forEach(({ it, P }) => { if (P.some((pp) => convexHit(Z, pp))) out.push({ x, it, side: k, li }); }); });
      });
    });
    return out;
  }
  /** Regresija (kritikas): laiptų pėdsakas (N.stairHoleParts, sumažintas 5 cm) nekerta jokios sienos tame aukšte, laiptų anga – viršutinio
      aukšto sienų, o laiptų viršus (N.stairWorldPath pabaiga) – viršutinio aukšto patalpoje, ne sienoje. Grąžina [{ it, li, why }]. */
  function stairWallHit(p) {
    const out = [];
    p.items.filter((it) => (N.ITEMS[it.cat] || {}).stairs).forEach((it) => {
      const P = N.stairHoleParts(it, -10);
      [it.level, it.level + 1].forEach((li) => {
        if (!N.levelPolys(p, li).length) return;
        N.levelGeom(p, li).walls.forEach((w) => {
          if (w.kind === 'fence' || w.kind === 'rail') return;
          const L = N.G.dist(w.a, w.b); if (L < 1) return;
          const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]], h = (w.t || 12) / 2;
          const R = [[w.a[0] + n[0] * h, w.a[1] + n[1] * h], [w.b[0] + n[0] * h, w.b[1] + n[1] * h], [w.b[0] - n[0] * h, w.b[1] - n[1] * h], [w.a[0] - n[0] * h, w.a[1] - n[1] * h]];
          if (P.some((pp) => convexHit(pp, R))) out.push({ it, li, why: (li === it.level ? 'laiptai kerta sieną' : 'laiptų anga kerta viršutinio aukšto sieną') });
        });
      });
      const path = N.stairWorldPath ? N.stairWorldPath(it) : null, top = path && path[path.length - 1];
      if (top && N.levelPolys(p, it.level + 1).length && !p.rooms.some((r) => r.level === it.level + 1 && !N.isOutdoor(r) && r.pts && r.pts.length >= 3 && N.G.inPoly(top, r.pts))) out.push({ it, li: it.level + 1, why: 'laiptų viršus ne patalpoje' });
    });
    return out;
  }
  function applyFix(p, f) {
    if (!f) return doorsUnderRoof(p);
    if (f.open) capOpenings(p, f.open);
    const r = applyFix2(p, f);
    if (f.open) capOpenings(p, f.open); // vidinės sienos, tapusios laikančiomis (bear), ir padidinti langai (ops)
    return doorsPost(doorsUnderRoof(r), f.doors);
  }
  /** e1228: durų pataisos f.doors – [aukštas, x, y, {x, y, w}] po doorsUnderRoof (kad į kiekvieną kambarį būtų galima nueiti:
      anga ne už virtuvės stalviršio ar pertvaros). */
  function doorsPost(p, list) {
    (list || []).forEach(([li, x, y, ch]) => {
      const o = p.openings.find((q) => q.kind === 'door' && q.level === li && Math.abs(q.x - x) < 1 && Math.abs(q.y - y) < 1);
      if (o) { Object.assign(o, ch); p._rev = (p._rev || 0) + 1; }
    });
    return p;
  }
  /** KS (niekas nekyšo virš stogo): pastogės vidinės durys prie šlaito – atidaryta varčia (80°) išlįsdavo pro stogą.
      Parenkami vyriai / varstymo pusė, kur po stogu telpa varčia; jei netelpa ir uždaryta – durys pastumiamos išilgai sienos. */
  function doorsUnderRoof(p) {
    const A = N.Attic, I = A && p && A.info(p);
    if (!I) return p;
    // langas, kurio viršus gerokai aukščiau stogo (g-15-1-5-4: 230 cm, po stogu 107), – stoglangis, kaip „Keisti stoglangiu“
    p.openings.filter((o) => { const c = o.kind === 'window' && A.windowClash(p, o); return c && c.top - c.ceil > 60; })
      .map((o) => o.id).forEach((id) => { if (A.convertWindows(p, id)) p._rev = (p._rev || 0) + 1; });
    let geom; try { geom = N.levelGeom(p, I.li); } catch (e) { return p; }
    const ops = geom.openings.filter((at) => at.o.kind === 'door' && !at.wall.ext);
    let changed = 0;
    for (const at of ops) {
      const o = at.o, w = at.wall, L = N.G.dist(w.a, w.b);
      if (!L) continue;
      const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]], half = (o.w || 80) / 2;
      const need = (o.h || 210) - 5; // stogo išorė ~11 cm virš apačios (under)
      const ok = (along, hinge, flip) => {
        const sw = flip ? -1 : 1, left = (hinge || 'l') === 'l' ? sw > 0 : sw < 0;
        const at2 = (s, d) => A.under(p, w.a[0] + u[0] * s + n[0] * d, w.a[1] + u[1] * s + n[1] * d);
        const hs = along + (left ? -half : half), to = left ? 1 : -1; // vyriai; varčia atsidaro į +n·sw
        const open = [0.5, 1].every((k) => at2(hs + to * 2 * half * k * 0.17, sw * 2 * half * k * 0.98) >= need);
        return open && at2(along - half, 0) >= need && at2(along + half, 0) >= need;
      };
      if (ok(at.along, o.hinge, o.flip)) continue;
      const others = geom.openings.filter((q) => q.wall === w && q.o !== o);
      const free = (al) => al - half >= 8 && al + half <= L - 8 && others.every((q) => Math.abs(q.along - al) >= half + (q.o.w || 80) / 2 + 5);
      const opt = [[o.hinge || 'l', !!o.flip], [(o.hinge || 'l') === 'l' ? 'r' : 'l', !!o.flip], [o.hinge || 'l', !o.flip], [(o.hinge || 'l') === 'l' ? 'r' : 'l', !o.flip]];
      let best = null;
      for (let d = 0; d <= 200 && !best; d += 5) for (const al of d ? [at.along + d, at.along - d] : [at.along]) {
        if (best || (d && !free(al))) continue;
        const c = opt.find((q) => ok(al, q[0], q[1]));
        if (c) best = { al, hinge: c[0], flip: c[1] };
      }
      if (!best) continue;
      o.hinge = best.hinge; o.flip = best.flip;
      if (best.al !== at.along) { o.x = Math.round(w.a[0] + u[0] * best.al); o.y = Math.round(w.a[1] + u[1] * best.al); }
      changed++;
    }
    if (changed) p._rev = (p._rev || 0) + 1;
    return p;
  }
  function applyFix2(p, f) {
    if (f.ex) p.exterior = Object.assign({}, p.exterior, f.ex);
    if (f.ut) p.utilities = Object.assign({}, p.utilities, f.ut);
    if (f.frame) p.openings.forEach((o) => { if (o.kind === 'window' && o.frame !== 'woodal') o.frame = f.frame; });
    if (f.roof) p.roof = Object.assign({}, p.roof, f.roof);
    return applyRoofWin(p, f);
  }
  /** Šablono pataisos (N.TPL_BASE_FIX bazinio arba aprašo d.fix). */
  const fixOf = (id) => (N.TPL_BASE_FIX || {})[id] || ((find(id) || { d: {} }).d.fix) || null;
  /** Kritikas 31 B2: mansardos baldų pataisos f.items – pagal vietą [aukštas, x, y, kategorija] po N.furnCheckFix (newFromTemplate,
      computePrice): patraukti į aukštesnę vietą, žemesnis arba pašalinti (apskaičiuota tools/sablonai-lib.js, roofClash). */
  /** Interjeras / kritikas 31: kolona balde (dušas, veidrodis ant kolonos) – baldas pastumiamas nuo kolonos kambario ribose (iki 90 cm). */
  function colFurn(p) {
    const G = N.G, cols = (p.supports || []).filter((s) => s.kind === 'column').map((s) => ({ li: s.level, xy: [s.x != null ? s.x : s.a && s.a[0], s.y != null ? s.y : s.a && s.a[1]] })).filter((c) => isFinite(c.xy[0]));
    if (!cols.length) return 0;
    let n = 0;
    p.items.forEach((it) => {
      const d = N.ITEMS[it.cat]; if (!d || d.stairs || d.ceiling || it.cat === 'rug') return;
      const dm = N.itemDims(it), hit = (x, y) => cols.some((c) => c.li === it.level && G.inPoly(c.xy, G.itemPts(Object.assign({}, it, { x, y }), dm.w + 24, dm.d + 24)));
      if (!hit(it.x, it.y)) return;
      const r = p.rooms.find((q) => q.level === it.level && q.pts && q.pts.length >= 3 && G.inPoly([it.x, it.y], q.pts)); if (!r) return;
      const inR = (x, y) => G.itemPts(Object.assign({}, it, { x, y }), dm.w - 4, dm.d - 4).every((q) => G.inPoly(q, r.pts));
      for (let dist = 10; dist <= 90; dist += 10) {
        for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, x = Math.round(it.x + Math.cos(a) * dist), y = Math.round(it.y + Math.sin(a) * dist); if (!hit(x, y) && inR(x, y)) { it.x = x; it.y = y; n++; return; } }
      }
    });
    return n;
  }
  /** KRITIKAS S15: šablonas „…ant šlaito“ / „šlaito namas“ – su šlaitu (jei reljefo nėra); žemyn – į rūsio garažo vartus / rūsio duris, kitaip į plano apačią. */
  function slopeFor(p, t) {
    if (!p || !t || !p.site || p.site.relief || (p.site.slope && p.site.slope !== 'flat') || !N.RELIEF || !N.Terrain || !N.Terrain.presetPoints) return p;
    if (!/(^|\s)šlait(o|e)(\s|:|,|$)/i.test(t.name || '')) return p; // „ant šlaito“, „šlaito namas“, „stačiame šlaite“ (ne „dvišlaitis“)
    const base = (p.levels || []).some((l) => l.idx < 0), G0 = N.G;
    const pts = []; (p.rooms || []).forEach((r) => { if (!N.isOutdoor(r) && (r.level || 0) >= 0) r.pts.forEach((v) => pts.push(v)); });
    if (!pts.length) return p;
    const bb = G0.bbox(pts), c = [(bb.x0 + bb.x1) / 2, (bb.y0 + bb.y1) / 2];
    const d = (p.openings || []).find((o) => o.level < 0 && o.kind === 'door' && (o.type === 'garage' || /garage/.test(o.type || ''))) || (p.openings || []).find((o) => o.level < 0 && o.kind === 'door');
    let dir = 180;
    if (d && Number.isFinite(d.x) && Number.isFinite(d.y)) { const a = (Math.atan2(d.x - c[0], -(d.y - c[1])) * 180) / Math.PI; dir = Math.round((((a % 360) + 360) % 360) / 45) * 45 % 360; }
    p.site.slope = 'slope';
    p.site.relief = { key: 'slope', dz: base ? 250 : 150, dir };
    delete p.site.grid;
    p.site.points = N.Terrain.presetPoints(p, 'slope', p.site.relief);
    // rūsio durys / vartai – ne žemiau žemės: šlaitas statinamas, kol žemė prie durų ≤ durų slenkstis (iki 4 m)
    if (base && d && N.Terrain.ground && N.levelZ) for (let dz = 300; dz <= 400; dz += 50) {
      const g = N.Terrain.ground(p, d.x, d.y); if (!Number.isFinite(g) || g <= N.levelZ(p, d.level) + 2) break;
      p.site.relief.dz = dz; p.site.points = N.Terrain.presetPoints(p, 'slope', p.site.relief);
    }
    if (base && d) p.site.walkout = true;
    return p;
  }
  function afterFurn(p, id) {
    const f = fixOf(id);
    const cf = () => { try { if (colFurn(p)) p._rev = (p._rev || 0) + 1; } catch (e) { console.warn('kolonos ir baldai', e); } };
    if (!f || !f.items) { cf(); return p; }
    f.items.forEach((q) => {
      if (q[0] === 'iadd') { p.items.push(Object.assign({ id: N.uid('i'), rot: 0 }, q[1])); return; } // baldas, kuriam vieta liko tik perkėlus laiptus
      const it = p.items.find((o) => o.level === q[1] && o.cat === q[4] && Math.abs(o.x - q[2]) < 1 && Math.abs(o.y - q[3]) < 1);
      if (!it) return;
      if (q[0] === 'idel') p.items.splice(p.items.indexOf(it), 1);
      else if (q[0] === 'iset') Object.assign(it, q[5]);
    });
    p._rev = (p._rev || 0) + 1;
    cf();
    return p;
  }
  /** Stoglangiai, angos, laikančios sienos, sijos ir kolonos (applyFix2 tęsinys). */
  function applyRoofWin(p, f) {
    // laiptų vieta (Kokybė: laiptai neužstoja durų) – [aukštas, x, y, kategorija, {x, y, rot}] prieš baldų patikrą
    (f.stairs || []).forEach((q) => {
      const it = p.items.find((o) => o.level === q[0] && o.cat === q[3] && Math.abs(o.x - q[1]) < 1 && Math.abs(o.y - q[2]) < 1);
      if (it) Object.assign(it, q[4]);
    });
    if (f.rwin) p.roof.windows = JSON.parse(JSON.stringify(f.rwin)); // stoglangiai ir frontonėliai (evakuacinis langas mansardoje)
    // angų pataisos (evakuacinis langas, šviesa) – pagal vietą [aukštas, x, y] (angų id kas kartą nauji)
    (f.ops || []).forEach((q) => {
      const at = (li, x, y) => p.openings.find((o) => o.level === li && Math.abs(o.x - x) < 1 && Math.abs(o.y - y) < 1);
      if (q[0] === 'add') p.openings.push(Object.assign({}, q[1], { id: N.uid('o') }));
      else if (q[0] === 'set') { const o = at(q[1], q[2], q[3]); if (o) Object.assign(o, q[4]); }
      else if (q[0] === 'del') { const o = at(q[1], q[2], q[3]); if (o) p.openings.splice(p.openings.indexOf(o), 1); }
    });
    // laikančios sienos – atkarpomis [aukštas, ax, ay, bx, by] (sienų raktai priklauso nuo patalpų id, kurie kas kartą nauji)
    if (f.bear && f.bear.length && N.Core && N.Core.Structure) {
      const keys = [];
      f.bear.forEach(([li, ax, ay, bx, by]) => { const q = { a: [ax, ay], b: [bx, by] }; N.levelGeom(p, li).walls.forEach((w) => { if (w.kind !== 'fence' && !w.ext && N.onBearLine(q, w)) keys.push(...N.Core.Structure.keysOf(w)); }); });
      if (keys.length) N.Core.Structure.setBearing(p, keys, true);
    }
    if (f.sup) p.supports = JSON.parse(JSON.stringify(f.sup));
    p._rev = (p._rev || 0) + 1;
    return p;
  }

  /** e1228: privaloma A++ – trūkstamą šiltinimą parenka N.Norms.fitHenv (langų nuostoliams atsverti). */
  const fitA = (p) => { try { if (N.Norms && N.Norms.fitHenv) N.Norms.fitHenv(p); } catch (e) { console.warn('A++ šiltinimas', e); } };
  function build(d) {
    const p = N._house(specOf(d));
    if (d.mirror) mirror(p);
    // K4: pusvalminis stogas (dvišlaitis, frontonų viršūnės nusklembtos) – išorės stogų formų taikymu (isore-stogai.js), po veidrodžio
    if (d.roof && d.roof.ends === 'half' && N.Isore && N.Isore.roofs && N.Isore.roofs.applyForm) {
      const keep = { pitch: p.roof.pitch, overhang: p.roof.overhang, cover: p.roof.cover };
      if (N.Isore.roofs.applyForm(p, 'ISO-STOGAS-PUSVALMIS').ok) Object.assign(p.roof, keep);
    }
    p.template = d.id;
    p.name = d.name;
    const q = applyFix(N.normalize(p), d.fix);
    q.items.forEach((it) => { if ((N.ITEMS[it.cat] || {}).stairs === 'spiral' && N.spiralRot) { const r = N.spiralRot(q, it); if (r !== (it.rot || 0)) { it.rot = r; q._rev = (q._rev || 0) + 1; } } }); // e1228 (BAIGTA 9): apačia ir viršus – į laisvas grindis
    fitA(q);
    return q;
  }

  /* ---------- Baldai ---------- */
  // „Nuimti baldus“: lieka durys, langai, laiptai, santechnika (vonios, dušai, unitazai, praustuvai, virtuvės baldai su
  // įranga – tai vandens ir elektros taškai), katilai / techninė įranga, šviestuvai (elektros taškai), garažas ir lauko aplinka. Nuimami kilnojami
  // baldai ir buities daiktai (lovos, sofos, stalai, kėdės, spintos, lentynos, dekoras, kilimai, veidrodžiai, rankšluosčiai).
  const KEEP_GRP = /santechn|virtuv|laipt|technin|šildym|inžiner|elektr|apšviet|lauk|aplink|sod|garaž|tvor|stog|fasad/i; // šviestuvai – elektros taškai (apšvietos normos)
  const KEEP_CAT = /^(stairs|kit-|fridge|oven|hob|sink|wc|toilet|bath|shower|basin|washer|dryer|boiler|heat|hp-|tank|radiator|fireplace|stove|vent|recup|meter|panel|tree|conifer|thuja|bush|flower|lamp-out|mailbox|swing|trampoline|bbq|car|bike)/i;
  function keepItem(it) {
    const d = N.ITEMS[it.cat] || {};
    if (d.stairs || d.outdoor || d.wet || d.plumb || d.fixture) return true;
    if (KEEP_CAT.test(it.cat)) return true;
    if (KEEP_GRP.test(d.grp || '')) return true;
    return false;
  }
  function stripFurniture(p) {
    const n0 = p.items.length;
    p.items = p.items.filter((it) => (it.level || 0) < -9 || keepItem(it));
    p._rev = (p._rev || 0) + 1;
    return n0 - p.items.length;
  }

  /* ---------- Sąrašas ---------- */
  function tagsOf(d) {
    const m = d.meta || {};
    const t = [];
    const fl = m.fl || d.fl;
    t.push(fl === '1' ? 'vienaaukštis' : fl === '1.5' ? 'su mansarda' : fl === '3' ? 'triaukštis' : 'dviaukštis');
    if ((m.bas != null ? m.bas : d.bas) > 0) t.push('su rūsiu');
    if (m.garage != null ? m.garage : d.garage && !d.compact) t.push('su garažu');
    if (d.form === 'L') t.push('L formos');
    if (d.form === 'T') t.push('T formos');
    if (d.form === 'U' || d.form === 'atrium') t.push(d.form === 'U' ? 'U formos' : 'atriumas');
    if (d.roof && ['flat', 'green', 'terrace'].includes(d.roof.type)) t.push('plokščias stogas');
    if (d.src) t.push('tikras projektas');
    return t;
  }
  function descOf(d) {
    const m = d.meta || {};
    const rn = d.roof && d.roof.ends === 'half' ? 'pusvalminis' : ROOF_NAME[(d.roof || {}).type];
    const X = d.ext && N.TplExt && N.TplExt.EXT[d.ext];
    const parts = [FL_NAME[d.fl === '1.5' ? 1.5 : +d.fl] + (d.bas ? (d.bas > 1 ? ', 2 rūsiai' : ', su rūsiu') : ''), (FORM_NAME[d.form] || '').replace(/^[A-ZĄ-Ž](?=[a-zą-ž])/, (c) => c.toLowerCase()) + ' planas', rn ? rn + ' stogas' : '', X ? 'fasadas – ' + X.name : ''];
    if (d.compact) parts.push('kompaktiškas išdėstymas');
    else {
      if (d.garage) parts.push(d.garage === 2 ? 'dvivietis garažas' : 'garažas');
      if (d.open === false) parts.push('atskira virtuvė');
      if (d.office) parts.push('kabinetas');
    }
    if (d.mirror) parts.push('dienos zona rytuose');
    let s = parts.filter(Boolean).join(', ') + '.';
    s = s.charAt(0).toUpperCase() + s.slice(1);
    if (d.src) s += ' Pagal viešai skelbtus ' + d.src.site + ' projekto skaičius (plotai, matmenys, kambariai).';
    if (m.area) void 0;
    return s;
  }
  // IŠORĖ 12-31: generuotų (g-) pavadinimų ir aprašų lietuvių kalba („su mansarda su rūsiu“ → „su mansarda ir rūsiu“)
  const ltName = (s) => s.replace(/^Su mansarda su atriumu( su rūsiu)?/, (m, r) => 'Atriumo namas su mansarda' + (r ? ' ir rūsiu' : '')).replace(/(su (?:mansarda|atriumu)) su (rūsiu|2 rūsiais)/, '$1 ir $2');
  const ltDesc = (s) => s.replace('su atriumu planas', 'atriumo planas');
  function wrap(d) {
    return { id: d.id, name: ltName(d.name), desc: ltDesc(d.desc || descOf(d)), tags: tagsOf(d), plus: true, d, meta: d.meta || null, build: () => build(d) };
  }
  // IŠORĖ 12-31: informatorių (inf-) šablonų pavadinimai ir aprašai pagal tai, kas iš tikrųjų pastatoma (plotai, forma, patalpos, lauko dalys;
  // be superlatyvų ir kūrėjų pastabų). p-sablonai-inf.js generuojamas, todėl pataisos čia. Tikrina tests/isore-sablonu-tekstai.js.
  const INF_TXT = {
    'inf-1a-0r-2m-02': { name: 'Pailgas namelis dviem', desc: '10,7 × 7,2 m planas: du miegamieji po ~10–11 m², didelė vonia ir terasa' },
    'inf-1a-0r-2m-05': { desc: 'Namas aplink vidinį kiemą su terasa: dienos zona, du miegamieji, drabužinė ir galerija' },
    'inf-1a-0r-2m-06': { desc: 'Status 41° stogas: gyvenamas tik pirmas aukštas, pastogę galima įrengti vėliau' },
    'inf-1a-0r-2m-07': { name: 'Porai su garažu ir keturšlaičiu stogu', desc: 'Du miegamieji viename aukšte, garažas ir 30° keturšlaitis stogas' },
    'inf-1a-0r-2m-08': { name: 'Namas su miegamojo sparnu', desc: 'T formos planas: dienos zona, vaikų kambarys ir tėvų sparnas su drabužine' },
    'inf-1a-0r-2m-10': { name: 'Kompaktiškas dviejų miegamųjų namas', desc: '12,6 × 7,4 m planas su dviem miegamaisiais, skalbykla ir technine patalpa' },
    'inf-1a-0r-2m-13': { name: 'Klasikinis mažas namelis su atskiru WC', desc: 'Be garažo, atskira virtuvė ir WC – tradicinis mažas planas; pastogę galima įrengti vėliau' },
    'inf-1a-0r-3m-01': { desc: 'Apie 21 m ilgio L formos namas plokščiu stogu su dviviečiu garažu' },
    'inf-1a-0r-3m-02': { desc: 'Kompaktiškas: svetainė sujungta su virtuve, trumpas koridorius' },
    'inf-1a-0r-3m-04': { name: 'Dvarelio tipo namas', desc: 'Klasikinis simetriškas namas: koridorius (21 m²) jungia kambarius; žemas 25° stogas' },
    'inf-1a-0r-3m-06': { name: 'U formos namas aplink kiemą', desc: 'Moderni U forma aplink kiemą su viena didele dienos zona' },
    'inf-1a-0r-3m-07': { name: 'T formos šeimos namas', desc: 'Du vaikų kambariai ir tėvų miegamasis su drabužine; vonia, dušas ir WC' },
    'inf-1a-0r-3m-09': { desc: 'Miegamųjų sparnas ir garažas, atskirta dienos zona' },
    'inf-1a-0r-3m-10': { desc: 'Apie 155 m² vieno aukšto namas su trimis miegamaisiais ir dviviečiu garažu' },
    'inf-1a-0r-3m-12': { name: 'Atriumo namas aplink kiemą', desc: 'Kambariai supa vidinį kiemą su terasa; kabinetas ir galerija' },
    'inf-1a-0r-3m-13': { name: 'Atriumo namas su kabinetu ir garažu', desc: 'Vidinį kiemą supa dienos zona, miegamieji, kabinetas ir galerija; garažas' },
    'inf-1a-0r-3m-15': { name: 'Erdvus vienaaukštis su dideliais vaikų kambariais', desc: 'Apie 227 m²: erdvi dienos zona, trys miegamieji, drabužinė ir dvivietis garažas' },
    'inf-1a-0r-3m-17': { name: 'Plokščiastogis su drabužine ir dvigubu garažu', desc: 'Trys miegamieji, vonia, dušas, WC ir dvivietis garažas po plokščiu stogu' },
    'inf-1a-0r-3m-19': { name: 'Be garažo, su vonia ir dušu', desc: 'Trys miegamieji viename aukšte: virtuvė su svetaine, vonia, dušas, skalbykla ir terasa' },
    'inf-1a-0r-3m-20': { name: 'Sodybos tipo vienaaukštis su garažu', desc: 'Trys miegamieji, vonia, dušas, skalbykla ir garažas; terasa prie svetainės' },
    'inf-1a-0r-4m-02': { name: 'Keturi miegamieji po keturšlaičiu stogu', desc: 'Keturi miegamieji ~106 m² plote, statesnis 38° keturšlaitis stogas' },
    'inf-1a-0r-4m-04': { name: 'Keturi miegamieji su vonia ir dušu', desc: 'Keturi miegamieji viename aukšte, atskiros vonios ir dušo patalpos, skalbykla ir terasa' },
    'inf-1a-0r-4m-06': { name: 'Keturi miegamieji ir dvigubas garažas', desc: 'Keturi miegamieji viename aukšte: vonia, dušas, skalbykla ir dvivietis garažas' },
    'inf-1a-0r-4m-07': { name: 'Atriumo namas su keturiais miegamaisiais ir garažu', desc: 'Keturi miegamieji aplink vidinį kiemą su terasa; galerija ir garažas' },
    'inf-1a-0r-4m-08': { name: 'Atriumo namas su kabinetu ir keturiais miegamaisiais', desc: 'Keturi miegamieji ir kabinetas aplink vidinį kiemą; vonia, dušas, WC ir garažas' },
    'inf-1a-0r-4m-09': { name: 'Keturi miegamieji 106 m² be garažo', desc: 'Apie 106 m² ir keturi miegamieji viename aukšte, be garažo' },
    'inf-1a-0r-5m-01': { name: 'Penkių miegamųjų vienaaukštis su garažu', desc: 'Apie 169 m²: penki miegamieji viename aukšte ir dvivietis garažas' },
    'inf-1a-0r-5m-02': { name: 'Didelis vienaaukštis su penkiais miegamaisiais', desc: 'Apie 360 m²: penki miegamieji, vonia, dušas, WC, skalbykla ir dvivietis garažas' },
    'inf-1a-0r-5m-03': { name: 'Penki miegamieji ir kabinetas viename aukšte', desc: 'Apie 153 m² naudingo ploto: penki miegamieji, kabinetas ir garažas' },
    'inf-1a-0r-5m-04': { name: 'Labai erdvus vienaaukštis su kabinetu', desc: 'Apie 430 m²: penki miegamieji, kabinetas ir didelė dienos zona' },
    'inf-1a-0r-1m-01': { desc: 'Vienas miegamasis ir kabinetas, plokščias stogas' },
    'inf-1a-0r-1m-02': { desc: 'Apie 101 m² namas 1–2 žmonėms: vienas miegamasis, kabinetas ir dvivietis garažas' },
    'inf-1a-0r-1m-03': { name: 'Kvadratinis mažas namelis su pastoge plėtrai', desc: 'Mažas vieno miegamojo namelis; pastogę galima įrengti vėliau' },
    'inf-1a-0r-1m-04': { name: 'Mažas svečių namelis (42 m²)', desc: 'Vieno miegamojo namelis – svečiams ar sklypo gale' },
    'inf-1a-0r-1m-05': { name: 'Kotedžas su garažu vienam automobiliui', desc: 'Vienas miegamasis, garažas ir terasa' },
    'inf-1a-1r-2m-01': { desc: 'Du miegamieji ir rūsys su technine patalpa bei sandėliu' },
    'inf-1a-1r-3m-01': { name: 'Šlaito namas su rūsiu ir trimis miegamaisiais', desc: 'Gyvenama zona pirmame aukšte, rūsyje – techninė patalpa ir sandėlis' },
    'inf-1a-1r-3m-02': { name: 'Šlaito namas su pastoge ateičiai', desc: 'Trys miegamieji pirmame aukšte, rūsys su technine patalpa; pastogę galima įrengti vėliau' },
    'inf-1a-1r-3m-04': { name: 'Vienaaukštis su garažu, rūsiu ir sporto sale', desc: 'Trys miegamieji, garažas prie namo; rūsyje – sporto salė ir skalbykla' },
    'inf-1a-1r-4m-01': { name: 'Didelis namas su pilnu rūsiu' },
    'inf-1a-1r-4m-02': { desc: 'Miegamieji pirmame aukšte, rūsyje – pirtis ir kino kambarys' },
    'inf-1a-1r-5m-01': { name: 'Penki miegamieji ir rūsys po stačiu stogu', desc: 'Penki miegamieji viename aukšte, rūsys su sandėliu ir technine patalpa' },
    'inf-ma-0r-1m-01': { name: 'Mansardinis namas porai', desc: 'Dienos zona apačioje, miegamasis ir sandėliukas mansardoje' },
    'inf-ma-0r-1m-02': { name: 'Vasarnamis su miegamąja pastoge', desc: 'Apačioje svetainė su virtuve ir vonia, miegamasis pastogėje; terasa' },
    'inf-ma-0r-1m-03': { name: 'Namelis su mansarda ir darbo kambariu', desc: 'Miegamasis ir darbo kambarys mansardoje, apačioje dienos zona; stoglangiai' },
    'inf-ma-0r-1m-05': { name: 'Erdvus vieno miegamojo namas su mansarda', desc: 'Miegamasis su drabužine ir darbo kambarys mansardoje, dienos zona apačioje' },
    'inf-ma-0r-2m-01': { name: 'Mažas mansardinis dviem', desc: '6,5 × 8 m planas: svetainė su virtuve ir vonia parteryje, du miegamieji mansardoje' },
    'inf-ma-0r-2m-02': { desc: 'Parteryje – viena erdvė su virtuve, mansardoje du miegamieji' },
    'inf-ma-0r-2m-03': { name: 'Mažas mansardinis su frontonais', desc: 'Du miegamieji mansardoje, dienos zona apačioje' },
    'inf-ma-0r-2m-04': { name: 'Kvadratinis namelis su mansarda', desc: '7,8 × 7,1 m planas, du miegamieji mansardoje' },
    'inf-ma-0r-3m-03': { name: 'Status mansardinis namas', desc: 'Apie 93 m² naudingo ploto, status 43° stogas, trys miegamieji mansardoje' },
    'inf-ma-0r-3m-07': { name: 'Mansardinis su žema pastogės sienele', desc: 'Dienos zona apačioje, miegamieji mansardoje po stačiu 45° stogu' },
    'inf-ma-0r-3m-08': { name: 'Barnhouse su erdvia dienos zona', desc: 'Modernus „barnhouse“: svetainė su valgomuoju ir atskira virtuvė apačioje, trys miegamieji viršuje' },
    'inf-ma-0r-3m-11': { name: 'Mažas namelis: trys miegamieji viršuje', desc: 'Apie 87 m² namas su trimis miegamaisiais mansardoje; pagrindas apie 62 m²' },
    'inf-ma-0r-3m-12': { name: 'Didelė svetainė, visi miegamieji viršuje', desc: 'Apačioje tik dienos zona, miegamieji mansardoje' },
    'inf-ma-0r-3m-15': { name: 'Dviejų kartų šeimos namas su mansarda', desc: 'Trys miegamieji mansardoje, dienos zona ir WC apačioje' },
    'inf-ma-0r-4m-07': { name: 'Mansarda keturiems miegamiesiems su garažu', desc: '11,3 × 8,2 m namas su garažu: svečių kambarys apačioje, trys miegamieji mansardoje' },
    'inf-ma-0r-4m-11': { desc: 'Erdvūs miegamieji mansardoje, svečių kambarys apačioje; be garažo' },
    'inf-ma-0r-4m-15': { name: 'Modernus „tvartas“ su garažu', desc: 'Moderni tvarto forma, didelė dienos erdvė ir garažas' },
    'inf-ma-0r-4m-17': { name: 'Didelis mansardinis dviem kartoms', desc: 'Svečių kambarys ir dienos zona apačioje, trys miegamieji viršuje; dušai abiejuose aukštuose' },
    'inf-ma-0r-5m-02': { name: 'Penki miegamieji nedideliame name', desc: 'Apie 130 m² naudingo ploto: svečių kambarys apačioje, keturi maži miegamieji mansardoje' },
    'inf-ma-1r-3m-03': { name: 'Mansardinis su rūsiu techninėms patalpoms' },
    'inf-ma-1r-5m-01': { desc: '5 miegamieji (1 apačioje + 4 viršuje) su rūsiu – didelei šeimai' },
    'inf-2a-0r-2m-02': { desc: '8,3 × 7,5 m planas: du miegamieji viršuje, dienos zona apačioje' },
    'inf-2a-0r-3m-01': { name: 'Dviaukštis su stačiu stogu', desc: 'Dviaukštis 10 × 8,4 m namas su stačiu 43° stogu; trys miegamieji viršuje' },
    'inf-2a-0r-3m-02': { desc: '9,3 × 8,4 m plokščiastogis: dienos zona apačioje, trys miegamieji viršuje' },
    'inf-2a-0r-3m-03': { name: 'Kompaktiškas dviaukštis su trimis miegamaisiais', desc: 'Apie 104 m² naudingo ploto ant ~68 m² pagrindo – „startinis“ šeimos namas' },
    'inf-2a-0r-3m-06': { name: 'Dviaukštis su privačia zona viršuje' },
    'inf-2a-0r-3m-09': { name: 'Dviaukštė vila su kabinetu ir garažu', desc: 'Garažas, kabinetas ir dienos zona pirmame aukšte, trys miegamieji viršuje' },
    'inf-2a-0r-3m-10': { name: 'Plokščiastogis su dideliu tėvų miegamuoju', desc: 'Trys miegamieji ir drabužinė viršuje; apačioje dienos zona ir didelė skalbykla' },
    'inf-2a-0r-4m-01': { name: 'Dviaukštis su dvigubu garažu ir svečių kambariu', desc: 'Svečių kambarys apačioje ir trys miegamieji viršuje; dvivietis garažas ir terasa' },
    'inf-2a-0r-4m-04': { desc: '4 miegamieji ant ~85 m² pagrindo, plokščias stogas, be garažo' },
    'inf-2a-0r-4m-06': { name: 'Dviaukštis su kampine terasa', desc: 'Svečių kambarys ir dienos zona apačioje, trys miegamieji viršuje; terasa prie svetainės' },
    'inf-2a-0r-4m-07': { name: 'Daugiakartės šeimos namas su garažu', desc: 'Svečių kambarys apačioje tinka seneliams, trys miegamieji viršuje; garažas' },
    'inf-2a-0r-4m-10': { name: 'Namas su garažu ir keturiais miegamaisiais', desc: 'Svečių kambarys apačioje, trys miegamieji viršuje; dvivietis garažas ir 30° keturšlaitis stogas' },
    'inf-2a-0r-4m-12': { name: 'Dviaukštis dviem kartoms', desc: 'Svečių kambarys ir dienos zona apačioje, trys miegamieji viršuje; dušas apačioje ir viršuje' },
    'inf-2a-0r-5m-01': { name: 'Penki miegamieji dviejuose aukštuose', desc: 'Keturi miegamieji viršuje ir svečių kambarys apačioje' },
    'inf-2a-0r-5m-03': { name: 'Modernus dviaukštis su penkiais miegamaisiais', desc: 'Apie 350 m²: svečių kambarys apačioje, keturi miegamieji viršuje, garažas' },
    'inf-2a-0r-5m-04': { name: 'Platus dviaukštis su labai erdvia dienos zona', desc: 'Dienos erdvė – 124 m², svečių kambarys apačioje ir keturi miegamieji viršuje' },
    'inf-2a-1r-2m-01': { name: 'Vienšlaitis kompaktiškas namas su rūsiu' },
    'inf-2a-1r-2m-02': { desc: 'Status 45° stogas ant kompaktiško 9,3 × 7,1 m dviaukščio' },
    'inf-2a-1r-3m-01': { name: 'Kompaktiškas namas šlaite su rūsiu', desc: 'Trys lygiai: rūsys, dienos zona ir miegamųjų aukštas' },
    'inf-2a-1r-5m-01': { name: 'Erdvus namas su rūsiu: keturi miegamieji viršuje' },
    'inf-2a-2r-4m-01': { name: 'Šlaito vila su dviem rūsio aukštais', desc: 'Dviejuose rūsio aukštuose – kino kambarys, vyno rūsys ir sporto salė' },
    'inf-3a-0r-3m-01': { name: 'Trijų aukštų namas su poilsio kambariu' },
    'inf-3a-0r-3m-02': { name: 'Miesto namas trimis aukštais', desc: '9,3 × 8,4 m planas, trys aukštai, poilsio kambarys viršuje' },
    'inf-3a-0r-3m-04': { name: 'Erdvus trijų aukštų namas be garažo' },
    'inf-3a-1r-3m-01': { name: 'Kubas: trys aukštai ir rūsys su sporto sale' },
  };
  let ALL = null;
  /** Tikri (informatorių) projektai įmaišomi tolygiai tarp generuotų (ne sąrašo gale): po kiekvieno ~n/m generuoto – tikras. */
  function interleave(a, b) {
    if (!a.length || !b.length) return a.concat(b);
    const out = [], r = b.length / a.length;
    let j = 0;
    a.forEach((x, i) => { out.push(x); while (j < b.length && j < Math.round((i + 1) * r)) out.push(b[j++]); });
    while (j < b.length) out.push(b[j++]);
    return out;
  }
  function all() {
    if (!ALL) {
      const ok = (d) => d && d.meta && !d.meta.bad;
      ALL = interleave((N.TPL_INF || []).filter(ok), (N.TPL_GEN || []).filter(ok)).map((d) => wrap(Object.assign(d, INF_TXT[d.id])));
    }
    return ALL;
  }
  const find = (id) => all().find((t) => t.id === id);
  /** Filtrui: aukštai ('1' | '1.5' | '2' | '3'), rūsiai, miegamieji, plotas – iš aprašo meta (apskaičiuota iš sugeneruoto projekto). */
  function meta(t) {
    if (t.meta) return t.meta;
    if (t._fm) return t._fm;
    const p = t._p || (t._p = N.normalize(t.build()));
    t._fm = metaOfProject(p);
    return t._fm;
  }
  function metaOfProject(p) {
    const ind = p.rooms.filter((r) => !N.isOutdoor(r) && r.type !== 'garage');
    const ground = [...new Set(ind.filter((r) => r.level >= 0).map((r) => r.level))].sort((a, b) => a - b);
    const top = ground.length ? ground[ground.length - 1] : 0;
    const L = (p.levels || []).find((l) => l.idx === top);
    const attic = top >= 1 && L && L.knee > 0 && N.Attic && N.Attic.eligible(p, top);
    const fl = ground.length <= 1 ? '1' : attic ? (ground.length === 2 ? '1.5' : String(ground.length - 0.5)) : String(Math.min(3, ground.length));
    const bas = new Set(ind.filter((r) => r.level < 0).map((r) => r.level)).size;
    const bed = ind.filter((r) => r.type === 'bedroom' || r.type === 'kids').length;
    let area = 0;
    try { area = N.Norms.areas(p).naud; } catch (e) { area = 0; }
    return { fl, bas, bed, area: Math.round(area * 10) / 10, garage: p.rooms.some((r) => r.type === 'garage') };
  }

  /* ---------- Pradžios vedlys ---------- */
  /** Antžeminių aukštų naudingasis plotas (vedlio „dydis“ – be rūsių; rūsiai pridedami). */
  const agArea = (p) => { const A = N.Core.areas(p); return (A.levels || []).filter((l) => l.li >= 0).reduce((s, l) => s + (l.naud || 0), 0); };
  const errsOf = (p) => N.Norms.check(p).filter((x) => x.severity === 'klaida');
  /** E12 ribos: kambarys ≥ 2 m² ir ≤ 150 m² (garažas ≤ 250 m²). */
  const roomBad = (p) => p.rooms.filter((r) => !N.isOutdoor(r)).some((r) => { const a = N.G.area(r.pts) / 1e4; return (r.type === 'garage' ? a > 250 : a > 150) || a < 2; });
  /** Mastelio parinkimas plotui: d[key] keičiamas, kol antžeminis plotas ≈ T (±3 %). */
  function fitArea(d, T, key, k0, lo, hi, n) {
    let k = k0, best = null;
    for (let i = 0; i < n; i++) {
      d[key] = +k.toFixed(4);
      const p = build(d), A = agArea(p);
      if (!best || Math.abs(A - T) < Math.abs(best.A - T)) best = { p, A, k: d[key] };
      if (!(A > 0) || Math.abs(A - T) / T < 0.03) break;
      const k2 = N.clamp(k * Math.pow(T / A, i < 2 ? 0.8 : 0.95), lo, hi);
      if (Math.abs(k2 - k) < 0.004) break;
      k = k2;
    }
    d[key] = best.k;
    return best;
  }
  /** Vienos formos bandymas: įprastas išdėstymas → siauresnės patalpos → kompaktiškas (mažam namui). */
  function wizardTry(d, T) {
    delete d.s; delete d.compact;
    let r = fitArea(d, T, 'k', 1, 0.62, 1.7, 6), st = { k: r.k };
    if (r.A > T * 1.1) {
      for (const sh of [0.88, 0.78, 0.7]) {
        d.s = sh;
        const r2 = fitArea(d, T, 'k', 0.62, 0.62, 1.7, 3);
        if (r2.A < r.A) { r = r2; st = { k: r2.k, s: sh }; }
        if (r.A <= T * 1.1) break;
      }
      delete d.s;
    }
    if (r.A > T * 1.1 && !['T', 'U', 'atrium'].includes(d.form)) {
      d.k = 0.62;
      const r3 = fitArea(d, T, 'compact', 1, 0.85, 1.6, 6);
      if (r3.A < r.A || Math.abs(r3.A - T) < Math.abs(r.A - T)) { r = r3; st = { k: 0.62, compact: r3.k }; }
      delete d.compact;
    }
    // vis dar per didelis 1–2 miegamųjų daugiaaukštis – labai mažas išdėstymas (d.tiny: sraigtiniai laiptai, mažesni aukštų pėdsakai),
    // tik jei be normų klaidų ir kambarių ribų pažeidimų
    if (r.A > T * 1.1 && d.fl !== '1' && d.bed <= 2 && !['T', 'U', 'atrium'].includes(d.form)) {
      const keep = { k: d.k, knee: d.knee };
      d.k = 0.62; d.tiny = 1; if (d.fl === '1.5') d.knee = 160;
      const r4 = fitArea(d, T, 'compact', 1, 0.85, 1.6, 6);
      if (r4.A < r.A - 1 && !errsOf(r4.p).length && !roomBad(r4.p)) { r = r4; st = { k: 0.62, compact: r4.k, tiny: 1 }; if (d.knee) st.knee = d.knee; }
      else { delete d.tiny; if (keep.knee == null) delete d.knee; else d.knee = keep.knee; }
      d.k = keep.k; delete d.compact;
    }
    Object.assign(d, st);
    if (!st.s) delete d.s;
    if (!st.compact) delete d.compact;
    if (!st.tiny) delete d.tiny;
    return r;
  }
  /** Artimiausios formos mažam namui: U / atriumas → L → stačiakampis; T → L → stačiakampis; L → stačiakampis. */
  const NEAR = { atrium: ['U', 'L', 'rect'], U: ['L', 'rect'], T: ['L', 'rect'], L: ['rect'], rect: [], row: ['rect'] };
  /** o: { form: rect|L|T|U|atrium, area (m², antžeminių aukštų naudingasis; rūsiai – papildomai) arba w × d (m),
        fl: '1'|'1.5'|'2'|'3', bas: 0–2, bed: 1–6, roof?, garage? }.
      Plotas nedidinamas: mažam namui – kompaktiškas išdėstymas; jei forma tokio ploto neleidžia – artimiausia forma ir
      švelnus paaiškinimas (note); jei net mažiausias namas didesnis – note ir minArea. Normų klaidos taisomos generatoriumi. */
  function wizard(o, quick) { // quick – be konstrukcijų / energijos pataisų (wizardPlan paieška; pataisos – tik pasirinktam namui)
    const fl = ['1', '1.5', '2', '3'].includes(String(o.fl)) ? String(o.fl) : '1';
    const bed = N.clamp(Math.round(+o.bed || 3), 1, 6);
    const bas = N.clamp(Math.round(+o.bas || 0), 0, 2);
    const form0 = FORM_NAME[o.form] ? o.form : 'rect';
    const nG = fl === '1' ? 1 : fl === '1.5' ? 1.6 : +fl;
    let area = +o.area;
    if (!(area > 0) && +o.w > 0 && +o.dd > 0) area = +o.w * +o.dd * 0.78 * nG; // matmenys → naudingas plotas (sienos, laiptai ~22 %)
    if (!(area > 0)) area = 60 + 25 * bed;
    const asked = Math.round(area);
    const T = N.clamp(area, 20, 420);
    const roofOf = (form) => {
      const roof = o.roof ? { type: o.roof } : { type: fl === '1.5' ? 'gable' : fl === '3' || form === 'atrium' ? 'flat' : fl === '2' ? 'hip' : 'gable' };
      if (fl === '1.5' && !['gable', 'hip', 'barn', 'mansard'].includes(roof.type)) roof.type = 'gable';
      return roof;
    };
    const mk = (form) => ({ id: 'vedlys', name: 'Mano namas', fl, bas, bed, area: T, form, roof: roofOf(form), style: o.style || 'modern', garage: +o.garage || 0, open: true, office: false, v: 0, wz: 1 });
    let d = mk(form0), r = wizardTry(d, T), form = form0;
    // forma neleidžia tokio mažo ploto – artimiausia forma (ne didesnis plotas)
    if (r.A > T * 1.1) {
      for (const f2 of NEAR[form0] || []) {
        const d2 = mk(f2), r2 = wizardTry(d2, T);
        if (r2.A < r.A - 1) { d = d2; r = r2; form = f2; }
        if (r.A <= T * 1.1) break;
      }
    }
    // K3: per siauri / per maži kambariai – didinamas tų tipų mažiausias plotis (d.mw, kaip šablonų įrankyje tools/sablonai-lib.js fitOne)
    const MWB = { living: 360, bedroom: 300, kids: 300, office: 300, bath: 200, wc: 120, hall: 160, corridor: 120, kitchen: 220, depth: 300 };
    for (let i = 0; i < 6; i++) {
      const need = {};
      N.Norms.check(r.p).filter((x) => (x.code === 'area' || x.code === 'width') && x.roomId).forEach((x) => {
        const q = r.p.rooms.find((z) => z.id === x.roomId);
        if (!q) return;
        const xs = q.pts.map((v) => v[0]), ys = q.pts.map((v) => v[1]), wx = Math.max(...xs) - Math.min(...xs), wy = Math.max(...ys) - Math.min(...ys);
        need[q.type !== 'living' && wy < wx - 5 && wy < 300 ? 'depth' : q.type] = 1; // sekli juosta – juostų gylis
      });
      if (!Object.keys(need).length) break;
      const mw0 = d.mw;
      d.mw = Object.assign({}, d.mw);
      Object.keys(need).forEach((t2) => { d.mw[t2] = d.mw[t2] ? d.mw[t2] + 20 : MWB[t2] || 300; });
      try { r = wizardTry(d, T); } catch (e) { d.mw = mw0; r = wizardTry(d, T); break; } // per platus kambarys nebetelpa išdėstyme
    }
    let p = r.p;
    // normų klaidos: mansardoje – aukštesnė pusaukštė sienelė, kitaip nežymiai keičiamas mastelis (kaip generatorius)
    let errs = errsOf(p), rb = roomBad(p);
    for (let i = 0; i < 4 && fl === '1.5' && errs.some((x) => x.code === 'attic'); i++) {
      d.knee = Math.min(160, (d.knee || 100) + 20);
      const p2 = build(d), e2 = errsOf(p2);
      if (e2.length <= errs.length) { p = p2; errs = e2; rb = roomBad(p2); } else { d.knee -= 20; break; }
    }
    const kk = d.compact ? 'compact' : 'k', k0 = d[kk];
    for (let i = 0; i < 4 && (errs.length || rb); i++) {
      d[kk] = +(k0 * [1.04, 0.96, 1.08, 0.93][i]).toFixed(4);
      const p2 = build(d), e2 = errsOf(p2), r2 = roomBad(p2);
      if (e2.length + r2 < errs.length + rb && Math.abs(agArea(p2) - T) <= Math.max(Math.abs(r.A - T), T * 0.1)) { p = p2; errs = e2; rb = r2; }
    }
    // likusios klaidos – generatoriaus pataisymai (didesni ar papildomi langai, durys, turėklai), kaip „Pataisyti“ normų skiltyje
    if (errs.length && N.Norms.applyFix) {
      const fake = { p, locked: false, commit() { p._rev = (p._rev || 0) + 1; }, toast() {}, renderPanel() {} };
      for (let pass = 0; pass < 3 && errs.length; pass++) {
        let n = 0;
        errs.forEach((f) => { try { if (f.fx && N.Norms.fixLabel(p, f) && N.Norms.applyFix(fake, f)) n++; } catch (e) { /* pataisymas neprivalomas */ } });
        errs = errsOf(p);
        if (!n) break;
      }
    }
    // kritikas P1: ir kambarių įspėjimai, kuriuos generatorius moka pataisyti (šviesa, evakuacinis langas) – kaip „Pataisyti“ normų skiltyje
    if (N.Norms.applyFix) {
      const fake = { p, locked: false, commit() { p._rev = (p._rev || 0) + 1; }, toast() {}, renderPanel() {} };
      for (let pass = 0; pass < 3; pass++) {
        let n = 0;
        roomWarns(p).forEach((f) => { try { if (f.severity !== 'klaida' && f.fx && N.Norms.fixLabel(p, f) && N.Norms.applyFix(fake, f)) n++; } catch (e) { /* pataisymas neprivalomas */ } });
        if (!n) break;
      }
      errs = errsOf(p);
    }
    if (!quick) { try { polishLive(p); } catch (e) { console.warn('vedlio pataisos', e); } errs = errsOf(p); }
    if (N.furnCheckFix) { try { N.furnCheckFix(p, { any: true }); } catch (e) { console.warn('furncheck', e); } }
    const Ar = agArea(p), A = Math.round(Ar);
    let note = '', minArea = null;
    const flN = FL_NAME[fl === '1.5' ? 1.5 : +fl].toLowerCase();
    if (form !== form0) note = tt('{f} namui {a} m² per mažai – sukūrėme artimiausios formos: {g}. Formą ir dydį galėsite keisti plane.', { f: FORM_NAME[form0], a: asked, g: FORM_NAME[form].toLowerCase() });
    if (Ar > T * 1.1) {
      minArea = A;
      note = (note ? note + ' ' : '') + tt('Mažiausias {fl} namas su {n} miegam. – apie {a} m² (prašėte {b} m²), todėl sukūrėme jį.', { fl: flN, n: bed, a: A, b: asked });
    } else if (Ar < T * 0.9) note = (note ? note + ' ' : '') + tt('Didžiausias toks namas – apie {a} m² (prašėte {b} m²).', { a: A, b: asked });
    if (d.tiny) note = (note ? note + ' ' : '') + tt('Mažam namui – kompaktiškas išdėstymas su sraigtiniais laiptais (laiptus galėsite pakeisti).');
    p.name = 'Mano namas – ' + (FORM_NAME[form] || '').replace(/^[A-ZĄ-Ž](?=[a-zą-ž])/, (c) => c.toLowerCase()) + ', ' + flN;
    p.template = null;
    p.wizard = { form, form0, fl, bas, bed, area: asked, compact: !!d.compact, tiny: !!d.tiny };
    const warn = roomWarns(p);
    return { p, errors: errs, warn, meta: metaOfProject(p), note, minArea, area: A, form, roomBad: roomBad(p) };
  }
  /* kritikas P1: vedlys tyliai nekeičia užsakymo. wizardPlan(o) – prieš kuriant: jei namas su tokiu plotu, forma ir miegamųjų skaičiumi
     gautųsi didesnis, kitos formos ar su kambarių įspėjimais (per maži / per siauri kambariai, šviesa), grąžinami du pasiūlymai:
     mažiau miegamųjų (kiek telpa) ir mažiausias tinkamas plotas. Namas kuriamas tik be kambarių įspėjimų ir apsaugų pranešimų. */
  /** Kritikas P1 / BAIGTA „Greitas namas be įspėjimų“: vedlio namui – tos pačios pataisos kaip šablonams (tools/sablonai-lib.js polishOne),
      tik iškart projekte: angos > 2,4 m laikančiose sienose – plieninė sąrama (capOpenings), energinė klasė A++ (N.Norms.improveCands,
      pirmenybė šiltinimui ir langams), gegnių žingsnis, perdangų tarpatramis ir 2 a. sienos ant atramų (N.Core.Structure.auto),
      šviesa ir evakuacinis langas (N.Norms pataisos, N.Norms.winPlan). Kambarių dydžiai ir plotas nekeičiami. */
  function polishLive(p) {
    const S = N.Core && N.Core.Structure, NO = N.Norms;
    const warn = () => { p._rev = (p._rev || 0) + 1; return NO.check(p).filter((x) => x.severity === 'klaida' || x.severity === 'įspėjimas'); };
    const has = (re) => warn().some((x) => re.test(x.code));
    if (S && S.bigOpenings && S.bigOpenings(p).length) capOpenings(p, 240);
    const PREF = ['roof', 'floor', 'wall', 'win', 'recup', 'pv', 'found', 'struct', 'heat', 'geo'];
    const energize = () => {
      if (!NO.energy || !NO.improveCands) return;
      for (let i = 0; i < 6; i++) {
        p._rev = (p._rev || 0) + 1;
        const e0 = NO.energy(p);
        if (!e0 || e0.passA) break;
        const tries = NO.improveCands(p).map(([key, , fn]) => { const c = N.clone(p); fn(c); c._rev = (c._rev || 0) + 1; const e = NO.energy(c); return { fn, pass: e.passA, gain: e0.C1 - e.C1, pref: PREF.indexOf(key) < 0 ? 99 : PREF.indexOf(key) }; });
        const pick = tries.filter((t) => t.pass).sort((a, b) => a.pref - b.pref)[0] || tries.sort((a, b) => b.gain - a.gain)[0];
        if (!pick || pick.gain <= 0) break;
        pick.fn(p);
      }
      p._rev = (p._rev || 0) + 1;
    };
    energize();
    if (has(/^str-rafter$/)) {
      for (const r of [{ rafterStep: 60 }, { purlins: 1 }, { purlins: 1, rafterStep: 60 }, { purlins: 2 }]) {
        const c = N.clone(p); Object.assign(c.roof, r); c._rev = (c._rev || 0) + 1;
        if (!NO.check(c).some((x) => x.code === 'str-rafter')) { Object.assign(p.roof, r); break; }
      }
    }
    // šviesa ir evakuacinis langas
    if (NO.applyFix) {
      const app = { p, locked: false, commit() { p._rev = (p._rev || 0) + 1; }, renderAll() {}, render() {}, renderPanel() {}, toast() {}, setLevel() {} };
      const tried = new Set();
      for (let i = 0; i < 16; i++) {
        const f = warn().find((x) => ['escape', 'light'].includes(x.code) && x.fx && !tried.has(x.code + x.roomId + JSON.stringify(x.fx)));
        if (!f) break;
        tried.add(f.code + f.roomId + JSON.stringify(f.fx));
        try { NO.applyFix(app, f); } catch (e) { /* kitas radinys */ }
      }
    }
    for (let i = 0; i < 4 && NO.winPlan; i++) {
      const f = warn().find((x) => x.code === 'light' && x.roomId);
      if (!f) break;
      let o = null;
      try { o = NO.winPlan(p, f.roomId); } catch (e) { o = null; }
      if (!o) break;
      p.openings.push(o);
    }
    if (has(/^str-(span|offset)$/) && S && S.auto) { S.auto(p, 12); p._rev = (p._rev || 0) + 1; }
    // didelis vieno aukšto namas be laikančių vidinių sienų (pasiūlymų nėra – vienos sienos neužtenka): visos pertvaros – laikančios,
    // tada sijos ir kolonos (N.Core.Structure.auto); priimama, jei konstrukcijų radinių sumažėja (didelės angos – sąramos žemiau)
    if (has(/^str-span$/) && S && S.setBearing && S.keysOf && S.auto) {
      const nStr = (q) => { q._rev = (q._rev || 0) + 1; return NO.check(q).filter((x) => /^str-/.test(x.code) && x.code !== 'str-bigopen' && (x.severity === 'klaida' || x.severity === 'įspėjimas')).length; };
      const c = N.clone(p), keys = [];
      (c.levels || []).forEach((l) => N.levelGeom(c, l.idx).walls.forEach((w) => { if (!w.ext && w.kind !== 'fence' && !N.isBearingWall(w)) keys.push(...S.keysOf(w)); }));
      if (keys.length) {
        S.setBearing(c, keys, true); c._rev = (c._rev || 0) + 1;
        S.auto(c, 12);
        if (nStr(c) < nStr(p)) { p.wallProps = c.wallProps; p.supports = c.supports; p._rev = (p._rev || 0) + 1; }
      }
    }
    if (has(/^str-bigopen$/)) capOpenings(p, 240);
    energize(); // nauji langai ir sąramos keičia šilumos nuostolius
    // užstatymo tankis: vedlio sklypas (stačiakampis) didinamas tolygiai į visas puses, kol tankis telpa į normą
    const s = p.site;
    for (let i = 0; i < 12 && s && s.w > 0 && s.d > 0 && !(s.poly && s.poly.length) && has(/^cover$/); i++) {
      const dw = Math.max(100, Math.round((s.w * 0.06) / 50) * 50), dd = Math.max(100, Math.round((s.d * 0.06) / 50) * 50);
      s.x -= dw; s.w += 2 * dw; s.y -= dd; s.d += 2 * dd;
    }
    p._rev = (p._rev || 0) + 1;
    return p;
  }
  const ROOM_WARN = ['area', 'width', 'light', 'escape', 'stairspiral', 'height', 'attic', 'doorw', 'vent'];
  const roomWarns = (p) => N.Norms.check(p).filter((x) => x.severity === 'klaida' || (x.severity === 'įspėjimas' && ROOM_WARN.includes(x.code)));
  const runCache = new Map();
  function wizardRun(o) {
    const k = JSON.stringify(o);
    if (runCache.has(k)) return runCache.get(k);
    const r = wizard(o, true);
    if (runCache.size > 60) runCache.delete(runCache.keys().next().value);
    runCache.set(k, r);
    return r;
  }
  /** Tinkamas namas: toks, kokio prašyta (forma, ne didesnis plotas), be kambarių įspėjimų ir apsaugų pranešimų. */
  const wizardOk = (r) => !r.warn.length && !r.minArea && !r.roomBad && r.form === r.p.wizard.form0 && !(N.Apsaugos && N.Apsaugos.check(r.p).length);
  /** Pasirinktam (tinkamam) vedlio namui – konstrukcijų, energijos, šviesos pataisos (polishLive) vieną kartą. */
  function polished(r) {
    if (r._pol) return r;
    r._pol = true;
    try { polishLive(r.p); if (N.furnCheckFix) N.furnCheckFix(r.p, { any: true }); } catch (e) { console.warn('vedlio pataisos', e); }
    fitA(r.p);
    r.p._rev = (r.p._rev || 0) + 1;
    r.errors = errsOf(r.p); r.warn = roomWarns(r.p); r.meta = metaOfProject(r.p);
    return r;
  }
  const AREA_MAX = 400, up5 = (x) => Math.ceil(x / 5) * 5;
  function wizardPlan(o) {
    const r = wizardRun(o);
    if (wizardOk(r)) return { ok: true, r: polished(r) };
    const W = r.p.wizard, base = Object.assign({}, o, { form: W.form0, fl: W.fl, bas: W.bas });
    delete base.w; delete base.dd;
    const okAt = (bed, area) => wizardOk(wizardRun(Object.assign({}, base, { bed, area })));
    // per mažas (mažiausias namas didesnis, kambariai per maži / siauri) ar per didelis (kambarys > 150 m², per tamsūs)
    const small = !!r.minArea || r.form !== W.form0 || r.warn.some((x) => x.code === 'area' || x.code === 'width');
    // 1) kitas miegamųjų skaičius tam pačiam plotui: per mažam – mažiau, per dideliam – daugiau
    let beds = null;
    const order = [];
    for (let b = W.bed - 1; b >= 1; b--) order.push(b);
    for (let b = W.bed + 1; b <= 6; b++) (small ? order.push(b) : order.unshift(b));
    for (const b of order) if (okAt(b, W.area)) { beds = { bed: b, area: W.area }; break; }
    // 2) mažiausias tinkamas didesnis plotas (tiems patiems miegamiesiems, jei nepavyksta – vienu ar dviem mažiau)
    let bigger = null;
    for (let b = W.bed; b >= Math.max(1, W.bed - 2) && !bigger; b--) {
      let lo = W.area, x = up5(Math.max(W.area + 5, r.minArea || 0));
      while (x <= AREA_MAX) {
        if (okAt(b, x)) { bigger = { area: x, bed: b }; break; }
        lo = x; x = x >= AREA_MAX ? AREA_MAX + 1 : Math.min(AREA_MAX, up5(x * 1.15 + 5));
      }
      for (let i = 0; i < 3 && bigger && bigger.area - lo > 5; i++) { // mažiausias tinkamas (kas 5 m²)
        const m = up5((lo + bigger.area) / 2);
        if (m >= bigger.area) break;
        if (okAt(b, m)) bigger.area = m; else lo = m;
      }
    }
    // 3) per didelis – didžiausias tinkamas mažesnis plotas
    let smaller = null;
    if (!small || !bigger) {
      let hi = W.area, x = Math.floor(Math.min(W.area - 5, W.area / 1.15) / 5) * 5;
      while (x >= 30) { if (okAt(W.bed, x)) { smaller = { area: x, bed: W.bed }; break; } hi = x; x = Math.floor((x / 1.15 - 5) / 5) * 5; }
      for (let i = 0; i < 3 && smaller && hi - smaller.area > 5; i++) {
        const m = Math.floor((hi + smaller.area) / 10) * 5;
        if (m <= smaller.area) break;
        if (okAt(W.bed, m)) smaller.area = m; else hi = m;
      }
    }
    const fewer = beds && beds.bed < W.bed ? beds : null; // suderinamumui (ankstesnis laukas)
    return { ok: false, r, asked: W.area, bed: W.bed, form: W.form0, fl: W.fl, small, beds, fewer, bigger, smaller };
  }
  /** Kritikas P1 / BAIGTA „Greitas namas be įspėjimų“: N.TplPlus.wizard(o) – namas, kurį gauna vartotojas. Jei prašytas derinys
      be kambarių įspėjimų netelpa (wizardPlan pasiūlymai), sukuriamas pirmasis tinkamas pasiūlymas (tas pats miegamųjų skaičius ir
      didesnis plotas, per dideliam – mažesnis, kitaip – kitas miegamųjų skaičius) su paaiškinimu r.note; jei tinkamo nėra – prašytas
      namas su pataisomis (konstrukcijos, energija, šviesa). Generatoriaus elgsena be pasiūlymų – wizardRaw(o). */
  function wizardUser(o) {
    const pl = wizardPlan(o);
    const nwOf = (r) => N.Norms.check(r.p).filter((x) => x.severity === 'klaida' || x.severity === 'įspėjimas'); // visi įspėjimai (ir konstrukcijų)
    const tryQ = (q, base) => {
      const o2 = Object.assign({}, o, base, { bed: q.bed, area: q.area });
      delete o2.w; delete o2.dd;
      const p2 = wizardPlan(o2);
      if (!p2.ok) return null;
      p2.r.p._rev = (p2.r.p._rev || 0) + 1;
      const ws = nwOf(p2.r);
      return { q, r: p2.r, nw: ws.length, small: ws.some((x) => x.code === 'area' || x.code === 'width') };
    };
    // FABLE-A (BAIGTA 7a): po galutinių pataisų (storesnės sienos energijai ir pan.) kambarys gali likti keliomis dešimtosiomis m² per mažas
    // (pvz. U formos 40 m² su 3 miegam. – vaikų kambarys 8,8 m² < 9 m²) – plotas didinamas po 5 m², kol įspėjimų nebelieka
    const grow = (best, base) => {
      for (let a = up5(best.q.area + 1), i = 0; best.nw && best.small && i < 10 && a <= AREA_MAX; i++, a += 5) {
        const c = tryQ({ bed: best.q.bed, area: a }, base);
        if (c && c.nw < best.nw) best = c;
      }
      return best;
    };
    const withNote = (best, asked, bed, small) => {
      const { q, r } = best, why = small ? tt('kambariai būtų per maži ar per siauri') : tt('kambariai būtų per dideli ar per tamsūs');
      const note = tt('Prašytas namas ({a} m², {n} miegam.) be pastabų netelpa – {w}, todėl sukūrėme {a2} m² su {n2} miegam. Dydį ir kambarius galėsite keisti plane.', { a: asked, n: bed, w: why, a2: r.area, n2: r.meta.bed });
      const p = N.clone(r.p);
      p.wizard = Object.assign({}, p.wizard, { asked, askedBed: bed });
      return Object.assign({}, r, { p, note: r.note ? note + ' ' + r.note : note, offer: q, minArea: q.area > asked ? r.area : null });
    };
    if (pl.ok) {
      const ws = nwOf(pl.r);
      if (!ws.some((x) => x.code === 'area' || x.code === 'width')) return pl.r;
      const W = pl.r.p.wizard, b = grow({ q: { bed: W.bed, area: W.area }, r: pl.r, nw: ws.length, small: true }, { form: W.form0, fl: W.fl, bas: W.bas });
      return b.r === pl.r ? pl.r : withNote(b, W.area, W.bed, true);
    }
    const raw = pl.r, base = { form: pl.form, fl: pl.fl, bas: raw.p.wizard.bas };
    const order = pl.small ? [pl.bigger && pl.bigger.bed === pl.bed ? pl.bigger : null, pl.beds, pl.bigger, pl.smaller] : [pl.smaller, pl.beds, pl.bigger];
    let best = null;
    for (const q of order.filter(Boolean)) {
      const c = tryQ(q, base);
      if (!c) continue;
      if (!best || c.nw < best.nw) best = c; // pirmenybė – be jokių įspėjimų (ir konstrukcijų)
      if (!best.nw) break;
    }
    if (best) return withNote(grow(best, base), pl.asked, pl.bed, pl.small);
    return polished(Object.assign({}, raw, { p: N.clone(raw.p), _pol: false }));
  }

  /* ---------- Šablonų langas: filtras, kortelės, miniatiūros ---------- */
  const esc = (x) => String(x == null ? '' : x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tt = (x, v) => (N.t ? N.t(x, v) : x);
  const FL_SHORT = { 1: '1 aukštas', 1.5: '1 + mansarda', 2: '2 aukštai', 2.5: '2 + mansarda', 3: '3 aukštai' };
  /** Bet kurio šablono (esamo ar papildomo) filtro duomenys: { fl, bas, bed, area, garage }. Esamiems – iš sukurto projekto (t._p). */
  function fmeta(t) {
    if (t.meta) return t.meta;
    if (!t._fm && t._p) t._fm = metaOfProject(t._p);
    return t._fm || null;
  }
  /** Papildomiems šablonams – „Padėsime išsirinkti“ atitikimo duomenys (be kainos – ji skaičiuojama atidarius). */
  function statsOf(t) {
    if (t._s || !t.meta) return t._s;
    const m = t.meta, rt = (t.d.roof || {}).type;
    t._s = { area: m.area, bedrooms: m.bed, floors: Math.ceil(+m.fl) + m.bas, basement: m.bas > 0, flat: ['flat', 'green', 'terrace'].includes(rt), garage: !!m.garage, total: price(t.id, 'keep') };
    return t._s;
  }
  /** Griežtas filtras: f = { fl: 'any'|'1'|'1.5'|'2'|'3', bas: 'any'|0|1|2, bed: 0 (visi) | 1–6 (6 = 6 ir daugiau) }. */
  function filter(list, f) {
    f = f || {};
    return list.filter((t) => {
      const m = fmeta(t);
      if (!m) return !(f.fl && f.fl !== 'any') && !(f.bas != null && f.bas !== 'any') && !f.bed;
      if (f.fl && f.fl !== 'any' && m.fl !== String(f.fl)) return false;
      if (f.bas != null && f.bas !== 'any' && m.bas !== +f.bas) return false;
      if (f.bed && (+f.bed >= 6 ? m.bed < 6 : m.bed !== +f.bed)) return false;
      return true;
    });
  }
  function filterHTML(app, shown, total) {
    const f = app.tplF || {}, fu = app.tplFurn || 'keep';
    const chip = (k, v, n, on) => `<button type="button" class="chip${on ? ' on' : ''}" data-tf="${k}:${v}" aria-pressed="${!!on}">${esc(tt(n))}</button>`;
    const fl = f.fl || 'any', bas = f.bas == null ? 'any' : String(f.bas), bed = +f.bed || 0;
    return `<div class="tpf card" role="group" aria-label="${esc(tt('Šablonų filtras'))}">
      <div class="wq"><span>${tt('Aukštai')}</span>${[['any', 'Visi'], ['1', '1'], ['1.5', '1 + mansarda'], ['2', '2'], ['3', '3']].map(([k, n]) => chip('fl', k, n, fl === k)).join('')}</div>
      <div class="wq"><span>${tt('Rūsiai')}</span>${[['any', 'Visi'], ['0', 'Be rūsio'], ['1', '1'], ['2', '2']].map(([k, n]) => chip('bas', k, n, bas === k)).join('')}</div>
      <div class="wq"><span>${tt('Miegamieji')}</span>${[[0, 'Visi'], [1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6+']].map(([k, n]) => chip('bed', k, n, bed === k)).join('')}</div>
      <div class="wq"><span>${tt('Baldai')}</span>${chip('furn', 'keep', 'Palikti baldus', fu !== 'off')}${chip('furn', 'off', 'Nuimti baldus', fu === 'off')}<span class="mu tpf-n" data-tpf-n>${tt('Rodoma {n} iš {m}', { n: shown, m: total })}</span></div>
    </div>`;
  }
  /** Ar yra iš anksto sugeneruota 3D miniatiūra (app/img/sablonai/<id>.jpg; sąrašas – N.TPL_THUMBS, tools/sablonu-miniatiuros.js). */
  const hasThumb = (id) => !!((N.TPL_THUMBS && N.TPL_THUMBS[id]) || (N.TPL_SPRITE && N.TPL_SPRITE[id]));
  /** Miniatiūra: iš lapo (sprite, tools/sablonu-sprite.py – artefakte ≤ 512 failų), kitaip – atskiras JPG. */
  const thumbImg = (id) => {
    const sp = N.TPL_SPRITE && N.TPL_SPRITE[id];
    if (sp) {
      const C = N.TPL_SPRITE_C || 8, [sh, c, r, rows] = sp;
      return `<span class="th3 sp" role="img" aria-label="" data-sheet="${sh}" style="background-image:url(img/sablonai/lapas-${sh}.jpg?v=${esc(N.TPL_SPRITE_V || '')});background-size:${C * 100}% ${rows * 100}%;background-position:${C > 1 ? (c / (C - 1)) * 100 : 0}% ${rows > 1 ? (r / (rows - 1)) * 100 : 0}%"></span>`;
    }
    return `<img class="th3" loading="lazy" decoding="async" src="img/sablonai/${esc(id)}.jpg?v=${esc(N.TPL_THUMBS[id])}" alt="">`;
  };
  /** Atsarginis eskizas (be namo kūrimo): plano formos kontūras. */
  function sketch(d) {
    const P = {
      rect: 'M20 30h120v60H20z', row: 'M10 40h140v40H10z', L: 'M20 25h120v50H70v35H20z', T: 'M15 25h130v45H100v40H60V70H15z',
      U: 'M20 25h120v85h-40V70H60v40H20z', atrium: 'M20 25h120v85H20z M60 65h40v25H60z',
    }[d.form] || 'M20 30h120v60H20z';
    return `<svg class="tps" viewBox="0 0 160 120" aria-hidden="true"><path d="${P}" fill="#e9e6df" stroke="#55595f" stroke-width="2" fill-rule="evenodd"/></svg>`;
  }
  /* ---------- Kainos kortelėse ---------- */
  // Iš anksto apskaičiuota (tools/sablonai-kainos.js → app/js/p-sablonai-kainos.js, N.TPL_PRICES = { key, p: { id: [su baldais, be baldų] } }):
  // ta pati suma kaip kainos juostelė atidarius šabloną (N.Core.derive(p).cost.total – be rezervo GRK-06).
  // Jei kainų versija (N.PRICES_REV + N.PRICES turinio maiša) pasikeitė arba kontrolinis šablonas nebesutampa (±0,5 %) –
  // kainos perskaičiuojamos tingiai fone (requestIdleCallback, po vieną), kad langas neužstrigtų.
  const PR = { live: {}, liveKey: null, keyRev: null, key: null, canary: null, q: null };
  function pricesKey() {
    if (PR.keyRev === (N.PRICES_REV || 0) && PR.key) return PR.key;
    let h = 2166136261;
    const s = JSON.stringify(N.PRICES || {});
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    PR.keyRev = N.PRICES_REV || 0;
    PR.key = PR.keyRev + '|' + (h >>> 0).toString(36);
    return PR.key;
  }
  /** Šablono kaina taip, kaip ją rodys juostelė po newFromTemplate (furn: 'keep' | 'off'). */
  function computePrice(t, furn) {
    const p = slopeFor(N.normalize(t.build()), t);
    if (furn === 'off') stripFurniture(p);
    else if (N.furnCheckFix) { N.furnCheckFix(p, { any: true }); afterFurn(p, t.id); }
    if (N.MatPicker) N.MatPicker.ensure(p);
    return Math.round(N.Core.derive(p).cost.total);
  }
  const storedOk = () => !!(N.TPL_PRICES && N.TPL_PRICES.p && N.TPL_PRICES.key === pricesKey() && PR.canary !== false);
  /** Žinoma kaina arba null (dar neskaičiuota). */
  function syncKey() {
    const key = pricesKey();
    if (PR.liveKey !== key) { PR.live = {}; PR.liveKey = key; PR.canary = null; } // kainos pasikeitė – fone apskaičiuotos nebegalioja
  }
  function price(id, furn) {
    syncKey();
    const i = furn === 'off' ? 1 : 0, L = PR.live[id];
    if (L && L[i] != null) return L[i];
    const T = N.TPL_PRICES;
    if (storedOk() && T.p[id] && T.p[id][i] != null) return T.p[id][i];
    return null;
  }
  const priceTxt = (v) => (v > 0 ? '≈ ' + (N.Core && N.Core.money ? N.Core.money(Math.round(v / 1000) * 1000) : Math.round(v) + ' €') : '');
  /** Tingus perskaičiavimas: kortelės be kainos (data-tpp) – fone, po vieną per laisvą naršyklės akimirką.
      FABLE-A (krovimas): skaičiuojamos TIK ekrane matomos kortelės (ne visi 311 šablonų), tik kai šablonų langas atidarytas,
      po kiekvieno skaičiavimo – ne trumpesnė už jį pertrauka (gija užimta ≤ 50 %), o vartotojui spaudžiant – palaukiama.
      Anksčiau pasenus N.TPL_PRICES raktui visi šablonai buvo skaičiuojami iškart po pradžios ekrano (~0,5 s kiekvienas) –
      pradžia ir „Pradėti nuo šablono“ lėtame kompiuteryje atrodė pilki dešimtis sekundžių. */
  function pricesSoon(app) {
    const ric = window.requestIdleCallback || ((f) => setTimeout(() => f({ timeRemaining: () => 8, didTimeout: true }), 16));
    const furn = (app && app.tplFurn) === 'off' ? 'off' : 'keep';
    const later = (ms) => { PR.q = setTimeout(() => { PR.q = ric(run, { timeout: 400 }); }, ms); };
    const busy = () => { try { return !!(navigator.scheduling && navigator.scheduling.isInputPending && navigator.scheduling.isInputPending()); } catch (e) { return false; } };
    /** Pirmoji ekrane (± 300 px) matoma kortelė be kainos; null – tokių nėra (langas uždarytas arba visos matomos jau turi kainą). */
    const nextVisible = (st) => {
      const H = window.innerHeight || 900, W = window.innerWidth || 1440;
      const els = st.querySelectorAll('[data-tpl] [data-tpp]');
      for (let i = 0; i < els.length; i++) {
        const card = els[i].closest('[data-tpl]');
        if (!card || card.offsetParent === null) return null; // šablonų tinklelis paslėptas (pradžios vaizdas „home“)
        const r = card.getBoundingClientRect();
        if (r.bottom > -300 && r.top < H + 300 && r.right > 0 && r.left < W) return els[i];
        if (r.top >= H + 300) return null; // kortelės eina iš viršaus į apačią – toliau tik žemesnės
      }
      return null;
    };
    const run = () => {
      const st = document.getElementById('start');
      if (!st || st.hidden) { PR.q = null; return; }
      syncKey();
      const needCanary = PR.canary == null && N.TPL_PRICES && N.TPL_PRICES.key === pricesKey();
      if (!needCanary && !st.querySelector('[data-tpl] [data-tpp]')) { PR.q = null; return; }
      const c1 = st.querySelector('[data-tpl]'), shown = !!(c1 && c1.offsetParent !== null);
      if (!shown || busy()) { later(shown ? 80 : 300); return; } // šablonų langas neatidarytas arba vartotojas spaudžia – pigi patikra vėliau
      const el = needCanary ? null : nextVisible(st);
      if (!needCanary && !el) { later(300); return; } // visos matomos kortelės jau su kaina – kitos, kai bus paslinkta iki jų
      const t0 = performance.now();
      // kontrolinis šablonas: ar iš anksto apskaičiuotos kainos dar galioja (pasikeitus kodui ar katalogo kainoms)
      if (needCanary) {
        const id = Object.keys(N.TPL_PRICES.p || {})[0], t = id && (find(id) || (N.TEMPLATES || []).find((x) => x.id === id));
        if (t) {
          let v = 0;
          try { v = computePrice(t, 'keep'); } catch (e) { v = 0; }
          const s0 = N.TPL_PRICES.p[id][0];
          PR.canary = v > 0 && Math.abs(v - s0) / s0 <= 0.005;
          PR.live[id] = [v, null];
          if (!PR.canary) refresh(furn); // pasenusios – rodomos kortelės perpiešiamos be kainų ir skaičiuojamos iš naujo
        } else PR.canary = true;
        later(Math.max(30, performance.now() - t0));
        return;
      }
      const card0 = el.closest('[data-tpl]'), id = card0.dataset.tpl;
      const t = find(id) || (N.TEMPLATES || []).find((x) => x.id === id);
      let v = price(id, furn);
      if (v == null && t) {
        try { v = computePrice(t, furn); } catch (e) { v = 0; }
        (PR.live[id] = PR.live[id] || [null, null])[furn === 'off' ? 1 : 0] = v;
      }
      el.removeAttribute('data-tpp');
      el.textContent = priceTxt(v);
      if (t && t._s && furn === 'keep') t._s.total = v || null;
      PR.busyMs = (PR.busyMs || 0) + (performance.now() - t0); PR.done = (PR.done || 0) + 1;
      later(Math.max(30, performance.now() - t0));
    };
    if (!PR.q) PR.q = ric(run, { timeout: 400 });
  }
  /** Kainų užrašai visoms rodomoms kortelėms (pvz., perjungus baldus): žinomos – iškart, kitos – fone. */
  function refresh(furn) {
    document.querySelectorAll('#start [data-tpl] .tp').forEach((el) => {
      const v = price(el.closest('[data-tpl]').dataset.tpl, furn);
      if (v != null) { el.textContent = priceTxt(v); el.removeAttribute('data-tpp'); } else { el.textContent = ''; el.setAttribute('data-tpp', ''); }
    });
  }
  /** Kortelės kainos žyma (kai kaina žinoma – iškart, kitaip tuščia ir užpildoma fone). */
  function priceSpan(id, furn) {
    const v = price(id, furn);
    return v != null ? `<span class="tp">${esc(priceTxt(v))}</span>` : '<span class="tp" data-tpp></span>';
  }

  function card(t, wizOn, furn) {
    const m = t.meta || {};
    const thumb = hasThumb(t.id) ? thumbImg(t.id) : sketch(t.d);
    const st = `${N.fmtN ? N.fmtN(m.area, 1) : m.area} m² · ${tt(FL_SHORT[+m.fl] || m.fl)}${m.bas ? ' · ' + tt(m.bas > 1 ? '2 rūsiai' : 'rūsys') : ''} · ${m.bed} ${tt('miegam.')}`;
    const badge = wizOn ? (t._fit >= -1 ? `<span class="tf ok">${tt('Tinka')}</span>` : t._fit >= -5 ? `<span class="tf">${tt('Beveik tinka')}</span>` : '') : t.d.src ? `<span class="tf real">${tt('Tikras projektas')}</span>` : '';
    const src = t.d.src && t.d.src.site ? `<span class="tsrc">${esc(tt('Tikras projektas'))} · ${esc(tt('šaltinis'))}: ${esc(t.d.src.site)}</span>` : '';
    return `<button class="tc${wizOn && t._fit < -5 ? ' dim' : ''}${t.d.src ? ' real' : ''}" data-tpl="${esc(t.id)}"><div class="tv">${badge}${thumb}</div><div class="tb"><b>${esc(t.name)}</b>${priceSpan(t.id, furn)}${src}<p>${esc(st)}${t.desc ? '<br>' + esc(t.desc) : ''}</p><div class="tags">${(t.tags || []).slice(0, 4).map((x) => `<span>${esc(x)}</span>`).join('')}</div></div></button>`;
  }

  // KOKYBĖ 12-28: bazinių šablonų (templates.js) aprašai žadėjo ne tiek miegamųjų, kiek pastatoma – tekstas pagal planą (tests/isore-sablonu-tekstai.js)
  const DESC = {
    'mansarda-130': 'Namas su gyvenama mansarda ir laužtiniu stogu: dienos zona ir svečių kambarys apačioje, miegamieji viršuje.',
    'klasika-mansarda': 'Klasikinis dvišlaitis namas su stačiu stogu ir keturiais miegamaisiais mansardoje.',
    'keturslaitis-140': 'Tradicinis klinkerio namas su keturšlaičiu čerpių stogu, trimis miegamaisiais ir kabinetu.',
    'su-kabinetu-garazu': 'Dviejų aukštų namas su dviviečiu garažu, kabinetu ir penkiais miegamaisiais.',
    'su-garazu-180': 'Didelis vieno aukšto namas su dviviečiu garažu, kabinetu ir skalbykla.',
  };
  const NAME = { 'su-kabinetu-garazu': 'Dviaukštis su dviviečiu garažu' };
  (N.TEMPLATES || []).forEach((t) => { if (DESC[t.id]) t.desc = DESC[t.id]; if (NAME[t.id]) t.name = NAME[t.id]; });
  N.TplPlus = { slopeFor, stairWallHit, doorBlock, doorZones, doorSides, _hit: convexHit, applyFix, afterFurn, fixOf, capOpenings, roofClash, fmeta, statsOf, filter, filterHTML, card, price, priceTxt, priceSpan, pricesSoon, pricesKey, computePrice, refreshPrices: refresh, interleave, sketch, hasThumb, thumbImg, build, specOf, mirror, stripFurniture, keepItem, all, find, meta, metaOfProject, wizard, FORM_NAME, ROOF, ROOF_NAME, FL_NAME, wizardPlan, wizardOk, wizard: wizardUser, wizardRaw: (o) => wizard(o) };
  Object.defineProperty(N, 'TEMPLATES_PLUS', { get: all, configurable: true });
})();
