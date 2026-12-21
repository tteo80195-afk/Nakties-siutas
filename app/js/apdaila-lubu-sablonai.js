/* APDAILA (A): parametriniai lubų šablonai (16) – nuožulnios, su šviesos juostomis, su apvadais, pakopinės, kasetinės, su sijomis.
   Kiekvienas šablonas – N.MAT lubų medžiaga `lt-*` (grupė 'ceil'): kaina kainyne (LUB-01 × mult), todėl į sąmatą patenka kaip bet kuri lubų danga
   (r.ceil = 'lt-…'; taikymas kambariui / visiems – N.Apdaila.finish). Geometriją (parametrus) skaito parts3d/apdaila-3d.js iš `m.tpl` (+ kambario `r.ceilP` perrašymai):
     tpl = { kind, ...parametrai (cm) }; kind: flat | slope1 | slope2 | vault | ledPerim | ledCentre | ledParallel | border | tray1 | tray2 | coffer | beams | slats | cove | floating | roundNiche.
   Kainos (€/m² su įrengimu) – PRIELAIDA – tikslinama: paremtos GKPro / paslaugos.lt nišų ir LED priedais (lb-gk-nisa +25, lb-gk-nisa-led +34,8, įtempiamos +LED 35 €/m²)
   ir LUB-01 baze 30 €/m²; sudėtingesnėms formoms – koeficientas pagal darbo imlumą. N.APDAILA.ceilTemplates – sąrašas; N.Apdaila.ceilTpl.* – pagalbinės. */
(function () {
  const N = (window.N = window.N || {});
  const A = (N.APDAILA = N.APDAILA || {});
  const M = N.MAT;
  if (!M) return;
  const en = ((N.I18N = N.I18N || {}).en = N.I18N.en || {});
  const BASE = 30; // LUB-01: 14 + 16 €/m²
  const SRC = { shop: 'paslaugos.lt', country: 'LT', url: 'https://paslaugos.lt/gipspro-pv181', date: '2026-12-19' };

  // [id, lt, en, €/m² (prielaida), tpl, spalva, grupė-eilė]
  const T = [
    ['lt-plokscios', 'Plokščios GK lubos', 'Flat plasterboard ceiling', 30, { kind: 'flat' }],
    ['lt-nuozulnios', 'Nuožulnios lubos (vienas nuolydis)', 'Sloped ceiling (single pitch)', 58, { kind: 'slope1', rise: 60 }],
    ['lt-dvinuolydes', 'Dviejų nuolydžių lubos (kraigas)', 'Gabled ceiling (two pitches)', 66, { kind: 'slope2', rise: 70 }],
    ['lt-skliautas', 'Skliautinės lubos', 'Vaulted ceiling', 95, { kind: 'vault', rise: 60 }],
    ['lt-led-perimetras', 'Lubos su LED juosta perimetre', 'Ceiling with perimeter LED strip', 62, { kind: 'ledPerim', inset: 25, drop: 12 }],
    ['lt-led-centras', 'Lubos su centrine šviesos juosta', 'Ceiling with central light strip', 58, { kind: 'ledCentre', w: 18, len: 0.6 }],
    ['lt-led-dvi-juostos', 'Lubos su dviem lygiagrečiomis šviesos juostomis', 'Ceiling with two parallel light strips', 66, { kind: 'ledParallel', w: 14, gap: 90 }],
    ['lt-apvadas', 'Lubos su apvadu (rėmu)', 'Ceiling with border frame', 54, { kind: 'border', w: 30, drop: 8 }],
    ['lt-pakopa-1', 'Vienpakopės lubos', 'Single-tray ceiling', 64, { kind: 'tray1', inset: 45, drop: 10 }],
    ['lt-pakopa-2', 'Dvipakopės lubos', 'Double-tray ceiling', 80, { kind: 'tray2', inset: 40, drop: 10 }],
    ['lt-kasetinis', 'Kasetinės lubos (3×3)', 'Coffered ceiling (3×3)', 78, { kind: 'coffer', n: 3, drop: 10, rib: 12 }],
    ['lt-sijos', 'Lubos su dekoratyvinėmis sijomis', 'Ceiling with decorative beams', 72, { kind: 'beams', w: 12, h: 15, step: 80 }],
    ['lt-lameles', 'Lubos su medinėmis lamelėmis', 'Ceiling with wood slats', 85, { kind: 'slats', w: 4, gap: 3, h: 3 }],
    ['lt-kniauke', 'Lubos su karnizo niša (kniauke) ir LED', 'Cove ceiling with LED', 70, { kind: 'cove', inset: 20, drop: 22 }],
    ['lt-plaukianti', 'Plaukiančios lubos (šešėlinė siūlė)', 'Floating ceiling (shadow gap)', 52, { kind: 'floating', gap: 3, drop: 4 }],
    ['lt-apvali-nisa', 'Lubos su apvalia niša', 'Ceiling with round niche', 66, { kind: 'roundNiche', r: 60, drop: 10 }],
  ];
  const COL = { 'lt-lameles': ['#b98f5e', 'wood'], 'lt-sijos': ['#d9d2c6', 'plaster'] };

  A.ceilTemplates = [];
  T.forEach(([id, lt, e, eur, tpl]) => {
    const [color, tex] = COL[id] || ['#efede8', 'plaster'];
    const mult = Math.round((eur / BASE) * 1000) / 1000;
    M[id] = { id, group: 'ceil', name: lt, short: lt, tex, color, price: 'LUB-01', mult, fam: 'lt-sablonai', famName: 'Lubų šablonai', colName: lt, tpl,
      src: Object.assign({ eur, kind: '€/m² su įrengimu (prielaida – tikslinama; palyginta su paslaugos.lt skelbimais 2026-12-20: gipso kartono lygios lubos nuo 15–18 €/m², šlaitinės nuo 20 €/m², antras sluoksnis +5 €/m², pakopa 40 €/m, LED juosta 10 €/m, LED linija 30–50 €/m, įtempiamos nuo 9–10 €/m², sudėtingos nuo 35 €/m²)' }, SRC) };
    en[lt] = e;
    A.ceilTemplates.push({ id, name: lt, eur, tpl });
  });
  en['Lubų šablonai'] = 'Ceiling templates';

  /** Šablonas kambariui: m.tpl su kambario perrašymais r.ceilP (pvz. { rise: 40 }). */
  const C = ((N.Apdaila = N.Apdaila || {}).ceilTpl = {});
  C.list = () => A.ceilTemplates.slice();
  C.of = (r) => {
    const m = r && M[r.ceil];
    if (!m || !m.tpl || m.tpl.kind === 'flat') return null;
    return Object.assign({}, m.tpl, (r.ceilP && typeof r.ceilP === 'object') ? r.ceilP : {});
  };
  /* G3 kontrastas: šviesios lubos turi būti šviesesnės už sienas (numatytieji dažai #f7f7f4) – gaminių / šablonų lubų spalva patamsinta
     tik kai ji beveik balta (L > 0,8): maišoma link baltos (90 %), atspalvis išlieka. Spalvotos / medinės lubos nekeičiamos. */
  const hex2 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const brighten = () => {
    Object.keys(N.MAT || {}).forEach((id) => {
      const m = N.MAT[id];
      if (!m || m.group !== 'ceil' || m.tex !== 'plaster' || m.apBright || !/^#[0-9a-f]{6}$/i.test(m.color || '')) return;
      const c = hex2(m.color), lum = (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
      m.apBright = true;
      if (lum <= 0.8) return;
      m.color = '#' + c.map((v) => Math.round(v + (255 - v) * 0.9).toString(16).padStart(2, '0')).join('');
    });
  };
  brighten();
})();
