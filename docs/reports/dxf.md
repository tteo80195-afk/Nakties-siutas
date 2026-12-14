# DXF eksportas – ezdxf auditas (CED-31)

Sugeneruota: 2026-12-14 00:27 · `node tests/dxf-audit.js`

Formatas: AutoCAD 2000 (AC1015) ASCII, vienetai cm ($INSUNITS 5), koduotė ANSI_1257. Matmenų grandinės – DIMENSION (pasuktas tiesinis) su savo DIMSTYLE
(`NAMAS_100` planams/fasadams/pjūviams, `NAMAS_10` mazgams 1:10; DIMLFAC 10 → CAD rodo mm, DIMSCALE = M/10, įstrižos žymės DIMTSZ).
Kiekvienas DIMENSION turi anoniminį bloką *Dn su atvaizdu, todėl brėžinys atrodo taip pat ir be perpiešimo. Užpildai – HATCH: sienų užpildas SOLID, medžiagų raštai ANSI31/ANSI37 sluoksnyje RASTAI.

| Šablonas | Dydis | Generavimas | `ezdxf audit` | Klaidos / pataisos | DIMENSION | blogų matmenų | HATCH (SOLID / raštai) | LINE / LWPOLYLINE / TEXT | „?“ tekstuose |
|---|---|---|---|---|---|---|---|---|---|
| seimos-100 | 0.92 MB | 128 ms | No errors found. | 0 / 0 | 257 | 0 | 43 / 114 | 667 / 750 / 345 | 0 |
| kubas-160 | 1.05 MB | 110 ms | No errors found. | 0 / 0 | 298 | 0 | 54 / 124 | 746 / 912 / 400 | 0 |
| mansarda-130 | 1.05 MB | 159 ms | No errors found. | 0 / 0 | 273 | 0 | 48 / 133 | 993 / 864 / 409 | 0 |
| l-150 | 1.40 MB | 145 ms | No errors found. | 0 / 0 | 298 | 0 | 56 / 125 | 2978 / 875 / 365 | 0 |
| atriumas-170 | 1.15 MB | 81 ms | No errors found. | 0 / 0 | 324 | 0 | 64 / 121 | 972 / 948 / 376 | 0 |
| seimos-100+karkasas | 0.93 MB | 82 ms | No errors found. | 0 / 0 | 268 | 0 | 31 / 117 | 527 / 767 / 362 | 0 |

DIMSTYLE lentelė: Standard, NAMAS_100, NAMAS_10; DIMLFAC naudojamuose stiliuose: 10.
„Blogų matmenų“ stulpelis: DIMENSION, kurio `get_measurement() × DIMLFAC` (suapvalinta iki mm) nesutampa su bloko tekstu – t. y. CAD išmatuotų ne tą skaičių, kurį rodo brėžinys.

## Pastabos

- Matmenų grandinės (`chain()` drawings.js) paverstos DIMENSION; aukščio žymės, pasvirę (įstrižų sienų) matmenys ir išklotinių vietiniai matmenys lieka linijomis + tekstu.
- Raštų HATCH apibrėžimo linijos įrašytos faile (nereikia acad.pat), žingsnis – popieriaus mm × M/10. Izoliacija perduodama kryžminiu ANSI37 (ne zigzagu); grunto, žvyro, taškų ir tinko raštai DXF neperduodami (lieka kontūrai).
- Simboliai, kurių nėra cp1257 (⌀, Ψ, ≈, ≤), keičiami į %%c, psi, ~, <=.

**Rezultatas: 0 klaidų visuose failuose.**
