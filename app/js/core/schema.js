/* N.Core schema 2 (ARCHITEKTURA-v2, E3, agentas E3): projekto JSON laukų aprašai, numatytosios reikšmės ir N.Core.validate(p).
   Migracija papildanti (sprendimas S4): v1 laukai lieka, v2 laukai pridedami šalia. Schema 2 prideda:
     schema: 2                     – schemos versija (v1 laukas „v“ paliekamas senam kodui);
     wallProps: { raktas: {…} }    – autoriaus sprendimai sienoms pagal stabilų raktą (core/walls.js): asm, set, bearing;
     supports: [ … ]               – sijos ir kolonos absoliučiomis koordinatėmis (core/structure.js, agentas S1; čia tik tikrinama forma).
   E1: neprivalomi apdailos lizdai (Core.schema.nested) – r.skirting, r.cornice, o.sillMat, laiptų it.finish, r.tileZones, r.ceilP (Apdaila).
   Kambarių id privalomi ir unikalūs (iš jų sudaromi sienų raktai) – juos užtikrina N.Core.migrate.
   validate(p) → { ok, errors: [tekstas…], warnings: [tekstas…] }; ok = nėra errors. Įkeliamas PRIEŠ model.js. */
(function () {
  const N = (window.N = window.N || {});
  const Core = (N.Core = N.Core || {});
  Core.SCHEMA = 2;

  /** Laukų aprašai: tipas, ar privalomas, numatytoji reikšmė, nuo kurios schemos versijos. */
  Core.schema = {
    version: 2,
    fields: {
      schema: { type: 'number', def: 2, since: 2, note: 'schemos versija' },
      v: { type: 'number', def: 1, note: 'v1 versijos laukas – paliekamas senam kodui' },
      id: { type: 'string', req: true },
      name: { type: 'string', def: 'Mano namas' },
      settings: { type: 'object', req: true, note: 'extWall / intWall (cm) – iki E4 pabaigos numatytųjų sienų storio (migracijos) šaltinis; userHeight (cm, 100–230) ir figColor (yellow | white | black) – E2 figūrėlė' },
      levels: { type: 'array', req: true, note: '{ idx, height, slab } cm' },
      rooms: { type: 'array', req: true, note: '{ id (unikalus), level, type, pts[[x,y]] sienų ašimis }' },
      walls: { type: 'array', def: [], note: 'rankinės sienos ir tvoros { id, level, a, b, t, kind }' },
      openings: { type: 'array', def: [], note: '{ id, level, kind, x, y, w, h }; išvestas sienos raktas – levelGeom(p, li).openings[].key' },
      items: { type: 'array', def: [] },
      roof: { type: 'object' },
      roofs: { type: 'array', note: 'V2-E9: atskiri stogai { id, rooms, type, pitch, overhang, finish, auto?, asm? }; visų stogų sąrašas – N.Core.roofs.list(p) (main + part + exposed)' },
      exterior: { type: 'object', note: 'structure (SIE-01…04) → ASM-EXT-*, partition (SIE-05/06) → ASM-INT-*' },
      site: { type: 'object', note: 'confirmed (bool, schema 2): sklypo duomenys įvesti (migrate pagal duomenis) ar autoriaus patvirtinti (confirmedBy: user – galioja ir numatytajam 30 × 24 m sklypui); be jų sklypo taisyklės „Nepatikrinta“; north (°, pagal laikrodžio rodyklę nuo plano viršaus; nėra – nenurodyta, saulės taisyklė „Nepatikrinta“)' },
      wallProps: { type: 'object', def: {}, since: 2, note: 'raktas w:<A>|<B|ext>:<n> arba m:<sienos id> → { asm?, set?: { sluoksnis: mm }, bearing?: true }' },
      supports: { type: 'array', since: 2, note: '{ id, kind: beam|column, level, a, b | x, y, product, slab } (S1)' },
      bearing: { type: 'array', note: 'T34: laikančiomis pažymėtos linijos { level, a, b } (S1)' },
      ramps: { type: 'array', since: 2, note: 'E3.4: nuovažos { id, type: straight|turn90|curved|zigzag, fromLevel (−2|−1), toLevel (−1|0), pts [[x,y]] ašis nuo apačios (namo) į viršų, width cm; x, y, dir, len, len2, side, rad, ang, legs – parametrai; inside: true – vidinė nuovaža tarp aukštų (fromLevel L−1 → toLevel L, perdangoje anga) (app/js/nuovaza.js) }; neprivalomas' },
      views: { type: 'array', note: 'E2: išsaugoti kameros vaizdai [{ name, type: top | third | first, pos: [x, y, h], target: [x, y, h], level? }] – plano cm, h – aukštis cm; neprivalomas (nėra – nėra vaizdų); sąmatos nekeičia' },
      ui: { type: 'object', def: { version: 'simple' }, note: 'E1.3: sąsajos versija { version: simple | builder } (ui-start.js; builder = statybininko režimas N.Pro); sąmatos nekeičia' },
    },
    /* E1 (Apdaila prašymas): neprivalomi apdailos lizdai įrašų viduje. Numatytoji – nėra (migracija nieko neprideda; nėra = „nėra“).
       Reikšmė – gaminio id tekstu arba objektas; nežinomas id – tik įspėjimas (ne klaida). Kiekius ir kainą sudaro K / A. */
    nested: {
      'rooms[].skirting': { type: 'string|object', note: 'grindjuostė: N.APDAILA.trims id (kind skirting) arba { id, h? (mm) }; „none“ – be grindjuostės' },
      'rooms[].cornice': { type: 'string|object', note: 'karnizas / lubų juostelė: N.APDAILA.trims id (kind cornice) arba { id, h? (mm) }; „none“ – be' },
      'rooms[].tileZones': { type: 'array', note: 'sienų plytelių zonos (apdaila-zonos.js): [{ preset, edge, s0, s1, y0, y1 (cm), mat, border?: { y, h, col } }]' },
      'rooms[].ceilP': { type: 'object', note: 'lubų šablono parametrų perrašymai (apdaila-lubu-sablonai.js)' },
      'openings[].sillMat': { type: 'string|object', note: 'palangė: gaminio id (LAN-07/08 …) arba { in?: id, out?: id } – vidaus / išorės' },
      'rooms[].tileZones': { type: 'array', note: 'APDAILA: plytelių zonos sienose [{ preset, edge, s0, s1, y0, y1, mat, border?: { y, h, col } }] (neprivaloma; aprašas – app/js/apdaila-zonos.js)' },
      'rooms[].ceilP': { type: 'object', note: 'APDAILA: lubų šablono parametrų perrašymai (neprivaloma; app/js/apdaila-lubu-sablonai.js)' },
      'rooms[].ceilH': { type: 'number', note: 'E13b: patalpos lubų aukštis, cm (neprivaloma; 50 … aukšto aukštis). Aukštesnės lubos – tuštuma (type void) viršutiniame aukšte virš patalpos' },
      'rooms[].dblOf': { type: 'string', note: 'VISKAS NAMUOSE: tuštuma (type void), sukurta „Dvigubas aukštis“ virš apatinės patalpos (jos id) – p-architektura.js' },
      'rooms[].mezzOf': { type: 'string', note: 'antresolė (type mezz) dvigubo aukščio patalpoje (apatinės patalpos id); mezzSide: n|s|w|e; items[].mezzOf – laiptai į antresolę' },
      'rooms[].secret': { type: 'boolean', note: 'E3.3: slaptas kambarys; secretKind: wall|bookcase|mirror|hatch; įėjimas – durys N.DOOR_TYPES secret-<kind> (apdaila-durys.js) su o.secretOf = kambario id arba r.hatch { x, y, w, d } cm (grindų liukas virš kambario)' },
      'levels[].dz': { type: 'number', note: 'Aruodas (split-level, cokolinis): aukšto grindų poslinkis cm – pridedamas prie šio ir aukštesnių aukštų N.levelZ (1 a. nekeičiamas; rūsiui – nuo žemiau esančių)' },
      'items[stairs].rise': { type: 'number', note: 'pusaukščio laiptai (split-level): įveikiamas aukštis cm (be angos perdangoje, aukštas nesikeičia); z0 – pradžia nuo aukšto grindų, cm (gali būti neigiama)' },
      'items[stairs].finish': { type: 'string|object', note: 'laiptų (N.ITEMS[cat].stairs) apdaila: medžiagos id arba { tread?, riser?, rail? } – pakopos, kylis, turėklas' },
    },
  };

  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const isPt = (v) => Array.isArray(v) && v.length >= 2 && isNum(v[0]) && isNum(v[1]);
  const isObj = (v) => v != null && typeof v === 'object' && !Array.isArray(v);

  /** Tikrina projekto JSON pagal schemą 2. Klaidos – duomenys, su kuriais išvedimas negalimas ar raktai nestabilūs. */
  Core.validate = function validate(p) {
    const errors = [], warnings = [];
    const E = (m) => errors.push(m), W = (m) => warnings.push(m);
    if (!isObj(p)) return { ok: false, errors: ['projektas nėra objektas'], warnings };
    if (p.schema !== 2) E('schema ≠ 2 (' + p.schema + ') – reikia N.Core.migrate');
    if (typeof p.id !== 'string' || !p.id) E('nėra projekto id');
    const S = p.settings;
    if (!isObj(S)) E('nėra settings');
    else ['extWall', 'intWall'].forEach((k) => { if (!isNum(S[k]) || S[k] <= 0) E('settings.' + k + ' turi būti teigiamas skaičius'); });
    ['levels', 'rooms', 'walls', 'openings', 'items'].forEach((k) => { if (!Array.isArray(p[k])) E(k + ' nėra masyvas'); });
    const lv = new Set();
    (Array.isArray(p.levels) ? p.levels : []).forEach((l, i) => {
      if (!isObj(l) || !Number.isInteger(l.idx)) return E('levels[' + i + '].idx nėra sveikasis skaičius');
      if (lv.has(l.idx)) E('aukštas ' + l.idx + ' kartojasi');
      lv.add(l.idx);
      if (!isNum(l.height) || l.height <= 0) E('levels[' + i + '].height netinkamas');
      if (l.slab != null && !isNum(l.slab)) E('levels[' + i + '].slab netinkamas');
    });
    if (Array.isArray(p.levels) && !p.levels.length) E('nėra nė vieno aukšto');
    const rid = new Set();
    (Array.isArray(p.rooms) ? p.rooms : []).forEach((r, i) => {
      const at = 'rooms[' + i + ']';
      if (!isObj(r)) return E(at + ' nėra objektas');
      if (typeof r.id !== 'string' || !r.id) E(at + ' be id');
      else {
        if (rid.has(r.id)) E(at + ' id „' + r.id + '“ kartojasi');
        if (/[|:]/.test(r.id)) E(at + ' id „' + r.id + '“ turi „|“ arba „:“ (sienų raktų skyrikliai)');
        if (r.id === 'ext') E(at + ' id „ext“ rezervuotas sienų raktams');
        rid.add(r.id);
      }
      if (!Array.isArray(r.pts) || r.pts.length < 3 || !r.pts.every(isPt)) E(at + ' pts – reikia ≥ 3 taškų [x, y]');
      if (!isNum(r.level)) E(at + '.level nėra skaičius');
      else if (lv.size && !lv.has(r.level)) W(at + ' aukštas ' + r.level + ' nėra levels sąraše');
    });
    (Array.isArray(p.walls) ? p.walls : []).forEach((w, i) => {
      if (!isObj(w) || !isPt(w.a) || !isPt(w.b)) E('walls[' + i + '] – reikia a, b taškų');
      else if (w.id == null) W('walls[' + i + '] be id (raktas m:<id> negalimas)');
    });
    (Array.isArray(p.openings) ? p.openings : []).forEach((o, i) => {
      if (!isObj(o) || !isNum(o.x) || !isNum(o.y)) E('openings[' + i + '] – reikia x, y');
      else if (!isNum(o.w) || o.w <= 0) W('openings[' + i + '] plotis netinkamas');
    });
    (Array.isArray(p.items) ? p.items : []).forEach((it, i) => {
      if (!isObj(it) || !isNum(it.x) || !isNum(it.y)) W('items[' + i + '] – nėra x, y');
    });
    // E1 (Apdaila): apdailos lizdai – neprivalomi; netinkama forma ar nežinomas id – tik įspėjimas
    const TR = N.APDAILA && Array.isArray(N.APDAILA.trims) ? new Set(N.APDAILA.trims.map((x) => x.id)) : null;
    const slot = (v, at, keys, known) => {
      if (v == null || v === 'none') return;
      if (typeof v === 'string') { if (!v) W(at + ' – tuščias id'); else if (known && !known.has(v)) W(at + ' „' + v + '“ – nežinomas gaminys'); return; }
      if (!isObj(v)) return W(at + ' – reikia id tekstu arba objekto');
      keys.forEach((k) => { const x = v[k]; if (x != null && x !== 'none' && typeof x !== 'string') W(at + '.' + k + ' – reikia id tekstu'); else if (k === 'id' && typeof x === 'string' && known && !known.has(x)) W(at + '.id „' + x + '“ – nežinomas gaminys'); });
      if (v.h != null && !(isNum(v.h) && v.h > 0)) W(at + '.h – aukštis mm > 0');
    };
    (Array.isArray(p.rooms) ? p.rooms : []).forEach((r, i) => { if (!isObj(r)) return; slot(r.skirting, 'rooms[' + i + '].skirting', ['id'], TR); slot(r.cornice, 'rooms[' + i + '].cornice', ['id'], TR); });
    // A: plytelių zonos ir lubų šablono parametrai – neprivalomi; netinkama forma – įspėjimas
    (Array.isArray(p.rooms) ? p.rooms : []).forEach((r, i) => {
      if (!isObj(r)) return;
      const at = 'rooms[' + i + ']';
      if (r.tileZones != null) {
        if (!Array.isArray(r.tileZones)) W(at + '.tileZones – reikia masyvo');
        else r.tileZones.forEach((z, j) => {
          if (!isObj(z)) return W(at + '.tileZones[' + j + '] – reikia objekto');
          ['edge', 's0', 's1', 'y0', 'y1'].forEach((k) => { if (z[k] != null && !isNum(z[k])) W(at + '.tileZones[' + j + '].' + k + ' – reikia skaičiaus'); });
          if (isNum(z.s0) && isNum(z.s1) && z.s1 < z.s0) W(at + '.tileZones[' + j + '] – s1 < s0');
          if (isNum(z.y0) && isNum(z.y1) && z.y1 < z.y0) W(at + '.tileZones[' + j + '] – y1 < y0');
          if (z.mat != null && typeof z.mat !== 'string') W(at + '.tileZones[' + j + '].mat – reikia id tekstu');
        });
      }
      if (r.ceilP != null && !isObj(r.ceilP)) W(at + '.ceilP – reikia objekto');
    });
    (Array.isArray(p.openings) ? p.openings : []).forEach((o, i) => { if (isObj(o)) slot(o.sillMat, 'openings[' + i + '].sillMat', ['in', 'out'], null); });
    (Array.isArray(p.items) ? p.items : []).forEach((it, i) => {
      if (!isObj(it) || it.finish == null) return;
      if (N.ITEMS && N.ITEMS[it.cat] && !N.ITEMS[it.cat].stairs) W('items[' + i + '].finish – tik laiptams');
      slot(it.finish, 'items[' + i + '].finish', ['tread', 'riser', 'rail'], null);
    });
    // E13b: patalpos lubų aukštis r.ceilH – neprivalomas; netinkama vertė – įspėjimas (programa tada naudoja aukšto aukštį)
    (Array.isArray(p.rooms) ? p.rooms : []).forEach((r, i) => {
      if (!isObj(r) || r.ceilH == null) return;
      const L = (Array.isArray(p.levels) ? p.levels : []).find((l) => isObj(l) && l.idx === r.level);
      if (!isNum(r.ceilH) || r.ceilH < 50) W('rooms[' + i + '].ceilH – skaičius cm (≥ 50)');
      else if (L && isNum(L.height) && r.ceilH > L.height) W('rooms[' + i + '].ceilH – ne daugiau už aukšto aukštį (' + L.height + ' cm); aukštesnėms luboms – tuštuma viršutiniame aukšte');
    });
    // E3.3 / E3.4: slaptas kambarys ir nuovažos – neprivalomi; netinkama forma – įspėjimas
    (Array.isArray(p.rooms) ? p.rooms : []).forEach((r, i) => {
      if (!isObj(r) || r.secret == null) return;
      if (typeof r.secret !== 'boolean') W('rooms[' + i + '].secret – true/false');
      if (r.secretKind != null && !['wall', 'bookcase', 'mirror', 'hatch'].includes(r.secretKind)) W('rooms[' + i + '].secretKind – wall|bookcase|mirror|hatch');
      if (r.hatch != null && !(isObj(r.hatch) && isNum(r.hatch.x) && isNum(r.hatch.y))) W('rooms[' + i + '].hatch – reikia { x, y }');
    });
    if (p.ramps != null) {
      if (!Array.isArray(p.ramps)) E('ramps nėra masyvas');
      else p.ramps.forEach((R, i) => {
        const at = 'ramps[' + i + ']';
        if (!isObj(R)) return E(at + ' nėra objektas');
        if (!['straight', 'turn90', 'curved', 'zigzag'].includes(R.type)) W(at + '.type – straight|turn90|curved|zigzag');
        if (!Number.isInteger(R.fromLevel) || !Number.isInteger(R.toLevel) || R.fromLevel >= R.toLevel) W(at + ' – fromLevel < toLevel (sveikieji)');
        if (!Array.isArray(R.pts) || R.pts.length < 2 || !R.pts.every(isPt)) W(at + '.pts – reikia ≥ 2 taškų');
        if (!isNum(R.width) || R.width <= 0) W(at + '.width – plotis cm > 0');
      });
    }
    const KEY_RE = Core.walls ? Core.walls.KEY_RE : /^(w:[^:|]+(\|[^:|]+)+:\d+|m:.+)$/;
    const LIB = Core.ASSEMBLIES || {};
    if (p.wallProps != null && !isObj(p.wallProps)) E('wallProps nėra objektas');
    else Object.entries(p.wallProps || {}).forEach(([k, v]) => {
      if (!KEY_RE.test(k)) E('wallProps raktas „' + k + '“ netinkamo formato');
      if (!isObj(v)) return E('wallProps[' + k + '] nėra objektas');
      if (v.asm != null && !(LIB[v.asm] && LIB[v.asm].kind === 'wall')) E('wallProps[' + k + '].asm „' + v.asm + '“ nėra sienų rinkinių bibliotekoje');
      if (v.bearing != null && typeof v.bearing !== 'boolean') E('wallProps[' + k + '].bearing nėra true/false');
      if (v.set != null && (!isObj(v.set) || !Object.values(v.set).every((t) => isNum(t) && t >= 0))) E('wallProps[' + k + '].set – reikia { sluoksnis: mm ≥ 0 }');
      if (k.startsWith('w:')) { const ids = k.slice(2, k.lastIndexOf(':')).split('|').filter((x) => x !== 'ext'); if (ids.some((x) => !rid.has(x))) W('wallProps[' + k + '] – kambario nebėra (siena išnyko)'); }
    });
    // V2-E9: stogai – p.roof (pagrindinis) ir p.roofs[] (atskiri: { id, rooms: [kambario id], type, asm? }); asm – stogo rinkinys
    const roofAsm = (R, at) => { if (R && R.asm != null && !(LIB[R.asm] && LIB[R.asm].kind === 'roof')) E(at + '.asm „' + R.asm + '“ nėra stogų rinkinių bibliotekoje'); };
    if (p.roof != null && !isObj(p.roof)) E('roof nėra objektas'); else roofAsm(p.roof, 'roof');
    if (p.roofs != null) {
      if (!Array.isArray(p.roofs)) E('roofs nėra masyvas');
      else { const ids = new Set(); p.roofs.forEach((R, i) => {
        const at = 'roofs[' + i + ']';
        if (!isObj(R)) return E(at + ' nėra objektas');
        if (R.id == null || ids.has(R.id) || R.id === 'main' || /^exp-?\d+$/.test(R.id)) E(at + '.id „' + R.id + '“ – reikia unikalaus (ne main / exp<aukštas>)');
        ids.add(R.id);
        if (!Array.isArray(R.rooms)) E(at + '.rooms nėra masyvas');
        else if (R.rooms.some((x) => !rid.has(x))) W(at + ' – dalies patalpų nebėra');
        roofAsm(R, at);
      }); }
    }
    if (p.supports != null) {
      if (!Array.isArray(p.supports)) E('supports nėra masyvas');
      else p.supports.forEach((s, i) => { if (!isObj(s) || !['beam', 'column'].includes(s.kind)) E('supports[' + i + '].kind – beam arba column'); });
    }
    if (isObj(p.site)) {
      if (typeof p.site.confirmed !== 'boolean') E('site.confirmed nėra true/false – reikia N.Core.migrate');
      if (p.site.confirmedBy != null && !['user', 'data'].includes(p.site.confirmedBy)) E('site.confirmedBy – user arba data');
      const nr = p.site.north;
      if (nr != null && nr !== '' && !(isNum(+nr) && +nr >= 0 && +nr < 360)) E('site.north – laipsniai 0–359');
    }
    if (p.views != null) {
      if (!Array.isArray(p.views)) W('views – reikia masyvo (E2)');
      else p.views.forEach((v, i) => { if (!isObj(v) || !isPt(v.pos) || !isPt(v.target) || !['top', 'third', 'first'].includes(v.type)) W('views[' + i + '] – { name, type: top|third|first, pos, target } (E2)'); });
    }
    if (p.ui != null && !(isObj(p.ui) && (p.ui.version == null || ['simple', 'builder'].includes(p.ui.version)))) W('ui.version – simple arba builder (E1.3)');
    const ex = p.exterior || {};
    if (ex.structure && N.STRUCTURES && !N.STRUCTURES[ex.structure]) W('exterior.structure „' + ex.structure + '“ nežinoma');
    return { ok: !errors.length, errors, warnings };
  };
})();
