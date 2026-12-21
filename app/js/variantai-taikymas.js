/* VARIANTAI: pasirinkto varianto pritaikymas programos objektui. Variantas (N.Variantai) turi `taikymas` = { objektas, laukai }; čia tie laukai
   įrašomi į projekto modelį TAIP PAT, kaip tai daro programos skydeliai (app.js, apdaila-angos.js, kitchen.js, stairs.js) – todėl 3D ir kaina
   atsinaujina iš modelio (N.unitPrice / openingCost / kitchen plan), o ne iš šio failo. Kaina čia neskaičiuojama.
   N.VariantaiTaikymas.taikyk(rec, ctx?) → { ok, reason?, msg } ; ctx.app (numatyta N.App), ctx.sel (numatyta app.sel), ctx.slot (medžiagoms).
   Tinkamumas: N.VariantaiTaikymas.tinka(rec, ctx) → { ok, reason } (pvz. „pasirinkite langą“). */
(function () {
  const N = (window.N = window.N || {});
  const T = (N.VariantaiTaikymas = N.VariantaiTaikymas || {});
  const app = (c) => (c && c.app) || N.App;
  const selOf = (c) => (c && c.sel) || (app(c) && app(c).sel) || null;
  const room = (a, s) => {
    if (!s) return null;
    if (s.kind === 'room') return a.p.rooms.find((r) => r.id === s.id) || null;
    if (s.kind === 'item') { const it = a.p.items.find((q) => q.id === s.id); return it ? a.p.rooms.find((r) => r.level === it.level && r.pts && N.G.inPoly([it.x, it.y], r.pts)) || null : null; } // daikto kambarys
    return null;
  };
  const NEED = { langas: 'Pirmiausia pasirinkite langą plane arba 3D vaizde.', durys: 'Pirmiausia pasirinkite duris plane arba 3D vaizde.', laiptai: 'Pirmiausia pasirinkite laiptus.', virtuve: 'Pirmiausia pasirinkite virtuvės patalpą.', daiktas: 'Pirmiausia pasirinkite daiktą plane arba 3D vaizde.', vonia: 'Pirmiausia pasirinkite vonios patalpą.' };
  const SLOT = { grindys: 'floor', sienos: 'wall', lubos: 'ceil', fasadai: 'facade', stogai: 'cover' };

  T.tinka = (rec, ctx) => {
    const tk = rec && rec.taikymas, a = app(ctx);
    if (!tk) return { ok: false, reason: 'Šis gaminys programos modelyje neturi 3D varianto – naudojamas tik informacijai.' };
    if (!a || !a.p) return { ok: false, reason: 'Nėra atidaryto projekto.' };
    const s = selOf(ctx), o = tk.objektas;
    if (o === 'langas') { const x = s && s.kind === 'opening' && a.p.openings.find((q) => q.id === s.id); if (!x || x.kind !== 'window') return { ok: false, reason: NEED.langas }; }
    if (o === 'durys') { const x = s && s.kind === 'opening' && a.p.openings.find((q) => q.id === s.id); if (!x || x.kind !== 'door') return { ok: false, reason: NEED.durys }; }
    if (o === 'laiptai') { const x = s && s.kind === 'item' && a.p.items.find((q) => q.id === s.id); if (!x || !(N.ITEMS[x.cat] || {}).stairs) return { ok: false, reason: NEED.laiptai }; }
    const BATHC = ['toilet', 'toilet-floor', 'bidet', 'sink', 'sink2', 'shower', 'shower-walkin', 'bathtub', 'bath-free', 'bath-corner'];
    if (o === 'daiktas' && s && s.kind === 'room') { if (!BATHC.includes(tk.laukai.cat) || !room(a, s)) return { ok: false, reason: 'Šį daiktą pasirinkite pažymėję pačią įrangą plane arba 3D vaizde.' }; }
    else if (o === 'daiktas') {
      const x = s && s.kind === 'item' && a.p.items.find((q) => q.id === s.id);
      if (!x) return { ok: false, reason: NEED.daiktas };
      const from = N.ITEMS[x.cat] || {}, to = N.ITEMS[tk.laukai.cat] || {};
      const grp = (g) => (g === 'Dekoras' ? 'baldai' : g === 'Svetainė' || g === 'Valgomasis' || g === 'Miegamasis' || g === 'Prieškambaris' || g === 'Kabinetas' || g === 'Vaikų kambarys' ? 'baldai' : g);
      const LG = ['ceiling-light', 'pendant', 'spotlight', 'wall-light', 'track-light', 'chandelier', 'lamp-floor', 'lamp-table'];
      if (!(LG.includes(x.cat) && LG.includes(tk.laukai.cat)) && grp(from.grp) !== grp(to.grp) && !(from.grp === 'Elektra' && to.grp === 'Elektra') && !(from.grp === 'Svetainė' && to.grp === 'Elektra')) return { ok: false, reason: 'Pažymėtas daiktas („' + (from.name || x.cat) + '“) – kitos rūšies nei šis variantas; pasirinkite tos pačios rūšies daiktą.' };
    }
    if (o === 'vonia' && !room(a, s)) return { ok: false, reason: NEED.vonia };
    if (o === 'kiemas' && !(N.Kiemas && N.Kiemas.change)) return { ok: false, reason: 'Kiemo elementus deda „Kiemas“ skydelis (EKRANAS) – ši peržiūra kol kas tik informacinė.' };
    if (o === 'virtuve' && !room(a, s)) return { ok: false, reason: NEED.virtuve };
    if (o === 'medziaga') {
      const slot = (ctx && ctx.slot) || SLOT[rec.kategorija];
      if ((slot === 'floor' || slot === 'wall' || slot === 'ceil') && !room(a, s)) return { ok: false, reason: 'Pirmiausia pasirinkite patalpą.' };
    }
    return { ok: true };
  };

  T.taikyk = (rec, ctx) => {
    const t = T.tinka(rec, ctx);
    if (!t.ok) return t;
    const a = app(ctx), p = a.p, s = selOf(ctx), L = rec.taikymas.laukai, o = rec.taikymas.objektas;
    const done = (msg) => { if (!(ctx && ctx.nocommit)) a.commit(); return { ok: true, msg }; };
    if (o === 'langas' || o === 'durys') {
      const x = p.openings.find((q) => q.id === s.id), patch = o === 'langas' ? { frame: L.frame, style: L.style, color: L.color } : { type: L.type, color: L.color };
      if (o === 'durys') { // kita grupė (lauko ↔ vidaus): parenkamas artimiausios kainos tipas pažymėtų durų grupėje
        const DT = N.DOOR_TYPES, want = DT[L.type] || {}, ext = !!(DT[x.type] || {}).ext;
        if (!!want.ext !== ext) {
          const pr = (d) => (d && d.price && N.unitPrice ? N.unitPrice(d.price, d.mult || 1).t : 0), tp = pr(want);
          const cand = Object.keys(DT).filter((k) => !!DT[k].ext === ext && DT[k].price && !DT[k].secret && !/^garage|^opening/.test(k)).sort((a, b) => Math.abs(pr(DT[a]) - tp) - Math.abs(pr(DT[b]) - tp));
          if (cand.length) patch.type = cand[0];
        }
      }
      if (o === 'langas') { const st = N.WIN_STYLES[L.style]; if (st && st.floor) { patch.sill = 0; if (x.h < 200) patch.h = 230; } }
      const O = N.Apdaila && N.Apdaila.openings;
      if (o === 'langas' && L.w) { Object.assign(patch, { w: L.w, h: L.h, sill: L.sill != null ? L.sill : x.sill }); } // vitrinos / arkiniai langai – su savo dydžiu, jei telpa į ribas ir sieną
      if (O && O.apply) {
        let r = O.apply(p, x.id, patch);
        if (!r.ok && patch.w != null) { delete patch.w; delete patch.h; delete patch.sill; r = O.apply(p, x.id, patch); if (r.ok) return done(rec.pavadinimas + ' (dydis nepakeistas – netelpa į ribas ar sieną)'); }
        if (!r.ok) return { ok: false, reason: r.reason };
      } else Object.assign(x, patch);
      return done(rec.pavadinimas);
    }
    if (o === 'stogas') {
      const R = p.roof, prev = R.type, rt = N.ROOF_TYPES[L.type];
      R.type = L.type; R.cover = L.cover;
      if (L.type === 'barn' && R.pitch < 40) R.pitch = 45;
      if (rt.pitched && N.RoofGeo && N.RoofGeo.fitPitch) R.pitch = N.RoofGeo.fitPitch(R, prev);
      return done(rec.pavadinimas);
    }
    if (o === 'kiemas') { const res = N.Kiemas.change(p, L, { at: null }); if (!res) return { ok: false, reason: 'Nepavyko pridėti kiemo elemento.' }; return done(rec.pavadinimas + ' (pridėta kieme)'); }
    if (o === 'vonia' || (o === 'daiktas' && s && s.kind === 'room')) {
      const LI = o === 'vonia' ? L.items : [L.cat];
      const r = room(a, s), ROLE = { wc: ['toilet', 'toilet-floor'], bidet: ['bidet'], basin: ['sink', 'sink2'], shower: ['shower', 'shower-walkin', 'shower-sq'], bath: ['bathtub', 'bath-free', 'bath-corner'] };
      const roleOf = (cat) => Object.keys(ROLE).find((k) => ROLE[k].includes(cat));
      const mine = p.items.filter((it) => it.level === r.level && roleOf(it.cat) && N.G.inPoly([it.x, it.y], r.pts));
      const ch = []; const used = new Set();
      LI.forEach((cat) => { const role = roleOf(cat), it = mine.find((q) => roleOf(q.cat) === role && !used.has(q.id)); if (it) { used.add(it.id); if (it.cat !== cat) { it.cat = cat; delete it.w; delete it.d; ch.push(cat); } } });
      /* trūkstama bidė – statoma šalia unitazo (jei telpa kambaryje ir nesidengia su kitais daiktais) */
      let pridet = 0;
      if (LI.includes('bidet') && !mine.some((q) => roleOf(q.cat) === 'bidet')) {
        const wc = mine.find((q) => roleOf(q.cat) === 'wc'), W = (N.ITEMS.toilet || {}).w || 40, rot = ((wc && wc.rot) || 0) * Math.PI / 180;
        if (wc) for (const sg of [1, -1]) {
          const d = (W + 10) * sg, x = wc.x + Math.cos(rot) * d, y = wc.y + Math.sin(rot) * d;
          if (N.G.inPoly([x, y], r.pts) && !p.items.some((q) => q.level === r.level && q.id !== wc.id && Math.hypot(q.x - x, q.y - y) < 35 && !/light|mirror|towel|plant|shelf/.test(q.cat))) { const b = Object.assign({}, wc, { id: N.uid('i'), cat: 'bidet', x, y }); delete b.w; delete b.d; p.items.push(b); pridet = 1; used.add(b.id); break; }
        }
      }
      if (!used.size) return { ok: false, reason: 'Patalpoje nėra pakeičiamos įrangos (unitazo, praustuvo, dušo ar vonios) – pirmiausia ją pridėkite.' };
      return done(rec.pavadinimas + (ch.length || pridet ? (pridet ? ' (pridėta bidė)' : '') : ' (įranga jau tokia)') + (used.size < LI.length ? ' (pakeista ' + used.size + ' iš ' + LI.length + ' daiktų – likusių patalpoje nėra)' : ''));
    }
    if (o === 'turekliai') { p.exterior.railing = L.railing; p.exterior.railColor = L.railColor; return done(rec.pavadinimas + ' (išoriniai turėklai: terasos, balkonai)'); }
    if (o === 'tvora') { p.site.fence = L.fence; return done(rec.pavadinimas + (rec.taikymas.netaikoma && rec.taikymas.netaikoma.length ? ' (pritaikyta artimiausia modelio tvora)' : '')); }
    if (o === 'daiktas') {
      const it = p.items.find((q) => q.id === s.id), to = N.ITEMS[L.cat];
      it.cat = L.cat; if (L.color) it.color = L.color; else delete it.color;
      if (it.w != null) it.w = to.w; if (it.d != null) it.d = to.d;
      return done(rec.pavadinimas);
    }
    if (o === 'laiptai') {
      const it = p.items.find((q) => q.id === s.id);
      it.cat = L.cat; it.color = L.color;
      delete it.d; delete it.w; // nauja forma – jos tipiniai matmenys, tada pritaikomas ilgis pakopoms (stairs.js N.stairFit)
      if (N.stairFit) { const f = N.stairFit(it, p); if (f && f.d) it.d = f.d; }
      return done(rec.pavadinimas);
    }
    if (o === 'medziaga') {
      const slot = (ctx && ctx.slot) || SLOT[rec.kategorija];
      if (slot === 'facade') p.exterior.facade = L.mat;
      else if (slot === 'cover') p.roof.cover = L.mat;
      else { const r = room(a, s); r[slot] = L.mat; }
      return done(rec.pavadinimas);
    }
    if (o === 'virtuve') {
      const r = room(a, s), K = N.Kitchen;
      if (!K || !K.plan) return { ok: false, reason: 'Virtuvės planuotojas neįkeltas.' };
      let res = K.plan(p, r, { shape: L.shape, front: L.front, top: L.top }), auto = false;
      if (!res.items) { res = K.plan(p, r, { auto: true, front: L.front, top: L.top }); auto = true; } // išdėstymas netinka patalpai – planuotojas parenka artimiausią
      if (!res.items) return { ok: false, reason: res.err || 'Nepavyko suplanuoti virtuvės.' };
      K.apply(p, r, res);
      /* planuotojas perkuria virtuvės daiktus (seni id dingsta) – žyma „Pasirinkta“ rašoma ant patalpos ir naujų daiktų */
      const tag = { id: rec.id, name: rec.pavadinimas, lvl: rec.kainosLygis || null, eur: rec.kaina && rec.kaina.eur != null ? rec.kaina.eur : null, unit: (rec.kaina && rec.kaina.vienetas) || null, codes: ((rec.kaina && rec.kaina.sudetis) || []).map((x) => ({ code: x.kodas, k: x.koef == null ? 1 : x.koef })) };
      r.variant = tag; p.items.forEach((it) => { if (it.kg === r.id) it.variant = tag; });
      if (!(ctx && ctx.nocommit)) a.commit();
      const nm = (K.SHAPES.find((x) => x[0] === res.shape) || [])[1];
      return { ok: true, msg: rec.pavadinimas + (auto ? ' (patalpoje išdėstymas „' + (K.SHAPES.find((x) => x[0] === L.shape) || [])[1] + '“ netinka – parinkta: ' + nm + ')' : '') };
    }
    return { ok: false, reason: 'Šio tipo objektui (' + o + ') pritaikymas dar neparuoštas.' };
  };
})();
