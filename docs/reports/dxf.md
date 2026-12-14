# DXF eksportas – ezdxf auditas (CED-31)

Sugeneruota: 2026-12-14 04:22 · `node tests/dxf-audit.js`

Formatas: AutoCAD 2000 (AC1015) ASCII, vienetai cm ($INSUNITS 5), koduotė ANSI_1257. Matmenų grandinės – DIMENSION (pasuktas tiesinis) su savo DIMSTYLE
(`NAMAS_100` planams/fasadams/pjūviams, `NAMAS_10` mazgams 1:10; DIMLFAC 10 → CAD rodo mm, DIMSCALE = M/10, įstrižos žymės DIMTSZ).
Kiekvienas DIMENSION turi anoniminį bloką *Dn su atvaizdu, todėl brėžinys atrodo taip pat ir be perpiešimo. Užpildai – HATCH: sienų užpildas SOLID, medžiagų raštai ANSI31/ANSI37 sluoksnyje RASTAI.

| Šablonas | Dydis | Generavimas | `ezdxf audit` | Klaidos / pataisos | DIMENSION | blogų matmenų | HATCH (SOLID / raštai) | LINE / LWPOLYLINE / TEXT | „?“ tekstuose |
|---|---|---|---|---|---|---|---|---|---|
| seimos-100 | 0.93 MB | 143 ms | No errors found. | 0 / 0 | 269 | 0 | 35 / 111 | 553 / 759 / 360 | 0 |
| kubas-160 | 1.08 MB | 98 ms | No errors found. | 0 / 0 | 316 | 0 | 49 / 121 | 675 / 917 / 415 | 0 |
| mansarda-130 | 1.07 MB | 164 ms | No errors found. | 0 / 0 | 285 | 0 | 43 / 130 | 923 / 874 / 428 | 0 |
| l-150 | 1.40 MB | 102 ms | No errors found. | 0 / 0 | 313 | 0 | 46 / 115 | 2833 / 874 / 379 | 0 |
| atriumas-170 | 1.16 MB | 76 ms | No errors found. | 0 / 0 | 342 | 0 | 53 / 109 | 818 / 940 / 389 | 0 |
| seimos-100+karkasas | 0.96 MB | 45 ms | No errors found. | 0 / 0 | 281 | 0 | 31 / 121 | 488 / 785 / 379 | 0 |

DIMSTYLE lentelė: Standard, NAMAS_100, NAMAS_10; DIMLFAC naudojamuose stiliuose: 10.
„Blogų matmenų“ stulpelis: DIMENSION, kurio `get_measurement() × DIMLFAC` (suapvalinta iki mm) nesutampa su bloko tekstu – t. y. CAD išmatuotų ne tą skaičių, kurį rodo brėžinys.

## Pastabos

- Matmenų grandinės (`chain()` drawings.js) paverstos DIMENSION; aukščio žymės, pasvirę (įstrižų sienų) matmenys ir išklotinių vietiniai matmenys lieka linijomis + tekstu.
- Raštų HATCH apibrėžimo linijos įrašytos faile (nereikia acad.pat), žingsnis – popieriaus mm × M/10. Izoliacija perduodama kryžminiu ANSI37 (ne zigzagu); grunto, žvyro, taškų ir tinko raštai DXF neperduodami (lieka kontūrai).
- Simboliai, kurių nėra cp1257 (⌀, Ψ, ≈, ≤), keičiami į %%c, psi, ~, <=.

**Rezultatas: 0 klaidų visuose failuose.**
