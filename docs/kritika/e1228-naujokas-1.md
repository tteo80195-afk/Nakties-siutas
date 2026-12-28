# Naujokas e1228, 1 dalis: namo konfigūratorius, paprasta versija (2026-12-28)

**Kas tikrino:** žiūrėta akimis žmogaus, kuris niekada nestatė namo. Šaka `naktis-cedreo` (9e3ba13), aplankas `app`. Kodas nekeistas.

**Kaip:** Playwright + Chrome, 1440 × 900, tikri pelės ir klaviatūros veiksmai.

**Svarbi išlyga:** vaizdas piešiamas procesoriumi (SwiftShader), ne vaizdo plokšte. Todėl viskas lėta, o 3D defektus (R1, R2, R9, juostas rūsyje) verta patikrinti tikrame kompiuteryje.

## Ar pavyko be pagalbos

| Užduotis | Rezultatas |
|---|---|
| a) Šablonas, virtuvė, stogas | Iš dalies. Stogą pakeičiau lengvai. Virtuvę „suplanavau“, bet jos taip ir neapžiūrėjau (mačiau tik spintos kraštą). |
| b) 90 m² nuo tuščio lapo | Pavyko. Gavosi 80 m² naudingojo (89,6 m² pagal sienų ašis). Kaip taikyti į 90 m², nesupratau. |
| c) Namas su rūsiu šlaite | Iš dalies. Namą su rūsiu radau, šlaitą įjungiau, bet nei šlaito, nei rūsio 3D vaizde nesupratau. |
| d) Kiemas, baseinas, terasa | Pavyko, su erzinančiomis vietomis. |
| e) Kaina, trukmė, PDF | Pavyko. PDF – 53 puslapiai, pusės jų nesupratau. |

## Radiniai

Trukdo: **sustabdo** / **erzina** / **smulkmena**. Sesijos pagal `docs/KOMANDA.md` (priskyrimas – mano spėjimas).

| Nr. | Kas ir kur | Kaip atkartoti | Trukdo | Sesija | Kadras |
|---|---|---|---|---|---|
| R1 | **Vaizde „Iš viršaus“ be stogo nėra baldų, virtuvės ir grindų apdailos.** Kambariai tušti ir pilki, nors 2D plane ir vaizde iš vidaus baldai yra. | Pradžia → Šablonai → Šeimos namas → palaukti 35 s → Vidus → Iš viršaus. Palaukti 40 s ir priartinti – baldų neatsiranda. Taip pat skirtuke Planas. Atkartota švarioje sesijoje. | sustabdo | P (`e-view`), tikrinti su I (`d-furn`) | [08](kadrai/e1228-naujokas/08-be-stogo-tuscia.jpg) |
| R2 | **Rūsys šlaite iš viršaus nesuprantamas:** langų rėmai stovi atskirai nuo sienų, matosi ore kyšančios durys. | Šablonai → Rūsiai 1 → „Stačiakampis vienaaukštis su rūsiu, 2 miegamieji“ → Rūsys → Aplinka → Reljefas → Šlaitas → 4 → mygtukas „be stogo“. Lygiame sklype irgi neaišku: durys aukščiau sienų, laiptų nesimato. | sustabdo | P (3D), L (reljefas) | [19](kadrai/e1228-naujokas/19-rusys-pakibe-langai.jpg), [20](kadrai/e1228-naujokas/20-rusys-is-virsaus.jpg) |
| R3 | **Dvi skirtingos kainos tame pačiame ekrane.** Viršuje 233 441 € ir 14,0 mėn., „Sąmatoje“ 233 101 € ir 13,9 mėn. | Šeimos namas (233 431 €) → Išorė → Stogas → Keturšlaitis (233 101 €) → Atšaukti (233 441 €, o ne 233 431 €) → Grąžinti (stogas vėl keturšlaitis, viršuje lieka 233 441 €) → Sąmata. | erzina (skaičius neteisingas – taisyti pirmiausia) | K (`live-price`, `price-summary`), P (atšaukimas) | [10](kadrai/e1228-naujokas/10-dvi-kainos.jpg) |
| R4 | **Pakeitus stogą pasikeičia ir fasadas:** ilgoji priekinė siena ir kairysis galas vietoj kreminio tinko tampa medinėmis lentomis (dešinysis galas lieka kreminis). Fasado skydelis toliau rodo „kreminis · 81 €/m²“. | Šeimos namas → Išorė → Stogas → Keturšlaitis. Atkartota du kartus. | erzina | X | [09](kadrai/e1228-naujokas/09-keturslaitis-fasadas.jpg) |
| R5 | Šlaito beveik nesimato: kamera prisikiša prie sienos, net esant 4 m skirtumui žemė atrodo lygi. Palei pamatą atsiranda įstrižos šviesios juostos, nesupratau, kas tai. | Rūsio šablonas → Aplinka → Reljefas → Šlaitas → 4. | erzina | L, P (kamera) | [17](kadrai/e1228-naujokas/17-slaitas.jpg) |
| R6 | Rūsyje per sienas eina juodos įstrižos juostos, apačioje prasišviečia žalia žemė. | Kaip R5, tada Vidus → Rūsys. Atkartota du kartus, be šlaito juostų nėra. | erzina | L, P | [18](kadrai/e1228-naujokas/18-rusys-juostos.jpg) |
| R7 | Virtuvės planuotojas paslėptas: paspaudus kambarį „Virtuvė su svetaine“ reikia slinkti 3–4 ekranus pro grindis, katalogą, matmenis, epoksidą, plyteles. | Šeimos namas → Vidus → Virtuvė su svetaine. | erzina | I, P | [04](kadrai/e1228-naujokas/04-virtuves-mygtukas.jpg) |
| R8 | „Suplanuoti virtuvę“ pakeičia kainą, bet kamera neatsisuka į virtuvę – atrodo, kad niekas neįvyko. | Toliau nuo R7 → Suplanuoti virtuvę. | erzina | I | [05](kadrai/e1228-naujokas/05-virtuve-suplanuota.jpg) |
| R9 | Pasirinkus „L forma“ pranešimas „Nepavyko išvengti visų pažeidimų – žr. patikras“. Kur tos patikros – nežinau. | Virtuvės planuotojas → L forma. | erzina | I | [06](kadrai/e1228-naujokas/06-l-forma.jpg) |
| R10 | Pavilkus pelę apsidairyti visas 3D langas tampa lygiai pilkas, be paaiškinimo. Atgal padeda tik vilkimas į kitą pusę. | Vidus → vilkti 3D nuo (400, 450) iki (900, 450). | erzina | P | [07](kadrai/e1228-naujokas/07-pilkas-vaizdas.jpg) |
| R11 | Tuščiame lape kortelė „Nubraižykite pirmą kambarį“ suspausta į mažą 2D langelį, piešti irgi tenka mažame. Mygtuką „Apkeisti 2D ir 3D“ radau ne iš karto. | Pradžia → Tuščias lapas. | erzina | EKRANAS | [11](kadrai/e1228-naujokas/11-tuscias-lapas.jpg) |
| R12 | Įrašiau 5x9, brėžinyje matau „5 m“ ir „9 m“, o kambarys – 39,6 m², ne 45. Nesupratau, kaip pataikyti į 90 m². | Kambarys → įrašyti `5x9` → Enter. | erzina | P (`plan2d`) | [12](kadrai/e1228-naujokas/12-kambarys-5x9.jpg) |
| R13 | Vienas langas parinktas 300 cm (dydžio nesirinkau), o paskui programa įspėja, kad reikia plieninės sijos. | Tuščias lapas → 4 kambariai → Langas → kairė svetainės siena → Sąmata → Plačiau. | erzina | P, A | [13](kadrai/e1228-naujokas/13-langas-300.jpg) |
| R14 | „Namas pagal norus“ neklausia nei rūsio, nei šlaito. | Pradžia → Namas pagal norus. | erzina | P (`genui`) | [15](kadrai/e1228-naujokas/15-namas-pagal-norus.jpg) |
| R15 | Šablonų aprašai prieštarauja patys sau: „Vieno aukšto“, bet „2 aukšt.“; „L formos“, bet aprašyme „u formos“ ir žyma „U formos“. | Šablonai → Rūsiai 1 → „Namas su rūsiu“ ir „L formos vienaaukštis su rūsiu“. | erzina | P (`templates`) | [16](kadrai/e1228-naujokas/16-rusio-sablonai.jpg) |
| R16 | Pridėjus baseiną visų kitų baseinų kainos staiga sumažėja (18 100 → 13 503 €, 24 035 → 17 622 €) be paaiškinimo. | Kiemas → Stačiakampis baseinas → Pridėti. | erzina | K, EKRANAS | [21](kadrai/e1228-naujokas/21-kiemas.jpg) → [22](kadrai/e1228-naujokas/22-baseinu-kainos.jpg) |
| R17 | Vartotojas mato vidinius užrašus: „ruošia Aplinka – duomenų ir kainos dar nėra“, „– Aplinkos modelis“, „Aplinkos kubilas“. Viena katalogo kortelė be paveikslo. | Kiemas → Dangos → „Lauko keramikos plytelės“; Kiemas → Baseinai. | erzina | EKRANAS (`ekranas-kiemas.js`) | [23](kadrai/e1228-naujokas/23-vidinis-tekstas.jpg), [21](kadrai/e1228-naujokas/21-kiemas.jpg) |
| R18 | Nauja terasa padedama atskirai nuo namo, ant tako prie lauko durų, be įspėjimo. | Kiemas → Dangos → Medinė terasa → Pridėti. | erzina | EKRANAS, L | [24](kadrai/e1228-naujokas/24-terasa-ant-tako.jpg) |
| R19 | Kiemo lange parašyta, kad perkelti galima ir 3D „dukart spustelėjus“, bet dukart spustelėjus terasą ji nepažymima, o kamera atitolsta. 2D plane veikia. | Po R18 → Žiūrėti 3D → dukart ant terasos. Atkartota du kartus. | erzina | P (`e-view`, `f-edit`) | [25](kadrai/e1228-naujokas/25-dukart-paspaudus.jpg) |
| R20 | Paprastoje versijoje „Dokumentai“ rodo intervalą „253 000 – 265 000 €“ ir „14,0–15,1 mėn.“, nors viršuje ir „Sąmatoje“ – vienas skaičius. Nesupratau, kiek iš tikrųjų kainuos. | Dokumentai. | erzina | EKRANAS (`ekranas-ui.js`), K | [28](kadrai/e1228-naujokas/28-santrauka-intervalai.jpg), [27](kadrai/e1228-naujokas/27-samata.jpg) |
| R21 | PDF dialogas paprastoje versijoje iš karto siūlo „Pilną paketą (statybai)“: 53 puslapiai su mazgais, kodais, elektros skydo schema. Sąvokų „?“ yra, bet tai ne dokumentas naujokui. | Dokumentai → Atsisiųsti → Atsisiųsti PDF. | erzina | P (`export`, `pdf`) | [30](kadrai/e1228-naujokas/30-pdf-dialogas.jpg), [31](kadrai/e1228-naujokas/31-pdf-perziura.jpg) |
| R22 | PDF sąmatoje keturios eilutės vienodu pavadinimu „Lauko baseinas“ su skirtingomis sumomis (ir dar kelios kitame puslapyje). Nesupratau, už ką moku. | PDF su baseinu, 28–29 psl. | erzina | K (`estimate`), P | [32](kadrai/e1228-naujokas/32-pdf-baseinas-4-kartus.jpg) |
| R23 | PDF tekstas užlipa ant poraštės ir išeina už lapo. | PDF 38 ir 39 psl. | erzina | P (`pdf`) | [33](kadrai/e1228-naujokas/33-pdf-tekstas-ant-porastes.jpg) |
| R24 | Šablono namo, kurio konstrukcijų nekeičiau, PDF yra raudoni įspėjimai („šilumos tiltelis“). Išsigandau, kad namas blogas, ir nežinau, ką daryti. | PDF 18 ir 22 psl. | erzina | P (brėžiniai) | [34](kadrai/e1228-naujokas/34-pdf-raudoni-ispejimai.jpg) |
| R25 | PDF mygtukas paslėptas suskleistoje „Atsisiųsti“ dalyje, po palyginimais. | Dokumentai → slinkti į apačią. | smulkmena | EKRANAS, P | [29](kadrai/e1228-naujokas/29-pdf-pasleptas.jpg) |
| R26 | Atidarius šabloną daugiau kaip 9 s matyti tik dangus, jokio „kraunasi“ (mano aplinkoje namas atsirado iki 29 s). | Šablonai → Šeimos namas. | smulkmena | P | [03](kadrai/e1228-naujokas/03-kraunasi.jpg) |
| R27 | Viršuje parašyta „Viduje“, nors žiūriu į namą iš lauko. | Atidaryti bet kurį šabloną. | smulkmena | P | [03](kadrai/e1228-naujokas/03-kraunasi.jpg) |
| R28 | Antraštė „Įranga ir poilsis“ du kartus iš eilės. | Vidus → kambarys → slinkti. | smulkmena | FABLE | [35](kadrai/e1228-naujokas/35-iranga-dvigubai.jpg) |
| R29 | Virtuvėje-svetainėje plytelių zona iš anksto „Vonios sienos iki 120 cm“. | Kaip R7. | smulkmena | A | [04](kadrai/e1228-naujokas/04-virtuves-mygtukas.jpg) |
| R30 | 2D plane matmenys ir linijos užlipa ant kambarių pavadinimų. | Pažymėti kambarį; nupiešti kambarį 5x9. | smulkmena | P (`plan2d`) | [36](kadrai/e1228-naujokas/36-matmenys-ant-pavadinimu.jpg), [37](kadrai/e1228-naujokas/37-linija-per-pavadinima.jpg) |
| R31 | Mažame 3D langelyje mygtukų tekstai nukirpti („Trečiu asmeni“). | Apkeisti 2D ir 3D. | smulkmena | EKRANAS | [37](kadrai/e1228-naujokas/37-linija-per-pavadinima.jpg) |
| R32 | Tekstas siunčia į „4 žingsnį Sąmata“, bet skirtukai nenumeruoti, o „Sąmata“ – penkta. | Tuščias lapas, dešinys skydelis. | smulkmena | P (`app.js`) | [11](kadrai/e1228-naujokas/11-tuscias-lapas.jpg) |
| R33 | Patarimas sako, kad langai žiūri „tik į rytus ar vakarus“, nors dalis žiūri į šiaurę. | b užduoties namas → Sąmata → Plačiau. | smulkmena | P (`norms.js`) | [14](kadrai/e1228-naujokas/14-patikros.jpg) |
| R34 | 2D plane baseinas ir nauja terasa – stačiakampiai be pavadinimų; „0 %“ užlipa ant „Įvažiavimas“. | Po d užduoties – 2D planas. | smulkmena | L (`site2d`) | [26](kadrai/e1228-naujokas/26-planas-be-pavadinimu.jpg) |
| R35 | Ta pati terasa: kataloge +1 625 €, objekto skydelyje „sąmatoje 1 540 €“. | Pažymėti terasą 2D plane. | smulkmena | K | [38](kadrai/e1228-naujokas/38-terasa-perkelta.jpg) |
| R36 | Baseino aprašyme „aikštelė su gultais“, gultų nepamačiau. | Kiemas → baseinas → Žiūrėti 3D. | smulkmena | L, EKRANAS | – |

## Pakartota po 07:33 UTC pataisymų (`naktis-cedreo` 3ffdd13e)

Tikrinti tik R1–R4 ir R6; kiti radiniai naujoje versijoje nebandyti.

| Nr. | Rezultatas |
|---|---|
| R1 baldai iš viršaus | **liko** |
| R2 rūsys šlaite iš viršaus | **liko** |
| R3 dvi kainos | **liko** (tie patys 233 441 € ir 233 101 €) |
| R4 fasadas keičiasi su stogu | **liko** |
| R6 rūsio sienos | **pataisyta iš dalies:** žalia žemė nebeprasišviečia, juodos juostos liko ([39](kadrai/e1228-naujokas/39-pakartota-rusys.jpg)) |

## Papildomai: pirmo paleidimo gidas (kodas 3ffdd13e, apie 08:20–08:30 UTC)

Pradžios ekrane paspaudžiau „Pradėti“, pasirinkau „Šeimos namas“ ir perėjau visus 10 žingsnių. Kur gidas laukė veiksmo (4–6 žingsniai), spaudžiau „Parodyk už mane“, kaip daryčiau nežinodamas, ką daryti.

| Nr. | Kas ir kur | Kaip atkartoti | Kiek trukdo | Sesija | Kadras |
|---|---|---|---|---|---|
| R37 | 4 žingsnis „Sienos“: „Parodyk už mane“ prie paruošto namo prilipdo 3×2,5 m „Patalpą“ be durų. Kaina 233 431 → 244 239 €, plotas 130,8 → 136,9 m², „Sąmatoje“ atsiranda „1 klaida: Į patalpą nėra durų“. Gidas apie tai nepasako ir baigiasi „Jūsų pirmasis namas paruoštas!“ | Pradėti → Šeimos namas → 4 žingsnis → Parodyk už mane | erzina (rimta: be klausimo pakeičia namą ir kainą; taisyčiau pirmiausia) | P (`mission.js`) | [41](kadrai/e1228-naujokas/41-gidas-pries-parodyk.jpg), [42](kadrai/e1228-naujokas/42-gidas-prikibo-patalpa.jpg), [44](kadrai/e1228-naujokas/44-gidas-klaida.jpg), [45](kadrai/e1228-naujokas/45-gidas-pabaiga.jpg) |
| R38 | 6 žingsnis: „Parodyk už mane“ įdėto lango skydelyje „Nuo viršutinio kampo“ rodo −16 cm (neigiamas atstumas). Ar anga tikrai kerta sieną, iš kadro nematau | tas pats, 6 žingsnis | smulkmena | P | [43](kadrai/e1228-naujokas/43-gidas-langas-minus16.jpg) |
| R39 | 7 žingsnio tekstas siūlo „Vaikščioti“, o 3D lange tokio mygtuko nėra (yra „Trečiu asmeniu“ ir „Pirmu asmeniu“) | 7 žingsnis | smulkmena | P | – |
| R40 | 10 žingsnis ir pradžios ekranas mini meniu „Projektas“, o ekrane tėra ženklas ☰ be užrašo (pavadinimas tik užvedus pelę) | 10 žingsnis | smulkmena | P, EKRANAS | [45](kadrai/e1228-naujokas/45-gidas-pabaiga.jpg) |
| R41 | 1 žingsnis: pradžios ekrano 3D vaizdas nutrūksta virš gido kortelės, apačioje lieka tuščia pilka juosta; atrodo nebaigta | Pradėti | smulkmena | EKRANAS | [40](kadrai/e1228-naujokas/40-gidas-sveiki.jpg) |

Kas gide gerai: visi 10 žingsnių pereiti be užstrigimo, skiltys atsidaro pačios, paryškinamas reikiamas mygtukas, „Parodyk už mane“ ir „Praleisti“ neleidžia įklimpti, o „Pataisyti visus (1)“ sąmatoje pats pridėjo duris (244 524 → 244 530 €) ir klaida dingo. Pati prilipdyta patalpa liko.

## Papildomai: „Statyba“, ėjimas (kodas 3ffdd13e, apie 08:26–08:33 UTC)

| Nr. | Kas ir kur | Kaip atkartoti | Kiek trukdo | Sesija | Kadras |
|---|---|---|---|---|---|
| R42 | „Statyba“: dar neprasidėjus darbams (8 diena, išleista 0 €) tuščiame sklype jau stovi visi langai ir durys (ir antro aukšto, ore), laiptukai ir vazonai. 40 dieną, dar be pamatų, tebestovi. Atrodo sugedę. Pakartota su dviem namais (Šeimos namas ir „Greitas namas“) | Statyba → ▶ Statyti | erzina (rimta: pirmas, ką matai) | P | [46](kadrai/e1228-naujokas/46-statyba-langai-ore.jpg), [47](kadrai/e1228-naujokas/47-statyba-40-diena.jpg) |
| R43 | Statybos pabaigoje „išleista 246 335 €“, o viršuje kaina 244 558 € (kitame name 246 177 ir 244 530). Priežastis tikriausiai žurnale apačioje (meistro klaida +204 €, ❄), bet prie sumos nepaaiškinta | Statyti → ×20 → pabaiga | smulkmena | P, K | [48](kadrai/e1228-naujokas/48-statyba-pabaiga.jpg) |
| R44 | Du taškai: „darbai prasidės 2027 m. sausio 11 d..“ | Statyti, pirmas pranešimas | smulkmena | P | [46](kadrai/e1228-naujokas/46-statyba-langai-ore.jpg) |
| R45 | „Greitas namas“ L formos pavadinamas „Mano namas – l formos“: mažoji „l“ skaitosi kaip „I“ | Greitas namas → L formos → Sukurti | smulkmena | P | – |

Kas gerai: „Greitas namas“ visiškai suprantamas, namas atsiranda su kambariais (prašiau 120 m², gavau 115,2 m²); statybos žurnalas su vėlavimais įdomus ir aiškus; „Pirmu asmeniu“ įsijungia vienu paspaudimu. Judėjimo klavišais nebandžiau (koordinatorius nukreipė į 2 dalį).

## Pakartota 10:29–10:42 UTC (`darbas/e1228-pagrindinis` 0338ccf6)

Tikrinta tik R1–R4, R17, R18, R37, tais pačiais mygtukais Playwright naršyklėje 1440×900. Kiti radiniai šioje versijoje iš naujo netikrinti.

| Nr. | Rezultatas | Ką mačiau | Kadras |
|---|---|---|---|
| R1 baldai iš viršaus | **pataisyta** | „Iš viršaus“ be stogo matyti baldai, virtuvė, grindys | [49](kadrai/e1228-naujokas/49-pakartota-r1-is-virsaus.jpg) |
| R2 rūsys šlaite iš viršaus | **pataisyta iš dalies** | Pakibusių rėmų ir ore kyšančių durų nebėra, matyti laiptai, lentynos, katilas (vaizdą pasukus). Liko: iš pradinio kampo rūsį dengia didelė tamsi trikampė plokštuma, ant vidinių sienų tamsūs įstriži pleištai, pievoje juodas apskritimas, kurio nesupratau | [50](kadrai/e1228-naujokas/50-pakartota-r2-rusys.jpg), [51](kadrai/e1228-naujokas/51-pakartota-r2-tamsi-plokstuma.jpg) |
| R3 dvi kainos | **pataisyta** | 233 518 € → keturšlaitis 232 856 € → Atšaukti 233 518 € → Grąžinti 232 856 €; „Sąmata“ rodo tą patį, ką viršus | – |
| R4 fasadas keičiasi su stogu | **pataisyta** | Pakeitus į keturšlaitį fasadas lieka kreminis | [52](kadrai/e1228-naujokas/52-pakartota-r4-fasadas.jpg) |
| R17 vidiniai užrašai | **pataisyta iš dalies** | „ruošia Aplinka“ ir „Aplinkos“ tekstų „Dangose“ ir visame baseinų kataloge (47) neberadau. Kortelių be paveikslo dabar daug, žr. R46 | [53](kadrai/e1228-naujokas/53-dangu-katalogas-be-paveikslu.jpg) |
| R18 terasa ant tako | **pataisyta** | Nauja terasa prigludusi prie namo galinės sienos, ne ant tako. Pastaba (smulkmena): toje sienoje nemačiau durų, tai iš vidaus į terasą neišeisi | [55](kadrai/e1228-naujokas/55-pakartota-r18-terasa.jpg) |
| R37 „Parodyk už mane“ 4 žingsnyje | **pataisyta** | Patalpa nepridėta: 233 518 € ir 130,8 m² kaip buvo, gidas rašo „Puiku! Spauskite „Toliau“.“. Ką rodymo metu animavo, nemačiau (kadras po 25 s) | [56](kadrai/e1228-naujokas/56-pakartota-r37-gidas.jpg) |

### Nauja, pastebėta kartojant

| Nr. | Kas ir kur | Kaip atkartoti | Kiek trukdo | Sesija | Kadras |
|---|---|---|---|---|---|
| R46 | „Kiemas“ katalogo kortelės be paveikslo: „Dangose“ visos 12 matytų katalogo kortelių tuščios (palaukus 30 s irgi), „Baseinuose“ tuščios kubilų ir pirties kortelės (baseinų paveikslai yra). Iš pavadinimo nesuprantu, kaip atrodys | Šeimos namas → Kiemas → Dangos (arba Baseinai) → slinkti iki „Iš katalogo“ | erzina | EKRANAS (`ekranas-kiemas.js`) | [53](kadrai/e1228-naujokas/53-dangu-katalogas-be-paveikslu.jpg), [54](kadrai/e1228-naujokas/54-kubilai-be-paveikslu.jpg) |
| R47 | „Išorės“ skiltyje suskleistas 2D planas virsta tuščia balta juostele su dviem ženkliukais be užrašo; nesupratau, kad tai planas (matyta viename paleidime) | Šeimos namas → Išorė | smulkmena | EKRANAS | [52](kadrai/e1228-naujokas/52-pakartota-r4-fasadas.jpg) |

## Pakartota 15:25–15:40 UTC (`naktis-cedreo` 59e22ab3)

Tie patys mygtukai Playwright naršyklėje 1440×900. Namas: „Stačiakampis vienaaukštis su rūsiu, 2 miegamieji“ su 4 m šlaitu; R26 ir R47 – „Šeimos namas“, R11 – tuščias lapas. Tikrinta tik tai, kas lentelėse; kiti radiniai šioje versijoje netikrinti (R1, R3, R4, R18, R37 tikrinti anksčiau, žr. aukščiau).

| Nr. | Rezultatas | Ką mačiau | Kadras |
|---|---|---|---|
| R2 rūsys šlaite iš viršaus | **beveik pataisyta** | Tamsios trikampės plokštumos nebėra, matyti laiptai, sienos, durys. Liko švelnūs šešėliai ant vidinių sienų. „Juodas apskritimas“ iš arti panašus į vazoną su žeme | [57](kadrai/e1228-naujokas/57-pakartota2-r2-rusys.jpg) |
| Įėjimas šlaite | **gerai** | Prie lauko durų veda laiptai, slenkstis ne duobėje (matyta šiame viename name) | [58](kadrai/e1228-naujokas/58-pakartota2-iejimas-slaite.jpg) |
| R11 tuščias lapas | **pataisyta** | 2D planas didelis, kortelė nesuspausta | – |
| R17 vidiniai užrašai, kortelė be paveikslo | **pataisyta** | Matytose „Dangų“ ir „Baseinų“ kortelėse paveikslai yra, vidinių užrašų neberadau (visų 60 ir 47 neperžiūrėjau) | [59](kadrai/e1228-naujokas/59-pakartota2-r46-dangos.jpg) |
| R46 katalogas be paveikslų | **pataisyta** | „Dangose“ ir „Baseinuose“ visos matytos kortelės su paveikslais | [59](kadrai/e1228-naujokas/59-pakartota2-r46-dangos.jpg), [60](kadrai/e1228-naujokas/60-pakartota2-r46-baseinai.jpg) |
| R20 dvi skirtingos kainos santraukoje | **pataisyta** | „Dokumentuose“ viena kaina ir viena trukmė | [66](kadrai/e1228-naujokas/66-pakartota2-r20-r25-dokumentai.jpg) |
| R25 PDF mygtukas paslėptas | **pataisyta** | „Atsisiųsti PDF“ matyti iš karto ir „Dokumentuose“, ir „Sąmatoje“ | [66](kadrai/e1228-naujokas/66-pakartota2-r20-r25-dokumentai.jpg) |
| R21 PDF dialogas siūlo statybų paketą | **pataisyta** | Pirmas pažymėtas „Pristatymas klientui“ (gavau 8 psl.) | [67](kadrai/e1228-naujokas/67-pakartota2-r21-pdf-dialogas.jpg) |
| R23 tekstas ant poraštės | **neberadau** | Pilnas paketas 57 psl.; sumažintuose vaizduose peržiūrėjau beveik visus, užlipimo nemačiau (55 psl. nežiūrėjau) | – |
| R24 raudoni įspėjimai | **pataisyta** | Mazguose mėlyna pastaba „Šilumos tiltelis – įskaičiuotas“ ir paaiškinimas, kad daryti nieko nereikia | [69](kadrai/e1228-naujokas/69-pakartota2-r24-mazgas.jpg) |
| R26 ilgai tik dangus | **pataisyta** | Rašo „Namas kraunasi…“, namas atsirado maždaug per 9 s | [70](kadrai/e1228-naujokas/70-pakartota2-r26-kraunasi.jpg) |
| R34 2D plane be pavadinimų | **liko iš dalies** | Šablono terasa pasirašyta, pridėtas baseinas ir kubilas – be pavadinimų; „↗12 %“ tebestovi ant „Įvažiavimas“. Naujos terasos šį kartą nepridėjau | [65](kadrai/e1228-naujokas/65-pakartota2-r34-planas.jpg) |
| R47 suskleistas 2D planas | **liko** | Balta juostelė su dviem ženkliukais be užrašo | [71](kadrai/e1228-naujokas/71-pakartota2-r47-suskleistas-planas.jpg) |

### Nauja šiame pakartojime

| Nr. | Kas ir kur | Kaip atkartoti | Kiek trukdo | Sesija | Kadras |
|---|---|---|---|---|---|
| R48 | **Katalogo kaina ir dydis nesutampa su tuo, kas pridedama.** Kortelė „Baseinas betoninis, 8 × 4 m, su šildymu“: 26 180–40 040 €. Pridėto baseino skydelis: 22 880 €. Namo kaina pakilo tik apie 15 700 € (sąmatos baseino eilučių suma 15 588 €). Matmenys 808 × 485 cm su aikštele, o sąmatoje vandens paviršius 17,7 m² (8 × 4 m būtų 32 m²). Kubilas: kortelė 2 560–2 830 €, skydelis 2 695 €, namo kaina pakilo 8 010 €. Nesupratau, kiek kainuos ir ar gausiu 8 × 4 m baseiną | Šablonas su rūsiu → Aplinka → Kiemas → Baseinai → „Iš katalogo“ → „Pridėti“ ties šiomis kortelėmis → 2D plane paspausti baseiną | **sustabdo** (kaina ir dydis nepatikimi) | K, EKRANAS (`ekranas-kiemas.js`) | [61](kadrai/e1228-naujokas/61-r48-katalogas-8x4.jpg), [62](kadrai/e1228-naujokas/62-r48-baseino-kaina-22880.jpg), [63](kadrai/e1228-naujokas/63-r48-matmenys.jpg) |
| R49 | „Sąmatoje“ ir PDF baseinas išskaidytas į 8 eilutes tuo pačiu pavadinimu „Lauko baseinas“ (17,7 m², 1 kompl., 15,7 m², 29,2 m³, 2 vnt …), kubilas – į kelias „Kubilas (SPA)“. Kas už ką, matyti tik Excel faile („– filtravimas“, „– gultai“ ir pan.) | Po R48 → Sąmata → „Aplinka“ | erzina | K, EKRANAS | [64](kadrai/e1228-naujokas/64-r49-sumatos-eilutes.jpg) |
| R50 | **PDF klientui prieštarauja pats sau.** 8 psl. rašo, kad „sklypo paruošimas, prisijungimai prie tinklų ir baldai įvertinami atskirai“, bet į tą pačią 265 331 € sumą įskaičiuota: paruošiamieji darbai 10 554 €, prisijungimas prie miesto tinklų 3 300 €, baldai ir įranga 8 215 €. Baseino, kubilo ir kiemo (51 855 €) pristatyme nėra nė žodžio. Dar: „P50 / P90“ nesupratau; tuščias QR langelis su nurodymu „paskelbkite 3D peržiūrą“ matomas klientui; viršelyje „Aukštai 1“, nors yra rūsys | Po R48 → Dokumentai → Atsisiųsti PDF → „Pristatymas klientui“ → Kurti PDF | **erzina (rimta)** | P (`pdf`) | [68](kadrai/e1228-naujokas/68-r50-pdf-kaina.jpg) |
| R51 | Katalogo lange paspaudus „Pridėti“ nemačiau jokio patvirtinimo: langas lieka atidarytas, daiktas atsiranda už jo. Naujokas spaus dar kartą | Kiemas → Baseinai → „Pridėti“ | erzina | EKRANAS (`ekranas-kiemas.js`) | [61](kadrai/e1228-naujokas/61-r48-katalogas-8x4.jpg) |
| R52 | Šlaite mažame 2D lange aukščių skaičiai užlipa vienas ant kito ir ant namo; spaudžiant baseino viduje pirmą kartą pasirinko aukščio tašką (−1,65 m), ne baseiną | Reljefas → Šlaitas 4 m → 2D planas | smulkmena | L (`site2d`), EKRANAS | [65](kadrai/e1228-naujokas/65-pakartota2-r34-planas.jpg) |

## Užduotys žingsnis po žingsnio

### a) Šeimos namas iš šablono, pakeisti virtuvę ir stogą

| Žingsnis | Ko tikėjausi | Kas įvyko | Supratau pats? | Kadras |
|---|---|---|---|---|
| Atidaryti programą | Aiškaus „nuo ko pradėti“ | Vienas didelis mygtukas „Pradėti nuo šablono“ ir kelios nuorodos | Taip | [01](kadrai/e1228-naujokas/01-pradzia.jpg) |
| Išsirinkti šeimos namą | Sąrašo su kainomis | Kortelės su kaina, plotu, filtrais | Taip | [02](kadrai/e1228-naujokas/02-sablonai.jpg) |
| Atidaryti | Iš karto pamatyti namą | Ilgai tik dangus (R26) | Pagalvojau, kad sugedo | [03](kadrai/e1228-naujokas/03-kraunasi.jpg) |
| Rasti virtuvę | Mygtuko „Virtuvė“ | Vidus → kambarys → ilgas slinkimas (R7) | Vos | [04](kadrai/e1228-naujokas/04-virtuves-mygtukas.jpg) |
| Suplanuoti, pakeisti į L formą | Pamatyti naują virtuvę | Kaina pasikeitė, vaizdas beveik ne (R8, R9) | Ne | [05](kadrai/e1228-naujokas/05-virtuve-suplanuota.jpg), [06](kadrai/e1228-naujokas/06-l-forma.jpg) |
| Apsidairyti | Pasukti galvą | Pilkas ekranas (R10) | Ne | [07](kadrai/e1228-naujokas/07-pilkas-vaizdas.jpg) |
| Pažiūrėti iš viršaus | Pamatyti virtuvę iš viršaus | Tušti pilki kambariai (R1) | Ne – maniau, kad baldai dingo | [08](kadrai/e1228-naujokas/08-be-stogo-tuscia.jpg) |
| Pakeisti stogą | Pasikeis tik stogas | Stogo parinktys labai aiškios, bet pasikeitė ir sienos (R4) | Pasirinkti – taip; kodėl sienos – ne | [09](kadrai/e1228-naujokas/09-keturslaitis-fasadas.jpg) |
| Atšaukti ir grąžinti | Kaina grįš tokia pati | Dvi kainos (R3) | Ne | [10](kadrai/e1228-naujokas/10-dvi-kainos.jpg) |

### b) 90 m² namas nuo tuščio lapo

| Žingsnis | Ko tikėjausi | Kas įvyko | Supratau pats? | Kadras |
|---|---|---|---|---|
| Tuščias lapas | Didelio lapo piešti | Mažas langelis su suspausta kortele (R11, R32) | Iš dalies | [11](kadrai/e1228-naujokas/11-tuscias-lapas.jpg) |
| Įrašyti kambario dydį | 45 m² | 39,6 m² (R12) | Įrašyti – taip; rezultatą – ne | [12](kadrai/e1228-naujokas/12-kambarys-5x9.jpg) |
| Kiti kambariai velkant | Kreivų sienų | Kambariai patys prilipo – labai gerai | Taip | – |
| Durys ir langai | Vargo | Vienas paspaudimas; vienas langas netikėtai didelis (R13) | Taip | [13](kadrai/e1228-naujokas/13-langas-300.jpg) |
| Patikrinti, ar viskas gerai | Kas nors pasakys, ko trūksta | „Sąmata“ rodo „1 klaida“; „Plačiau“ – sąrašas su taisymo mygtukais; „Svetainę paversti virtuve su svetaine“ suveikė iš karto | Taip, išskyrus žodį „tarpatramis“ (ir žr. R33) | [14](kadrai/e1228-naujokas/14-patikros.jpg) |

### c) Namas su rūsiu šlaite

| Žingsnis | Ko tikėjausi | Kas įvyko | Supratau pats? | Kadras |
|---|---|---|---|---|
| Pabandyti „Namas pagal norus“ | Klausimo apie rūsį ir šlaitą | Tokio klausimo nėra (R14) | Ne – grįžau | [15](kadrai/e1228-naujokas/15-namas-pagal-norus.jpg) |
| Šablonai, filtras „Rūsiai 1“ | Namų su rūsiu | Radau; aprašai painūs (R15) | Taip | [16](kadrai/e1228-naujokas/16-rusio-sablonai.jpg) |
| Šlaitas | Namas atsidurs šlaite | Piktogramos aiškios, parodyta +5 463 € žemės darbų; šlaito beveik nesimato (R5) | Įjungti – taip; vaizdą – ne | [17](kadrai/e1228-naujokas/17-slaitas.jpg) |
| Apžiūrėti rūsį iš vidaus | Švaraus kambario | Juodos juostos (R6) | Ne | [18](kadrai/e1228-naujokas/18-rusys-juostos.jpg) |
| Apžiūrėti rūsį iš viršaus | Rūsio plano 3D | Neįskaitomas vaizdas (R2) | Ne. Supratau tik iš 2D plano | [19](kadrai/e1228-naujokas/19-rusys-pakibe-langai.jpg), [20](kadrai/e1228-naujokas/20-rusys-is-virsaus.jpg) |

### d) Kiemas su baseinu ir terasa

| Žingsnis | Ko tikėjausi | Kas įvyko | Supratau pats? | Kadras |
|---|---|---|---|---|
| Kortelė „Kiemas“ | Katalogo | Puikus langas su kainomis; baseinų dydžių viršutinėse kortelėse nėra | Taip | [21](kadrai/e1228-naujokas/21-kiemas.jpg) |
| Pridėti baseiną | Baseinas kieme | Atsirado, atrodo gerai; kitos kainos pasikeitė (R16) | Taip; kainų – ne | [22](kadrai/e1228-naujokas/22-baseinu-kainos.jpg) |
| Pridėti terasą | Terasa prie namo durų į kiemą | Atskira pakyla ant tako (R18); kas yra „Visoms (1)“, nesupratau | Iš dalies | [23](kadrai/e1228-naujokas/23-vidinis-tekstas.jpg), [24](kadrai/e1228-naujokas/24-terasa-ant-tako.jpg) |
| Perkelti terasą 3D | Dukart ir tempti | Kamera atitolo (R19) | Ne | [25](kadrai/e1228-naujokas/25-dukart-paspaudus.jpg) |
| Perkelti 2D plane | Tas pats | Dukart ir tempti – veikia gerai | Taip, radęs 2D | [38](kadrai/e1228-naujokas/38-terasa-perkelta.jpg), [26](kadrai/e1228-naujokas/26-planas-be-pavadinimu.jpg) |

### e) Kiek kainuos, kiek truks ir PDF

| Žingsnis | Ko tikėjausi | Kas įvyko | Supratau pats? | Kadras |
|---|---|---|---|---|
| Kaina ir trukmė | Dviejų skaičių | Visada viršuje; „Sąmatoje“ 253 157 €, ≈ 14,0 mėn. ir trys lygiai | Taip | [27](kadrai/e1228-naujokas/27-samata.jpg) |
| Santrauka | Tų pačių skaičių | Intervalai (R20) | Ne | [28](kadrai/e1228-naujokas/28-santrauka-intervalai.jpg) |
| Rasti PDF | Mygtuko viršuje | Suskleista dalis apačioje (R25) | Po paieškos | [29](kadrai/e1228-naujokas/29-pdf-pasleptas.jpg) |
| Kurti PDF | Kelių puslapių su kaina | 53 puslapiai, peržiūra prieš atsisiunčiant (gerai) | Iš dalies (R21–R24) | [30](kadrai/e1228-naujokas/30-pdf-dialogas.jpg), [31](kadrai/e1228-naujokas/31-pdf-perziura.jpg) |

## Kas veikia gerai

Pradžios ekranas, šablonų filtrai, stogo piktogramos, kambario piešimas velkant ir sienų prilipimas, durys ir langai vienu paspaudimu, patikrų taisymo mygtukai, „Kiemo“ katalogas, objektų perkėlimas 2D plane, nuolat matoma kaina, PDF peržiūra.

## Nebandyta

„Greitas namas“, „Perpiešti plano nuotrauką“, „Namas pagal norus“ variantų kūrimas, ėjimas „Trečiu asmeniu“ ir judėjimas klavišais, „Statybų video“, CSV / HTML / GLB / OBJ atsisiuntimai (Excel atsisiųstas pakartojime), PDF variantas „Statybos leidimo paketas“ („Pristatymas klientui“ patikrintas pakartojime), „Statybininkams“ versija, telefono ekranas, tikra vaizdo plokštė.
