// STATYB logikos prijungimas prie branduolio (SANDARA v1.1). Be DOM ir three.
import { skaiciuok, tingiD } from './skaiciuok.js';
export { skaiciuok } from './skaiciuok.js';
export default (B) => {
  B.registruokIsvesti('kiekiai', (m, D) => skaiciuok(m, D).kiekiai);
  B.registruokIsvesti('konstrukcija', (m, D) => { tingiD(D, 'konstrukcija', () => skaiciuok(m, D).konstrukcija); });
  B.registruokIsvesti('inzinerija', (m, D) => skaiciuok(m, D).inzinerija);
  B.registruokPatikra((m, D) => skaiciuok(m, D).radiniai);
};
