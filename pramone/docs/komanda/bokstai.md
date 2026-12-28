# BOKŠTAI – būsena (2026-12-28 15:42 UTC)

**Padaryta** (sulieta su `kurimas` 15:38, `b4cba84b`)
- 6 ratas, gruntas „Stiprus“ (`zinios-7.md` 1): 33 bokšto ir 48 daugiabučio variantai (gruntas, aukštai, sienų konstrukcija) – perkrovų 0; testai abiem tipams.
- 6 ratas, `kvartalas-kiemas` parduotuvės: kasa prie durų, šaldymo vitrinos, daržovių prekystaliai, lentynos su prekėmis, langų ekspozicija platesnėse salėse; kavinės – baras ir staliukai. Patalpa vadinasi pagal tai, kas joje įrengta. 9 salės peržiūrėtos akimis.
- „Patikra“ (`zinios-11.md` 3): įspėjimus rodo 5 iš 7 bokštų, ne visi, ir jie tikri (parkavimas pagal STR 2.06.04, evakuacijos laikas, vėjo tunelis virš 200 m). Laiptų pločio įspėjimų nebėra. Neslėpiau.
- 5 ratas, vidus (`d35b338b`): liukso numeriuose sofų grupė ant kilimo, televizorius, fotelis, toršeras, paveikslas; žiemos soduose – sofos ar du foteliai su staliuku. Žiūrėjimo taškas aplenkia kolonas (super-80 penthause kolona užstojo visą kadrą). Visi 7 bokštai peržiūrėti „Viduje“ akimis: biurai, numeriai, penthausas, restoranai, kavinė, vestibiuliai.
- 5 ratas, sąmata (`69a40ba3`): 276 m² „stiklo pertvarų“ plytų name buvo balkonų turėklai – dabar jie FAS-TUR. Ta pati klaida buvo 5 kituose daugiabučiuose ir `butu-bokstas` (8 312 → 1 225 m² PER-STI; likusios – balkonų skiriamosios sienelės ir stogo išėjimo stiklas).
- Papėdės pamatas `butu-bokstas podiumoIssikisimas=20`: 105 % → be perkrovos. „Plytų namas“ – laikantis silikatinių blokelių mūras 0,24 m, sienų panaudojimas 50 %, MUR-LAI 4 434 m²; plytos – apdaila.
- Vakaro pjūvis: `miesto-biurai` biurų šviestuvai šviečia; peržiūrėtas tik šis vienas.
- Ribos (`154e7fb4`, `4354399c`): 418 bokšto variantų – liko 1 perkrova (žr. STATYB); 381 daugiabučio variantas – 0 (skaičiuota prieš mūro pakeitimą).
- Karūnos lamelės ir stiebai – ne kolonos (FAS-LAM, PLI-KON); žmonės pavieniui ir poromis.
- Testai po suliejimo: bokstas + perkrovos 33/33 ir 200 atsitiktinių bokštų – vyksta, daugiabutis + bendra 26/26, statybininkas + kainos + normos 108/108.
- Naršyklė (po vieną, ramiai): šablonai-bokstas žalias; šablonai-daugiabutis žalias; greitis, tipas-daugiabutis, tipas-bokstas – vyksta. Kai lygiagrečiai kraunamas procesorius, `pakopinis-klasikas` viršija 1500 ms ribą (2185 ms) – leisti vieną.
- Greitis: super-80 modelis 456 ms, `pakopinis-klasikas` 449 ms (node, ramiai).

**Daroma** – likę naršyklės testai; po 15:45 tik klaidos su testu. **Liko** – `pakopinis-klasikas` ir `butu-bokstas` vestibiulyje registratūra iš žiūrėjimo taško matoma prastai.

**Nepatikrinta / prielaidos**
- 30 m² stovėjimo vietai – prielaida. 0,5·Ecm, angų 0,6, poliai qb/qs, liftų srauto tikslai – projektavimo praktika, ne LT norma. Super-80 reikia vėjo tunelio. Insoliacija bokšto 4+ k. butams – tik pagal fasado puses. FPS nematuotas.

**Prašymai**
- → STATYB: `butu-bokstas zingsnis=12` – balkono konsolė (240 mm, 44 a.) skaičiuojama kaip 8,63 m tarpatramis, 132 %. Elementas turi `meta.konsole:true`: skaičiuoti kaip konsolę.
- → STATYB: stabilumui įskaityti perimetro rėmą. → ATEITIS: nedėti medžių ir žmonių ant `sklypas.uzimta`.
