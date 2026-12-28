// Lenktų ir nuožulnių modelių tikroji forma brėžiniams. Elemento `dydis` yra tik gabaritas – iš jo nupiešta dėžė uždengtų planą ir pjūvį.
// Grąžina plokštumas [[x, y, z]…] elemento centro atžvilgiu arba null (tada piešiamas gabaritas). Be DOM ir three. Metrai.
const juosta = (a, b, za, zb) => a.map((_, i) => { const j = (i + 1) % a.length; return [[...a[i], za], [...a[j], za], [...b[j], zb], [...b[i], zb]]; });
const ratas = (R, n) => Array.from({ length: n }, (_, i) => [R * Math.cos((i / n) * 2 * Math.PI), R * Math.sin((i / n) * 2 * Math.PI)]);
const sukinys = (prof, n) => prof.slice(1).flatMap(([r, z], i) => juosta(ratas(prof[i][0], n), ratas(r, n), prof[i][1], z));
const lankas = (pr, x0, x1) => pr.slice(1).map((q, i) => [[x0, ...pr[i]], [x1, ...pr[i]], [x1, ...q], [x0, ...q]]);
const F = {
  'ateitis-oda': (e, v) => { const zn = Math.max(1, Math.ceil(v.k[0].length / 68)), K = v.k.map((k) => k.filter((_, i) => i % zn === 0)); return { st: 0.02, oda: true, p: K.slice(1).flatMap((k, i) => juosta(K[i], k, v.z[i], v.z[i + 1])) }; },
  'ateitis-kupolas': (e, v) => ({ st: 0.02, oda: true, p: sukinys([...Array.from({ length: v.eil + 1 }, (_, r) => { const f = (r / v.eil) * (Math.PI / 2) * 0.94; return [v.R * Math.cos(f), v.H * Math.sin(f)]; }), [0.02, v.H]], 48) }),
  'stogo-danga': (e, v) => ({ st: v.storis, p: v.asis.slice(1).map((b, i) => { const a = v.asis[i], s = v.storis; return [[a[0], v.y0, a[1] + s], [b[0], v.y0, b[1] + s], [b[0], v.y1, b[1] + s], [a[0], v.y1, a[1] + s]]; }) }),
  'stogo-sviesa': () => ({ st: 0, p: [] }), // stoglangių juostos guli stogo plokštumoje – jų plotas yra žiniaraštyje
  'p-stogas-dvislaitis': (e, v, w, d, h) => ({ st: 0.24, p: [...[-1, 1].map((s) => [[-w / 2, 0, h], [w / 2, 0, h], [w / 2, (s * d) / 2, 0], [-w / 2, (s * d) / 2, 0]]), ...[-1, 1].map((s) => [[s * (w / 2 - 0.4), -d / 2, 0], [s * (w / 2 - 0.4), d / 2, 0], [s * (w / 2 - 0.4), 0, h]])] }),
  'p-stogas-arkinis': (e, v, w, d, h) => { const R = (d * d) / 4 / (2 * h) + h / 2, A = Math.asin(Math.min(1, d / 2 / R)), pr = Array.from({ length: 17 }, (_, i) => { const f = -A + (2 * A * i) / 16; return [Math.sin(f) * R, h - R + Math.cos(f) * R]; }); return { st: 0.23, p: [...lankas(pr, -w / 2, w / 2), ...[-1, 1].map((s) => pr.map((q) => [s * (w / 2 - 0.55), ...q]))] }; },
  'p-stogas-sedlinis': (e, v, w, d, h) => ({ st: 0.22, p: Array.from({ length: v.sk }, (_, i) => { const a = -w / 2 + (w / v.sk) * i, b = a + w / v.sk, y = d / 2; return [[[a, -y, 0.28], [b, -y, h], [b, y, h], [a, y, 0.28]], [[b, -y, 0], [b, y, 0], [b, y, h], [b, -y, h]], ...[-y, y].map((q) => [[a, q, 0], [b, q, 0], [b, q, h], [a, q, 0.28]])]; }).flat() }),
  'p-stogas-kugis': (e, v, w, d, h) => ({ st: 0.22, p: sukinys([[w / 2, 0], [v.anga, h - 0.9], [v.anga, h - 0.1], [0.02, h]], 32) }),
  'p-kupolas': (e, v, w, d, h) => ({ st: 0.16, p: sukinys(Array.from({ length: 8 }, (_, i) => { const f = (i / 7) * (Math.PI / 2); return [Math.max(0.02, (w / 2) * Math.cos(f)), h * Math.sin(f)]; }), 32) }),
};
export function forma(e) { const f = F[e.modelis], v = e.meta?.vaizdui; if (!f || !v || !e.pos || !e.dydis) return null; try { return f(e, v, ...e.dydis); } catch { return null; } }
