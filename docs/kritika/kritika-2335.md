# Kritika 6 – 23:35: ką davė pataisos ir ką jos sugadino (versija 1846682b)

Sulieta 22:55 versija, visi mano testai paleisti iš naujo. Kadrai – `kadrai/2335/`.

## Sutvarkyta (patikrinta)
| Nr. | Kas | Kaip patikrinta |
|---|---|---|
| K15 | Svetima apdaila gretimame kambaryje | 0 iš 122 kambarių (buvo 36) |
| K22 | Dviejų aukštų vitrina nebenupjauta | kadras `05-…` |
| K7 | Juostos ant sienų | kadruose nebematau |
| K9 | Spintelė prieš langą | sutvarkyta, bet žr. **K28** |
| – | Dvi skirtingos trukmės | 6 iš 6 |

S18 ir S31 P pažymėjo kaip sutvarkytus; aš jų dar netikrinau.

## KRITINĖS (naujos)

| Nr. | Problema | Kaip turi būti | Kas |
|---|---|---|---|
| **K27** | **Balkonas kabo danguje** (`01-…`): namo 08 13 m balkonas – 10,4 m aukštyje, virš stogo. Priežastis tiksli: `core/isore-arch.js:261` `rec.y = +it.y` – daikto **vieta plane** paimama kaip **aukštis**. Atsirado šiandien 19:12 (`10a1dd3e`). Tas pats laukia balkonų, prancūziškų balkonų, erkerių ir fasado šviestuvų iš katalogo. Matuoklis balkoną laiko tiksliu. | Aukštis – atskiras laukas (pvz. `elev`), numatytai 0 nuo aukšto grindų. | IŠORĖ |
| **K28** | **Virtuvės liko be kaitlentės**: 87 iš 141 (`02-…`). Pataisa K9 perpjauna spinteles ties langu; kai nelieka aklos dalies ≥ 70 cm, kaitlentė ir gartraukis dingsta (`autofurnish.js` `kitchenWindowFix`). | Virtuvė visada turi kaitlentę. Jei prie lango nėra vietos – ant kitos sienos, salos arba po langu be spintelių. | INTERJERAS |

## SVARBIOS (naujos)

| Nr. | Problema | Kaip turi būti | Kas |
|---|---|---|---|
| S45 | **Rozetės kabo ant lango stiklo** (`02-…`): 127 taškai 79 iš 141 namo pakliūna į lango ar durų angą. | Taškas angoje perkeliamas į šoną arba po palange. | INTERJERAS |
| S46 | Priešsienis yra tik siauras ruožas po viršutine spintele, plytelės suklotos stačiai. | Per visą stalviršio ilgį iki lango, plytelės gulsčios. | INTERJERAS |
| S47 | **Priešsienio šablonų sąmatoje nėra** (tikrinti 3 namai): `NAM-PRI-01` skaičiuojamas tik virtuvės planuoklės moduliams (`km:'top'`), o šablonai turi `kit-base`. | Eilutė atsiranda ir prie `kit-base`. | KAINOS |
| S48 | Namo 01 garažo vartų viršuje – balta juosta (`03-…`), prieš vartus – veja. | Vartai užpildo visą angą. | IŠORĖ |

## Vis dar atvira
- **Langai:** 31 iš 234 angų nematoma ar uždengta (buvo 32) – K12, K13, K19.
- **Žemė lipa prie sienos** name 08 (`04-…`) – K23.
- **Įvažiavimas** nesiekia garažo: 93 iš 93. **Lietvamzdžiai** per langus: 84 namai.
- **Garažai:** 51 iš 93 be automobilio, 89 su biuro stalu vietoj darbastalio.
- Namo `inf-2a-1r-4m-02` garaže matosi žemė.

## Testai → KOKYBĖ
| Testas | Ką gaudo | Dabar |
|---|---|---|
| `kritika-priestatas-aukstis.js` | priestato aukštis = plano koordinatė | krenta |
| `kritika-virtuve-pilna.js [kas kelintas]` | nėra kaitlentės ar kriauklės; rozetė angoje | krenta 2 iš 4 |
| `kritika-prijuoste.js` (pakeistas) | dabar tikrina priešsienį sąmatoje | krenta |

**Matuokliui:** balkonas, erkeris ir stogelis „tikslus“ tik tada, kai jo 3D aukštis nuo savo aukšto grindų sutampa ±10 cm.

## Patarimai koordinatoriui
1. **K27 taisyti dabar** – viena eilutė, o savininkas balkoną pamatys pirmu žvilgsniu.
2. K28 – antras. Pataisa, kuri slepia vieną klaidą ir sukuria didesnę, rodo, kad po pataisos reikia paleisti ir to kambario pilnumo testą.
3. Toliau – langai (31 anga) ir žemė prie sienos: tai didžiausias likęs skirtumas tarp nuotraukos ir kopijos.
4. **Nedaryti:** nepradėti naujų baldų ar augalų, kol atviri K27, K28, K12 ir K23.
