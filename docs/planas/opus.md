# 6 valandų planas (OPUS-PATARĖJAS, 2026-12-24)

Tikrinta ant `naktis-cedreo` d11954fa. Kodas nekeistas. Per esamą matuoklį paleidau du savo bandomuosius namus: `namai/kubas-01.json` ir `namai/dvaras-01.json`; vaizdai – `kadrai/`.

## Ką radau
1. **Matuoklis nemato to, ką savininkas pamatys pirma.** Dvaras gavo **98,0 %**, nors 3D nėra portiko, o oficinų stogai plokšti vietoj keturšlaičių (`kadrai/dvaras-01.jpg`). Dalių stogai, portikai, balkonai, konsolės ir terasos rašomi į „nematuota“ (`tests/kokybe-aruodo-kopija.js:393`); tokių eilučių turi 32 iš 36 namų. Todėl 94,4 % yra per geras skaičius.
2. **Kubas jau beveik įmanomas: 91,8 %** (147 paspaudimai, 0 neįmanomų kambarių). 3 m konsolės, 280 / 320 cm lubos, antstatas ir terasa su stiklo turėklu susikūrė.
   - Prarasta: 7 paspaudimai – „ištrinti programos sukurtą kontūrą – liko 1“ (tas pats 13 ir 16 namuose); 5 – antstato langas „60 % uždengtas“ stogo dalies `exproof`.
   - Galutinis kambarių skaičius teisingas (17), todėl pirmoji klaida gali būti matuoklio. Antroji panaši į 16 namo terasos duris; ar kaltas stiklo turėklas, ar terasos danga – nepatikrinta.
   - Mano apraše nėra laiptų iš 2 a. į antstatą – prieš naudojant pridėti.
3. **Konsolės apačia ir perdangos briauna – plikas betonas** (`parts3d/b-build.js:577`, `raw-slab`). Tai savininko „kažkas nepadaryta“ (`kadrai/kubas-01.jpg`).
4. **Dvarelio (30) stogas pataisomas jau esama funkcija.** `coverLower(p,'hip')` (mygtukas „Apatinio aukšto stogas“) plokščią dalį sumažino nuo **73 % iki 3 %**, ir namas atrodo tikras (`kadrai/30-po-mygtuko.jpg`). Kviečiau funkciją, ne mygtuką. Name 25 skaičius irgi geras (61 → 5 %), bet vaizdas blogas – ten reikia tikros mansardos.
5. **Mansarda:** stogas dedamas ant pilno 2 aukšto, ne virš 1 a. Laisvi 70° / 25° laukai kode yra (`roofui.js:105`), bet matuoklis pildo tik `#f-pitch` ir nuolydžio neperskaito („?°“).
6. **Kambario „be apdailos“ neradau:** yra tik „Pastogė (neįrengta)“, o ji neįskaičiuojama į plotą. Kubo antstatui (33,14 m²) netinka.

## 1–2. Sesijos ir užduotys

**Dirba visą laiką: P, KOKYBĖ, IŠORĖ, EKRANAS. Trumpai: APDAILA (~3 val.), INTERJERAS (~1 val.), KRITIKAS (3 kartus).**
**Išjungti: GRAFIKA-L, GRAFIKA-V, APLINKA, KAINOS, ARUODO KOPIJUOTOJAS.** Kopijavimą perima KOKYBĖ: vienas paleidiklis vietoj dviejų ir nereikia naujai jungti Fable. KAINŲ likutį (9df3035f su `golden-changes` įrašu) sulieja P.

| Sesija | Užduotys iš eilės | Priimta, kai |
|---|---|---|
| **KOKYBĖ** | 1. Matuoti dalių stogus, portiką, balkoną, terasą, konsolę, mansardos laukus | dvaras-01 be portiko gauna < 95 %, su portiku ir stogais ≥ 95 % |
| | 2. Aprašyti naujus namus (3 skyrius), pirmi keturi iki T+1:30 | failai `docs/aruodas/namai/`, kiekvienam 3 kadrai |
| | 3. Išsiaiškinti „liko 1“ ir `exproof` | 13, 16, kubas: klaida ištaisyta arba perduota P / IŠOREI |
| | 4. Į vartus: `kritika-virtuve-pilna`, `kritika-kopija-apstatyta`; grąžinti ištrintus kritikos testus (K31) | žali vartuose |
| **IŠORĖ** | 1. „Apatinio aukšto stogas“ siūlomas pats, kai viršus mažesnis | 30, 36: plokščia dalis ≤ 5 % per sąsają, kadras geras |
| | 2. K30 kraigas ir frontonas (02) | 02 ≥ 95 %, vidaus nesimato |
| | 3. K16 lietvamzdis (11) | 0 vamzdžių arčiau nei 15 cm nuo angos visuose 36 |
| | 4. Portikas 6–12 m, 4–6 kolonos, frontonas, balkonas virš jo tiksliais matmenimis | dvaras-01 ir 30: ±10 cm |
| | 5. Konsolės apačios ir briaunos apdaila (geometrija – P) | kubas: pliko betono nesimato |
| **P** | 1. Suliejimai pagal tvarkaraštį | vartai žali |
| | 2. K13 / K17: sienos po šlaitu, mansarda kaip tikras aukštas (14, 25) | siena virš stogo 0; 14 ir 25 ≥ 95 % |
| | 3. K12: 29 uždengtos angos | ≤ 3 iš 490, nė vienos visai nematomos |
| | 4. Laiptų nuokrypis 20–60 cm (01, 04, 10, 15, 18) | ≤ 10 cm |
| | 5. K14 A formos stogas (18) – tik jei 2–4 baigti iki T+3:00 | plokščia ≤ 15 % |
| **EKRANAS** | 1. PDF perima iš P: K29, S49, S50 | svetainė PDF = programoje; viršelis be užlipimų visuose 282 šablonuose |
| | 2. Tikslūs portiko / balkono / terasos laukai pasiekiami be stogo žymėjimo 3D | ≤ 3 paspaudimai iki lauko |
| | 3. S54 tuščias „Įrankiai“ lapas telefone | kadras 390 px |
| **APDAILA** | 1. K32 angokraščiai glaistyti, sienos spalva | 5 namų kadrai iš vidaus |
| | 2. Kambario būsena „be apdailos“ (3D, sąmata, plotas; lauką schemoje prideda P) | kubo antstatas |
| | 3. S53 laiptai be dangos; „arka“ 240 cm (28) | kadras; tipas „arka“ |
| **INTERJERAS** | S42 30 nepilnų kambarių ir S45 rozetės angose; tada išjungti | nepilni ≤ 5; taškų angose 0 |
| **KRITIKAS** | T+1:45, T+3:45, T+5:00: tik naujausia stabili versija, tik vaizdai ir PDF | ≤ 10 radinių su kadru |

## 3. Kaip pasiekti ≥ 95 % kubui, dvarui ir panašiems
**Nauji namai (pirmi keturi privalomi):** 37 kabantis kubas · 38 dvaras su portiku ir oficinomis · 39 dvaras su mansarda **virš 1 a.** ir stoglangiais · 40 du perstumti kubai su pravažiavimu · 41 kubas šlaite su stikliniu cokoliniu aukštu · 42 trys aukštai su pakopinėmis terasomis · 43 du barnhouse su stikline jungtimi · 44 vila su bokšteliu ir L priestatu.

**Namas įskaitomas tik kai visi 4 taip:** (a) ≥ 95 % su dalių stogais ir ypatybėmis; (b) 0 neįmanomų kambarių; (c) kritikas 3 kadruose neranda skylės, pliko betono ar sienos per stogą; (d) nėra raudonų normų klaidų, kurių nėra pačiame originale.

Kubui papildomai patikrinti: laiptus 2 a. → antstatas, termomedieną tik 2 aukštui, 6 m vitriną, 5 vonias, PV ant plokščio stogo, bendrą 172,83 m² plotą.

## 4. Laikas (T = pradžia)
| Kada | Kas |
|---|---|
| T+0:00–1:30 | KOKYBĖ taiso matuoklį pirma visų; kiti ima vaizde matomas klaidas (K29, K32, K30, K16) |
| **T+1:30** | 1 suliejimas → STABILI A; naujas sąžiningas procentas (greičiausiai mažesnis nei 94,4 – tai normalu) |
| **T+3:15** | 2 suliejimas → STABILI B; INTERJERAS ir APDAILA išjungiamos |
| **T+4:00** | **Užšaldymas:** jokių naujų funkcijų, tik taisymai su testu |
| **T+4:30** | 3 suliejimas → kandidatas; visi 44 namai ir pilni vartai |
| T+5:00–5:40 | KRITIKAS vienas pereina 5 namus nuo tuščio lapo iki PDF: 37, 38, 14, 02 ir vieną **nematytą** Aruodo skelbimą |
| T+5:40–6:00 | Tik kritinės pataisos; kitaip skelbiama paskutinė žalia STABILI |

## 5. Rizikos
- **Matuoklis ≠ vaizdas** – didžiausia. Be trijų kadrų namas neįskaitomas.
- **P perkrautas** – PDF atiduotas EKRANUI; trys suliejimai, ne nuolat. Kas nepaspėja, laukia kito.
- **Regresijos** – `b-build.js` ir stogus vienu metu keičia tik vienas: P – sienas, IŠORĖ – stogus. Po kiekvieno suliejimo namai 01, 05, 08, 12, 30 ir 3 šablonai prieš / po. Paraudo – grąžinama, ne taisoma ant viršaus.
- **Mansarda (14, 25) gali nespėti** – jei iki T+3:00 nėra gero kadro, stabdyti ir savininkui pasakyti atvirai.
- **Limitas** – vieno namo matavimas užtruko 2–3,5 min., todėl kiekviena sesija leidžia tik savo namus, visus – tik T+1:30 ir T+4:30. Limitą tikrinti po kiekvieno suliejimo; jei tirpsta per greitai, pirma stabdyti INTERJERĄ, tada APDAILĄ. Sesija be užduoties išjungiama iškart.
- **Prisitaikymas prie žinomų namų** – savininkas rinksis kitus, todėl galutiniame patikrinime vienas namas turi būti niekam nematytas.
