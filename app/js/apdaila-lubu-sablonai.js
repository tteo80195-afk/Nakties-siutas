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

/* FABLE raštų biblioteka (fable-tekstura.js): kol P nepridėjo <script> žymos į index.html, įkeliama čia (sinchroniškai, išlaikant tvarką); pakartotinis įkėlimas nekenkia. */
(function () {
  if (typeof document === 'undefined' || document.readyState !== 'loading') return;
  if (!window.FableTekstura) document.write('<script src="js/fable-tekstura.js"><\/script>');
})();

/* FABLE-BEGIN (GENERUOTA: node data/materials/apdaila/gen-fable.js – nerašyti rankomis) */
/* FABLE „Viskas namuose“ paviršiai – 27 tipai, 163 spalvų (grindys / sienos / lubos) kaip N.MAT (id: fb-<katalogo id>-<nr>, tex 'fable').
   Šaltinis app/data/katalogas/fable-saltinis.json (FABLE), raštai – FableTekstura (fable-tekstura.js), 3D – parts3d/a-pbr.js (pbrFable, ≤ 512 px).
   Kaina – kainyno kodas × daugiklis = FABLE „vidutinis“ orientyras (preliminari – prielaida – tikslinama; galutines kainas daro KAINOS). */
(function () {
  const N = (window.N = window.N || {});
  const M = N.MAT;
  if (!M) return;
  const A = (N.APDAILA = N.APDAILA || {});
  if (A.fableTypes) return;
  const T = [["grindys-epoksidas-vienspalvis","floor","Epoksidinės grindys – vienspalvės","Epoksidinės","GRI-17",1.087,"lygus",0.18,0,0.9,[["Šviesiai pilka","#C5C7C4"],["Grafitas","#45494E"],["Balta","#ECECE7"],["Smėlio","#C9B79C"],["Mėlyna","#2F5D8A"],["Žalia","#4F7F5B"],["Antracitas","#2E3236"]]],["grindys-epoksidas-metalizuotas","floor","Epoksidinės grindys – metalizuotos","Epoksidinės","GRI-17",2.174,"metalikas",0.12,0.55,1,[["Perlo sidabras","#9EA3A9","#E9EBEE"],["Grafitas ir sidabras","#2F3237","#A9AEB5"],["Varis","#6E4029","#D9A066"],["Okeano mėlyna","#173F66","#7FB7D9"],["Auksas ir juoda","#1B1A18","#C9A24B"],["Smaragdas","#0F4A3C","#6FC3A3"]]],["grindys-epoksidas-dribsniai","floor","Epoksidinės grindys – su dribsniais","Epoksidinės","GRI-17",1.383,"dribsniai",0.3,0,0.8,[["Pilka, juodi ir balti dribsniai","#8E9296","#1E1F21"],["Smėlio, rudi dribsniai","#C8B695","#6B4A32"],["Mėlyna, balti dribsniai","#3F6790","#F0F0EC"],["Grafitas, sidabro dribsniai","#3A3D42","#C4C8CD"],["Balta, pilki dribsniai","#E6E6E1","#7C8086"],["Terakota, kreminiai dribsniai","#A65F43","#E8D9BE"]]],["grindys-mikrocementas","floor","Mikrocemento grindys","Mikrocementas","GRI-08",1.091,"mikrocementas",0.55,0,0,[["Šviesiai pilka","#BFBDB8"],["Šilta smėlio","#CFC2AD"],["Grafitas","#55565A"],["Balta","#E9E7E1"],["Taupe","#9C8F82"],["Antracitas","#34363A"]]],["grindys-poliruotas-betonas","floor","Poliruotas betonas","Betonas","GRI-17",1.285,"betonas",0.2,0,0.5,[["Natūralus pilkas","#A9A9A5"],["Šviesus","#C9C8C2"],["Tamsus grafitas","#56585B"],["Šiltas smėlio","#BDB09B"],["Su atvertu užpildu","#9B9A95","#4D4B48"],["Juodas","#2C2D2F"]]],["grindys-teracas","floor","Teraco (terrazzo) grindys","Teracas","GRI-07",2.569,"teracas",0.25,0,0.4,[["Balta su pilkais","#E9E6DF","#7E7F82"],["Kreminė su terakota","#E6DCCB","#B5643F"],["Pilka su baltais","#8F9194","#F1EFEA"],["Juoda su baltais","#232426","#ECEAE4"],["Rožinė su žaliais","#E4C9C0","#4E7A63"],["Žalia su kreminiais","#3F6B58","#EADFC8"]]],["grindys-kamstis","floor","Kamštinės grindys","Kamštis","GRI-05",1.033,"kamstis",0.7,0,0,[["Natūralus","#C49A63"],["Šviesus","#DDBD8C"],["Tamsus","#7C5632"],["Balintas","#E3D6BF"],["Pilkas","#9A9288"],["Juodas","#33302C"]]],["grindys-gumine-danga","floor","Guminė danga (sporto salė, garažas)","Guminė danga","GRI-04",1.364,"guma",0.9,0,0,[["Juoda","#1D1E20","#1D1E20"],["Juoda su pilkais taškais","#1D1E20","#9DA1A6"],["Juoda su mėlynais taškais","#1D1E20","#3B7FC4"],["Juoda su raudonais taškais","#1D1E20","#C4443B"],["Pilka","#6B6F74","#C9CCD0"],["Žalia","#2F6B46","#8FCB9F"]]],["grindys-linoleumas","floor","Natūralus linoleumas","Linoleumas","GRI-05",0.826,"tinkas",0.5,0,0,[["Pilkas marmurinis","#9FA2A3","#B9BCBC"],["Smėlio","#CDBE9F","#DDD0B6"],["Mėlynas","#4B6F8E","#6788A6"],["Žalias","#5E8468","#7B9F85"],["Terakota","#B0694A","#C48263"],["Grafitas","#484B4F","#5E6166"]]],["grindys-kilimine-danga","floor","Kiliminė danga","Kiliminė danga","GRI-18",1.364,"kilimas",1,0,0,[["Šviesiai pilka","#B9B9B6"],["Smėlio","#CFC3AC"],["Grafitas","#4A4C50"],["Tamsiai mėlyna","#2B3E5C"],["Tamsiai žalia","#2F4D3D"],["Vyno raudona","#6B2A33"]]],["grindys-terasine-lenta","floor","Terasinės lentos (WPC ar mediena)","Terasos danga","GRI-06",1.212,"lentos",0.75,0,0,[["Maumedis","#B98452"],["Termo uosis","#6E4526"],["WPC pilka","#7B7D80"],["WPC ruda","#6B4A34"],["WPC antracitas","#3A3C3F"],["Tikmedis","#A8733F"]]],["sienos-dekoratyvinis-tinkas","wall","Venecijietiškas dekoratyvinis tinkas","Dekoratyvinis tinkas","SAP-05",1.948,"tinkas",0.35,0,0.3,[["Dramblio kaulo","#E7DFCF","#F2ECE0"],["Šiltai pilka","#B3ADA4","#C6C1B9"],["Terakota","#B9714F","#CC8C6C"],["Alyvuogių","#7E8461","#989D7C"],["Mėlynai pilka","#6F8394","#8B9DAC"],["Grafitas","#45474B","#5B5D62"]]],["sienos-mikrocementas","wall","Mikrocementas sienoms","Mikrocementas","SAP-05",2.76,"mikrocementas",0.6,0,0,[["Šviesiai pilka","#C4C2BD"],["Smėlio","#D3C7B3"],["Grafitas","#5A5B5F"],["Balta","#ECEAE4"],["Taupe","#A19486"],["Žalsva","#8C9685"]]],["sienos-betono-imitacija","wall","Betono imitacija (loft)","Betonas","SAP-05",1.461,"betonas",0.8,0,0,[["Šviesus betonas","#BFBEB9"],["Natūralus","#A3A39F"],["Tamsus","#6A6B6D"],["Šiltas","#B7AD9C"],["Su klojinio žymėmis","#9C9C98","#77777A"],["Antracitas","#3E4043"]]],["sienos-lentjuostes","wall","Akustinės medinės lentjuostės","Medžio apdaila","SAP-05",2.597,"lentjuostes",0.65,0,0,[["Ąžuolas","#C19A64","#1B1B1B"],["Riešutas","#6B452B","#1B1B1B"],["Šviesus uosis","#DCC8A2","#2A2A2A"],["Juodas ąžuolas","#2B2623","#0E0E0E"],["Pilkas ąžuolas","#8E877C","#1B1B1B"],["Balintas ąžuolas","#E2D5BE","#55555A"]]],["sienos-plytu-apdaila","wall","Klinkerio ir plytų apdaila","Plytos","SAP-05",2.273,"plytos",0.9,0,0,[["Raudonos plytos","#9C4A35","#CFC8BC"],["Baltos plytos","#E6E2DA","#C9C5BC"],["Pilkos plytos","#85868A","#C2C2BF"],["Senovinės margos","#8A5B45","#B9B0A2"],["Juodos plytos","#2D2B2A","#5A5856"],["Smėlio plytos","#C7A77D","#E3D9C6"]]],["sienos-3d-gipsas","wall","3D gipso plokštės","3D plokštės","SAP-05",1.786,"kasetes",0.8,0,0,[["Balta","#F0EFEB","#D5D4D0"],["Šviesiai pilka","#C9CACB","#AFB0B2"],["Smėlio","#DDD1BB","#C3B8A3"],["Grafitas","#4C4E52","#393B3E"],["Tamsiai mėlyna","#2E4460","#22344B"],["Šalavijo žalia","#9FAE98","#879680"]]],["sienos-lankstus-akmuo","wall","Akmens lukštas (lankstus akmuo)","Akmuo","SAP-05",2.922,"betonas",0.85,0,0,[["Pilkas skalūnas","#5E6367","#3F4347"],["Rūdžių skalūnas","#8B5A3A","#5B4636"],["Smiltainis","#CDB58D","#B39A72"],["Juodas skalūnas","#2A2B2D","#17181A"],["Baltas kvarcitas","#DEDCD5","#BDBBB4"],["Žalias skalūnas","#56685C","#3D4C42"]]],["sienos-minkstos-plokstes","wall","Minkštos sienų plokštės (aksomas, oda)","Minkšta apdaila","SAP-05",3.247,"kasetes",0.95,0,0,[["Pilkas aksomas","#8B8D91","#5F6165"],["Smaragdo aksomas","#1F5B4A","#123B30"],["Tamsiai mėlynas aksomas","#27395A","#18243B"],["Smėlio oda","#C9B595","#A08D70"],["Konjako oda","#9A5B33","#6E3F22"],["Pudros rožinė","#D9B7B1","#B89690"]]],["sienos-samanos","wall","Stabilizuotų samanų siena","Žalia siena","SAP-05",8.117,"kamstis",1,0,0,[["Miško žalia","#4F7A3A"],["Šviesiai žalia","#8DB255"],["Tamsiai žalia","#2F5230"],["Alyvuogių","#7B8445"],["Rudeninė","#A9803A"],["Pilkai žalia","#7F9484"]]],["sienos-specialus-dazai","wall","Specialūs dažai (magnetiniai, kreidiniai, plaunami)","Dažai","SAP-05",0.812,"lygus",0.9,0,0,[["Kreidinė juoda","#232426"],["Kreidinė žalia","#2F4A3C"],["Magnetinė pilka","#6E7074"],["Rašoma balta","#F3F3F0"],["Vaikų kambario geltona","#E9C857"],["Vaikų kambario mėtinė","#A9D6C2"]]],["lubos-itempiamos","ceil","Įtempiamos lubos","Įtempiamos","LUB-01",0.478,"lygus",0.5,0,0.2,[["Matinė balta","#F4F4F1"],["Satino balta","#F1F1EE"],["Blizgi balta","#FAFAF8"],["Blizgi juoda","#151617"],["Matinė pilka","#B9BBBD"],["Matinė smėlio","#E2D8C4"]]],["lubos-lentjuostes","ceil","Medinių lentjuosčių lubos","Medžio apdaila","LUB-01",2.033,"lentjuostes",0.65,0,0,[["Ąžuolas","#C19A64","#1B1B1B"],["Riešutas","#6B452B","#1B1B1B"],["Šviesus uosis","#DCC8A2","#2A2A2A"],["Juodas ąžuolas","#2B2623","#0E0E0E"],["Kedras","#B5693C","#1B1B1B"],["Balintas ąžuolas","#E2D5BE","#55555A"]]],["lubos-akustines","ceil","Akustinės lubų plokštės","Akustinės","LUB-01",1.196,"kilimas",1,0,0,[["Balta","#EFEFEC"],["Šviesiai pilka","#C7C8C9"],["Grafitas","#4B4D50"],["Juoda","#1E1F21"],["Smėlio","#D9CDB7"],["Tamsiai mėlyna","#2C3F5C"]]],["lubos-kasetines","ceil","Kasetinės (kesoninės) lubos","Kasetinės","LUB-01",0.957,"kasetes",0.7,0,0,[["Balta","#F1F0EC","#D2D1CD"],["Dramblio kaulo","#EAE2D0","#CBC3B2"],["Ąžuolas","#B98F5C","#7C5B38"],["Riešutas","#6F4A2F","#47301F"],["Pilka","#B4B6B8","#929496"],["Juoda","#262729","#111213"]]],["lubos-atviras-betonas","ceil","Atviras betonas (lakuotas)","Betonas","LUB-01",0.431,"betonas",0.75,0,0,[["Natūralus","#A6A6A2"],["Šviesus","#C3C2BD"],["Tamsus","#6C6D6F"],["Šiltas","#B5AB9A"],["Su klojinio žymėmis","#9C9C98","#77777A"],["Balintas","#D9D8D3"]]],["lubos-dekoratyvines-sijos","ceil","Dekoratyvinės medinės sijos","Sijos","LUB-01",1.675,"lentos",0.8,0,0,[["Ąžuolas","#B98F5C"],["Sendintas ąžuolas","#7A5A3C"],["Riešutas","#5F3F28"],["Balinta pušis","#E0D2B8"],["Juoda","#262321"],["Pilka","#8B857C"]]]];
  const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  A.fableTypes = [];
  for (const [id, group, name, tipas, price, mult, rastas, ro, me, la, cols] of T) {
    A.fableTypes.push({ id: 'fb-' + id, katalogas: id, group, name, tipas, colors: cols.length });
    cols.forEach(([cn, c1, c2], i) => {
      const o = { id: 'fb-' + id + '-' + (i + 1), group, name: name + ' – ' + lc(cn), short: tipas + ' ' + lc(cn), tex: 'fable', color: c1, price, mult,
        fam: 'fb-' + id, famName: name, colName: cn, fable: { r: rastas, c2: c2 || null, ro, me, la, seed: (hash(id) % 9000) + i * 7 + 1 }, prelim: true };
      M[o.id] = o;
    });
  }
})();
/* FABLE-END */
