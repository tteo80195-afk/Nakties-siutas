/* Interjero katalogas (N.IK): schema kategorija → subkategorija → šeima → variantai, CSV / JSON importas ir registravimas į N.ITEMS / N.PRICES / N.KAT.
   Kraunamas iš kat-import.js (document.write) po interjeras-tipai.js ir prieš catalog-variants.js, kad dydžių šeimos ir paieška matytų naujus daiktus.

   DVI DAIKTŲ RŪŠYS
   – Parametrinės šeimos (IK.registerGeneric): kiekvienam tipo stiliui (interjeras-tipai.js) vienas N.ITEMS įrašas su savo 3D konstruktoriumi, spalvomis ir dydžiais.
     Kaina – kainų lentelės pozicija (ref) × daugiklis; prekėmis neskaičiuojama („parametrinis baldas“).
   – Tikros prekės (IK.register): CSV / duomenų eilutės su parduotuve, nuoroda, data ir kaina; šeima = pavadinimas be spalvos + matmenys, variantai = spalvos.
     Kaina eina į N.PRICES[id] (kaip KAT eilutės), todėl kortelė = konfigūratorius = sąmata.

   CSV stulpeliai (UTF-8, skirtukas ; arba tab / kablelis; antraštė atpažįstama be diakritikų):
     sritis, pavadinimas, gamintojas, matmenys, spalva/variantai, kaina €, nuoroda, data, patikrinta
     (papildomai: kategorija, subkategorija, serija, medžiaga, spalva hex, vnt, lm, K, W, IP, artikulas, id).
   Matmenys – mm „plotis×gylis×aukštis“ (apvaliems „Ø400×250“); keli dydžiai – per „|“. Spalva/variantai – per „|“ arba „/“; kiekvienas „pavadinimas #hex =kaina“. */
(function () {
  const N = (window.N = window.N || {});
  const IK = N.IK;
  if (!IK || !IK.TYPES || IK.register) return;
  const F = N.ITEMS, P = N.PRICES || (N.PRICES = {});
  if (!F) return;
  const T = IK.TYPES, norm = IK.norm;
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const low = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);
  const r1 = (v) => Math.round(v * 10) / 10;

  /* ---------- Spalvų paletės parametrinėms šeimoms ---------- */
  const PAL = {
    fabric: [['#cfcac1', 'Smėlio'], ['#8c8f94', 'Pilka'], ['#3e4a5c', 'Tamsiai mėlyna'], ['#6f7d5c', 'Alyvuogių'], ['#b0623f', 'Rūdžių'], ['#2d2e30', 'Antracitas'], ['#e9e6df', 'Pieno']],
    wood: [['#c9a27a', 'Ąžuolas'], ['#e4d6c2', 'Balintas ąžuolas'], ['#6e4a32', 'Riešutas'], ['#f2f2ef', 'Balta'], ['#2b2b2c', 'Juoda'], ['#9b9b94', 'Pilka']],
    paint: [['#f2f2ef', 'Balta'], ['#2b2b2c', 'Juoda'], ['#d9b26a', 'Žalvaris'], ['#9a9ca0', 'Aliuminis'], ['#b8a58c', 'Smėlio'], ['#6f7d5c', 'Žalsva']],
    metal: [['#2b2b2c', 'Juoda'], ['#f2f2ef', 'Balta'], ['#d9b26a', 'Žalvaris'], ['#9a9ca0', 'Nikelis'], ['#b87333', 'Varis']],
    shade: [['#f2eee4', 'Šilta balta'], ['#d9c9a8', 'Natūralus linas'], ['#2b2b2c', 'Juoda'], ['#b0623f', 'Terakota'], ['#6f7d5c', 'Žalsva'], ['#cfd6d8', 'Šviesiai pilka']],
    rug: [['#d8cbb6', 'Smėlio'], ['#8c8f94', 'Pilka'], ['#3e4a5c', 'Mėlyna'], ['#b0623f', 'Rūdžių'], ['#e9e6df', 'Pieno'], ['#6f7d5c', 'Žalsva']],
    art: [['#2b2b2c', 'Juodas rėmas'], ['#c9a27a', 'Ąžuolo rėmas'], ['#f2f2ef', 'Baltas rėmas'], ['#d9b26a', 'Auksinis rėmas'], ['#9a9ca0', 'Aliuminio rėmas']],
    plant: [['#e9e6df', 'Balta keramika'], ['#8c8f94', 'Pilka keramika'], ['#b0623f', 'Terakota'], ['#2b2b2c', 'Juoda keramika']],
    ceramic: [['#f4f3ef', 'Balta'], ['#e8e2d4', 'Dramblio kaulo'], ['#2b2b2c', 'Juoda matinė'], ['#c9c4b8', 'Smėlio']],
    applw: [['#f2f2ef', 'Balta'], ['#d9dadb', 'Nerūdijantis plienas'], ['#2b2b2c', 'Juoda'], ['#9a9ca0', 'Grafitas']],
    pool: [['#6fb7cf', 'Žydra plytelė'], ['#2d6f8f', 'Tamsiai mėlyna'], ['#e7e3d8', 'Smėlio mozaika'], ['#4a4d50', 'Antracito']],
    piano: [['#1d1e20', 'Juodas poliravimas'], ['#6e4a32', 'Riešutas'], ['#f2f2ef', 'Balta'], ['#7a2f2f', 'Raudonmedis'], ['#c9a27a', 'Ąžuolas']],
    fire: [['#2b2b2c', 'Juoda'], ['#f2f2ef', 'Balta'], ['#9a9ca0', 'Betono'], ['#8c6a4a', 'Plytų']],
    appl: [['#d9dadb', 'Nerūdijantis plienas'], ['#f2f2ef', 'Balta'], ['#2b2b2c', 'Juoda'], ['#9a9ca0', 'Grafitas']],
    towel: [['#e8eaec', 'Chromas'], ['#2b2b2c', 'Juoda'], ['#f2f2ef', 'Balta'], ['#d9b26a', 'Žalvaris']],
    mirror: [['#2b2b2c', 'Juodas rėmas'], ['#c9a27a', 'Ąžuolo rėmas'], ['#d9b26a', 'Žalvario rėmas'], ['#f2f2ef', 'Baltas rėmas']],
  };
  const PAL_OF = { ikBasin: 'ceramic', ikToilet: 'ceramic', ikSofa: 'fabric', ikPouf: 'fabric', ikBed: 'fabric', ikTable: 'wood', ikCabinet: 'wood', ikShelf: 'wood', ikChair: 'wood', ikOfficeChair: 'fabric', ikRug: 'rug', ikCurtain: 'shade', ikArt: 'art', ikMirror: 'mirror', ikPlant: 'plant', ikCushion: 'fabric', ikVase: 'plant',
    ikCeilingLight: 'paint', ikPendant: 'shade', ikWallLight: 'paint', ikRecessed: 'paint', ikTrack: 'paint', ikStrip: 'paint', ikFloorLamp: 'shade', ikTableLamp: 'shade', ikBollard: 'metal' };
  IK.PAL = PAL;

  /** Kainos lygiai: [id, pavadinimas, kainos daugiklis vidutinio atžvilgiu]. */
  IK.TIERS = [['eco', 'pigus', 0.62], ['mid', 'vidutinis', 1], ['prem', 'premium', 1.9]];
  /**
   * Vonios komplekto miniatiūra (VARIANTAI: rec.variantai.parametrai = { wc, basin, shower, tapColor }) – SVG data URL su N.itemThumb miniatiūromis:
   * unitazas, praustuvas / spintelė, dušas arba vonia (+ armatūros spalvos apskritimas). px – bendras plotis.
   */
  IK.bathPreview = (par, px) => {
    par = par || {};
    const W = px || 320;
    const sh = { 'walk-in': ['ik-shower-walkin'], 'walk-in-black': ['ik-shower-frame'], bath: ['ik-bathtub-rect'], freestanding: ['ik-bathtub-oval'], both: ['ik-shower-sliding', 'ik-bathtub-rect'] }[par.shower] || ['ik-shower-walkin'];
    const ids = [par.wc === 'floor' ? 'ik-toilet-floor' : 'ik-toilet-wall', par.basin === 'tall' ? 'ik-bath-tall-doors' : 'ik-vanity-wall'].concat(sh);
    const n = ids.length, cols = n > 3 ? 2 : n, rows = Math.ceil(n / cols), cell = Math.round(W / cols), H = cell * rows;
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#eceae5"/>`;
    ids.forEach((id, i) => { const u = N.itemThumb && N.itemThumb(id, null, cell); if (u) svg += `<image x="${(i % cols) * cell}" y="${Math.floor(i / cols) * cell}" width="${cell}" height="${cell}" href="${u}" xlink:href="${u}"/>`; });
    if (par.tapColor) svg += `<circle cx="${W - 14}" cy="14" r="8" fill="${par.tapColor}" stroke="#0003"/>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg + '</svg>');
  };
  /* ---------- Parametrinės šeimos ---------- */
  const catKw = (t, st) => norm([t.lt, t.sub, t.grp, st[1]].join(' ')) + ' ikparam';
  IK.registerGeneric = () => {
    let n = 0;
    IK.ORDER_ALL = IK.ORDER_ALL || [];
    IK.TYPE_ORDER.forEach((tid) => {
      const t = T[tid];
      if (!IK.READY.has(t.model)) return;
      (t.styles || []).forEach((st) => IK.TIERS.forEach(([tk, tl, tm]) => {
        // trys kainos lygiai: vidutinis – įprastas id (suderinamumas), pigus „-eco“, premium „-prem“; 3D medžiagos pagal p.tier (parts3d/d-furn.js)
        const id = 'ik-' + tid + '-' + st[0] + (tk === 'mid' ? '' : '-' + tk);
        if (F[id]) return;
        const p = Object.assign({}, st[2], { tier: tk });
        const pal = PAL[p.palKey || t.palKey || PAL_OF[t.model]] || PAL.wood; // stiliaus palKey (pvz. medinis laikrodis metalinių laikrodžių šeimoje)
        const nam = 'nam' in p ? p.nam : t.nam; // KAINOS pozicija NAM-xxx-nn su -E / -O / -P (ekonomiška / optimali / premium) – tada kainos lygis imamas iš kainyno, ne iš daugiklio
        const def = {
          id, name: t.lt + ', ' + st[1] + (tk === 'mid' ? '' : ' (' + tl + ')'), grp: t.grp, sub: t.sub, w: (p.dims || t.dims)[0], d: (p.dims || t.dims)[1], h: (p.dims || t.dims)[2], model: t.model, sym: p.sym || t.sym, price: nam ? nam + '-' + { eco: 'E', mid: 'O', prem: 'P' }[tk] : t.ref,
          mult: nam ? r1((st[3] || 1) * 100) / 100 : r1((t.mult || 1) * (st[3] || 1) * tm * 100) / 100, sockets: t.sockets || 0, colors: pal, kw: catKw(t, st) + ' ' + tl, pop: 0,
          ik: { type: tid, style: st[0], tier: tk, p, generic: true },
        };
        ['wall', 'ceiling', 'outdoor', 'z', 'perM', 'light', 'seats'].forEach((k) => { if (t[k] !== undefined) def[k] = t[k]; });
        ['wall', 'ceiling', 'z'].forEach((k) => { if (k in p) { if (p[k] === undefined) delete def[k]; else def[k] = p[k]; } }); // stiliaus nuostatos (pvz. kondicionierius: sieninis / grindinis / lubinis)
        if (t.lamp) def.lamp = Object.assign({}, t.lamp, st[2] && st[2].K ? { K: st[2].K } : {});
        F[id] = Object.assign({ id, mult: 1, colors: null, sockets: 0 }, def);
        IK.ORDER_ALL.push(id);
        n++;
      }));
    });
    return n;
  };

  /* ================= CSV ================= */
  /** CSV skaidymas į eilutes (kabutės, "" – kabutė, skirtukas pagal pirmą eilutę). */
  IK.parseCSV = (text) => {
    text = String(text == null ? '' : text).replace(/^﻿/, '');
    const first = text.split(/\r?\n/, 1)[0] || '';
    const cnt = (ch) => (first.match(new RegExp(ch === '\t' ? '\t' : '\\' + ch, 'g')) || []).length;
    const sep = [';', '\t', ','].reduce((b, c) => (cnt(c) > cnt(b) ? c : b), ';');
    const rows = [];
    let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c;
      } else if (c === '"') q = true;
      else if (c === sep) { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some((x) => x !== '')) rows.push(row); row = []; }
      else cur += c;
    }
    row.push(cur);
    if (row.some((x) => x !== '')) rows.push(row);
    return rows;
  };
  const HEAD = {
    id: ['id'], area: ['sritis', 'sritis/kategorija'], cat: ['kategorija', 'tipas'], sub: ['subkategorija', 'potipis'], name: ['pavadinimas', 'prekes pavadinimas', 'name'], brand: ['gamintojas', 'prekes zenklas'], series: ['serija'],
    dims: ['matmenys', 'matmenys mm', 'matmenys, mm', 'matmenys (mm)'], color: ['spalva/variantai', 'spalva', 'spalva / variantai', 'spalvos', 'variantai'], hex: ['spalva hex', 'hex'], mat: ['medziaga', 'medziaga/pavirsius'],
    vis: ['vaizdas', 'vis', '3d vaizdas'], price: ['kaina eur', 'kaina', 'kaina €', 'kaina, eur'], unit: ['vnt', 'vnt.', 'vienetas'], lm: ['lm', 'liumenai', 'srautas lm'], K: ['k', 'kelvinai', 'spalvine temperatura', 'spalvos temperatura k'], W: ['w', 'galia', 'galia w viso (apskaiciuota)', 'galia w (kaip nurodyta)'], ip: ['ip'],
    url: ['nuoroda', 'url'], date: ['data'], checked: ['patikrinta', 'patikrinta (taip/ne)'], sku: ['artikulas', 'sku'], shop: ['parduotuve', 'saltinis'],
  };
  const HEADN = {};
  Object.keys(HEAD).forEach((k) => HEAD[k].forEach((a) => (HEADN[norm(a).replace(/[€]/g, 'eur').trim()] = k)));
  /** Antraštės atpažinimas: pirmoje eilutėje bent 3 žinomi stulpeliai. Grąžina stulpelių raktų masyvą arba null. */
  IK.headerOf = (cells) => {
    const keys = cells.map((c) => HEADN[norm(c).replace(/[€]/g, 'eur').replace(/\s+/g, ' ').trim()] || null);
    return keys.filter(Boolean).length >= 3 ? keys : null;
  };
  const num = (s) => { const m = String(s == null ? '' : s).replace(/\s/g, '').replace(/[^\d,.\-]/g, '').replace(/,(\d{1,2})$/, '.$1').replace(/,/g, ''); const v = parseFloat(m); return isFinite(v) ? v : 0; };
  const hexOk = (h) => /^#[0-9a-f]{6}$/i.test(h || '') ? h.toLowerCase() : (/^#[0-9a-f]{3}$/i.test(h || '') ? '#' + h.slice(1).split('').map((c) => c + c).join('').toLowerCase() : '');
  // Spalvų pavadinimai → hex (kai CSV neturi hex): sutrumpintas lietuviškų pavadinimų žodynas
  const COLOR_HEX = [[/juod/, '#2b2b2c'], [/antracit|grafit|tamsiai pilk/, '#4a4d50'], [/sviesiai pilk|sidabr/, '#c9c9c6'], [/pilk/, '#8c8f94'], [/balt|pieno|kreminė|kremin/, '#f2f2ef'], [/smelio|smelis|kapucin|beez|bez/, '#d8c8ae'],
    [/ruda|rudas|riesut|tamsiai rud/, '#6e4a32'], [/azuol|ąžuol|medien|natural|pušies|pusies/, '#c9a27a'], [/berz|beržo|brusnin/, '#e4d6c2'], [/zalvar|auks|gelsv/, '#d9b26a'], [/vario|varis/, '#b87333'],
    [/turkio|turkis|melsv/, '#6e8c8a'], [/tamsiai melyn|melyna tamsi|jurinė/, '#1f3a5f'], [/melyn/, '#3e5a7c'], [/zalsv|alyvuog|saliavij|zalia/, '#6f7d5c'], [/raudon|burgund|vyšn|vysn/, '#9a2f2a'], [/rudzi|rudž|terakot|oranz/, '#b0623f'],
    [/geltoni|geltona/, '#d8b84a'], [/roz|ruzav/, '#d9a6a0'], [/violet|alyva/, '#7a6a9a'], [/stiklas|skaidr|permatom/, '#cfe3e6'], [/chrom|nikel|nerudij|aliumin|plienas/, '#9a9ca0']];
  const hexFromName = (name) => { const n = norm(name); for (const [re, hx] of COLOR_HEX) if (re.test(n)) return hx; return ''; };
  IK.hexFromName = hexFromName;

  const AREA_GRP = { 'sviestuvai': 'Šviestuvai', 'svetaine': 'Svetainė', 'miegamasis': 'Miegamasis', 'valgomasis': 'Valgomasis', 'vaiku kambarys': 'Vaikų kambarys', 'vaiku': 'Vaikų kambarys', 'darbo kambarys': 'Kabinetas', 'kabinetas': 'Kabinetas',
    'prieskambaris': 'Prieškambaris', 'vonia': 'Vonia', 'virtuve': 'Virtuvė', 'dekoracijos': 'Dekoras', 'dekoras': 'Dekoras', 'dekoracija': 'Dekoras', 'aplinka': 'Aplinka', 'sodas': 'Aplinka' };
  IK.areaGrp = (s) => { const n = norm(s).trim(); return AREA_GRP[n] || ''; };

  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36).toUpperCase().padStart(7, '0'); };
  IK.hash = hash;
  const shopOf = (url, shop) => { if (shop) return shop; const m = /^https?:\/\/(?:www\.)?([^/]+)\/?([a-z]{2})?\//i.exec(url || ''); return m ? m[1] + (/^(lt|lv|ee)$/.test(m[2] || '') ? '/' + m[2] : '') : ''; };
  IK.shopOf = shopOf;

  /** CSV tekstas → normalizuotų eilučių masyvas (kiekviena – viena prekė/variantas). Be antraštės naudojama numatyta tvarka:
      sritis, pavadinimas, gamintojas, matmenys, spalva/variantai, kaina, nuoroda, data, patikrinta. */
  IK.fromCSV = (text, opt) => {
    const cells = IK.parseCSV(text);
    if (!cells.length) return { rows: [], skipped: [] };
    let keys = IK.headerOf(cells[0]);
    const body = keys ? cells.slice(1) : cells;
    if (!keys) keys = ['area', 'name', 'brand', 'dims', 'color', 'price', 'url', 'date', 'checked'];
    const rows = [], skipped = [];
    body.forEach((c, i) => {
      const o = {};
      keys.forEach((k, j) => { if (k && c[j] != null && String(c[j]).trim() !== '' && o[k] == null) o[k] = String(c[j]).trim(); });
      const r = IK.rowFrom(o, opt);
      if (r.error) skipped.push({ line: i + (cells.length > body.length ? 2 : 1), why: r.error, name: o.name || '' }); else rows.push.apply(rows, r.rows);
    });
    return { rows, skipped };
  };
  const splitTop = (s, seps) => { // skaido pagal skirtukus ne skliaustuose
    const out = []; let d = 0, cur = '';
    for (const ch of String(s || '')) { if (ch === '(') d++; if (ch === ')') d = Math.max(0, d - 1); if (!d && seps.includes(ch)) { out.push(cur); cur = ''; } else cur += ch; }
    out.push(cur);
    return out.map((x) => x.trim()).filter(Boolean);
  };
  /** Vienas CSV įrašas (laukai pagal raktus) → viena ar kelios eilutės (po vieną kiekvienam spalvos / dydžio variantui). */
  IK.rowFrom = (o, opt) => {
    opt = opt || {};
    if (!o.name) return { error: 'nėra pavadinimo' };
    const price0 = num(o.price);
    if (!(price0 > 0) && !opt.allowNoPrice) return { error: 'nėra kainos' };
    const grpA = IK.areaGrp(o.area);
    const hintText = [o.cat, o.sub].filter(Boolean).join(' ');
    if (/\b(sviestuvo gaubt|gaubtas\b|laikiklis|skersinis|stalvirsis|dalys)/.test(norm(o.name)) && !/\bsu\b/.test(norm(o.name).split(' - ')[0])) return { error: 'dalis, ne gaminys' };
    const type = IK.typeOf(o.name) || (hintText && IK.typeOf(hintText));
    if (!type) return { error: 'nepavyko nustatyti tipo (' + (o.sub || o.area || '?') + ')' };
    const grp = type.grp === 'Šviestuvai' ? 'Šviestuvai' : (grpA && grpA !== 'Šviestuvai' ? grpA : type.grp);
    const dimsList = splitTop(o.dims, ['|']).map(IK.parseDims).filter(Boolean);
    if (!dimsList.length) dimsList.push(null);
    let cols = splitTop(o.color, ['|', '/']);
    if (!cols.length) cols = [''];
    const url = /^https?:\/\//i.test(o.url || '') ? o.url : '';
    const date = /^\d{4}-\d{2}-\d{2}/.test(o.date || '') ? o.date.slice(0, 10) : '';
    const checked = /^(taip|yes|true|1|patikrinta)$/i.test(o.checked || '');
    const shop = shopOf(url, o.shop);
    const rows = [];
    dimsList.forEach((dm, di) => cols.forEach((cv, ci) => {
      const m = /^(.*?)(?:\s*(#[0-9a-f]{3,6}))?(?:\s*=\s*([\d.,]+))?$/i.exec(cv) || [];
      const cname = (m[1] || '').trim();
      const hx = hexOk(m[2]) || hexOk(o.hex) || hexFromName(cname) || '';
      const price = m[3] ? num(m[3]) : price0;
      const mm = dm ? dm.mm : null;
      const id = o.id && dimsList.length * cols.length === 1 ? o.id : 'IK-' + (type.id.slice(0, 3).toUpperCase()) + '-' + hash([o.sku || url || o.name, o.brand, cname, mm ? mm.join('x') : '', di, ci].join('|'));
      rows.push({
        id, cat: grp, sub: type.sub, name: o.name, brand: o.brand || '', series: o.series || '', w: mm ? mm[0] : 0, d: mm ? (dm.round ? mm[0] : mm[1] || 0) : 0, h: mm ? (dm.round ? mm[1] || 0 : mm[2] || 0) : 0, round: !!(dm && dm.round),
        color: cname, hex: hx, mat: o.mat || '', price, unit: 'vnt.', range: '', src: shop, date, status: checked ? 'Patikrinta' : 'Orientacinė', note: '', url, type: type.id, sku: o.sku || '',
        lm: num(o.lm) || 0, K: num(o.K) || 0, W: num(o.W) || 0, ip: o.ip || '',
      });
    }));
    return { rows };
  };

  /* ================= Tikros prekės ================= */
  const fixDims = (t, r) => {
    // matmenys cm; trūkstami – iš tipo
    const D = t.dims;
    const w = r.w ? r.w / 10 : D[0], d = r.d ? r.d / 10 : D[1], h = r.h ? r.h / 10 : D[2];
    return [r1(w), r1(Math.max(1, d)), r1(Math.max(1, h))];
  };
  /** Tikros prekės 3D parametrai iš pavadinimo ir medžiagos (kojos, porankiai, durelės, gaubtas ir pan.). Tik spėjimas pagal raktažodžius – ne duomenų išgalvojimas. */
  /** Kainos lygis tikrai prekei: iš stulpelio „vaizdas“ (tipas/stilius/lygis) arba pagal kainą tipo viduje (apatinė trečdalis – pigus, viršutinė – premium); skaičiuojama tingiai. */
  const TERT = {};
  IK.realTier = (def) => {
    const ik = def && def.ik;
    if (!ik || !ik.real) return null;
    if (ik._tier !== undefined) return ik._tier;
    const base = def.kat && def.kat.base;
    if (!(base > 0)) return null;
    let T3 = TERT[ik.type];
    if (!T3) {
      const pr = Object.values(F).filter((d) => d.ik && d.ik.real && d.ik.type === ik.type && d.kat && d.kat.base > 0).map((d) => d.kat.base).sort((a, b) => a - b);
      T3 = TERT[ik.type] = pr.length < 6 ? [0, Infinity] : [pr[Math.floor(pr.length / 3)], pr[Math.floor((pr.length * 2) / 3)]];
    }
    return (ik._tier = base <= T3[0] ? 'eco' : base >= T3[1] ? 'prem' : 'mid');
  };
  IK.guessParams = (t, r) => {
    const n = norm([r.name, r.mat, r.sub].join(' '));
    // stulpelis „vaizdas“ = tipas/stilius[/lygis]: 3D išvaizda kaip to parametrinio stiliaus (pvz., sofa/modern/prem)
    const vm = /^([a-z0-9-]+)\/([a-z0-9]+)(?:\/(eco|mid|prem))?$/i.exec(String(r.vis || '').trim());
    const vst = vm && vm[1] === t.id ? (t.styles || []).find((x) => x[0] === vm[2]) : null;
    const p = Object.assign({}, (vst || t.styles[0] || [0, 0, {}])[2]);
    const tm = /\/(eco|mid|prem)$/i.exec(String(r.vis || '')); if (tm) p.tier = tm[1].toLowerCase();
    const has = (re) => re.test(n);
    switch (t.model) {
      case 'ikSofa': p.legs = has(/metal|plien/) ? 'metal' : has(/medien|azuol|berz/) ? 'wood' : p.legs; if (has(/gulimuoju|chaise|su gulim/)) p.chaise = 1; if (has(/kampin|l formos/)) p.corner = 1; break;
      case 'ikTable': if (has(/apval|ø|round/) || r.round) p.shape = 'round'; if (has(/oval/)) p.shape = 'oval'; if (has(/stikl/)) p.top = 'glass'; if (has(/marmur/)) p.top = 'marble'; if (has(/metal|plien/) && !has(/medien|azuol/)) p.legs = 'metal4'; if (has(/stalci/)) p.drawers = 1; break;
      case 'ikChair': if (has(/baro|aukšta|auksta/) || (r.h && r.h > 900 && t.id === 'stool')) p.bar = 1; if (has(/odin|audin|minkst|veliur/)) p.seat = 'upholstered'; if (has(/pint|rotang/)) p.back = 'rattan'; if (has(/poranki/)) p.arms = 1; if (has(/metal|plien/) && !has(/medien/)) p.legs = 'metal'; break;
      case 'ikBed': if (has(/minksta galvug|minkstu galvug|audin/)) p.head = 'upholstered'; if (has(/metal/)) { p.head = 'metal'; p.base = 'metal'; } if (has(/dezem|talpykl|stalci/)) p.base = 'storage'; if (has(/dviauk|dviaukst/)) p.bunk = 1; break;
      case 'ikCabinet': { const w = (r.w || t.dims[0] * 10) / 10; const d = n.match(/(\d+)\s*(?:durel|durys|dureliu)/); const dr = n.match(/(\d+)\s*(?:stalci)/); if (d) p.doors = +d[1]; if (dr) { p.drawers = +dr[1]; if (!d) p.doors = 0; } if (has(/stumdom/)) { p.door = 'slide'; p.doors = Math.max(2, Math.round(w / 100)); } if (has(/stikl/)) p.door = 'glass'; if (has(/veidrod/)) p.door = 'mirror'; if (!d && !dr && !has(/atvir/)) p.doors = p.doors != null ? p.doors : Math.max(1, Math.round(w / 50)); break; }
      case 'ikShelf': { const s = n.match(/(\d+)\s*lentyn/); if (s) p.shelves = +s[1]; if (has(/laiptel|ladder/)) p.kind = 'ladder'; break; }
      case 'ikBasin': p.style = has(/ant kojos|kolon|pedestal/) ? 'pedestal' : has(/dubuo|dubens|ant stalo|virs stalvirsio|vessel/) ? 'vessel' : has(/siaur|kampin/) ? 'counter' : has(/kabinam|pakabin|sienin/) ? 'hung' : 'pedestal'; break;
      case 'ikToilet': p.style = has(/kabinam|pakabin|potinkin/) ? 'wall' : has(/prie sienos|back to wall|btw/) ? 'btw' : 'floor'; break;
      case 'ikMirror': if (has(/apval|round/) || r.round) p.shape = 'round'; else if (has(/arkos|arch/)) p.shape = 'arch'; else if (has(/ovalu/)) p.shape = 'oval'; break;
      case 'ikPendant': p.shape = has(/rutul|globe|burbul/) ? 'globe' : has(/kugi|cone/) ? 'cone' : has(/cilindr|vamzd/) ? 'cylinder' : has(/pint|rotang|bambuk/) ? 'basket' : has(/lekst|bowl/) ? 'bowl' : has(/varpel|bell/) ? 'bell' : has(/lini/) ? 'linear' : p.shape; break;
      case 'ikCeilingLight': p.shape = has(/kvadrat/) ? 'square' : has(/panel/) ? 'panel' : has(/bugn|drum|audin|gaubt/) ? 'drum' : has(/kupol|dome/) ? 'dome' : has(/spot|3 spot|keli spot/) ? 'cluster' : 'disc'; break;
      case 'ikWallLight': p.shape = has(/lankst|swing|reguliuoj|arm/) ? 'arm' : has(/audin|gaubt|shade/) ? 'shade' : has(/cilindr/) ? 'cyl' : has(/rutul|pusrut|half/) ? 'half' : has(/zibint|lantern/) ? 'lantern' : p.shape; break;
      case 'ikFloorLamp': p.shape = has(/lank|arc/) ? 'arc' : has(/trikoj|tripod/) ? 'tripod' : has(/skaitym|reading|lanksc/) ? 'reading' : has(/aukst|uplight|torser/) && has(/led|aukstyn/) ? 'torch' : p.shape; break;
      case 'ikTableLamp': p.shape = has(/darbo|desk|lanksc|reguliuoj/) ? 'desk' : has(/rutul|globe/) ? 'globe' : has(/keramik/) ? 'ceramic' : has(/gryb/) ? 'mushroom' : has(/kugi/) ? 'cone' : p.shape; break;
      case 'ikRug': if (r.round || has(/apval/)) p.round = 1; p.pattern = has(/dryzu|stripe/) ? 'stripe' : has(/ilgo|shag|ilgapluost/) ? 'shag' : has(/apvad|border/) ? 'border' : 'plain'; break;
      case 'ikCurtain': p.kind = has(/zaliuz|venetian|horizont/) ? 'venetian' : has(/rulon|roller|ritin/) ? 'roller' : has(/plisuot|pleat/) ? 'pleat' : has(/nepralei|blackout|uztamsin/) ? 'blackout' : has(/permat|tiul|sheer/) ? 'sheer' : 'linen'; break;
      case 'ikArt': p.motif = has(/peizaz|land/) ? 'land' : has(/botan|lapai|augal|gele/) ? 'leaves' : has(/aprskrit|apvali|circle/) ? 'circles' : has(/lini|dryz/) ? 'lines' : has(/arkos|arch/) ? 'arches' : 'blocks'; break;
      case 'ikPlant': p.kind = has(/monster/) ? 'monstera' : has(/sansev|snake|anyz/) ? 'snake' : has(/palm/) ? 'palm' : has(/kaktus/) ? 'cactus' : has(/alyv|olive/) ? 'olive' : 'ficus'; break;
      default: break;
    }
    return p;
  };
  const baseOf = (r) => {
    // šeimos pavadinimas: iki pirmos kablelio (pardavėjų pavadinimai „SERIJA Tipas, spalva…“); jei kablelio nėra – visas
    const i = r.name.indexOf(',');
    return (i > 0 ? r.name.slice(0, i) : r.name).trim();
  };
  const colorLabel = (r) => {
    const i = r.name.indexOf(',');
    const tail = i > 0 ? r.name.slice(i + 1).trim() : '';
    return cap(r.color || tail || 'Standartinė');
  };
  /** Ar eilutė – tikra prekė (šaltinis + data + kaina). */
  IK.isReal = (r) => !!(String(r.src || '').trim() && String(r.date || '').trim() && r.price > 0);

  IK.stats0 = { registered: 0, families: 0, skipped: 0 };
  /** Tikrų prekių registravimas: eilutės (iš IK.fromCSV ar duomenų failų) → N.ITEMS šeimos su kat.vars, N.PRICES, N.KAT.byId. */
  IK.register = (rows, opt) => {
    opt = opt || {};
    const K = N.KAT;
    const groups = new Map();
    let skipped = 0;
    rows.forEach((r) => {
      if (!r || !r.id || !(r.price > 0)) { skipped++; return; }
      if (P[r.id] && !opt.replace) { skipped++; return; }
      const t = T[r.type] || IK.typeOf([r.sub, r.name].join(' '));
      if (!t || !IK.READY.has(t.model)) { skipped++; return; }
      r.type = t.id;
      if (t.minW && r.w && r.w / 10 < t.minW) { skipped++; return; } // per mažas šio tipo gaminiui – greičiausiai priedas (kojelės, lentynėlė)
      const key = [t.id, r.brand, baseOf(r), r.w + 'x' + r.d + 'x' + r.h].join('|');
      if (!groups.has(key)) groups.set(key, { t, rows: [] });
      groups.get(key).rows.push(r);
    });
    let fam = 0;
    groups.forEach(({ t, rows: vs }, key) => {
      const r0 = vs[0];
      const id = F[r0.id] ? 'ikp-' + r0.id : r0.id;
      const [w, d, h0] = fixDims(t, r0);
      let h = h0;
      if (t.id === 'l-pendant' && r0.h && r0.h < 700) h = r1(r0.h / 10 + 50); // gaubto aukštis + pakabos ilgis
      const hexes = [], used = new Set();
      vs.forEach((r) => { // vienodos spalvos variantai (skirtinga kaina / artikulas) išskiriami nepastebimu atspalvio poslinkiu – spalva yra variantų raktas
        let hx = r.hex || (PAL[PAL_OF[t.model]] || [])[0] && PAL[PAL_OF[t.model]][0][0] || '#cccccc', n = parseInt(hx.slice(1), 16);
        while (used.has(hx)) { n = (n & 0xffff00) | (((n & 255) + 1) & 255); hx = '#' + n.toString(16).padStart(6, '0'); }
        used.add(hx); hexes.push(hx);
      });
      const def = {
        id, mult: 1, colors: vs.map((r, i) => [hexes[i], colorLabel(r)]), sockets: t.sockets || 0,
        name: (r0.brand && !new RegExp('^' + r0.brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(baseOf(r0)) ? r0.brand + ' ' : '') + baseOf(r0), grp: (r0.cat === 'Dekoras' && t.grp !== 'Dekoras') || (t.grp === 'Šviestuvai') ? t.grp : r0.cat || t.grp, sub: t.sub, w, d, h,
        model: t.model, sym: t.sym, price: r0.id, kw: norm([r0.brand, r0.series, r0.name, r0.mat, t.lt, t.sub].join(' ')) + ' ikreal ' + vs.map((r) => r.id).join(' '),
        ik: { type: t.id, p: IK.guessParams(t, r0), real: true, brand: r0.brand || '', series: r0.series || '' },
      };
      ['wall', 'ceiling', 'outdoor', 'z', 'perM', 'light', 'seats'].forEach((k) => { if (t[k] !== undefined) def[k] = t[k]; });
      if (t.lamp) def.lamp = Object.assign({}, t.lamp, r0.lm ? { lm: r0.lm } : {}, r0.K ? { K: r0.K } : {}, r0.W ? { W: r0.W } : {}, r0.ip ? { ip: r0.ip } : {});
      def.kat = { base: r0.price, vars: vs.map((r, i) => ({ id: r.id, hex: hexes[i], color: colorLabel(r), price: r.price, url: r.url || '', mat: r.mat || '' })) };
      def.kat.vars.forEach((v, i) => (v.real = IK.isReal(vs[i])));
      def.real = def.kat.vars.some((v) => v.real);
      def.productKind = def.real ? 'product' : 'generic';
      F[id] = def;
      vs.forEach((r) => {
        P[r.id] = { m: r.price, d: 0, h: 0, u: t.perM ? 'm' : 'vnt', name: r.name, src: 'kat', checked: r.status === 'Patikrinta', status: r.status, source: r.src, date: r.date, range: r.range || '', kat: r.price, katUnit: r.unit || 'vnt.' };
        if (K) { K.rows.push(r); K.byId[r.id] = r; K.map[r.id] = { kind: 'item', ref: id }; }
        IK.stats0.registered++;
      });
      fam++;
    });
    IK.stats0.families += fam; IK.stats0.skipped += skipped;
    if (N.catalogEntries && N.catalogEntries.reset) N.catalogEntries.reset();
    return { families: fam, rows: rows.length - skipped, skipped };
  };

  /** Duomenų failų (ik-data-*.js) kraunimas: window.IK_DATA = [{ cols, rows }]. */
  IK.loadShards = () => {
    const S = window.IK_DATA;
    if (!Array.isArray(S) || IK._shardsDone === S.length) return 0;
    let n = 0;
    S.slice(IK._shardsDone || 0).forEach((sh) => {
      const rows = sh.rows.map((a) => { const o = {}; sh.cols.forEach((k, i) => { if (a[i] != null && a[i] !== '') o[k] = a[i]; }); o.unit = o.unit || 'vnt.'; return o; });
      n += IK.register(rows).rows;
    });
    IK._shardsDone = S.length;
    return n;
  };

  /* ================= Schema: kategorija → subkategorija → šeima → variantai ================= */
  IK.tree = () => {
    const out = {};
    Object.values(F).forEach((it) => {
      if (!it.ik || it.hidden) return;
      const g = (out[it.grp] = out[it.grp] || {});
      const s = (g[it.sub || 'Kita'] = g[it.sub || 'Kita'] || []);
      const vars = it.kat ? it.kat.vars.map((v) => ({ id: v.id, color: v.color, hex: v.hex, price: v.price, real: !!(IK.isReal(N.KAT.byId[v.id] || {})) }))
        : (it.colors || []).map((c) => ({ id: it.id + '#' + c[0], color: c[1], hex: c[0], price: null, real: false }));
      s.push({ id: it.id, name: it.name, type: it.ik.type, real: !!it.ik.real, w: it.w, d: it.d, h: it.h, variants: vars, sizes: it.sizes ? it.sizes.length : 0 });
    });
    return out;
  };
  IK.stats = () => {
    const items = Object.values(F).filter((it) => it.ik);
    const real = items.filter((it) => it.ik.real), gen = items.filter((it) => it.ik.generic);
    const byGrp = {};
    items.forEach((it) => { byGrp[it.grp] = byGrp[it.grp] || { families: 0, real: 0, variants: 0 }; const b = byGrp[it.grp]; b.families++; if (it.ik.real) b.real++; b.variants += it.kat ? it.kat.vars.length : (it.colors ? it.colors.length : 1) * (it.sizes ? it.sizes.length : 1); });
    return { families: items.length, realFamilies: real.length, genericFamilies: gen.length, realRows: real.reduce((s, it) => s + it.kat.vars.length, 0), skipped: IK.stats0.skipped, byGrp };
  };

  /* ================= Keitimas iš daikto skydelio (P prijungia prie dukart paspaudus atsidarančio skydelio) =================
     N.IK.swapCandidates(it, opt) – siūlymai to paties tipo daiktui: [{ key, cat, color?, size?, name, w, d, h, price, delta, real, same }]
        (delta = kaina − dabartinė kaina; same – tas pats gaminys kita spalva / dydis); rikiuojama pagal artimiausią matmenų atitiktį.
     N.IK.swapPatch(it, cand) – laukai, kuriuos reikia priskirti plano daiktui (cat, color, size, w, d, h; vieta, posūkis, aukštis z ir kambarys išlieka).
     N.IK.swap(it, cand) – pritaiko pataisą (grąžina senų reikšmių kopiją atšaukimui). Pakeitimo istoriją ir perpiešimą daro skydelis. */
  const typeKey = (def) => (def && def.ik && def.ik.type) || (def ? (def.grp || '') + '|' + (def.sym || '') + '|' + (def.model || '') : '');
  IK.swapClass = (it) => { const d = F[it.cat]; return d ? typeKey(d) : ''; };
  IK.swapCandidates = (it, opt) => {
    opt = opt || {};
    const cur = F[it.cat];
    if (!cur) return [];
    const key = typeKey(cur), dm = N.itemDims ? N.itemDims(it) : { w: cur.w, d: cur.d, h: cur.h };
    const curPrice = N.catalogQuote ? N.catalogQuote(it.cat, { color: it.color, size: it.size, w: it.w, d: it.d, h: it.h }) : 0;
    const out = [];
    const E = N.catalogEntries();
    for (const e of E) {
      const def = F[e.cat];
      if (!def || def.hidden || typeKey(def) !== key) continue;
      if (e.cat === it.cat && !e.color && !e.size) continue;
      const w = e.w || def.w, d = e.d || def.d, h = e.h || def.h;
      const dist = Math.abs(Math.log(w / dm.w)) + 0.6 * Math.abs(Math.log(d / dm.d)) + (it.cat === e.cat ? -0.3 : 0);
      if (opt.maxDist != null && dist > opt.maxDist) continue;
      const kv = def.kat && def.kat.vars && e.kat ? def.kat.vars.find((v) => v.id === e.kat) : null;
      out.push({ key: e.key, cat: e.cat, color: e.color || '', size: e.size || '', kat: e.kat || '', name: e.name, w, d, h, price: e.price, delta: Math.round((e.price - curPrice) * 100) / 100, real: !!e.real, same: e.cat === it.cat, dist,
        mat: (kv && kv.mat) || '', brand: (def.ik && def.ik.brand) || '', colorName: (def.colors && (def.colors.find((c) => c[0] === e.color) || [])[1]) || '', kw: def.kw || '' });
    }
    out.sort((a, b) => a.dist - b.dist || a.price - b.price);
    return out.slice(0, opt.limit || 60);
  };
  IK.swapPatch = (it, cand) => {
    const def = F[cand.cat] || {};
    const patch = { cat: cand.cat, color: cand.color || (def.colors && def.colors[0][0]) || undefined, size: cand.size || undefined, w: cand.size ? cand.w : undefined, d: cand.size ? cand.d : undefined, h: cand.size && cand.h !== def.h ? cand.h : undefined };
    return patch;
  };
  IK.swap = (it, cand) => {
    const patch = IK.swapPatch(it, cand), old = {};
    ['cat', 'color', 'size', 'w', 'd', 'h'].forEach((k) => { old[k] = it[k]; if (patch[k] === undefined) delete it[k]; else it[k] = patch[k]; });
    if (N.Core && N.Core.derive && N.Core.derive.invalidate && N.App && N.App.p) N.Core.derive.invalidate(N.App.p);
    return old;
  };
  /** Šviestuvo šviesos duomenys 3D šviesoms (e-view.js): { kind, lm, K, W, beam, power, color } arba null, jei daiktas – ne šviestuvas. */
  IK.lampOf = (it) => {
    const def = F[it.cat];
    if (!def || !def.lamp) return null;
    const L = def.lamp, v = def.kat && def.kat.vars ? def.kat.vars[0] : null, hexK = (K) => { const t = Math.max(1000, Math.min(12000, K || 3000)) / 100, cl = (x) => Math.max(0, Math.min(255, Math.round(x))); const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592), g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492), b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307; return '#' + [cl(r), cl(g), cl(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); };
    return { kind: L.kind, lm: L.lm, K: L.K, W: L.W || Math.round(L.lm / 90), beam: L.beam || 120, power: Math.max(0.6, Math.round((L.lm / 300) * 10) / 10), color: hexK(L.K), ip: L.ip || '', variant: v && v.id };
  };

  /* ---------- paleidimas ---------- */
  IK.registerGeneric();
  IK.loadShards();
})();
