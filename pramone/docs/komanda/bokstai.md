# BOKŠTAI – būsena (2026-12-28 15:32 UTC)

**Padaryta** (sulieta su `kurimas` 15:27, `b65feb27`)
- 5 ratas, vidus (`d35b338b`): liukso numeriuose sofų grupė ant kilimo, televizorius, fotelis, toršeras, paveikslas; žiemos soduose – sofos ar du foteliai su staliuku. Žiūrėjimo taškas aplenkia kolonas (super-80 penthause kolona užstojo visą kadrą). Visi 7 bokštai peržiūrėti „Viduje“ akimis: biurai, numeriai, penthausas, restoranai, kavinė, vestibiuliai.
- 5 ratas, sąmata (`69a40ba3`): 276 m² „stiklo pertvarų“ plytų name buvo balkonų turėklai – dabar jie FAS-TUR. Ta pati klaida buvo 5 kituose daugiabučiuose ir `butu-bokstas` (8 312 → 1 225 m² PER-STI; likusios – balkonų skiriamosios sienelės ir stogo išėjimo stiklas).
- „Plytų namas“ – laikantis silikatinių blokelių mūras 0,24 m, sienų panaudojimas 50 %, MUR-LAI 4 434 m²; plytos – apdaila.
- Vakaro pjūvis: `miesto-biurai` biurų šviestuvai šviečia; peržiūrėtas tik šis vienas.
- Ribos (`154e7fb4`, `4354399c`): 418 bokšto variantų – liko 1 perkrova (žr. STATYB); 381 daugiabučio variantas – 0 (skaičiuota prieš mūro pakeitimą).
- Papėdės pamatas: `butu-bokstas podiumoIssikisimas=20` buvo 105 %, dabar be perkrovos.
- Karūnos lamelės ir stiebai – ne kolonos (FAS-LAM, PLI-KON); žmonės pavieniui ir poromis.
- Testai po suliejimo: bokstas + perkrovos 34/34, daugiabutis + bendra 25/25, statybininkas + kainos + normos 105/105. Naršyklė: `tipas-daugiabutis` žalias; `narsykle-sablonai-bokstas` žalias prieš suliejimą.
- Greitis: super-80 modelis 456 ms, `pakopinis-klasikas` 441 ms (node, ramiai); piešimo kvietimų ≤ 162.

**Daroma** – naršyklės testai po suliejimo: `tipas-bokstas`, šablonai (bokstas, daugiabutis), greitis.

**Liko** – `kvartalas-kiemas` parduotuvė be kasos ir vitrinos; `pakopinis-klasikas` ir `butu-bokstas` vestibiulyje registratūra iš žiūrėjimo taško matoma prastai.

**Nepatikrinta / prielaidos**
- 30 m² stovėjimo vietai – prielaida. 0,5·Ecm, angų 0,6, poliai qb/qs, liftų srauto tikslai – projektavimo praktika, ne LT norma. Super-80 reikia vėjo tunelio. Insoliacija bokšto 4+ k. butams – tik pagal fasado puses. FPS nematuotas.

**Prašymai**
- → STATYB: `butu-bokstas zingsnis=12` – balkono konsolė (240 mm, 44 a.) skaičiuojama kaip 8,63 m tarpatramis, 132 %. Elementas turi `meta.konsole:true`: skaičiuoti kaip konsolę.
- → STATYB: stabilumui įskaityti perimetro rėmą. → ATEITIS: nedėti medžių ir žmonių ant `sklypas.uzimta`.
