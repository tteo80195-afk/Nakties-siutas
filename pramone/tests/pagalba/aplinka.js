// Bendra naršyklės testų aplinka: savas surinktas failas ir viena naršyklė testų failui
import { after, before } from 'node:test';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { surink } from '../../scripts/surink.mjs';
import { narsykle, puslapis } from '../../scripts/kadrai.mjs';
export function aplinka(vardas) {
  const A = { f: join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'dist', `testas-${vardas}.html`), T: null, b: null, puslapis: (o) => puslapis(A.b, { failas: A.f, ...o }) };
  before(async () => { await surink({ isvestis: A.f }); A.b = await narsykle(); const p = await A.puslapis(); A.T = await p.evaluate(() => PRAMONE.tipai()); await p.close(); });
  after(() => A.b?.close());
  return A;
}
