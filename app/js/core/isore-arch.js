/* ARCHITEKTŪRINIAI BRUOŽAI (X / Išorė): priestatai ir tūriai prie sienos – balkonas, prancūziškas balkonas, erkeris, prieangis su stogeliu, pergolė, stoginė automobiliui,
   žiemos sodas, kampinis / panoraminis langas. Kiekvienas tipas turi ≥ 10 variantų (parametrų rinkinių); 3D – parts3d/isore-arch.js (procedūrinis, 3 kokybės lygiai),
   skydelis – isore-skydelis.js, kaina – sąmatos eilutės iš esamų KAINOS kodų (STO / STD / SIJ / LAN) × varianto daugiklis (prielaida – tikslinama).
   Duomenys: p.exterior.arch = [{ id, type, variant, level, a:[x,y] (taškas ant sienos išorinio paviršiaus – kairysis kampas), u (išilgai sienos), n (į išorę), w, d (cm),
   h?, y? (cm virš grindų), opening?, corner?, c2? (kampinis: antros sienos u2, n2) }].
   API: N.IsoreArch.types / variants(type) / add(p, spec) / update / remove / list / lines(p) / summary(p). */
(function () {
  const N = (window.N = window.N || {});
  const C = (N.Core = N.Core || {});
  const t = (s) => (N.t ? N.t(s) : s);
  /** variantas: [id, LT pavadinimas, EN pavadinimas, parametrai, kainos daugiklis] */
  const V = (id, lt, en, p, mult) => ({ id, name: lt, en, p: p || {}, mult: mult || 1 });
  const TYPES = {
    balcony: {
      name: 'Balkonas', en: 'Balcony', level: 'top', w: 300, d: 120, h: 250, anchor: 'door', codes: 'slab',
      variants: [
        V('klasikinis-stiklas', 'Klasikinis betoninis, stikliniai turėklai', 'Classic concrete, glass rails', { slab: 'concrete', rail: 'glass', sup: 'cantilever' }),
        V('betonas-plienas', 'Betoninis, plieniniai turėklai', 'Concrete, steel rails', { slab: 'concrete', rail: 'steel', sup: 'cantilever', rc: '#2f3338' }),
        V('medinis', 'Medinis su mediniais turėklais', 'Timber with timber rails', { slab: 'timber', rail: 'wood', sup: 'posts' }, 0.9),
        V('trosai', 'Plieninis su trosiniais turėklais', 'Steel with cable rails', { slab: 'steel', rail: 'cable', sup: 'brackets', rc: '#aeb3b8' }, 1.1),
        V('parapetas', 'Betoninis su pilnaviduriu parapetu', 'Concrete with solid parapet', { slab: 'concrete', rail: 'solid', sup: 'cantilever' }, 0.95),
        V('stiklo-grindys', 'Su stiklo grindimis', 'With glass floor', { slab: 'glassfloor', rail: 'glass', sup: 'brackets', rc: '#2f3338' }, 1.6),
        V('kronsteinai', 'Ant plieninių kronšteinų', 'On steel brackets', { slab: 'timber', rail: 'steel', sup: 'brackets', rc: '#3a3d41' }, 1.05),
        V('siauras-ilgas', 'Siauras ilgas (5 m), bekraštis stiklas', 'Long narrow (5 m), frameless glass', { slab: 'concrete', rail: 'glass', sup: 'cantilever', frameless: 1, w: 500, d: 90 }, 1.1),
        V('gilus-terasinis', 'Gilus terasinis (2 m) su mediena', 'Deep terrace-type (2 m), timber', { slab: 'timber', rail: 'wood', sup: 'posts', d: 200, w: 400 }, 1.2),
        V('ant-stulpu', 'Ant plieninių stulpų, grafito spalvos', 'On steel posts, graphite', { slab: 'steel', rail: 'steel', sup: 'posts', rc: '#3a3d41' }, 1.1),
        V('juodas-plienas', 'Juodo plieno su stiklu', 'Black steel with glass', { slab: 'concrete', rail: 'glass', sup: 'cantilever', rc: '#111214', handrail: 1 }, 1.05),
        V('akmens-plokste', 'Akmens plokštė su stikliniu turėklu', 'Stone slab with glass rail', { slab: 'stone', rail: 'glass', sup: 'cantilever' }, 1.3),
      ],
    },
    juliet: {
      name: 'Prancūziškas balkonas', en: 'Juliet balcony', level: 'top', w: 160, d: 14, h: 105, anchor: 'door', codes: 'rail',
      variants: [
        V('stiklas-be-remo', 'Bekraštis stiklas', 'Frameless glass', { rail: 'glass', frameless: 1 }, 1.2),
        V('stiklas-rankena', 'Stiklas su plieno rankena', 'Glass with steel handrail', { rail: 'glass', handrail: 1, rc: '#2f3338' }),
        V('plieno-strypai', 'Plieno strypai (juodi)', 'Steel bars (black)', { rail: 'steel', rc: '#15171a' }),
        V('plieno-baltas', 'Plieno strypai (balti)', 'Steel bars (white)', { rail: 'steel', rc: '#f1f0ea' }),
        V('kaltinis', 'Kaltinis, grafito', 'Wrought, graphite', { rail: 'steel', rc: '#3a3d41', scroll: 1 }, 1.5),
        V('trosai', 'Trosiniai', 'Cable', { rail: 'cable', rc: '#aeb3b8' }, 1.1),
        V('mediena', 'Medinis', 'Timber', { rail: 'wood' }, 0.9),
        V('platus-3m', 'Platus, 3 m, stiklas', 'Wide, 3 m, glass', { rail: 'glass', handrail: 1, rc: '#2f3338', w: 300 }, 1.4),
        V('siauras-90', 'Siauras, 90 cm', 'Narrow, 90 cm', { rail: 'steel', rc: '#2f3338', w: 90 }, 0.8),
        V('su-gelinde', 'Su gėlių dėže', 'With flower box', { rail: 'steel', rc: '#2f3338', planter: 1, d: 24 }, 1.2),
        V('bronza', 'Bronzos spalvos', 'Bronze', { rail: 'steel', rc: '#7a5a3a' }, 1.15),
        V('dvigubas', 'Dvigubas (dvi angos)', 'Double (two openings)', { rail: 'glass', handrail: 1, rc: '#3a3d41', w: 240 }, 1.3),
      ],
    },
    bay: {
      name: 'Erkeris', en: 'Bay window', level: 'ground', w: 240, d: 80, h: 250, anchor: 'window', codes: 'glazed',
      variants: [
        V('staciakampis', 'Stačiakampis plokščiu stogu', 'Rectangular, flat roof', { shape: 'box', roof: 'flat' }),
        V('staciakampis-giliu', 'Stačiakampis gilus (1,2 m)', 'Rectangular deep (1.2 m)', { shape: 'box', roof: 'flat', d: 120, w: 300 }, 1.15),
        V('trapecija-valminis', 'Trapecinis, valminis stogas', 'Splayed, hip roof', { shape: 'trap', roof: 'hip' }, 1.15),
        V('trapecija-plokscias', 'Trapecinis, plokščias stogas', 'Splayed, flat roof', { shape: 'trap', roof: 'flat' }, 1.1),
        V('apvalus', 'Pusapvalis, kūginis stogas', 'Semi-round, conical roof', { shape: 'round', roof: 'hip' }, 1.45),
        V('apvalus-varis', 'Pusapvalis, vario spalvos kupolas', 'Semi-round, copper dome', { shape: 'round', roof: 'dome', rc: '#6f8f7a' }, 1.7),
        V('vienslaitis', 'Su vienšlaičiu stogeliu', 'Mono-pitch roof', { shape: 'box', roof: 'shed' }, 1.05),
        V('dvislaitis', 'Su dvišlaičiu stogeliu', 'Gable roof', { shape: 'box', roof: 'gable' }, 1.2),
        V('dviaukstis', 'Dviejų aukštų', 'Two-storey', { shape: 'box', roof: 'flat', floors: 2, h: 520 }, 1.8),
        V('stiklinis-pilnas', 'Pilnai stiklinis (plonos sijos)', 'Full glass (slim mullions)', { shape: 'box', roof: 'flat', glass: 'full' }, 1.35),
        V('antro-aukso-kronsteinai', 'Antro aukšto (ant kronšteinų)', 'First floor (corbelled)', { shape: 'trap', roof: 'shed', corbel: 1, level: 1 }, 1.25),
        V('kampinis-erkeris', 'Platus panoraminis (4 m)', 'Wide panoramic (4 m)', { shape: 'trap', roof: 'flat', w: 400, glass: 'full' }, 1.6),
      ],
    },
    porch: {
      name: 'Prieangis su stogeliu', en: 'Porch with canopy', level: 'ground', w: 260, d: 160, h: 260, anchor: 'entrance', codes: 'roof',
      variants: [
        V('vienslaitis-kronsteinai', 'Vienšlaitis ant kronšteinų', 'Mono-pitch on brackets', { roof: 'shed', sup: 'brackets' }),
        V('dvislaitis-kolonos', 'Dvišlaitis su dviem kolonomis', 'Gable with two columns', { roof: 'gable', sup: 'columns' }, 1.25),
        V('plokscias-plienas', 'Plokščias plieninis (grafito)', 'Flat steel (graphite)', { roof: 'flat', sup: 'brackets', rc: '#3a3d41' }, 0.95),
        V('stiklinis', 'Stiklinis ant plieno atramų', 'Glass on steel supports', { roof: 'glass', sup: 'brackets', rc: '#2f3338' }, 1.35),
        V('valminis-stulpai', 'Valminis su keturiais stulpais', 'Hip with four posts', { roof: 'hip', sup: 'posts4', d: 220 }, 1.4),
        V('arka', 'Lenktas (arka)', 'Arched', { roof: 'arch', sup: 'columns' }, 1.5),
        V('lentjuostes', 'Su lentjuosčių lubomis', 'With slatted soffit', { roof: 'flat', sup: 'columns', slat: 1, rc: '#8b6a45' }, 1.2),
        V('muriniai-stulpai', 'Ant mūrinių stulpų', 'On brick piers', { roof: 'shed', sup: 'piers' }, 1.45),
        V('platus-3m', 'Platus (3,6 m) vienšlaitis', 'Wide (3.6 m) mono-pitch', { roof: 'shed', sup: 'brackets', w: 360 }, 1.15),
        V('gilus-2m', 'Gilus (2 m) su stulpais', 'Deep (2 m) with posts', { roof: 'shed', sup: 'posts4', d: 200 }, 1.3),
        V('zalias', 'Žaliu stogu', 'Green roof', { roof: 'flat', sup: 'columns', green: 1 }, 1.5),
        V('mediena-gegnes', 'Medinis su atviromis gegnėmis', 'Timber with exposed rafters', { roof: 'gable', sup: 'posts4', rc: '#8b6a45', wood: 1 }, 1.25),
        V('platus-5m', 'Platus (5 m) dvišlaitis su stulpais', 'Wide (5 m) gable with posts', { roof: 'gable', sup: 'posts', w: 500, d: 250 }, 1.3),
        V('platus-6m', 'Platus (6 m) dvišlaitis su stulpais', 'Wide (6 m) gable with posts', { roof: 'gable', sup: 'posts', w: 600, d: 250 }, 1.3),
        V('portikas-9m', 'Ilgas (9 m) portikas plokščiu stogu', 'Long (9 m) flat-roof portico', { roof: 'flat', sup: 'posts', w: 900, d: 250 }, 1.3),
      ],
    },
    pergola: {
      name: 'Pergolė prie namo', en: 'Attached pergola', level: 'ground', w: 400, d: 300, h: 260, anchor: 'wall', codes: 'frame',
      variants: [
        V('mediena-lentos', 'Medinė su skersinėmis lentomis', 'Timber with cross slats', { top: 'slats', frame: 'wood', posts: 2 }),
        V('aliuminis-zaliuzes', 'Bioklimatinė aliuminio (žaliuzės)', 'Aluminium bioclimatic (louvres)', { top: 'louvres', frame: 'alu', posts: 2, rc: '#3a3d41' }, 2.4),
        V('stiklinis-stogas', 'Plieninė su stikliniu stogu', 'Steel with glass roof', { top: 'glass', frame: 'steel', posts: 2, rc: '#2f3338' }, 1.8),
        V('audinys', 'Su audinio uždanga', 'With fabric shade', { top: 'fabric', frame: 'alu', posts: 2, rc: '#e6dfd0' }, 1.3),
        V('groteles', 'Su grotelėmis (vijokliams)', 'Lattice (for climbers)', { top: 'lattice', frame: 'wood', posts: 2 }, 1.1),
        V('pilna-uzdanga', 'Su polikarbonato stogu', 'With polycarbonate roof', { top: 'glass', frame: 'alu', posts: 2, rc: '#9aa3a8', poly: 1 }, 1.2),
        V('keturi-stulpai', 'Keturi stulpai, medinė', 'Four posts, timber', { top: 'slats', frame: 'wood', posts: 4, d: 360 }, 1.2),
        V('siaura-2m', 'Siaura (2 m) palei sieną', 'Narrow (2 m) along the wall', { top: 'slats', frame: 'wood', posts: 2, d: 200, w: 500 }, 0.9),
        V('juoda-plienas', 'Juodo plieno, lengva', 'Black steel, light', { top: 'slats', frame: 'steel', posts: 2, rc: '#15171a' }, 1.4),
        V('kampine-6m', 'Didelė (6 × 4 m)', 'Large (6 × 4 m)', { top: 'louvres', frame: 'alu', posts: 4, w: 600, d: 400, rc: '#f1f0ea' }, 2.6),
        V('su-sieneliu', 'Su šonine stikline siena', 'With a glass side wall', { top: 'slats', frame: 'steel', posts: 2, sideglass: 1, rc: '#2f3338' }, 1.7),
        V('ruda-aliuminis', 'Aliuminio, rudos spalvos', 'Aluminium, brown', { top: 'slats', frame: 'alu', posts: 2, rc: '#5f3f28' }, 1.5),
        V('ilga-9m', 'Ilga (9 m) medinė', 'Long (9 m) timber', { top: 'slats', frame: 'wood', posts: 2, w: 900 }, 1.1),
        V('ilga-11m', 'Ilga (11 m) medinė', 'Long (11 m) timber', { top: 'slats', frame: 'wood', posts: 2, w: 1100 }, 1.1),
      ],
    },
    carport: {
      name: 'Stoginė automobiliui', en: 'Carport', level: 'ground', w: 300, d: 550, h: 250, anchor: 'wall', codes: 'roof',
      variants: [
        V('plokscia-viena', 'Plokščias stogas, 1 automobilis', 'Flat roof, 1 car', { roof: 'flat', cap: 1, frame: 'steel' }),
        V('plokscia-dvi', 'Plokščias stogas, 2 automobiliai', 'Flat roof, 2 cars', { roof: 'flat', cap: 2, frame: 'steel', w: 560 }, 1.8),
        V('vienslaitis', 'Vienšlaitis prie sienos', 'Mono-pitch against the wall', { roof: 'shed', cap: 1, frame: 'steel' }, 1.1),
        V('dvislaitis', 'Dvišlaitis medinis', 'Timber gable', { roof: 'gable', cap: 1, frame: 'wood' }, 1.3),
        V('lenktas', 'Lenktas stogas', 'Arched roof', { roof: 'arch', cap: 1, frame: 'steel' }, 1.35),
        V('zalias', 'Žaliu stogu', 'Green roof', { roof: 'flat', cap: 1, frame: 'steel', green: 1 }, 1.7),
        V('saules-moduliai', 'Su saulės moduliais', 'With solar modules', { roof: 'shed', cap: 1, frame: 'steel', solar: 1 }, 1.9),
        V('polikarbonatas', 'Su polikarbonato stogu', 'Polycarbonate roof', { roof: 'flat', cap: 1, frame: 'alu', poly: 1 }, 1.0),
        V('su-sandeliu', 'Su sandėliuku gale', 'With storage at the back', { roof: 'flat', cap: 1, frame: 'wood', storage: 1 }, 1.6),
        V('dvi-vietos-medis', 'Dvi vietos, mediena', 'Two bays, timber', { roof: 'gable', cap: 2, frame: 'wood', w: 560 }, 2.0),
        V('uzdara-siena', 'Su šonine mediena siena', 'With a timber side wall', { roof: 'shed', cap: 1, frame: 'wood', sidewall: 1 }, 1.35),
        V('platus-3-vietos', 'Trys vietos, plienas', 'Three bays, steel', { roof: 'flat', cap: 3, frame: 'steel', w: 810 }, 2.6),
      ],
    },
    conservatory: {
      name: 'Žiemos sodas', en: 'Conservatory', level: 'ground', w: 400, d: 300, h: 280, anchor: 'wall', codes: 'glazed',
      variants: [
        V('vienslaitis-aliuminis', 'Vienšlaitis aliuminio', 'Lean-to aluminium', { roof: 'lean', base: 'brick', frame: '#3a3d41' }),
        V('dvislaitis-baltas', 'Dvišlaitis baltas', 'Gable white', { roof: 'gable', base: 'brick', frame: '#f1f0ea' }, 1.25),
        V('valminis-victorian', 'Valminis (Viktorijos tipo)', 'Hip (Victorian)', { roof: 'hip', base: 'brick', frame: '#f1f0ea' }, 1.5),
        V('daugiakampis', 'Daugiakampis (5 sienų)', 'Polygonal (5 facets)', { roof: 'polygon', base: 'brick', frame: '#3a3d41' }, 1.7),
        V('plokscias-stiklo-dezute', 'Plokščias stiklinis „dėžutė“', 'Flat-roof glass box', { roof: 'flat', base: 'none', frame: '#15171a' }, 1.45),
        V('lenktas', 'Lenktas stiklinis stogas', 'Curved glass roof', { roof: 'curved', base: 'none', frame: '#3a3d41' }, 1.9),
        V('mediniu-remu', 'Medinių rėmų', 'Timber-framed', { roof: 'lean', base: 'brick', frame: '#8b6a45' }, 1.1),
        V('su-muriniu-cokoliu', 'Su aukštu mūro cokoliu', 'With a tall brick dwarf wall', { roof: 'gable', base: 'brick', frame: '#3a3d41', baseH: 90 }, 1.2),
        V('pilnas-stiklas', 'Pilnai stiklinis (iki žemės)', 'Full height glass', { roof: 'lean', base: 'none', frame: '#2f3338' }, 1.5),
        V('didelis-5m', 'Didelis (5 × 4 m)', 'Large (5 × 4 m)', { roof: 'gable', base: 'brick', frame: '#3a3d41', w: 500, d: 400 }, 1.4),
        V('mazas-3m', 'Mažas (3 × 2,5 m)', 'Small (3 × 2.5 m)', { roof: 'lean', base: 'brick', frame: '#3a3d41', w: 300, d: 250 }, 0.9),
        V('dvigubas-stogas', 'Su dvigubu šlaitu ir kraigu', 'Double pitch with ridge lantern', { roof: 'gable', base: 'none', frame: '#f1f0ea', lantern: 1 }, 1.6),
      ],
    },
    cornerwin: {
      name: 'Kampinis / panoraminis langas', en: 'Corner / panoramic window', level: 'ground', w: 300, d: 14, h: 220, anchor: 'corner', codes: 'glazed',
      variants: [
        V('bekraste-jungtis', 'Kampinis, bekraštė jungtis', 'Corner, frameless joint', { frame: '#15171a', joint: 'frameless', w: 240 }, 1.5),
        V('su-stulpeliu', 'Kampinis su stulpeliu', 'Corner with mullion', { frame: '#2f3338', joint: 'mullion', w: 240 }),
        V('kampinis-zemas', 'Žemas kampinis (virš stalo)', 'Low corner (above desk)', { frame: '#2f3338', joint: 'frameless', w: 220, h: 120, y: 90 }, 1.0),
        V('kampinis-grindu', 'Kampinis iki grindų', 'Floor-to-ceiling corner', { frame: '#15171a', joint: 'frameless', w: 260, h: 250, y: 0 }, 1.9),
        V('panoramine-4m', 'Panoraminis fiksuotas 4 m', 'Panoramic fixed 4 m', { frame: '#15171a', joint: 'none', w: 400, h: 230, y: 0, single: 1 }, 2.2),
        V('panoramine-6m', 'Panoraminis 6 m su plonais profiliais', 'Panoramic 6 m slim frames', { frame: '#15171a', joint: 'none', w: 600, h: 240, y: 0, single: 1 }, 3.3),
        V('juosta-aukstai', 'Juostinis (horizontali juosta)', 'Ribbon (horizontal band)', { frame: '#3a3d41', joint: 'none', w: 500, h: 90, y: 130, single: 1 }, 1.4),
        V('baltas-remas', 'Kampinis baltu rėmu', 'Corner, white frame', { frame: '#f1f0ea', joint: 'mullion', w: 240 }, 1.05),
        V('mediena', 'Kampinis medinis', 'Corner, timber', { frame: '#8b6a45', joint: 'mullion', w: 240 }, 1.2),
        V('trys-dalys', 'Panoraminis su trimis stumdomomis dalimis', 'Panoramic, three sliding panels', { frame: '#2f3338', joint: 'none', w: 450, h: 230, y: 0, single: 1, panels: 3 }, 2.6),
        V('didelis-kampinis', 'Didelis kampinis (3,6 m)', 'Large corner (3.6 m)', { frame: '#15171a', joint: 'frameless', w: 360, h: 240, y: 0 }, 2.3),
      ],
    },
    colonnade: {
      name: 'Kolonada', en: 'Colonnade', level: 'ground', w: 360, d: 60, h: 290, anchor: 'entrance', codes: 'columns',
      variants: [
        V('apvalios-baltos', 'Apvalios baltos kolonos', 'Round white columns', { col: 'round', n: 3, beam: 'plain', rc: '#f1f0ea' }, 1.0),
        V('kvadratines-karnizas', 'Kvadratinės tinkuotos su karnizu', 'Square rendered with cornice', { col: 'square', n: 3, beam: 'cornice', rc: '#ece8df' }, 1.0),
        V('doriskos-fronton', 'Doriškos su frontonu', 'Doric with pediment', { col: 'doric', n: 4, beam: 'pediment', rc: '#f1f0ea', w: 480, h: 320 }, 1.0),
        V('plienines-juodos', 'Plieninės juodos (plonos)', 'Black steel (slim)', { col: 'steel', n: 3, beam: 'steel', rc: '#15171a' }, 0.45),
        V('medines', 'Medinės kvadratinės', 'Timber square posts', { col: 'timber', n: 3, beam: 'timber', rc: '#8a6a46', w: 300 }, 0.4),
        V('dvigubos', 'Dvigubos (poros)', 'Paired columns', { col: 'round', n: 3, twin: 1, beam: 'cornice', rc: '#f1f0ea', w: 420 }, 1.7),
        V('pilastrai', 'Pilastrai ant sienos', 'Pilasters on the wall', { col: 'pilaster', n: 4, beam: 'cornice', rc: '#ece8df', d: 24, w: 420 }, 0.5),
        V('klinkerio-stulpai', 'Klinkerio stulpai', 'Brick piers', { col: 'brick', n: 3, beam: 'plain', rc: '#9a4a34', w: 360 }, 0.9),
        V('akmens-aukstos', 'Aukštos akmens kolonos (3,3 m)', 'Tall stone columns (3.3 m)', { col: 'round', n: 3, beam: 'cornice', rc: '#cfc9bd', h: 330 }, 1.5),
        V('dvi-kolonos-fronton', 'Dvi kolonos su frontonu (prieangio)', 'Two columns with pediment (porch)', { col: 'round', n: 2, beam: 'pediment', rc: '#f1f0ea', w: 260, h: 300 }, 1.0),
        V('ilga-galerija', 'Ilga galerija (6 kolonos, 7 m)', 'Long gallery (6 columns, 7 m)', { col: 'round', n: 6, beam: 'plain', rc: '#f1f0ea', w: 700 }, 1.0),
        V('betonines', 'Betoninės kvadratinės', 'Concrete square columns', { col: 'square', n: 3, beam: 'plain', rc: '#a9a7a1' }, 0.9),
        // DVARO PORTIKAS (6–12 m, 4–6 kolonos): kolonų skaičius, skersmuo, aukštis, frontono aukštis, balkonas virš ir laiptai – laisvi laukai (n, cd, h, rise, bal, steps)
        V('portikas-dvaro', 'Dvaro portikas (4 kolonos, frontonas, laiptai)', 'Manor portico (4 columns, pediment, steps)', { col: 'doric', n: 4, beam: 'pediment', rc: '#efece4', w: 800, d: 300, h: 520, cd: 44, big: 1, steps: 1 }, 3.2),
        V('portikas-2-aukstu', 'Dviejų aukštų portikas (6 kolonos, frontonas)', 'Two-storey portico (6 columns, pediment)', { col: 'doric', n: 6, beam: 'pediment', rc: '#efece4', w: 1100, d: 350, h: 700, cd: 52, big: 1, steps: 1 }, 5.5),
        V('portikas-balkonas', 'Portikas su balkonu virš (4 kolonos)', 'Portico with balcony above (4 columns)', { col: 'round', n: 4, beam: 'cornice', rc: '#efece4', w: 800, d: 300, h: 300, cd: 40, big: 1, bal: 1, steps: 1 }, 3.0),
      ],
    },
    arcade: {
      name: 'Arka / arkada', en: 'Arch / arcade', level: 'ground', w: 400, d: 90, h: 290, anchor: 'wall', codes: 'arches',
      variants: [
        V('viena-apvali', 'Viena apvali arka', 'Single round arch', { n: 1, shape: 'round', pier: 'plaster', w: 260 }, 1.0),
        V('trys-apvalios', 'Trys apvalios arkos', 'Three round arches', { n: 3, shape: 'round', pier: 'plaster', w: 480 }, 1.0),
        V('segmentine', 'Segmentinė (3 angos)', 'Segmental (3 openings)', { n: 3, shape: 'segment', pier: 'plaster', w: 480 }, 0.9),
        V('gotikine', 'Smailiosios (gotikinės) 2 angos', 'Pointed (Gothic) 2 openings', { n: 2, shape: 'pointed', pier: 'stone', w: 360 }, 1.2),
        V('klinkerio-4', 'Klinkerio arkada (4 angos)', 'Brick arcade (4 openings)', { n: 4, shape: 'round', pier: 'brick', w: 560 }, 1.0),
        V('akmens-3', 'Akmens arkada (3 angos)', 'Stone arcade (3 openings)', { n: 3, shape: 'round', pier: 'stone', w: 480 }, 1.6),
        V('su-stogu', 'Su plokščiu stogu (dengtas takas)', 'With flat roof (covered walkway)', { n: 3, shape: 'round', pier: 'plaster', w: 480, roof: 1 }, 1.4),
        V('siaura-auksta', 'Siaura aukšta arka (įėjimo)', 'Narrow tall arch (entrance)', { n: 1, shape: 'round', pier: 'plaster', w: 180, h: 320 }, 0.9),
        V('platus-segmentas', 'Plati segmentinė viena anga', 'Wide single segmental opening', { n: 1, shape: 'segment', pier: 'plaster', w: 360 }, 0.9),
        V('keturios-smailios', 'Keturios smailios (balta)', 'Four pointed (white)', { n: 4, shape: 'pointed', pier: 'plaster', w: 560 }, 1.3),
        V('dvi-mediniu-pastu', 'Dvi arkos su mediniais postais', 'Two arches with timber posts', { n: 2, shape: 'round', pier: 'timber', w: 360 }, 0.8),
        V('uzdara-nisa', 'Arka-niša prie sienos (dekoratyvinė)', 'Decorative wall niche arch', { n: 1, shape: 'round', pier: 'plaster', w: 220, d: 30, niche: 1 }, 0.5),
      ],
    },
    facelight: {
      name: 'Fasado šviestuvas', en: 'Facade light', level: 'ground', w: 18, d: 16, h: 215, anchor: 'entrance', codes: 'light',
      variants: [
        V('cilindras-aukstyn-zemyn', 'Cilindras (šviečia aukštyn ir žemyn), juodas', 'Cylinder up/down, black', { kind: 'cyl', rc: '#1f2124', lm: 380 }, 1.0),
        V('cilindras-baltas', 'Cilindras, baltas', 'Cylinder, white', { kind: 'cyl', rc: '#efefec', lm: 380 }, 1.0),
        V('zibintas-juodas', 'Klasikinis žibintas, juodas', 'Classic lantern, black', { kind: 'lantern', rc: '#1f2124', lm: 450 }, 1.6),
        V('zibintas-varis', 'Žibintas, žalvaris / varis', 'Lantern, brass / copper', { kind: 'lantern', rc: '#9a6b3a', lm: 450 }, 2.4),
        V('iplaktas-apvalus', 'Apvalus „bulkhead“ (IP44), pilkas', 'Round bulkhead (IP44), grey', { kind: 'bulkhead', rc: '#8d9196', lm: 600 }, 0.8),
        V('kvadratinis-juodas', 'Kvadratinis su vertikalia plyša', 'Square with vertical slit', { kind: 'box', rc: '#15171a', lm: 350 }, 1.1),
        V('sviesos-juosta', 'Vertikali LED juosta (60 cm)', 'Vertical LED bar (60 cm)', { kind: 'bar', rc: '#2f3338', lm: 700, w: 6, h: 215 }, 1.5),
        V('gervele-lempa', 'Lenkta „barn“ lempa su gaubtu', 'Gooseneck barn lamp', { kind: 'barn', rc: '#1f2124', lm: 800, w: 30 }, 1.7),
        V('rutulys-opalinis', 'Opalinis rutulys', 'Opal globe', { kind: 'globe', rc: '#e8e6df', lm: 420 }, 1.0),
        V('prozektorius-judesio', 'Prožektorius su judesio jutikliu', 'Floodlight with motion sensor', { kind: 'flood', rc: '#2a2c30', lm: 1800, h: 250, w: 22 }, 1.4),
        V('dvigubas-kryptinis', 'Dvigubas kryptinis (du žibintai)', 'Twin directional spots', { kind: 'twin', rc: '#2f3338', lm: 900, w: 24 }, 1.3),
        V('mini-led-sienoje', 'Mažas įleidžiamas LED žymeklis', 'Small recessed LED marker', { kind: 'marker', rc: '#2f3338', lm: 120, h: 60, w: 8 }, 0.5),
      ],
    },
    evcharger: {
      name: 'Elektromobilio įkroviklis (lauke)', en: 'EV charger (outdoor)', level: 'ground', w: 30, d: 16, h: 125, anchor: 'garage', codes: 'ev',
      variants: [
        V('sieninis-7kw-baltas', 'Sieninis 7,4 kW, baltas', 'Wall box 7.4 kW, white', { kind: 'box', rc: '#f1f1ee', kw: 7.4 }, 0.85),
        V('sieninis-11kw-juodas', 'Sieninis 11 kW, juodas', 'Wall box 11 kW, black', { kind: 'box', rc: '#1f2124', kw: 11 }, 1.0),
        V('sieninis-22kw-kabelis', 'Sieninis 22 kW su kabeliu ir laikikliu', 'Wall box 22 kW with cable holder', { kind: 'cable', rc: '#2f3338', kw: 22 }, 1.5),
        V('kompaktinis-mini', 'Kompaktiškas (mažas) 7,4 kW', 'Compact 7.4 kW', { kind: 'mini', rc: '#d9dadb', kw: 7.4, w: 22, h: 40 }, 0.8),
        V('stulpelis-vienas', 'Stulpelis ant pamato, 11 kW', 'Pedestal, 11 kW', { kind: 'post', rc: '#2f3338', kw: 11, w: 24, d: 22, h: 140, ground: 1 }, 1.45),
        V('stulpelis-dvigubas', 'Dvigubas stulpelis (2 automobiliai)', 'Twin pedestal (2 cars)', { kind: 'post2', rc: '#2f3338', kw: 22, w: 36, d: 22, h: 140, ground: 1 }, 2.3),
        V('su-stogeliu', 'Sieninis su apsauginiu stogeliu', 'Wall box with weather canopy', { kind: 'canopy', rc: '#f1f1ee', kw: 11 }, 1.15),
        V('sieninis-11kw-antracitas', 'Sieninis 11 kW, antracitas', 'Wall box 11 kW, anthracite', { kind: 'box', rc: '#4a4d52', kw: 11 }, 1.0),
        V('sieninis-7kw-sidabrinis', 'Sieninis 7,4 kW, sidabrinis', 'Wall box 7.4 kW, silver', { kind: 'box', rc: '#b9bcc0', kw: 7.4 }, 0.9),
        V('i-fasada-itaisytas', 'Įleistas į sieną (skydelis)', 'Flush wall-recessed panel', { kind: 'flush', rc: '#15171a', kw: 11, w: 26, h: 130 }, 1.3),
      ],
    },
    outlet: {
      name: 'Lauko elektros lizdas', en: 'Outdoor power socket', level: 'ground', w: 12, d: 8, h: 45, anchor: 'wall', codes: 'socket',
      variants: [
        V('vienas-ip44-pilkas', 'Vienas lizdas IP44, pilkas', 'Single socket IP44, grey', { kind: 'single', rc: '#8d9196' }, 1.0),
        V('dvigubas-ip44', 'Dvigubas lizdas IP44', 'Double socket IP44', { kind: 'double', rc: '#8d9196', w: 12, h: 45 }, 1.7),
        V('su-dangteliu-baltas', 'Su atverčiamu dangteliu, baltas', 'With flip cover, white', { kind: 'cover', rc: '#efefec' }, 1.1),
        V('juodas-modernus', 'Juodas modernus', 'Black modern', { kind: 'single', rc: '#1b1c1e' }, 1.2),
        V('terasos-aukstas', 'Terasai (1,2 m aukštyje)', 'Terrace height (1.2 m)', { kind: 'single', rc: '#8d9196', h: 120 }, 1.0),
        V('trifazis-400v', 'Trifazis 400 V (CEE, raudonas)', 'Three-phase 400 V (CEE, red)', { kind: 'cee', rc: '#b3261e', w: 16, d: 12 }, 1.0),
        V('dvigubas-juodas', 'Dvigubas lizdas IP44, juodas', 'Double socket IP44, black', { kind: 'double', rc: '#1b1c1e', w: 12, h: 45 }, 1.9),
        V('vienas-antracitas', 'Vienas lizdas IP44, antracitas', 'Single socket IP44, anthracite', { kind: 'single', rc: '#4a4d52' }, 1.1),
        V('lizdas-usb', 'Lizdas su USB', 'Socket with USB', { kind: 'usb', rc: '#8d9196' }, 1.3),
        V('stulpelis-3-lizdai', 'Stulpelis su 3 lizdais (sode)', 'Garden pedestal, 3 sockets', { kind: 'post3', rc: '#2f3338', w: 14, d: 14, h: 75, ground: 1 }, 2.6),
      ],
    },
  };
  // EN vertimai dinaminiams pavadinimams (skydelis naudoja t())
  const en = {};
  Object.keys(TYPES).forEach((k) => { const T = TYPES[k]; en[T.name] = T.en; T.variants.forEach((v) => { en[v.name] = v.en; }); });
  N.I18N = N.I18N || {};
  N.I18N.en = Object.assign(N.I18N.en || {}, en);

  const G = () => N.G;
  const e2 = (p) => ((p.settings && p.settings.extWall) || 40) / 2;
  const tops = (p) => N.topLevel ? N.topLevel(p) : 0;
  const list0 = (p) => ((p.exterior && p.exterior.arch) || []).slice();
  /** Plano daiktai iš katalogo grupės „Architektūra“ (N.ITEMS[cat].arch = { type, variant }) – tas pats priestato įrašas, bet vieta paimama iš daikto:
      prisitraukia prie artimiausios išorinės to aukšto sienos (x, y, rot atnaujinami, kad plane atrodytų prie sienos); nutempus – prisitraukia iš naujo. */
  function itemRecs(p) {
    const out = [];
    (p.items || []).forEach((it) => {
      const def = it && N.ITEMS && N.ITEMS[it.cat], A = def && def.arch;
      if (!A || !TYPES[A.type] || !N.levelGeom) return;
      const T = TYPES[A.type], v = variantOf(A.type, it.variant || A.variant), dm = N.itemDims ? N.itemDims(it) : { w: def.w, d: def.d };
      const level = it.level || 0;
      let sn = it.sn;
      if (!sn || Math.abs(sn[0] - it.x) > 0.5 || Math.abs(sn[1] - it.y) > 0.5 || sn[2] !== dm.w || sn[3] !== dm.d || sn[4] !== level || sn[5] !== p._rev) {
        const pl = placeAt(p, A.type, v, [it.x, it.y], level, dm.w);
        if (!pl) return;
        const cx = Math.round(pl.a[0] + pl.u[0] * pl.w / 2 + pl.n[0] * dm.d / 2), cy = Math.round(pl.a[1] + pl.u[1] * pl.w / 2 + pl.n[1] * dm.d / 2);
        it.x = cx; it.y = cy; it.rot = Math.round(Math.atan2(pl.u[1], pl.u[0]) * 180 / Math.PI * 10) / 10;
        sn = it.sn = [cx, cy, dm.w, dm.d, level, p._rev]; it.snPl = pl;
      }
      const pl = it.snPl;
      if (!pl) return;
      const rec = Object.assign({ id: 'it-' + it.id, itemId: it.id, type: A.type, variant: v.id, d: dm.d, h: dm.h || def.h || T.h }, pl, { w: dm.w, level });
      ['trap', 'sill', 'lintel', 'floors', 'roof', 'glass', 'cols', 'cd', 'rise', 'bal', 'steps', 'noDoor'].forEach((k) => { if (it[k] != null) rec[k] = it[k]; }); if (it.ay != null && isFinite(+it.ay)) rec.y = +it.ay; // K19: it.y – daikto vieta PLANE (ne aukštis nuo grindų – anksčiau balkonas kabojo +10 m)
      out.push(rec);
    });
    return out;
  }
  const list = (p) => list0(p).concat(itemRecs(p));
  const variantOf = (type, id) => { const T = TYPES[type]; return T ? (T.variants.find((v) => v.id === id) || T.variants[0]) : null; };
  const dim = (type, v, k) => (v.p[k] != null ? v.p[k] : TYPES[type][k]);
  const F = () => C.facade;
  const SIDEV = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] };

  /** Sienos vieta: { a, u, n, w } pagal pusę ir aukštą; anchor – išorinė anga (durys / langas), kad priestatas būtų centruotas ties ja. */
  function place(p, type, v, spec) {
    const T = TYPES[type], Gm = G(), w = spec.w || dim(type, v, 'w');
    const level = spec.level != null ? spec.level : v.p.level != null ? v.p.level : T.level === 'top' ? Math.max(0, tops(p)) : 0;
    const g = N.levelGeom(p, level), D = SIDEV[spec.side] || SIDEV.S, out = {};
    const ops = F().extOpenings ? F().extOpenings(p).filter((x) => x.li === level) : [];
    const want = (x) => x.n[0] * D[0] + x.n[1] * D[1] > 0.7;
    let anchor = null;
    // erkeris ir pergolė – dienos zonos dalys: be nurodyto lango dedami ties svetaine toje pusėje (ne ties plačiausiu kito kambario langu ar ilgiausios sienos viduriu)
    if ((type === 'bay' || type === 'pergola') && !spec.opening) {
      const onLv = p.rooms.filter((r) => r.level === level && r.pts.length >= 3), main = onLv.filter((r) => r.type === 'living' || /svetain/i.test(r.name || ''));
      const day = main.length ? main : onLv.filter((r) => r.type === 'kitchen' || r.type === 'dining'); // be atskiros svetainės – virtuvė / valgomasis
      const inDay = (q) => day.some((r) => Gm.inPoly(q, r.pts));
      if (type === 'bay') anchor = ops.filter((x) => x.o.kind === 'window' && want(x) && inDay([x.c[0] - x.n[0] * ((x.t || 30) / 2 + 10), x.c[1] - x.n[1] * ((x.t || 30) / 2 + 10)])).sort((m, k) => k.o.w - m.o.w)[0];
      if (!anchor) {
        let best = null; // ilgiausia išorinė svetainės kraštinė toje pusėje
        day.forEach((r) => r.pts.forEach((u, i) => {
          const q = r.pts[(i + 1) % r.pts.length], L = Gm.dist(u, q), m = [(u[0] + q[0]) / 2, (u[1] + q[1]) / 2], out = [m[0] + D[0] * 30, m[1] + D[1] * 30];
          if (L < Math.min(w, 250) || Math.abs((q[0] - u[0]) * D[0] + (q[1] - u[1]) * D[1]) > 1) return;
          if (!Gm.inPoly([m[0] - D[0] * 10, m[1] - D[1] * 10], r.pts) || p.rooms.some((o) => o.level === level && !N.isOutdoor(o) && Gm.inPoly(out, o.pts))) return;
          if (!best || L > best.L) best = { L, m };
        }));
        const at = best && placeAt(p, type, v, best.m, level, w);
        if (at) return at;
      }
    }
    if (spec.opening) anchor = ops.find((x) => x.o.id === spec.opening);
    else if (T.anchor === 'door' || T.anchor === 'entrance') anchor = ops.filter((x) => x.o.kind === 'door' && (T.anchor === 'entrance' ? !/garage/.test(x.o.type) : true) && (spec.side ? want(x) : true))[0];
    else if (T.anchor === 'window' && !anchor) anchor = ops.filter((x) => x.o.kind === 'window' && (spec.side ? want(x) : true)).sort((a, b) => b.o.w - a.o.w)[0];
    if (!anchor && T.anchor === 'garage') { // šalia garažo vartų (kitoje pusėje nuo durų plokštės), 35 cm nuo staktos
      const gd = ops.find((x) => x.o.kind === 'door' && /garage/.test(x.o.type || '') && (!spec.side || want(x)));
      if (gd) { const t0 = gd.t || e2(p) * 2, off = gd.o.w / 2 + 35 + w / 2; return { level, a: [Math.round(gd.c[0] + gd.n[0] * t0 / 2 + gd.u[0] * (off - w / 2)), Math.round(gd.c[1] + gd.n[1] * t0 / 2 + gd.u[1] * (off - w / 2))], u: gd.u, n: gd.n, w, garage: gd.o.id, y: 0 }; }
    }
    if (anchor && (!spec.side || want(anchor) || spec.opening)) {
      const x = anchor, t0 = x.t || e2(p) * 2;
      return { level, a: [Math.round(x.c[0] + x.n[0] * t0 / 2 - x.u[0] * w / 2), Math.round(x.c[1] + x.n[1] * t0 / 2 - x.u[1] * w / 2)], u: x.u, n: x.n, w, opening: x.o.id, y: x.o.kind === 'window' ? x.o.sill || 0 : 0 };
    }
    // be angos – ilgiausia išorinė siena toje pusėje, centre
    const cand = g.walls.filter((q) => q.ext).map((q) => { const L = Gm.dist(q.a, q.b) || 1, n = F().outward(p, level, q); return { q, L, n, u: [(q.b[0] - q.a[0]) / L, (q.b[1] - q.a[1]) / L], dot: n[0] * D[0] + n[1] * D[1] }; }).filter((c) => c.dot > 0.7).sort((a, b) => b.L - a.L);
    if (!cand.length) return null;
    const c = cand[0], tt = c.q.t || e2(p) * 2, s = Math.max(0, Math.min(c.L - w, c.L / 2 - w / 2));
    // u kryptis – kad w būtų „kairė → dešinė“ žiūrint iš lauko
    let u = c.u, A = [c.q.a[0] + u[0] * s, c.q.a[1] + u[1] * s];
    if (c.n[0] * (-u[1]) + c.n[1] * u[0] < 0) { u = [-u[0], -u[1]]; A = [c.q.b[0] + u[0] * s, c.q.b[1] + u[1] * s]; }
    return { level, a: [Math.round(A[0] + c.n[0] * tt / 2), Math.round(A[1] + c.n[1] * tt / 2)], u, n: c.n, w, y: 0 };
  }
  /** Vieta pagal tašką plane: artimiausia išorinė to aukšto siena (centruota ties tašku, neišeinant už sienos galų). */
  function placeAt(p, type, v, pt, level, w) {
    const g = N.levelGeom(p, level), Gm = G();
    let best = null;
    g.walls.filter((q) => q.ext).forEach((q) => {
      const L = Gm.dist(q.a, q.b) || 1, u0 = [(q.b[0] - q.a[0]) / L, (q.b[1] - q.a[1]) / L];
      const s = (pt[0] - q.a[0]) * u0[0] + (pt[1] - q.a[1]) * u0[1], sc = Math.max(0, Math.min(L, s));
      const d = Math.hypot(q.a[0] + u0[0] * sc - pt[0], q.a[1] + u0[1] * sc - pt[1]);
      if (!best || d < best.d) best = { q, L, u0, d, s };
    });
    if (!best) return null;
    const { q, L, u0 } = best, n0 = F().outward(p, level, q), tt = q.t || e2(p) * 2;
    let u = u0, s0 = Math.max(0, Math.min(L - w, best.s - w / 2)), A = [q.a[0] + u[0] * s0, q.a[1] + u[1] * s0];
    if (n0[0] * (-u[1]) + n0[1] * u[0] < 0) { u = [-u[0], -u[1]]; s0 = Math.max(0, Math.min(L - w, (L - best.s) - w / 2)); A = [q.b[0] + u[0] * s0, q.b[1] + u[1] * s0]; }
    return { level, a: [Math.round(A[0] + n0[0] * tt / 2), Math.round(A[1] + n0[1] * tt / 2)], u, n: n0, w, y: type === 'bay' ? 0 : 0 };
  }
  /** Kampas: pastato pirmo aukšto daugiakampio kampas (corner: 'SE' | 'SW' | 'NE' | 'NW') */
  function placeCorner(p, v, spec) {
    const polys = N.levelPolys(p, 0);
    if (!polys.length) return null;
    const bb = G().bbox([].concat(...polys)), cn = spec.corner || 'SE', sx = /E/.test(cn) ? 1 : -1, sy = /S/.test(cn) ? 1 : -1, ee = e2(p), w = spec.w || dim('cornerwin', v, 'w');
    const cx = sx > 0 ? bb.x1 : bb.x0, cy = sy > 0 ? bb.y1 : bb.y0;
    if (v.p.single) { // panoraminis – viena siena: pusė pagal kampą
      const q = place(p, 'cornerwin', v, Object.assign({}, spec, { side: spec.side || (sy > 0 ? 'S' : 'N') }));
      return q;
    }
    return { level: 0, a: [cx + sx * ee, cy + sy * ee], u: [-sx, 0], n: [0, sy], u2: [0, -sy], n2: [sx, 0], w, corner: cn, y: v.p.y != null ? v.p.y : 90 };
  }

  /** Balkono / prancūziško balkono durys (Ėjimo radinys): priestato plotyje ant sienos turi būti durys iš kambario. Yra durys – nieko nedaroma; yra langas –
      paverčiamas durimis (ta pati vieta, w 90–160, iki grindų); nėra angos – pridedamos balkono durys priestato viduryje. Daroma tik naujai padėtam / perkeltam
      priestatui (src.doorKey), todėl vartotojo ištrintos durys neatsiranda iš naujo. Grąžina pakeistų priestatų skaičių. */
  const DOOR_TYPES = { balcony: 1, juliet: 1 };
  function ensureDoor(p, rec) {
    if (rec.noDoor) return 0; // nauji namai 44: naudotojas nenori automatinių balkono durų
    const ee = e2(p) * 2, u = rec.u, n = rec.n, A = rec.a, w = rec.w;
    const rel = (o) => { const dx = o.x - A[0], dy = o.y - A[1]; return { s: dx * u[0] + dy * u[1], h: dx * n[0] + dy * n[1] }; };
    const onWall = (o) => { if ((o.level || 0) !== rec.level || (o.kind !== 'door' && o.kind !== 'window')) return false; const r = rel(o); return Math.abs(r.h + ee / 2) <= ee / 2 + 6 && r.s > -(o.w || 90) / 2 && r.s < w + (o.w || 90) / 2; };
    const hit = (p.openings || []).filter(onWall).filter((o) => { const r = rel(o); return r.s >= 0 && r.s <= w; });
    const door = hit.find((o) => o.kind === 'door' && !/garage/.test(o.type || ''));
    if (door) { door.balcony = true; return 0; }
    const lv = N.getLevel ? N.getLevel(p, rec.level) : null, H = Math.min(230, ((lv && lv.height) || 280) - 20);
    const dw = w >= 240 || rec.type === 'juliet' && w >= 140 ? 160 : 100, type = dw >= 160 ? 'ext-pvc-double' : 'ext-glass', color = (p.exterior && p.exterior.frame) || '#2f3338';
    const wl = (N.levelGeom(p, rec.level).walls || []).find((q) => { const L = G().dist(q.a, q.b) || 1, r = G().proj(q.a, q.b, [A[0] - n[0] * ee / 2, A[1] - n[1] * ee / 2]); return r.d < ee; });
    let flip = false;
    if (wl) { const L = G().dist(wl.a, wl.b) || 1, nw = [-(wl.b[1] - wl.a[1]) / L, (wl.b[0] - wl.a[0]) / L]; flip = -(n[0] * nw[0] + n[1] * nw[1]) < 0; } // atsidaro į kambarį
    const win = hit.filter((o) => o.kind === 'window').sort((a, b) => (b.w || 0) - (a.w || 0))[0];
    if (win) { // langas → balkono durys (ta pati vieta)
      win.wasWindow = { kind: win.kind, w: win.w, h: win.h, sill: win.sill, style: win.style, frame: win.frame };
      const ww = Math.max(90, Math.min(160, win.w || dw));
      Object.assign(win, { kind: 'door', type: ww >= 150 ? 'ext-pvc-double' : 'ext-glass', w: ww >= 150 ? 160 : Math.max(100, ww), h: H, sill: 0, hinge: 'l', flip, handle: 'lever', color: win.color || color, auto: 'balcony', balcony: true });
      delete win.style; delete win.frame;
      return 1;
    }
    const c = [A[0] + u[0] * w / 2 - n[0] * ee / 2, A[1] + u[1] * w / 2 - n[1] * ee / 2];
    (p.openings = p.openings || []).push({ id: N.uid ? N.uid('o') : 'o' + Math.random().toString(36).slice(2, 8), level: rec.level, kind: 'door', type, x: Math.round(c[0]), y: Math.round(c[1]), w: dw, h: H, sill: 0, hinge: 'l', flip, color, handle: 'lever', auto: 'balcony', balcony: true });
    return 1;
  }
  /** 42 (kritika 15:00 #8): kampinis / panoraminis langas – stiklas buvo uždėtas ant NEPERGRĘŽTOS sienos (už stiklo balta siena). Kiekvienai stiklo kojai sienoje išpjaunama anga (langas „vitrina“, auto:'cornerwin'). */
  function ensureCornerOpenings(p, rec) {
    const ee = e2(p), u1 = rec.u, n1 = rec.n, legs = [[u1, n1]]; if (rec.u2 && rec.n2) legs.push([rec.u2, rec.n2]);
    const A = rec.a, H = rec.h || 220, y0 = rec.y != null ? rec.y : 90, color = (p.exterior && p.exterior.frame) || undefined, walls = (N.levelGeom(p, rec.level).walls || []).filter((w) => w.ext);
    let made = 0;
    legs.forEach(([u, n]) => {
      const s0 = rec.corner ? ee * 2 + 10 : 20, w = Math.max(60, rec.w - s0 - (rec.corner ? 10 : 20));
      const c = [A[0] + u[0] * (s0 + w / 2) - n[0] * ee, A[1] + u[1] * (s0 + w / 2) - n[1] * ee];
      const hit = walls.map((q) => G().proj(q.a, q.b, c)).filter(Boolean).sort((x, y) => x.d - y.d)[0]; if (!hit || hit.d > ee + 8) return;
      (p.openings = p.openings || []).push({ id: N.uid ? N.uid('o') : 'o' + Math.random().toString(36).slice(2, 8), level: rec.level, kind: 'window', x: Math.round(c[0]), y: Math.round(c[1]), w: Math.round(w), h: Math.round(H), sill: Math.round(y0), style: 'vitrina', frame: 'pvc', color, auto: 'cornerwin', cw: rec.id });
      made++;
    });
    return made;
  }
  function syncCornerWins(p) {
    let n = 0; const ids = new Set();
    list(p).forEach((rec) => {
      if (rec.type !== 'cornerwin' || !rec.a || !rec.u) return; ids.add(rec.id);
      const src = ((p.exterior || {}).arch || []).find((q) => q.id === rec.id); if (!src) return;
      const key = [rec.a[0], rec.a[1], rec.level, rec.w, rec.h, rec.y, rec.corner].join(',');
      if (src.cwKey === key) return;
      p.openings = (p.openings || []).filter((o) => !(o.auto === 'cornerwin' && o.cw === rec.id)); src.cwKey = key;
      try { n += ensureCornerOpenings(p, rec) || 1; } catch (e) { console.warn('kampinis langas', e); }
    });
    const before = (p.openings || []).length; p.openings = (p.openings || []).filter((o) => o.auto !== 'cornerwin' || ids.has(o.cw)); if (p.openings.length !== before) n++;
    return n;
  }
  function syncDoors(p) {
    let n = 0;
    try { n += syncCornerWins(p); } catch (e) { console.warn(e); }
    list(p).forEach((rec) => {
      if (!DOOR_TYPES[rec.type] || !rec.a || !rec.u) return;
      const src = rec.itemId ? (p.items || []).find((i) => i.id === rec.itemId) : ((p.exterior || {}).arch || []).find((q) => q.id === rec.id);
      if (!src) return;
      const key = [rec.a[0], rec.a[1], rec.level, rec.w].join(',');
      if (src.doorKey === key) return;
      src.doorKey = key;
      try { n += ensureDoor(p, rec); } catch (e) { console.warn('balkono durys', e); }
    });
    if (n) { p._rev = (p._rev || 0) + 1; if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p); }
    return n;
  }

  /** Saulės elektrinė ↔ inžinerija: išorės 3D modelio galia (kWp) įrašoma į p.utilities.solar (Statybininkas / normos / sąmatos ELE-06 skaito ją), o inverteris
      auto-daiktu „pv-inverter“ pastatomas garaže (kitaip techninėje / pirmo aukšto patalpoje). Kviečiama iš N.App.commit (isore-arch-items.js) ir skydelio. */
  function placeOnWall(p, room, w, d) {
    const G2 = G(), pts = room.pts, ops = (p.openings || []).filter((o) => (o.level || 0) === (room.level || 0));
    const edges = pts.map((a, i) => { const b = pts[(i + 1) % pts.length], L = G2.dist(a, b); return { a, b, L }; }).filter((e) => e.L >= w + 30).sort((x, y) => y.L - x.L);
    for (const e of edges) {
      const u = [(e.b[0] - e.a[0]) / e.L, (e.b[1] - e.a[1]) / e.L];
      let n = [-u[1], u[0]]; const mid = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2];
      if (!G2.inPoly([mid[0] + n[0] * 15, mid[1] + n[1] * 15], pts)) n = [-n[0], -n[1]];
      for (const t of [0.5, 0.3, 0.7, 0.15, 0.85]) {
        const c = [e.a[0] + u[0] * e.L * t, e.a[1] + u[1] * e.L * t];
        if (ops.some((o) => Math.hypot(o.x - c[0], o.y - c[1]) < (o.w || 90) / 2 + w / 2 + 25)) continue;
        return { x: Math.round(c[0] + n[0] * (d / 2 + 2)), y: Math.round(c[1] + n[1] * (d / 2 + 2)), rot: Math.round(Math.atan2(-n[0], n[1]) * 180 / Math.PI * 10) / 10 };
      }
    }
    return null;
  }
  function syncPv(p) {
    const ex = p.exterior || {}, sol = ex.solar;
    let changed = false;
    p.items = p.items || [];
    const have = p.items.find((i) => i.cat === 'pv-inverter' && i.auto === 'pv');
    if (sol && F() && F().solarModel) {
      const m = F().solarModel(p), U = p.utilities = p.utilities || {};
      if (m.n > 0) {
        if (!sol.syncU) { sol.prevU = +U.solar || 0; sol.syncU = true; } if (U.pvPrev == null) U.pvPrev = sol.prevU;
        const kw = +m.kW.toFixed(1);
        if (+U.solar !== kw) { U.solar = kw; changed = true; }
        if (!have) {
          const rooms = (p.rooms || []).filter((r) => (r.level || 0) === 0 && r.pts && r.pts.length >= 3 && !(N.isOutdoor && N.isOutdoor(r)));
          const pick = rooms.find((r) => r.type === 'garage') || rooms.find((r) => r.type === 'tech') || rooms.find((r) => r.type === 'storage') || rooms[0];
          const def = (N.ITEMS || {})['pv-inverter'], pos = pick && def ? placeOnWall(p, pick, def.w, def.d) : null;
          if (pos) { p.items.push(Object.assign({ id: N.uid ? N.uid('i') : 'i' + Math.random().toString(36).slice(2, 8), level: 0, cat: 'pv-inverter', auto: 'pv' }, pos)); changed = true; }
        }
      }
    } else {
      if (have) { p.items = p.items.filter((i) => i !== have); changed = true; }
      const U2 = p.utilities; if (!sol && U2 && U2.pvPrev != null) { U2.solar = U2.pvPrev; delete U2.pvPrev; changed = true; }
    }
    if (changed) { p._rev = (p._rev || 0) + 1; if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p); }
    return changed;
  }

  /* ---------- Stogo priedai: sniego užtvarai per visą karnizą (p.exterior.snowRoof) ir stogo lipynė (p.exterior.roofLadder) ---------- */
  const SNOW_STYLES = { tube: ['Vamzdiniai (1 eilė)', 'Tubular (1 row)', 1.0, 1], tube2: ['Vamzdiniai (2 eilės)', 'Tubular (2 rows)', 1.0, 2], grille: ['Grotelės (tinklelis)', 'Grille / mesh', 1.5, 1], hooks: ['Kabliai / ledlaužiai (ruožai)', 'Snow hooks (segments)', 0.7, 1] };
  const LADDER_STYLES = { galv: ['Cinkuota', 'Galvanised', 1.0], black: ['Juoda (dažyta)', 'Black (painted)', 1.15] };
  Object.values(SNOW_STYLES).concat(Object.values(LADDER_STYLES)).forEach(([lt, e]) => { en[lt] = e; });
  Object.assign(en, { 'Sniego užtvarai ant stogo': 'Roof snow guards', 'Stogo lipynė': 'Roof ladder', 'Kaminas': 'Chimney' });
  N.I18N.en = Object.assign(N.I18N.en, en);
  /** Karnizo grandinės (iš N.Core.facade.gutters): [{ roof, pts:[[x, y, z]…], closed }]. */
  function eaveChains(p) {
    const g = F() && F().gutters ? F().gutters(p) : null, out = [];
    if (!g || g.legacy || !g.runs) return out;
    g.runs.forEach((run) => (run.parts || [run]).forEach((ch) => { if (ch.pts && ch.pts.length >= 2) out.push({ roof: run.roof, pts: ch.pts.map((q) => [q[0], q[1], q[2] || 0]), closed: !!ch.closed }); }));
    return out;
  }
  function eaveLength(p) { return eaveChains(p).reduce((s2, ch) => { let L = 0; for (let i = 0; i < ch.pts.length - 1; i++) L += G().dist(ch.pts[i], ch.pts[i + 1]); if (ch.closed && ch.pts.length > 2) L += G().dist(ch.pts[ch.pts.length - 1], ch.pts[0]); return s2 + L; }, 0) / 100; }
  /** Stogo lipynė: šlaito parinkimas (su kaminu – tas šlaitas, kitaip didžiausias šlaitas, atsuktas nuo įėjimo) ir linija nuo karnizo iki kraigo: { a, b:[x,y,z] cm, len m, roof, up:[dx,dy] }. */
  function roofLadder(p) {
    const R = N.RoofGeo; if (!R || !R.model) return null;
    const m = R.model(p), G2 = G(), chs = (p.roof && p.roof.chimneys) || [];
    let ent = null; try { const x = F().extOpenings(p).find((q) => q.o.kind === 'door' && !/garage/.test(q.o.type || '')); ent = x ? x.n : null; } catch (e) { ent = null; }
    let best = null;
    m.roofs.forEach((r) => { if (!r.pitched) return; (r.faces || []).forEach((f) => {
      if (!f.pl || !f.P2 || f.P2.length < 3) return;
      const gl = Math.hypot(f.pl.a, f.pl.b); if (gl < 0.14) return;
      const area = Math.abs(G2.area ? G2.area(f.P2) : G2.absArea(f.P2)), face = [-f.pl.a / gl, -f.pl.b / gl], hasCh = chs.some((c) => G2.inPoly([c.x, c.y], f.P2));
      const score = (hasCh ? 1e9 : 0) + area * (ent ? 1.6 - (face[0] * ent[0] + face[1] * ent[1]) : 1);
      if (!best || score > best.score) best = { score, f, gl, r, hasCh };
    }); });
    if (!best) return null;
    const { f, gl, r } = best, up = [f.pl.a / gl, f.pl.b / gl], u = [-up[1], up[0]];
    const ss = f.P2.map((q) => q[0] * u[0] + q[1] * u[1]), ts = f.P2.map((q) => q[0] * up[0] + q[1] * up[1]);
    const s0 = Math.min(...ss), s1 = Math.max(...ss), t0 = Math.min(...ts), t1 = Math.max(...ts);
    const ch = chs.find((c) => G2.inPoly([c.x, c.y], f.P2));
    let sPos = ch ? ch.x * u[0] + ch.y * u[1] + (ch.w || 51) / 2 + 55 : s0 + Math.min(120, (s1 - s0) / 4);
    sPos = Math.max(s0 + 60, Math.min(s1 - 60, sPos));
    const P = (s2, t) => [s2 * u[0] + t * up[0], s2 * u[1] + t * up[1]], Z = (q) => f.pl.a * q[0] + f.pl.b * q[1] + f.pl.c;
    // linijos galai – tik ten, kur taškas lieka šlaito kontūre (kraigo link trumpinama)
    const inside = (q) => G2.inPoly(q, f.P2);
    let ta = t0 + 28, tb = t1 - 35;
    while (tb > ta + 80 && !inside(P(sPos, tb))) tb -= 15;
    while (ta < tb - 80 && !inside(P(sPos, ta))) ta += 15;
    if (tb - ta < 120) return null;
    const qa = P(sPos, ta), qb = P(sPos, tb), A = [qa[0], qa[1], Z(qa)], B = [qb[0], qb[1], Z(qb)];
    return { a: A, b: B, len: Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) / 100, roof: r.id, up, u, face: f };
  }
  function roofAccLines(p) {
    const ex = p.exterior || {}, out = [], PB = C.PriceBook, has = (c) => !PB || !PB.get || !!PB.get(c);
    if (ex.snowRoof && ex.snowRoof.style && has('STD-25')) {
      const st = SNOW_STYLES[ex.snowRoof.style] || SNOW_STYLES.tube, rows = st[3], L = eaveLength(p) * rows;
      if (L > 0.5) { const b = { f: `${t('Sniego užtvarai ant stogo')} – ${t(st[0])}: karnizo ilgis ${(L / rows).toFixed(1).replace('.', ',')} m × ${rows} eil. (prielaida – tikslinama)`, el: [{ k: 'roof' }] }; out.push({ stage: 'roof', code: 'STD-25', qty: +L.toFixed(1), unit: 'm', basis: b, el: b.el, name: t('Sniego užtvarai ant stogo') + ' – ' + t(st[0]), mult: st[2] !== 1 ? st[2] : undefined, opts: { b, name: t('Sniego užtvarai ant stogo') + ' – ' + t(st[0]), mult: st[2] !== 1 ? st[2] : undefined } }); }
    }
    if (ex.roofLadder && ex.roofLadder.style) {
      const lad = roofLadder(p), st = LADDER_STYLES[ex.roofLadder.style] || LADDER_STYLES.galv, code = has('STD-26') ? 'STD-26' : 'STD-25', mm = code === 'STD-26' ? 1 : 4; // STD-26 – siūlomas KAINOS kodas (→ K); kol jo nėra – STD-25 × 4 (prielaida)
      if (lad && has(code)) { const nm = t('Stogo lipynė') + ' – ' + t(st[0]), b = { f: `${nm}: ${lad.len.toFixed(1).replace('.', ',')} m` + (code === 'STD-25' ? ' (kainos kodo nėra – STD-25 × 4, prielaida – tikslinama)' : ''), el: [{ k: 'roof' }] }; out.push({ stage: 'roof', code, qty: +lad.len.toFixed(1), unit: 'm', basis: b, el: b.el, name: nm, mult: +(st[2] * mm).toFixed(2), opts: { b, name: nm, mult: +(st[2] * mm).toFixed(2) } }); }
    }
    return out;
  }

  /* ---------- Langinės ir lauko žaluzės (p.exterior.shutters / blinds): visiems išoriniams langams pagal režimą; kaina NAM-LAN-01 / NAM-ZAL-01 (KAINOS, m²) ---------- */
  const SHUTTER_STYLES = { louvre: ['Žaliuzinės (lamelinės)', 'Louvred', 1.0], panel: ['Filenginės', 'Panelled', 1.15], batten: ['Lentinės (Z formos)', 'Board-and-batten', 0.9], modern: ['Plokščios aliuminio', 'Flat aluminium', 1.25] };
  const BLIND_STYLES = { zip: ['ZIP roletai', 'ZIP screens', 1.0], raffstore: ['Raffstore žaliuzės', 'Raffstore', 1.35], roller: ['Išoriniai roletai', 'Roller shutters', 0.85] };
  const SH_MODES = { all: ['Visi langai', 'All windows'], ground: ['Tik 1 aukšto', 'Ground floor only'], upper: ['Tik viršutinių aukštų', 'Upper floors only'] };
  Object.values(SHUTTER_STYLES).concat(Object.values(BLIND_STYLES), Object.values(SH_MODES)).forEach(([lt, e]) => { en[lt] = e; });
  Object.assign(en, { 'Langinės': 'Shutters', 'Lauko žaluzės / roletai': 'External blinds / shutters', 'Nėra': 'None', 'Uždarytos': 'Closed', 'Atidarytos': 'Open', 'Nuleista': 'Lowered' });
  N.I18N.en = Object.assign(N.I18N.en, en);
  function extTargets(p, cfg, kind) {
    if (!cfg || !cfg.style || !F() || !F().extOpenings) return [];
    const flag = kind === 'shutter' ? 'noShutter' : 'noBlind';
    return F().extOpenings(p).filter((x) => {
      const o = x.o;
      if (o[flag] || !(o.w >= 40)) return false;
      if (!(o.kind === 'window' || (kind === 'blind' && o.kind === 'door' && o.balcony))) return false;
      const m = cfg.mode || 'all';
      return m === 'all' || (m === 'ground' && x.li === 0) || (m === 'upper' && x.li >= 1);
    });
  }
  /** Siūlės / apvadai tarp fasado medžiagų (p.exterior.seam): juostos aukštų sandūroje, cokolio juosta, kampų profiliai. Kodas FAS-SIU-01 (→ K, €/m); kol jo nėra – STD-22 (kraštų skarda) × stiliaus koef. (prielaida – tikslinama). */
  function seamLines(p) {
    const Fc = F(), PB = C.PriceBook, has = (c) => !PB || !PB.get || !!PB.get(c);
    if (!Fc || !Fc.seams) return [];
    const S = Fc.seams(p); if (!S.on || S.len < 0.3) return [];
    const st = Fc.SEAM_STYLES[S.style], code = has('FAS-SIU-01') ? 'FAS-SIU-01' : 'STD-22';
    if (!has(code)) return [];
    const nm = t('Fasado siūlės / apvadai') + ' – ' + t(st[0]), nf1 = (x) => (+x).toFixed(1).replace('.', ',');
    const b = { f: `${nm}: aukštų sandūros juostos ${nf1(S.band)} m + cokolio juosta ${nf1(S.plinth)} m + kampų profiliai ${nf1(S.corner)} m` + (code === 'STD-22' ? ' (kainos kodo nėra – STD-22 skarda, prielaida – tikslinama)' : ''), el: [{ k: 'facade' }] };
    return [{ stage: 'facade', code, qty: +S.len.toFixed(1), unit: 'm', basis: b, el: b.el, name: nm, mult: st[5] !== 1 ? st[5] : undefined, opts: { b, name: nm, mult: st[5] !== 1 ? st[5] : undefined } }];
  }
  function extLines(p) {
    const ex = p.exterior || {}, out = [], PB = C.PriceBook, has = (c) => !PB || !PB.get || !!PB.get(c), tier = /^[EOP]$/.test(ex.tier) ? ex.tier : 'O';
    const mk = (kind, cfg, code0, label, STY) => {
      const code = code0 + '-' + tier, list = extTargets(p, cfg, kind);
      if (!list.length || !has(code)) return;
      const area = list.reduce((s2, x) => s2 + ((x.o.w + (kind === 'blind' ? 8 : 0)) * (x.o.h + (kind === 'blind' ? 12 : 0))) / 1e4, 0), st = STY[cfg.style] || [label, label, 1];
      const b = { f: `${t(label)} – ${t(st[0])}: ${list.length} ${t('angos')}, ${area.toFixed(1).replace('.', ',')} m² (prielaida – tikslinama)`, el: [{ k: 'facade' }] };
      out.push({ stage: 'facade', code, qty: +area.toFixed(2), unit: 'm²', basis: b, el: b.el, name: t(label) + ' – ' + t(st[0]), mult: st[2] !== 1 ? st[2] : undefined, opts: { b, name: t(label) + ' – ' + t(st[0]), mult: st[2] !== 1 ? st[2] : undefined } });
    };
    // namo numeris ir pašto dėžutė: KAINOS kodų kol kas nėra (→ K: siūlomi FAS-NUM-01 vnt, FAS-PAS-01 vnt) – eilutė atsiranda, kai kodai bus kainyne
    const one = (code, on, name) => { if (on && has(code)) { const b = { f: t(name) + ' (1 vnt., prielaida – tikslinama)', el: [{ k: 'facade' }] }; out.push({ stage: 'facade', code, qty: 1, unit: 'vnt', basis: b, el: b.el, name: t(name), opts: { b, name: t(name) } }); } };
    one('FAS-NUM-01', ex.houseNumber && ex.houseNumber.text, 'Namo numeris (lentelė)');
    one('FAS-PAS-01', ex.mailbox, 'Pašto dėžutė');
    mk('shutter', ex.shutters, 'NAM-LAN-01', 'Langinės', SHUTTER_STYLES);
    roofAccLines(p).forEach((l) => out.push(l));
    seamLines(p).forEach((l) => out.push(l));
    mk('blind', ex.blinds, 'NAM-ZAL-01', 'Lauko žaluzės / roletai', BLIND_STYLES);
    return out;
  }

  const ARCH = {
    types: TYPES, TYPES, list, list0, variantOf, syncDoors, ensureDoor, syncPv, SNOW_STYLES, LADDER_STYLES, eaveChains, eaveLength, roofLadder, SHUTTER_STYLES, BLIND_STYLES, SH_MODES, extTargets,
    variants: (type) => (TYPES[type] ? TYPES[type].variants.slice() : []),
    add(p, spec) {
      spec = spec || {};
      const T = TYPES[spec.type];
      if (!T) return { ok: false, why: 'nežinomas tipas ' + spec.type };
      const v = variantOf(spec.type, spec.variant);
      // vieta: spec.at = [x, y] (plano taškas – artimiausia išorinė to aukšto siena), spec.wall + spec.along (sienos raktas / atstumas nuo a galo, cm), arba spec.side / spec.opening
      const lvl = spec.level != null ? spec.level : v.p.level != null ? v.p.level : TYPES[spec.type].level === 'top' ? Math.max(0, tops(p)) : 0, w0 = spec.w || dim(spec.type, v, 'w');
      let pl;
      if (spec.type === 'cornerwin') pl = placeCorner(p, v, spec);
      else if (spec.at && spec.at.length >= 2) pl = placeAt(p, spec.type, v, [spec.at[0], spec.at[1]], lvl, w0);
      else if (spec.wall) { const q = N.levelGeom(p, lvl).walls.find((x) => x.ext && (x.key === spec.wall || (x.keys || []).includes(spec.wall))); if (q) { const L0 = G().dist(q.a, q.b) || 1, u0 = [(q.b[0] - q.a[0]) / L0, (q.b[1] - q.a[1]) / L0], al = spec.along != null ? spec.along : L0 / 2; pl = placeAt(p, spec.type, v, [q.a[0] + u0[0] * al, q.a[1] + u0[1] * al], lvl, w0); } }
      if (!pl && !spec.at && !spec.wall) pl = place(p, spec.type, v, spec);
      if (!pl) return { ok: false, why: 'toje vietoje nėra išorinės sienos' };
      const rec = Object.assign({ id: N.uid ? N.uid('ar') : 'ar' + Math.random().toString(36).slice(2, 8), type: spec.type, variant: v.id, d: spec.d || dim(spec.type, v, 'd'), h: spec.h || dim(spec.type, v, 'h') }, pl);
      if (spec.y != null) rec.y = spec.y; else if (v.p.y != null) rec.y = v.p.y;
      // skaitiniai parametrai (Aruodo kopijavimas): trapecijos kraštų įtraukimas, apatinės / viršutinės stiklo ribos, aukštų skaičius, stogo tipas, stiklinimas
      ['trap', 'sill', 'lintel', 'floors', 'roof', 'glass', 'cols', 'cd', 'rise', 'bal', 'steps', 'noDoor'].forEach((k) => { if (spec[k] != null) rec[k] = spec[k]; });
      p.exterior = p.exterior || {};
      (p.exterior.arch = p.exterior.arch || []).push(rec);
      p._rev = (p._rev || 0) + 1;
      let doors = 0; try { doors = syncDoors(p); } catch (e) { console.warn(e); }
      return { ok: true, rec, doors };
    },
    update(p, id, patch) { const r = list(p).find((q) => q.id === id); const real = ((p.exterior || {}).arch || []).find((q) => q.id === id); if (!r || !real) return false; Object.assign(real, patch); p._rev = (p._rev || 0) + 1; return true; },
    remove(p, id) { const e = p.exterior; if (!e || !e.arch) return false; const n = e.arch.length; e.arch = e.arch.filter((q) => q.id !== id); if (!e.arch.length) delete e.arch; p._rev = (p._rev || 0) + 1; return !e.arch || e.arch.length !== n; },
    summary(p) { const by = {}; list(p).forEach((r) => { by[r.type] = (by[r.type] || 0) + 1; }); return { count: list(p).length, by }; },
    /** Sąmatos eilutės: komponentai iš esamų KAINOS kodų (STO plokštė / turėklai / stogas, STD danga, SIJ konstrukcija, LAN stiklinimas) × variantų daugiklis. */
    lines(p) { return ARCH.linesImpl(p, false); },
    /** Tik tai, ko KAINOS versija (core/pricebook.js ArchPrice.lines) neįkainoja: nauji tipai (kolonada, arka, šviestuvai, EV, lizdai), langinės, žaliuzės, numeris, stogo priedai, mansarda. */
    extraLines(p) { return ARCH.linesImpl(p, true); },
    linesImpl(p, onlyExtra) {
      const KSET = { balcony: 1, juliet: 1, bay: 1, porch: 1, pergola: 1, carport: 1, conservatory: 1, cornerwin: 1 };
      const out = [], PB = C.PriceBook, has = (c) => !PB || !PB.get || !!PB.get(c), nf = (x, d) => (+x).toFixed(d == null ? 1 : d).replace('.', ',');
      const cov = (N.MAT || {})[(p.roof || {}).cover] || null, covCode = cov && cov.price && has(cov.price) ? cov.price : 'STD-01', covMult = cov && cov.mult ? cov.mult : 1;
      // Mansardos (lūžtinio) stogo priedas – KAINOS ARCH-15 (už viršutinio aukšto grindų m²: papildomas karkasas, šiltinimas nuožulnioms sienoms, dormerių linijos)
      if ((p.roof || {}).type === 'mansard') {
        const tier0 = /^[EOP]$/.test((p.exterior || {}).tier) ? p.exterior.tier : 'O', code = 'ARCH-15-' + tier0;
        const floorA = (N.levelPolys ? N.levelPolys(p, tops(p)) : []).reduce((s2, P2) => s2 + G().absArea(P2), 0) / 1e4;
        if (has(code) && floorA > 1) { const b = { f: `mansardos (lūžtinio) stogo priedas: ${nf(floorA)} m² viršutinio aukšto grindų (prielaida – tikslinama)`, el: [{ k: 'roof' }] }; out.push({ stage: 'roof', code, qty: +floorA.toFixed(2), unit: 'm²', basis: b, el: b.el, name: t('Mansardos stogas (laužtas) – priedas'), opts: { b, name: t('Mansardos stogas (laužtas) – priedas') } }); }
      }
      list(p).forEach((a) => {
        const T = TYPES[a.type], v = variantOf(a.type, a.variant);
        if (!T || !v || (onlyExtra && KSET[a.type])) return;
        const pr = v.p, A = (a.w * a.d) / 1e4, per = (a.w + 2 * a.d) / 100, H = (a.h || T.h) / 100, nm = t(T.name) + ' – ' + t(v.name);
        const push = (code, qty, unit, what, f, mult) => {
          if (!has(code) || !(qty > 0.001)) return;
          const m = (mult || 1) * v.mult, b = { f: nm + ': ' + f + ' (prielaida – tikslinama)', el: [{ k: 'roof' }] };
          out.push({ stage: 'roof', code, qty: +qty.toFixed(2), unit, basis: b, el: b.el, name: nm + ' – ' + t(what), mult: m !== 1 ? +m.toFixed(3) : undefined, opts: { b, name: nm + ' – ' + t(what), mult: m !== 1 ? +m.toFixed(3) : undefined } });
        };
        const Pm = (a.w + 2 * a.d) / 100, Hm = Math.min(H, 2.6);
        const glazA = (a.type === 'bay' ? Pm * Hm * (pr.glass === 'full' ? 0.85 : 0.55) * ((a.floors || pr.floors) === 2 ? 2 : 1) : a.type === 'conservatory' ? Pm * Math.min(H, 2.2) * 0.7 + A * (pr.roof === 'flat' ? 0.9 : 1.15) : a.type === 'cornerwin' ? ((a.w / 100) * ((a.h || T.h) / 100)) * (a.corner ? 2 : 1) : 0);
        // KAINOS `ARCH-nn-E|O|P` (Architektūros elementai): vienas kodas už visą elementą; lygis – p.exterior.tier (numatyta O); nėra kodo – komponentų būdas žemiau
        const tier = /^[EOP]$/.test((p.exterior || {}).tier) ? p.exterior.tier : 'O';
        const AC = { evcharger: ['NAM-EVC-01', 1, 'vnt', 'elektromobilio įkroviklis', `${pr.kw || 11} kW įkrovimo stotelė`], outlet: [pr.kind === 'cee' ? 'ELE-59' : 'ELE-02', 1, 'vnt', pr.kind === 'cee' ? 'trifazis lizdas' : 'lauko lizdas IP44', pr.kind === 'cee' ? 'trifazė rozetė 400 V' : 'lizdas IP44 (ELE-02 × 2 – prielaida)', pr.kind === 'cee' ? 1 : 2], facelight: ['ELE-53', 1, 'vnt', 'fasado šviestuvas', 'lauko sieninis šviestuvas IP44'], colonnade: ['ARCH-08', (a.cols || pr.n || 3) * (pr.twin ? 2 : 1), 'vnt', 'kolonos', `${(a.cols || pr.n || 3) * (pr.twin ? 2 : 1)} kolonos` + (a.cd || pr.cd ? ` Ø${a.cd || pr.cd} cm` : '') + ` × ${nf((a.h || pr.h || 290) / 100)} m` + (pr.beam === 'pediment' ? ' su frontonu' : ''), Math.max(1, ((a.h || pr.h || 290) / 290) * ((a.cd || pr.cd || 32) / 32))], arcade: ['ARCH-09', pr.n || 1, 'vnt', 'arkos', `${pr.n || 1} arka(-os)`], bay: ['ARCH-01', A * ((a.floors || pr.floors) === 2 ? 2 : 1), 'm²', 'išsikišusi dalis', `${nf(A)} m² plano${pr.floors === 2 ? ' × 2 aukštai' : ''}`], balcony: ['ARCH-03', A, 'm²', 'balkonas su turėklu', `${nf(A)} m²`], juliet: ['ARCH-04', a.w / 100, 'm', 'turėklas', `${nf(a.w / 100)} m`],
          porch: ['ARCH-12', 1, 'vnt', 'prieangis su stogeliu', `${nf(A)} m² (bazinis 2,6 × 1,6 m)`, Math.max(0.5, Math.min(3, A / 4.2))], pergola: ['ARCH-13', A, 'm²', 'pergolė', `${nf(A)} m²`], carport: ['ARCH-14', A, 'm²', 'stoginė', `${nf(A)} m²`],
          conservatory: ['ARCH-18', A, 'm²', 'žiemos sodas', `${nf(A)} m²`], cornerwin: ['ARCH-10', glazA, 'm²', 'kampinis / panoraminis langas', `${nf(glazA)} m² stiklinimo`] }[a.type];
        const acCode = AC && (/^ELE-/.test(AC[0]) ? AC[0] : AC[0] + '-' + tier); // ELE-* kodai be lygio priesagos
        if (AC && has(acCode)) {
          push(acCode, AC[1], AC[2], AC[3], AC[4], AC[5]);
          if (a.type === 'colonnade' && (a.bal || pr.bal)) { const Ab = (a.w + 28) * (a.d + 30) / 1e4, Pb = (2 * (a.d + 30) + a.w + 28) / 100; push('STO-06', Ab, 'm²', 'balkono plokštė virš portiko', `${nf(Ab)} m²`); push('STO-07', Pb, 'm', 'balkono turėklai', `${nf(Pb)} m`); } // portikas su balkonu virš
          if (a.type === 'colonnade' && pr.steps) { const St = (a.w + 20) * 70 / 1e4; push('STO-06', St, 'm²', 'portiko laiptai (2 pakopos)', `${nf(St)} m²`); }
          return;
        }
        switch (a.type) {
          case 'balcony':
            push('STO-06', A, 'm²', 'plokštė', `${nf(a.w / 100)} × ${nf(a.d / 100)} m`);
            push('STD-08', A, 'm²', 'grindų danga', `${nf(A)} m²`, pr.slab === 'stone' ? 1.6 : pr.slab === 'glassfloor' ? 2.5 : 1);
            push('STO-07', per, 'm', 'turėklai', `${nf(per)} m`, pr.rail === 'solid' ? 0.7 : pr.rail === 'cable' ? 1.1 : 1);
            if (pr.sup === 'posts' || pr.sup === 'brackets') push('SIJ-02', pr.sup === 'posts' ? 3 * (H * 0.9) + a.w / 100 : 2 * 1.2 + a.w / 100, 'm', 'atramos', pr.sup === 'posts' ? 'stulpai ir sija' : 'kronšteinai');
            break;
          case 'juliet':
            push('STO-07', a.w / 100, 'm', 'turėklas', `${nf(a.w / 100)} m`, pr.rail === 'glass' ? 1.6 : 1);
            if (pr.planter) push('SIJ-02', a.w / 100, 'm', 'gėlių dėžė', `${nf(a.w / 100)} m`);
            break;
          case 'bay':
            push('LAN-14', glazA, 'm²', 'stiklinimas', `${nf(glazA)} m² (aliuminio vitrina)`);
            push('STO-06', A * ((a.floors || pr.floors) === 2 ? 2 : 1), 'm²', 'grindų plokštė', `${nf(A)} m²`);
            push('STO-03', A * (pr.roof === 'flat' ? 1 : 1.25), 'm²', 'stogo konstrukcija', `${nf(A)} m²`);
            push(covCode, A * 1.25, 'm²', 'stogo danga', `${nf(A)} m² × 1,25`, covMult);
            break;
          case 'porch':
            push('STO-03', A * 1.15, 'm²', 'stogo konstrukcija', `${nf(A)} m² × 1,15`);
            if (pr.roof === 'glass') push('STD-10', Math.max(1, Math.ceil(A / 0.92)), 'vnt', 'stiklinis stogelis', `${nf(A)} m² ÷ 0,92`); else push(covCode, A * 1.15, 'm²', 'stogo danga', `${nf(A)} m² × 1,15`, covMult);
            push('SIJ-02', (pr.sup === 'columns' ? 2 : pr.sup === 'posts4' ? 4 : pr.sup === 'piers' ? 2 : 0) * H + a.w / 100 + (pr.sup === 'brackets' ? 2 * 1.2 : 0), 'm', 'atramos ir sija', `${pr.sup}`);
            push('STO-06', A, 'm²', 'aikštelė', `${nf(A)} m²`);
            break;
          case 'pergola':
            push('SIJ-02', (pr.posts || 2) * H + (2 * a.w + 2 * a.d) / 100 + (pr.top === 'slats' || pr.top === 'lattice' ? (a.w / 25) * a.d / 100 : pr.top === 'louvres' ? (a.w / 18) * a.d / 100 : 0), 'm', 'stulpai, sijos, lataka', 'stulpai, perimetro sijos, skersinės');
            if (pr.top === 'glass') push('STD-10', Math.max(1, Math.ceil(A / 0.92)), 'vnt', 'stiklinė danga', `${nf(A)} m²`);
            push('APL-06', A, 'm²', 'grindų danga', `${nf(A)} m²`, 0.6);
            break;
          case 'carport':
            push('STO-04', A, 'm²', 'stogas', `${nf(A)} m²`, pr.roof === 'gable' || pr.roof === 'arch' ? 1.25 : 1);
            push('SIJ-02', 4 * H + 2 * a.d / 100 + (pr.cap > 1 ? (pr.cap - 1) * 2 * H : 0), 'm', 'atramos ir sijos', `${pr.cap || 1} vietos`);
            push('APL-03', A, 'm²', 'trinkelių danga', `${nf(A)} m²`, 0.8);
            if (pr.storage) push('STO-06', 2.4 * 1.5, 'm²', 'sandėliukas', '2,4 × 1,5 m');
            break;
          case 'conservatory':
            push('LAN-14', glazA, 'm²', 'stiklinimas', `${nf(glazA)} m² (sienos + stogas)`);
            push('STO-06', A, 'm²', 'pamatų plokštė', `${nf(A)} m²`);
            push('SIJ-02', (2 * a.w + 2 * a.d) / 100 + a.w / 60, 'm', 'karkasas', 'perimetras + gegnės');
            push('STD-08', A, 'm²', 'grindys', `${nf(A)} m²`);
            break;
          case 'cornerwin':
            if (!(p.openings || []).some((o) => o.auto === 'cornerwin' && o.cw === a.id)) push('LAN-14', glazA, 'm²', 'stiklinimas', `${nf(glazA)} m²`, 1); // su sienos angomis stiklą kainuoja langų eilutės (be dvigubo skaičiavimo)
            break;
        }
      });
      return out.concat(extLines(p));
    },
  };
  N.IsoreArch = ARCH;
  // prijungimas prie sąmatos: core/facade.js sujungia per C.facade.archLines
  C.facade = C.facade || {};
  C.facade.arch = ARCH;
})();
