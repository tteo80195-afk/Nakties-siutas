import { skaiciuok } from '../statybininkas/skaiciuok.js'; import { normuRadiniai } from './taisykles.js';
export default (B) => { B.registruokIsvesti('normos', (m, D) => skaiciuok(m, D).normos); B.registruokPatikra((m, D) => normuRadiniai(skaiciuok(m, D).normos)); };
