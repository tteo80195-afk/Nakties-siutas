// Runner bandymas (failai su _ praleidžiami): 10 × 8 m ašimis, sienos 40 cm
const net = (10 - 0.4) * (8 - 0.4);
module.exports = { id: '_bandymas', title: 'Bandymas', checks: [
  { k: 'net', label: 'Grynasis plotas', v: net, unit: 'm²', get: 'A.naud', f: '(10 − 0,4)(8 − 0,4)' },
  { k: 'build', label: 'Statybinis plotas', v: 10.4 * 8.4, unit: 'm²', get: 'A.build', f: '(10 + 0,4)(8 + 0,4)' },
] };
