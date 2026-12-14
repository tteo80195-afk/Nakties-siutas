/* Mažas JSON Schema (2020-12 poaibio) tikrintuvas be priklausomybių – data/materials/schema.json (E7).
   Palaiko: type (ir masyvą tipų), enum, const, pattern, minLength, minimum, maximum, exclusiveMinimum, required, properties,
   additionalProperties (false arba schema), items, minItems, maxItems, $ref (#/$defs/…), anyOf, oneOf.
   validate(schema, value) → klaidų masyvas ['kelias: aprašas', …] (tuščias – tinka). */
'use strict';
function typeOf(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (typeof v === 'number') return Number.isInteger(v) ? 'integer' : 'number';
  return typeof v;
}
function typeOk(t, v) {
  const a = typeOf(v);
  return t === a || (t === 'number' && a === 'integer');
}
function validate(root, value) {
  const errs = [];
  const resolve = (ref) => {
    if (!/^#\//.test(ref)) throw new Error('$ref palaikomas tik vidinis: ' + ref);
    return ref.slice(2).split('/').reduce((o, k) => o && o[k], root);
  };
  const walk = (s, v, at) => {
    if (s === true || s == null) return;
    if (s === false) { errs.push(at + ': neleidžiama'); return; }
    if (s.$ref) return walk(resolve(s.$ref), v, at);
    if (s.type != null) {
      const ts = Array.isArray(s.type) ? s.type : [s.type];
      if (!ts.some((t) => typeOk(t, v))) { errs.push(`${at}: tipas ${typeOf(v)} ≠ ${ts.join('|')}`); return; }
    }
    if (s.enum && !s.enum.some((e) => JSON.stringify(e) === JSON.stringify(v))) errs.push(`${at}: ${JSON.stringify(v)} ∉ {${s.enum.join(', ')}}`);
    if ('const' in s && JSON.stringify(s.const) !== JSON.stringify(v)) errs.push(`${at}: ≠ ${JSON.stringify(s.const)}`);
    if (typeof v === 'string') {
      if (s.pattern && !new RegExp(s.pattern).test(v)) errs.push(`${at}: „${v}“ neatitinka ${s.pattern}`);
      if (s.minLength != null && v.length < s.minLength) errs.push(`${at}: per trumpas`);
    }
    if (typeof v === 'number') {
      if (s.minimum != null && v < s.minimum) errs.push(`${at}: ${v} < ${s.minimum}`);
      if (s.maximum != null && v > s.maximum) errs.push(`${at}: ${v} > ${s.maximum}`);
      if (s.exclusiveMinimum != null && !(v > s.exclusiveMinimum)) errs.push(`${at}: ${v} ≤ ${s.exclusiveMinimum}`);
    }
    if (Array.isArray(v)) {
      if (s.minItems != null && v.length < s.minItems) errs.push(`${at}: elementų ${v.length} < ${s.minItems}`);
      if (s.maxItems != null && v.length > s.maxItems) errs.push(`${at}: elementų ${v.length} > ${s.maxItems}`);
      if (s.items) v.forEach((x, i) => walk(s.items, x, `${at}[${i}]`));
    }
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      for (const k of s.required || []) if (!(k in v)) errs.push(`${at}: trūksta „${k}“`);
      const P = s.properties || {};
      for (const k of Object.keys(v)) {
        if (P[k]) walk(P[k], v[k], at + '.' + k);
        else if (s.additionalProperties === false) errs.push(`${at}: nežinomas laukas „${k}“`);
        else if (s.additionalProperties && typeof s.additionalProperties === 'object') walk(s.additionalProperties, v[k], at + '.' + k);
      }
    }
    if (s.anyOf) {
      const ok = s.anyOf.some((x) => { const n = errs.length; walk(x, v, at); const good = errs.length === n; errs.length = n; return good; });
      if (!ok) errs.push(`${at}: netinka nė vienas anyOf variantas`);
    }
    if (s.oneOf) {
      const n0 = errs.length;
      const c = s.oneOf.filter((x) => { const n = errs.length; walk(x, v, at); const good = errs.length === n; errs.length = n; return good; }).length;
      errs.length = n0;
      if (c !== 1) errs.push(`${at}: oneOf tinka ${c} variantai (turi 1)`);
    }
  };
  walk(root, value, '$');
  return errs;
}
module.exports = { validate };
