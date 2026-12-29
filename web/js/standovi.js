/* Šest štandova. Sve nasumično iz sjemena: isti raspored na svim mobitelima. Veći broj je bolji. */
(function (S) {
  const sjemenko = a => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const mijesaj = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const okolina = () => ({
    el: t => document.createElement(t), sada: () => performance.now(),
    po: (ms, f) => setTimeout(f, ms), stani: id => clearTimeout(id),
    okvir: f => requestAnimationFrame(f)
  });

  S.pokreni = (igra, sjeme, polje, broj, gotovo, env) => {
    const e = env || okolina(), satovi = [];
    let kraj = false;
    const a = {
      polje, broj, rnd: sjemenko(sjeme), sada: e.sada, zivo: () => !kraj,
      po: (ms, f) => { const id = e.po(ms, () => { if (!kraj) f(); }); satovi.push(id); return id; },
      stani: e.stani,
      okvir: f => e.okvir(() => { if (!kraj) f(); }),
      el: (t, stil, tekst) => { const x = e.el(t); if (stil) x.style.cssText = stil; if (tekst !== undefined) x.textContent = tekst; return x; },
      kraj: b => { if (kraj) return; kraj = true; satovi.forEach(e.stani); gotovo(Math.max(0, Math.round(b))); }
    };
    S[igra].igraj(a);
    return () => { kraj = true; satovi.forEach(e.stani); };
  };

  const SREDINA = 'position:absolute;left:0;right:0;text-align:center;';

  S.streljana = {
    ime: 'Streljana', ikona: '🎯', opis: 'Pucaj u balone! Zlatne zvijezde vrijede 3.',
    igraj(a) {
      let bodovi = 0, kad = 600;
      a.broj.textContent = '0';
      for (let i = 0; i < 32; i++) {
        kad += 350 + a.rnd() * 500;
        const zlatni = a.rnd() < 0.15, x = a.rnd() * 82, y = a.rnd() * 85, traje = 900 + a.rnd() * 900;
        a.po(kad, () => {
          const b = a.el('b', 'left:' + x + '%;top:' + y + '%', zlatni ? '⭐' : '🎈');
          b.onpointerdown = () => { bodovi += zlatni ? 3 : 1; a.broj.textContent = bodovi; b.remove(); };
          a.polje.append(b); a.po(traje, () => b.remove());
        });
      }
      a.po(kad + 2000, () => a.kraj(bodovi));
    }
  };

  S.cekic = {
    ime: 'Čekić snage', ikona: '🔨', opis: 'Udari kad je stup najviši. Tri udarca.',
    igraj(a) {
      let zbroj = 0, udarac = 0;
      const cijev = a.el('div', 'position:absolute;left:38%;width:24%;top:4%;height:68%;border:3px solid #ffd23f;border-radius:18px;overflow:hidden');
      const stup = a.el('div', 'position:absolute;left:0;right:0;bottom:0;height:0%;background:linear-gradient(#ff4f6d,#ffd23f)');
      const gumb = a.el('button', 'position:absolute;left:10%;width:80%;bottom:3%;font-size:28px', '🔨 UDARI');
      cijev.append(stup); a.polje.append(cijev, gumb);
      const novi = () => {
        const brzina = 1.1 + a.rnd() * 1.2, pomak = a.rnd() * 2, t0 = a.sada(), moj = ++udarac;
        let ceka = true, snaga = 0;
        const udri = () => {
          if (!ceka || moj !== udarac) return;
          ceka = false; zbroj += snaga; a.broj.textContent = 'Udarac ' + moj + ': ' + snaga + ' · zbroj ' + zbroj;
          a.po(1100, moj < 3 ? novi : () => a.kraj(zbroj));
        };
        const vrti = () => {
          if (!ceka || moj !== udarac) return;
          const v = Math.abs((((a.sada() - t0) / 1000 * brzina + pomak) % 2) - 1);
          snaga = Math.round(v * v * 100); stup.style.height = snaga + '%'; a.okvir(vrti);
        };
        gumb.onpointerdown = udri;
        a.broj.textContent = 'Udarac ' + moj + '/3';
        a.po(9000, udri);
        vrti();
      };
      novi();
    }
  };

  S.memorija = {
    ime: 'Memorija', ikona: '🧠', opis: 'Zapamti sličice pa nađi parove. Brže je bolje.',
    igraj(a) {
      const slicice = mijesaj(['🎈', '🍭', '🎠', '🎡', '🍿', '🎁', '🦄', '🐸', '🚀', '🍉', '⚽', '🎸'], a.rnd).slice(0, 6);
      const karte = mijesaj(slicice.concat(slicice), a.rnd);
      const mreza = a.el('div', 'display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(4,1fr);gap:8px;padding:8px;height:100%;box-sizing:border-box');
      a.polje.append(mreza);
      let prvi = null, zakljucano = true, parovi = 0, ostalo = 60;
      const pisi = () => { a.broj.textContent = 'Parovi ' + parovi + '/6 · ' + ostalo + ' s'; };
      const polja = karte.map(s => {
        const b = a.el('button', 'margin:0;padding:0;max-width:100%;font-size:38px;min-height:0', s);
        const k = { s, b, otvorena: false };
        b.onpointerdown = () => {
          if (zakljucano || k.otvorena) return;
          k.otvorena = true; b.textContent = s;
          if (!prvi) { prvi = k; return; }
          const p = prvi; prvi = null;
          if (p.s === s) { parovi++; pisi(); if (parovi === 6) { zakljucano = true; a.po(600, () => a.kraj(parovi * 20 + ostalo)); } return; }
          zakljucano = true;
          a.po(700, () => { [p, k].forEach(x => { x.otvorena = false; x.b.textContent = '❓'; }); zakljucano = false; });
        };
        mreza.append(b);
        return k;
      });
      const otkucaj = () => { ostalo--; pisi(); if (ostalo <= 0) a.kraj(parovi * 20); else a.po(1000, otkucaj); };
      pisi();
      a.po(2500, () => { polja.forEach(k => { k.b.textContent = '❓'; }); zakljucano = false; a.po(1000, otkucaj); });
    }
  };

  S.ogledala = {
    ime: 'Kuća ogledala', ikona: '🪞', opis: 'Jedan znak je okrenut kao u ogledalu. Nađi ga!',
    igraj(a) {
      const znakovi = mijesaj(['F', 'R', 'G', 'J', 'L', 'P', 'Q', '4', '7', '5', '2', 'N'], a.rnd);
      let runda = 0, tocnih = 0, ostalo = 40;
      const mreza = a.el('div', 'display:grid;gap:6px;padding:8px;height:100%;box-sizing:border-box');
      a.polje.append(mreza);
      const pisi = () => { a.broj.textContent = 'Krug ' + Math.min(runda + 1, 8) + '/8 · pogodaka ' + tocnih + ' · ' + ostalo + ' s'; };
      const novi = () => {
        if (runda >= 8) return a.kraj(tocnih * 10 + ostalo);
        const n = runda < 4 ? 3 : 4, cilj = Math.floor(a.rnd() * n * n), z = znakovi[runda];
        let gotovo = false;
        mreza.style.gridTemplateColumns = 'repeat(' + n + ',1fr)';
        const polja = [];
        for (let i = 0; i < n * n; i++) {
          const b = a.el('button', 'margin:0;padding:0;max-width:100%;font-size:34px;min-height:0');
          const s = a.el('span', 'display:inline-block' + (i === cilj ? ';transform:scaleX(-1)' : ''), z);
          b.append(s);
          b.onpointerdown = () => {
            if (gotovo) return;
            gotovo = true; if (i === cilj) tocnih++;
            b.style.background = i === cilj ? '#3fd16a' : '#ff4f6d'; polja[cilj].style.background = '#3fd16a';
            runda++; pisi(); a.po(500, novi);
          };
          polja.push(b);
        }
        mreza.replaceChildren(...polja); pisi();
      };
      const otkucaj = () => { ostalo--; pisi(); if (ostalo <= 0) a.kraj(tocnih * 10); else a.po(1000, otkucaj); };
      novi(); a.po(1000, otkucaj);
    }
  };

  S.autici = {
    ime: 'Autići', ikona: '🚗', opis: 'Dodirni lijevo ili desno. Kupi zvijezde, izbjegni prepreke!',
    igraj(a) {
      const stvari = [];
      for (let t = 0.8; t < 25; t += 0.8) {
        const pad = 2.3 - t * 0.03, slobodna = Math.floor(a.rnd() * 3), dvije = a.rnd() < 0.4 + t * 0.012;
        const druge = mijesaj([0, 1, 2].filter(x => x !== slobodna), a.rnd);
        druge.slice(0, dvije ? 2 : 1).forEach(traka => stvari.push({ t, pad, traka, zvijezda: false }));
        if (a.rnd() < 0.6) stvari.push({ t, pad, traka: slobodna, zvijezda: true });
      }
      const x = traka => (traka * 33.3 + 8) + '%';
      const auto = a.el('span', 'position:absolute;top:80%;font-size:52px;left:' + x(1), '🚘');
      a.polje.append(auto);
      let traka = 1, bodovi = 0;
      a.polje.onpointerdown = e => {
        const r = a.polje.getBoundingClientRect();
        traka = Math.max(0, Math.min(2, traka + (e.clientX < r.left + r.width / 2 ? -1 : 1)));
        auto.style.left = x(traka);
      };
      const t0 = a.sada();
      const vrti = () => {
        const t = (a.sada() - t0) / 1000;
        stvari.forEach(s => {
          if (s.gotova || t < s.t) return;
          const y = (t - s.t) / s.pad;
          if (!s.el) { s.el = a.el('span', 'position:absolute;font-size:44px;left:' + x(s.traka), s.zvijezda ? '⭐' : '🚧'); a.polje.append(s.el); }
          s.el.style.top = (y * 100 - 8) + '%';
          if (!s.provjerena && y >= 0.85) {
            s.provjerena = true;
            const tu = s.traka === traka;
            if (s.zvijezda && tu) { bodovi += 5; s.el.remove(); s.gotova = true; }
            else if (!s.zvijezda) { bodovi += tu ? -10 : 2; if (tu) { s.el.textContent = '💥'; } }
            a.broj.textContent = Math.max(0, bodovi);
          }
          if (y > 1.1) { s.gotova = true; s.el.remove(); }
        });
        if (t > 28) { a.polje.onpointerdown = null; a.kraj(bodovi); } else a.okvir(vrti);
      };
      a.broj.textContent = '0'; vrti();
    }
  };

  /* ključ "procjena" ostaje zbog spremljenih soba */
  S.procjena = {
    ime: 'Lov na krtice', ikona: '🐹', opis: 'Lupi krticu čim proviri! Zlatna vrijedi 3, bombu ne diraj.',
    igraj(a) {
      let bodovi = 0, ostalo = 25;
      const mreza = a.el('div', 'display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:10px;padding:16px 10px;height:100%;box-sizing:border-box');
      a.polje.append(mreza);
      const pisi = () => { a.broj.textContent = 'Bodovi ' + bodovi + ' · ' + ostalo + ' s'; };
      const rupe = [];
      for (let i = 0; i < 9; i++) {
        const r = { b: a.el('button', 'margin:0;padding:0;max-width:100%;min-height:0;font-size:46px;border-radius:50%;background:#3a2412;border:5px solid #7a5230'), v: null, br: 0 };
        r.b.onpointerdown = () => {
          if (!r.v) return;
          bodovi = Math.max(0, bodovi + r.v.b); r.v = null; r.b.textContent = '💥'; pisi();
        };
        mreza.append(r.b); rupe.push(r);
      }
      let kad = 700;
      while (kad < 24000) {
        const i = Math.floor(a.rnd() * 9), x = a.rnd(), traje = 1100 - kad / 60 + a.rnd() * 300;
        const v = x < 0.2 ? { s: '💣', b: -3 } : x < 0.3 ? { s: '👑', b: 3 } : { s: '🐹', b: 1 };
        a.po(kad, () => {
          const r = rupe[i], moj = ++r.br;
          r.v = v; r.b.textContent = v.s;
          a.po(traje, () => { if (r.br === moj) { r.v = null; r.b.textContent = ''; } });
        });
        kad += 380 + a.rnd() * 320;
      }
      const otkucaj = () => { ostalo--; pisi(); if (ostalo <= 0) a.kraj(bodovi); else a.po(1000, otkucaj); };
      pisi(); a.po(1000, otkucaj);
    }
  };
})(typeof module === 'object' ? module.exports : (window.STANDOVI = {}));
