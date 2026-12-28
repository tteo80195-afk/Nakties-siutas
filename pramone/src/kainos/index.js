import { skaiciuok } from '../statybininkas/skaiciuok.js';
export default (B) => {
  B.registruokIsvesti('kaina', (m, D) => skaiciuok(m, D).kaina);
  B.registruokIsvesti('trukme', (m, D) => skaiciuok(m, D).trukme);
};
