const assert = require('assert');
const R = require('../web/js/pravila.js');
const K = require('../server/kartice.json');
assert.strictEqual(K.length, 150);
assert(K.every(k => k.length === 2 && k.every(e => e.length === 3 && e.every(p => p[0] && p[1]))));

let P = R.nova(150, Math.random);
R.vuci(P); [1, 2, 3].forEach(() => R.odgovor(P, true, Math.random));
assert.deepStrictEqual([P.poz[0], P.na, P.faza], [3, 1, 'vuci']);
R.vuci(P); R.odgovor(P, false, Math.random);
R.vuci(P); R.odgovor(P, true, Math.random);
assert.deepStrictEqual([P.poz[0], P.faza], [4, 'izazov']);
R.rezultat(P, [[5], [1]], Math.random);
assert.deepStrictEqual([P.poz[0], P.na], [6, 1]);

for (let g = 0; g < 500; g++) {
  P = R.nova(150, Math.random);
  let n = 0;
  while (P.faza !== 'kraj' && n++ < 5000) {
    if (P.faza === 'vuci') assert(R.vuci(P));
    else if (P.faza === 'pitanje') assert(R.odgovor(P, Math.random() < 0.6, Math.random));
    else assert(R.rezultat(P, [[Math.random() * 9 | 0, 4], [Math.random() * 9 | 0]], Math.random));
    assert(P.poz.every(x => x >= 0 && x <= R.CILJ));
  }
  assert.strictEqual(P.faza, 'kraj');
  assert.strictEqual(P.poz[P.pobjednik], R.CILJ);
}
P = R.nova(150, Math.random);
assert.deepStrictEqual([P.br, P.brI], [0, 0]);
R.vuci(P); [1, 2, 3].forEach(() => R.odgovor(P, true, Math.random)); R.vuci(P); R.odgovor(P, false, Math.random); R.vuci(P); R.odgovor(P, true, Math.random);
assert.deepStrictEqual([P.br, P.brI], [3, 1]);
console.log('pravila OK');
