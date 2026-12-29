/* Pravila igre, ista za preglednik i poslužitelj. Ekipa 0 = djeca, 1 = roditelji. */
(function (R) {
  const STAJE = [4, 8, 12, 16], KRAJNJI = 16, CILJ = 17;
  const IGRE = ['streljana', 'cekic', 'memorija', 'ogledala', 'autici', 'procjena'];

  const nova = (brojKartica, rnd) => {
    const spil = [...Array(brojKartica).keys()];
    for (let i = spil.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [spil[i], spil[j]] = [spil[j], spil[i]]; }
    return { na: 0, poz: [0, 0], faza: 'vuci', spil, br: 0, brI: 0, karta: null, k: 0, izazov: null, zadnja: null, pobjednik: null };
  };

  /* sjeme: svi mobiteli iz njega slože isti, svaki put novi raspored */
  const noviIzazov = (P, rnd) => {
    const moguce = IGRE.filter(x => x !== P.zadnja);
    P.zadnja = moguce[Math.floor(rnd() * moguce.length)];
    P.brI = (P.brI || 0) + 1;
    Object.assign(P, { faza: 'izazov', karta: null, izazov: { igra: P.zadnja, sjeme: Math.floor(rnd() * 1e9) } });
  };

  const krajReda = (P, rnd) => {
    Object.assign(P, { na: 1 - P.na, faza: 'vuci', karta: null, izazov: null });
    if (P.poz[P.na] === KRAJNJI) noviIzazov(P, rnd);
  };

  const vuci = P => {
    if (P.faza !== 'vuci') return false;
    Object.assign(P, { karta: P.spil[P.br++ % P.spil.length], k: 0, faza: 'pitanje' });
    return true;
  };

  const odgovor = (P, tocno, rnd) => {
    if (P.faza !== 'pitanje') return false;
    if (!tocno) { krajReda(P, rnd); return true; }
    P.poz[P.na]++; P.k++;
    if (STAJE.includes(P.poz[P.na])) noviIzazov(P, rnd);
    else if (P.k === 3) krajReda(P, rnd);
    return true;
  };

  /* bodovi = [[djeca], [roditelji]], veći je bolji; računa se prosjek ekipe */
  const rezultat = (P, bodovi, rnd) => {
    const valja = a => Array.isArray(a) && a.length > 0 && a.every(x => Number.isFinite(x) && x >= 0);
    if (P.faza !== 'izazov' || !Array.isArray(bodovi) || !valja(bodovi[0]) || !valja(bodovi[1])) return null;
    const [a, b] = bodovi.map(x => x.reduce((s, v) => s + v, 0) / x.length);
    if (a === b) { noviIzazov(P, rnd); return { pobjednik: null }; }
    const e = a > b ? 0 : 1;
    if (P.poz[e] === KRAJNJI) { P.poz[e] = CILJ; Object.assign(P, { faza: 'kraj', pobjednik: e, izazov: null }); return { pobjednik: e }; }
    P.poz[e] = Math.min(P.poz[e] + 2, STAJE.find(s => s > P.poz[e]));
    if (STAJE.includes(P.poz[e])) noviIzazov(P, rnd); else krajReda(P, rnd);
    return { pobjednik: e };
  };

  Object.assign(R, { STAJE, KRAJNJI, CILJ, IGRE, nova, vuci, odgovor, rezultat });
})(typeof module === 'object' ? module.exports : (window.PRAVILA = {}));

/* ulog: što ekipa radi ako izgubi; [djeca, roditelji] */
(function (R) {
  R.ULOZI = [
    ['Pranje suđa tjedan dana', 'Iznošenje smeća tjedan dana', 'Pospremanje sobe 5 dana bez opomene', 'Postavljanje stola tjedan dana', 'Usisavanje cijelog stana', 'Doručak za roditelje', 'Slaganje opranog veša', 'Kafa za tatu 5 jutara', 'Jedna večer bez mobitela'],
    ['Pizza za večeru dva puta', 'Palačinke za vikend', 'Filmska večer po izboru djece', 'Izlet po izboru djece', 'Tjedan bez jednog kućnog posla za djecu', 'Sladoled za sve', 'Sat duže budni za vikend', 'Kino', 'Ples uz pjesmu koju biraju djeca']
  ];
})(typeof module === 'object' ? module.exports : window.PRAVILA);
