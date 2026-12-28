# ZINIOS kritika 11 – galutinė patikra: ar rodyčiau klientui?

Bandomasis ratas: `kurimas` a6b5b64, 15:12–15:23 UTC. Po vieną pilną kelią kiekvienam tipui telefone (390×844, lietimais) ir kompiuteryje (1440×900): šablonas → pakeistas parametras → „Viduje“ → planas → Santrauka, Kaina, Patikra, Dokumentai → PDF. Galutinė versija – skyrius apačioje.

## Atsakymas
**Gyvai, šalia sėdėdamas – taip**, kaip eskizo ir apytikslės kainos įrankį. **Vieno kliento su nuoroda ar PDF dar nepalikčiau**: skaičiai PDF ir ekrane nesutampa, o dokumentuose matyti mūsų darbinės pastabos.

Kas veikia: visi 12 kelių praėjo iki PDF, konsolės klaidų nėra, kaina persiskaičiuoja, telefone niekas neišlenda į šoną, perkrovus puslapį projektas lieka („Mano projektai“ pradinio lapo apačioje), vaizdai iš lauko, baseinų salė ir atriumas atrodo tikrai gerai, PDF turi planus, pjūvius, fasadus ir sąmatą.

3 punktas suskaičiuotas be naršyklės visiems 48 šablonams ir patikrintas sąsajoje 7 šablonuose – sutampa.

## Ką taisyti prieš rodant (pagal svarbą)
| # | Kas | Kur matyti | Kam |
|---|---|---|---|
| 1 | **PDF viršelio aukštis ≠ ekrano** (lentelė žemiau); futuristinio dar ir tūris 197 477 / 207 795 m³. `sasaja/skydeliai.js` ima `max(z+h)` ir `D.plotai.turis`, `dokumentai/rinkinys.js:42` – `ap.virsus` ir `ap.turis` | 5 iš 6 tipų | BRANDUOLYS |
| 2 | Darbinės pastabos klientui: „matytas tik paieškos ištraukoje“, „(finance.yahoo.com)“, „punktas neskaitytas – nepatikrinta“, „kaisiadorieciams.lt“ | sandėlio ir pirties PDF, pirties „Patikra“ | STATYB, PIRTYS |
| 3 | Numatytieji šablonai iš karto rodo įspėjimą: **15 iš 48**, tarp jų **visi 7 dangoraižiai** (laiptų plotis, stovėjimo vietos, evakuacija), 3 futuristiniai (liftų intervalas 41–47 s, riba 30), 4 pirtys, 1 daugiabutis | „Patikra“ atidarius šabloną | BOKSTAI, ATEITIS, PIRTYS |
| 4 | Pirmas „Viduje“ kadras: tuščia svetainė, kamera į stelažą ar koloną (13 šablonų, zinios-6) | daugiabutis, sandėlis, bokštai | BRANDUOLYS |
| 5 | Kaina remiasi prielaidomis: nuo 42 % (biurų bokštas) iki **74 % (pirtis)** sumos; „iš šaltinio“ 0–7 %. Sąžiningai parašyta, bet kliento akivaizdoje reikia pasakyti „orientacinė“ | PDF viršelis | STATYB |

| Tipas | Aukštis ekrane | PDF viršelyje |
|---|---|---|
| Biurų bokštas (38 a.) | 156,70 m | 168,5 m |
| Plytų namas | 18,00 m | 18,0 m (sutampa) |
| Parkingas su sraigtu | 16,30 m | 17,9 m |
| Logistikos sandėlis | 14,55 m | 15,5 m |
| Miesto pirtis (salė 7 m) | **3,60 m** | 8,9 m |
| Būstinė su atriumu | 34,70 m | 36,6 m |

![pirtis: ekranas ir PDF](11-pirtis-aukstis-ekranas-ir-pdf.jpg)

## Pagal tipą
| Tipas | Rodyčiau? | Kodėl ne iki galo |
|---|---|---|
| Daugiabutis | taip | tuščia svetainė pirmame kadre |
| Parkingas | taip | plane nupjauta sraigtinė rampa (zinios-10) |
| Angaras ir sandėlis | išorę ir planą – taip | „Viduje“ kamera įremta į stelažą |
| Futuristinis | taip, kaip įspūdį | liftų intervalų įspėjimai, pasikartojantys patalpų vardai |
| Pirtis ir SPA | vidų – taip, sąmatą – dar ne | 74 % prielaidų, aukštis 3,60 m, darbinės pastabos |
| Dangoraižis | tik su paaiškinimu | visi šablonai su įspėjimais, PDF aukštis kitas |

## Galutinė versija (15:55 UTC)
**KLAIDINGA – žr. `zinios-12.md`.** Matuota sena versija, nes `git fetch` neatnaujino `pramone/*` nuorodų.

Atskiros užšaldytos versijos iki 15:55 UTC repozitorijoje neradau; naujausia `kurimas` tebėra **a6b5b64** (14:03) – ta pati, kurioje atlikti visi 12 kelių. Todėl **šie rezultatai ir atsakymas galioja kaip galutiniai**. Sesijų šakose yra nesulietų pakeitimų: pagal failus, 1, 2 ir 4 punktų vietos (`skydeliai.js`, `dokumentai/rinkinys.js:42`, `scena.js`, darbinės pastabos) jose tebėra. Jei versija po 15:55 bus sulieta, šią lentelę reikia patikrinti iš naujo.
