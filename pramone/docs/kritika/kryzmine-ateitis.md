# Kryžminė patikra: ATEITIS (tikrino BOKŠTAI, 2026-12-28 16:05–16:18 UTC)

Tikrinta `origin/pramone/kurimas` `7cadae76`, visi 10 šablonų su numatytais parametrais. ATEITIES failų nekeičiau.

## Radiniai (svarbiausi viršuje)

1. **Plane nėra kolonų nuo 2 aukšto.** Bet kuris šablonas → „Planas“ → 2 ar aukštesnis aukštas. Kolonos 3D stovi, PDF plane nubraižytos, ekrano plane jų nėra: 185 iš 212 aukštų, visi 10 šablonų. Baldus ar sienas planuojantis žmogus kolonos nepamato.
   Priežastis: `kopijosAukste` (`src/branduolys/modelis.js:102`) elementą su `kelias` priskiria tik tam aukštui, kuriame jis prasideda, o ATEITIES kolona viena per visą aukštį. Siūlymas: ekrano plane koloną rodyti kiekviename aukšte, kurį ji kerta, taške ties to aukšto z (pasvirusi pasislenka iki 7,9 m, tad `kelias[0]` netinka). → BRANDUOLYS, ATEITIS
   ![Biosfera, 2 terasa: kairėje ekranas, dešinėje PDF](kryzmine-ateitis-3-kolonos-ekranas-ir-pdf.jpg)
2. **Tušti biurai `dangaus-tiltai`.** 417 iš 2000 patalpų (17 315 m²) be jokio daikto: atvira darbo erdvė 251, komandos kambarys 128, oro tilto holas 21, bendradarbystės 8, projektų 8, svetainė 1. Pvz. A korpusas, 9 aukštas, „Atvira darbo erdvė 9.2“. Dar `suktas-bokstas` 6 (31, 33, 35 a.) ir `sluoksniai` 2 (8 ir 9 a.). → ATEITIS
   ![Tuščias biuras ir to paties aukšto planas](kryzmine-ateitis-1-tusti-biurai.jpg)
3. **Tualetai tušti visur.** 491 iš 491 WC patalpos (8 šablonai, kuriuose jos yra) – nei klozeto, nei praustuvo. Tas pats yra ir mano biurų bokštuose (žr. `komanda/bokstai.md`). → ATEITIS, BOKŠTAI
   ![Pusmėnulis, 3 a.: tualetas ir viešbučio kambarys](kryzmine-ateitis-2-wc.jpg)
4. **`pusmenulis`: 424 viešbučio kambariai be vonios.** Modelyje yra tik zona „Viešbučio kambarys“; atskiros vonios zonos ir santechnikos daiktų nėra. → ATEITIS
5. **PDF praleidžia aukštus.** Planų lapų riba – 14 (`src/dokumentai/rinkinys.js:25`). `suktas-bokstas` negauna 15 aukštų iš 38 (15, 16, 20, 21, 25, 27, 29–35, 37, 38), `dangaus-tiltai` – 7 (10, 11, 13, 27–30), `lasas` – 5 (15, 20, 21, 25, 26). Lape ar turinyje pastabos, kad jų trūksta, neradau. Siūlymas: bent parašyti, kurie aukštai neparodyti. → BRANDUOLYS (dokumentai)
6. **Posėdžių stalas plane kerta išorinę sieną.** `dangaus-tiltai`, A 9 a., pasitarimų kambariai 9.4 ir 9.9 (matyti 2 punkto nuotraukoje, iki 0,35 m). `suktas-bokstas` pagal gabaritų dėžes kertasi sofos 28 vnt. (iki 0,65 m) ir stalai – skaičiuota, akimis nežiūrėta. → ATEITIS
7. **1 aukšto plane matmens skaičius po įėjimo stogeliu** (`dangaus-tiltai`, `38,00 m` neįskaitomas ir telefone, ir kompiuteryje). → BRANDUOLYS

## Kas gerai

- Klaidų, įspėjimų ir triktų 0 visuose 10; patalpų be durų 0; modelis 61–700 ms (node).
- Pjūviai peržiūrėti akimis, visi 10: perdangos, branduolys, tiltai ir poliai savo vietose.
- Vidus: numatytas kadras visuose šablonuose apstatytas, kamera ne sienoje.
- PDF sukurtas visiems 10 (27–87 lapai, 0,5–3,7 s). `dangaus-tiltai` plotas (92 501 m²) ir kaina (227 910 000 €) PDF ir ekrane sutampa.
- Telefonas (390 px): `dangaus-tiltai` ir `pusmenulis` – iš lauko, planas, pjūvis, vidus veikia, konsolės klaidų nėra.

## Nepatikrinta

- Telefonas kitiems 8 šablonams; vakaras; ne numatyti parametrai; PDF sąmatos ir normų lapų turinys (akimis žiūrėti tik `dangaus-tiltai`, `suktas-bokstas`, `biosfera`, `bustine` brėžiniai).
- Dangaus sodų turėklas: `src/tipai/ateitis/vaizdas.js:52` piešia skaidrų stiklą, bet `suktas-bokstas` 21 a. kadre jo neįžiūrėjau. Modelyje tokio elemento nėra, `suktas-bokstas` ir `lasas` sąmatoje – tik laiptų turėklai.
- Ar baldai nestovi kolonose: kolonos eina per kelis aukštus, mano patikra jų patikimai neapima.
