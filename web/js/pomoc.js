/* Interaktivni vodič i pravila sa slikama iz same igre. */
(function () {
const el = (t, tekst, klasa) => { const x = document.createElement(t); if (tekst !== undefined) x.textContent = tekst; if (klasa) x.className = klasa; return x; };
const gumb = (t, fn, klasa) => { const b = el('button', t, klasa); b.onclick = fn; return b; };
document.head.append(el('style', `
.pomoc{position:fixed;inset:0;z-index:28;overflow-y:auto;padding:16px;box-sizing:border-box;text-align:center;background:radial-gradient(circle at 50% 0,#3b1d6e,#0d0a24)}
.pomoc p{line-height:1.4}.pomoc h2,.pomoc h3{color:#ffd23f}
.pomoc .slika{width:100%;border-radius:18px;border:3px solid #ffd23f}
.pomoc .fig{width:64px;height:76px;margin:4px;border-radius:14px}
.mini{position:relative;height:300px;overflow:hidden;border-radius:18px;border:3px solid #ffd23f;background:#171040;margin:8px 0}
.mini b{position:absolute;font-size:40px}.prikaz{pointer-events:none}
.staza{display:grid;grid-template-columns:repeat(6,1fr);gap:5px}.staza span{background:#2d2466;border-radius:10px;padding:9px 0;font-size:15px}
.staza span.s{background:#ff5fc8}.staza span.tu{background:#3fd16a;font-size:22px}`));

const stranica = naslov => {
  const w = el('div', undefined, 'pomoc'), zaustavi = [];
  w.zatvori = () => { zaustavi.forEach(f => f()); w.remove(); };
  w.zaustavi = zaustavi;
  w.append(el('h2', naslov));
  document.body.append(w);
  return w;
};
const slikaTable = () => {
  let u = '';
  try { u = window.IGRA.slikaTable(); } catch (e) { /* bez 3D prikaza */ }
  if (!u) return el('p', '🎡');
  const i = el('img', undefined, 'slika'); i.src = u; i.alt = 'Tabla'; return i;
};
const figure = fn => {
  const d = el('div');
  Object.values(window.FIGURE.slike()).forEach(u => { if (!u) return; const i = el('img', undefined, 'fig'); i.src = u; i.alt = 'Figura'; if (fn) i.onclick = () => fn(i); d.append(i); });
  return d;
};
/* živa sličica štanda, zaustavljena nakon trenutka */
const PRIZOR = { streljana: 3500, cekic: 600, memorija: 2000, ogledala: 300, autici: 3200, procjena: 1500 };
const prikaz = (w, igra) => {
  const polje = el('div', undefined, 'mini prikaz');
  setTimeout(() => {
    if (!polje.isConnected) return;
    const stani = window.STANDOVI.pokreni(igra, 4242, polje, el('h2'), () => {});
    w.zaustavi.push(stani);
    setTimeout(stani, PRIZOR[igra]);
  }, 50);
  return polje;
};
const kartica = () => {
  const k = el('div', undefined, 'k'), sat = window.IGRA.sat();
  sat.osvjezi(42000);
  k.append(el('small', 'Pitanje 1/3'), sat, el('p', 'Koliko nogu ima pauk?'), gumb('6', () => {}, 'izbor'), gumb('8', () => {}, 'izbor'), gumb('10', () => {}, 'izbor'));
  return k;
};

const pravila = () => {
  const w = stranica('📖 Pravila');
  const dio = (naslov, tekst, ...slike) => w.append(el('h3', naslov), el('p', tekst), ...slike);
  dio('Cilj', 'Igraju Djeca protiv Roditelja. Pobjeđuje ekipa koja prva stigne do pehara.', slikaTable(), figure());
  dio('Pitanja', 'Ekipa koja nije na potezu vuče karticu. Ekipa na potezu na svom mobitelu bira jedan od tri odgovora, a igra sama sudi. Za pametologe: odgovor se može i upisati, pa ako ga igra ne prepozna, protivnici ga mogu priznati. Svaki tačan odgovor je jedno polje, najviše tri po potezu. Netačan odgovor predaje potez.', kartica());
  dio('Pješčani sat', 'Za svaki odgovor imate jednu minutu. Kad pijesak iscuri, odgovor se računa kao netačan.');
  dio('Štandovi', 'Na poljima 4, 8, 12 i 16 igraju obje ekipe. Gleda se prosjek ekipe, a pobjednik ide 2 polja. Na zadnjem štandu pobjednik osvaja igru. Od prvog rezultata ostali imaju 100 sekundi. Svaki štand igra se samo jednom.');
  Object.keys(window.STANDOVI).filter(x => x !== 'pokreni').forEach(x => { const s = window.STANDOVI[x]; dio(s.ikona + ' ' + s.ime, s.opis, prikaz(w, x)); });
  dio('Ulog', 'Prije početka svaka ekipa bira što će raditi ako izgubi.');
  ['Djeca', 'Roditelji'].forEach((ime, e) => w.append(el('p', ime + ': ' + window.PRAVILA.ULOZI[e].join(' · '))));
  dio('Botovi', 'Ako igraš sam, biraš ili upisuješ odgovor. Kad upis nije prepoznat, pošteno ga sam presudi.');
  w.append(gumb('✔ Zatvori', w.zatvori));
};

const vodic = () => {
  const w = stranica('🎓 Vodič'), tijelo = el('div');
  w.append(tijelo, gumb('✖ Izađi', w.zatvori));
  let korak = 0, polje = 0, sat = null;
  w.zaustavi.push(() => clearInterval(sat));
  const dalje = () => { clearInterval(sat); korak++; crtaj(); };
  const staza = () => {
    const d = el('div', undefined, 'staza');
    for (let i = 0; i < 18; i++) d.append(el('span', i === polje ? '🎢' : i === 17 ? '🏆' : i, i === polje ? 'tu' : [4, 8, 12, 16].includes(i) ? 's' : ''));
    return d;
  };
  const KORACI = [
    () => [el('p', 'Ovo je lunapark. Tvoja ekipa vozi se do pehara.'), slikaTable(), gumb('Dalje ▶', dalje)],
    () => [el('p', 'Dodirni figuru koja ti se sviđa.'), figure(dalje)],
    () => [el('p', 'Karticu izvlači ekipa koja nije na potezu. Izvuci je!'), gumb('🃏 Izvuci karticu', dalje)],
    () => {
      const s = window.IGRA.sat(), k = el('div', undefined, 'k'), kraj = Date.now() + 60000;
      s.osvjezi(60000); sat = setInterval(() => s.osvjezi(kraj - Date.now()), 250);
      const krivo = () => { k.append(el('p', 'Probaj još jednom 🙂')); };
      k.append(s, el('p', 'Koliko nogu ima pauk?'), gumb('6', krivo, 'izbor'), gumb('8', dalje, 'izbor'), gumb('10', krivo, 'izbor'));
      return [el('p', 'Sat mjeri jednu minutu. Odaberi odgovor!'), k];
    },
    () => {
      const prvi = polje < 4;
      return [el('p', prvi ? 'Svaki tačan odgovor je jedno polje. Dodirni gumb dok ne stigneš do ružičastog.' : 'Stigli ste na štand!'), staza(),
        prvi ? gumb('✅ Tačan odgovor', () => { polje++; crtaj(); }) : gumb('🎪 Na štand ▶', dalje)];
    },
    () => {
      const p = el('div', undefined, 'mini'), br = el('h3', 'Pogođeno: 0 od 3');
      let n = 0;
      [[12, 20], [65, 35], [35, 65]].forEach(([x, y]) => {
        const b = el('b', '🎈'); b.style.left = x + '%'; b.style.top = y + '%';
        b.onpointerdown = () => { b.remove(); n++; br.textContent = 'Pogođeno: ' + n + ' od 3'; if (n === 3) setTimeout(dalje, 500); };
        p.append(b);
      });
      return [el('p', 'Na štandu igraju svi. Pukni tri balona.'), br, p];
    },
    () => { polje = 6; return [el('p', 'Bolji prosjek ekipe donosi 2 polja. 🎉'), staza(), gumb('Dalje ▶', dalje)]; },
    () => [el('p', 'Prije prave igre svaka ekipa bira ulog. Spremni ste!'), gumb('✔ Krećemo', w.zatvori)]
  ];
  const crtaj = () => { tijelo.replaceChildren(el('small', 'Korak ' + (korak + 1) + ' od ' + KORACI.length), ...KORACI[korak]()); };
  crtaj();
};

window.POMOC = { pravila, vodic };
})();
