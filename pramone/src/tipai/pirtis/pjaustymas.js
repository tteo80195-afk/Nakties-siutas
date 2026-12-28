// Pjaustomas planas: medis iš mazgų. Lapas – patalpa { r, p (norimas plotas), mw, md, fw?, fd? }, mazgas – { x:[…] } arba { y:[…] }.
// gylis(m, W) – mažiausias gylis, kai plotis W; plotis(m, D) – atvirkščiai. Kaimynystė garantuota medžio sandara.
const MAX = 1e6;
export const lapas = (r, p, mw, md, kt = {}) => ({ r, p, mw, md, ...kt });
export const eile = (...x) => ({ x: x.flat().filter(Boolean) });
export const stulpelis = (...y) => ({ y: y.flat().filter(Boolean) });
const minW = (m) => m._w ?? (m._w = m.r ? m.fw || m.mw : m.x ? m.x.reduce((s, q) => s + minW(q), 0) : Math.max(...m.y.map(minW)));   // _w, _d – atmintis: mazgai po sukūrimo nekeičiami
const minD = (m) => m._d ?? (m._d = m.r ? m.fd || m.md : m.y ? m.y.reduce((s, q) => s + minD(q), 0) : Math.max(...m.x.map(minD)));
export { minW, minD };
// Atmintis pagal mazgą: dvejetainė paieška tų pačių pločių klausia daug kartų
const atm = (vardas, fn) => (m, v) => { if (m.r) return fn(m, v); const k = Math.round(v * 1e5), M = m[vardas] || (m[vardas] = new Map()); let r = M.get(k); if (r === undefined) M.set(k, (r = fn(m, v))); return r; };
export const gylis = atm('_g', skGylis), plotis = atm('_p', skPlotis);
function skGylis(m, W) {
  if (W < minW(m) - 1e-6) return MAX;
  if (m.r) return m.fd || Math.max(m.md, m.p / W);
  if (m.y) return m.y.reduce((s, q) => s + gylis(q, W), 0);
  let a = minD(m), b = a; while (plotis(m, b) > W + 1e-6) { b *= 1.6; if (b > 5000) return MAX; }
  for (let i = 0; i < 16 && b - a > 0.02; i++) { const c = (a + b) / 2; if (plotis(m, c) > W + 1e-6) a = c; else b = c; }
  return b;
}
function skPlotis(m, D) {
  if (D < minD(m) - 1e-6) return MAX;
  if (m.r) return m.fw || Math.max(m.mw, m.p / D);
  if (m.x) return m.x.reduce((s, q) => s + plotis(q, D), 0);
  let a = minW(m), b = a; while (gylis(m, b) > D + 1e-6) { b *= 1.6; if (b > 5000) return MAX; }
  for (let i = 0; i < 16 && b - a > 0.02; i++) { const c = (a + b) / 2; if (gylis(m, c) > D + 1e-6) a = c; else b = c; }
  return b;
}
const svoris = (m) => (m.sv ?? (m.r ? 1 : (m.x || m.y).reduce((s, q) => s + svoris(q), 0)));
const stand = (m, k) => (m.r ? !!m[k === 'x' ? 'fw' : 'fd'] : (m.x || m.y)[(k === 'x') === !!m.x ? 'every' : 'some']((q) => stand(q, k)));
const ap = (v) => Math.round(v * 20) / 20;
// Išdėlioja medį stačiakampyje; grąžina Map patalpa → [x0,y0,x1,y1]
export function isdestyk(m, x0, y0, x1, y1, isv = new Map()) {
  if (m.r) { isv.set(m.r, [x0, y0, x1, y1]); return isv; }
  // K po apvalinimo gali būti keliais cm mažesnis už mažiausią – tada skaičiuojama su mažiausiu (kitaip MAX ir 500 km siena)
  const X = !!m.x, V = m.x || m.y, L = X ? x1 - x0 : y1 - y0, K = X ? y1 - y0 : x1 - x0;
  const d = V.map((q) => (X ? plotis(q, Math.max(K, minD(q))) : gylis(q, Math.max(K, minW(q))))), liko = L - d.reduce((a, b) => a + b, 0);
  const sv = V.map((q) => (stand(q, X ? 'x' : 'y') ? 0 : svoris(q))), S = sv.reduce((a, b) => a + b, 0);
  let t = X ? x0 : y0;
  V.forEach((q, i) => {
    const e = i === V.length - 1 ? (X ? x1 : y1) : ap(t + d[i] + (S > 0 ? (liko * sv[i]) / S : liko / V.length));
    if (X) isdestyk(q, t, y0, e, y1, isv); else isdestyk(q, x0, t, x1, e, isv); t = e;
  });
  return isv;
}
