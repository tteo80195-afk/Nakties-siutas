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

  /** Aprašas → N._house parametrai. */
  function specOf(d) {
    const fl = d.fl === '1.5' ? 1.5 : d.fl === '1' ? 1 : 2;
    const three = d.fl === '3';
    const wingForm = d.form === 'T' || d.form === 'U' || d.form === 'atrium';
    const gform = d.form === 'L' ? 'L' : d.form === 'row' && fl === 1 && !d.bas ? 'row' : wingForm ? 'wing' : 'compact';
    const q = N.Gen.norm({ area: [d.area, d.area], bed: Math.min(5, Math.max(1, d.bed)), bath: d.bath || (d.bed >= 3 ? 2 : 1), storeys: String(fl), open: d.open !== false, garage: wingForm ? 0 : d.garage || 0, office: !!d.office, utility: d.utility !== false, style: d.style || 'modern' });
    const up2Beds = three ? Math.min(2, Math.max(1, d.bed - 2)) : 0;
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
    if (d.s && d.s < 1) shrink(o, d.s);
    // plotis: '*' patalpoms turi likti vietos
    const width = () => o.W - o.Lw;
    let def = Math.max(starDeficit(top, width()), starDeficit(bot, width()));
    if (o.upper) def = Math.max(def, starDeficit(o.upper.top, o.W - (o.upper.x0 || 0)), starDeficit(o.upper.bottom, o.W - (o.upper.x0 || 0)));
    if (def > 0) o.W += Math.ceil(def / 10) * 10;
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
    if (wingForm && d.garage) o.garage = { w: d.garage === 2 ? 620 : 400, d: 600, cars: d.garage };
    // trečias aukštas
    if (three && o.upper) {
      const t = [['bedroom', 'Miegamasis', '*'], ['bath', 'Vonia', 280]];
      const b = up2Beds > 1 ? [['kids', 'Kambarys', '*'], ['storage', 'Sandėliukas', 160, { win: false }]] : [['office', 'Poilsio kambarys', '*'], ['storage', 'Sandėliukas', 160, { win: false }]];
      o.upper2 = { height: 270, top: t, bottom: b };
      delete o.knee;
    }
    // rūsiai
    if (d.bas >= 1 && o.Ht > 0) {
      o.Cw = Math.max(o.Cw || 0, 240);
      o.basement = basementBands(d.v || 0, fl > 1);
      if (d.bas >= 2) o.basement2 = basement2Bands();
      // rūsys po dešiniąja dalimi; jei ji per siaura rūsio patalpoms – ir po dienos zona
      const need = Math.max(sumFixed(o.basement.top), sumFixed(o.basement.bottom)) + 300;
      if (o.W - o.Lw < need) o.basement.x0 = Math.max(0, Math.round((o.W - need) / 10) * 10);
    }
    o.D = o.Ht + o.Cw + o.Hb;
    // stogas
    if (d.roof) {
      const base = ROOF[d.roof.type] || {};
      o.roof = Object.assign({}, base, d.roof);
      if (o.roof.type === 'green') o.roof.green = true;
    }
    if (d.knee && o.knee) o.knee = d.knee; // aukštesnė pusaukštė sienelė (normų „attic“ pataisa, kaip generatoriuje)
    if (o.knee && !['gable', 'hip', 'barn', 'mansard'].includes(o.roof.type)) o.roof = Object.assign({}, ROOF.gable, { pitch: 40 });
    if (d.terrace === false) o.terrace = { d: 0 };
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

  function build(d) {
    const p = N._house(specOf(d));
    if (d.mirror) mirror(p);
    p.template = d.id;
    p.name = d.name;
    return N.normalize(p);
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
    if (d.garage) t.push('su garažu');
    if (d.form === 'L') t.push('L formos');
    if (d.form === 'T') t.push('T formos');
    if (d.form === 'U' || d.form === 'atrium') t.push(d.form === 'U' ? 'U formos' : 'atriumas');
    if (d.roof && ['flat', 'green', 'terrace'].includes(d.roof.type)) t.push('plokščias stogas');
    if (d.src) t.push('realus projektas');
    return t;
  }
  function descOf(d) {
    const m = d.meta || {};
    const parts = [FL_NAME[d.fl === '1.5' ? 1.5 : +d.fl] + (d.bas ? (d.bas > 1 ? ', 2 rūsiai' : ', su rūsiu') : ''), (FORM_NAME[d.form] || '').toLowerCase() + ' planas', ROOF_NAME[(d.roof || {}).type] ? ROOF_NAME[d.roof.type] + ' stogas' : ''];
    if (d.garage) parts.push(d.garage === 2 ? 'dvivietis garažas' : 'garažas');
    if (d.open === false) parts.push('atskira virtuvė');
    if (d.office) parts.push('kabinetas');
    if (d.mirror) parts.push('dienos zona rytuose');
    let s = parts.filter(Boolean).join(', ') + '.';
    s = s.charAt(0).toUpperCase() + s.slice(1);
    if (d.src) s += ' Pagal viešai skelbtus ' + d.src.site + ' projekto skaičius (plotai, matmenys, kambariai).';
    if (m.area) void 0;
    return s;
  }
  function wrap(d) {
    return { id: d.id, name: d.name, desc: d.desc || descOf(d), tags: tagsOf(d), plus: true, d, meta: d.meta || null, build: () => build(d) };
  }
  let ALL = null;
  function all() {
    if (!ALL) ALL = [].concat(N.TPL_INF || [], N.TPL_GEN || []).filter((d) => d && d.meta && !d.meta.bad).map(wrap);
    return ALL;
  }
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
  /** o: { form: rect|L|T|U|atrium, area (m², naudingas) arba w × d (m), fl: '1'|'1.5'|'2'|'3', bas: 0–2, bed: 1–6, roof?, garage? } */
  function wizard(o) {
    const fl = ['1', '1.5', '2', '3'].includes(String(o.fl)) ? String(o.fl) : '1';
    const bed = N.clamp(Math.round(+o.bed || 3), 1, 6);
    const bas = N.clamp(Math.round(+o.bas || 0), 0, 2);
    const form = FORM_NAME[o.form] ? o.form : 'rect';
    const nG = fl === '1' ? 1 : fl === '1.5' ? 1.6 : +fl;
    let area = +o.area;
    if (!(area > 0) && +o.w > 0 && +o.dd > 0) area = +o.w * +o.dd * 0.78 * nG; // matmenys → naudingas plotas (sienos, laiptai ~22 %)
    if (!(area > 0)) area = 60 + 25 * bed;
    area = N.clamp(area, 35 + 12 * bed, 420) * (bas === 2 ? 1.8 : bas ? 1.45 : 1); // plotas – antžeminių aukštų; rūsiai pridedami
    const roof = o.roof ? { type: o.roof } : { type: fl === '1.5' ? 'gable' : fl === '3' || form === 'atrium' ? 'flat' : fl === '2' ? 'hip' : 'gable' };
    if (fl === '1.5' && !['gable', 'hip', 'barn', 'mansard'].includes(roof.type)) roof.type = 'gable';
    const d = { id: 'vedlys', name: 'Mano namas', fl, bas, bed, area, form, roof, style: o.style || 'modern', garage: +o.garage || 0, open: true, office: false, v: 0 };
    // mastelis plotui (kaip generatoriuje): keli greiti kūrimai
    let k = 1, p = null, kp = 1, sp;
    for (const sh of [1, 0.88, 0.78, 0.7]) { // mažam plotui – ir siauresnės patalpos (shrink)
      if (sh < 1) { d.s = sh; k = 0.62; } else delete d.s;
      let A = 0;
      for (let i = 0; i < 6; i++) {
        d.k = k;
        p = build(d); kp = k; sp = d.s;
        A = N.Norms.areas(p).naud;
        if (!(A > 0) || Math.abs(A - area) / area < 0.03) break;
        const k2 = N.clamp(k * Math.pow(area / A, i < 2 ? 0.75 : 0.9), 0.62, 1.7);
        if (Math.abs(k2 - k) < 0.004) break;
        k = k2;
      }
      if (!(A > area * 1.08)) break;
    }
    if (sp) d.s = sp; else delete d.s;
    k = kp; d.k = kp; // mastelis, kuriuo sukurtas p
    // normų klaidos: mansardoje – aukštesnė pusaukštė sienelė, kitaip nežymiai keičiame mastelį (kaip generatorius)
    let errs = N.Norms.check(p).filter((x) => x.severity === 'klaida');
    for (let i = 0; i < 4 && fl === '1.5' && errs.some((x) => x.code === 'attic'); i++) {
      d.knee = Math.min(160, (d.knee || 100) + 20);
      const p2 = build(d), e2 = N.Norms.check(p2).filter((x) => x.severity === 'klaida');
      if (e2.length <= errs.length) { p = p2; errs = e2; } else { d.knee -= 20; break; }
    }
    for (let i = 0; i < 4 && errs.length; i++) {
      d.k = N.clamp(k * (i % 2 ? 0.96 : 1.04) * (1 + i * 0.01), 0.62, 1.7);
      const p2 = build(d);
      const e2 = N.Norms.check(p2).filter((x) => x.severity === 'klaida');
      if (e2.length < errs.length) { p = p2; errs = e2; k = d.k; }
    }
    if (N.furnCheckFix) { try { N.furnCheckFix(p, { any: true }); } catch (e) { console.warn('furncheck', e); } }
    p.name = 'Mano namas – ' + (FORM_NAME[form] || '').toLowerCase() + ', ' + FL_NAME[fl === '1.5' ? 1.5 : +fl].toLowerCase();
    p.template = null;
    p.wizard = { form, fl, bas, bed, area: Math.round(area) };
    return { p, errors: errs, meta: metaOfProject(p) };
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
    t._s = { area: m.area, bedrooms: m.bed, floors: Math.ceil(+m.fl) + m.bas, basement: m.bas > 0, flat: ['flat', 'green', 'terrace'].includes(rt), garage: !!m.garage, total: null };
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
  const hasThumb = (id) => !!(N.TPL_THUMBS && N.TPL_THUMBS[id]);
  const thumbImg = (id) => `<img class="th3" loading="lazy" decoding="async" src="img/sablonai/${esc(id)}.jpg?v=${esc(N.TPL_THUMBS[id])}" alt="">`;
  /** Atsarginis eskizas (be namo kūrimo): plano formos kontūras. */
  function sketch(d) {
    const P = {
      rect: 'M20 30h120v60H20z', row: 'M10 40h140v40H10z', L: 'M20 25h120v50H70v35H20z', T: 'M15 25h130v45H100v40H60V70H15z',
      U: 'M20 25h120v85h-40V70H60v40H20z', atrium: 'M20 25h120v85H20z M60 65h40v25H60z',
    }[d.form] || 'M20 30h120v60H20z';
    return `<svg class="tps" viewBox="0 0 160 120" aria-hidden="true"><path d="${P}" fill="#e9e6df" stroke="#55595f" stroke-width="2" fill-rule="evenodd"/></svg>`;
  }
  function card(t, wizOn) {
    const m = t.meta || {};
    const thumb = hasThumb(t.id) ? thumbImg(t.id) : sketch(t.d);
    const st = `${N.fmtN ? N.fmtN(m.area, 1) : m.area} m² · ${tt(FL_SHORT[+m.fl] || m.fl)}${m.bas ? ' · ' + tt(m.bas > 1 ? '2 rūsiai' : 'rūsys') : ''} · ${m.bed} ${tt('miegam.')}`;
    const badge = wizOn ? (t._fit >= -1 ? `<span class="tf ok">${tt('Tinka')}</span>` : t._fit >= -5 ? `<span class="tf">${tt('Beveik tinka')}</span>` : '') : '';
    return `<button class="tc${wizOn && t._fit < -5 ? ' dim' : ''}" data-tpl="${esc(t.id)}"><div class="tv">${badge}${thumb}</div><div class="tb"><b>${esc(t.name)}</b><span class="tp" data-tpp></span><p>${esc(st)}${t.desc ? '<br>' + esc(t.desc) : ''}</p><div class="tags">${(t.tags || []).slice(0, 4).map((x) => `<span>${esc(x)}</span>`).join('')}</div></div></button>`;
  }

  N.TplPlus = { fmeta, statsOf, filter, filterHTML, card, sketch, hasThumb, thumbImg, build, specOf, mirror, stripFurniture, keepItem, all, find: (id) => all().find((t) => t.id === id), meta, metaOfProject, wizard, FORM_NAME, ROOF, ROOF_NAME, FL_NAME };
  Object.defineProperty(N, 'TEMPLATES_PLUS', { get: all, configurable: true });
})();
