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

/* botovi: sam protiv računala do kraja */
const c2 = { rnd: Math.random, prisutni: new Set([6]), sada: 0 };
const b = ulaz(null, 'j').soba;
assert(!L.potez(b, 6, { t: 'botovi', da: true }, c2).greska);
assert.strictEqual(b.botovi, 0);
L.potez(b, 6, { t: 'ulog', i: 1 }, c2);
for (let g = 0; g < 50; g++) {
  L.potez(b, 6, { t: 'nova' }, c2);
  assert(!L.potez(b, 6, { t: 'kreni' }, c2).greska);
  for (let n = 0; n < 5000 && b.P.faza !== 'kraj'; n++) {
    c2.sada += 1000;
    if (b.P.faza === 'izazov') assert(!L.potez(b, 6, { t: 'bodovi', sjeme: b.P.izazov.sjeme, b: Math.random() * 30 | 0 }, c2).greska);
    else if (b.P.na === 0) { assert(L.potez(b, 6, { t: 'vuci' }, c2).greska); assert(!L.potez(b, 6, { t: 'bot' }, c2).greska); }
    else if (b.P.faza === 'vuci') assert(!L.potez(b, 6, { t: 'vuci' }, c2).greska);
    else { assert(L.pogled(b, 6, c2.prisutni).P.odgovor); assert(!L.potez(b, 6, { t: 'odgovor', k: b.P.k, tocno: Math.random() < 0.6 }, c2).greska); }
  }
  assert.strictEqual(b.P.faza, 'kraj');
}
console.log('botovi OK');

/* pješčani sat: prerano ne prolazi, nakon minute pitanje pada */
const s3 = ulaz(ulaz(null, 'j').soba, 'd').soba;
const u = sada => ({ rnd: Math.random, prisutni: new Set([4, 6]), sada });
L.potez(s3, 4, { t: 'ulog', i: 0 }, u(1000)); L.potez(s3, 6, { t: 'ulog', i: 1 }, u(1000));
assert(!L.potez(s3, 6, { t: 'kreni' }, u(1000)).greska);
assert(!L.potez(s3, 6, { t: 'vuci' }, u(1000)).greska);
assert.strictEqual(L.pogled(s3, 4, u(1000).prisutni, 1000).P.ostalo, 62800);
const isteklo = { t: 'isteklo', br: s3.P.br, k: 0 };
assert(L.potez(s3, 4, isteklo, u(50000)).greska);
assert(L.potez(s3, 6, { t: 'odgovor', k: 0, tocno: true }, u(70000)).greska);
assert(!L.potez(s3, 4, isteklo, u(67000)).greska);
assert.strictEqual(s3.P.na, 1);
assert(L.potez(s3, 4, isteklo, u(68000)).greska);
console.log('sat OK');

/* zapeli izazov: zatvara se tek nakon roka */
const s4 = ulaz(ulaz(null, 'j').soba, 'd').soba;
L.potez(s4, 4, { t: 'ulog', i: 0 }, u(0)); L.potez(s4, 6, { t: 'ulog', i: 1 }, u(0));
assert(!L.potez(s4, 6, { t: 'kreni' }, u(0)).greska);
Object.assign(s4.P, { faza: 'izazov', izazov: { igra: 'streljana', sjeme: 7 }, bodovi: {} });
assert.strictEqual(L.potez(s4, 4, { t: 'bodovi', sjeme: 7, b: 10 }, u(1000)).dogadjaj.vrsta, 'bodovi');
assert(L.potez(s4, 4, { t: 'zatvori', sjeme: 7 }, u(50000)).greska);
const z4 = L.potez(s4, 4, { t: 'zatvori', sjeme: 7 }, u(102000)).dogadjaj;
assert.strictEqual(z4.pobjednik, 0);
assert.strictEqual(z4.ploca.length, 2);
console.log('rok OK');
