import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { registruokMedziagas, sviesosMaisymas } from './masinos-vaizdas.js';

const medz = {}; registruokMedziagas({ registruokMedziaga: (k, v) => { medz[k] = v; } });
test('šviesos dėmės: tiesiai į ekraną (telefone) neperdega, į tarpinį vaizdą – sudėtis', () => {
  for (const k of ['grindu-sviesa', 'lubu-sviesa', 'sienos-sviesa']) assert.equal(medz[k].onBeforeRender, sviesosMaisymas, k);
  const m = new THREE.MeshStandardMaterial({ transparent: true }); m.onBeforeRender = sviesosMaisymas;
  m.onBeforeRender({ getRenderTarget: () => null }); assert.deepEqual([m.blending, m.blendSrc, m.blendDst], [THREE.CustomBlending, THREE.OneMinusDstColorFactor, THREE.OneFactor]);
  for (const g of [0, 0.3, 0.6, 1]) for (const d of [0.2, 0.7, 1]) { let r = g; for (let i = 0; i < 6; i++) r = d * (1 - r) + r; assert.ok(r <= 1 + 1e-9 && r >= g); }   // šešios persidengiančios dėmės
  m.onBeforeRender({ getRenderTarget: () => ({}) }); assert.equal(m.blending, THREE.AdditiveBlending);
});
