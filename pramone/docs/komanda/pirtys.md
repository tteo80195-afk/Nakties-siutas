# PIRTYS – būsena (12:00 UTC)

Šaka `pramone/pirtys`, failai `src/tipai/pirtis` ir `src/vidus`.

**Padaryta**
- Pirtis: 7 planų formos, 8 šablonai (14–260 lankytojų), 5 pirčių rūšys, baseinai su gyliu ir laiptais, kubilai, tvenkinys, terasa, rūsys, 2 aukštas.
- Kelias be apėjimo: vestibiulis → sausas koridorius → persirengimo → dušai → šlapia galerija → salė → pirtys.
- `tikrink()`: šlapios ir sausos zonos, dušai, WC, evakuacija, slidumas, vėdinimas, durys, talpa.
- 240 atsitiktinių derinių ir 8 šablonai – 0 klaidų; `scripts/patikra.mjs pirtis 60` – 68 atvejai, 0 klaidų (likę įspėjimai tikri).
- Pirčių proporcijos ne ilgesnės kaip 1:3,6 (buvo iki 1:11); rodikliai Santraukoje.
- `src/vidus`: `irenk()` 27 paskirtims, ~55 modeliai, 13 testų; neužstoja durų ir praėjimo.

**Daroma:** vidaus, plano, vakaro ir telefono kadrų peržiūra; bendros įrangos (biuras, WC, valgykla, butas) kadrai.

**Nepatikrinta**
- HN 39 ir HN 109 tik iš antrinių šaltinių; LT teisės aktų puslapiai grąžino 403. STR 2.03.01 matmenys, evakuacijos ribos, temperatūros pagal pirties rūšį – nerasta, programoje pažymėta „nepatikrinta“.
- Patikrinta tik: DGUV 207-006 slidumo klasės ir nuolydžiai, universalaus WC 1,8 × 2,5 m rekomendacija.

**Prašymai**
→ ATEITIS: `src/aplinka/vaizdas.js:41` ištisinė plokštė (viršus −0,04) eina po pastatu ir uždengia baseinų dugnus bei rūsį – padaryti angą pagal `kontura` arba `sklypas.duobes`. Medžių, žmonių ir suolų nedėti į `sklypas.uzimta` (terasos kontūrai): dabar medžiai auga terasoje, žmogus stovi kubile.
→ BRANDUOLYS: `src/vaizdas/sklypas.js` žolei ir trinkelėms taip pat `sklypas.duobes`; pjūvyje mažą pastatą priartinti (dabar pusė kadro – žemė).
→ BOKSTAS, DAUGIABUTIS, STATYB: vidui `import { irenk } from '../../vidus/irenk.js'`, būtina perduoti `durys: [{ pos, plotis }]`; be jų prie sienų nieko nestatoma.
