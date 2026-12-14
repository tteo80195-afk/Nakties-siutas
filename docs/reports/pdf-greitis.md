# PDF greitis (9 sritis, agentas F)

Auditas: „pristatymas klientui per 15–17 s“ (docs/CEDREO.md) neturėjo įrodymų; audito matavimas – 40 s pristatymas ir 137 s pilnas paketas.
Matuota programiniame WebGL (Chromium + SwiftShader, kaip visi testai), mašiną dalijosi kiti testai (apkrova 11–19 su 4 branduoliais).

## Rezultatai (`node tests/pdf-greitis.js`)

| Šablonas | Pristatymas – prieš | Pristatymas – po | Pilnas – prieš | Pilnas – po |
|---|---|---|---|---|
| Šeimos namas (seimos-100) | 53,3 s | **24,2 s** (7 psl., 6 vaizdai) | 141,5 s | **28,5 s** (46 psl., 30 vaizdų) |
| Kubas su terasa (kubas-160) | – | **25,0 s** (8 psl.) | – | **33,7 s** (51 psl.) |
| Namas su mansarda (mansarda-130) | – | **26,3 s** (8 psl.) | – | **37,2 s** (51 psl.) |

Mažiau apkrautoje mašinoje (po konteinerio perkrovimo, apkrova 5–8 – daugiausia paties testo naršyklė): pristatymas **16,3 / 13,4 / 12,8 s**, pilnas paketas **32,3 / 39,1 / 39,7 s**; vienas pilnas paketas atskirai (Šeimos namas, apkrova ~0) – **15,6 s**. Teiginys „pristatymas per 15–17 s“ dabar pagrįstas (programiniame WebGL, laisvesnėje mašinoje).

„Prieš“ – tas pats matavimas prieš pakeitimus (Šeimos namas, apkrova ~16). Su tikru GPU 3D vaizdai daromi su daugiau kadrų ir visa raiška (biudžetas tas pats), todėl laikas panašus arba trumpesnis, o kokybė geresnė.

![Pristatymo viršelis (1 psl.)](pdf-greitis-klientui-1.png)

## Kur buvo laikas (CDP profilis)

- Pristatymas: 50,6 s iš 53 s – 3D vaizdai (`renderPhoto`), iš jų 39 s – `toDataURL` (laukiama GPU), 4,4 s – šešėliuoklių kompiliavimas. Laiko biudžetas (18 s) nebuvo laikomas: mažiausiai 5 kadrai vaizdui ir ne mažiau ½ ploto, šešėlių žemėlapis 4096².
- Pilnas paketas: 133 s iš 141 s – galerijos 4 vaizdai × 14 kadrų 1500×940 ir pjūvio perspektyva 12 kadrų 1800×1100, be jokio biudžeto.

## Pakeitimai

- `pdf-client.js`: bandomasis vaizdas (2 kadrai) dabar yra ir „dienos“ vaizdas (vienu vaizdu mažiau); pagal jo trukmę kadrų – iki 1 (be AO), raiška – iki 30 % ploto, šešėlių žemėlapis 2048, kai kadrų mažai; tie patys nustatymai – pjūvio perspektyvai.
- `export.js` galerija: tas pats biudžetinis būdas (20 s visiems vaizdams), pirmas vaizdas – bandomasis; pjūvio perspektyva – su galerijos nustatymais.
- `renderPhoto` (`parts3d/e-view.js`): parinktis `shadow` (šešėlių žemėlapio dydis).
- Tarp PDF vaizdų pagrindinis 3D langas nepiešiamas (`v3._hold`): programiniame WebGL kiekvienas tarpinis kadras – 1–2 s.

## Pastabos

- Laikas priklauso nuo mašinos apkrovos; testas ribas (pristatymas 25 s, pilnas 45 s) didina proporcingai, kai apkrova > 2 × branduolių.
- Lėtame WebGL vaizdai – 1 kadro (be išlyginimo per kelis kadrus ir be AO), mažesnės raiškos; spaudai su GPU – kaip anksčiau.
- Didžiausia likusi dalis – 3D vaizdai (~22 s pristatyme); PDF sudarymas be vaizdų – ~2 s.
