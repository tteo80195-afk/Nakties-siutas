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
