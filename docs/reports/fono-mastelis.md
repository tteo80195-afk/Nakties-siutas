# Fono mastelis dviem taškais (CED-29)

Sugeneruota: 2026-12-13 23:45 · `node tests/fono-mastelis.js`

Kelias: Planas → „Įkelti plano brėžinį (JPG, PNG, PDF, DXF)“ arba šoninio skydelio „Fono brėžinys → Nustatyti mastelį“. Spustelimi du taškai (arba tempiama linija),
įvedamas tikrasis ilgis metrais („10“, „10,00“, „10 m“, „1000 cm“), fonas perskaičiuojamas nuo pirmojo taško. Taškai neapvalinami pagal tinklelį;
DXF fone prisitraukia prie linijų galų (mėlynas kvadratas) ir prie linijų (žalias), Alt – be prisitraukimo.

| Atvejis | Veiksmai | Mastelis ekrane, px/m | Tikslas | Gauta | Paklaida | Laikas |
|---|---|---|---|---|---|---|
| PNG (nuotrauka), pradinis mastelis spėtas 15 m pločiui | 2 spustelėjimai + įvestas ilgis | 19.8 | 10,00 m | 9.997 m | 0.027 % | 0.8 s |
| PNG, mastelis ×0,5 (kaip neteisingas PDF), tempiama linija | tempimas + įvestas ilgis | 38.0 | 10,00 m | 10.007 m | 0.074 % | 0.6 s |
| DXF be vienetų (8 atkarpos), mastelis sugadintas ×1,37, spustelėta 5–6 px šalia galų (prisitraukė: end / end) | 2 spustelėjimai + įvestas ilgis | 20.7 | 10,00 m | 10.000 m | 0.000 % | 0.7 s |

Patikra kita kryptimi: PNG kontūro aukštis 4.999 m (turi būti 5,00 m, paklaida 0.027 %), DXF kontūro aukštis 7.000 m (7,00 m, 0.000 %).
Įkėlus nuotrauką įrankis įsijungia pats: `calib`.

Ekrano nuotraukos: `fono-mastelis-1.png` (pirmasis taškas pažymėtas, linija seka pelę), `fono-mastelis-dxf.png` (prisitraukimas prie DXF linijos galo), `fono-mastelis-po.png` (po kalibravimo).

Pastaba: nuotraukų paklaidą lemia spustelėjimo tikslumas (±0,5 ekrano px). Kuo labiau priartinta, tuo tiksliau; DXF su prisitraukimu paklaida ~0.

**Rezultatas: visi atvejai ≤ 0,5 %, klaidų 0.**
