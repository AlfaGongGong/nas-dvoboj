/* Špilovi sa strane table kao na pravoj: desno pitanja (P), lijevo izazovi (I); dolje špil, gore UKLONI. */
(function () {
const PI = Math.PI, S = 1.5, V = 2.3, D = 6;
const VRSTA = {
  P: { x: 4.7, n: 150, boja: '#1677e8', ime: 'PITANJA' },
  I: { x: -4.7, n: 50, boja: '#ff7a1a', ime: 'IZAZOVI' }
};
const SPIL_Z = 7.3, UKLONI_Z = -4.3;

function napravi(T, sc, kam, zvuk) {
  const platno = (w, h, crtaj) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; crtaj(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
  };
  const okvir = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const pisi = (g, t, y, px, boja, maks) => { g.font = 'bold ' + px + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = boja; g.fillText(t, 150, y, maks || 260); };
  const poledina = k => platno(300, 460, g => {
    okvir(g, 3, 3, 294, 454, 28); g.fillStyle = '#fff4e0'; g.fill();
    okvir(g, 16, 16, 268, 428, 20); g.fillStyle = VRSTA[k].boja; g.fill();
    g.fillStyle = '#ffffff33'; for (let i = 0; i < 24; i++) { g.beginPath(); g.arc(40 + (i % 4) * 74, 44 + Math.floor(i / 4) * 74, 7, 0, PI * 2); g.fill(); }
    g.beginPath(); g.arc(150, 230, 92, 0, PI * 2); g.fillStyle = '#fff4e0'; g.fill();
    pisi(g, k, 236, 130, VRSTA[k].boja);
  });
  const lice = (k, naslov, red) => platno(300, 460, g => {
    okvir(g, 3, 3, 294, 454, 28); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 12; g.strokeStyle = VRSTA[k].boja; g.stroke();
    pisi(g, VRSTA[k].ime, 62, 46, VRSTA[k].boja);
    g.beginPath(); g.arc(150, 200, 84, 0, PI * 2); g.fillStyle = VRSTA[k].boja; g.fill();
    pisi(g, k, 206, 116, '#fff');
    pisi(g, naslov, 340, 46, '#201040'); pisi(g, red, 400, 34, '#6a5a9a');
  });
  const dodaj = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); sc.add(o); return o; };
  const bijela = () => new T.MeshBasicMaterial({ color: 0xfff4e0 });

  const hrpe = {};
  Object.keys(VRSTA).forEach(k => {
    const v = VRSTA[k], straga = poledina(k), prazno = lice(k, k === 'P' ? 'Pitanje' : 'Izazov', 'odigrano');
    [SPIL_Z, UKLONI_Z].forEach(z => {
      dodaj(new T.BoxGeometry(2.5, 0.3, 3.3), new T.MeshPhongMaterial({ color: 0x1d4a7a, emissive: 0x0d2440 }), v.x, -0.17, z);
      const podloga = dodaj(new T.PlaneGeometry(1.95, 2.95), new T.MeshBasicMaterial({ transparent: true, map: platno(260, 394, (g, w, h) => {
        okvir(g, 6, 6, w - 12, h - 12, 26); g.fillStyle = '#ffffff30'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#ffffff90'; g.stroke();
        g.fillStyle = '#ffffffcc'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 110px system-ui'; g.fillText(k, w / 2, h / 2);
        if (z === UKLONI_Z) { g.font = 'bold 46px system-ui'; g.fillText('UKLONI', w / 2, 70); }
      }) }), v.x, 0.01, z);
      podloga.rotation.x = -PI / 2;
    });
    const bok = bijela(), vrh = new T.MeshBasicMaterial({ map: straga, transparent: true });
    const spil = dodaj(new T.BoxGeometry(S, 1, V), [bok, bok, vrh, bok, bok, bok], v.x, 0, SPIL_Z);
    const gornja = new T.MeshBasicMaterial({ map: prazno, transparent: true });
    const ukloni = [...Array(14)].map((_, i) => {
      const o = dodaj(new T.BoxGeometry(S, 0.028, V), [bok, bok, gornja, bok, bok, bok], v.x + Math.sin(i * 7.3) * 0.09, 0.04 + i * 0.03, UKLONI_Z + Math.cos(i * 4.1) * 0.09);
      o.rotation.y = Math.sin(i * 12.9) * 0.16; o.visible = false; return o;
    });
    const tablica = dodaj(new T.PlaneGeometry(1.9, 0.48), new T.MeshBasicMaterial({ transparent: true }), v.x, 0.35, SPIL_Z + 1.75);
    tablica.rotation.x = -PI / 2;
    hrpe[k] = { spil, ukloni, straga, tablica, broj: -1 };
  });

  /* koliko je karata u špilu i na uklonjenoj hrpi */
  let stanjeSad = null, aktivna = null;
  const lete = [];
  const slozi = () => Object.keys(VRSTA).forEach(k => {
    const h = hrpe[k], n = VRSTA[k].n, s = stanjeSad;
    const br = s ? (k === 'P' ? s.br : s.brI) : 0;
    const otvorena = s && s.faza === (k === 'P' ? 'pitanje' : 'izazov') ? 1 : 0;
    const uSpilu = n - (br % n), vis = 0.04 + 0.6 * uSpilu / n;
    h.spil.scale.y = vis; h.spil.position.y = vis / 2 + 0.02;
    const maknute = Math.max(0, br - otvorena - lete.filter(c => c.k === k).length);
    const slojeva = maknute ? Math.min(h.ukloni.length, Math.ceil(maknute / 2)) : 0;
    h.ukloni.forEach((o, i) => { o.visible = i < slojeva; });
    if (h.broj !== uSpilu) {
      h.broj = uSpilu;
      if (h.tablica.material.map) h.tablica.material.map.dispose();
      h.tablica.material.map = platno(512, 128, g => {
        g.font = 'bold 70px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.lineJoin = 'round';
        const t = VRSTA[k].ime + ' ' + uSpilu; g.strokeStyle = VRSTA[k].boja; g.strokeText(t, 256, 64, 490); g.fillStyle = '#fff'; g.fillText(t, 256, 64, 490);
      });
      h.tablica.material.needsUpdate = true;
    }
  });

  /* karta koja leti: dvije strane, crta se preko svega */
  const nova = (k, s) => {
    const g = new T.Group();
    const naslov = k === 'P' ? (s.na ? 'Roditelji' : 'Djeca') : 'Streljana';
    [[lice(k, naslov, k === 'P' ? 'tri pitanja' : 'igraju svi'), 0], [hrpe[k].straga, PI]].forEach(([map, kut]) => {
      const m = new T.Mesh(new T.PlaneGeometry(S, V), new T.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false }));
      m.rotation.y = kut; m.renderOrder = 100; g.add(m);
    });
    g.visible = false; sc.add(g);
    return { k, g, t: 0 };
  };
  const makni = c => {
    sc.remove(c.g);
    c.g.children.forEach((m, i) => { if (!i) m.material.map.dispose(); m.geometry.dispose(); m.material.dispose(); });
  };
  const polozena = (okrenuta) => new T.Quaternion().setFromEuler(new T.Euler(-PI / 2, okrenuta ? PI : 0, 0));
  const ublazi = x => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
  const uklonjena = c => {
    c.od = c.g.position.clone(); c.odQ = c.g.quaternion.clone(); c.odS = c.g.scale.x; c.t = 0; c.zvucala = false; lete.push(c);
  };
  const cekaj = trajanje => {
    document.body.classList.add('izvlacim');
    clearTimeout(cekaj.sat); cekaj.sat = setTimeout(() => document.body.classList.remove('izvlacim'), trajanje);
  };
  const stil = document.createElement('style');
  stil.textContent = '#e{transition:opacity .25s}body.izvlacim #e{opacity:0;pointer-events:none}';
  document.head.append(stil);

  let kljuc = null, vidjeno = false;
  return {
    stanje(s, animiraj) {
      const k = !s ? null : s.faza === 'pitanje' ? 'P' : s.faza === 'izazov' ? 'I' : null;
      const novi = k ? k + (k === 'P' ? s.br : s.sjeme) : null;
      const igraj = vidjeno && animiraj;
      /* nova partija: sve se vraća u špil */
      if (!s || (stanjeSad && (s.br < stanjeSad.br || s.brI < stanjeSad.brI))) {
        lete.splice(0).forEach(makni); if (aktivna) makni(aktivna); aktivna = null; kljuc = null;
      }
      stanjeSad = s; vidjeno = true;
      if (novi !== kljuc) {
        let odgoda = 0;
        if (aktivna) { if (igraj && aktivna.g.visible) { uklonjena(aktivna); odgoda = 1.4; } else makni(aktivna); aktivna = null; }
        kljuc = novi;
        if (k && igraj) { aktivna = nova(k, s); aktivna.t = -odgoda; cekaj(1500 + odgoda * 1000); }
      }
      slozi();
    },
    /* dok se karta slaže, kamera pokaže cijelu tablu */
    slaze() { return lete.length > 0; },
    /* kamera nakratko pogleda špil iz kojeg se vuče */
    meta() { return aktivna && aktivna.t >= 0 && aktivna.t < 0.55 ? new T.Vector3(VRSTA[aktivna.k].x * 0.75, 0, SPIL_Z - 1) : null; },
    kadar(dt, visina, ploca) {
      kam.updateMatrixWorld();
      const pola = D * Math.tan(kam.fov * PI / 360), slobodno = pola * (visina - ploca) / visina, sir = pola * kam.aspect;
      const vel = Math.min(sir * 1.3 / S, slobodno * 1.6 / V);
      const uKadru = (x, y) => new T.Vector3(x, y, -D).applyMatrix4(kam.matrixWorld);
      const c = aktivna;
      if (c) {
        const prije = c.t; c.t += dt;
        if (c.t >= 0) {
          if (prije <= 0) zvuk('vuci');
          const h = hrpe[c.k], start = h.spil.position.clone(); start.y = h.spil.scale.y + 0.05;
          const dizanje = ublazi(c.t / 0.45), let_ = ublazi((c.t - 0.45) / 0.8), kut = ublazi((c.t - 2.3) / 0.5);
          start.y += dizanje * 1.4;
          const sredina = uKadru(0, 0), ugao = uKadru(-sir * 0.72, slobodno * 0.5);
          c.g.position.copy(start).lerp(sredina, let_).lerp(ugao, kut);
          c.g.quaternion.copy(polozena(true)).slerp(kam.quaternion, let_);
          c.g.scale.setScalar((1 + (vel - 1) * let_) * (1 - kut * 0.72));
          c.g.visible = true;
        }
      }
      for (let i = lete.length - 1; i >= 0; i--) {
        const q = lete[i], h = hrpe[q.k], v = VRSTA[q.k];
        q.t += dt;
        const k = ublazi((q.t - 0.25) / 1.0), cilj = new T.Vector3(v.x, 0.06 + h.ukloni.filter(o => o.visible).length * 0.03, UKLONI_Z);
        q.g.position.copy(q.od).lerp(cilj, k); q.g.position.y += Math.sin(k * PI) * 1.6;
        q.g.quaternion.copy(q.odQ).slerp(polozena(false), k);
        q.g.scale.setScalar(q.odS + (1 - q.odS) * k);
        if (q.t >= 1.25) { makni(q); lete.splice(i, 1); zvuk('slozi'); slozi(); }
      }
    }
  };
}
window.KARTE = { napravi };
})();
