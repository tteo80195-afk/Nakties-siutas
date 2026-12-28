// Parkingo parametrai ir šablonai. Tik duomenys.
const P = (id, pav, grupe, min, max, zingsnis, numatyta, vienetas = '', o = {}) => ({ id, pav, grupe, rusis: 'skaicius', min, max, zingsnis, numatyta, vienetas, ...o });
const R = (id, pav, grupe, numatyta, poros, o = {}) => ({ id, pav, grupe, rusis: 'pasirinkimas', numatyta, pasirinkimai: poros.map(([v, q]) => ({ v, pav: q })), ...o });
const J = (id, pav, grupe, numatyta, o = {}) => ({ id, pav, grupe, rusis: 'jungiklis', numatyta, ...o });
const daug = (p) => p.antzeminiai + p.pozeminiai > 1, virs = (p) => p.antzeminiai > 0;
export const parametrai = [
  P('antzeminiai', 'Lygiai virš žemės (su stogo aikštele)', 'Tūris', 0, 8, 1, 4),
  P('pozeminiai', 'Lygiai po žeme', 'Tūris', 0, 5, 1, 0),
  J('pagalVietas', 'Dydį parinkti pagal vietų skaičių', 'Tūris', false),
  P('norimaVietu', 'Norimas vietų skaičius', 'Tūris', 20, 2000, 10, 300, '', { rodyti: (p) => p.pagalVietas === true }),
  P('ilgis', 'Ilgis', 'Tūris', 30, 150, 1, 64, 'm', { rodyti: (p) => !p.pagalVietas }),
  P('moduliai', 'Važiavimo juostos (kiekviena ~16 m pločio)', 'Tūris', 1, 5, 1, 2, '', { rodyti: (p) => !p.pagalVietas }),
  R('forma', 'Plano forma', 'Tūris', 'staciakampis', [['staciakampis', 'Stačiakampis'], ['l', 'L raidė']], { rodyti: (p) => p.moduliai > 1 && p.rampa !== 'pusaukstis' }),
  P('aukstis', 'Lygio aukštis (grindys – grindys)', 'Tūris', 2.7, 3.4, 0.05, 3, 'm'),
  R('rampa', 'Rampa', 'Eismas', 'tiesi', [['tiesi', 'Tiesi viduryje'], ['isorine', 'Tiesi prie krašto'], ['sraigtas', 'Sraigtinė bokšte'], ['sraigtai2', 'Dvi sraigtinės'], ['pusaukstis', 'Pusaukščiai su trumpomis rampomis']], { rodyti: daug }),
  P('nuolydis', 'Rampos nuolydis, ne daugiau kaip', 'Eismas', 8, 15, 1, 14, '%', { rodyti: daug }),
  R('eismas', 'Eismo kryptis', 'Eismas', 'dvikryptis', [['dvikryptis', 'Dvikryptis'], ['vienkryptis', 'Vienkryptis ratas']]),
  P('ivaziavimai', 'Įvažiavimai iš gatvės', 'Eismas', 1, 2, 1, 1),
  J('uzkardos', 'Užkardos ir mokėjimas', 'Eismas', true),
  P('vietosPlotis', 'Vietos plotis', 'Vietos', 2.3, 2.8, 0.05, 2.5, 'm'),
  P('vietosIlgis', 'Vietos ilgis', 'Vietos', 5, 5.5, 0.1, 5, 'm'),
  P('pravaziavimas', 'Pravažiavimo plotis', 'Vietos', 5.5, 7.5, 0.25, 6, 'm'),
  P('neigaliuju', 'Vietos žmonėms su negalia', 'Vietos', 2, 10, 1, 3, '%'),
  P('seimos', 'Šeimų vietos', 'Vietos', 0, 15, 1, 4, '%'),
  P('ev', 'Elektromobilių įkrovimo vietos', 'Vietos', 0, 100, 5, 20, '%'),
  P('uzimtumas', 'Pastatytų automobilių vaizde', 'Vietos', 0, 100, 5, 60, '%'),
  R('karkasas', 'Konstrukcija', 'Konstrukcija', 'plokste', [['plokste', 'Gelžbetonio plokštė, kolonos kas 8 m'], ['plienas', 'Plieno sijos per 16 m, be kolonų tarp vietų'], ['surenkamas', 'Surenkamos TT plokštės per 16 m']]),
  P('plokstesStoris', 'Perdangos plokštė, ne plonesnė kaip', 'Konstrukcija', 300, 450, 10, 300, 'mm', { statybininkui: true, rodyti: (p) => p.karkasas === 'plokste' }),
  P('gruntas', 'Grunto atsparumas (tikslina geologija)', 'Konstrukcija', 100, 250, 10, 250, 'kPa', { statybininkui: true }),
  R('fasadas', 'Fasadas', 'Fasadas', 'lameles', [['atviras', 'Atviras su bortu'], ['lameles', 'Aliuminio lamelės'], ['medis', 'Medinės lamelės'], ['tinklas', 'Metalo tinklas'], ['zalias', 'Žalia siena'], ['uzdaras', 'Uždaras, betono plokštės']], { rodyti: virs }),
  R('virsus', 'Viršus', 'Fasadas', 'vietos', [['vietos', 'Stovėjimo aikštelė'], ['saule', 'Aikštelė po saulės elektrine'], ['zalias', 'Žalias stogas'], ['plokscias', 'Plokščias stogas']], { rodyti: virs }),
];
const S = (id, pav, aprasas, param) => ({ id, pav, aprasas, param: { ...Object.fromEntries(parametrai.map((a) => [a.id, a.numatyta])), ...param } });
export const sablonai = [
  S('miesto', 'Miesto parkingas su sraigtu', '5 lygiai, sraigtinė rampa atskirame bokšte, aliuminio lamelės', { antzeminiai: 5, ilgis: 62, moduliai: 2, rampa: 'sraigtas', nuolydis: 10, fasadas: 'lameles', aukstis: 3 }),
  S('po-parku', 'Požeminis po parku', '2 lygiai po žeme, viršuje – parkas su medžiais', { antzeminiai: 0, pozeminiai: 2, ilgis: 78, moduliai: 3, rampa: 'tiesi', aukstis: 3.1, ev: 30 }),
  S('pusaukstis', 'Pusaukščių parkingas', 'Glaustas: pusės perstumtos per pusę aukšto, trumpos rampos', { antzeminiai: 4, pozeminiai: 1, ilgis: 54, moduliai: 2, rampa: 'pusaukstis', aukstis: 2.9, fasadas: 'medis', virsus: 'zalias' }),
  S('prekybos', 'Prekybos centro parkingas', '2 platūs lygiai su saulės elektrine ant viršaus', { antzeminiai: 2, ilgis: 110, moduliai: 4, rampa: 'isorine', nuolydis: 10, vietosPlotis: 2.6, pravaziavimas: 6.5, aukstis: 3.4, karkasas: 'surenkamas', fasadas: 'atviras', virsus: 'saule', seimos: 8, ivaziavimai: 2 }),
  S('oro-uosto', 'Oro uosto parkingas', '7 lygiai, du dvipusiai sraigtai, saulės elektrinė ant viršaus', { antzeminiai: 7, ilgis: 118, moduliai: 4, rampa: 'sraigtai2', nuolydis: 10, karkasas: 'plienas', aukstis: 3.2, fasadas: 'tinklas', virsus: 'saule', eismas: 'vienkryptis', ivaziavimai: 2 }),
  S('ikrovimo', 'Įkrovimo stotelė', 'Vienas lygis po saulės elektrine, visos vietos su įkrovimu', { antzeminiai: 1, ilgis: 46, moduliai: 1, ev: 100, virsus: 'saule', vietosPlotis: 2.7, vietosIlgis: 5.4, pravaziavimas: 6.5, uzkardos: false, seimos: 0, uzimtumas: 70 }),
  S('persedimo', 'Persėdimo aikštelė prie stoties', '3 lygiai, L raidės planas, žalios sienos', { antzeminiai: 3, ilgis: 94, moduliai: 3, forma: 'l', rampa: 'tiesi', nuolydis: 13, fasadas: 'zalias', virsus: 'vietos', karkasas: 'plokste' }),
  S('kombinuotas', 'Biurų kvartalo parkingas', '2 lygiai po žeme ir 3 virš žemės, uždaras fasadas', { antzeminiai: 3, pozeminiai: 2, ilgis: 70, moduliai: 2, rampa: 'tiesi', fasadas: 'uzdaras', virsus: 'zalias', ev: 50, aukstis: 3 }),
];
