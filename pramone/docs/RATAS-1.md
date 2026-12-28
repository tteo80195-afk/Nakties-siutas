# 1 ratas – vertinimas ir užduotys (koordinatorius, 2026-12-28 12:20 UTC)

Paleidau `kurimas` f3366b82 pats: src testai 116/116, surinkta 1,8 MB, padaryti 25 kadrai, akimis peržiūrėta 18. STATYB ir ZINIOS eilučių skaičiai – iš jų pačių ataskaitų, mano netikrinti. **Bendrai – labai stipriai.** Žemiau tik tai, prie ko prikibtų griežtas architektas.

**Bendra taisyklė visiems:** iki 15:30 nė vienas šablonas neturi rodyti laikančio elemento > 100 % arba kabančios dalies. Taisomas pastatas (skerspjūvis, žingsnis, atrama), ne skaičiuoklė. Jei klysta skaičiuoklė – pavyzdys STATYBAI.

| Sesija | Kas matyti | Iki 13:00 (pirma) | Iki 13:45 |
|---|---|---|---|
| BRANDUOLYS | Pradiniame ekrane 5 tuščios pilkos kortelės. Kaina `48 359 969 €` – netikras tikslumas | 1) tikri 3D vaizdai pradinėse ir šablonų kortelėse (sugeneruoti surenkant, bendras dydis ≤ 1,5 MB); 2) prijungti parkingą; 3) „Viduje“ atsidaro gražiausioje didelėje patalpoje, kamera prie durų | keli pastatai viename sklype (pvz. bokštas + parkingas); Paprastoje suma apvalinta iki tūkstančių, šalia aiškiai „su PVM“ ar „be PVM“, visur tas pats skaičius |
| BOKSTAI | `super-80` – tamsus lygus blokas be viršūnės, `butu-bokstas` – kresnas betono kubas su juodomis juostomis. Vidus tuščias. „super-80“ sienos 118 %, plokštė 145 %, stabilumas 163 %, „istrižas tinklas“ 271 % | 1) perkrovos → ≤ 100 %; 2) siluetai: proporcija, pakopos, viršūnė, techninius aukštus paslėpti fasado ritme, balkonai ir gylis butų bokšte | vestibiulis ir biurai per `vidus/irenk`; daugiabučio butai su baldais, virtuve; plane – butų numeriai ir plotai |
| HANGARAI | Hangaras – puikus: karkasas ir vidus tikri. Parkingo puslapyje dar nėra | 1) parkingas į puslapį bent su 2 šablonais iki 12:40, visi 6 iki 13:15; 2) `rusioParkingas()` – parodyti po vienu bokštu ar daugiabučiu | kūrimo laikas ≤ 300 ms; gamyklos vidus: linijos, kranas, saugos takai; hangaro planas su ašimis |
| PIRTYS | Išorė gera. Baseinų salė atrodo kaip parkingas: pilkos sijos, plokščia šviesa | 1) salės nuotaika: medinės ar baltos akustinės lubos, šilta šviesa, vandens atspindys, spalvotos plytelės; 2) `termos` 309 → ≤ 300 kvietimų; 26 atramos antrame aukšte ir mūras 594 % | saunos, garinės, hamamo vidus iš arti; lankytojo kelias parodomas plane |
| ATEITIS | Atriumas – būtent ta nuotaika. Tačiau: medžiai auga angaro perone ir vilkikų aikštelėje, stogų muaras, stiklas iš viršaus beveik juodas, miestas aplink vienodas | 1) medžiai, žmonės, suolai ne ant `danga`, `ivaziavimai`, `sklypas.uzimta`; anga po pastatu (`duobes`); 2) muaras (`fwidth`); 3) stiklo dangaus atspindys | perkrovos: suktas bokštas 405 / 303 %, būstinė 370 %, vartai ir sluoksniai ~180 %; pamatų elementai; miesto kaimynai įvairesni |
| STATYB | 33 šablonai suskaičiuoti, suma = PDF = CSV | 1) daugiabučio ir parkingo tikri modeliai; 2) kitų radiniai: kolona ant santvaros, santvarinė oda standume, dalinio rūsio pamatai, `dm` tik plokštės kontūre | PDF lapų peržiūra akimis po vieną namą kiekvienam tipui; kainos lygio keitimas neperkuria modelio |
| ZINIOS | 9 duomenų failai. Teisės aktų puslapiai daugeliui grąžina 403 | 2 dalį (naujokas) **pradėk dabar**: puslapis jau veikia (`pramone/`, `npm ci`, `npm run build`, `dist/pramone.html`). Pirma: dangoraižis, daugiabutis, hangaras, pirtis | pirmi radiniai iki 13:00 į `docs/kritika/`, tada futuristinis ir parkingas |

Kitas ratas ~12:55 UTC.
