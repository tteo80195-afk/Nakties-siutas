# Tikslumas – kiekiai, plotai, kainos, normos, konstrukcijos, energija

Rašo „Tikslumo darbininkas“ (antra Code sesija), šaka `tikslumas` (iš `naktis-cedreo`). Pagrindinis darbininkas šią šaką sulies.
Principas: kiekvienas skaičius įrodomas nepriklausomu rankiniu skaičiavimu arba invariantu; nukrypimas > 1 % – klaida;
kiekvienam radiniui – regresijos testas.

## Būsena (atnaujinama)

| Sritis | Testas | Būsena |
|---|---|---|
| 1. Rankiniai etalonai (6 projektai) | `tests/etalonai.js`, `tests/etalonai/*.js`, `tests/golden/projects/*.json` | **6/6 projektų**, 297 patikros: 247 sutampa, 50 žinomų radinių (taisoma), 0 naujų nukrypimų; įtraukta į `tests/check.sh` |
| 2. Invariantai (viena kaina, vienas plotas, kiekiai = sąmata, be kainos, 3 būsenos) | `tests/tikslumas-invariantai.js` | 7 invariantai × 29 šablonai, 9/9 tyčinių gedimų pagauti; TK-301…303; derinama prie naujo kainos modelio (priedai – eilutės „extras“) |
| 3. Radiniai T42–T76 (patvirtinti) | `tests/tikslumas-samata.js` (21/21), `tests/tikslumas-konstrukcijos.js`, `tests/tikslumas-stogai.js` | T47 (sąramos), T48, T50, T52, T54, T71 ištaisyti; konstrukcijos ir stogai – vyksta |
| 4. Konstrukcijų tikslumas | `tests/tikslumas-konstrukcijos.js` | vyksta |
| 5. Vienetai ir apvalinimas | `tests/tikslumas-vienetai.js` (34/34), `docs/reports/tikslumas-vienetai.md` | TK-401…407 ištaisyti, TK-408…417 aprašyti |

## Darbo pasidalijimas su pagrindiniu darbininku

Pagrindinio darbininko agentai tuo pačiu metu taiso: T49 (eilutė be kainos – S2), T56 (poliai – S5), T47 laikančių vidinių sienų kaina (S5),
normų 3 būsenos ir T45 (N1). Šių temų čia netaisau, tik rašau testus, kurie jas pagauna (pažymėta „žinomas radinys“).

## Sprendimai

- **Etalonų nepriklausomumas.** Rankinis skaičiavimas (`tests/etalonai/<id>.js`) vykdomas Node aplinkoje ir nenaudoja `app/` kodo.
  Duomenų lentelės (kainos, U reikšmės, klimatas) perrašomos su šaltiniu – tai duomenys, ne skaičiavimo logika. Jei programa naudoja
  aiškiai įvardytą prielaidą (pvz. tinkuojama 0,5 sienų), rankinis skaičiavimas naudoja tą pačią konstantą ir ją įvardija.
- **Žinomi radiniai** etalonuose ir invariantuose žymimi `known` – jie rodomi ataskaitoje, bet nestabdo testo; nauji nukrypimai – stabdo (exit 1).
- **Apsauga nuo etalono kopijavimo iš programos.** Pagrindinis darbininkas perrašo auksinius sąmatos vaizdus (`tests/golden/*.json`, A1).
  Tie vaizdai – programos momentinė kopija, todėl tik rodo pokyčius. Teisingumą įrodo tik `tests/etalonai.js`: jo rankinės reikšmės
  niekada neperrašomos iš programos; jei etalonas ir programa skiriasi > 1 %, pirmiausia aiškinamasi, kas teisus, ir sprendimas įrašomas čia.
- **Radinių numeracija:** T42–T76 – kainų pokalbio sąrašas; TK-1xx/2xx – rankiniai etalonai, TK-3xx – invariantai, TK-4xx – vienetai ir apvalinimas.

## Etalonų projektai

| Projektas | Kas tikrinama | Patikrų |
|---|---|---:|
| `l-istriza` | L forma, 45° nukirstas kampas, keturšlaitis stogas: STR plotai, sienos, stogas, pamatai ir betonas, apdaila, etapai, U·A, Henv, C1, C2, Kers | 59 |
| `du-aukstai-poslinkis` | 2 a. pasislinkęs 4 m (2 m konsolė), plokščias stogas, 25 cm laikanti siena su durimis, laiptų anga | 56 |
| `rusys` | rūsys po 7 × 8 m dalimi, g/b laiptai, rūsio langas, gilinimas iki įšalo, energija su daliniu rūsiu | 54 |
| `mansarda` | pastogė su 1,2 m sienele, < 1,6 m dalis, frontonai, nuožulnios lubos, gegnės, gaubtas | 51 |
| `l-virtuve` | L virtuvė su sala ir spinta: viena kaina, stalviršis, rozetės plane = sąmatoje, technika | 39 |
| `sklypas` | tvora su vartais, dangos, terasa, baseinas, šlaitas: žemės darbai, atraminės sienelės, veja | 34 |

Rankiniai skaičiavimai – `tests/etalonai/<id>.js` ir bendri įrankiai `tests/etalonai/_ranka-b.js` (geometrija, STR 2.01.02 mėnesinis
balansas parašytas iš naujo). Iš `app/` nieko neimama.

## Radiniai

### Ištaisyta

| ID | Kas | Buvo → tapo (kontrolinis atvejis) | Testas |
|---|---|---|---|
| T48 | Perdanga be laiptų angos | 10 × 10 m, laiptai 1 × 3,6 m: PER-01 100 → 96,4 m²; perdanga virš rūsio – taip pat | `tikslumas-samata.js` |
| T50 | Tvora (`kind: 'fence'`/`'rail'`) – ne pastato siena | +1 143,83 € ir +28 m² GK → 0 | `tikslumas-samata.js` |
| T52 | Naudingasis 0 m² nepakeičiamas kitu skaičiumi | lubos 1,5 m: 63,36 → 0 m²; klaida registruojama (`netErr`) | `tikslumas-samata.js` |
| T47 | Sąramos angoms laikančiose vidinėse sienose | 20 cm siena su 90 cm durimis: SIE-07 0 → 1,4 m | `tikslumas-samata.js` |
| T71 | Tinkavimas pagal sienos medžiagą (`|| true` pašalintas) | 4 × 4 m tarp 2 mūrinių ir 2 GK sienų: SAP-01 22,4 → 11,2 m²; šablonų suma −0,6…−1,85 % | `tikslumas-samata.js` |
| T54 | ŠPP grindinio šildymo vamzdis žiniaraštyje su oras–oras / radiatoriais | 100 m² ŠPP + INZ-32: 670 → 0 m | `tikslumas-samata.js` |

### Ištaisyta (rankinių etalonų radiniai)

| ID | Kas | Buvo → tapo | Rankinis | Testas |
|---|---|---|---:|---|
| TK-258 | Virtuvės moduliai B90/W45/U30/U45/U90 turėjo „būsimus“ KAT kodus, susiduriančius su kitomis prekėmis | B90 475 → 154 €; l-virtuve virtuvė 7 113 → 6 792 € | 154 / 6 792 € | `tikslumas-zinarastis.js` |
| TK-107 | Pamatų modelyje padas skaičiuotas du kartus | l-istriza betonas 34,22 → 29,15 m³ | 29,15 | `tikslumas-zinarastis.js` |
| TK-106 | Žiniaraščio betonas pagal normą 0,36 m³/m, ne pagal pamatų modelį | 17,53 → 29,15 m³ (seimos-100: 20,44 → 33,95) | 29,15 | `tikslumas-zinarastis.js` |
| TK-260 | Veja – atimamas ašių plotas | 564 → 557 m² (šablonai −0,011…−0,021 %) | 556,64 | `tikslumas-zinarastis.js` |
| TK-261 | Žemės darbai 50 cm tinkleliu | 17,93 → 14,735 m³ (25 cm suderintas tinklelis) | 14,738 | `tikslumas-zinarastis.js` |
| TK-262 | Po namu su juostiniais pamatais žemė nenukasama iki grindų pagrindo | 0 → 49,795 m³; PAM-04 17,9 → 64,5 m³ | 64,53 | `tikslumas-zinarastis.js` |
| TK-263 | Atraminių sienelių slenkstis atkarpų galuose | 23,2 → 22,6 m | 22,6 | `tikslumas-zinarastis.js` |
| TK-112 | Dalinis rūsys: dalis be rūsio – „grindys virš lauko“, trūko Ψ | Henv 56,48 → 54,80; Kers 2,08 → 2,10 | 54,8 / 2,11 | `tikslumas-energija.js` |
| TK-104 | Energijoje stogas iš coverRects (įstrižas kampas) | stogo U·A 8,57 → 9,02 W/K | 9,02 | `tikslumas-energija.js` |
| TK-256 | Pastogės stogo gaubtas = planas / cos α | 110,95 → 89,89 m² (tinklelis 20 cm, −0,4 %) | 90,24 | `tikslumas-energija.js` |
| TK-257 | Šildomas tūris – pagal vidinius matmenis, pastogėje po nuožulnomis | 366,94 → 360,03 m³ | 360,12 | `tikslumas-energija.js` |
| TK-108 | Grynasis kontūras atima pusę `intWall`, ne tikro vidinės sienos storio | 37,884 → 37,455 m² | 37,455 | `tikslumas-energija.js` |
| TK-301 | CSV be tarpinės sumos (sąmata be priedų) | pridėta eilutė „Tarpinė suma (sąmata be priedų)“ | – | `tikslumas-invariantai.js` |
| TK-302 | PDF normų lape plotas apvalinamas dukart | 103,548 → „103,5“ (ne „103,6“) | – | `tikslumas-invariantai.js` |

**Etalono rankinės reikšmės pakeistos (su STR citata, ne pagal programą):**
- `mansarda` šildomas plotas Ap 130,75 → 138,24 m²: STR 2.01.02:2016 7 priedo 3 p. – „šildomas plotas apskaičiuojamas pagal vidinius pastato matmenis … visų šildomų pastato patalpų grindų plotų suma“; 1,6 m ribos nėra (ji – naudingojo ploto, STR 2.02.01). Naudingasis plotas lieka 130,75.
- `rusys` šildomas tūris 347,86 → 357,94 m³: 7 priedo 4 p. – tūris „pagal vidinius šildomų patalpų matmenis“, laiptų anga grindyse patalpos tūrio nemažina. Ta pati pataisa – `tests/energija-rankinis.js`.

### Atviri (rankiniai etalonai) – taisoma

| ID | Projektas: dydis | Rankinis | Programa | Nukrypimas | Priežastis |
|---|---|---:|---:|---:|---|
| TK-101 | visi: pertvaros / laikančios vidinės sienos | 52,58 m² | 56,3 m² | +6…+8 % | ilgis ašimis, su dalimi kitos sienos storyje; turi būti laisvas ilgis |
| TK-102 | visi: fasadas, cokolis, rūsio hidroizoliacija | 122,02 m² | 117,4 m² | −3,5…−5 % | ašių perimetras, turi būti išorinio paviršiaus |
| TK-103 / TK-255 | visi: dažymas, plytelės, grindjuostės | 173,7 m² | 185,2 m² | +6…+18 % | ašių perimetras, turi būti grynojo kontūro; grindjuostėms neatimamos durys |
| TK-104 | l-istriza: stogo U·A energijoje | 9,02 W/K | 8,57 W/K | −5 % | coverRects numeta įstrižą langelį |
| TK-105 | l-istriza: stogo plotas | 140,81 m² | 146,2 m² | +3,8 % | įstrižas kontūras aproksimuojamas stačiakampiais (T61/T72 šeima) |
| TK-106 | l-istriza: betonas žiniaraštyje | 29,15 m³ | 17,53 m³ | −40 % | norma 0,36 m³/m prieštarauja pamato skerspjūviui 0,69 m³/m |
| TK-107 | l-istriza: pamatų modelio betonas | 29,15 m³ | 34,22 m³ | +17 % | padas skaičiuojamas du kartus |
| TK-108 | du-aukstai-poslinkis: patalpos prie 25 cm laikančios sienos | 37,455 m² | 37,884 m² | +1,1…+1,8 % | grynasis kontūras atima pusę `intWall`, ne tikro storio |
| TK-109 | du-aukstai-poslinkis: plokščias stogas virš 1 a. dalies | 29,6 m² | 28,0 m² | −5,4 % | ašimis, turi būti išoriniais matmenimis |
| TK-110 | rusys: juostiniai pamatai | 18,0 m | 40,0 m | +122 % | skaičiuojami ir virš rūsio sienų (dvigubai); dalis be rūsio be gilinimo |
| TK-111 | rusys: rūsio iškasa | 198,91 m³ | 179,2 m³ | −9,9 % | ašių plotas, turi būti bent išorinis kontūras |
| TK-112 | rusys: grindų U·A / pamatų Ψ·l | 5,21 / 4,20 W/K | 8,69 / 2,40 W/K | Henv +3,1 %, Kers −1,3 % | dalis be rūsio – „virš lauko“, turi būti ant grunto; trūksta Ψ |
| TK-251 | mansarda, l-virtuve: išorinių sienų mūras su frontonais | 139,72 m² | 108,8 m² | −18…−22 % | frontonai fasade yra, mūre – ne (sisteminis visiems šlaitiniams stogams) |
| TK-252 | mansarda: pastogės pertvaros | 40,46 m² | 45 m² | +11 % | visu aukščiu, ne iki nuožulnių lubų |
| TK-253 | mansarda: nuožulnios lubos | 32,45 m² | 32,8 m² | +1,1 % | santykis ašių daugiakampiu |
| TK-254 | mansarda: lubos su laiptų anga | 16,31 / 40,02 m² | 12,3 / 43,6 m² | −25 / +9 % | anga atimama iš viršutinio kambario lubų, ne iš ten, kur ji yra |
| TK-256 | mansarda: pastogės stogo gaubtas | 90,24 m² | 110,95 m² | +23 % (Henv +3,8 %) | visas planas / cos α, sąvaros ignoruojamos |
| TK-257 | mansarda: šildomas plotas Ap | 130,75 m² | 138,24 m² | +5,7 % | Ap su < 1,6 m dalimis (interpretacija – tikrinama pagal STR) |
| TK-258 | l-virtuve: salos 90 cm spintelė | 154 € | 475 € | +208 % (virtuvė +4,7 %) | kitchen.js KAT kodai '068'–'071' susiduria su kitomis KAT-VIR prekėmis |
| TK-260 | sklypas: likusi veja | 556,64 m² | 564 m² | +1,3 % | atimamas plotas iki ašių, ne užstatymo |
| TK-261 | sklypas: iškasa šlaite | 14,74 m³ | 17,93 m³ | +21,6 % | 50 cm tinklelis nesuderintas su kraštais |
| TK-262 | sklypas: iškasa po namu (PAM-04) | 64,53 m³ | 17,9 m³ | −72 % | su juostiniais pamatais žemė virš grindų pagrindo nenukasama (interpretacija) |
| TK-263 | sklypas: atraminių sienelių ilgis | 22,6 m | 23,2 m | +2,7 % | slenkstis tikrinamas atkarpos galuose |
| TK-264 | sklypas: baseino tipas | betoninis 25 000 € | kompozitinis (BAS-01) 20 000 € | ištaisyta: betoninis = BAS-01 × 1,25 (prielaida – tikslinama), `tikslumas-baseinas.js` 4/4 | V2-E8 aplinkoje `cfg.type` nebeturėjo įtakos (core/site.js) |
| TK-701 | l-istriza: lietvamzdžių išvadai (STD-23) | 5 vnt | 6 vnt | +20 % (stogo etapas +0,2 %) | uždaras keturšlaičio karnizas 47,6 m skaidomas į 3 atvirus ruožus, ⌈ruožas ÷ 10⌉ kiekvienam (core/facade.js:417–431) |
| TK-702 | du-aukstai-poslinkis: g/b plokštė virš 1 a. dalies be 2 a. | 28 m² | 14 m² | −50 % (sienų etapas −4,2 %) | plotas = 1 a. − 2 a. (70 − 56), neatsižvelgiant, kad 14 m² 2 a. – konsolė už 1 a. ribų (core/structure.js:653–662) |
| TK-703 | du-aukstai-poslinkis: monolitinės plokštės betonas žiniaraštyje | 0,22 m³/m² | 0,20 m³/m² | −9 % | quantities.js:31 PER-01-MONO norma „~200 mm“, o D.slabs storis 300 − 80 = 220 mm |
| TK-704 | rusys: juostinių pamatų betonas su rūsiu | 12,42 m³ | 10,98 m³ | −11,6 % | su rūsiu – tipinis −1,50 skerspjūvis, gilinimo eilutės betonas 0, nors sąmatoje gilinama +20 cm (quantities.js:145–148) |
| TK-705 | rusys: rūsio sienų tinkavimas | 80,33 m² | 75,2 m² | −6,4 % | rūsio g/b išorinės sienos laikomos SIE-01 (tinkuojamos), vidinės – GK (netinkuojamos), nors sąmatoje SIE-06 (core/takeoff.js:507–512) |
| TK-706 | mansarda, l-virtuve: tinkavimo plotas (T71) | 60,39 / 43,47 m² | 63,0 / 44,1 m² | +4,3 / +1,45 % | mūrinė dalis – kraštinių ilgio santykis × visas sienų plotas be VISŲ angų; pastogėje 1,2 m sienelės ir aukštos pertvaros sveriamos vienodai (core/takeoff.js:563–564) |

Taip pat etalonai patvirtino žinomus T47, T48 ir T65 (laiptų anga ir sienos storis pagal kraštinės vidurio tašką).
Sutampa (≤ 1 %): STR plotų formulės ir < 1,6 m dalis, išorinės sienos ašimis, langai ir durys (kiekiai ir kainos), dvišlaičio stogo
plotas, kraigai, latakai, vėjalentės, frontonai fasade, U·A sienoms ir langams, du-aukstai-poslinkis Henv ir C1, virtuvės viena kaina
(planuotojas = sąmata), rozetės plane = sąmatoje (24), tvora 105 m ir 46 stulpai, dangų sluoksniai, baseinas.


### Ištaisyta (vienetai, PVM, apvalinimas)

| ID | Kas | Buvo → tapo |
|---|---|---|
| TK-401 (A) | Rangovų paketas, angų žiniaraštis, pakeitimų aktas rašė „be PVM“, nors visos kainos su 21 % PVM | „su PVM“ (EN „incl. VAT“); pvz. dviaukstis-180 elektros paketas 17 892 € – klientas galėjo pridėti dar 3 757 € |
| TK-402 | Kliento PDF, savikainos PDF, užsakymų PDF/CSV, sąmatos CSV be PVM žymos | visur „Kainos su PVM, eurais“ |
| TK-403 | Dokumentų eilutės apvalintos iki euro – suma ≠ „Iš viso“ (iki 7 €) | eilutės centais (`N.Core.money2`), sutampa ±0,005 € |
| TK-404 | `N.Packs.count`: 2,0000001 pakuotės → 3; dydis 0 → Infinity | 2; 0 (santykinė tolerancija 1e-6) |
| TK-405 | Žiniaraštis `Math.ceil` be epsilon: 7540,000000000001 → 7541 plyta (21 atvejis šablonuose) | 7540 |
| TK-406 | Statybininko XLSX `ROUND(…;0)` eilutėse – iki 19 € skirtumas su santrauka | `ROUND(…;2)`, `#,##0.00 €` |
| TK-407 | Kraigai, slėniai, vėjalentės (m) žiniaraštyje virsdavo „m²“ × 1,12 (22,5 m → „25,3 m²“) | metrais × 1,05 → 23,7 m (prielaida – tikslinama) |
| PDF plotai | PDF patalpų žiniaraščio „Iš viso“ – suapvalintų eilučių suma (19 šablonų ±0,01–0,03 m²) | nesuapvalintų plotų suma = bendrasis plotas (invariantų agentas) |

### Atviri (invariantai)

| ID | Kas | Skaičiai | Priežastis |
|---|---|---|---|
| TK-301 | CSV „Iš viso“ – tik bazinė sąmata, be priedų | cabin-40: CSV 122 254 €, kitur 125 402 € | `quantities.js` `N.estimateCSV` nenaudoja kainos suvestinės (S2 sritis) |
| TK-302 | PDF normų lape plotas apvalinamas dukart | 103,548 → 103,55 → „103,6“, santraukoje „103,5“ | `norms.js` ima jau suapvalintą reikšmę (N1 sritis) |
| TK-303 | Sąmata priklauso nuo patalpų ir daiktų tvarkos masyve | su-garazu-180 −2 049 € (−0,67 %), l-150 −1 384 € | `engineering.js` `pickRoom()` ima pirmą tinkamą patalpą; godus taškų jungimas |

### Aprašyta, netaisoma (vienetai)

- TK-408: kiekis apvalinamas `toFixed(1)` prieš dauginant iš kainos – grynasis poveikis −34,67…+28,14 € šablonui (≤ 0,012 %), ženklas kinta, sisteminio poslinkio nėra.
- TK-409: atsarginiame kelyje be inžinerijos plano šviestuvų kainos daugiklis sumuojamas kaip vienetai (šablonai šio kelio nenaudoja).
- TK-410/411: statybos kaina = suapvalintų etapų suma (±3 €), pilno PDF etapai sveikais eurais – T33 sprendimas (kaina = žaidimo mokėjimai).
- TK-413…417: virtuvės modulio kaina iki euro, kabelių ilgiai iki artimiausio metro (ne aukštyn), senas `Schedule.plan` apvalina tarpinius, „vnt“ be taško, užsakymų dialogo sumos sveikais eurais.

### Sprendimai (vienetai)

- **TK-412 – centai ar sveiki eurai.** Užduotis „€ su 2 skaitmenimis“ prieštarauja T33 (santraukos sveikais eurais, `t33-viena-kaina.js` tikrina „115 €“).
  Sprendimas: eilučių lentelės dokumentuose – centais (kad eilučių suma sutaptų su „Iš viso“), santraukos – sveikais eurais (T33).
  Jei savininkas norės centų ir santraukose – `N.Core.money(v, { dec: 2 })` tai palaiko, keičiamas tik T33 testas.
- Visos programos kainos laikomos su 21 % PVM (`N.VAT_RATE`, prices.js). Kainų šaltinių citatos „… be PVM“ (`src`) – šaltinio kaina; įkainis jau perskaičiuotas su PVM.
- Pakuočių ir žiniaraščio kiekių apvalinimas aukštyn – su santykine tolerancija 1e-6.
- Auksiniai vaizdai po sulyjimo su A1 perrašyti tik dėl T48 (13 šablonų PER-01) ir T71 (29 šablonai SAP-01); kitų skirtumų – 0 (`golden.js --check` 29/29).

## Laukia eksperto

**Energetikos auditoriui (STR 2.01.02:2016):**
- TK-501: kai C1 > 1 (klasės C–G), STR skaičiuoja per atskaitinį pastatą (81 p., 2.602–2.604): C1 = 1 + (Q − Q_N)/(Q_R.H − Q_N.H); programa naudoja paprastą santykį. A++ neveikia.
- TK-502: Kers (89 p., 2.613) vardiklyje tik šildymas, vėdinimo elektra ir vėsinimas; programa įtraukia ir karštą vandenį – Kers mažesnis (atsargu). Šablonų Kers 1,50–2,72, klasė nesikeistų.
- TK-503: netikrinami trys A++ reikalavimai (1 lentelė): 7.4 pertvarų ir perdangų šiluminės savybės, 7.6 / 93.1 p. Q_H ≤ 451·Ap^−0,39, 7.9 / 93.2 p. Q_PR ≤ 546·Ap^−0,2. Pagal 93.1 p. visi šablonai turi atsargą (qh 21–53 kWh/m² prieš ribą 47–94).
- C2 neįskaičiuoja karšto vandens cirkuliacijos nuostolių (39.1 p., 2.132).
- Ar laiptų angą įskaičiuoti į šildomą plotą Ap (7 priedo 3.2 p. – laiptinės sumuojamos kiekviename aukšte); dabar atimama.

**Konstruktoriui:**
- Juostinio pamato skerspjūvis: viršus −0,20 m, siena išorinės sienos storio, padas (storis + 0,30) × 0,30 m, pado altitudė pagal įšalą (−0,45 − 1,20, apvalinama žemyn iki 10 cm) – inžinerinė prielaida.
- Po juostiniais pamatais žemė lyginama ir užpilama iki −0,45 m (grindų pagrindas).
