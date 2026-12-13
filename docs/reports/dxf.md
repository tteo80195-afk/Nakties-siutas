# DXF eksportas – ezdxf auditas (CED-31)

Sugeneruota: 2026-12-13 23:41 · `node tests/dxf-audit.js`

Formatas: AutoCAD 2000 (AC1015) ASCII, vienetai cm ($INSUNITS 5), koduotė ANSI_1257. Matmenų grandinės – DIMENSION (pasuktas tiesinis) su savo DIMSTYLE
(`NAMAS_100` planams/fasadams/pjūviams, `NAMAS_10` mazgams 1:10; DIMLFAC 10 → CAD rodo mm, DIMSCALE = M/10, įstrižos žymės DIMTSZ).
Kiekvienas DIMENSION turi anoniminį bloką *Dn su atvaizdu, todėl brėžinys atrodo taip pat ir be perpiešimo. Užpildai – HATCH: sienų užpildas SOLID, medžiagų raštai ANSI31/ANSI37 sluoksnyje RASTAI.

| Šablonas | Dydis | Generavimas | `ezdxf audit` | Klaidos / pataisos | DIMENSION | blogų matmenų | HATCH (SOLID / raštai) | LINE / LWPOLYLINE / TEXT | „?“ tekstuose |
|---|---|---|---|---|---|---|---|---|---|
| seimos-100 | 0.91 MB | 79 ms | No errors found. | 0 / 0 | 257 | 0 | 43 / 114 | 667 / 720 / 345 | 0 |
| kubas-160 | 1.04 MB | 118 ms | No errors found. | 0 / 0 | 298 | 0 | 54 / 124 | 746 / 858 / 400 | 0 |
| mansarda-130 | 1.04 MB | 132 ms | No errors found. | 0 / 0 | 273 | 0 | 48 / 133 | 993 / 844 / 409 | 0 |
| l-150 | 1.39 MB | 44 ms | No errors found. | 0 / 0 | 298 | 0 | 56 / 125 | 2978 / 827 / 365 | 0 |
| atriumas-170 | 1.14 MB | 92 ms | No errors found. | 0 / 0 | 324 | 0 | 64 / 121 | 972 / 873 / 376 | 0 |
| seimos-100+karkasas | 0.92 MB | 45 ms | No errors found. | 0 / 0 | 268 | 0 | 31 / 117 | 527 / 737 / 362 | 0 |

DIMSTYLE lentelė: Standard, NAMAS_100, NAMAS_10; DIMLFAC naudojamuose stiliuose: 10.
„Blogų matmenų“ stulpelis: DIMENSION, kurio `get_measurement() × DIMLFAC` (suapvalinta iki mm) nesutampa su bloko tekstu – t. y. CAD išmatuotų ne tą skaičių, kurį rodo brėžinys.

## Pastabos

- Matmenų grandinės (`chain()` drawings.js) paverstos DIMENSION; aukščio žymės, pasvirę (įstrižų sienų) matmenys ir išklotinių vietiniai matmenys lieka linijomis + tekstu.
- Raštų HATCH apibrėžimo linijos įrašytos faile (nereikia acad.pat), žingsnis – popieriaus mm × M/10. Izoliacija perduodama kryžminiu ANSI37 (ne zigzagu); grunto, žvyro, taškų ir tinko raštai DXF neperduodami (lieka kontūrai).
- Simboliai, kurių nėra cp1257 (⌀, Ψ, ≈, ≤), keičiami į %%c, psi, ~, <=.

**Rezultatas: 0 klaidų visuose failuose.**
