# 3D peržiūra viename HTML faile (CED-28)

**Kas tai.** Meniu „Projektas“ → **„Atsisiųsti 3D peržiūrą (HTML)“** atsisiunčia vieną failą `<projektas> – 3D peržiūra.html`.
Jį galima nusiųsti el. paštu ar per pokalbių programą. Gavėjas jį atsidaro telefone ar kompiuteryje **be interneto ir be paskyros**.
Viešos nuorodos nekuriame – ar dalintis viešai, sprendžia savininkas.

![Telefonas: visas namas, 1 aukštas be stogo su pavadinimais](3d-perziura.png)

## Kaip padaryta

| Dalis | Sprendimas |
|---|---|
| Modelis | Esamas GLB eksportas (`glb.js`: `collect` + `toGLB`). Dalys suskirstytos sluoksniais pagal 3D vaizdo žymes (`userData.level/part`): `L<n>` – aukštas, `c<n>` – lubos ir lubų šviestuvai, `r` – pagrindinis stogas, `x<n>` – atskiri stogai (garažas, priestatas), `g` – sklypas. Sluoksnis įrašomas mazgo pavadinime (`L1\|medžiaga`), todėl failas lieka teisingas GLB. |
| three.js | Ta pati `vendor/three.min.js` (r158) kopija, kurią naudoja programa. Įdėta į failą, ne iš interneto. |
| Suspaudimas | GLB ir three.js suspausti gzip (`CompressionStream`) ir įrašyti base64. Peržiūroje išskleidžiami per `DecompressionStream` (Chrome 80+, Safari 16.4+, Firefox 113+). Senesnėje naršyklėje rodomas paaiškinimas, kodėl neveikia. |
| Žemė | Begalinė 3D žemė į GLB nepatenka, todėl įrašomas 33×33 aukščių tinklelis iš `N.Terrain.ground` (su reljefu). |
| Peržiūra | ~200 eilučių programos be išorinių bibliotekų, `viewer3d.js` → `viewerMain`. Galima: sukti pele ar vienu pirštu; artinti ratuku ar dviem pirštais; slinkti dešiniu pelės mygtuku, Shift arba dviem pirštais; dukart spustelėjus kadras grįžta į pradinį. |
| Mygtukai | „Visas namas“ / „1 aukštas“ / …: rodomi aukštai iki pasirinkto, viršutinio lubos paslepiamos (kaip programos „Be stogo“). Taip pat „Stogas“ ir „Pavadinimai“. Pavadinimai rodo patalpos pavadinimą ir grynąjį plotą (m², `N.Norms.netArea`). Užrašai nesidengia: pirmenybė didesnėms patalpoms. |
| Energija | Piešiama tik pajudinus kamerą (ne 60 kadrų/s be perstojo) – telefono baterijai. |
| Kalba | Visi tekstai eina per `N.t()`, todėl failas kuriamas ta kalba, kuria veikia programa. |

## Matavimai

Metodas: `tests/perziura-3d.js` (Playwright).
- Programoje atidaromas šablonas ir sukuriamas failas.
- Failas atidaromas emuliuojant **Pixel 7** (`devices['Pixel 7']`), kai įjungtas CDP `Network.emulateNetworkConditions` (**9 Mb/s, 170 ms**, siuntimas 3 Mb/s).
- Laikas matuojamas nuo `goto` iki tol, kol nupiešiamas pirmas kadras (`window.__viewerReady`).
- Papildomai: failas atidaromas iš disko (`file://`), kai naršyklėje tinklas išjungtas (`offline: true`).

| Šablonas | HTML failas | GLB (nesuspaustas) | Sluoksniai | Įkėlimas 4G (Pixel 7) | Išorės užklausos | Klaidos |
|---|---|---|---|---|---|---|
| Moderni vila (vila-220) | 1,88 MB | 10,5 MB | L0, c0, L1, c1, r, x0 | **2,4 s** | 0 | 0 |
| Pusantro aukšto su garažu (pusantro-160) | 1,98 MB | 11,2 MB | L0, c0, L1, c1, r, x0 | **2,9 s** | 0 | 0 |
| Kompaktiškas (kompaktiskas-110) | 1,06 MB | 5,1 MB | L0, c0, L1, c1, r | **1,7 s** | 0 | 0 |

- Be interneto (`file://`, tinklas išjungtas): vila-220 atsidaro per 0,6–1,4 s.
- Riba ≤ 5 s išlaikyta visiems trims. Trijų paleidimų sklaida: 1,7–3,6 s.
- Failo kūrimas programoje: 0,6–5 s, priklausomai nuo namo ir naršyklės. Kol failas ruošiamas, rodoma žinutė „Ruošiama 3D peržiūra…“.
- Failo sudėtis: three.js po gzip – 0,16 MB (base64 0,21 MB). Likusi dalis – modelis: GLB suspaudžiamas ~7 kartus, nes geometrija sujungta pagal medžiagas.
- Pirmajame aukšte rodomi 3–6 patalpų pavadinimai. Mažų patalpų užrašai paslepiami, kol modelis nepriartinamas.

Testas įtrauktas į `check.sh` (vienas šablonas, kad būtų greita). Sėkmingas paleidimas parašo eilutę `PERŽIŪRA 3D: OK`.

## Ribos ir kas toliau

- **Tekstūros pakeistos vidutine spalva** (kaip ir GLB eksporte). Failas lieka mažas, bet mediena ir plytelės atrodo vienspalvės.
- **Seni telefonai.** iOS < 16.4 neturi `DecompressionStream`. Tokiu atveju parodomas paaiškinimas. Galima sukurti ir nesuspaustą failą (~4×): tam reikia šalinti `gzip` iš `pack()`.
- **Šešėlių ir vaikščiojimo režimo nėra** – tik apžiūra iš viršaus ar šono.
- **Baldai pro šlaitą (programoje toks pat vaizdas).** Pastebėta, kad šablone pusantro-160 mansardos spintos (`wardrobe`, 230 cm) kyšo pro stogą. Tai baldų išdėstymo klaida, ne peržiūros. Siūlome baldų patikrai (furncheck.js) tikrinti baldo aukštį pagal `N.Attic.ceilAt`.
