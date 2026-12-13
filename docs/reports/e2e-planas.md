# CED-05: 150 m² namo planas pelės veiksmais

Testas: `tests/e2e-planas.js`. Playwright tikrais pelės veiksmais (paspaudimai, tempimai) braižo tuščiame projekte. Kiekvienas paspaudimas ar tempimas skaičiuojamas kaip vienas veiksmas.

Rezultatas (2026-12-13): **32 veiksmai** (tikslas ≤ 60).

| Kas | Kiekis |
|---|---|
| Patalpos | 7 (svetainė, virtuvė, koridorius, 2 miegamieji, vaikų kambarys, vonia) – kiekviena vienu tempimu + tipo paspaudimas |
| Bendras plotas | 150 m² (15 × 10 m), naudingas 134,8 m² |
| Sienos | 9 atkarpos, sugeneruotos automatiškai iš patalpų (išorinės 40 cm, vidaus 12 cm) |
| Langai | 8 – įrankis + 8 paspaudimai ant sienų |
| Durys | 6 – įrankis + 6 paspaudimai; ant išorinės sienos automatiškai parenkamos lauko durys, kitur – vidaus |

Veiksmų seka: naujas projektas → įrankis „Kambarys“ → 7 × (tempimas, tipas) → „Langas“ + 8 → „Durys“ + 6 → „Žymėti“.

Rezultato vaizdas: `e2e-planas.png`. Pastaba: kad 15 m tilptų ekrane, testas nustato mastelį; žmogus tą padarytų vienu pelės ratuko judesiu.

Laikas naujokui (≤ 30 min) nematuotas – tam reikia žmonių testuotojų, todėl tai įrašyta skiltyje „Ryte savininkui“.
