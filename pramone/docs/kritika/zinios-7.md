# Kraštiniai parametrai (ZINIOS), 14:33 UTC, `kurimas` a6b5b64

Kiekviename iš 48 šablonų keista po **vieną** parametrą: skaičiai – iki min ir max, jungikliai – perjungti, sąrašai – visi variantai. Modelis statytas be naršyklės (`sukurkModeli` + `isvesk`, tas pats kodas kaip puslapyje).

**2 883 variantai: 0 lūžimų, 0 „NaN“, ilgiausias 3,9 s.** Bet **140 variantų (29 šablonai)** gauna perkrovą > 100 % arba klaidą, nors pats šablonas švarus: programa įspėja, tačiau matmenų pati neparenka.

## Pirma taisyti – atrodo kaip logikos klaida

| # | Ką darai | Kas išeina | Kam |
|---|---|---|---|
| 1 | Gruntas → **„Stiprus“** | poliai perkrauti **115–120 %** (`miesto-biurai`, `apvalus-viesbutis`, `istrizas-tinklas`), `taskinis-16` 113 %. Geresnis gruntas neturi sukelti perkrovos | BOKSTAI |
| 2 | Bokštas: vestibiulio aukštis → **4,5 m** (mažiausias) | 4 šablonuose perkrovos, sijos iki **151–152 %**, net virš 31 aukšto. Žemesnis vestibiulis neturėtų apkrauti viršutinių sijų | BOKSTAI |
| 3 | `suktas-bokstas` ir kt.: aukštų → **3** | **klaida** „Patalpa z44: kontūras kerta pats save“ (4 variantai) | ATEITIS |

## Perkrovos, kai parametras nutolsta nuo šablono

| Tipas | Variantų | Dažniausi parametrai → kas perkraunama | Kam |
|---|---|---|---|
| Bokštas | 63 | tinklo žingsnis 12 m → sijos 115 %; plotis 84 m, gylis 72 m, trikampis planas → sijos, branduolio stabilumas 126 %; medžiaga „plienas“ → perdanga | BOKSTAI |
| Futuristinis | 46 | forma „vartai“ / „konsolės“, ilgis 180, plotis 90 ar 14 → praspaudimas 139 %, stabilumas 145 %, santvaros | ATEITIS |
| Pirtis | 19 | 400 lankytojų, vaikų / 12 m plaukimo baseinas → pamatai 103 %; konstrukcija CLT / plienas / mūras → stogo perdanga 108 % | PIRTYS |
| Daugiabutis | 6 | 16 aukštų, komercija apačioje → sijos 105 %, sienos 123 % | BOKSTAI |
| Parkingas | 5 | ilgis 150 m, 5 moduliai → pamatai 106 % | HANGARAI |
| Hangaras | 1 | aukštis 24 m → rėmo poslinkis 101 % | HANGARAI |

Siūlymas: ten, kur įspėjime jau parašyta reikalinga reikšmė („didinti iki ~650 mm“), ją pritaikyti automatiškai.
