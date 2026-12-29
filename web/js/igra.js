(() => {
const mem = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const q = new URLSearchParams(location.search);
if (/^[0-9a-f]{32}$/.test(q.get('kljuc') || '')) { mem.set('pd-kljuc', q.get('kljuc')); q.delete('kljuc'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '')); }
const kljuc = mem.get('pd-kljuc'), E = document.getElementById('e'), SL = FIGURE.slike(), EKIPE = ['Djeca', 'Roditelji'];
const tabla = TABLA.napravi(document.getElementById('tabla'));
const uAplikaciji = !!(window.matchMedia && matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches);
let kod = q.get('soba') || (uAplikaciji ? mem.get('pd-zadnja') : null), ws, upis, stop = false, S = null, poruka = '', igram = false, botSat = null, otkriven = '', rokI = 0;
const moji = {};
const novo = (t, tekst, klasa) => { const x = document.createElement(t); if (tekst) x.textContent = tekst; if (klasa) x.className = klasa; return x; };
const gumb = (t, fn, k) => { const b = novo('button', t, k); b.onclick = fn; return b; };
const prikazi = (...d) => E.replaceChildren(...d.filter(Boolean));
const salji = m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
const slika = n => { const s = novo('img'); s.src = SL[n] || ''; s.alt = '🎢'; return s; };

function spoji() {
  stop = false; prikazi(novo('p', 'Spajam…')); mem.set('pd-zadnja', kod);
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/soba/' + kod);
  ws.onopen = () => { const t = mem.get('pd-soba-' + kod); salji(kljuc ? { t: 'udji', kljuc } : t ? { t: 'udji', tajna: t } : Object.assign({ t: 'udji' }, upis)); };
  ws.onmessage = e => {
    if (e.data === 'pong') return;
    const m = JSON.parse(e.data);
    if (m.t === 'usao') return mem.set('pd-soba-' + kod, m.tajna);
    if (m.t === 'greska') {
      if (S) return;
      stop = true; ws.close(); return prikazi(novo('p', m.poruka), gumb('Ponovno', pocetak));
    }
    const d = m.dogadjaj || {};
    if (d.vrsta === 'odgovor') poruka = d.tocno ? '✅ Tačno!' : '❌ Netačno' + (d.rjesenje ? '. Tačno je: ' + d.rjesenje : '');
    if (d.isteklo) poruka = '⌛ Vrijeme je isteklo!';
    if (d.vrsta === 'stand') poruka = d.pobjednik === null ? '🤝 Neriješeno, igra se ponovno' : '🎯 Štand su dobili: ' + EKIPE[d.pobjednik];
    if (d.vrsta === 'odgovor') tabla.zvuk(d.tocno ? 'tocno' : 'netocno');
    if (d.vrsta === 'stand') tabla.zvuk('stand');
    if (d.vrsta === 'stand' && d.bot !== null && d.bot !== undefined) poruka += ' (bot: ' + d.bot + ')';
    if (d.vrsta === 'stand' && d.ploca) ploca(d);
    if (d.vrsta === 'odgovor' && S && m.soba.P && m.soba.P.faza === 'kraj') konfeti();
    if (d.vrsta === 'kreni' || d.vrsta === 'nova') poruka = '';
    S = m.soba;
    rokI = S.P && S.P.rokI !== null && S.P.rokI !== undefined ? Date.now() + S.P.rokI : 0;
    const Q = S.P;
    rok = Q && Q.faza === 'pitanje' && Q.ostalo !== null ? Date.now() + Q.ostalo : 0;
    if (!Q || Q.faza !== 'pitanje' || otkriven !== Q.pitanje) stao = null;
    botPotez();
    if (!igram) crtaj();
  };
  ws.onclose = () => { if (!stop) { if (!igram) prikazi(novo('p', 'Veza je pukla…')); setTimeout(spoji, 2500); } };
}
setInterval(() => { if (ws && ws.readyState === 1) ws.send('ping'); }, 20000);

/* kad su botovi na potezu, uređaj ih pogurne; poslužitelj odlučuje */
function botPotez() {
  clearTimeout(botSat);
  const P = S && S.P;
  if (!P || S.botovi !== P.na || (P.faza !== 'vuci' && P.faza !== 'pitanje')) return;
  const cekaj = mem.get('pd-brzo') === '1' ? 900 : P.faza === 'vuci' ? 2200 : 4500;
  botSat = setTimeout(() => { salji({ t: 'bot' }); botSat = setTimeout(botPotez, 2500); }, cekaj);
}

function pozovi() {
  const url = location.origin + '/?soba=' + kod;
  if (navigator.share) navigator.share({ title: 'Porodični dvoboj', url }).catch(() => {});
  else navigator.clipboard.writeText(url).then(() => { poruka = 'Poveznica kopirana'; crtaj(); });
}

const igraKljuc = sjeme => 'pd-s-' + kod + '-' + sjeme;
function konfeti() {
  for (let i = 0; i < 70; i++) {
    const c = novo('span', '', 'konfeti');
    c.style.cssText = 'left:' + Math.random() * 100 + '%;background:hsl(' + Math.random() * 360 + ',90%,60%);animation-duration:' + (1.8 + Math.random() * 1.6) + 's;animation-delay:' + Math.random() * 0.6 + 's';
    document.body.append(c); setTimeout(() => c.remove(), 4200);
  }
}
/* tko je koliko osvojio na štandu */
function ploca(d) {
  const w = novo('div', '', 'ploca'), k = novo('div'), st = STANDOVI[d.igra];
  k.append(novo('h2', st.ikona + ' ' + st.ime));
  [0, 1].forEach(e => {
    k.append(novo('h3', EKIPE[e] + ': prosjek ' + Math.round(d.prosjek[e])));
    d.ploca.filter(x => x.ekipa === e).forEach(x => k.append(novo('p', x.ime + ': ' + (x.b === null ? 'nije odigrao' : x.b))));
  });
  k.append(novo('h2', d.pobjednik === null ? '🤝 Neriješeno' : '🏆 ' + EKIPE[d.pobjednik]), gumb('Dalje', () => w.remove()));
  w.append(k); document.body.append(w);
  if (d.pobjednik !== null) konfeti();
}

/* štand: igra se u vlastitom polju, a na kraju šalje rezultat */
function stand(igra, sjeme) {
  if (igram) return;
  igram = true;
  tabla.vidi(false);
  mem.set(igraKljuc(sjeme), '0');
  const st = STANDOVI[igra], polje = novo('div', '', 's-' + igra), broj = novo('h2'); polje.id = 'polje';
  prikazi(novo('p', st.ikona + ' ' + st.opis), broj, polje);
  let n = 3;
  const kreni = () => {
    if (n > 0) { broj.textContent = 'Spremi se… ' + n--; tabla.zvuk('skok'); return setTimeout(kreni, 800); }
    STANDOVI.pokreni(igra, sjeme, polje, broj, b => { igram = false; tabla.vidi(true); moji[sjeme] = b; mem.set(igraKljuc(sjeme), String(b)); poruka = 'Tvoj rezultat: ' + b; salji({ t: 'bodovi', sjeme, b }); crtaj(); });
  };
  kreni();
}

/* pješčani sat: jedna minuta po pitanju */
let rok = 0, stao = null, zadnjiSek = 0, javljeno = 0;
function pjescani() {
  const d = novo('div', '', 'sat');
  d.id = 'sat';
  d.innerHTML = '<svg width="30" height="44" viewBox="0 0 30 44"><path class="gore" fill="#f2b526"/><path class="dolje" fill="#f2b526"/><line class="mlaz" x1="15" y1="22" x2="15" y2="41" stroke="#f2b526" stroke-width="1.5"/><path d="M3 2H27M3 42H27M5 2C5 14 14 18 14 22S5 30 5 42M25 2C25 14 16 18 16 22S25 30 25 42" fill="none" stroke="#201040" stroke-width="2.5" stroke-linecap="round"/></svg><span></span>';
  d.osvjezi = ms => {
    const f = Math.max(0, Math.min(1, ms / 60000)), g = 21 - 16 * f, h = 41 - 15 * (1 - f);
    d.querySelector('.gore').setAttribute('d', f ? 'M' + (15 - 9 * f) + ' ' + g + 'H' + (15 + 9 * f) + 'L15 21Z' : '');
    d.querySelector('.dolje').setAttribute('d', 'M6 41H24L15 ' + h + 'Z');
    d.querySelector('.mlaz').style.display = f && stao === null ? '' : 'none';
    d.querySelector('span').textContent = ms > 0 ? Math.ceil(Math.min(ms, 60000) / 1000) + ' s' : 'Isteklo!';
    d.classList.toggle('hitno', ms <= 10000);
  };
  d.osvjezi(stao !== null ? stao : rok - Date.now());
  return d;
}
setInterval(() => {
  const P = S && S.P;
  if (P && P.faza === 'izazov' && rokI) {
    const o = rokI - Date.now(), e = document.getElementById('roki');
    if (e) e.textContent = 'Izazov se zatvara za ' + Math.max(0, Math.ceil(o / 1000)) + ' s';
    if (o < -300 && Date.now() - javljeno > 2000) { javljeno = Date.now(); salji({ t: 'zatvori', sjeme: P.izazov.sjeme }); }
  }
  if (!P || P.faza !== 'pitanje' || !rok || stao !== null) return;
  const o = rok - Date.now(), el = document.getElementById('sat'), sek = Math.ceil(o / 1000);
  if (el) el.osvjezi(o);
  if (sek !== zadnjiSek && sek > 0 && sek <= 10) { tabla.zvuk('skok'); if (navigator.vibrate) navigator.vibrate(60); }
  zadnjiSek = sek;
  if (o < -3300 && Date.now() - javljeno > 2000) { javljeno = Date.now(); salji({ t: 'isteklo', br: P.br, k: P.k }); }
}, 250);

function crtaj() {
  const P = S.P, ja = S.igraci.find(i => i.figura === S.ja), glavni = S.domacin === S.ja, d = [];
  tabla.mala(!!P && P.faza === 'pitanje');
  tabla.stanje({ poz: P ? P.poz : [0, 0], na: P ? P.na : 0, kraj: !!P && P.faza === 'kraj', igra: !!P,
    karte: P ? { faza: P.faza, br: P.br || 0, brI: P.brI || 0, na: P.na, sjeme: P.izazov ? P.izazov.sjeme : 0 } : null,
    figure: [0, 1].map(e => { const m = S.igraci.filter(i => i.ekipa === e), p = m.filter(i => i.prisutan), t = (p.length ? p : m).map(i => i.figura); return S.botovi === e ? (e ? 2 : 0) : t.includes(4) && t.includes(5) ? 45 : t.length ? t[0] : null; }) });
  [0, 1].forEach(e => {
    const red = novo('div', '', 'ljudi');
    red.append(novo('b', (P && P.na === e ? '👉 ' : '') + EKIPE[e] + ' '));
    if (S.botovi === e) red.append(novo('span', '🤖 Bot'));
    else S.igraci.filter(i => i.ekipa === e).forEach(i => { const s = novo('span'); s.append(slika(i.figura), novo('br'), (i.prisutan ? '' : '💤 ') + i.ime); red.append(s); });
    d.push(red);
  });
  if (!P || P.faza === 'kraj') {
    if (P) d.push(novo('h2', '🏆 Pobjednici: ' + EKIPE[P.pobjednik]), novo('div', EKIPE[1 - P.pobjednik] + ' rade: ' + PRAVILA.ULOZI[1 - P.pobjednik][S.ulog[1 - P.pobjednik]], 'k'));
    [0, 1].forEach(e => d.push(novo('p', 'Ulog (' + EKIPE[e] + '): ' + (S.ulog[e] === null ? 'još nije odabran' : PRAVILA.ULOZI[e][S.ulog[e]]))));
    if (!P) {
      const izbor = novo('select');
      izbor.append(new Option('Odaberi svoj ulog…', ''), ...PRAVILA.ULOZI[ja.ekipa].map((t, n) => new Option(t, n)));
      izbor.value = S.ulog[ja.ekipa] === null ? '' : S.ulog[ja.ekipa];
      izbor.onchange = () => { if (izbor.value !== '') salji({ t: 'ulog', i: +izbor.value }); };
      d.push(izbor, novo('br'), gumbTezina(), novo('br'));
      if (glavni) d.push(gumb(S.botovi === null ? '🤖 Igraj protiv botova' : '👪 Isključi botove', () => salji({ t: 'botovi', da: S.botovi === null })));
      if (kljuc) d.push(gumb('📨 Pozovi', pozovi));
    }
    d.push(gumb('🎓 Vodič', () => POMOC.vodic()), gumb('📖 Pravila', () => POMOC.pravila()), novo('br'));
    const spremni = [0, 1].every(e => S.ulog[e] !== null && (S.botovi === e || S.igraci.some(i => i.ekipa === e)));
    if (glavni && spremni) d.push(gumb(P ? 'Nova igra' : '▶ Kreni', () => salji({ t: P ? 'opet' : 'kreni' })));
    else d.push(novo('p', spremni ? 'Čeka se domaćin…' : 'Treba igrač i ulog u obje ekipe.'));
    return prikazi(...d);
  }
  const staze = d.splice(0);
  d.push(novo('p', poruka), novo('h3', 'Na potezu: ' + EKIPE[P.na]));
  const botRed = S.botovi === P.na, sam = S.botovi === 1 - P.na, pitam = !botRed && (sam || ja.ekipa !== P.na);
  if (P.faza === 'vuci') d.push(pitam ? gumb('🃏 Izvuci karticu', () => salji({ t: 'vuci' })) : novo('p', botRed ? '🤖 Bot je na potezu…' : EKIPE[1 - P.na] + ' izvlače karticu…'));
  else if (P.faza === 'pitanje') {
    const k = novo('div', '', 'k');
    k.append(novo('small', 'Pitanje ' + (P.k + 1) + '/3'), P.upis ? novo('p', '⏸ Sat stoji') : pjescani(), novo('p', P.pitanje));
    if (botRed) k.append(novo('b', 'Odgovor: ' + P.odgovor), novo('p', '🤖 Bot razmišlja…'));
    else if (P.upis) {
      k.append(novo('p', 'Upisano: „' + P.upis + '”'));
      if (pitam) k.append(novo('b', 'Odgovor: ' + P.odgovor), novo('br'), gumb('Priznaj', () => salji({ t: 'odgovor', tocno: true, k: P.k }), 'da'), gumb('Netačno', () => salji({ t: 'odgovor', tocno: false, k: P.k }), 'ne'));
      else k.append(novo('p', 'Protivnici presuđuju…'));
    } else if (P.ponudjeno) odgovaranje(k, P);
    else k.append(novo('b', 'Odgovor: ' + P.odgovor), novo('p', EKIPE[P.na] + ' odgovaraju na svom mobitelu…'));
    d.push(k);
  } else {
    const sjeme = P.izazov.sjeme, gotov = P.odigrali.includes(S.ja);
    if (moji[sjeme] === undefined && !igram && mem.get(igraKljuc(sjeme)) !== null) moji[sjeme] = +mem.get(igraKljuc(sjeme));
    const st = STANDOVI[P.izazov.igra];
    d.push(novo('h2', st.ikona + ' Izazov: ' + st.ime), novo('p', st.opis));
    if (!gotov && moji[sjeme] !== undefined) salji({ t: 'bodovi', sjeme, b: moji[sjeme] });
    if (!gotov && moji[sjeme] === undefined) d.push(gumb('🎯 Igraj', () => stand(P.izazov.igra, sjeme)));
    else d.push(novo('p', 'Čekamo ostale…'), Object.assign(novo('p'), { id: 'roki' }), gumb('Provjeri', () => salji({ t: 'bodovi', sjeme, b: moji[sjeme] || 0 })));
  }
  prikazi(...d, ...staze);
}

/* tri ponuđena su zadana; upis je teža varijanta, svatko bira na svom mobitelu */
let skica = { id: '', t: '' };
const tezi = () => mem.get('pd-tezina') === '1';
const gumbTezina = () => gumb(tezi() ? '🔢 Vrati 3 ponuđena' : '🧠 Za pametologe: upis', () => { mem.set('pd-tezina', tezi() ? '0' : '1'); crtaj(); }, 'tezina');
function odgovaranje(k, P) {
  const posalji = (t, o) => salji({ t, o, br: P.br, k: P.k });
  if (!tezi()) P.ponudjeno.forEach(o => k.append(gumb(o, () => posalji('izbor', o), 'izbor')));
  else {
    const id = P.br + '-' + P.k, polje = novo('input');
    if (skica.id !== id) skica = { id, t: '' };
    polje.value = skica.t; polje.maxLength = 60; polje.placeholder = 'Upiši odgovor'; polje.autocomplete = 'off';
    const gotovo = () => { if (polje.value.trim()) posalji('upis', polje.value.trim()); };
    polje.oninput = () => { skica.t = polje.value; };
    polje.onkeydown = e => { if (e.key === 'Enter') gotovo(); };
    polje.onfocus = () => setTimeout(() => polje.scrollIntoView({ block: 'center' }), 300);
    k.append(polje, gumb('✔ Pošalji', gotovo, 'da'));
  }
  k.append(novo('br'), gumbTezina());
}

function obrazac() {
  const ime = novo('input'); ime.maxLength = 12; ime.placeholder = 'Tvoje ime';
  const u = e => { if (!ime.value.trim()) return ime.focus(); upis = { ime: ime.value.trim(), ekipa: e }; spoji(); };
  prikazi(ime, novo('br'), gumb('Igram s djecom', () => u(0)), gumb('Igram s roditeljima', () => u(1)), novo('br'), gumb('🎓 Vodič', () => POMOC.vodic()), gumb('📖 Pravila', () => POMOC.pravila()));
}
function pocetak() {
  if (kod && /^[a-z0-9]{8,16}$/.test(kod)) return kljuc || mem.get('pd-soba-' + kod) ? spoji() : obrazac();
  if (!kljuc) return prikazi(novo('p', 'Za ulaz treba poziv.'));
  prikazi(gumb('🌐 Nova soba', () => { kod = [...crypto.getRandomValues(new Uint8Array(10))].map(x => (x % 36).toString(36)).join(''); history.replaceState(null, '', '?soba=' + kod); spoji(); }));
}
window.IGRA = { slikaTable: () => tabla.slika ? tabla.slika() : '', sat: pjescani, stanje: () => S, salji, pozovi, kljuc: !!kljuc, novaSoba: () => { if (ws) { stop = true; ws.close(); } mem.set('pd-zadnja', ''); location.href = location.pathname; } };
pocetak();
})();
