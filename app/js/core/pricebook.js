/* ARCHITEKTURA-v2 E1 (agentas S2). Vienas kainynas.
   N.Core.PriceBook.get(code) → {code, m, d, h, u, name, src, from, checked} arba null.
   Šaltinių eilė (kaip jie sujungiami į N.PRICES): PRICES (prices.js numatytosios, src 'est') → SHEET (kainų lentelė prices-sheet.js,
   src 'sheet') → KAT (baldų / medžiagų katalogas kat-data.js, kodai „KAT-…“); statybininko savi įkainiai (pro.js) – src 'own'.
   from: 'KAT' | 'SHEET' | 'PRICES' | 'OWN' – iš kur kaina; PriceBook.missing(code, name) – trūkstamos kainos eilutė (src 'missing', 0 €). N.PRICES_REV didinamas, kai kainos keičiamos vietoje (pro.js apply).
   N.Core.PriceBook.unit(code, mult) → {m, d, h, t} – vieneto kaina su daugikliu (N.unitPrice – plonas apvalkalas).
   Rinkos +10 % (MARKET) taikoma čia (get, unit) – viena vieta; tiesiogiai N.PRICES skaitantys UI rodo lapo kainą.
   Kraunamas prieš model.js; N.PRICES skaitomas kvietimo metu. */
(function () {
  const N = (window.N = window.N || {});
  const C = (N.Core = N.Core || {});
  /* Savininko sprendimas 2026-12-20: „statybose niekada nespės ir netilps į kainą“ – KIEKVIENA kaina ir trukmė = rinkos vertė + 10 %
     (įsiūta į skaičiavimą, ne atskira eilutė; jokio kito atskiro rezervo). price – kainų lapo / katalogo / įvertinimo kainos (savi statybininko
     įkainiai, src 'own', – ne); dur – darbų trukmės (schedule.js prepare). Keičiama tik testuose (1 = grynoji rinkos vertė). */
  const MARKET = { price: 1.1, dur: 1.1, label: 'rinka +10 %' };
  const mkOf = (pr) => (pr.src === 'own' ? 1 : MARKET.price);
  const fromOf = (code, pr) => (pr.src === 'own' ? 'OWN' : /^KAT-/.test(code) ? 'KAT' : pr.src === 'sheet' ? 'SHEET' : 'PRICES');
  const get = (code) => {
    const pr = code && N.PRICES && N.PRICES[code];
    if (!pr) return null;
    const k = mkOf(pr); return { code, m: (pr.m || 0) * k, d: (pr.d || 0) * k, h: pr.h || 0, u: pr.u, name: pr.name, src: pr.src || 'est', from: fromOf(code, pr), checked: !!pr.checked };
  };
  const unit = (code, mult = 1) => {
    const pr = code && N.PRICES && N.PRICES[code];
    if (!pr) return { m: 0, d: 0, h: 0, t: 0 };
    const k = mkOf(pr); return { m: pr.m * mult * k, d: pr.d * mult * k, h: pr.h, t: (pr.m + pr.d) * mult * k };
  };
  /** Trūkstama kaina: eilutė su kiekiu ir 0 €, src 'missing' – sąmata niekada tyliai neišmeta elemento. */
  const missing = (code, name) => ({ code: code || 'BE-KODO', m: 0, d: 0, h: 0, u: '', name: name || code || 'Be kainos kodo', src: 'missing', from: 'MISSING', checked: false });
  // kodas su kainos lygio priesaga (E | O | P pagal p.ui.quality), jei toks kodas yra kainyne; kitaip – atsarginis kodas (K, 2026-12-21)
  const lvCode = (p, code, fb) => { const c = code + '-' + lvOf(p); return get(c) ? c : (fb || code); };
  C.PriceBook = { get, unit, missing, market: MARKET, lvCode };

  /* ---------- 2026-12-21 (savininkas): lauko elementai įkainojami komponentais ir pagal kokybės lygį ----------
     N.Core.KItems.lines(p, it) → null (daiktas nepaprastas – kaip buvo) | sąmatos eilutės: baseinas (sk-baseinas: korpusas pagal m² vandens paviršiaus + gylio priedas + begalybės kraštas +
     filtravimas + šildymo siurblys + uždanga + kasimas), kubilas (sk-kubilas, hot-tub), pergolė (m²), skėtis, sodo šviestuvas. Kodai POOL-*, NAM-PER-01, LAU-* turi -E / -O / -P galūnes:
     lygis – N.Levels.mode(p) (Ekonomiškai / Optimaliai / Premium; „Rinksiuosi pats“ ir nenustatyta = Optimaliai). Įjungus / išjungus daiktą (pridėjus / ištrynus iš p.items) sąmata keičiasi
     lygiai šių eilučių suma. Eilutės žymimos kaina „preliminari“ (src est) – žr. N.PriceUnc. Failų, kuriuos tvarko Aplinka / Apdaila, nekeičiame – tik skaitome daikto cat, w, d, color, depth. */
  const SUF = { eco: 'E', opt: 'O', prem: 'P' };
  // kainos lygis: p.ui.quality (eco / opt / prem); „rinksiuosi pats“ (own) po pasirinkto lygio išlaiko paskutinį (p.ui.qlast) – kaina nesikeičia (K, 2026-12-21)
  const qOf = (p) => { const u = p && p.ui; if (!u) return ''; return u.quality === 'own' && SUF[u.qlast] ? u.qlast : u.quality || ''; };
  const lvOf = (p) => SUF[qOf(p)] || 'O';
  const nfm = (v) => (N.fmtN ? N.fmtN(v, 2) : String(Math.round(v * 100) / 100));
  const dimsOf = (it, c) => (N.itemDims ? N.itemDims(it) : { w: it.w || c.w, d: it.d || c.d });
  const isInfinity = (it, c) => {
    if (it.infinity === true) return true;
    const col = (c.colors || []).find((x) => x[0] === String(it.color || '').toLowerCase());
    return !!(col && /begal/i.test(col[1] || ''));
  };
  function row(p, it, stage, code, qty, name, f) {
    const id = /^(POOL|LAU|NAM|KIE|EPO|ARCH)-/.test(code) && !/-[EOP]$/.test(code) ? code + '-' + lvOf(p) : code;
    const pr = get(id);
    if (!(qty > 0) || !pr) return null;
    return { stage, id, qty, mult: 1, name, level: it.level, unit: pr.u, b: { f, el: [{ k: 'item', id: it.id }] }, m: pr.m * qty, d: pr.d * qty, t: (pr.m + pr.d) * qty, h: pr.h * qty, src: pr.src };
  }
  const MAP1 = { parasol: ['LAU-SKE-01', 'Skėtis nuo saulės'], 'solar-lamp': ['LAU-LSV-01', 'Sodo šviestuvas'] };
  // [kodas, matas: 'a' – m² (w × d × koef.), 'n' – vnt. (kiekis), 'u' – 1 kompl.]
  const MAP2 = { 'sk-japonu-sodas': ['NAM-JAP-01', 'a'], 'sk-gelynas': ['NAM-GEL-01', 'a'], 'sk-zoles': ['NAM-ZOL-01', 'a'], 'sk-fontanas': ['NAM-FON-01', 'u'], 'sk-tvenkinys': ['NAM-TVE-01', 'a', 0, 0.8],
    'sk-krepsinis': ['NAM-SPA-02', 'u'], 'sk-tenisas': ['NAM-SPA-03', 'u'], 'sk-treniruokliai': ['NAM-SPA-04', 'u'], 'sk-sandeliukas': ['NAM-SAN-01', 'u'], 'sk-kompostine': ['NAM-KOM-01', 'u'],
    'sk-lysves': ['NAM-LYS-01', 'a'], 'sk-vistide': ['NAM-VIS-01', 'u'], 'sk-voljeras': ['NAM-VOL-01', 'a'], 'sk-aviliai': ['NAM-AVI-01', 'n', 3], 'sk-malkine': ['NAM-MAL-01', 'u'], 'sk-greznys': ['NAM-GRE-01', 'u'],
    'sk-valymas': ['NAM-NUO-01', 'u'], 'sk-laistymas': ['NAM-LIE-01', 'u'], 'sk-sildoma-danga': ['NAM-SNI-01', 'a'], 'sk-tvartas': ['NAM-UKI-01', 'a'], 'sk-darzine': ['NAM-UKI-02', 'a'], 'sk-garazas': ['NAM-UKI-03', 'a'],
    'sk-sodo-sviestuvai': ['LAU-LSV-01', 'n', 4] };
  const KItems = {
    lines(p, it) {
      const c = N.ITEMS && N.ITEMS[it.cat];
      if (!c) return null;
      const dm = dimsOf(it, c), A = (dm.w * dm.d) / 1e4, nm = (N.itemName ? N.itemName(it) : c.name), L = 'landscape', out = [];
      if (it.cat === 'sk-baseinas') {
        /* Aplinkos modelis (parts3d/i-sklypas-vanduo2.js): w × d – visa aikštelė; aplink – apvadas A (0,5–1,0 m = 0,14 × min(w, d)) ir akmens kraštas 0,3 m, vanduo viduje.
           Variantas: formos stilius v[3] (0 stačiakampis, 1 apvalus, 2 begalybės, 3 natūralus) ir aikštelės tipas (indeksas % 3: 0 trinkelės, 1 keramika 60×60, 2 terasinė lenta). */
        const SKD = N.SkDaiktai, v = SKD && SKD.variantOf ? SKD.variantOf('sk-baseinas', it.color) : [null, it.color, null, 0], st = v[3] || 0, vi = SKD && SKD.VAR && SKD.VAR['sk-baseinas'] ? Math.max(0, SKD.VAR['sk-baseinas'].indexOf(v)) : 0, apI = SKD && SKD.APRONS && it.apron != null ? SKD.APRONS.findIndex((x) => x.id === it.apron) : -1, apT = apI >= 0 ? apI : vi % 3; // item.apron (Aplinka: pave / ceramic / deck) viršija varianto numatytąją aikštelę
        const w = dm.w / 100, d = dm.d / 100, ap = Math.max(0.5, Math.min(1.0, 0.14 * Math.min(w, d))), ix = Math.max(0.3, w / 2 - ap - 0.3), iz = Math.max(0.3, d / 2 - ap - 0.3);
        const water = st === 1 ? Math.PI * Math.min(ix, iz) ** 2 : st === 3 ? 4 * ix * iz * 0.9 : 4 * ix * iz, apron = Math.max(0, w * d - (w - 2 * ap) * (d - 2 * ap));
        const dRaw = +it.depth > 0 ? +it.depth : 135, depth = Math.max(0.9, Math.min(2.5, dRaw < 10 ? dRaw : dRaw / 100)), wDepth = depth - 0.12, inf = st === 2 || it.infinity === true, extra = Math.max(0, (wDepth - 1.5) / 0.1), // Aplinka (2026-12-21): item.depth – cm (90–250, numatytasis 135), vandens gylis = depth − 12 cm; kraštas žemės lygyje (įleistas baseinas)
           shape = ['stačiakampis', 'apvalus', 'begalybės', 'natūralus'][st];
        out.push(row(p, it, L, 'POOL-01', water, nm + ' – korpusas ir danga', `${shape} baseinas: vandens paviršius ${nfm(water)} m² (aikštelė ${nfm(w)} × ${nfm(d)} m, apvadas ${nfm(ap)} m)`));
        if (extra > 0) out.push(row(p, it, L, 'POOL-10', water * extra, nm + ' – gylio priedas', `vandens gylis ${nfm(wDepth)} m (virš 1,5 m: ${nfm(extra)} × 0,1 m) × ${nfm(water)} m²`));
        if (inf) out.push(row(p, it, L, 'POOL-02', water, nm + ' – begalybės kraštas', `begalybės kraštas, ${nfm(water)} m²`));
        out.push(row(p, it, L, 'POOL-11', water, nm + ' – filtravimas', `${nfm(water)} m² paviršiaus`));
        out.push(row(p, it, L, 'POOL-12', 1, nm + ' – šildymo siurblys', '1 kompl.'));
        out.push(row(p, it, L, 'POOL-13', water, nm + ' – uždanga', `${nfm(water)} m²`));
        out.push(row(p, it, L, ['KIE-01', 'KIE-02', 'KIE-03'][apT], apron, nm + ' – aikštelė aplink (' + ['trinkelės', 'keraminės plytelės', 'terasinė lenta'][apT] + ')', `aikštelė ${nfm(w)} × ${nfm(d)} m − (${nfm(w - 2 * ap)} × ${nfm(d - 2 * ap)} m) = ${nfm(apron)} m² su pagrindu`));
        out.push(row(p, it, L, 'LAU-GUL-01', 2, nm + ' – gultai', '2 vnt. (kaip 3D modelyje)'), row(p, it, L, 'LAU-SKE-01', 1, nm + ' – skėtis', '1 vnt. (kaip 3D modelyje)'));
        const vol = water * (depth + 0.3), ex = get('APL-ZEM-01');
        if (ex) out.push({ stage: L, id: 'APL-ZEM-01', qty: vol, mult: 1, name: nm + ' – kasimas ir išvežimas', level: it.level, unit: 'm³', b: { f: `vandens paviršius ${nfm(water)} m² × (įleidimo gylis ${nfm(depth)} + 0,3 m pagrindo) = ${nfm(vol)} m³ (baseinas įleistas į gruntą, kraštas žemės lygyje)`, el: [{ k: 'item', id: it.id }] }, m: ex.m * vol, d: ex.d * vol, t: (ex.m + ex.d) * vol, h: ex.h * vol, src: ex.src });
        return out.filter(Boolean);
      }
      if (it.cat === 'sk-kubilas' || it.cat === 'hot-tub') {
        out.push(row(p, it, L, 'POOL-03', A, nm + ' – kubilas', `vandens paviršius ${nfm(A)} m²`), row(p, it, L, 'POOL-14', 1, nm + ' – filtras', '1 kompl.'), row(p, it, L, 'POOL-15', 1, nm + ' – šildymas', '1 kompl.'), row(p, it, L, 'POOL-16', 1, nm + ' – dangtis', '1 vnt.'));
        return out.filter(Boolean);
      }
      if (it.cat === 'sk-pergola') { const r = row(p, it, L, 'NAM-PER-01', A, nm, `${nfm(dm.w / 100)} × ${nfm(dm.d / 100)} m = ${nfm(A)} m²`); return r ? [r] : null; }
      const sfx = c.price && /^((?:LAU|NAM|POOL|KIE|EPO|ARCH)-.+)-[EOP]$/.exec(c.price), gl = !!SUF[qOf(p)]; // Aplinkos daiktai su fiksuotu lygiu (-O, -E, -P): visuotinis lygio jungiklis juos perrašo, „rinksiuosi pats“ – lieka daikto lygis
      const cp = sfx && gl ? sfx[1] : c.price;
      if (cp && /^(LAU|NAM|POOL|KIE|EPO|ARCH)-/.test(cp) && (sfx ? true : !/-[EOP]$/.test(cp))) {
        const q = c.perM2 ? A : c.perM ? dm.w / 100 : 1, r = row(p, it, c.outdoor ? L : 'furniture', cp, q, nm, c.perM2 ? `${nfm(dm.w / 100)} × ${nfm(dm.d / 100)} m = ${nfm(A)} m²` : c.perM ? `ilgis ${nfm(dm.w / 100)} m` : '1 vnt.');
        return r ? [r] : null;
      }
      const m2 = MAP2[it.cat]; // Aplinkos sodo / kiemo daiktai (be savo K kodo kataloge, kaina APL-44 × daugiklis): NAM-* kodai, 3 lygiai
      if (m2) { const q = m2[1] === 'a' ? A * (m2[3] || 1) : m2[1] === 'n' ? m2[2] : 1, qt = m2[1] === 'a' ? `${nfm(dm.w / 100)} × ${nfm(dm.d / 100)} m${m2[3] ? ' × ' + nfm(m2[3]) : ''} = ${nfm(q)} m²` : m2[1] === 'n' ? q + ' vnt. (prielaida)' : '1 vnt.', r = row(p, it, L, m2[0], q, nm, qt); if (r) return [r]; }
      if (MAP1[it.cat]) { const r = row(p, it, L, MAP1[it.cat][0], 1, nm || MAP1[it.cat][1], '1 vnt.'); return r ? [r] : null; }
      return null;
    },
  };
  /** Kainų intervalas kainyno kodui (3 lygiai): nuo Ekonomiškai iki Premium, tikėtina – Optimaliai; preliminari (est). Variantų katalogui: kiekvienas variantas gali rodyti „nuo X iki Y €/vnt.“. */
  KItems.range = (code, mult = 1) => { const t3 = ['E', 'O', 'P'].map((x) => get(code + '-' + x)); if (t3.some((x) => !x)) return null; const v = t3.map((x) => (x.m + x.d) * mult); return { lo: v[0], mid: v[1], hi: v[2], unit: t3[1].u, prelim: t3.every((x) => x.src === 'est'), codes: ['E', 'O', 'P'].map((x) => code + '-' + x) }; };
  /** Variantų katalogui (Variantai): kiemo dangų ir epoksido tipų kainų kodai – kiekvienam variantui rodyti `N.Core.KItems.range(kodas)` („nuo lo iki hi €/vnt., tikėtina mid“, preliminari). */
  KItems.MAP2 = MAP2;
  KItems.CODES = { kiemas: { trinkelės: 'KIE-01', keramika: 'KIE-02', 'terasinė lenta': 'KIE-03', žvyras: 'KIE-04' }, epoksidas: { 'vienspalvis / grafitas': 'EPO-01', dribsniai: 'EPO-02', metalizuotas: 'EPO-03' }, 'lauko daiktai': { gultas: 'LAU-GUL-01', skėtis: 'LAU-SKE-01', šviestuvas: 'LAU-LSV-01', pavėsinė: 'LAU-PAV-01' } };
  /* ---------- Sąmatos eilučių pavadinimų vertimas (K, 2026-12-21) ----------
     Pavadinimai sudaromi iš dalių („Dažai – smėlio – Koridorius“, „Gipso kartono lubos, baltos – Vonia“): N.tLine skaido ties „ – “, „: “, „, “, „; “, „(“, „)“, „ → “, „ + “,
     verčia kiekvieną dalį žodyne N.I18N.<kalba> (tiksliai arba su „#“ vietoj skaičių, arba su pakeista pirmos raidės didžiąja / mažąja) ir sujungia atgal. Be vertimo dalis lieka lietuviška. */
  const TL_RE = /( – |: |, |; |\(|\)| → | \+ )/, TL_NUM = /\d+(?:[.,]\d+)?/g, tlCache = {};
  const tlFlip = (x) => { const c = x[0]; return (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()) + x.slice(1); };
  const tlCase = (src, out) => { if (!out || !/[A-Za-zĄ-ž]/.test(src[0]) || (out.length > 1 && out[1] === out[1].toUpperCase() && /[A-Z]/.test(out[1]))) return out; const up = src[0] === src[0].toUpperCase(); return (up ? out[0].toUpperCase() : out[0].toLowerCase()) + out.slice(1); };
  const tlPart = (D, p) => {
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(p), core = m[2];
    if (!core || !/[A-Za-zĄ-ž]/.test(core)) return p;
    const nums = core.match(TL_NUM) || [], key = core.replace(TL_NUM, '#');
    let out = D[core] || D[key], viaFlip = false;
    if (!out) { out = D[tlFlip(core)] || D[tlFlip(key)]; viaFlip = !!out; }
    if (!out) return p;
    if (viaFlip) out = tlCase(core, out);
    let i = 0; if (nums.length && out.indexOf('#') >= 0) out = out.replace(/#/g, () => (i < nums.length ? nums[i++] : '#'));
    return m[1] + out + m[3];
  };
  N.tLine = (s) => {
    if (!s || N.LANG === 'lt' || typeof s !== 'string') return s;
    const D = (N.I18N && N.I18N[N.LANG]) || null; if (!D) return s;
    const ck = N.LANG + '|' + s; if (tlCache[ck] != null && tlCache[ck][0] === D) return tlCache[ck][1];
    let out = D[s]; if (!out) out = s.split(TL_RE).map((p, i) => (i % 2 ? p : tlPart(D, p))).join('');
    tlCache[ck] = [D, out]; return out;
  };
  C.KItems = KItems;
  /* ---------- Architektūros bruožai (Išorė: N.IsoreArch, stogo langai) – kainos iš ARCH-* kodų (3 lygiai, preliminari) ----------
     K, 2026-12-21. N.IsoreArch.lines(p) pakeičiamas šia versija (apgaubiama C.archWrap(p) iš estimate.js): pagrindinė dalis – ARCH-* kodas
     (medžiaga + darbas, intervalas E…P per KItems.range), papildomos dalys (danga, atramos) – esami kodai. Stogo langai (N.ROOF_WIN): price → ARCH-11 / ARCH-02 pagal lygį. */
  const nfa = (x, d) => (+x).toFixed(d == null ? 1 : d).replace('.', ',');
  const ARCH_FEATURES = { // 20 bruožų (docs/BAIGTA.md 25): kuo įkainojama (kodas) ir kas matuojama
    'erkeriai': ['ARCH-01', 'm² (išsikišusi dalis × aukštų sk.)'], 'stogo langai (dormer)': ['ARCH-02', 'vnt × plotis / 2 m'], 'balkonai': ['ARCH-03 + ARCH-04', 'm² plokštė + m turėklų'],
    'stogo terasa': ['ARCH-05 → STD-08 + STO-07', 'aikštelė m² ir turėklai m (membrana jau stogo kainoje)'], 'antresolė': ['ARCH-06', 'm²'], 'dvigubas aukštis': ['ARCH-07', 'm² priedas'],
    'kolonos / arkos': ['ARCH-08 / ARCH-09', 'vnt'], 'kampiniai / panoraminiai langai': ['ARCH-10', 'm² stiklo'], 'stoglangiai': ['ARCH-11', 'vnt × plotas / 0,92 m²'],
    'prieangis': ['ARCH-12', 'vnt × plotas / 4 m²'], 'pergolė': ['ARCH-13', 'm²'], 'stoginė': ['ARCH-14', 'm²'], 'mansardos nuolydžiai': ['STO-05 + ARCH-15', 'stogo tipo kaina; ARCH-15 – priedas už grindų m²'],
    'split-level': ['ARCH-16 → GRI-01 + LAI-02', 'pakelto lygio grindys ir pakopos (p-architektura)'], 'atriumas': ['ARCH-17', 'm²'], 'žiemos sodas': ['ARCH-18', 'm²'], 'liftas': ['ARCH-19', 'vnt'],
    'laiptai su pasukamomis pakopomis': ['ARCH-23', 'vnt'], 'sublokuotas namas': ['ARCH-24', 'm² bendros sienos'], 'apvalios / įstrižos sienos': ['ARCH-20', 'm² priedas']
  };
  const ArchPrice = {
    FEATURES: ARCH_FEATURES,
    lv: (p) => lvOf(p),
    /** Intervalas ARCH kodui, tinka skydeliams: {lo, mid, hi, unit, prelim}. */
    range: (code, qty, mult) => { const r = KItems.range(code, (qty == null ? 1 : qty) * (mult == null ? 1 : mult)); return r; },
    lines(p) {
      const IA = N.IsoreArch, out = [], lv = lvOf(p);
      if (!IA || !IA.list) return out;
      const cov = (N.MAT || {})[(p.roof || {}).cover] || null, covCode = cov && cov.price && get(cov.price) ? cov.price : 'STD-01', covMult = cov && cov.mult ? cov.mult : 1;
      IA.list(p).forEach((a) => {
        const T = IA.types[a.type], v = IA.variantOf ? IA.variantOf(a.type, a.variant) : null;
        if (!T || !v) return;
        const pr = v.p, A = (a.w * a.d) / 1e4, per = (a.w + 2 * a.d) / 100, H = (a.h || T.h) / 100, nm = (N.t ? N.t(T.name) : T.name) + ' – ' + (N.t ? N.t(v.name) : v.name);
        const push = (code, qty, unit, what, f, mult) => {
          const id = /^ARCH-/.test(code) ? code + '-' + lv : code;
          if (!get(id) || !(qty > 0.001)) return;
          const m = (mult || 1) * v.mult, b = { f: nm + ': ' + f + ' (prielaida – tikslinama)', el: [{ k: 'roof' }] }, w = nm + ' – ' + (N.t ? N.t(what) : what);
          out.push({ stage: 'roof', code: id, qty: +qty.toFixed(2), unit, basis: b, el: b.el, name: w, mult: m !== 1 ? +m.toFixed(3) : undefined, opts: { b, name: w, mult: m !== 1 ? +m.toFixed(3) : undefined } });
        };
        const Pm = (a.w + 2 * a.d) / 100, Hm = Math.min(H, 2.6), fl = pr.floors === 2 ? 2 : 1;
        switch (a.type) {
          case 'balcony':
            push('ARCH-03', A, 'm²', 'plokštė', `${nfa(a.w / 100)} × ${nfa(a.d / 100)} m`);
            push('STD-08', A, 'm²', 'grindų danga', `${nfa(A)} m²`, pr.slab === 'stone' ? 1.6 : pr.slab === 'glassfloor' ? 2.5 : 1);
            push('ARCH-04', per, 'm', 'turėklai', `${nfa(per)} m`, pr.rail === 'solid' ? 0.6 : pr.rail === 'cable' ? 0.9 : 1);
            if (pr.sup === 'posts' || pr.sup === 'brackets') push('SIJ-02', pr.sup === 'posts' ? 3 * (H * 0.9) + a.w / 100 : 2 * 1.2 + a.w / 100, 'm', 'atramos', pr.sup === 'posts' ? 'stulpai ir sija' : 'kronšteinai');
            break;
          case 'juliet':
            push('ARCH-04', a.w / 100, 'm', 'turėklas', `${nfa(a.w / 100)} m`, pr.rail === 'glass' ? 1 : 0.7);
            if (pr.planter) push('SIJ-02', a.w / 100, 'm', 'gėlių dėžė', `${nfa(a.w / 100)} m`);
            break;
          case 'bay':
            push('ARCH-01', A * fl, 'm²', 'erkeris (pamatas, sienos, stogas, langai)', `${nfa(a.w / 100)} × ${nfa(a.d / 100)} m${fl === 2 ? ' × 2 aukštai' : ''}`, pr.glass === 'full' ? 1.1 : 1);
            break;
          case 'porch':
            push('ARCH-12', 1, 'vnt', 'prieangis su stogeliu', `${nfa(A)} m² (bazė 4 m²)`, Math.max(0.5, Math.min(4, A / 4)) * (pr.roof === 'glass' ? 1.1 : 1));
            break;
          case 'pergola':
            push('ARCH-13', A, 'm²', 'pergolė', `${nfa(A)} m²`);
            break;
          case 'carport':
            push('ARCH-14', A, 'm²', 'stoginė', `${nfa(A)} m²`, pr.roof === 'gable' || pr.roof === 'arch' ? 1.15 : 1);
            if (pr.storage) push('STO-06', 2.4 * 1.5, 'm²', 'sandėliukas', '2,4 × 1,5 m');
            break;
          case 'conservatory':
            push('ARCH-18', A, 'm²', 'žiemos sodas', `${nfa(A)} m²`, pr.roof === 'flat' ? 0.9 : 1);
            break;
          case 'cornerwin':
            push('ARCH-10', (a.w / 100) * ((a.h || T.h) / 100) * (a.corner ? 2 : 1), 'm²', 'kampinis / panoraminis langas', `${nfa((a.w / 100) * ((a.h || T.h) / 100))} m²`);
            break;
        }
      });
      return out.concat(IA.extraLines ? IA.extraLines(p) : []); // X: tipai ir priedai, kurių čia nėra (kolonada, arka, šviestuvai, EV, lizdai, langinės, žaliuzės, stogo priedai, mansarda) – N.IsoreArch.extraLines
    },
    /** Stogo langai: price → ARCH-11 (stoglangis) / ARCH-02 (kukulė) pagal kainos lygį; mult – plotas / 78×118 (kupolui ×1,3) arba Išorės formos daugiklis. */
    windows(p) {
      const RW = N.ROOF_WIN; if (!RW) return;
      const lv = lvOf(p);
      Object.keys(RW).forEach((k) => {
        const d = RW[k]; if (!d) return;
        if (!d.kPrice) {
          if (d.kind === 'dormer') d.kPrice = ['ARCH-02', d.mult || 1];
          else if (d.kind === 'skylight' || d.kind === 'flat-dome') d.kPrice = ['ARCH-11', Math.round(((d.w || 78) * (d.h || 118)) / (78 * 118) * (d.kind === 'flat-dome' ? 1.3 : 1) * 100) / 100];
          else return;
          d.kOrig = [d.price, d.mult];
        }
        d.price = d.kPrice[0] + '-' + lv; d.mult = d.kPrice[1];
      });
    },
  };
  C.ArchPrice = ArchPrice;
  C.archWrap = function (p) { // iš estimate.js prieš takeoff.roofWindows ir facade (N.IsoreArch.lines → K versija)
    ArchPrice.windows(p);
    if (N.stairPrice && !N.stairPrice.kWrapped) { // sraigtiniai laiptai – realūs gamykliniai komplektai (LAI-06, 9 kainos 1 119–1 779 €) vietoj bendrų metalinių LAI-03
      const base = N.stairPrice;
      N.stairPrice = (it) => { const c = (N.ITEMS && N.ITEMS[it.cat]) || {}; return c.stairs === 'spiral' && get('LAI-06') ? { id: 'LAI-06', mult: 1 } : base(it); };
      N.stairPrice.kWrapped = true; N.stairPrice.base = base;
    }
    const IA = N.IsoreArch;
    // Išorė (2026-12-21) pati kainuoja ARCH-nn-E|O|P (p.exterior.tier, numatyta O) ir langines / žaliuzes / numerį / pašto dėžutę – K tik perduoda visuotinį lygio jungiklį (eco / opt / prem → E / O / P);
    // ankstesnė K versija (ArchPrice.lines) paliekama kaip atsarginė, kai Išorės `lines` neturi ARCH kodų
    if (IA && !IA.linesK) {
      IA.linesK = IA.lines;
      IA.lines = (q) => {
        const ex = q && q.exterior, gl = SUF[qOf(q)], tier = gl || (ex && /^[EOP]$/.test(ex.tier) ? ex.tier : 'O'), prev = ex && ex.tier;
        if (ex && gl) ex.tier = gl;
        let out; try { out = IA.linesK(q); } finally { if (ex && gl) { if (prev === undefined) delete ex.tier; else ex.tier = prev; } }
        // fasado šviestuvai: ELE-53 (vienas lygis) → LAU-FSV-01-E|O|P; namo numeris ir pašto dėžutė: FAS-NUM-01 / FAS-PAS-01 (kodo be lygio Išorė neturi → K prideda eilutes)
        out = out.map((l) => (l.code === 'ELE-53' && get('LAU-FSV-01-' + tier) ? Object.assign({}, l, { code: 'LAU-FSV-01-' + tier }) : l));
        const one = (code, on, name) => { const c = code + '-' + tier; if (!on || !get(c) || out.some((l) => l.code === c)) return; const b = { f: (N.t ? N.t(name) : name) + ' (1 vnt., prielaida – tikslinama)', el: [{ k: 'facade' }] }, nm = N.t ? N.t(name) : name; out.push({ stage: 'facade', code: c, qty: 1, unit: 'vnt', basis: b, el: b.el, name: nm, opts: { b, name: nm } }); };
        one('FAS-NUM-01', ex && ex.houseNumber && ex.houseNumber.text, 'Namo numeris (lentelė)');
        one('FAS-PAS-01', ex && ex.mailbox, 'Pašto dėžutė');
        return out;
      };
    }
    // garažo vartų tipai (Išorė, N.DOOR_TYPES): ritininiai ir dvivėriai – K lygių kodai (NAM-GAR-03 / NAM-GAR-02)
    const DT = N.DOOR_TYPES, lv2 = lvOf(p), glob = !!SUF[qOf(p)];
    if (DT) {
      if (DT['garage-roller'] && get('NAM-GAR-03-' + lv2)) { const d = DT['garage-roller']; if (!d.kOrig) d.kOrig = [d.price, d.mult]; d.price = 'NAM-GAR-03-' + lv2; d.mult = 1; }
      if (DT['garage-swing'] && glob && get('NAM-GAR-02-' + lv2)) { const d = DT['garage-swing']; if (!d.kOrig) d.kOrig = [d.price, d.mult]; d.price = 'NAM-GAR-02-' + lv2; }
    }
  };
  C.kItemsWrap = function () { // iškviečiama iš estimate.js: apgaubia N.Core.itemLines / itemQuote
    if (!C.itemLines || C.itemLines.kWrapped) return;
    const base = C.itemLines, baseQ = C.itemQuote;
    C.itemLines = (p, it) => {
      const r = KItems.lines(p, it) || base(p, it);
      // S12 (KRITIKAS 2125): virtuvės priešsienis – 60 cm tarp stalviršio ir viršutinių spintelių (plytelės / stiklas / stalviršio plokštė), ilgis = stalviršio eilės ilgis (be salos)
      // KRITIKAS Nr. 6 (S47): šablonų virtuvės (kit-base / kit-base-low) – priešsienis pagal spintelių eilės ilgį
      if (it && (it.cat === 'kit-base' || it.cat === 'kit-base-low')) {
        const w = N.itemDims ? N.itemDims(it).w : it.w, rs = row(p, it, 'interior', 'NAM-PRI-01', +(w / 100 * 0.6).toFixed(2), 'Virtuvės priešsienis (60 cm)', `spintelių eilės ilgis ${nfm(w / 100)} m × 0,6 m priešsienis (plytelės / stiklas / plokštė; prielaida – tikslinama)`);
        if (rs) return (r || []).concat([rs]);
      }
      if (it && it.km === 'top' && it.kr && it.kr !== 'i' && +it.len > 20) {
        const rs = row(p, it, 'interior', 'NAM-PRI-01', +(it.len / 100 * 0.6).toFixed(2), 'Virtuvės priešsienis (60 cm)', `stalviršio eilės ilgis ${nfm(it.len / 100)} m × 0,6 m priešsienis (plytelės / stiklas / plokštė; prielaida – tikslinama)`);
        if (rs) return (r || []).concat([rs]);
      }
      return r;
    };
    C.itemLines.kWrapped = true; C.itemLines.familyAware = base.familyAware;
    if (baseQ) C.itemQuote = (p, it) => { // kortelės kaina = sąmatos eilučių suma (viena kaina): įskaitant virtuvės priešsienį
      const k = KItems.lines(p, it); let q = k ? k.reduce((a, l) => a + l.t, 0) : baseQ(p, it);
      if (it && /^kit-base/.test(it.cat)) { const w = N.itemDims ? N.itemDims(it).w : it.w, rs = row(p, it, 'interior', 'NAM-PRI-01', +(w / 100 * 0.6).toFixed(2), '', ''); if (rs) q += rs.t; }
      else if (it && it.km === 'top' && it.kr && it.kr !== 'i' && +it.len > 20) { const rs = row(p, it, 'interior', 'NAM-PRI-01', +(it.len / 100 * 0.6).toFixed(2), '', ''); if (rs) q += rs.t; }
      return q;
    };
  };
})();
