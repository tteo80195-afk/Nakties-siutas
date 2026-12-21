# Grafika ir kadrų dažnis (tests/p-fps.js)

Matuota programiniame WebGL (SwiftShader, be vaizdo plokštės) – skaičiai rodo lygių santykį, ne tikrą nešiojamo kompiuterio FPS. Tikram matavimui: „Vaizdai“ → „Rodyti kadrų dažnį (FPS)“.

| Lygis | FPS einant | Piešimo kvietimai | Trikampiai |
|---|---|---|---|
| Žema | 3.3 | 287 | 97248 |
| Vidutinė | 1.6 | 330 | 135248 |
| Aukšta | 1.8 | 330 | 135248 |

Automatinis mažinimas (dirbtinai lėtas kadras 30 ms): high → med → low per 7.2 s.

LOD iš toli: Žema nepiešia 30 iš 229 daiktų.
