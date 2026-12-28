import * as V from './mini.js';
import { SISTEMOS } from '../../../fasadai/sistemos.js';
const q = new URLSearchParams(location.search), ids = (q.get('s') || Object.keys(SISTEMOS).join()).split(','), T = V.THREE;
const zeme = new T.Mesh(new T.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), V.M('plokstes-lauko')); zeme.receiveShadow = true; V.scena.add(zeme); V.scena.background = new T.Color(q.get('l') === 'vakaras' ? '#26304a' : '#a9c4dc');
const K = new V.Kaupiklis(), st = +(q.get('st') || 5), W = 11, D = 8, zing = 17;
ids.forEach((id, n) => { const x0 = (n % st) * zing, z0 = -Math.floor(n / st) * 26, k = V.isorinis([[x0, z0], [x0 + W, z0], [x0 + W, z0 + D], [x0, z0 + D]]);
  for (let a = 0; a < 4; a++) { const h = a ? 3.6 : 4.2, z = a ? 4.2 + (a - 1) * 3.6 : 0; k.forEach((p, i) => V.fasadas(K, p, k[(i + 1) % 4], z, h, { sistema: id }, { i })); V.elementas(K, { pos: [x0 + W / 2, z0 + D / 2, z - 0.25], dydis: [W - 0.02, D - 0.02, 0.25], medz: 'gelzbetonis-C30' }); }
  V.elementas(K, { pos: [x0 + W / 2, z0 + D / 2, 14.75], dydis: [W, D, 0.25], medz: 'gelzbetonis-C30' }); });
K.baik(V.scena); const eil = Math.ceil(ids.length / st), plotis = (Math.min(st, ids.length) - 1) * zing + W; V.laikas(q.get('l') || 'diena', 60);
const c = (q.get('k') || '').split('_').map(Number); if (c.length >= 6) V.ziurek(c.slice(0, 3), c.slice(3, 6), c[6] || 40); else V.ziurek([plotis / 2 - 14, 10 + eil * 9, 62 + (st - 5) * 10], [plotis / 2, 6, -eil * 8], 46);
window.paruosta = V.piesk();
