# Pramoninis plėtinys: planas ir standartas (2026-12-28)

Rašo koordinatorius savininko nurodymu (13:08 Vilniaus laiku): dangoraižiai, butai, parkingai, pirtys, hangarai ir futuristiniai pastatai – atskirame puslapyje, „su viskuo“, su statybininko versija. **Statybų simuliatoriaus ir animuotos statybos čia nedarome.** Darbas – 5 valandos, šešios Code sesijos (Opus 5.6 High).

## Produktas

Atskiras puslapis `pramone.html` (vienas failas, veikia be serverio, lietuviškai, kompiuteris ir telefonas). Žmogus pasirenka pastato tipą arba šabloną, keičia matmenis, aukštus, konstrukciją, fasadą, vidų ir aplinką, mato 3D ir planą, kainą, trukmę ir dokumentus. Dvi versijos: **Paprasta** ir **Statybininkams** (tas pats projektas ir ta pati kaina).

| Tipas | Kas turi būti |
|---|---|
| Dangoraižis | 10–80 aukštų, branduolys su liftais ir laiptais, tipinis ir ypatingi aukštai (vestibiulis, techninis, apžvalgos), pakopos, viršūnė |
| Daugiabutis | 3–16 aukštų, 1 ar kelios laiptinės, 1–5 kambarių butų išdėstymas su balkonais, rūsys ar sandėliukai, kiemas |
| Parkingas | antžeminis ir požeminis, 1–8 lygiai, rampos (tiesi, sraigtinė, pusaukščiai), vietos, neįgaliųjų ir EV vietos, eismo kryptys |
| Hangaras / sandėlis / gamykla | tarpatramis 12–90 m, rėmai ar santvaros, sieninės plokštės, vartai (sekciniai, slankūs, lėktuvų), rampos krovimui, kranas, biurų priestatas |
| Pirtys ir SPA | sauna, garinė, rusiška, hamamas, baseinai, dušai, persirengimo, poilsio, techninės patalpos; šlapia ir sausa zona, srautai |
| Futuristinis | sukti, siaurėjantys, lenkti tūriai, konsolės, oro tiltai, didelis stiklinis atriumas, balta ir stiklo architektūra, šviesos linijos |

**Futuristinio nuotaika:** savininko pavyzdys – šviesus ateities korporacijos pastatas, kuriame atsiduria žaidėjas, atsijungęs nuo pasakojimo praeityje („AC Black Flag“). Imame tik nuotaiką: erdvus atriumas, stiklas, balti paviršiai, žaluma, ekranai, tylus tvarkingas prabangumas. **Jokių žaidimo pavadinimų, logotipų, personažų, atkartotų patalpų ar pastatų** – dizainas savas.

## Sesijos ir failai (keičia tik savininkas)

| Sesija | Šaka | Failai `pramone/src/…` |
|---|---|---|
| **BRANDUOLYS** – sulieja ir skelbia | `pramone/branduolys` | `branduolys/`, `sasaja/`, `vaizdas/`, `scripts/`, `package.json`, `docs/SANDARA.md` |
| **BOKSTAI** – dangoraižiai ir daugiabučiai | `pramone/bokstai` | `tipai/bokstas/`, `tipai/daugiabutis/`, `bendra/liftai-laiptai.js`, `bendra/butai.js` |
| **HANGARAI** – hangarai, sandėliai, gamyklos ir parkingai | `pramone/hangarai` | `tipai/hangaras/`, `tipai/parkingas/`, `bendra/santvaros.js`, `bendra/rampos.js`, `bendra/masinos.js` |
| **PIRTYS** – pirtys, SPA, baseinai ir viso plėtinio vidus | `pramone/pirtys` | `tipai/pirtis/`, `vidus/` (vestibiuliai, biurai, tualetai, butų ir persirengimo įranga) |
| **ATEITIS** – futuristiniai pastatai, fasadai, medžiagos, aplinka | `pramone/ateitis` | `tipai/ateitis/`, `fasadai/`, `medziagos/`, `aplinka/` |
| **STATYB** – statybininko versija visiems tipams, kainos, normos, dokumentai | `pramone/statyb` | `statybininkas/`, `kainos/`, `normos/`, `dokumentai/`, `data/` |
| **ZINIOS** (pokalbis, Sonnet 5.6) – normos ir kainos su šaltiniais, nuo ~14:30 UTC naujokas-kritikas | `pramone/zinios` | `data/zinios/*.json`, `docs/kritika/` |

Testai – šalia kodo `*.test.js`, bendri – `pramone/tests/`. Būsena – `pramone/docs/komanda/<sritis>.md`, ≤ 25 eilutės: padaryta (commit, skaičiai) · daroma · liko · nepatikrinta · prašymai `→ SRITIS:`.

## Laikas (UTC; Vilniuje +2)

| Kada | Kas |
|---|---|
| 11:25 | Pradžia. Visi iškart dirba pagal `SANDARA.md`; bendro branduolio nelaukia |
| 12:15 | BRANDUOLYS įkelia veikiantį karkasą: tipų registras, 3D, planas, `D`, surinkimas |
| 13:00 | Kiekvienas tipas turi pirmą veikiantį šabloną puslapyje |
| 14:15 | Visi 6 tipai su parametrais, vidumi, fasadu ir aplinka; kaina veikia |
| 15:30 | Statybininko versija visiems tipams, dokumentai |
| 15:45 | **Užšaldymas**: tik taisymai su testu |
| 16:15 | Privatus artefaktas „Pramoniniai pastatai“ |
| 16:30 | Visi sustoja, būsenos atnaujintos |

Koordinatorius tikrina kas 45 min. ir atneša naujas užduotis. Žinutė gali ateiti vidury darbo – perskaityk ir perplanuok.

## Standartas: „padaryta“ = visi penki

1. **Tikslas ar priežastis** viena eilute. 2. **Testas**, kuris be darbo krenta. 3. **Kadras**, atidarytas ir peržiūrėtas savo akimis: ar tikras architektas patikėtų, kad toks pastatas stovi? 4. **Nieko nepablogino** – kitų testai žali. 5. **Įkelta** – commit numeris.

Draudžiama: tušti ar „netrukus“ mygtukai, paslėptos klaidos, susilpninti testai, išgalvotos kainos ir normos, žodžiai „veikia“ ar „100 %“ be skaičiaus. Ko nepatikrinai – rašyk „nepatikrinta“.

### Ribos

- **Logika:** kiekvienas šablonas ir ≥ 200 atsitiktinių parametrų derinių vienam tipui – be klaidų, be NaN, be kabančių ore dalių, be persidengiančių patalpų; į kiekvieną patalpą ir stovėjimo vietą patenkama; neįmanomas derinys atmetamas su paaiškinimu.
- **Konstrukcija tikėtina:** apkrova turi kelią iki pamato; preliminarūs skerspjūviai skaičiuojami iš tarpatramio, žingsnio ir aukštų. Nuo 25 aukštų – atskira vėjo ir standumo patikra. Visur žyma „Neperžiūrėta konstruktoriaus – tik pagalbinė priemonė“.
- **Evakuacija ir gaisras:** laiptinių skaičius, keliai, pločiai, gaisriniai liftai, dūmų šalinimas, sprinkleriai – pagal šaltinį arba „tikslinama“.
- **Greitis:** 80 aukštų dangoraižis ≤ 300 piešimo kvietimų (pasikartojančios dalys – `InstancedMesh`), sukūrimas ≤ 1,5 s, parametro pakeitimas ≤ 300 ms, pirmas vaizdas ≤ 3 s (10 Mb/s, 150 ms). FPS tikrame kompiuteryje – „nepatikrinta“, kol nematuota.
- **Vaizdas:** realūs mastelio ženklai (žmonės, automobiliai, medžiai, durys), stiklas su atspindžiu, diena ir vakaras su šviečiančiais langais, jokio mirgėjimo ir z-fighting.
- **Sąsaja:** ramus šviesus stilius, viena akcentinė spalva, 1280 / 1440 / 1920 / 390 px be uždengimų, tekstas ≥ 13 px, valdoma pele, lietimu, klaviatūra; atšaukti ir grąžinti; projektai saugomi naršyklėje (`try/catch`), eksportas ir importas JSON.
- **Vienas skaičius visur:** plotas, kiekis, kaina ir trukmė sutampa ekrane, sąmatoje, PDF, CSV.
- **Kaina:** rinkos kaina +10 %, be rezervo eilutės. Kainos iš `data/informatoriai` (šaka `duomenys/informatoriai`) ir ZINIOS; be šaltinio – „prielaida – tikslinama“. Dideliems pastatams namo įkainių aklai netaikyti.

### Šablonai

Kiekvienam tipui ≥ 6 tikrai skirtingi (ne to paties dydžiai): skirtinga forma, konstrukcija, fasadas ir paskirtis.

## Darbo tvarka

- Savininkas nepasiekiamas: klausimų nekelk, rinkis saugesnį variantą ir užrašyk kodėl. Neatšaukiama ar kainuoja – `→ KOORD:` ir dirbk kitą punktą.
- Jokių pirkimų, paskyrų, matomumo ar nustatymų keitimo.
- Įkelk bent kas 40 min. Kas suliejimą – `git merge origin/pramone/kurimas` į savo šaką (ne rebase).
- Taupyk: grep vietoj ištisų failų, trumpa išvestis, ≤ 2 pagalbiniai agentai, tik savo testai.
