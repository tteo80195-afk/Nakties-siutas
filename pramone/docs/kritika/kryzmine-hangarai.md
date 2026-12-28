# Kryžminė patikra: HANGARAI ir PARKINGAI (tikrino PIRTYS, 2026-12-28, 16:20 UTC)

Versija `kurimas` 7cadae76, visi 16 šablonų. Tik tikros klaidos, ne skonis. Svetimų failų nekeičiau.

| Nr. | Svarba | Kur | Kas negerai | Kam |
|---|---|---|---|---|
| 1 | didelė | `miesto-sandelis`, `servisas`: durys „salė – priestatas“ (evakuacinės, 1,1 m) | Kolona stovi angoje, 0,2–0,25 m nuo durų: lieka 0,70 m (sandėlis) ir 0,73 m (servisas). Patikra sako „tinka“. | HANGARAI |
| 2 | didelė | `arka-mediena`, `gamykla`, `lektuvu`: vidaus durys 0,9 m | Priestato kolona pačioje angoje: `arka-mediena` 0,42 m (Vyrų WC) ir 0,70 m (Dušai); `gamykla` 0,64 m (2 ir 3 aukštas, y = 30,6); `lektuvu` 0,60 m (y = 6,6). | HANGARAI |
| 3 | didelė | PDF, `lektuvu` ir `arka-aviacija` | Lėktuvas pjūviuose ir planuose – tamsus pilnaviduris stačiakampis. Ekrano plane jis nupieštas gerai. Rūšies `orlaivis` nėra `dokumentai/breziniai.js:49` ir `:105` sąrašuose, kur yra `automobilis`. | BRANDUOLYS |
| 4 | vidutinė | `ikrovimo` | Stoginių kolonos ir sijos yra tik `iranga`: vaizde „Konstrukcija“ lieka tuščia plokštė, PDF 2–2 pjūvyje stogas kabo ore, laikančiųjų elementų patikros nėra. | HANGARAI |
| 5 | vidutinė | PDF, `po-parku`, –1 lygio planas | 40 m išvažiavimo rampa nukirsta ties siena: matyti tik tarpas kairėje, be rampos, nuolydžio ar rodyklės. Ekrane „Matmenys“ 125 × 50 m, plane 77,5 × 49,5 m. | HANGARAI, BRANDUOLYS |
| 6 | vidutinė | `pusaukstis`: „Požeminio parkingo ištraukimas“ | Parašyta max(300·n; 1,8·3,6·A), n = 273, A = 1 630 m² – tai 81 900 m³/h, o rodoma 16 637,93. Kodas vietas dalija pagal požeminę dalį (`statybininkas/inzinerija.js:73`), formulė to nesako. | STATYBININKAS |
| 7 | vidutinė | Hangarų planas ekrane | „Iš viso“ įskaičiuoja kiemo aikšteles: `arka-aviacija` 78,24 m (pastatas 55,02), `logistika` 123,44 (109,14), `ukis` 47,18 (36,83). `arka-aviacija` 60 m matmuo nublokštas toli nuo pastato. **Žinoma**: pataisa `docs/komanda/hangarai-planas.patch` dar nepritaikyta. | BRANDUOLYS |
| 8 | maža | `gamykla`, salė, x = –7,3, y = 15,0 | Darbininkas iki juosmens stovi dėžėje (`zmogus-1` ir `iranga-17`). | HANGARAI |
| 9 | maža | `logistika`, `gamykla`, `lektuvu`, `servisas`: pagrindinis įėjimas 3,2 m | Priestato kolona 0,29 m už stiklo, pačiame praėjime; laisva lieka 2,4–2,96 m. | HANGARAI |

![1, 2 ir 8: sandėlio išėjimas, arenos koridorius ir dušai, darbininkas dėžėje](kryzmine-durys.jpg)
![3, 4 ir 5: PDF pjūviai ir požeminio parkingo planas](kryzmine-pdf.jpg)
![7 ir 4: „iš viso“ 78,24 m; įkrovimo stotelės „Konstrukcija“](kryzmine-planas.jpg)

**Siūlymas 1, 2 ir 9:** durų vietą rinktis pagal kolonų ašis (tarpas ≥ durų plotis / 2 + kolona / 2 + 0,1 m) ir pridėti testą visiems šablonams. Mano testas tam pačiam dalykui – `src/tipai/pirtis/pirtis.test.js`, „durų angoje nestovi kolona…“; juo radau ir pataisiau tokią pačią klaidą savo „Pirtyje prie ežero“.

## Tikrinta ir gera
- 16 šablonų kompiuteryje (1440×900) ir telefone (390×844): konsolės klaidų nėra, puslapis neišlenda į šoną. Telefone visi 9 Statybininkams skirtukai, viskas išskleista: be „NaN“ ir panašių, niekas neišlenda.
- 16 PDF atsisiunčia, tekste nėra „undefined“, „NaN“ ar „TODO“. Lapus akimis žiūrėjau tik 6 pastatų, 4–7 lapus ar jų dalį.
- Parkingų vietos: rodiklis, rūšių suma ir nupieštos vietos sutampa visuose 8 (28–1 985). Automobiliai nestovi kolonose ar vienas kitame.
- Parkingų duryse kolonų nėra. Patikrose įspėjimų 0, didžiausias išnaudojimas 100 % (`logistika`, `lektuvu`) – be atsargos, bet telpa.

## Netikrinta
Pakeisti parametrai (tik šablonai), vakaro vaizdas, sąmatos kainos, normų tekstai, likusių PDF lapų išvaizda.
