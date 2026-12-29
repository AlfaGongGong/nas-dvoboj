/* Izbornik po uzoru na Ne budi tatu. IGRA daje index.html. */
(function () {
const el = (t, tekst, klasa) => { const x = document.createElement(t); if (tekst) x.textContent = tekst; if (klasa) x.className = klasa; return x; };
document.head.append(el('style', `
#meni-gumb{position:fixed;top:8px;right:8px;z-index:6;margin:0;padding:9px 14px;background:#ff5fc8;color:#fff;border:3px solid #fff4d6}
body.uvod #meni-gumb{visibility:hidden}
#meni{position:fixed;inset:0;z-index:20;background:#0b0824aa;display:none;justify-content:flex-end;align-items:flex-start;padding:10px;box-sizing:border-box}
#meni.da{display:flex}
#meni>div{display:flex;flex-direction:column;gap:8px;width:270px;max-width:100%;max-height:100%;overflow-y:auto;box-sizing:border-box;padding:12px;background:#1d1a4a;border:3px solid #ffd23f;border-radius:22px}
#meni>div>button{position:static!important;width:100%;max-width:100%;flex-shrink:0;margin:0;text-align:left;background:#ffd23f;color:#201040}
#meni>div>button:disabled{opacity:.45}
#meni .glazba::after{content:' Glazba'}
.list{position:fixed;inset:0;z-index:25;background:#0d0a24f5;overflow-y:auto;padding:20px 16px;box-sizing:border-box;text-align:center}
.list p{text-align:left;line-height:1.4}`));
const meni = el('div'), popis = el('div'), gumb = el('button', '☰ Meni');
meni.id = 'meni'; gumb.id = 'meni-gumb'; meni.append(popis); document.body.append(gumb, meni);
const glazba = document.querySelector('#tabla button:not(.natrag)');
if (glazba) glazba.className = 'glazba';

const list = (naslov, ...djeca) => {
  const w = el('div', '', 'list'), x = el('button', '✔ Zatvori');
  x.onclick = () => w.remove();
  w.append(el('h2', naslov), ...djeca, x); document.body.append(w); return w;
};
const PRAVILA_TEKST = [
  'Dvije ekipe: Djeca i Roditelji. Cilj je prvi stići do pehara.',
  'Ekipa koja nije na potezu vuče karticu, čita pitanje i sudi: Tačno ili Netačno. Svaki tačan odgovor je jedno polje, najviše tri po potezu.',
  'Kod šatora je izazov: igraju obje ekipe, gleda se prosjek, a pobjednik ide 2 polja.',
  'Na krajnjem izazovu pobjednik odmah osvaja igru.',
  'Prije početka svaka ekipa bira svoj ulog. Tko izgubi, radi ga.',
  'Protiv botova: sam vučeš karticu, odgovoriš, otkriješ odgovor i pošteno označiš.'
];
const vitrina = () => {
  const red = el('p', 'Brojim…');
  list('🏆 Vitrina pobjeda', red);
  fetch('/api/vitrina', { cache: 'no-store' }).then(r => { if (!r.ok) throw 0; return r.json(); })
    .then(v => { red.textContent = 'Djeca: ' + (v[0] || 0) + '   •   Roditelji: ' + (v[1] || 0); red.style.textAlign = 'center'; })
    .catch(() => { red.textContent = 'Vitrina sada nije dostupna.'; });
};
const brzo = () => { try { return localStorage.getItem('pd-brzo') === '1'; } catch (e) { return false; } };
const stavka = (tekst, fn, moze) => { const b = el('button', tekst); b.disabled = moze === false; b.onclick = () => { meni.classList.remove('da'); fn(); }; return b; };
gumb.onclick = () => {
  const I = window.IGRA, S = I.stanje(), glavni = !!S && S.domacin === S.ja, d = [];
  if (S && I.kljuc) d.push(stavka('📨 Pozovi', I.pozovi));
  d.push(stavka('❓ Kako se igra', () => list('Kako se igra', ...PRAVILA_TEKST.map(t => el('p', t)))));
  if (glazba) d.push(glazba);
  d.push(stavka('🎬 Pogledaj uvod', () => location.reload()));
  if (S) d.push(stavka(S.botovi === null ? '🤖 Igraj protiv botova' : '👪 Isključi botove', () => I.salji({ t: 'botovi', da: S.botovi === null }), glavni));
  d.push(stavka('⏩ Botovi: ' + (brzo() ? 'brzo' : 'normalno'), () => { try { localStorage.setItem('pd-brzo', brzo() ? '0' : '1'); } catch (e) {} }));
  d.push(stavka('🏆 Vitrina pobjeda', vitrina));
  if (S) d.push(stavka('🆕 Nova igra', () => { if (!S.P || confirm('Prekinuti ovu partiju i početi novu?')) I.salji({ t: 'nova' }); }, glavni));
  else if (I.kljuc) d.push(stavka('🌐 Nova soba', I.novaSoba));
  const v = el('small', 'Verzija ' + (window.VERZIJA || '?'));
  popis.replaceChildren(...d, v);
  meni.classList.add('da');
};
meni.onclick = e => { if (e.target === meni || e.target.classList.contains('glazba')) meni.classList.remove('da'); };

/* ekran se ne gasi dok je igra otvorena */
const budan = () => { if (navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').catch(() => {}); };
document.addEventListener('click', budan, { once: true });
document.addEventListener('visibilitychange', budan);
})();
