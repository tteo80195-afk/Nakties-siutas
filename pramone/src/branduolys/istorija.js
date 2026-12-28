// Atšaukti ir grąžinti. Būsenos – nekeičiami JSON momentai; to paties lauko tempimas sujungiamas į vieną žingsnį.
export function istorija(pradine, { riba = 100, dabar = () => Date.now() } = {}) {
  let praeitis = [], ateitis = [], esama = JSON.stringify(pradine), zyma = null, laikas = 0;
  return {
    irasyk(busena, z = null) {
      const s = JSON.stringify(busena);
      if (s === esama) return false;
      const jungti = z && z === zyma && dabar() - laikas < 900;
      if (!jungti) { praeitis.push(esama); if (praeitis.length > riba) praeitis.shift(); }
      esama = s; ateitis = []; zyma = z; laikas = dabar();
      return true;
    },
    /** paskutinis žingsnis nepavyko: lieka `gera` būsena, pėdsako istorijoje nelieka */
    atmesk(gera) { esama = JSON.stringify(gera); zyma = null; if (praeitis.at(-1) === esama) praeitis.pop(); },
    atsaukti() { if (!praeitis.length) return null; ateitis.push(esama); esama = praeitis.pop(); zyma = null; return JSON.parse(esama); },
    grazinti() { if (!ateitis.length) return null; praeitis.push(esama); esama = ateitis.pop(); zyma = null; return JSON.parse(esama); },
    get galiAtsaukti() { return praeitis.length > 0; },
    get galiGrazinti() { return ateitis.length > 0; },
  };
}
