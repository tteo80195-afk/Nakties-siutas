# DXF eksportas – ezdxf auditas (CED-31)

Sugeneruota: 2026-12-14 12:01 · `node tests/dxf-audit.js`

Formatas: AutoCAD 2000 (AC1015) ASCII, vienetai cm ($INSUNITS 5), koduotė ANSI_1257. Matmenų grandinės – DIMENSION (pasuktas tiesinis) su savo DIMSTYLE
(`NAMAS_100` planams/fasadams/pjūviams, `NAMAS_10` mazgams 1:10; DIMLFAC 10 → CAD rodo mm, DIMSCALE = M/10, įstrižos žymės DIMTSZ).
Kiekvienas DIMENSION turi anoniminį bloką *Dn su atvaizdu, todėl brėžinys atrodo taip pat ir be perpiešimo. Užpildai – HATCH: sienų užpildas SOLID, medžiagų raštai ANSI31/ANSI37 sluoksnyje RASTAI.

| Šablonas | Dydis | Generavimas | `ezdxf audit` | Klaidos / pataisos | DIMENSION | blogų matmenų | HATCH (SOLID / raštai) | LINE / LWPOLYLINE / TEXT | „?“ tekstuose |
|---|---|---|---|---|---|---|---|---|---|
| seimos-100 | 0.93 MB | 216 ms | No errors found. | 0 / 0 | 268 | 0 | 35 / 111 | 557 / 756 / 398 | 0 |
| kubas-160 | 1.20 MB | 128 ms | No errors found. | 0 / 0 | 359 | 0 | 50 / 130 | 729 / 969 / 482 | 0 |
| mansarda-130 | 1.11 MB | 176 ms | No errors found. | 0 / 0 | 303 | 0 | 43 / 130 | 927 / 873 / 468 | 0 |
| l-150 | 1.41 MB | 80 ms | No errors found. | 0 / 0 | 312 | 0 | 46 / 115 | 2837 / 871 / 427 | 0 |
| atriumas-170 | 1.17 MB | 278 ms | No errors found. | 0 / 0 | 342 | 0 | 53 / 109 | 819 / 940 / 441 | 0 |
| seimos-100+karkasas | 0.96 MB | 37 ms | No errors found. | 0 / 0 | 280 | 0 | 31 / 121 | 492 / 782 / 417 | 0 |

DIMSTYLE lentelė: Standard, NAMAS_100, NAMAS_10; DIMLFAC naudojamuose stiliuose: 10.
„Blogų matmenų“ stulpelis: DIMENSION, kurio `get_measurement() × DIMLFAC` (suapvalinta iki mm) nesutampa su bloko tekstu – t. y. CAD išmatuotų ne tą skaičių, kurį rodo brėžinys.

## Pastabos

- Matmenų grandinės (`chain()` drawings.js) paverstos DIMENSION; aukščio žymės, pasvirę (įstrižų sienų) matmenys ir išklotinių vietiniai matmenys lieka linijomis + tekstu.
- Raštų HATCH apibrėžimo linijos įrašytos faile (nereikia acad.pat), žingsnis – popieriaus mm × M/10. Izoliacija perduodama kryžminiu ANSI37 (ne zigzagu); grunto, žvyro, taškų ir tinko raštai DXF neperduodami (lieka kontūrai).
- Simboliai, kurių nėra cp1257 (⌀, Ψ, ≈, ≤), keičiami į %%c, psi, ~, <=.

**Rezultatas: 0 klaidų visuose failuose.**
