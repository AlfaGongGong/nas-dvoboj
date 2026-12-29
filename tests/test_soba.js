const assert = require('assert');
const L = require('../server/soba.js');
const ctx = { rnd: Math.random, prisutni: new Set([4, 6]) };
const ulaz = (s, saz) => L.udji(s, {}, { kljucevi: { d: 4, j: 6 }, sazetak: saz, tajna: saz });
const s = ulaz(ulaz(null, 'j').soba, 'd').soba;
assert(L.potez(s, 6, { t: 'kreni' }, ctx).greska);
L.potez(s, 4, { t: 'ulog', i: 0 }, ctx); L.potez(s, 6, { t: 'ulog', i: 1 }, ctx);
assert(!L.potez(s, 6, { t: 'kreni' }, ctx).greska);
assert(L.potez(s, 4, { t: 'vuci' }, ctx).greska);
assert(!L.potez(s, 6, { t: 'vuci' }, ctx).greska);
assert.strictEqual(L.pogled(s, 4, ctx.prisutni).P.odgovor, undefined);
assert(L.pogled(s, 6, ctx.prisutni).P.odgovor);
for (let n = 0; n < 5000 && s.P.faza !== 'kraj'; n++) {
  const pita = s.P.na === 0 ? 6 : 4;
  if (s.P.faza === 'vuci') assert(!L.potez(s, pita, { t: 'vuci' }, ctx).greska);
  else if (s.P.faza === 'pitanje') assert(!L.potez(s, pita, { t: 'odgovor', k: s.P.k, tocno: Math.random() < 0.6 }, ctx).greska);
  else {
    const sjeme = s.P.izazov.sjeme;
    [4, 6].forEach(f => assert(!L.potez(s, f, { t: 'bodovi', sjeme, b: Math.random() * 100 | 0 }, ctx).greska));
  }
}
assert.strictEqual(s.P.faza, 'kraj');
console.log('soba OK');
