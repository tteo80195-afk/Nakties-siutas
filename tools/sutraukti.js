/* P (e1230): didelių duomenų lentelių sutraukimas skelbimo rinkiniui (tools/surinkti.js). Vienodos sandaros įrašai laikomi stulpeliais, pasikartojančios
   reikšmės – žodyne, bendra tekstų pradžia (nuorodos) – vieną kartą. Tai įprastas JSON, o naršyklėje atstatomas lygiai tas pats objektas (patikrinama čia pat).
   Šaltiniai app/ nekeičiami. pack(v) → JSON reikšmė; UNPACK – atstatymo funkcijos tekstas. */
const UNPACK = `function(P){function V(c,n){var i,o;if(c.c!==undefined){for(o=[],i=0;i<n;i++)o.push(C(c.c));return o}if(c.d){for(o=[],i=0;i<n;i++)o.push(C(c.d[c.i[i]]));return o}if(c.p){for(o=[],i=0;i<n;i++)o.push(c.p+c.s[i]);return o}if(c.t)return U(c.t);return c.v}
function C(x){return x&&typeof x==="object"?JSON.parse(JSON.stringify(x)):x}
function U(t){var o=new Array(t.n);t.g.forEach(function(g){var n=g.r?g.r.length:t.n,cs=g.c.map(function(c){return V(c,n)});for(var i=0;i<n;i++){var x=g.k?{}:[];for(var j=0;j<cs.length;j++)if(g.k)x[g.k[j]]=cs[j][i];else x.push(cs[j][i]);o[g.r?g.r[i]:i]=x}});return o}return U(P)}`;
const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
function col(vals) {
  const js = vals.map((v) => JSON.stringify(v)), uniq = [...new Set(js)];
  if (uniq.length === 1) return { c: vals[0] };
  const kand = [{ v: vals }];
  if (uniq.length < vals.length * 0.7) { const ix = new Map(uniq.map((u, i) => [u, i])); kand.push({ d: uniq.map((u) => JSON.parse(u)), i: js.map((x) => ix.get(x)) }); }
  if (vals.length > 3 && vals.every(isObj)) kand.push({ t: table(vals) });
  if (vals.every((v) => typeof v === 'string')) { let p = vals[0]; for (const v of vals) { while (!v.startsWith(p)) p = p.slice(0, -1); if (!p) break; } if (p.length > 3) kand.push({ p, s: vals.map((v) => v.slice(p.length)) }); }
  return kand.map((k) => [JSON.stringify(k).length, k]).sort((a, b) => a[0] - b[0])[0][1];
}
function table(rows) {
  const G = new Map();
  rows.forEach((r, i) => { const arr = Array.isArray(r), k = arr ? 'A' + r.length : JSON.stringify(Object.keys(r)); if (!G.has(k)) G.set(k, { k: arr ? null : Object.keys(r), n: arr ? r.length : 0, r: [], v: [] }); const g = G.get(k); g.r.push(i); g.v.push(r); });
  const g = [...G.values()].map((x) => { const o = { c: (x.k || Array.from({ length: x.n }, (_, i) => i)).map((k) => col(x.v.map((r) => r[k]))) }; if (x.k) o.k = x.k; if (G.size > 1) o.r = x.r; return o; });
  return { n: rows.length, g };
}
/** JS kodo tekstas, kurį įvykdžius gaunamas lygiai toks pats masyvas kaip rows. */
function kodas(rows) {
  const t = JSON.stringify(table(rows)), back = (0, eval)('(' + UNPACK + ')')(JSON.parse(t));
  if (JSON.stringify(back) !== JSON.stringify(rows)) throw new Error('sutraukti: atstatyti duomenys nesutampa');
  return `(window.__nkU||(window.__nkU=${UNPACK}))(JSON.parse(${JSON.stringify(t).replace(/\u2028|\u2029/g, (c) => '\\u' + c.charCodeAt(0).toString(16))}))`;
}
module.exports = { kodas, table, UNPACK };
