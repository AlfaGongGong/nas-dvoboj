/* svaki štand mora sam doći do kraja i vratiti broj, i bez ijednog dodira */
const assert = require('assert');
const S = require('../web/js/standovi.js');
const R = require('../web/js/pravila.js');
const el = () => ({ style: {}, append() {}, replaceChildren() {}, remove() {}, getBoundingClientRect: () => ({ left: 0, width: 100 }) });
R.IGRE.forEach(igra => {
  assert(S[igra] && S[igra].ime && S[igra].opis && S[igra].igraj, 'nema štanda ' + igra);
  let sat = 0, br = 0, rezultat;
  const red = [];
  const po = (ms, f) => { red.push({ kad: sat + ms, f, id: ++br }); return br; };
  const env = { el, sada: () => sat, po, stani: id => { const i = red.findIndex(x => x.id === id); if (i >= 0) red.splice(i, 1); }, okvir: f => po(16, f) };
  S.pokreni(igra, 12345, el(), el(), b => { rezultat = b; }, env);
  for (let n = 0; n < 100000 && rezultat === undefined && red.length; n++) {
    red.sort((a, b) => a.kad - b.kad || a.id - b.id);
    const x = red.shift(); sat = x.kad; x.f();
  }
  assert(Number.isFinite(rezultat) && rezultat >= 0, 'štand ne završava: ' + igra);
});
console.log('standovi OK');
