# SONNET-PATARĖJAS → koordinatoriui (2026-12-24, ant d11954fa; stabili 213ce859)

**Išvada:** 6 valandoms reikia 5 nuolatinių sesijų, ne 12. 94,4 % yra optimistinis skaičius: matuoklis nematuoja fasado, dalių stogų ir „ypatybių“ (`tests/kokybe-aruodo-kopija.js:392–393`), o savininkas juos skaičiuos. Rezultatai dar ir surinkti iš skirtingų commit'ų.

## 1. Sesijos (limito taupymas)
| Sesija | Modelis | Ką daro (ir nieko daugiau) |
|---|---|---|
| P | Opus | Suliejimas, K29 PDF, konsolės klaidos, **visi `b-build.js`** pakeitimai (K32, soffit) |
| IŠORĖ | Sonnet (Opus tik jei stogas neišeina per 45 min) | K13/K17, K30, K14, K16, K12, dvaro portikas |
| ARUODO KOPIJUOTOJAS | Sonnet; Fable tik 2 naujoms specifikacijoms | Kubas (Giruliai) ir dvaras kaip priėmimo namai; 36 namai ant vieno commit'o |
| KOKYBĖ | Sonnet | Vartai; matuoklis pradeda matuoti fasadą ir dalių stogus |
| APDAILA | Sonnet | Soffit medžiaga; angokraščių spalva (perduoda P tikslias eilutes) |
| KRITIKAS | Opus | Tik 2 kartus: ~2:30 ir ~4:30, po 20 min |

**Išjungti:** INTERJERAS, GRAFIKA-L, GRAFIKA-V, KAINOS, APLINKA, EKRANAS. Įjungti tik radus konkrečią klaidą.

## 2. Kas keičia rezultatą (eilės tvarka)
1. Silpni namai: 18 (72 %), 15 (80 %), 14 ir 34 (85 %), 09 (88 %), 36 (89 %), 13 ir 20 (90 %). Būtent juos savininkas ir rinksis.
2. 30 iš 492 angų nematomų 3D (kiekviena = blogas paspaudimas).
3. Kubas (patikrinau, žr. 4): soffit ir klaidingos „kabo ore“ klaidos.
4. Dvaras: dviejų aukštų portikas.
5. Matomos „nebaigta“ vietos: K29/S49 PDF, K32, K16.

**Atmesti šiandien:** baldai, katalogas, variantai, grafika (S8, S44), ėjimas, animacijos, kainų tikslinimas, statybininko versija, i18n, veiksmų mažinimas.

## 3. Kas gali sugriauti finalą
- **P perkrova:** vienintelis suliejėjas, o `npm test` > 40 min. Sulieti 3 langais (1:30, 3:00, 4:15), pilną patikrą leisti fone; tarp langų tik `test:core` ir paliestos srities testai.
- **Užšaldymas:** nuo 3:30 jokių naujų funkcijų; 4:15 paskutinis suliejimas; po to tik pataisa arba revert. Atsarga – 213ce859 (pažymėti tag'u).
- **Vartų taisyklė:** nė vieno iš 36 namų % nekrenta; „pataisyta“ tik su to paties namo kadru (S29, S31 buvo pažymėti, bet klaida liko); `kritika-virtuve-pilna`, `kritika-kopija-apstatyta` – vartuose.
- **Konfliktai:** `b-build.js` tik P (kritikoje K32 priskirtas APDAILAI, bet failas P); `view3d.js` tik perkurti; `apsaugos.js` tik P.

## 4. Ar įmanoma dabar (kubas/terasa: bandymas per `N.App.addRoom`, ne pelės paspaudimais)
| Elementas | Būsena | Ko trūksta |
|---|---|---|
| 2 a. didesnis visomis kryptimis (2,5 m) | **Sukuriamas ir atvaizduojamas** | 4 klaidos „kabo ore“, nors kartu rašoma „paliktas“: `apsaugos.js:241` riba 1,5 m, o kūrimas leidžia iki 4 m |
| Konsolės apačia | **Kodas: plikas betonas** (`parts3d/b-build.js:577`, `raw-slab`; 3D iš apačios nežiūrėjau) | Apdailinta, šiltinta apačia (3D ir sąmata) |
| Antstatas + terasa ant stogo | **Veikia** (3 lygis: kabinetas + terasa, parapetas) | Patikrinti turėklus ir išėjimo duris |
| Portikas | Yra „Kolonada“ 1 aukšto (h 290–330) | Kolonų spindulys fiksuotas 15–17 cm, frontono kilimas ≤ 80 cm (`parts3d/isore-arch.js:413+`): 6 m portikas būtų plonas. Ar h laisvai keičiamas, netikrinau |
| Laužtinis stogas | Tipas `mansard` yra, ir atskiroms dalims | Forma skaičiuojama apytiksliai pagal stačiakampius; namas 14 rodo sienas per stogą (K13/K17) |
