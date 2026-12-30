# Pirmos 5 minutės naujoko akimis (PRODUKTAS, 2026-12-30)

Peržiūrėta tikrais paspaudimais: 1440×900 ir 390×844 (SwiftShader), šaka nuo `naktis-cedreo` e6e6507b. Kelias: pradžia → šablonai → Šeimos namas; „Greitas namas“; „Namas pagal norus“; gidas (10 žingsnių). Ankstesni radiniai – `docs/kritika/e1228-naujokas-1.md`; čia tik kas neaišku šiandien.

| Nr. | Kas neaišku | Kadras | Kam | Siūlymas |
|---|---|---|---|---|
| N1 | Pradžia: nėra „kam tai skirta“. Architektas, statybos įmonė, gamintojas nežino, nuo ko pradėti | [01](kadrai/01-pradzia.jpg) | **PRODUKTAS** | padaryta: 4 įvadai („kas jūs?“) |
| N2 | „Arba: Namas pagal norus / Tuščias lapas / Greitas namas“ – kuo skiriasi „pagal norus“ ir „greitas“, nepaaiškinta (abu kuria namą iš pasirinkimų) | [01](kadrai/01-pradzia.jpg) | → PAGRINDINIS | po nuoroda po vieną eilutę: „Greitas: forma ir dydis → 1 namas“; „Pagal norus: poreikiai → 3 planai“ |
| N3 | „Perpiešti savo plano nuotrauką“ – nežinia, ar programa perpiešia pati, ar reikės pačiam | [01](kadrai/01-pradzia.jpg) | → PAGRINDINIS | „Įkelkite plano nuotrauką ir apvedžiokite sienas“ |
| N4 | „Pirmą kartą? Pastatyk savo pirmą namą · Pradėti“ – vienintelė vieta, kur „tu“, kitur „jūs“ | [01](kadrai/01-pradzia.jpg) | → P (`mission.js`) | „Pirmą kartą? Pastatykite savo pirmą namą“ |
| N5 | Gidas: „Viskas nemokama“. Kainodara nenuspręsta – tokio teiginio neturi būti | [05](kadrai/05-gidas-1.jpg) | → P (`mission.js`) | išbraukti sakinį, palikti „Darbas išsaugomas automatiškai“ |
| N6 | Gidas: „per pusvalandį“, pabaigoje „Per 1 min. susikūrėte namą“ – skaičiai prieštarauja | [05](kadrai/05-gidas-1.jpg) | → P | pabaigoje nerodyti minučių |
| N7 | 3 žingsnis „sklypas“: „ribų taškų koordinates (LKS-94)“ – žargonas, o pirmas laukas tiesiog plotis ir gylis | [06](kadrai/06-gidas-sklypas.jpg) | → P | „…arba įklijuokite sklypo ribų koordinates iš kadastro (LKS-94 sistema)“ |
| N8 | 8 žingsnis „Perspėjimai“: kalba apie geltonas ir raudonas žymes, o atidaro „Normos ir energija“ po „Sąmata“ (energinė klasė, C1/C2, kWh) – žymių nematyti | [07](kadrai/07-gidas-perspejimai.jpg) | → P | atidaryti perspėjimų sąrašą arba keisti tekstą |
| N9 | Skirtukai „2 tikrinti“, „1 tikrinti“ ką tik atidarytame šablone – naujokas pagalvos, kad namas sugedęs | [03](kadrai/03-atidarytas-namas.jpg) | → P | „2 patarimai“, o ne „tikrinti“ |
| N10 | Dešinėje „Ekonomiškai / Optimaliai / Premium / Rinksiuosi pats“ be antraštės – nežinia, ko lygis | [03](kadrai/03-atidarytas-namas.jpg) | → P | antraštė „Kokybės lygis“ (kaip „Dokumentuose“) |
| N11 | „Lubų tipas (perdanga po stogu)“, „G/b plokštė“, „sienų ašys“, „statybinis plotas“ pirmame ekrane – žargonas paprastoje versijoje | [03](kadrai/03-atidarytas-namas.jpg) | → P | paprastoje versijoje rodyti tik naudingąjį plotą ir lubų aukštį |
| N12 | Telefone nėra „?“ (pagalbos) mygtuko; skirtukai „Statyba“ ir „Dokumentai“ už ekrano krašto, nematyti, kad juos galima pastumti | [09](kadrai/09-telefonas-namas.jpg) | → P; `?` – PRODUKTAS (žinynas) | išblukęs kraštas ar rodyklė ties skirtukais |
| N13 | Telefone „Perpiešti…“ ir „Pirmą kartą?“ yra greta 5 kitų pasirinkimų – daug lygiaverčių nuorodų | [08](kadrai/08-telefonas-pradzia.jpg) | → P | palikti šabloną + „Daugiau būdų“ |
| N14 | „Greitas namas“: „Matmenys“ ir „Plotas“ aiškūs; po „Sukurti namą“ nėra pranešimo, kas sukurta | [04](kadrai/04-greitas-namas.jpg) | → P | trumpas pranešimas „Sukurtas 118 m² namas – keiskite plane“ |

## Įvadai (padaryta)

`app/js/pagalba-ivadas.js` + `app/css/pagalba-ivadas.css`. Pradžios ekrane „Trumpas įvadas: kas jūs?“ (4 mygtukai) ir meniu ☰. Po 5 žingsnius, kiekvieną atlieka pats žmogus; galima praleisti žingsnį, įvadą ir pakartoti. Pats neatsiveria (saugesnis variantas: nieko neužkrauname ant žmogaus, kuris jau moka). Įjungus įvadą, gidas pristabdomas.

Testas: `node tests/pagalba-ivadai.js` – 4 keliai × 2 ekranai, paspaudžiama žiedo vidurys (tikra pelė / pirštas); PASS. Ilgas (~10 min. viskas), todėl paleisti dalimis: `node tests/pagalba-ivadai.js phone arch`. Telefono kadrai: [10](kadrai/10-telefonas-ivadai.jpg).

→ PAGRINDINIS: `app/index.html` prieš `</body>` (po `ekranas-angos.js`):

```html
<link rel="stylesheet" href="css/pagalba-ivadas.css"><script src="js/pagalba-ivadas.js"></script>
```
