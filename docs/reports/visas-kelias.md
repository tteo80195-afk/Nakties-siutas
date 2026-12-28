# „Visas kelias“ (KOKYBĖ)

`node tests/kokybe-visas-kelias.js [390 1280 1440 1920]` – tikri paspaudimai nuo pradžios ekrano iki PDF, 4 pločiai, ~2 min vienam pločiui (programinis GPU).

## naktis-cedreo d47b66b4, 2026-12-28 11:20 UTC (390, 1280, 1440, 1920) – **266 / 295** (3ffdd13e – 227)

Konsolė 0 klaidų ir 0 įspėjimų, žyma „Viduje / Lauke“, kamera, 2D planas – švaru. Liko tik **29 uždengimai**:
- `#hint` dengia paros laiko slankiklį ir 🌅 (Vidus, Išorė, Aplinka, Planas);
- 2D langelis dengia „👪 Gyventojai“ vaikštant (1280–1920); 390 – `#v3c` dengia „Gyventojai“.

## Atskaita: naktis-cedreo 9e3ba13e (etapo pradžia), 2026-12-28 07:49 UTC

Šablonas – pirmas sąraše („Namelis“). 1280 + 1440 + 1920: **171 / 225**; 390: **54 / 70** (390 matuotas be (N) patikros – ji pridėta vėliau, telefone po pataisos nepatikrinta).

| Kas | Radinys | Kam | Kadras (`docs/reports/kadrai/e1228-kelias/`) |
|---|---|---|---|
| Konsolė | 2 įspėjimai kiekviename plotyje: `three.min.js` „deprecated with r150+“. Klaidų 0 | → PAGRINDINIS (`index.html`) | – |
| Žyma | Žiūrint iš viršaus (kamera 19–36 m aukštyje, už namo) rašo „Viduje“: Planas, Sąmata, Statyba, Dokumentai, visi 4 pločiai | → PAGRINDINIS (`ui-shell.js where()`) | `1280-samata-po-vaiksciojimo.jpg` |
| Kamera | Po vaikščiojimo „Sąmata“ nerodo namo: matoma 3 / 27 (1280), 0 / 27 (1440, 1920) namo tūrio taškų – kamera lieka prie figūrėlės | → PAGRINDINIS | tas pats |
| Uždengta | Užuomina `#hint` dengia orų mygtuką ir paros laiko slankiklį (Vidus, Išorė, Aplinka, Planas; visi pločiai) | → PAGRINDINIS | `1280-uzuomina-dengia-slankikli.jpg` |
| Uždengta | Vaikštant 2D langelis dengia „♪ Garsas“ ir „👪 Gyventojai“ (1280, 1440, 1920) | → PAGRINDINIS / VIDUS (`ekranas-*`) | `1280-2d-dengia-garsa.jpg` |
| Uždengta | 390 px vaikštant persidengia užuomina, „E – …“, „Gyventojai“, „Garsas“ ir laiko slankiklis – neperskaitoma | → PAGRINDINIS | `390-pirmu-persidengia.jpg` |
| Planas | 2D langelio „+ − ⛶“ dengia kambarius: 21 / 600 taškų (Miegamasis, Koridorius, Prieškambaris) | → VIDUS (2 užduotis) | `1280-zoom-dengia-plana.jpg` |
| PDF | atsisiunčiamas 390, 1280, 1440, 1920 ✅ (dialogas → peržiūra → atsisiųsti) | – | – |

## Po pirmo suliejimo: naktis-cedreo 3ffdd13e, 2026-12-28 ~08:05 UTC – **227 / 295** (su (N) visuose 4 pločiuose)

Nė vienas aukščiau esantis radinys nedingo: konsolės įspėjimai (po 2 kiekviename plotyje), „Viduje“ žiūrint iš viršaus, po vaikščiojimo „Sąmata“ namo nematyti (0 / 27 – 390, 1440, 1920; 3 / 27 – 1280), `#hint` dengia orus ir slankiklį, 2D langelis dengia „Garsas“ / „Gyventojai“, „+ − ⛶“ dengia planą (21 / 600 ties 1280, 13 / 600 ties 1440, 0 ties 1920).

Krenta pagal rūšį: konsolė 4, žyma 21, uždengta 29, kamera 4, planas 10.

## naktis-cedreo b5cba5ba, 2026-12-28 ~08:52 UTC (390 ir 1280) – **126 / 145**

Sutvarkyta: konsolės įspėjimai, žyma „Viduje / Lauke“ visuose žingsniuose, po vaikščiojimo „Sąmata“ rodo namą (390 ir 1280). Liko **tik uždengimai** (14 žingsnių) ir planas (5):
- `#hint` dengia paros laiko slankiklį, 🌅 ir (1280) orų mygtuką – Vidus, Išorė, Aplinka, Planas;
- vaikštant 2D langelis dengia „♪ Garsas“ ir „👪 Gyventojai“ (1280), o 390 – `#v3c` dengia „Gyventojai“ ir užuominos tekstą;
- 390 „planas-2d“: paros laiko mygtukus dengia 2D planas;
- 1280: „+ − ⛶“ dengia 21 / 600 plano kambarių taškų.

## Ką testas matuoja ir ko ne

- **Uždengta:** kiekvienas matomas mygtukas, laukas ir teksto eilutė, 5 taškai (`elementsFromPoint`, ir su `pointer-events: none`). Dalykai po vartotojo paties atidarytu skydeliu (Sąmata, telefono lapas) – ne klaida.
- **Žyma:** vaikštant – pagal figūrėlės vietą, kitaip – pagal kameros vietą (etapo planas, PAGRINDINIO 6 punktas).
- **Ko ne:** ar tekstas nukirptas (`…`), rašybos, kontrasto; kitų šablonų (`SABLONAS=<id>` – galima); tikro telefono lietimo.

## Matavimo pataisymai rašant testą (kad nebūtų klaidingų skaičių)

1. Uždaryto `<details>` turinys buvo laikomas matomu (22 klaidingi „uždengta“ šablonų sąraše) – dabar `checkVisibility()`.
2. Kameros patikra pirma tikrino tik, ar namo centras projektuojasi į ekraną, ir praleido klaidą; dar ir be programos rodinio poslinkio (`_fsOn`). Dabar 27 namo tūrio taškai su poslinkiu, turi matytis ≥ 14.
