/* Soba: tko smije što. Čista logika, testira se u node-u. */
const R = require('../web/js/pravila.js');
const K = require('./kartice.json');
const TROJE = { 4: ['Dani', 0], 5: ['Ira', 0], 6: ['Jasa', 1] };
const ne = { greska: 'To sada nije moguće' };
const MINUTA = 60000, MILOST = 3000, KARTA = 2800, ZADNJI = 100000;
const sat = (P, ctx, uvod) => { if (P.faza === 'pitanje') P.rok = (ctx.sada || 0) + MINUTA + (uvod || 0); };
/* rezultat bota po štandu: [najmanje, raspon] */
const BOT = { streljana: [8, 18], cekic: [150, 110], memorija: [90, 60], ogledala: [50, 40], autici: [60, 50], procjena: [150, 100] };
const domacin = (s, pr) => [s.domacin, 4, 5, 6].find(f => pr.has(f) && s.igraci.some(i => i.figura === f));

const udji = (soba, m, ctx) => {
  const gr = greska => ({ greska });
  const f = ctx.sazetak ? ctx.kljucevi[ctx.sazetak] : undefined;
  if (ctx.sazetak && f === undefined) return gr('Poveznica ne vrijedi');
  if (!soba) {
    if (f === undefined) return gr('Soba ne postoji');
    soba = { domacin: f, igraci: [], P: null, ulog: [null, null], botovi: null };
  }
  let i;
  if (f !== undefined) {
    i = soba.igraci.find(x => x.figura === f);
    if (!i) soba.igraci.push(i = { figura: f, ime: TROJE[f][0], ekipa: TROJE[f][1], tajna: ctx.tajna });
  } else if (m.tajna) {
    i = soba.igraci.find(x => x.tajna === m.tajna);
    if (!i) return gr('Nepoznat igrač');
  } else {
    const ime = String(m.ime || '').trim().slice(0, 12);
    const figura = [0, 1, 2].find(n => !soba.igraci.some(x => x.figura === n));
    if (!ime || ![0, 1].includes(m.ekipa)) return gr('Upiši ime i ekipu');
    if (figura === undefined) return gr('Soba je puna');
    soba.igraci.push(i = { figura, ime, ekipa: m.ekipa, tajna: ctx.tajna });
  }
  if (soba.botovi === i.ekipa) soba.botovi = null;
  return { soba, ja: i.figura, tajna: i.tajna };
};

/* rezultat štanda tek kad su svi prisutni odigrali, barem jedan po ekipi */
const zakljuci = (soba, ctx, silom) => {
  const P = soba.P;
  const b = [0, 1].map(e => soba.igraci.filter(i => i.ekipa === e && P.bodovi[i.figura] !== undefined).map(i => P.bodovi[i.figura]));
  const ceka = !silom && soba.igraci.some(i => i.ekipa !== soba.botovi && ctx.prisutni.has(i.figura) && P.bodovi[i.figura] === undefined);
  if (silom) [0, 1].forEach(e => { if (!b[e].length && soba.botovi !== e) b[e] = [0]; });
  let bot = null;
  if (botIma(soba) && !ceka && b[1 - soba.botovi].length) { const [od, ras] = BOT[P.izazov.igra]; bot = od + Math.floor(ctx.rnd() * ras); b[soba.botovi] = [bot]; }
  if (ceka || !b[0].length || !b[1].length) return { dogadjaj: { vrsta: 'bodovi' } };
  const igra = P.izazov.igra, prosjek = b.map(x => x.reduce((s, v) => s + v, 0) / x.length);
  const ploca = soba.igraci.filter(i => i.ekipa !== soba.botovi).map(i => ({ ime: i.ime, ekipa: i.ekipa, b: P.bodovi[i.figura] === undefined ? null : P.bodovi[i.figura] }));
  if (bot !== null) ploca.push({ ime: '🤖 Bot', ekipa: soba.botovi, b: bot });
  const o = R.rezultat(P, b, ctx.rnd);
  P.bodovi = {}; P.rokI = null;
  return { dogadjaj: { vrsta: 'stand', pobjednik: o.pobjednik, bot, igra, ploca, prosjek } };
};

const botIma = soba => soba.botovi === 0 || soba.botovi === 1;
const spremna = soba => [0, 1].every(e => soba.ulog[e] !== null && (soba.botovi === e || soba.igraci.some(x => x.ekipa === e)));

const potez = (soba, ja, m, ctx) => {
  const i = soba.igraci.find(x => x.figura === ja);
  if (!i) return ne;
  const glavni = ja === domacin(soba, ctx.prisutni);
  if (m.t === 'botovi') {
    if (!glavni) return ne;
    if (!m.da) { soba.botovi = null; return { dogadjaj: { vrsta: 'botovi' } }; }
    const e = 1 - i.ekipa;
    if (soba.igraci.some(x => x.ekipa === e && ctx.prisutni.has(x.figura))) return { greska: 'U toj ekipi već ima igrača' };
    soba.botovi = e;
    if (soba.ulog[e] === null) soba.ulog[e] = Math.floor(ctx.rnd() * R.ULOZI[e].length);
    return { dogadjaj: { vrsta: 'botovi' } };
  }
  if (m.t === 'nova') {
    if (!glavni) return ne;
    soba.P = null;
    return { dogadjaj: { vrsta: 'nova' } };
  }
  if (m.t === 'ulog') {
    if (soba.P || !R.ULOZI[i.ekipa][m.i]) return ne;
    soba.ulog[i.ekipa] = m.i;
    return { dogadjaj: { vrsta: 'ulog' } };
  }
  if (m.t === 'kreni' || m.t === 'opet') {
    const moze = m.t === 'kreni' ? !soba.P : soba.P && soba.P.faza === 'kraj';
    if (!moze || !spremna(soba) || !glavni) return ne;
    soba.P = Object.assign(R.nova(K.length, ctx.rnd), { bodovi: {} });
    return { dogadjaj: { vrsta: 'kreni' } };
  }
  const P = soba.P;
  if (!P) return ne;
  if (m.t === 'bot') {
    if (soba.botovi !== P.na || (ctx.sada || 0) - (soba.botAt || 0) < 700) return ne;
    soba.botAt = ctx.sada || 0;
    if (R.vuci(P)) { sat(P, ctx, KARTA); return { dogadjaj: { vrsta: 'vuci' } }; }
    const tocno = ctx.rnd() < 0.65;
    if (!R.odgovor(P, tocno, ctx.rnd)) return ne;
    sat(P, ctx);
    return { dogadjaj: { vrsta: 'odgovor', tocno } };
  }
  if (m.t === 'bodovi') {
    if (P.faza !== 'izazov' || m.sjeme !== P.izazov.sjeme || !Number.isFinite(m.b) || m.b < 0) return ne;
    if (!Object.keys(P.bodovi).length) P.rokI = (ctx.sada || 0) + ZADNJI;
    if (P.bodovi[ja] === undefined) P.bodovi[ja] = m.b;
    return zakljuci(soba, ctx);
  }
  if (m.t === 'zatvori') {
    if (P.faza !== 'izazov' || m.sjeme !== P.izazov.sjeme || !P.rokI || (ctx.sada || 0) < P.rokI) return ne;
    return zakljuci(soba, ctx, true);
  }
  /* pijesak je iscurio: svaki mobitel to smije javiti, vrijedi prvi */
  if (m.t === 'isteklo') {
    if (P.faza !== 'pitanje' || m.br !== P.br || m.k !== P.k || !P.rok || (ctx.sada || 0) < P.rok + MILOST) return ne;
    R.odgovor(P, false, ctx.rnd);
    return { dogadjaj: { vrsta: 'odgovor', tocno: false, isteklo: true } };
  }
  /* karticu vuče i sudi ekipa koja nije na potezu */
  if (soba.botovi === P.na || (i.ekipa === P.na && soba.botovi !== 1 - P.na)) return ne;
  if (m.t === 'vuci') {
    if (!R.vuci(P)) return ne;
    sat(P, ctx, KARTA);
    return { dogadjaj: { vrsta: 'vuci' } };
  }
  if (m.t === 'odgovor' && m.k === P.k && typeof m.tocno === 'boolean') {
    if (m.tocno && soba.botovi !== 1 - P.na && P.rok && (ctx.sada || 0) > P.rok + MILOST) return ne;
    if (!R.odgovor(P, m.tocno, ctx.rnd)) return ne;
    sat(P, ctx);
    return { dogadjaj: { vrsta: 'odgovor', tocno: m.tocno } };
  }
  return ne;
};

/* odgovor vidi samo ekipa koja pita */
const pogled = (soba, ja, prisutni, sada) => {
  const P = soba.P, i = soba.igraci.find(x => x.figura === ja);
  let v = null;
  if (P) {
    v = { br: P.br, brI: P.brI || 0, na: P.na, poz: P.poz, faza: P.faza, k: P.k, izazov: P.izazov, pobjednik: P.pobjednik, odigrali: Object.keys(P.bodovi).map(Number), rokI: P.rokI ? Math.max(0, P.rokI - (sada || 0)) : null };
    if (P.faza === 'pitanje') {
      const [pitanje, odgovor] = K[P.karta][P.na][P.k];
      v.pitanje = pitanje;
      v.ostalo = P.rok ? Math.max(0, P.rok - (sada || 0)) : null;
      if (i && (i.ekipa !== P.na || soba.botovi === 1 - P.na)) v.odgovor = odgovor;
    }
  }
  return {
    ja, domacin: domacin(soba, prisutni), ulog: soba.ulog, botovi: botIma(soba) ? soba.botovi : null, P: v,
    igraci: soba.igraci.map(x => ({ figura: x.figura, ime: x.ime, ekipa: x.ekipa, prisutan: prisutni.has(x.figura) }))
  };
};

module.exports = { udji, potez, pogled };
