# BOKŠTAI – būsena (2026-12-28 16:20 UTC)

**Padaryta** (sulieta su `kurimas` 15:58)
- 7 patikra: kryžminė ATEITIES patikra – 7 radiniai su nuotraukomis `docs/kritika/kryzmine-ateitis.md` (svarbiausia: ekrano plane nuo 2 aukšto nėra kolonų; 417 tuščių biurų patalpų `dangaus-tiltai`). Pagal HANGARŲ radinius (`kryzmine-bokstai.md`) su testais pataisyta: `super-80` ašys per visą bokštą (buvo 4 vienoje pusėje, dabar 20) ir daugiabučių laiptų plotis 1,20 m normų patikrai (buvo „plotis nenurodytas“) – **`1669e469`, prašau sulieti.**
- **Klaidos po užšaldymo, su testu – prašau sulieti prieš skelbimą:** `b01e687d` – 15 iš 338 aukštų variantų (pvz. `miesto-biurai` 34 a., `lesis-prie-upes` 25–38 a.) 646 biurai likdavo visiškai tušti ir perjungimas strigo ~1 s, nes kolona stovi prie lifto durų; dabar tuščių 0. `ffde0b20` – `narsykle-greitis` krito (311 ms > 300), dabar ~215 ms, žalias.
- 6 ratas, gruntas „Stiprus“ (`zinios-7.md` 1): 33 bokšto ir 48 daugiabučio variantai (gruntas, aukštai, sienų konstrukcija) – perkrovų 0; testai abiem tipams.
- 6 ratas, `kvartalas-kiemas` parduotuvės: kasa prie durų, šaldymo vitrinos, daržovių prekystaliai, lentynos su prekėmis, langų ekspozicija platesnėse salėse; kavinės – baras ir staliukai. Patalpa vadinasi pagal tai, kas joje įrengta. 9 salės peržiūrėtos akimis.
- „Patikra“ (`zinios-11.md` 3): įspėjimus rodo 5 iš 7 bokštų, ne visi, ir jie tikri (parkavimas pagal STR 2.06.04, evakuacijos laikas, vėjo tunelis virš 200 m). Laiptų pločio įspėjimų nebėra. Neslėpiau.
- 5 ratas, vidus (`d35b338b`): liukso numeriuose sofų grupė ant kilimo, televizorius, fotelis, toršeras, paveikslas; žiemos soduose – sofos ar du foteliai su staliuku. Žiūrėjimo taškas aplenkia kolonas (super-80 penthause kolona užstojo visą kadrą). Visi 7 bokštai peržiūrėti „Viduje“ akimis: biurai, numeriai, penthausas, restoranai, kavinė, vestibiuliai.
- 5 ratas, sąmata (`69a40ba3`): 276 m² „stiklo pertvarų“ plytų name buvo balkonų turėklai – dabar jie FAS-TUR. Ta pati klaida buvo 5 kituose daugiabučiuose ir `butu-bokstas` (8 312 → 1 225 m² PER-STI; likusios – balkonų skiriamosios sienelės ir stogo išėjimo stiklas).
- Papėdės pamatas `butu-bokstas podiumoIssikisimas=20`: 105 % → be perkrovos. „Plytų namas“ – laikantis silikatinių blokelių mūras 0,24 m, sienų panaudojimas 50 %, MUR-LAI 4 434 m²; plytos – apdaila.
- Vakaro pjūvis: `miesto-biurai`, `pakopinis-klasikas`, `super-80` peržiūrėti – branduolys, butai ir šviestuvai šviečia, bet biurų aukštai tebėra pilkšvi (žr. BRANDUOLYS).
- Ribos (`154e7fb4`, `4354399c`): 418 bokšto variantų – liko 1 perkrova (žr. STATYB); 381 daugiabučio variantas – 0 (skaičiuota prieš mūro pakeitimą).
- Karūnos lamelės ir stiebai – ne kolonos (FAS-LAM, PLI-KON); žmonės pavieniui ir poromis.
- Testai: bokstas + perkrovos 35/35 (su 200 atsitiktinių bokštų), daugiabutis + bendra + statybininkas + kainos 129/129.
- Naršyklė (`ffde0b20`, po vieną, ramiai): greitis, šablonai-bokstas, tipas-bokstas, tipas-daugiabutis žali; šablonai-daugiabutis žalias ant `b4cba84b`. Laiko testai krinta, kai lygiagrečiai kraunamas procesorius – leisti po vieną.
- Greitis: super-80 modelis 456 ms, `pakopinis-klasikas` 449 ms (node, ramiai).
**Liko** – kai kuriuose aukštų variantuose (pvz. 34 a.) kolona stovi 0,7 m priešais lifto duris: baldai sutvarkyti, bet pačią koloną ar liftą reikia patraukti; `pakopinis-klasikas` ir `butu-bokstas` vestibiulyje registratūra iš žiūrėjimo taško matoma prastai.
- **Mano klaida, rasta 16:17, NEtaisyta:** biurų aukštų tualetai tušti (336 WC patalpos 7 šablonuose, pvz. `miesto-biurai` 6 a. „Tualetai: moterys“). Patalpa 1,96 m pločio – su kabinomis liktų ~0,75 m praėjimas, todėl reikia platinti branduolio WC modulį (`branduolys.js:23,89`), o tai keičia konstrukciją, plotus ir kainą. Per 10 min. iki sustojimo, jau vykstant skelbimui, nerizikavau.
**Nepatikrinta / prielaidos**
- 30 m² stovėjimo vietai – prielaida. 0,5·Ecm, angų 0,6, poliai qb/qs, liftų srauto tikslai – projektavimo praktika, ne LT norma. Super-80 reikia vėjo tunelio. Insoliacija bokšto 4+ k. butams – tik pagal fasado puses. FPS nematuotas.
**Prašymai**
- → STATYB: `butu-bokstas zingsnis=12` – balkono konsolė (240 mm, 44 a.) skaičiuojama kaip 8,63 m tarpatramis, 132 %. Elementas turi `meta.konsole:true`: skaičiuoti kaip konsolę.
- → BRANDUOLYS: vakaro pjūvyje apšviesti biurų grindis ir lubas prie pjūvio (`src/vaizdas`), ne tik branduolio sienas.
- → STATYB: stabilumui įskaityti perimetro rėmą. → ATEITIS: nedėti medžių ir žmonių ant `sklypas.uzimta`.
