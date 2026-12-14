# Išsaugojimas ir versijos (11 sritis, agentas F)

Auditas pažymėjo, kad automatinio išsaugojimo, paskyros ir versijų teiginiams trūksta įrodymų. `tests/issaugojimas.js` – **14/14**.

## Kaip veikia (`app/js/storage.js`, `app/js/app.js`)

- **Automatinis išsaugojimas**: po kiekvieno pakeitimo (`commit`) – po 0,9 s nuo paskutinio pakeitimo; kelis greitus pakeitimus sujungia į vieną įrašą. Viršuje rodoma „Saugoma…“ → „Išsaugota naršyklėje“ / „Išsaugota paskyroje“.
- **Vieta**: naršyklės kopija (`localStorage`: `nk-p-<id>`, sąrašas `nk-index`, paskutinis `nk-last`) visada; jei programa atidaryta claude.ai ir pasiekiama artefakto duomenų bazė (`window.claude.use('db')` ir `use('user')`) – dar ir paskyroje (`data/users/<naudotojas>/<projektas>`).
- **Atkūrimas**: atidarius programą iš naujo, atidaromas paskutinis projektas (pirmiausia iš paskyros, kitaip iš naršyklės).
- **Versijos**: pavadintos („Projektas → Versijos“), automatinės – ne dažniau kaip kas 20 min. (paskyroje laikomos 25 naujausios automatinės, naršyklėje – 8 naujausios), taip pat prieš atkūrimą, stilių ir generuotą variantą. Palyginimas: kaina, plotas, patalpos, miegamieji, trukmė (P50 – tas pats šaltinis kaip visur), energinė klasė, etapai.
- **Konfliktai (nauja)**: kiekviena kortelė atsimena, kokią projekto būseną paskutinį kartą įkėlė ar išsaugojo. Jei prieš išsaugant randa naujesnį kitos kortelės ar įrenginio įrašą, jo būsena išsaugoma kaip versija „Kitos kortelės ar įrenginio pakeitimai HH:MM“, tada įrašoma šios kortelės būsena ir rodomas perspėjimas. Taisyklė – „paskutinis laimi, bet niekas neprarandama“; sujungimo nėra.

## Rezultatai

| Patikra | Rezultatas |
|---|---|
| Automatinis išsaugojimas (naršyklė) | „Saugoma…“ → „Išsaugota naršyklėje“, įrašas per **1 026 ms** nuo pakeitimo (0,9 s atidėjimas + įrašymas) |
| 6 pakeitimai per 0,9 s | 1 įrašas, išsaugota paskutinė būsena |
| Perkrovus | tas pats projektas (11 patalpų, pakeistas pavadinimas) |
| Pavadinta versija | „Prieš keičiant planą“ sąraše |
| Palyginimas | patalpos 9 → 8, trukmė (P50) 13,8 → 13,3 mėn. |
| Atkūrimas | 11 patalpų atkurta, prieš tai išsaugota „Prieš atkuriant …“ |
| Automatinė kopija | per 20 min. nauja nedaroma; „praėjus“ 21 min. – daroma |
| Konfliktas (dvi kortelės) | antra kortelė perspėjama, pirmos variantas – versija; galutinis įrašas – antros |
| Paskyra | režimas `cloud`, „Išsaugota paskyroje“, įrašas per **1 105 ms** (su 120 ms imituota delsa kiekvienam kreipiniui) |
| Paskyros įrašai | projektas ir versijos (`data/users/u-test/…`, `…/v/<projektas>/…`) |
| Perkrovus be naršyklės kopijos | projektas ir versijos atkurti iš paskyros |
| Konfliktas paskyroje (kitas įrenginys) | perspėjimas, kito įrenginio variantas – versija |
| Konsolė | klaidų nėra |

## Ribos ir pastabos

- **Tikra claude.ai duomenų bazė testuose nepasiekiama** (nėra claude.ai aplinkos), todėl `window.claude.use('db' | 'user')` **imituojamas** su tuo pačiu API (`collection(path).get()`, `doc(id).get / set / delete`), duomenys – `localStorage` rakte `__mockdb`, 120 ms delsa. Tikroje paskyroje nepatikrinti: tinklo klaidos, kvotos, kelių kortelių realiojo laiko pranešimai.
- Konfliktas aptinkamas išsaugant (ne realiu laiku); kita kortelė apie pakeitimą sužino tik pati išsaugodama.
- Naršyklės kopijai vietos mažai (versijos – 8, didelis projektas su fonu gali netilpti; tada saugoma mažiau versijų).
