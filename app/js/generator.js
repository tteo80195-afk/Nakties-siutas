/* Namo konfigūratorius — namo generatorius pagal norus.
   Iš vedlio atsakymų (miegamieji, aukštai, stogas, garažas, biudžetas) sukuria planą
   per tą patį universalų kūrėją kaip šablonai (N._house) ir pritaiko jį biudžetui. */
(function () {
  const N = (window.N = window.N || {});

  const THEMES = {
    a: { day: 'fl-oak-white', night: 'fl-oak-white', bed: 'paint-blue-mist', kids: 'paint-mint', fabric: '#d8d0c4', wood: '#e4d6c2', kitchen: '#f2f2ef', tile: 'tile-sand', frameColor: '#ffffff' },
    b: { day: 'fl-oak-natural', night: 'fl-oak-natural', bed: 'paint-sand', kids: 'paint-sage', fabric: '#8c8f94', wood: '#c9a27a', kitchen: '#5f6f5a', tile: 'tile-sand', frameColor: '#2f3338' },
    c: { day: 'fl-micro-light', night: 'fl-oak-natural', bed: 'paint-light-grey', kids: 'paint-sky', fabric: '#2d2e30', wood: '#2b2b2c', kitchen: '#f2f2ef', tile: 'tile-grey-big', wet: 'fl-micro-grey', frameColor: '#111214', frame: 'alu', bigWin: 'Panoraminis' },
  };
  const VARIANTS = {
    a: { name: 'Kompaktiškas', k: 0.92, kMin: 0.84, theme: 'a', facade: 'fac-plaster-white', plinth: '#55595f', note: 'mažesnis plotas, mažesnė kaina' },
    b: { name: 'Subalansuotas', k: 1, kMin: 0.93, theme: 'b', facade: 'fac-plaster-white', upper: 'fac-wood-natural', plinth: '#3b3f45', note: 'patogūs dydžiai, drabužinė prie miegamojo' },
    c: { name: 'Erdvus', k: 1.1, kMin: 1.02, theme: 'c', facade: 'fac-plaster-white', upper: 'fac-fc-dark', plinth: '#2b2b2b', note: 'didesni kambariai, panoraminiai langai' },
  };

  const R = (v, k) => Math.round((v * k) / 10) * 10;

  // Juostos eilutę užbaigia '*' – ji užima likusį plotį. Grąžina reikiamą plotį be '*'.
  const sumW = (list) => list.reduce((s, q) => s + (typeof q[2] === 'number' ? q[2] : 0), 0);

  function spec(req, v, k) {
    const V = VARIANTS[v];
    const bed = Math.max(1, req.bed || 3);
    const flat = req.roof === 'flat';
    const two = req.floors === '2' || (req.floors !== '1' && req.floors !== 'basement' && bed >= 4);
    const spacious = v !== 'a';
    const o = {
      id: 'gen-' + v,
      name: 'Jūsų namas – ' + V.name.toLowerCase(),
      theme: Object.assign({}, THEMES[V.theme]),
      exterior: { facade: V.facade, upper: V.upper, plinth: V.plinth },
      roof: flat
        ? { type: 'flat', pitch: 2, overhang: 0, cover: 'roof-pvc-grey' }
        : v === 'c'
          ? { type: 'hip', pitch: 25, overhang: 50, cover: 'roof-concrete-graphite' }
          : { type: 'gable', pitch: two ? 30 : 35, overhang: 50, cover: v === 'a' ? 'roof-concrete-red' : 'roof-concrete-graphite' },
    };
    if (!two) {
      // Vieno aukšto: kairėje dienos zona, dešinėje dvi juostos su koridoriumi
      o.Lw = R(bed <= 2 ? 520 : bed >= 4 ? 640 : 580, k);
      o.Ht = R(420, Math.sqrt(k));
      o.Cw = 150;
      const top = [['bedroom', 'Miegamasis', R(400, k)]];
      if (spacious && bed <= 3) top.push(['wardrobe', 'Drabužinė', 180, { via: 'prev', win: false }]);
      for (let i = 1; i < bed; i++) top.push(['kids', bed - 1 > 1 ? 'Vaikų kambarys ' + i : 'Vaikų kambarys', R(340, k)]);
      const bottom = [['hall', 'Prieškambaris', R(260, k), { ext: {} }], ['bath', 'Vonia', R(280, k)]];
      if (bed >= 3) bottom.push(['wc', 'WC', 150]);
      bottom.push(['tech', bed >= 3 ? 'Techninė / skalbykla' : 'Techninė patalpa', 200]);
      // ilgesnė juosta nusako namo plotį, trumpesnės paskutinis kambarys išsiplečia
      const need = Math.max(sumW(top), sumW(bottom));
      o.W = o.Lw + need;
      const lastT = top[top.length - 1]; lastT[2] = '*';
      const lastB = bottom[bottom.length - 1]; lastB[2] = '*';
      o.top = top; o.bottom = bottom;
      o.D = o.Ht + o.Cw + R(340, Math.sqrt(k));
    } else {
      // Dviejų aukštų: apačioje dienos zona, svečių kambarys, viršuje miegamieji
      o.Lw = R(600, k);
      o.Ht = R(400, Math.sqrt(k));
      o.Cw = 240;
      const guest = bed >= 4;
      const top = guest ? [['bedroom', 'Svečių kambarys', R(340, k)], ['bath', 'Dušas', 240]] : [['office', 'Kabinetas', R(320, k)], ['storage', 'Sandėliukas', 160, { win: false }]];
      const bottom = [['hall', 'Prieškambaris', R(280, k), { ext: {} }], ['wc', 'WC', 150], ['tech', 'Techninė patalpa', 220]];
      const upBeds = guest ? bed - 1 : bed;
      const utop = [['bedroom', 'Miegamasis', R(420, k)]];
      if (spacious) utop.push(['wardrobe', 'Drabužinė', 180, { via: 'prev', win: false }]);
      utop.push(['bath', 'Vonia', R(300, k)]);
      const ubot = [];
      for (let i = 1; i < upBeds; i++) ubot.push(['kids', upBeds - 1 > 1 ? 'Vaikų kambarys ' + i : 'Vaikų kambarys', R(380, k)]);
      if (!ubot.length) ubot.push(['office', 'Darbo kambarys', R(340, k)]);
      ubot.push(['storage', 'Sandėliukas', 160, { win: false }]);
      const ground = Math.max(sumW(top), sumW(bottom)) + o.Lw;
      const upper = Math.max(sumW(utop), sumW(ubot));
      o.W = Math.max(ground, upper);
      [top, bottom, utop, ubot].forEach((l) => { l[l.length - 1][2] = '*'; });
      o.top = top; o.bottom = bottom;
      o.upper = { height: 270, top: utop, bottom: ubot };
      o.D = o.Ht + o.Cw + R(340, Math.sqrt(k));
    }
    if (req.floors === 'basement') {
      const avail = o.W - o.Lw;
      o.basement = {
        top: avail >= 900
          ? [['gym', 'Sporto salė', avail - 400, { win: false }], ['sauna', 'Pirtis', 240, { win: false }], ['bath', 'Dušas', '*', { win: false, via: 'prev' }]]
          : [['sauna', 'Pirtis', 240, { win: false }], ['gym', 'Sporto salė', '*', { win: false }]],
        bottom: [['tech', 'Techninė patalpa', 300, { win: false }], ['storage', 'Sandėlis', '*', { win: false }]],
      };
    }
    if (req.garage) o.garage = { w: v === 'c' ? 620 : 380, d: 600, cars: v === 'c' ? 2 : 1 };
    if (v === 'c') o.dayFurn = { noIsland: false };
    return o;
  }

  /** Sukuria projektą. req – vedlio atsakymai, v – 'a' | 'b' | 'c'. */
  N.genHouse = (req, v = 'b') => {
    if (!N._house) throw new Error('Šablonų kūrėjas neįkeltas');
    let k = VARIANTS[v].k;
    let p = N._house(spec(req, v, k));
    let est = N.estimate(p).total;
    // biudžetas: mažiname kambarius iki varianto ribos (kad variantai liktų skirtingi ir kambariai patogūs)
    const kMin = VARIANTS[v].kMin;
    for (let i = 0; req.budget && est > req.budget && i < 4 && k > kMin; i++) {
      k = Math.max(kMin, k * Math.sqrt(req.budget / est) * 0.98);
      p = N._house(spec(req, v, k));
      est = N.estimate(p).total;
    }
    p.id = N.uid('p');
    p.template = 'gen-' + v;
    p.gen = { req: Object.assign({}, req), v, k: +k.toFixed(3) };
    return { p, total: est, over: req.budget ? est > req.budget : false, name: VARIANTS[v].name, note: VARIANTS[v].note };
  };
  N.GEN_VARIANTS = Object.keys(VARIANTS);
})();

/* ---------- Generatorius pagal norus (N.Gen): programa → 3 skirtingi variantai ----------
   Programa (paprasta kalba): sklypas (dabartinis, plotis × gylis arba nesvarbu), naudingojo ploto ribos,
   miegamieji, vonios ir WC, aukštai (1 / 1,5 / 2), atvira virtuvė ar ne, garažas, kabinetas, skalbykla,
   biudžetas (T) ir stilius. Kiekvienas variantas sukuriamas tuo pačiu kūrėju kaip šablonai (N._house),
   plotas priderinamas prie norimo, namas pastatomas sklype pagal reglamentą (N.Norms.siteReg, CED-03)
   ir patikrinamas visomis normomis (N.Norms.check). */
(function () {
  const N = (window.N = window.N || {});
  const R = (v, k, min) => Math.max(min || 0, Math.round((v * k) / 10) * 10);
  const sumW = (l) => l.reduce((s, q) => s + (typeof q[2] === 'number' ? q[2] : 0), 0);
  const r50 = (v) => Math.round(v / 50) * 50;
  const KMIN = 0.62, KMAX = 1.7; // mastelio ribos (kambarių minimalūs matmenys saugomi atskirai)

  const STYLES = {
    modern: {
      name: 'Modernus',
      theme: { day: 'fl-micro-light', night: 'fl-oak-white', bed: 'paint-light-grey', kids: 'paint-sage', office: 'paint-graphite', fabric: '#2d2e30', wood: '#e4d6c2', kitchen: '#f2f2ef', tile: 'tile-terrazzo', wet: 'fl-micro-grey', frameColor: '#111214', frame: 'alu', extDoor: 'ext-pivot', extDoorColor: '#111214', bigWin: 'Iki grindų' },
      roof: (fl) => (fl === 1.5 ? { type: 'gable', pitch: 40, overhang: 20, cover: 'roof-seam-graphite' } : { type: 'flat', pitch: 2, overhang: 30, cover: 'roof-pvc-grey' }),
      exterior: { facade: 'fac-plaster-white', accent: 'fac-wood-thermo', upper: 'fac-fc-dark', plinth: '#2b2b2b' }, fence: 'fence-slat',
    },
    classic: {
      name: 'Klasikinis',
      theme: { day: 'fl-herring-light', night: 'fl-oak-white', bed: 'paint-blue-mist', kids: 'paint-blush', fabric: '#e9e6df', wood: '#e4d6c2', kitchen: '#f2f2ef', tile: 'tile-white-metro', wet: 'fl-tile-hex', frameColor: '#ffffff', intDoor: 'int-panel', extDoor: 'ext-classic', extDoorColor: '#1f3a5f' },
      roof: (fl) => ({ type: fl === 2 ? 'hip' : 'gable', pitch: fl === 1.5 ? 45 : fl === 2 ? 28 : 38, overhang: 50, cover: 'roof-ceramic-engobe' }),
      exterior: { facade: 'fac-plaster-white', upper: 'fac-plaster-white', plinth: '#55595f' }, fence: 'fence-wood',
    },
    scandi: {
      name: 'Skandinaviškas',
      theme: { day: 'fl-pine', night: 'fl-pine', bed: 'paint-blue-mist', kids: 'paint-blush', fabric: '#3e4a5c', wood: '#e4d6c2', kitchen: '#f2f2ef', tile: 'tile-white-metro', wet: 'fl-tile-light', frameColor: '#ffffff', intDoor: 'int-panel', extDoorColor: '#1f3a5f', ceil: 'ceil-wood-light' },
      roof: (fl) => ({ type: 'gable', pitch: fl === 1.5 ? 45 : fl === 2 ? 32 : 38, overhang: 50, cover: 'roof-seam-black' }),
      exterior: { facade: 'fac-wood-grey', upper: 'fac-wood-grey', plinth: '#2b2b2b' }, fence: 'fence-wood',
    },
    barn: {
      name: 'Barnhouse',
      theme: { day: 'fl-ash-grey', night: 'fl-ash-grey', bed: 'paint-light-grey', kids: 'paint-sage', fabric: '#8c8f94', wood: '#2b2b2c', kitchen: '#3b3f45', tile: 'tile-black', wet: 'fl-tile-dark', frameColor: '#111214', frame: 'alu', extDoorColor: '#111214', bigWin: 'Iki grindų', ceil: 'ceil-wood-light' },
      roof: () => ({ type: 'barn', pitch: 45, overhang: 0, cover: 'roof-seam-black' }),
      exterior: { facade: 'fac-wood-black', upper: 'fac-wood-black', plinth: '#2b2b2b' }, fence: 'fence-slat',
    },
  };

  /** Programos numatytosios reikšmės ir ribos. */
  function norm(q0) {
    const q = Object.assign({ area: [120, 150], bed: 3, bath: 2, storeys: 'any', open: true, garage: 0, office: false, utility: true, budget: 0, style: 'modern', plot: null }, q0 || {});
    let a = Array.isArray(q.area) ? q.area.map(Number) : [+q.area * 0.92, +q.area * 1.08];
    if (!(a[0] > 0)) a[0] = 60;
    if (!(a[1] >= a[0])) a[1] = a[0] * 1.15;
    q.area = [Math.max(45, a[0]), Math.min(400, Math.max(a[1], a[0] + 5))];
    q.bed = N.clamp(Math.round(+q.bed || 1), 1, 5);
    q.bath = N.clamp(Math.round(+q.bath || 1), 1, 3);
    q.garage = N.clamp(Math.round(+q.garage || 0), 0, 2);
    q.storeys = ['1', '1.5', '2'].includes(String(q.storeys)) ? String(q.storeys) : 'any';
    q.style = STYLES[q.style] ? q.style : 'modern';
    q.open = q.open !== false; q.office = !!q.office; q.utility = q.utility !== false;
    q.budget = Math.max(0, +q.budget || 0);
    return q;
  }

  // Patalpos, kurias galima ištempti ar perkelti į kitą juostą
  const HAB = ['bedroom', 'kids', 'office', 'kitchen'];
  const MOVABLE = ['kids', 'office'];
  const NOWIN_OK = ['tech', 'laundry', 'wc', 'bath', 'storage', 'corridor', 'wardrobe'];

  /** Juostų išlyginimas: perkelia vaikų kambarius ar kabinetą iš ilgesnės juostos į trumpesnę. */
  function balance(top, bot, botAt, mov = MOVABLE) {
    for (let i = 0; i < 4; i++) {
      const d = sumW(top) - sumW(bot);
      const [from, to, at] = d > 0 ? [top, bot, botAt] : [bot, top, top.length];
      let j = -1;
      for (let x = from.length - 1; x >= 0; x--) if (mov.includes(from[x][0]) && !(from[x][3] || {}).via) { j = x; break; }
      if (j < 0) return;
      const w = from[j][2];
      if (Math.abs(Math.abs(d) - 2 * w) >= Math.abs(d)) return;
      const [q] = from.splice(j, 1);
      to.splice(Math.min(at, to.length), 0, q);
    }
  }
  /** Juostą ištempia iki pločio: priedas paskirstomas gyvenamosioms patalpoms (jei jų nėra – visoms). */
  function fill(list, width) {
    if (!list.length) return list; // TK-312: tuščia juosta (pvz., 1 miegamasis sparne, atvira virtuvė, be kabineto) – nėra ko ištempti
    const extra = width - sumW(list);
    let pool = list.filter((q) => HAB.includes(q[0]) && !(q[3] || {}).fixed);
    if (!pool.length) pool = list.filter((q) => !['wc', 'wardrobe'].includes(q[0]) && !(q[3] || {}).fixed);
    if (!pool.length) pool = list;
    const tot = pool.reduce((s, q) => s + q[2], 0);
    pool.forEach((q) => { q[2] = Math.round((q[2] + (extra * q[2]) / tot) / 10) * 10; });
    const big = pool.reduce((a, b) => (b[2] > a[2] ? b : a));
    big[2] += width - sumW(list);
    // ištemptas sandėliukas tampa darbo kambariu su langu (geriau nei 15–20 m² sandėlis)
    list.forEach((q) => { if (q[0] === 'storage' && q[2] >= 300) { q[0] = 'office'; q[1] = 'Darbo kambarys'; q[3] = Object.assign({}, q[3], { win: undefined }); delete q[3].win; } });
    return list;
  }
  const xs = (list, x0) => { let x = x0; return list.map((q) => { const a = [x, x + q[2]]; x += q[2]; return a; }); };
  const star = (list) => { if (!list.length) return; const big = list.reduce((a, b) => (b[2] > a[2] ? b : a)); big[2] = '*'; };

  /** Varianto aprašas N._house kūrėjui. form: compact | L | wing; fl: 1 | 1.5 | 2; k – mastelis. */
  function spec(q, form, fl, k) {
    const sk = Math.sqrt(k);
    const S = STYLES[q.style];
    const two = fl > 1;
    const wardrobe = form !== 'compact' || q.area[1] >= 95 + 22 * q.bed;
    const kids = (n, w) => Array.from({ length: Math.max(0, n) }, (_, i) => ['kids', n > 1 ? 'Vaikų kambarys ' + (i + 1) : 'Vaikų kambarys', R(w, k, 300)]);
    const kitchen = () => ['kitchen', 'Virtuvė', R(300, k, 250)];
    const office = () => ['office', 'Kabinetas', R(300, k, 290)];
    const hall = () => ['hall', 'Prieškambaris', R(260, k, 220), { ext: {} }];
    const tech = () => ['tech', 'Techninė patalpa', R(180, k, 170)];
    const laundry = () => ['laundry', 'Skalbykla', R(200, k, 180)];
    const shower = () => ['bath', 'Dušas', R(220, k, 200)];
    const wc = () => ['wc', 'WC', 150];
    const o = {
      id: 'gen-' + form + '-' + fl, name: 'Namas pagal norus',
      theme: Object.assign({}, S.theme), roof: S.roof(fl), exterior: Object.assign({}, S.exterior), fence: S.fence,
      dayName: q.open ? 'Virtuvė su svetaine' : 'Svetainė su valgomuoju',
    };
    // Garažas: sparne (wing forma, 1 vieta) arba rytinėje pusėje
    let wingGarage = (form === 'wing' && q.garage === 1) || (!!q._wingGar && q.garage > 0); // _wingGar – siauram sklypui garažas sparne (namas siauresnis)
    const wingRoom = form === 'wing' && !wingGarage; // sparne – kambarys (1 aukšte miegamasis, kitaip kabinetas / svečių)
    const garW = q.garage === 2 ? 620 : 400;
    let top, bot, utop, ubot;
    if (!two && form === 'row') {
      // Viena juosta: koridorius prie šiaurinės sienos, visi kambariai į pietus (sodo pusę)
      o.Lw = R(q.open ? 600 : 540, k, 480);
      o.Ht = 0; o.Cw = 150; o.Hb = R(420, sk, 380);
      top = [];
      bot = [hall()];
      if (!q.open) bot.unshift(kitchen());
      bot.push(['bath', 'Vonia', R(260, k, 210)]);
      if (q.bath >= 2) bot.push(q.bath >= 3 ? shower() : wc());
      if (q.bath >= 3) bot.push(wc());
      if (q.utility) bot.push(laundry());
      bot.push(tech());
      bot.push(['bedroom', 'Miegamasis', R(380, k, 330)]);
      if (wardrobe) bot.push(['wardrobe', 'Drabužinė', R(180, sk, 150), { via: 'prev', win: false }]);
      bot.push(...kids(q.bed - 1, 330));
      if (q.office) bot.push(office());
      if (q.garage) { const t = bot.findIndex((x) => x[0] === 'tech'); bot.push(bot.splice(t, 1)[0]); } // techninė – prie garažo
      o.W = o.Lw + sumW(bot);
    } else if (!two) {
      o.Lw = R(q.open ? 560 : 500, k, form === 'L' ? 400 : 420);
      o.Ht = R(420, sk, 370); o.Cw = 150; o.Hb = R(360, sk, 320);
      top = []; bot = [hall()];
      if (!q.open) top.push(kitchen());
      if (!wingRoom) { top.push(['bedroom', 'Miegamasis', R(400, k, 350)]); if (wardrobe) top.push(['wardrobe', 'Drabužinė', R(180, sk, 150), { via: 'prev', win: false }]); }
      top.push(...kids(q.bed - 1, 340));
      if (q.office) top.push(office());
      bot.push(['bath', 'Vonia', R(280, k, 220)]);
      if (q.bath >= 2) bot.push(q.bath >= 3 || q.bed >= 3 ? shower() : wc());
      if (q.bath >= 3) bot.push(wc());
      if (q.utility) bot.push(laundry());
      bot.push(tech());
      if (wingRoom) bot.push(['corridor', 'Koridorius į sparną', 150, { win: false, fixed: true }]);
      balance(top, bot, 1, q.garage ? MOVABLE : MOVABLE.concat('tech'));
      if (wingRoom) o.wing = { w: R(420, k, 380), rooms: [['bedroom', 'Miegamasis', R(440, sk, 400)]].concat(wardrobe ? [['wardrobe', 'Drabužinė', R(200, sk, 180)]] : []) };
      const need = Math.max(sumW(top), sumW(bot));
      o.W = o.Lw + need;
      fill(top, need); fill(bot, need);
    } else {
      o.Lw = R(q.open ? 560 : 500, k, 380);
      o.Ht = R(400, sk, 360); o.Cw = 240; o.Hb = R(fl === 1.5 ? 350 : 360, sk, 320);
      const guest = q.bed >= 4;
      top = []; bot = [hall()]; utop = []; ubot = [];
      if (!q.open) top.push(kitchen());
      if (guest && !(wingRoom && !q.office)) top.push(['bedroom', 'Svečių kambarys', R(340, k, 300)]);
      const downBed = form === 'split' && !guest && q.bed >= 3; // vienas miegamasis – pirmame aukšte
      if (downBed) top.push(['bedroom', 'Miegamasis', R(340, k, 300)]);
      if (q.office && !wingRoom) top.push(office());
      // Apačia: šlapių patalpų grupė (WC / dušas + skalbykla) ir techninė – į tą juostą, kur jos geriau išlygina ilgius
      const wetG = [];
      if (q.bath >= 2) wetG.push(guest && q.bath === 2 ? shower() : wc());
      if (q.utility) wetG.push(laundry());
      const T0 = tech();
      const techBot = q.garage || wingRoom; // techninė pietinės juostos rytiniame gale: prie garažo ar sparno koridoriaus
      if (wingGarage) { T0[1] = 'Techninė patalpa / sandėliukas'; T0[2] = Math.max(T0[2], garW); } // garažo sparnas šliejasi tik prie jos
      let best = null;
      for (const wTop of [false, true]) for (const tTop of techBot ? [false] : [false, true]) {
        const t = top.concat(wTop ? wetG : [], tTop ? [T0] : []);
        const b = bot.concat(wTop ? [] : wetG, tTop ? [] : [T0]);
        const sc = Math.max(sumW(t), sumW(b) + (wingRoom ? 300 : 0)) + (t.length ? 0 : 400);
        if (!best || sc < best.sc - 1) best = { sc, t, b };
      }
      top = best.t; bot = best.b;
      if (wingRoom) bot.push(['corridor', 'Koridorius į sparną', 150, { win: false, fixed: true }]);
      if (!top.length) top.push(['storage', 'Sandėliukas', R(200, k, 160), { win: false }]);
      utop.push(['bedroom', 'Miegamasis', R(420, k, 350)]);
      if (wardrobe) utop.push(['wardrobe', 'Drabužinė', R(180, sk, 150), { via: 'prev', win: false }]);
      utop.push(['bath', 'Vonia', R(280, k, 220)]);
      if (q.bath >= 3) utop.push(shower());
      ubot.push(...kids(q.bed - 1 - (guest || downBed ? 1 : 0), 360));
      ubot.push(['storage', 'Sandėliukas', R(160, k, 140), { win: false }]);
      balance(utop, ubot, 0);
      if (wingRoom) {
        const wr = q.office ? ['office', 'Kabinetas', R(380, sk, 360)] : guest ? ['bedroom', 'Svečių kambarys', R(400, sk, 370)] : ['office', 'Darbo kambarys', R(380, sk, 360)];
        o.wing = { w: R(400, k, 360), rooms: [wr] };
      }
      // apačioje: techninė į šiaurinę juostą, jei pietinė gerokai ilgesnė (be garažo – jis šliejasi prie pietinės)
      if (!top.length) top.push(['storage', 'Sandėliukas', R(200, k, 160), { win: false }]);
      const g = Math.max(sumW(top), sumW(bot));
      const u = Math.max(sumW(utop), sumW(ubot));
      const LwMin = o.Lw;
      let ux0 = 0;
      if (form === 'split') {
        // dienos zona – vieno aukšto, antras aukštas (ar mansarda) tik virš kambarių dalies
        o.W = o.Lw + Math.max(g, u); ux0 = o.Lw;
      } else {
        if (u >= LwMin + g) o.Lw = Math.min(R(720, k, 600), u - g); // viršus platesnis: didesnė dienos zona
        o.W = Math.max(o.Lw + g, u);
        // viršus siauresnis: antras aukštas tik virš dalies namo (mansarda – visada per visą namą, kad stogas būtų vientisas)
        if (fl === 2 && o.W - u >= 200) ux0 = Math.round((o.W - u) / 10) * 10;
      }
      fill(top, o.W - o.Lw); fill(bot, o.W - o.Lw); fill(utop, o.W - ux0); fill(ubot, o.W - ux0);
      o.upper = { height: fl === 1.5 ? 250 : 270, top: utop, bottom: ubot, x0: ux0 };
      if (fl === 1.5) o.knee = 100;
    }
    // Sparnas su garažu: virš garažo esančios apatinės juostos patalpos turi būti be langų reikalavimo
    if (wingGarage) {
      const pos = xs(bot, o.Lw), x0 = o.W - garW;
      const over = bot.filter((q2, i) => pos[i][1] > x0 + 5);
      if (over.every((q2) => NOWIN_OK.includes(q2[0])) && bot[bot.length - 1][2] >= 150) {
        over.forEach((q2) => { q2[3] = Object.assign({}, q2[3], { win: false }); });
        o.wing = { w: garW, rooms: [['garage', 'Garažas', 600, { cars: q.garage }]] };
      } else wingGarage = false;
    }
    if (q.garage && !wingGarage) o.garage = { w: garW, d: 600, cars: q.garage };
    if (wingRoom) {
      // sparno kambarys šliejasi prie siauro koridoriaus ir kaimyninių patalpų: jos turi būti be langų reikalavimo
      const pos = xs(bot, o.Lw), x0 = o.W - o.wing.w;
      const over = bot.filter((q2, i) => i < bot.length - 1 && pos[i][1] > x0 + 5);
      if (over.every((q2) => NOWIN_OK.includes(q2[0]))) over.forEach((q2) => { q2[3] = Object.assign({}, q2[3], { win: false }); });
      else { const last = bot[bot.length - 1]; if (last[2] < o.wing.w) last[2] = o.wing.w; }
    }
    // Sparno koridorius gali būti platesnis už sparną: perskaičiuojam plotį
    if (wingRoom) {
      const need = sumW(bot);
      const have = o.W - o.Lw;
      if (need > have) { o.W += need - have; fill(top, o.W - o.Lw); if (o.upper) { fill(utop, o.W - o.upper.x0); fill(ubot, o.W - o.upper.x0); } }
    }
    [top, bot].concat(o.upper ? [utop, ubot] : []).forEach(star);
    o.top = top; o.bottom = bot;
    o.D = o.Ht + o.Cw + o.Hb;
    if (form === 'L') o.dayExt = R(380, sk, 300);
    if (form === 'wing' && !two && q.area[0] >= 140) o.dayExt = R(380, sk, 300); // didelis – U forma su vidiniu kiemu
    // Uždara virtuvė: dienos zonoje lieka svetainė ir valgomasis, virtuvė – šiaurinėje juostoje su anga į svetainę
    if (!q.open) {
      o.after = (P, c) => {
        const day = c.day, kit = c.g.top.concat(c.g.bottom).find((r) => r.type === 'kitchen');
        if (!day || !kit) return;
        const bb = N.G.bbox(day.pts);
        const inDay = (it) => it.level === 0 && it.x > bb.x0 && it.x < bb.x1 && it.y > bb.y0 && it.y < bb.y1;
        const KIT = ['kit-base', 'kit-tall', 'fridge', 'kit-island', 'stool'];
        P.items = P.items.filter((it) => !(inDay(it) && (KIT.includes(it.cat) || (N.ITEMS[it.cat] || {}).grp === 'Virtuvė')));
        const kb = N.G.bbox(kit.pts);
        P.openings.push({ id: N.uid('o'), level: 0, kind: 'door', type: 'opening', x: kb.x0, y: Math.round(kb.y0 + Math.min(kb.y1 - kb.y0 - 70, 160)), w: 90, h: 210, sill: 0, color: '#f5f5f2', handle: 'minimal', hinge: 'l', flip: false, _into: kit.id });
      };
    }
    return o;
  }

  /* ---------- Sklypas ---------- */
  const bboxOf = (rooms) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    rooms.forEach((r) => r.pts.forEach((v) => { x0 = Math.min(x0, v[0]); y0 = Math.min(y0, v[1]); x1 = Math.max(x1, v[0]); y1 = Math.max(y1, v[1]); }));
    return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
  };
  const building = (p) => p.rooms.filter((r) => !N.isOutdoor(r));
  function plotOf(q, base) {
    if (q.plot === 'current' && base && base.site) {
      const s = base.site;
      const poly = N.sitePolygon(base);
      const b = bboxOf([{ pts: poly }]);
      return { x: b.x0, y: b.y0, w: b.w, d: b.h, poly, site: N.clone(s), reg: s.reg || {}, keep: true };
    }
    if (q.plot && q.plot.w > 0 && q.plot.d > 0) {
      const w = Math.round(q.plot.w * 100), d = Math.round(q.plot.d * 100);
      return { w, d, reg: q.plot.reg || {}, street: q.plot.street || null };
    }
    return null;
  }
  const regV = (reg, k) => (reg && reg[k] !== '' && reg[k] != null && isFinite(+reg[k]) ? +reg[k] : null);
  // Atstumas nuo taško iki atkarpos
  function segD(px, py, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
    const t = L ? N.clamp(((px - a[0]) * dx + (py - a[1]) * dy) / L, 0, 1) : 0;
    return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
  }
  function pip(x, y, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  /** Mažiausia atsarga iki sklypo ribų (cm, su ~25 cm išorės sienos puse); neigiama – per arti ar už ribos. */
  function slack(p, poly, need, dx = 0, dy = 0) {
    const vs = [];
    building(p).forEach((r) => { const b = bboxOf([r]); vs.push([b.x0 - 25, b.y0 - 25], [b.x1 + 25, b.y0 - 25], [b.x1 + 25, b.y1 + 25], [b.x0 - 25, b.y1 + 25]); });
    let m = Infinity;
    for (const v of vs) {
      const x = v[0] + dx, y = v[1] + dy;
      if (!pip(x, y, poly)) return -1e6;
      for (let i = 0; i < poly.length; i++) m = Math.min(m, segD(x, y, poly[i], poly[(i + 1) % poly.length]) - need);
    }
    return m;
  }
  function shift(p, dx, dy) {
    if (!dx && !dy) return;
    p.rooms.forEach((r) => { r.pts = r.pts.map((v) => [v[0] + dx, v[1] + dy]); });
    p.openings.forEach((o) => { o.x += dx; o.y += dy; });
    p.items.forEach((o) => { o.x += dx; o.y += dy; });
    (p.walls || []).forEach((w) => { ['a', 'b'].forEach((k) => { if (Array.isArray(w[k])) w[k] = [w[k][0] + dx, w[k][1] + dy]; }); if (w.x1 != null) { w.x1 += dx; w.x2 += dx; w.y1 += dy; w.y2 += dy; } });
    ((p.roof || {}).windows || []).forEach((w) => { w.x += dx; w.y += dy; });
    p.site.x += dx; p.site.y += dy;
    p._rev = (p._rev || 0) + 1;
  }
  /** Paraštės N._house kūrėjui, kad namas atsidurtų sklype norimoje vietoje. */
  function margins(p, P) {
    const fb = bboxOf(building(p));
    const bbF = bboxOf(p.rooms.filter((r) => !['driveway', 'patio'].includes(r.type)));
    const dist = (regV(P.reg, 'dist') != null ? regV(P.reg, 'dist') : 3) * 100 + 40;
    const line = regV(P.reg, 'line') != null ? regV(P.reg, 'line') * 100 : null;
    let mW = Math.max(dist, r50((P.w - fb.w) / 2));
    if (P.w - fb.w - mW < dist) mW = Math.max(dist, r50(P.w - fb.w - dist));
    let mS = Math.max(dist, r50(Math.max(P.d - fb.h - Math.max(dist, Math.min(700, (P.d - fb.h) * 0.3)), 0)));
    if (line != null) mS = P.reg.lineFix ? line + 30 : Math.max(mS, line + 30);
    let mN = Math.max(0, P.d - fb.h - mS);
    if (mN < dist && P.d - fb.h >= 2 * dist) { mN = dist; mS = P.d - fb.h - mN; }
    const m3 = mW - (fb.x0 - bbF.x0), m0 = mN - (fb.y0 - bbF.y0);
    return { m: [m0, Math.max(0, P.w - bbF.w - m3), Math.max(0, P.d - bbF.h - m0), m3], dist };
  }
  /** Sklypo pritaikymas: sklypo ribos ir reglamentas, namo poslinkis, aplinkos daiktai sklype. */
  function placeOn(p, P, need) {
    const s = p.site;
    if (P.keep) {
      shift(p, Math.round(P.x - s.x), Math.round(P.y - s.y));
      const fence = s.fence;
      p.site = Object.assign(N.clone(P.site), { fence: P.site.fence || fence });
    } else {
      Object.assign(s, { w: P.w, d: P.d });
      if (P.reg && Object.keys(P.reg).length) s.reg = N.clone(P.reg);
      if (P.street) s.street = P.street;
    }
    const poly = N.sitePolygon(p);
    // daugiakampis ar per ankštas sklypas: ieškome geriausios vietos
    if (slack(p, poly, need) < 0) {
      let best = null;
      const b = bboxOf([{ pts: poly }]), fb = bboxOf(building(p));
      for (let dx = b.x0 - fb.x0; dx <= b.x1 - fb.x1; dx += 50)
        for (let dy = b.y0 - fb.y0; dy <= b.y1 - fb.y1; dy += 50) {
          const v = slack(p, poly, need, dx, dy);
          if (!best || v > best.v + 1 || (Math.abs(v - best.v) <= 1 && Math.hypot(dx, dy) < Math.hypot(best.dx, best.dy))) best = { v, dx, dy };
        }
      if (best && best.v > slack(p, poly, need)) {
        const site = p.site; shift(p, best.dx, best.dy); site.x -= best.dx; site.y -= best.dy; // sklypas lieka vietoje
      }
    }
    // įvažiavimas ir takas iki gatvės (pietų) ribos; aplinkos daiktai – tik sklype
    const south = N.siteIsPoly(p) ? null : p.site.y + p.site.d - 10;
    p.rooms = p.rooms.filter((r) => {
      if (!(r.type === 'driveway' || (r.type === 'patio' && r.name === 'Takas'))) return true;
      if (south != null) { const y1 = Math.max(...r.pts.map((v) => v[1])); if (Math.abs(y1 - south) < 120) r.pts = r.pts.map((v) => (v[1] === y1 ? [v[0], south] : v)); }
      return r.pts.every((v) => pip(v[0], v[1], poly)) || r.type === 'driveway';
    });
    p.items = p.items.filter((it) => !(N.ITEMS[it.cat] || {}).outdoor || pip(it.x, it.y, poly));
    p._rev = (p._rev || 0) + 1;
  }

  /* ---------- Metrikos ---------- */
  const WET = ['bath', 'wc', 'laundry'];
  /** Šlapios patalpos sugrupuotos: kiekviename aukšte jos sudaro vieną grupę (bendra siena arba vienas prieš kitą per koridorių). */
  function wetGrouped(p) {
    const lv = [...new Set(p.rooms.map((r) => r.level))];
    return lv.every((li) => {
      const ws = p.rooms.filter((r) => r.level === li && WET.includes(r.type)).map((r) => bboxOf([r]));
      if (ws.length < 2) return true;
      const adj = (a, b) => {
        const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
        const gx = Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1), gy = Math.max(a.y0, b.y0) - Math.min(a.y1, b.y1);
        return (ox >= 60 && gy <= 260) || (oy >= 60 && gx <= 5);
      };
      const seen = new Set([0]), st = [0];
      while (st.length) { const i = st.pop(); ws.forEach((b, j) => { if (!seen.has(j) && adj(ws[i], b)) { seen.add(j); st.push(j); } }); }
      return seen.size === ws.length;
    });
  }
  function stats(p, q) {
    const A = N.Norms.areas(p);
    const ind = building(p).filter((r) => r.type !== 'garage');
    return {
      area: A.naud, foot: A.footprint,
      bed: ind.filter((r) => r.type === 'bedroom' || r.type === 'kids').length,
      bath: ind.filter((r) => r.type === 'bath' || r.type === 'wc').length,
      floors: N.groundLevels(p).length,
      wet: wetGrouped(p),
      inRange: A.naud >= q.area[0] - 0.5 && A.naud <= q.area[1] + 0.5,
    };
  }

  const NAMES = {
    'compact-1': 'Kompaktiškas vieno aukšto', 'L-1': 'L formos vieno aukšto', 'wing-1': 'Vieno aukšto su sparnu', 'row-1': 'Visi kambariai į pietus',
    'compact-1.5': 'Kompaktiškas su mansarda', 'L-1.5': 'L formos su mansarda', 'wing-1.5': 'Su mansarda ir sparnu',
    'compact-2': 'Dviejų aukštų', 'L-2': 'Dviejų aukštų L formos', 'wing-2': 'Dviejų aukštų su sparnu',
    'split-2': 'Dviejų aukštų, vienaukštė dienos zona', 'split-1.5': 'Mansarda virš miegamųjų dalies',
  };
  function forms(q, P) {
    const fl = q.storeys;
    const third1 = q.garage === 1 || q.bed >= 3 ? 'wing' : 'row'; // mažam namui sparnas per brangus – viena juosta į pietus
    const thirdM = q.garage || q.office || q.bed >= 4 ? 'wing' : 'split'; // sparne – garažas, kabinetas ar svečių kambarys
    let list = fl === '1' ? [['compact', 1], ['L', 1], [third1, 1]]
      : fl === '1.5' ? [['compact', 1.5], ['L', 1.5], [thirdM, 1.5]]
        : fl === '2' ? [['compact', 2], ['L', 2], [thirdM, 2]]
          : [['compact', 1], ['L', 1], ['compact', 2]];
    const maxF = P ? regV(P.reg, 'floors') : null;
    if (maxF === 1) list = [['compact', 1], ['L', 1], [third1, 1]];
    return list;
  }

  /** Energinė klasė A++ (privaloma naujiems namams): jei trūksta, pritaikomi pigiausi patobulinimai (N.Norms.improveCands). */
  const PREF = ['roof', 'floor', 'wall', 'win', 'recup', 'pv', 'found', 'struct', 'heat', 'geo'];
  function energize(p) {
    const done = [];
    for (let i = 0; i < 4; i++) {
      const e0 = N.Norms.energy(p);
      if (!e0 || e0.passA) break;
      const tries = N.Norms.improveCands(p).map(([key, name, fn]) => {
        const c = N.clone(p); fn(c); c._rev = (c._rev || 0) + 1;
        const e = N.Norms.energy(c);
        return { key, name, fn, pass: e.passA, gain: e0.C1 - e.C1, pref: PREF.indexOf(key) < 0 ? 99 : PREF.indexOf(key) };
      });
      const ok = tries.filter((t) => t.pass).sort((a, b) => a.pref - b.pref)[0];
      const pick = ok || tries.sort((a, b) => b.gain - a.gain)[0];
      if (!pick || pick.gain <= 0) break;
      pick.fn(p); p._rev = (p._rev || 0) + 1;
      done.push(pick.name);
    }
    p._genEnergy = done;
    return done;
  }

  /** Vienas variantas. */
  function variant(q, form, fl, P) {
    const t0 = performance.now();
    const T = (q.area[0] + q.area[1]) / 2;
    const reg = (P && P.reg) || {};
    const pMin = regV(reg, 'pitchMin'), pMax = regV(reg, 'pitchMax');
    let roofAdj = null, kneeAdj = null;
    const mk = (k, m) => {
      const o = spec(q, form, fl, k);
      if (roofAdj) Object.assign(o.roof, roofAdj);
      else if (pMin != null || pMax != null) {
        // reglamento stogo nuolydis
        const r = o.roof, lo = pMin != null ? pMin : 0, hi = pMax != null ? pMax : 70;
        if (r.type === 'flat' && lo > 5) Object.assign(r, { type: 'gable', pitch: Math.max(lo, Math.min(hi, 30)), overhang: 40, cover: 'roof-seam-graphite' });
        else if (r.type !== 'flat') r.pitch = N.clamp(r.pitch, Math.max(lo, 6), hi);
        else if (hi < 2) r.pitch = hi;
      }
      if (m) o.margins = m;
      if (kneeAdj && o.knee) o.knee = kneeAdj;
      const p = N._house(o);
      energize(p);
      return p;
    };
    let k = 1, p, A = 0, builds = 0;
    for (let i = 0; i < 6; i++) {
      p = mk(k); builds++;
      A = N.Norms.areas(p).naud;
      if (Math.abs(A - T) / T < 0.02) break;
      const k2 = N.clamp(k * Math.pow(T / A, i < 2 ? 0.7 : 0.9), KMIN, KMAX);
      if (Math.abs(k2 - k) < 0.004) break;
      k = k2;
    }
    let total = N.estimate(p).total;
    // T34: perdangos atramų (laikanti siena, sija) kaina įskaičiuojama į biudžetą – jos pridedamos pabaigoje (N.Core.Structure.auto)
    const supOf = (pp, t0) => {
      if (!q.budget || !(N.Core && N.Core.Structure) || t0 < q.budget * 0.95) return 0;
      try { const c = N.clone(pp); c._rev = (c._rev || 0) + 1; return N.Core.Structure.auto(c).length ? Math.max(0, N.estimate(c).total - t0) : 0; } catch (e) { return 0; }
    };
    let sup = supOf(p, total);
    total += sup;
    // su atramomis – 1 % atsarga: sklypo, baldų ir apšvietos pataisymai po šio žingsnio kainą dar šiek tiek padidina
    const bud = () => (sup > 0 ? q.budget * 0.99 : q.budget);
    // Biudžetas: mažiname iki apatinės ploto ribos
    for (let i = 0; q.budget && total > bud() && i < 3; i++) {
      const kLo = k * Math.pow(q.area[0] / A, 0.75);
      const k2 = Math.max(kLo, k * Math.pow(bud() / total, 0.8) * 0.99, KMIN);
      if (k2 >= k - 0.004) break;
      k = k2; p = mk(k); builds++; A = N.Norms.areas(p).naud; total = N.estimate(p).total; sup = supOf(p, total); total += sup;
    }
    // Sklypas ir reglamentas
    const place = () => {
      if (!P) return;
      const mg = margins(p, P);
      p = mk(k, mg.m); builds++;
      placeOn(p, P, mg.dist - 40);
      // atstumas iki ribos – kaip normų patikroje (N.Norms.siteFit): jei per arti, pastumiame namą sklype
      if (N.Norms.siteFit && N.siteBoundaryDist) {
        const need = Math.max((mg.dist || 340) - 40, 300), d0 = N.siteBoundaryDist(p);
        if (d0 != null && d0 >= 0 && d0 < need - 0.5) { const v = N.Norms.siteFit.plan(p, need); if (v) N.Norms.siteFit.shift(p, v[0], v[1]); }
      }
    };
    place();
    let issues = N.Norms.check(p), errs = issues.filter((x) => x.severity === 'klaida');
    // Reglamento klaidos: per aukštas ar per didelis plotui sklypas – mažiname nuolydį ar plotą
    for (let i = 0; i < 8 && errs.length; i++) {
      // per arti sklypo ribos (atstumas – nuo labiausiai išsikišusių dalių): pirmiausia pastumiame namą sklype (N.Norms siteFit)
      const bf = errs.find((x) => x.code === 'boundary' && x.fx && x.fx.k === 'siteFit');
      if (bf && N.Norms.applyFix({ p, commit() { p._rev = (p._rev || 0) + 1; }, renderAll() {}, render() {}, toast() {} }, bf)) {
        p._rev = (p._rev || 0) + 1; issues = N.Norms.check(p); errs = issues.filter((x) => x.severity === 'klaida');
        if (!errs.some((x) => x.code === 'boundary')) continue;
      }
      const codes = errs.map((x) => x.code);
      const knee0 = kneeAdj || 100, minP = Math.max(pMin || 0, fl === 1.5 ? 30 : 15);
      if (codes.includes('reg-height') && p.roof.type !== 'flat' && p.roof.pitch > minP) {
        // žemesnis kraigas: mažesnis nuolydis; mansardoje – aukštesnė pusaukštė sienelė, kad liktų aukščio kambariams
        roofAdj = { pitch: Math.max(minP, p.roof.pitch - 5) };
        if (fl === 1.5) kneeAdj = Math.min(160, knee0 + 20);
      } else if (codes.includes('reg-height') && k > KMIN + 0.01) {
        k = Math.max(KMIN, k * 0.94); // siauresnis namas – žemesnis kraigas
      } else if (codes.includes('attic') && fl === 1.5 && knee0 < 160) {
        kneeAdj = Math.min(160, knee0 + 20);
      } else if (codes.some((c) => ['cover', 'reg-intens', 'reg-green', 'reg-dist', 'site', 'boundary'].includes(c)) && k > KMIN + 0.01) {
        k = Math.max(KMIN, k * 0.93);
      } else if (codes.length && !codes.every((c) => c.startsWith('reg') || c === 'cover')) {
        k = N.clamp(k * (i % 2 ? 0.97 : 1.03), KMIN, KMAX); // kitos klaidos: nežymiai keičiame matmenis
      } else break;
      p = mk(k); builds++;
      place();
      issues = N.Norms.check(p); errs = issues.filter((x) => x.severity === 'klaida');
    }
    // baldų patikra (praėjimai, durys) – tik galutiniam variantui, kaip ir atidarant šabloną
    if (N.furnCheckFix) {
      try { N.furnCheckFix(p, { any: true }); p._rev = (p._rev || 0) + 1; issues = N.Norms.check(p); errs = issues.filter((x) => x.severity === 'klaida'); } catch (e) { console.warn('furncheck', e); }
    }
    // apšvietimas (T25): sugeneruojami inžineriniai planai ir per tamsios patalpos pataisomos (N.Eng.fixLux), kad normų patikra apimtų ir apšvietą
    if (N.Eng && N.Eng.generate && N.Eng.lux && N.Eng.fixLux) {
      try {
        const g = N.Eng.generate(p);
        if (g) { p.eng = g; N.Eng.lux(p, g).filter((x) => !x.ok).forEach((x) => N.Eng.fixLux(p, x.room)); p._rev = (p._rev || 0) + 1; issues = N.Norms.check(p); errs = issues.filter((x) => x.severity === 'klaida'); }
      } catch (e) { console.warn('lux', e); }
    }
    // T34: perdangos tarpatramis ≤ ribos – vidinė laikanti siena, sija ar sija su kolona (tarpatramis.js; generuotas planas be „Tarpatramis > …“)
    if (N.Core && N.Core.Structure && N.STRUCT_RULES && ((N.STRUCT_RULES.span || {}).mode || {}).generator !== 'warn') {
      try { const sup = N.Core.Structure.auto(p); if (sup.length) { p._genStruct = sup; issues = N.Norms.check(p); errs = issues.filter((x) => x.severity === 'klaida'); } } catch (e) { console.warn('T34', e); }
    }
    total = N.estimate(p).total;
    const en = N.Norms.energy(p);
    const st = stats(p, q);
    p.id = N.uid('p');
    p.template = 'gen-' + form + '-' + fl;
    p.gen = { prog: JSON.parse(JSON.stringify(Object.assign({}, q, { plot: q.plot === 'current' ? 'current' : q.plot }))), form, fl, k: +k.toFixed(3) };
    p.name = 'Namas pagal norus – ' + NAMES[form + '-' + fl].toLowerCase();
    p.gen.energy = p._genEnergy || [];
    p.gen.struct = p._genStruct || [];
    delete p._genEnergy; delete p._genStruct;
    return {
      key: form + '-' + fl, form, fl, name: NAMES[form + '-' + fl], p, total, cls: en.cls, errors: errs, warnings: issues.filter((x) => x.severity === 'įspėjimas'), lux: p.eng && p.eng.v ? issues.filter((x) => x.code === 'lux').length : null,
      area: st.area, foot: st.foot, bed: st.bed, bath: st.bath, floors: st.floors, wet: st.wet, inRange: st.inRange,
      over: q.budget ? total > q.budget : false, k, builds, ms: performance.now() - t0,
      garageWing: !!(p.rooms.find((r) => r.type === 'garage') && form === 'wing'),
    };
  }

  /** Trumpas „kuo skiriasi“ kiekvienam variantui (lyginant tarpusavyje). */
  function describe(list, q) {
    const cheap = Math.min(...list.map((v) => v.total));
    const bigFoot = Math.max(...list.map((v) => v.foot));
    list.forEach((v) => {
      const b = bboxOf(building(v.p));
      const dim = N.fmtN(b.w / 100, 1) + ' × ' + N.fmtN(b.h / 100, 1) + ' m';
      const t = [];
      if (v.form === 'compact' && v.fl === 1) t.push(`Stačiakampis ${dim}, viskas viename aukšte – paprasčiausia statyti, mažiausiai išorės sienų.`);
      if (v.form === 'compact' && v.fl === 2) t.push(`Dviejų aukštų ${dim}: miegamieji viršuje, mažesnis užstatymas – didesnis kiemas.`);
      if (v.form === 'compact' && v.fl === 1.5) t.push(`Stačiakampis ${dim} su mansarda: miegamieji po stogu, stačias stogas.`);
      if (v.form === 'split') t.push(`${dim}: svetainė ir virtuvė vieno aukšto dalyje${v.fl === 2 ? ' su atskiru stogu' : ''}, ${v.fl === 2 ? 'antras aukštas' : 'mansarda'} – tik virš kambarių${q.bed >= 3 && q.bed < 4 ? ', vienas miegamasis pirmame aukšte (svečiams ar vyresniems)' : ''}.`);
      if (v.form === 'row') t.push(`Ilgas ir siauras (${dim}): koridorius prie šiaurinės sienos, visi kambariai su langais į pietus ir sodą.`);
      if (v.form === 'L') t.push(`L forma (${dim}): svetainė išsikiša į pietus, terasa užuovėjoje tarp sparnų, daugiau šviesos dienos zonai.`);
      if (v.form === 'wing') {
        const wr = v.p.rooms.find((r) => r.level === 0 && r.pts.some((pt) => pt[1] > 0) && r.type !== 'garage' && /sparn/i.test(r.name || ''));
        const g = v.p.rooms.some((r) => r.type === 'garage');
        const wingG = v.garageWing && q.garage === 1;
        t.push(wingG ? `Garažas sparne pietuose (${dim}): kiemas apsaugotas nuo gatvės, įėjimas iš garažo per techninę patalpą.` : v.fl === 1 ? `Šeimininkų miegamasis atskirame sparne (${dim}) – tyliau ir privačiau nuo vaikų kambarių.` : `Sparnas su atskiru kambariu (${dim}) – darbui ar svečiams atokiau nuo dienos zonos.`);
        if (wr || g) { /* aprašyta */ }
      }
      if ((q.storeys === '1.5' || q.storeys === '2') && v.fl === 1) t.push('Sklypo reglamentas leidžia tik vieną aukštą.');
      { const st = v.p.gen.struct || [], nb = st.filter((k) => k === 'bear').length, ns = st.length - nb; if (st.length) t.push('Perdangai: ' + [nb ? (nb > 1 ? nb + ' vidinės sienos laikančios' : 'vidinė siena laikanti') : '', ns ? (ns > 1 ? ns + ' sijos' : 'sija') + ' (patikrinti konstruktoriui)' : ''].filter(Boolean).join(', ') + '.'); }
      if ((v.p.gen.energy || []).length) t.push('A++ klasei: ' + v.p.gen.energy.map((x) => x.charAt(0).toLowerCase() + x.slice(1)).join('; ') + '.');
      if (v.total === cheap) t.push('Pigiausias iš trijų.');
      else t.push(`+${N.fmtT(Math.round((v.total - cheap) / 1000) * 1000)} lyginant su pigiausiu.`);
      if (v.foot === bigFoot && list.some((x) => x.foot < bigFoot - 15)) t.push('Užima daugiausia sklypo.');
      v.diff = t.join(' ');
    });
    return list;
  }

  N.Gen = {
    _variant: (q, f, fl, P) => variant(q, f, fl, P), _plotOf: (q, base) => plotOf(q, base), // testams ir derinimui
    STYLES, norm, spec, stats, wetGrouped,
    /** 3 variantai. base – dabartinis projektas (jei plot: 'current'). */
    variants(prog, base) {
      const q = norm(prog);
      const P = plotOf(q, base);
      const list = forms(q, P).map(([f, fl]) => variant(q, f, fl, P));
      // „nesvarbu“: jei dviejų aukštų namas gerokai viršija norimą plotą, siūlome vieno aukšto su sparnu
      if (q.storeys === 'any' && list[2] && list[2].fl === 2 && list[2].area > q.area[1] * 1.08) {
        const alt = variant(q, 'wing', 1, P);
        if (alt.errors.length <= list[2].errors.length) list[2] = alt;
      }
      // variantas su klaidomis (pvz., per platus sklypui – arčiau nei 3 m iki ribos): bandome kitą formą tuo pačiu aukštų skaičiumi
      list.forEach((v, i) => {
        if (!v.errors.length) return;
        const used = new Set(list.map((x) => x.form + '-' + x.fl));
        // pirmiausia ta pati forma su garažu sparne (siauresnis namas), tada kitos formos
        const tries = (q.garage ? [[v.form, true]] : []).concat(['compact', 'row', 'wing', 'L', 'split'].filter((f) => !used.has(f + '-' + v.fl) && !(f === 'row' && v.fl !== 1) && !(f === 'split' && v.fl === 1)).map((f) => [f, false]));
        // dviejų aukštų namui siaurame sklype – ir mansardinis (antras aukštas pastogėje)
        const tries2 = tries.map((t) => [t[0], t[1], v.fl]).concat(v.fl === 2 ? ['compact', 'L'].filter((f) => !used.has(f + '-1.5')).map((f) => [f, false, 1.5]) : []);
        for (const [f, wg, fl2] of tries2) {
          const alt = variant(wg ? Object.assign({}, q, { _wingGar: true }) : q, f, fl2, P);
          if (!alt.errors.length) { list[i] = alt; break; }
        }
      });
      return describe(list, q);
    },
    /** Pasirinktą variantą paverčia projektu: vienas atšaukimo žingsnis. */
    apply(A, v) {
      const np = N.normalize(N.clone(v.p));
      if (A.p) { np.id = A.p.id; np.created = A.p.created; np.sim = A.p.sim; }
      A.p = np;
      const lv = N.groundLevels(np);
      A.level = lv.length ? lv[0] : 0;
      A.sel = null;
      if (A.renderAll) A.renderAll();
      A.commit();
      if (A.plan) requestAnimationFrame(() => A.plan.fit());
      return np;
    },
  };
})();
