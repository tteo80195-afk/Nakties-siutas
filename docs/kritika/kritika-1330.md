# KRITIKA 13:30 – 1 ratas (nauji namai 37–44, 14, 02)

Versija – `naktis-cedreo` 5ed6a211 (13:21). Namus 02, 14, 37, 39–43 atkūriau iš naujo per sąsają. **38 ir 44** nespėjo per mano 400 s ribą, todėl jų projektai – 12:03 kopijos, atidarytos su šiuo kodu.
PDF žiūrėjau tik 37 ir 38 namų (programos „Kurti PDF“ numatytasis paketas, 65–66 lapai). Kadrai: `kadrai/1330/`.

**Svarbiausia:** savininko kubas (37) sugadintas viena klaida – ant stogo terasos programa pati uždeda čerpinį stogą. Nuėmus jį namas atrodo puikiai (kadras 01). **Klaida yra ir STABILI A (8147125f)** – jos savininkui nerodyti, kol nr. 1 netaisytas.

| Nr. | Kas blogai | Kaip turi būti | Kam |
|---|---|---|---|
| **1 kritinė** | **37, 40, 42: ant plokščio stogo terasos – dvišlaitis čerpių stogas.** Kadrai 01, 02. Atsirado su 4c5076b1. Stogas prisideda dar braižant, kol tipas numatytasis (dvišlaitis); `lowerKind: 'gable'` įstringa ir lieka pasirinkus plokščią stogą su terasa (`isore-stogai.js:157`). Dėl to blogi ir PDF viršelis, stogo planas, fasadai bei sąmata | Pasirinkus plokščią stogą arba „Terasa ant stogo“, automatinis (`lowerAuto`) stogas nuimamas. Ten, kur nupiešta terasa, jis nededamas niekada. Testas: 37, 40 ir 42 projekte `lowerAuto` = 0 | **IŠORĖ** |
| **2 kritinė** | **37: lietvamzdžiai eina per svetainę ir 2 a. koridorių**, o prie konsolių kabo ore iki žemės. Kadrai 01, 03. Nuėmus stogą dingsta, bet tas pats grės bet kuriam namui su konsole ir šlaitiniu stogu | Vamzdis niekada ne patalpoje. Prie konsolės – atsitraukia po perdanga prie apatinės sienos arba įlaja viduje šachtoje | **IŠORĖ** |
| **3 kritinė** | **41: per visą svetainę ir virtuvę eina ~30 cm laiptelis su pliko betono briauna** – grindys virš rūsio aukščiau nei virš konsolės. Kadras 04 | Viso aukšto grindys viename lygyje, konsolės perdanga tame pačiame aukštyje | **P** |
| **4** | **41: po konsole tamsi cokolio juosta ir du platūs tamsūs stulpai**, kurių niekas nepiešė. Cokolinio aukšto langai jau matomi – pusė darbo padaryta. Kadras 05 | Konsolė tikrai kabo: briauna ir apačia fasado spalvos, cokolis eina tik apatinio aukšto kontūru | **P** |
| **5** | **02: stogo galas prie terasos atviras** – matosi stogo vidus. K30 pažymėtas pataisytu, name tebėra. Kadras 06 | Frontonas uždarytas siena iki kraigo | **IŠORĖ** |
| **6** | **38 dvaras: vietoj portiko – plonas stogelis ant 2 lieknų stulpelių**, balkonas virš jo kabo atskirai. 39 – tas pats. Kolonų laukai programoje jau yra (44fd3818), bet kopijuotojas renkasi prieangį ir rašo „ok“ | 6 kolonos per visą aukštį, frontonas arba balkonas ant jų. Kopijuotojas renkasi portiką ir tikrina kolonų skaičių | **KOKYBĖ**, vaizdą – **IŠORĖ** |
| **7** | **38 PDF fasade portiko ir balkono nėra** – pietų fasadas plikas. Pjūvio perspektyvoje sienos – pilki blokai be apdailos. Kadras 10 | Fasado brėžinyje viskas, kas matosi 3D: kolonos, stogelis, balkonas, turėklai. Pjūvyje – apdailintos sienos | **EKRANAS** |
| **8** | **PDF viršelyje ir galerijoje namas mažytis** – 37 užima apie ketvirtį, 38 apie penktadalį pločio; matosi kelias ir svetimi namai. Kadras 09 | Namas užima 60–70 % kadro pločio, kamera žemiau, iš gražiausio fasado pusės | **EKRANAS** |
| **9** | **40: į garažą nėra įvažiavimo** – prie vartų pieva, takas veda tik prie durų. 083f5721 rašo pataisyta, kadre nematyti. Kadras 07 | Danga nuo gatvės iki garažo vartų slenksčio | **P** |
| **10** | **37: svetainės lubos dviejų spalvų** – vidurys baltas, pakraštys rusvas ir grublėtas, su aiškia linija. Matosi ir nuėmus stogą. Kadras 11 | Visos lubos vienodos: glaistytos, baltos | **P** |

## Kas gerai
- **14 – labai geras** (kadras 12): sienos per stogą nebelenda, langai stogeliuose. Tinka rodyti.
- **39:** mansarda tvarkinga, stoglangiai ir stogeliai vietoje; trūksta tik portiko (nr. 6).
- **43:** abu tūriai ir jungtis geri. Smulkmena IŠOREI: neprašyti langeliai frontonuose.
- **37 be automatinio stogo:** konsolės, vitrinos, terasa su stiklo turėklu ir antstatas – kaip prašė savininkas.
- **PDF** pasidaro per ~24 s mano konteineryje be vaizdo plokštės; viršelyje niekas neužlipa.

## Netikrinta
- 44 namas nauja versija: 12:03 kopijoje vila dar be šlaitinio stogo, balkonas ant bokštelio. IŠORĖ rašo pataisyta – reikia kopijuoti iš naujo.
- Termomediena tik 2 aukštui ir antstatas be apdailos: kopijuotojas jų nenustato, todėl visi kadrai balti.
- Kliento PDF svetainė (K29) šiems namams. `ekranas-pdf.js` šablonuose: 3 iš 4 gerai, `inf-1a-0r-3m-01` vos virš ribos (16,6 prie 16); testo pabaigos nesulaukiau.

**Eilė:** 1 → 3 → 6 → 4 → 2 → kiti. Po nr. 1 iš naujo kopijuoti 37, 40, 42 ir tik tada skelbti STABILI.
