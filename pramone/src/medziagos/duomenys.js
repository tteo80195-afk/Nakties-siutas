// Medžiagų duomenys (be DOM ir three). Raktas – tas pats, kuris rašomas į `medz`.
// spalva, siurkstumas, metalas, skaidrumas – pagal SANDARA; rastas – procedūrinis raštas (raštai.js);
// sviecia – vakare uždegama. grupe ir pav – sąsajos pasirinkimams.
const m = (pav, grupe, spalva, siurkstumas = 0.7, metalas = 0, kita = {}) => ({ pav, grupe, spalva, siurkstumas, metalas, ...kita });
const stiklas = (pav, spalva, f0, artiAlfa, kita = {}) => m(pav, 'stiklas', spalva, 0.05, 0, { rastas: 'langas', f0, artiAlfa, sviecia: { spalva: '#ffd9a0', stipris: 1, diena: 0 }, ...kita });
const sviesa = (pav, spalva, stipris = 2.2, kita = {}) => m(pav, 'šviesa', spalva, 0.4, 0, { rastas: 'sviesa', sviecia: { spalva, stipris, diena: 0.25 }, ...kita });

export const MEDZIAGOS = {
  // ── konstrukcijos
  'gelzbetonis-C30': m('Gelžbetonis C30/37', 'betonas', '#b9b7b1', 0.86, 0, { rastas: 'betonas' }),
  'gelzbetonis-C35': m('Gelžbetonis C35/45', 'betonas', '#b5b3ad', 0.86, 0, { rastas: 'betonas' }),
  'gelzbetonis-C40': m('Gelžbetonis C40/50', 'betonas', '#b1b0ab', 0.85, 0, { rastas: 'betonas' }),
  'gelzbetonis-C50': m('Gelžbetonis C50/60', 'betonas', '#adaca8', 0.85, 0, { rastas: 'betonas' }),
  'gelzbetonis-C60': m('Gelžbetonis C60/75', 'betonas', '#a9a8a5', 0.85, 0, { rastas: 'betonas' }),
  'betonas-sviesus': m('Šviesus architektūrinis betonas', 'betonas', '#d6d3cb', 0.82, 0, { rastas: 'betonas' }),
  'betonas-tamsus': m('Tamsus architektūrinis betonas', 'betonas', '#77767a', 0.84, 0, { rastas: 'betonas' }),
  'betonas-baltas': m('Baltas betonas', 'betonas', '#ebe9e3', 0.8, 0, { rastas: 'betonas' }),
  'plienas-S355': m('Konstrukcinis plienas S355', 'metalas', '#8b9299', 0.45, 0.7),
  'plienas-baltas': m('Plienas, dažytas baltai', 'metalas', '#eef0f0', 0.42, 0.1),
  'plienas-tamsus': m('Plienas, dažytas tamsiai', 'metalas', '#33383d', 0.5, 0.35),
  'plienas-cinkuotas': m('Cinkuotas plienas', 'metalas', '#aab1b5', 0.42, 0.85),
  'nerudijantis': m('Nerūdijantis plienas', 'metalas', '#c9cdd0', 0.24, 1),
  'klijuota-mediena': m('Klijuota mediena', 'medis', '#c4a681', 0.62, 0, { rastas: 'medis' }),
  // ── aliuminis ir metalo plokštės
  'aliuminis': m('Anoduotas aliuminis', 'metalas', '#b7bcc0', 0.36, 0.85),
  'aliuminis-baltas': m('Baltas aliuminis', 'metalas', '#f0f2f2', 0.38, 0.1),
  'aliuminis-tamsus': m('Grafito aliuminis', 'metalas', '#3a4046', 0.42, 0.55),
  'aliuminis-juodas': m('Juodas aliuminis', 'metalas', '#1c2024', 0.45, 0.5),
  'aliuminis-bronza': m('Bronzos aliuminis', 'metalas', '#8a6a48', 0.36, 0.8),
  'kompozitas-baltas': m('Aliuminio kompozitas, baltas', 'plokštės', '#f1f2f0', 0.32, 0.05, { rastas: 'plokste' }),
  'kompozitas-sidabras': m('Aliuminio kompozitas, sidabras', 'plokštės', '#c3c8cb', 0.3, 0.4, { rastas: 'plokste' }),
  'kompozitas-grafitas': m('Aliuminio kompozitas, grafitas', 'plokštės', '#565c62', 0.35, 0.25, { rastas: 'plokste' }),
  'kompozitas-varis': m('Aliuminio kompozitas, varis', 'plokštės', '#a07a60', 0.32, 0.45, { rastas: 'plokste' }),
  'daugiasluoksne-balta': m('Daugiasluoksnė plokštė, balta', 'plokštės', '#e9ebea', 0.45, 0.1, { rastas: 'briaunos' }),
  'daugiasluoksne-pilka': m('Daugiasluoksnė plokštė, pilka', 'plokštės', '#a9b0b5', 0.45, 0.25, { rastas: 'briaunos' }),
  'daugiasluoksne-grafitas': m('Daugiasluoksnė plokštė, grafitas', 'plokštės', '#474d53', 0.45, 0.25, { rastas: 'briaunos' }),
  'daugiasluoksne-melyna': m('Daugiasluoksnė plokštė, mėlyna', 'plokštės', '#2f5f8f', 0.45, 0.2, { rastas: 'briaunos' }),
  'daugiasluoksne-zalia': m('Daugiasluoksnė plokštė, žalia', 'plokštės', '#55705a', 0.45, 0.2, { rastas: 'briaunos' }),
  'skarda-pilka': m('Profiliuota skarda, pilka', 'plokštės', '#9aa2a8', 0.4, 0.5, { rastas: 'briaunos' }),
  'tinklas-metalinis': m('Tempto metalo tinklas', 'metalas', '#9ba2a6', 0.45, 0.8, { rastas: 'tinklas', transparent: false, alphaTest: 0.5, side: 2 }),
  // ── keramika, plytos, tinkas, akmuo
  'keramika-terakota': m('Keramika, terakota', 'keramika', '#a97a66', 0.62, 0, { rastas: 'keramika' }),
  'keramika-smelio': m('Keramika, smėlio', 'keramika', '#cdbda5', 0.6, 0, { rastas: 'keramika' }),
  'keramika-balta': m('Keramika, balta', 'keramika', '#eceae4', 0.4, 0, { rastas: 'keramika' }),
  'keramika-grafitas': m('Keramika, grafitas', 'keramika', '#54565a', 0.5, 0, { rastas: 'keramika' }),
  'keramika-zalia': m('Keramika, glazūruota žalia', 'keramika', '#4b6b5c', 0.25, 0, { rastas: 'keramika' }),
  'plytos-raudonos': m('Raudonos plytos', 'plytos', '#8f6a5d', 0.88, 0, { rastas: 'plytos' }),
  'plytos-sviesios': m('Šviesios plytos', 'plytos', '#cdbfa6', 0.88, 0, { rastas: 'plytos' }),
  'plytos-tamsios': m('Tamsios plytos', 'plytos', '#54484a', 0.86, 0, { rastas: 'plytos' }),
  'tinkas-baltas': m('Baltas tinkas', 'tinkas', '#efede7', 0.92, 0, { rastas: 'tinkas' }),
  'tinkas-smelio': m('Smėlio tinkas', 'tinkas', '#d9ccb4', 0.92, 0, { rastas: 'tinkas' }),
  'tinkas-pilkas': m('Pilkas tinkas', 'tinkas', '#a8a9a8', 0.92, 0, { rastas: 'tinkas' }),
  'akmuo-sviesus': m('Šviesus klintinis akmuo', 'akmuo', '#d8d0c0', 0.72, 0, { rastas: 'akmuo' }),
  'granitas-tamsus': m('Tamsus granitas', 'akmuo', '#4c4e52', 0.35, 0, { rastas: 'akmuo' }),
  // ── medis
  'medis-maumedis': m('Maumedis', 'medis', '#ab8a6b', 0.7, 0, { rastas: 'medis' }),
  'medis-termo': m('Termomediena', 'medis', '#75594a', 0.7, 0, { rastas: 'medis' }),
  'medis-pilkas': m('Pilkėjęs medis', 'medis', '#9c958b', 0.8, 0, { rastas: 'medis' }),
  'medis-azuolas': m('Ąžuolas', 'medis', '#c2a685', 0.55, 0, { rastas: 'medis' }),
  // ── stiklas: „langas“ – iš toli kambariai su gyliu ir atspindžiu, iš arti skaidrėja
  'stiklas-neutralus': stiklas('Neutralus stiklas', '#e2ecee', 0.2, 0.34),
  'stiklas-melsvas': stiklas('Melsvas stiklas', '#b4d0e0', 0.30, 0.42),
  'stiklas-zalsvas': stiklas('Žalsvas stiklas', '#bcd8cc', 0.26, 0.36),
  'stiklas-pilkas': stiklas('Pilkas stiklas', '#98a3a8', 0.32, 0.5),
  'stiklas-bronza': stiklas('Bronzinis stiklas', '#c4a688', 0.3, 0.45),
  'stiklas-veidrodinis': stiklas('Veidrodinis stiklas', '#9fb4bf', 0.45, 0.6),
  'stiklas-skaidrus': m('Skaidrus stiklas', 'stiklas', '#e8f3f2', 0.04, 0, { rastas: 'skaidrus', f0: 0.06, artiAlfa: 0.07, skaidrumas: 0.92, side: 2 }),
  'stiklas-matinis': m('Matinis stiklas', 'stiklas', '#e6eeee', 0.6, 0, { transparent: true, opacity: 0.72, skaidrumas: 0.28 }),
  'stiklas-emalis-tamsus': m('Emaliuotas stiklas, tamsus', 'stiklas', '#2b343a', 0.08, 0, { rastas: 'emalis', f0: 0.12 }),
  'stiklas-emalis-pilkas': m('Emaliuotas stiklas, pilkas', 'stiklas', '#7f8b91', 0.08, 0, { rastas: 'emalis', f0: 0.12 }),
  'stiklas-emalis-baltas': m('Emaliuotas stiklas, baltas', 'stiklas', '#e8eeee', 0.08, 0, { rastas: 'emalis', f0: 0.08 }),
  // ── šviesa ir ekranai
  'sviesa-balta': sviesa('Balta šviesos linija', '#eef6ff'),
  'sviesa-silta': sviesa('Šilta šviesos linija', '#ffdca8'),
  'sviesa-zydra': sviesa('Žydra šviesos linija', '#8fe3ff'),
  'ekranas': sviesa('Ekranas', '#9fd4ea', 1.4, { rastas: 'ekranas' }),
  // ── žaluma
  'lapija': m('Lapija', 'žaluma', '#66804f', 0.8, 0, { rastas: 'lapija', side: 2 }),
  'lapija-tamsi': m('Tamsi lapija', 'žaluma', '#4a6442', 0.8, 0, { rastas: 'lapija', side: 2 }),
  'lapija-sviesi': m('Šviesi lapija', 'žaluma', '#8b9c62', 0.8, 0, { rastas: 'lapija', side: 2 }),
  'lapija-pilkoka': m('Pilkšva lapija', 'žaluma', '#7f9478', 0.8, 0, { rastas: 'lapija', side: 2 }),
  'zole': m('Žolė', 'žaluma', '#74875a', 0.95, 0, { rastas: 'zole' }),
  'dirvozemis': m('Dirvožemis', 'žaluma', '#4c3c2f', 0.97, 0, { rastas: 'zole' }),
  'zieve': m('Medžio žievė', 'žaluma', '#6d6156', 0.95, 0, { rastas: 'zieve' }),
  // ── grindys ir danga
  'terrazzo': m('Teraco grindys', 'grindys', '#e6e4de', 0.22, 0, { rastas: 'terrazzo' }),
  'grindys-baltos': m('Baltos poliruotos grindys', 'grindys', '#f0f0ed', 0.16, 0, { rastas: 'plyteles' }),
  'kilimas': m('Kiliminė danga', 'grindys', '#8d959a', 0.98, 0, { rastas: 'kilimas' }),
  'asfaltas': m('Asfaltas', 'danga', '#4d5054', 0.93, 0, { rastas: 'asfaltas' }),
  'trinkeles': m('Betono trinkelės', 'danga', '#b9b6af', 0.88, 0, { rastas: 'trinkeles' }),
  'plokstes-lauko': m('Lauko akmens plokštės', 'danga', '#cfccc4', 0.8, 0, { rastas: 'lauko-plokstes' }),
  'bortas': m('Granito bortas', 'danga', '#96969a', 0.85),
  'zenklinimas': m('Kelio ženklinimas', 'danga', '#eeeeea', 0.8, 0, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }),
  'vanduo': m('Vanduo', 'danga', '#3f7f8c', 0.04, 0, { rastas: 'vanduo', f0: 0.05 }),
  // ── kita
  'figuros': m('Žmonės ir automobiliai', 'aplinka', '#ffffff', 0.55, 0, { vertexColors: true }),
  'balta': m('Balta matinė', 'vidus', '#f3f3f0', 0.55),
  'pilka': m('Pilka matinė', 'vidus', '#9ea3a6', 0.6),
  'juoda': m('Juoda matinė', 'vidus', '#23262a', 0.6),
  'guma': m('Sandarinimo tarpas', 'vidus', '#15181b', 0.8),
  'audinys-pilkas': m('Pilkas audinys', 'vidus', '#7f878c', 0.95),
  'audinys-melynas': m('Mėlynas audinys', 'vidus', '#3f6c8f', 0.95),
  'kaimynai': m('Kaimyninis pastatas', 'aplinka', '#cfcfca', 0.85, 0, { rastas: 'kaimynas', sviecia: { spalva: '#ffd092', stipris: 0.8, diena: 0 } }),
};

export const medziaguSarasas = (grupe) => Object.entries(MEDZIAGOS)
  .filter(([, x]) => !grupe || [].concat(grupe).includes(x.grupe)).map(([v, x]) => ({ v, pav: x.pav }));
