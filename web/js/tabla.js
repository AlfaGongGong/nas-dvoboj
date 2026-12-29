/* Noćni lunapark: 3D tabla (raspored kao na pravoj tabli), animacije i glazba. */
(function () {
const PI = Math.PI;
/* koordinate su prepisane sa slike prave table */
const W = (px, py) => [(px - 600) / 100, (py - 950) / 100];
const S4 = [590, 1265], S12 = [598, 555];
const PUT = [
  [[430,1850], [360,1655],[405,1535],[470,1415], S4, [755,1262],[855,1190],[910,1075], [955,940], [905,825],[830,730],[745,645], S12, [465,480],[405,385],[380,280], [388,145], [520,105]],
  [[765,1850], [765,1670],[730,1545],[665,1430], S4, [390,1250],[310,1160],[255,1050], [228,915], [282,812],[355,720],[445,645], S12, [725,485],[795,400],[830,295], [840,145], [690,105]]
];
const BOJA = [0xffd23f, 0xff4060];

function platno(w, h, crtaj) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; crtaj(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
const natpis = (tekst, boja, rub) => platno(512, 128, (g, w, h) => {
  g.font = 'bold 84px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 14; g.lineJoin = 'round'; g.strokeStyle = rub; g.strokeText(tekst, w / 2, h / 2, w - 20);
  g.fillStyle = boja; g.fillText(tekst, w / 2, h / 2, w - 20);
});

/* ---------- glazba: šest vlastitih pjesama, sve sintetizirano u pregledniku ---------- */
const GLAZBA = (() => {
  let ac, glavni, muz, sat, korak = 0, kad = 0, nacin = 3;
  const niz = s => s.trim().split(/\s+/).map(x => x === '.' ? [] : x.split('+').map(Number));
  const P = (ime, brzina, val, jac, bas, mel, prat, bub) => ({ ime, brzina, val, jac, bas: niz(bas), mel: niz(mel), prat: niz(prat), bub });
  const PJESME = [
    P('Vrtuljak (valcer)', 0.21, 'triangle', 0.16,
      '48 . . . . . 43 . . . . . 45 . . . . . 41 . . . . . 43 . . . . .  43 . . . . .',
      '76 . 79 . 84 . 83 . 79 . 74 . 72 . 76 . 81 . 81 . 77 . 72 . 74 . 77 . 83 . 79 . . . . .',
      '. . 64+67 . 64+67 . . . 62+67 . 62+67 . . . 64+69 . 64+69 . . . 65+69 . 65+69 . . . 62+65 . 62+65 . . . 62+65 . 62+65 .', ''),
    P('Cirkuska polka', 0.15, 'square', 0.045,
      '41 . 48 . 41 . 48 . 46 . 41 . 48 . 43 .',
      '77 76 77 81 84 . 81 . 82 81 82 86 84 . 81 . 79 78 79 82 86 . 82 . 84 82 81 79 77 . . .',
      '. . 65+69 . . . 65+69 . . . 65+70 . . . 64+67 .', 'k . h . k . h .'),
    P('Disko kugla', 0.125, 'sawtooth', 0.04,
      '45 . 57 . 45 . 57 . 41 . 53 . 43 . 55 .',
      '69 . . 72 . . 76 . 74 . 72 . 69 . . . 65 . . 69 . . 72 . 74 . 71 . 67 . . .',
      '. . . . 60+64 . . . . . . . 62+67 . . .', 'k . h . k . h . k . h . k . h h'),
    P('Reggae na plaži', 0.19, 'sine', 0.17,
      '43 . . 43 . . 47 50 48 . . 48 . . 52 50',
      '74 . . . 71 . 74 . 76 . . 72 . . . . 74 . 76 . 79 . 74 . 72 . 71 . 67 . . .',
      '. . 59+62 . . . 59+62 . . . 60+64 . . . 60+64 .', '. . h . k . h . . . h . k . h .'),
    P('Igraonica 8-bit', 0.11, 'square', 0.04,
      '36 . . 36 . . 36 . 41 . . 41 . . 43 .',
      '72 76 79 84 79 76 72 . 77 81 84 89 84 81 77 . 79 83 86 91 86 83 79 . 84 . 79 . 72 . . .',
      '.', 'k . . . h . . .'),
    P('Zvjezdana noć', 0.36, 'sine', 0.15,
      '50 . . . . . . . 46 . . . . . . . 43 . . . . . . . 45 . . . . . . .',
      '74 . 77 . 81 . . . 82 . 81 . 77 . . . 79 . 74 . 70 . . . 73 . 76 . 69 . . .',
      '62+65 . . . . . . . 62+65 . . . . . . . 58+62 . . . . . . . 61+64 . . . . . . .', '')
  ];
  const TISINA = PJESME.length;
  try { const s = localStorage.getItem('pd-pjesma2'); if (s !== null) nacin = (+s || 0) % (TISINA + 1); } catch (e) {}
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const ton = (n, t, traje, jac, tip, cilj) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = tip || 'sine'; o.frequency.value = hz(n);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(jac, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + traje);
    o.connect(g); g.connect(cilj || glavni); o.start(t); o.stop(t + traje + 0.05);
  };
  const sviraj = () => {
    const T = PJESME[nacin]; if (!T) return;
    if (kad < ac.currentTime) kad = ac.currentTime + 0.05;
    while (kad < ac.currentTime + 0.35) {
      const u = a => a[korak % a.length];
      u(T.bas).forEach(n => ton(n, kad, T.brzina * 1.5, 0.3, 'triangle', muz));
      u(T.prat).forEach(n => ton(n, kad, T.brzina * 0.9, 0.06, 'triangle', muz));
      u(T.mel).forEach(n => ton(n, kad, T.brzina * 2.2, T.jac, T.val, muz));
      const b = T.bub ? u(T.bub.split(' ')) : '.';
      if (b === 'k') ton(33, kad, 0.12, 0.45, 'sine', muz);
      if (b === 'h') ton(112, kad, 0.03, 0.025, 'square', muz);
      kad += T.brzina; korak++;
    }
  };
  const kreni = () => {
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      ac = new A(); glavni = ac.createGain(); glavni.gain.value = nacin === TISINA ? 0 : 0.8; glavni.connect(ac.destination);
      muz = ac.createGain(); muz.gain.value = 0.5; muz.connect(glavni);
    }
    if (ac.state === 'suspended' && !document.hidden) ac.resume();
    if (!sat) { kad = ac.currentTime + 0.1; sat = setInterval(sviraj, 90); }
  };
  const zvuk = v => {
    if (!ac) return; const t = ac.currentTime + 0.01;
    const n = { tocno: [72,76,79,84], netocno: [55,50], skok: [79], vuci: [84, 91], slozi: [55], stand: [67,72,76,79,84], pobjeda: [72,72,72,76,79,76,79,84,88] }[v] || [];
    n.forEach((x, i) => ton(x, t + i * 0.11, v === 'skok' ? 0.12 : 0.35, v === 'skok' ? 0.12 : 0.22, 'triangle'));
  };
  const ikona = () => nacin === TISINA ? '🔇' : '🎵';
  const odaberi = i => {
    nacin = i; korak = 0;
    try { localStorage.setItem('pd-pjesma2', nacin); } catch (e) {}
    kreni();
    if (glavni) glavni.gain.value = nacin === TISINA ? 0 : 0.8;
    return ikona();
  };
  const promijeni = () => odaberi((nacin + 1) % (TISINA + 1));
  const popis = () => PJESME.map(p => p.ime).concat('Tišina');
  document.addEventListener('pointerdown', kreni);
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  return (window.GLAZBA = { zvuk, ikona, promijeni, odaberi, popis, trenutna: () => nacin });
})();

/* ---------- 3D ---------- */
function napravi(host) {
  const prazno = { stanje() {}, vidi() {}, mala() {}, zvuk: GLAZBA.zvuk };
  let r;
  try { r = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { return prazno; }
  const T = THREE;
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); r.setClearColor(0x0b0824);
  host.append(r.domElement);
  const zvucnik = document.createElement('button'); zvucnik.textContent = GLAZBA.ikona();
  zvucnik.onclick = () => { zvucnik.textContent = GLAZBA.promijeni(); }; host.append(zvucnik);
  const natrag = document.createElement('button'); natrag.textContent = '🗺️'; natrag.className = 'natrag'; host.append(natrag);
  document.body.classList.add('tabla3d');

  const sc = new T.Scene(), kam = new T.PerspectiveCamera(36, 1, 0.1, 300);
  sc.add(new T.HemisphereLight(0xbfb4ff, 0x2a1650, 0.85));
  const mj = new T.DirectionalLight(0xffffff, 0.45); mj.position.set(4, 10, 6); sc.add(mj);
  [[0xff4fbd, -5, -4], [0x35c8ff, 5, -4], [0xffb02e, -4, 6], [0x8cff6a, 4, 6]].forEach(([b, x, z]) => { const l = new T.PointLight(b, 0.7, 9); l.position.set(x, 2, z); sc.add(l); });

  const mat = (b, sjaj) => new T.MeshPhongMaterial({ color: b, emissive: b, emissiveIntensity: sjaj === undefined ? 0.12 : sjaj, shininess: 70 });
  const svj = b => new T.MeshBasicMaterial({ color: b });
  const dodaj = (g, geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); g.add(o); return o; };
  const zaruljaGeo = new T.SphereGeometry(0.07, 8, 6);
  const zarulje = [svj(0xffd23f), svj(0xff4fbd), svj(0x35c8ff)];
  const plosnato = (tex, w, h, x, z, y) => { const o = dodaj(sc, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true }), x, y || 0.3, z); o.rotation.x = -PI / 2; return o; };

  /* tlo i staza u obliku prave table */
  dodaj(sc, new T.PlaneGeometry(120, 120), new T.MeshPhongMaterial({ color: 0x100c2e }), 0, -0.45, 0).rotation.x = -PI / 2;
  const rubovi = [[300,30],[310,300],[290,560],[140,820],[115,950],[150,1150],[265,1350],[275,1500],[215,1940],[940,1940],[900,1500],[915,1380],[1055,1150],[1080,950],[1045,800],[910,560],[890,300],[940,30]].map(p => W(...p));
  const oblik = new T.Shape(rubovi.map(([x, z]) => new T.Vector2(x, -z)));
  const deka = dodaj(sc, new T.ExtrudeGeometry(oblik, { depth: 0.3, bevelEnabled: false }), mat(0x2b1f63, 0.25), 0, -0.3, 0); deka.rotation.x = -PI / 2;
  rubovi.forEach((a, i) => {
    const b = rubovi[(i + 1) % rubovi.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.42));
    for (let k = 0; k < n; k++) dodaj(sc, zaruljaGeo, zarulje[(i + k) % 3], a[0] + (b[0] - a[0]) * k / n, 0.08, a[1] + (b[1] - a[1]) * k / n);
  });

  /* polja */
  const klin = new T.CylinderGeometry(0.56, 0.6, 0.22, 20);
  PUT.forEach((put, e) => put.forEach((p, n) => {
    if (n === 0 || n === 17 || n % 4 === 0) return;
    const [x, z] = W(...p), q = W(...put[n + 1]);
    dodaj(sc, klin, mat(BOJA[e], 0.35), x, 0.1, z);
    const s = dodaj(sc, new T.ConeGeometry(0.16, 0.34, 3), svj(0xffffff), x, 0.24, z);
    s.scale.z = 0.15; s.rotation.order = 'YXZ'; s.rotation.y = Math.atan2(q[0] - x, q[1] - z); s.rotation.x = PI / 2;
  }));

  /* štandovi (šatori) */
  const pruge = boja => platno(256, 32, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#fff4e0' : boja; g.fillRect(i * w / 16, 0, w / 16, h); } });
  const zastave = [];
  const sator = (px, py, boja, tekst) => {
    const [x, z] = W(px, py), g = new T.Group(); g.position.set(x, 0, z); sc.add(g);
    dodaj(g, new T.CylinderGeometry(0.82, 0.88, 0.18, 28), mat(0x4a2a8a, 0.3), 0, 0.09, 0);
    for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 2; if (Math.sin(a) > 0.9) continue; dodaj(g, new T.CylinderGeometry(0.035, 0.035, 0.9, 8), mat(0xffffff), Math.cos(a) * 0.66, 0.6, Math.sin(a) * 0.66); }
    dodaj(g, new T.ConeGeometry(0.85, 0.65, 24), new T.MeshPhongMaterial({ map: pruge(boja), emissive: 0x332211 }), 0, 1.38, 0);
    for (let i = 0; i < 14; i++) dodaj(g, zaruljaGeo, zarulje[i % 3], Math.cos(i * PI / 7) * 0.86, 1.05, Math.sin(i * PI / 7) * 0.86);
    dodaj(g, new T.CylinderGeometry(0.02, 0.02, 0.45, 6), mat(0xffffff), 0, 1.9, 0);
    zastave.push(dodaj(g, new T.BoxGeometry(0.4, 0.22, 0.03), mat(0xffd23f, 0.5), 0.21, 2.0, 0));
    plosnato(natpis(tekst, '#ffffff', boja), 1.9, 0.48, x, z + 1.0, 0.34);
  };
  sator(...S4, '#ff7a1a', 'IZAZOV!'); sator(228, 915, '#e0243c', 'IZAZOV!'); sator(955, 940, '#f0a800', 'IZAZOV!'); sator(...S12, '#ff5a1f', 'IZAZOV!');
  sator(388, 145, '#1677e8', 'KRAJNJI'); sator(840, 145, '#1677e8', 'KRAJNJI');

  /* natpisi i pehar */
  plosnato(platno(512, 340, g => {
    g.fillStyle = '#e8283c'; g.beginPath(); g.moveTo(40, 10); g.arcTo(502, 10, 502, 280, 40); g.arcTo(502, 280, 10, 280, 40); g.lineTo(230, 280); g.lineTo(150, 338); g.lineTo(160, 280); g.arcTo(10, 280, 10, 10, 40); g.arcTo(10, 10, 502, 10, 40); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 76px system-ui'; g.fillText('PORODIČNI', 256, 120, 450); g.font = 'bold 110px system-ui'; g.fillText('DVOBOJ', 256, 236, 450);
  }), 4.2, 2.8, -0.02, 0.05, 0.04);
  plosnato(natpis('POČETAK', '#35c8ff', '#ffffff'), 2.1, 0.52, 0, 9.35, 0.05);
  plosnato(natpis('POBJEDA', '#35c8ff', '#ffffff'), 2.6, 0.65, 0, -7.5, 0.05);
  const pehar = new T.Group(); pehar.position.set(0, 0, W(600, 105)[1]); sc.add(pehar);
  const zlato = mat(0xffc21a, 0.45);
  dodaj(pehar, new T.CylinderGeometry(0.34, 0.4, 0.18, 20), zlato, 0, 0.1, 0); dodaj(pehar, new T.CylinderGeometry(0.08, 0.08, 0.4, 10), zlato, 0, 0.38, 0);
  dodaj(pehar, new T.CylinderGeometry(0.46, 0.14, 0.62, 20), zlato, 0, 0.86, 0);
  [-1, 1].forEach(d => dodaj(pehar, new T.TorusGeometry(0.22, 0.05, 8, 20), zlato, d * 0.44, 0.92, 0));

  /* panoramski kotač */
  const kotac = new T.Group(), postolje = new T.Group(); postolje.position.set(-5, 0, -7.4); postolje.scale.setScalar(0.85); sc.add(postolje);
  kotac.position.y = 2.1; postolje.add(kotac);
  [-1, 1].forEach(d => { dodaj(postolje, new T.BoxGeometry(0.13, 2.3, 0.13), mat(0x8a7bd8), d * 0.5, 1.05, -0.15).rotation.z = d * 0.42; });
  dodaj(kotac, new T.TorusGeometry(1.6, 0.06, 8, 48), mat(0xff4fbd, 0.8)); dodaj(kotac, new T.TorusGeometry(1.0, 0.04, 8, 40), mat(0x35c8ff, 0.8));
  const kabine = [];
  for (let i = 0; i < 8; i++) {
    const a = i * PI / 4;
    dodaj(kotac, new T.BoxGeometry(3.2, 0.04, 0.04), mat(0xb9a8ff, 0.4)).rotation.z = a;
    const k = new T.Group(); k.position.set(Math.cos(a) * 1.6, Math.sin(a) * 1.6, 0.12); kotac.add(k);
    dodaj(k, new T.BoxGeometry(0.42, 0.34, 0.3), mat([0xffd23f, 0xff4060, 0x3fd16a, 0x35c8ff][i % 4], 0.4), 0, -0.2, 0); kabine.push(k);
  }

  /* vrtuljak */
  const vrt = new T.Group(); vrt.position.set(5.2, 0, -7.4); vrt.scale.setScalar(0.9); sc.add(vrt);
  dodaj(vrt, new T.CylinderGeometry(1.35, 1.45, 0.25, 32), mat(0x6d4bd1, 0.35), 0, 0.12, 0);
  dodaj(vrt, new T.CylinderGeometry(0.18, 0.18, 1.7, 12), mat(0xffd23f, 0.4), 0, 1.05, 0);
  dodaj(vrt, new T.ConeGeometry(1.55, 0.8, 32), new T.MeshPhongMaterial({ map: pruge('#c02a9c'), emissive: 0x331133 }), 0, 2.3, 0);
  const konji = [];
  for (let i = 0; i < 6; i++) {
    const a = i * PI / 3, k = new T.Group(); k.position.set(Math.cos(a) * 1.0, 0.8, Math.sin(a) * 1.0); k.rotation.y = -a - PI / 2; vrt.add(k);
    dodaj(k, new T.CylinderGeometry(0.025, 0.025, 1.3, 6), mat(0xffffff), 0, 0.35, 0);
    const t = dodaj(k, new T.SphereGeometry(0.22, 12, 10), mat([0xffffff, 0xffd23f, 0xff8ad0][i % 3], 0.35)); t.scale.set(1.5, 0.9, 0.8);
    dodaj(k, new T.SphereGeometry(0.13, 10, 8), t.material, 0.33, 0.2, 0); konji.push(k);
  }

  /* kolica s balonima dolje, zvijezde, mjesec, leteći baloni */
  const balon = (g, b, x, y, z) => { const o = dodaj(g, new T.SphereGeometry(0.28, 14, 12), mat(b, 0.45), x, y, z); o.scale.y = 1.2; return o; };
  const snopovi = [];
  [-4.2, 4.2].forEach((x, s) => {
    dodaj(sc, new T.BoxGeometry(0.9, 0.55, 0.7), mat(s ? 0x2f9bff : 0xff4f6d, 0.3), x, 0.3, 5.6);
    [0xffd23f, 0xff4fbd, 0x3fd16a, 0x35c8ff].forEach((b, i) => snopovi.push(balon(sc, b, x + (i - 1.5) * 0.28, 1.4 + (i % 2) * 0.4, 5.6)));
  });
  const leteci = [...Array(8)].map((_, i) => balon(sc, [0xff4060, 0xffd23f, 0x35c8ff, 0xff4fbd][i % 4], (i % 2 ? 1 : -1) * (5.2 + i % 3), i, -8 + i * 2.1));
  const zv = []; for (let i = 0; i < 700; i++) { const a = Math.random() * PI * 2, d = 18 + Math.random() * 35; zv.push(Math.cos(a) * d, 1 + Math.random() * 14, Math.sin(a) * d); }
  const zg = new T.BufferGeometry(); zg.setAttribute('position', new T.Float32BufferAttribute(zv, 3));
  const zvijezde = new T.Points(zg, new T.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false })); sc.add(zvijezde);
  dodaj(sc, new T.SphereGeometry(1.1, 24, 18), svj(0xfff3c4), 6, 4, -16);

  /* vatromet */
  const rakete = [];
  const prasak = () => {
    const x = (Math.random() - 0.5) * 8, y = 2 + Math.random() * 3, z = -8 + Math.random() * 7, v = [], poz = new Float32Array(180);
    for (let i = 0; i < 60; i++) { const a = Math.random() * PI * 2, b = Math.acos(2 * Math.random() - 1), s = 1.2 + Math.random() * 1.6; v.push(Math.sin(b) * Math.cos(a) * s, Math.cos(b) * s, Math.sin(b) * Math.sin(a) * s); poz.set([x, y, z], i * 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(poz, 3));
    const o = new T.Points(g, new T.PointsMaterial({ color: new T.Color().setHSL(Math.random(), 1, 0.65), size: 4, sizeAttenuation: false, transparent: true }));
    sc.add(o); rakete.push({ o, v, t: 0 });
  };

  const karte = window.KARTE.napravi(T, sc, kam, GLAZBA.zvuk);

  /* figure na stazi */
  const igraci = [0, 1].map(e => {
    const g = new T.Group(); sc.add(g); g.visible = false;
    const prsten = dodaj(sc, new T.TorusGeometry(0.66, 0.07, 8, 32), svj(BOJA[e])); prsten.rotation.x = -PI / 2;
    return { g, prsten, figura: null, sad: 0, cilj: 0, t: 0 };
  });
  const mjesto = (e, n) => { const [x, z] = W(...PUT[e][n]); return new T.Vector3(x + (n === 4 || n === 12 ? (e ? 0.55 : -0.55) : 0), 0.2, z + (n && n % 4 === 0 ? 0.7 : 0)); };

  let na = 0, kraj = false, vidljivo = true, prije = 0, sljedeci = 0, prati = true, prvi = true;
  const sad = new T.Vector3(); let sadD = 30, sadK = 0, cijela = 30, sirina = 0, visina = 0, ploca = -1;
  const NAGIB = 0.96;
  const postavi = (c, d, kut) => { kam.position.set(c.x + Math.sin(kut) * Math.cos(NAGIB) * d, Math.sin(NAGIB) * d, c.z + Math.cos(kut) * Math.cos(NAGIB) * d); kam.lookAt(c); };
  const tocke = [...rubovi.filter((_, i) => i !== 8 && i !== 9).map(([x, z]) => new T.Vector3(x, 0, z)), new T.Vector3(-3, 0, 10), new T.Vector3(3, 0, 10), new T.Vector3(0, 1.5, -8.4), ...[-5.8, 5.8].flatMap(x => [new T.Vector3(x, 0, -5.6), new T.Vector3(x, 0, 9.2)])];
  const srediste = new T.Vector3(0, 0, 0.5);
  /* cijela tabla stane u dio zaslona iznad ploče s gumbima */
  const uklopi = () => {
    const dno = -1 + 2 * ploca / visina + 0.02;
    for (cijela = 14; cijela < 120; cijela += 0.5) {
      postavi(srediste, cijela, 0); kam.updateMatrixWorld();
      if (tocke.every(p => { const v = p.clone().project(kam); return Math.abs(v.x) < 0.99 && v.y < 0.96 && v.y > dno; })) break;
    }
  };
  /* kao u Ne budi tatu: jedan prst pomiče, dva zumiraju i okreću */
  const prsti = new Map(); let razmak = 0, smjer = 0;
  const c = r.domElement;
  /* zadano izbliza; gumb bira cijelu tablu, a nakon ručnog pomicanja vraća praćenje */
  let cijelaTabla = false;
  const ikona = () => { natrag.textContent = !prati ? '🎯' : cijelaTabla ? '🔍' : '🗺️'; };
  const rucno = () => { prati = false; ikona(); };
  const zaprati = () => { prati = true; ikona(); };
  natrag.onclick = () => { if (!prati) prati = true; else cijelaTabla = !cijelaTabla; ikona(); };
  const blizina = () => Math.min(cijela, Math.max(11, 7.4 / (0.65 * kam.aspect)));

  /* ---------- uvod ---------- */
  const stil = document.createElement('style');
  stil.textContent = '#uvod{position:fixed;inset:0;z-index:8;display:flex;flex-direction:column;justify-content:space-between;align-items:center;padding:48px 14px 30px;box-sizing:border-box;touch-action:none}'
    + '#uvod h2{margin:0;font-size:38px;line-height:1.1;color:#ffd23f;text-shadow:0 0 18px #ff4fbd,0 3px 0 #201040}#uvod p{margin:8px 0;font-size:21px;text-shadow:0 2px 6px #000}'
    + '#uvod button{font:inherit;font-weight:700;border:0;border-radius:16px;padding:13px 22px;margin:6px;background:#ffd23f;color:#201040}#uvod button.tiho{background:rgba(45,36,102,.9);color:#fff}'
    + 'body.uvod #e,body.uvod #tabla button{visibility:hidden}';
  document.head.append(stil);
  const el = (tag, tekst, klasa) => { const x = document.createElement(tag); if (tekst) x.textContent = tekst; if (klasa) x.className = klasa; return x; };
  const sloj = el('div'); sloj.id = 'uvod';
  const vrh = el('div'), dno = el('div'), opis = el('p', 'Noćni lunapark čeka');
  vrh.append(el('h2', 'PORODIČNI DVOBOJ'), opis);
  const ulaz = el('button', '🎟️ Uđi u lunapark'), preskoci = el('button', 'Preskoči ⏭', 'tiho');
  dno.append(ulaz, preskoci); sloj.append(vrh, dno); document.body.append(sloj); document.body.classList.add('uvod');
  let uvod = { t: 0, leti: false, glumci: [], prasak: 0 };
  const zavrsiUvod = skok => {
    if (!uvod) return;
    uvod.glumci.forEach(g => sc.remove(g)); uvod = null; sloj.remove(); document.body.classList.remove('uvod');
    igraci.forEach(p => { p.g.visible = p.g.children.length > 0; });
    if (skok) prvi = true;
  };
  preskoci.onclick = () => zavrsiUvod(true);
  ulaz.onclick = () => {
    uvod.leti = true; uvod.t = 0; ulaz.remove(); GLAZBA.zvuk('stand');
    if (!modeli) modeli = window.FIGURE.slike(true) || {};
    [4, 5, 6].forEach(n => { if (!modeli[n]) return; const m = modeli[n].clone(); m.scale.setScalar(0.72); m.rotation.x = -0.3; m.visible = false; sc.add(m); uvod.glumci.push(m); });
  };
  /* [sekunda, x, z, udaljenost (dio cijele table), kut] */
  const KADROVI = [[0, 0, 0.5, 1.7, -1.3], [3.5, 0, 0, 1.0, -0.35], [6, -2, -4, 0.5, 0.55], [8.5, 0, -4.5, 0.48, -0.4], [11, 0, 7.6, 0, 0], [13.5, 0, 7.6, 0, 0]];
  const uvodniKadar = (dt, t) => {
    if (uvod.leti) uvod.t += dt;
    const s = uvod.t;
    let i = 0; while (i < KADROVI.length - 2 && s > KADROVI[i + 1][0]) i++;
    const a = KADROVI[i], b = KADROVI[i + 1], u = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0]))), m = u * u * (3 - 2 * u);
    const l = n => a[n] + (b[n] - a[n]) * m, dalj = k => k[3] ? k[3] * cijela : blizina();
    sad.set(l(1), 0, l(2)); sadD = dalj(a) + (dalj(b) - dalj(a)) * m; sadK = uvod.leti ? l(4) : -1.3 + Math.sin(t * 0.25) * 0.5;
    igraci.forEach(p => { p.g.visible = false; });
    if (!uvod.leti) return;
    opis.textContent = s < 3.5 ? 'Noćni lunapark otvara vrata…' : s < 6 ? 'Šest šatora s izazovima' : s < 8.5 ? 'Jedan pehar' : s < 11 ? 'Dvije ekipe…' : 'Djeca protiv roditelja!';
    if (s < 6 && t > uvod.prasak) { prasak(); uvod.prasak = t + 0.4; }
    uvod.glumci.forEach((g, n) => {
      const v = Math.max(0, Math.min(1, (s - 8.6 - n * 0.35) / 2));
      g.visible = v > 0; g.position.set((n - 1) * 1.9, 0.2 + Math.abs(Math.sin(v * PI * 3)) * 0.7 + (v === 1 ? Math.abs(Math.sin(t * 5 + n)) * 0.25 : 0), 14 - 4.6 * v);
    });
    if (s > 13.5) zavrsiUvod(false);
  };
  const par = () => { const [a, b] = [...prsti.values()]; return [Math.hypot(b.x - a.x, b.y - a.y), Math.atan2(b.y - a.y, b.x - a.x)]; };
  const granice = () => { sad.x = Math.max(-6, Math.min(6, sad.x)); sad.z = Math.max(-10, Math.min(11, sad.z)); sadD = Math.max(7, Math.min(cijela * 1.6, sadD)); };
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); prsti.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (prsti.size === 2) [razmak, smjer] = par(); });
  c.addEventListener('pointermove', e => {
    const p = prsti.get(e.pointerId); if (!p) return;
    if (prsti.size === 1 && !p.vuce && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 10) return;
    p.vuce = true; rucno();
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (prsti.size === 1) {
      const k = sadD * 0.65 / visina;
      sad.x -= (dx * Math.cos(sadK) + dy * Math.sin(sadK) / Math.sin(NAGIB)) * k;
      sad.z -= (-dx * Math.sin(sadK) + dy * Math.cos(sadK) / Math.sin(NAGIB)) * k;
    } else if (prsti.size === 2) {
      const [d, s] = par(); sadD *= razmak / Math.max(d, 1);
      sadK += Math.atan2(Math.sin(s - smjer), Math.cos(s - smjer)); razmak = d; smjer = s;
    }
    granice();
  });
  ['pointerup', 'pointercancel'].forEach(n => c.addEventListener(n, e => prsti.delete(e.pointerId)));
  c.addEventListener('wheel', e => { e.preventDefault(); rucno(); sadD *= e.deltaY > 0 ? 1.1 : 0.9; granice(); }, { passive: false });

  const kadar = ms => {
    requestAnimationFrame(kadar);
    const dt = Math.min((ms - prije) / 1000 || 0, 0.05), t = ms / 1000; prije = ms;
    if (!vidljivo || document.hidden) return;
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    const ph = uvod ? 0 : Math.min(document.getElementById('e').offsetHeight, h * 0.6);
    if (w !== sirina || h !== visina || Math.abs(ph - ploca) > 4) {
      sirina = w; visina = h; ploca = ph; r.setSize(w, h); kam.aspect = w / h;
      kam.clearViewOffset(); kam.setViewOffset(w, h, 0, ph / 2, w, h); uklopi();
    }

    kotac.rotation.z = t * 0.25; kabine.forEach(k => { k.rotation.z = -kotac.rotation.z; });
    vrt.rotation.y = t * 0.6; konji.forEach((k, i) => { k.position.y = 0.8 + Math.sin(t * 3 + i * 1.7) * 0.16; });
    zarulje.forEach((m, i) => m.color.setHex([0xffd23f, 0xff4fbd, 0x35c8ff][(i + Math.floor(t * 3)) % 3]));
    zastave.forEach((z, i) => { z.rotation.y = Math.sin(t * 4 + i) * 0.35; });
    snopovi.forEach((b, i) => { b.position.y = 1.4 + (i % 2) * 0.4 + Math.sin(t * 2 + i) * 0.1; });
    leteci.forEach((b, i) => { b.position.y += dt * (0.4 + i * 0.05); if (b.position.y > 9) b.position.y = -1; });
    pehar.rotation.y = t; zvijezde.material.size = 2 + Math.sin(t * 2) * 0.5;

    let hoda = null;
    igraci.forEach((p, e) => {
      let poz = mjesto(e, p.sad);
      if (p.sad !== p.cilj) {
        const dalje = p.sad + Math.sign(p.cilj - p.sad);
        p.t += dt / 0.42; hoda = p;
        const k = Math.min(p.t, 1);
        poz.lerp(mjesto(e, dalje), k); poz.y += Math.sin(k * PI) * 1.1;
        if (p.t >= 1) { p.sad = dalje; p.t = 0; GLAZBA.zvuk('skok'); }
      } else poz.y += Math.abs(Math.sin(t * (e === na ? 5 : 2))) * (e === na || kraj ? 0.14 : 0.03);
      p.g.position.copy(poz); p.g.rotation.order = 'YXZ'; p.g.rotation.y = sadK + Math.sin(t * 1.4 + e * 2) * 0.18 - 0.25;
      p.prsten.visible = p.g.visible && e === na && !kraj && p.sad === p.cilj;
      p.prsten.position.set(poz.x, 0.3, poz.z); p.prsten.scale.setScalar(1 + Math.sin(t * 5) * 0.1);
    });

    if (kraj && t > sljedeci) { prasak(); sljedeci = t + 0.45; }
    for (let i = rakete.length - 1; i >= 0; i--) {
      const q = rakete[i], a = q.o.geometry.attributes.position;
      q.t += dt;
      for (let j = 0; j < 60; j++) a.setXYZ(j, a.getX(j) + q.v[j * 3] * dt, a.getY(j) + (q.v[j * 3 + 1] - q.t * 1.4) * dt, a.getZ(j) + q.v[j * 3 + 2] * dt);
      a.needsUpdate = true; q.o.material.opacity = 1 - q.t / 1.6;
      if (q.t > 1.6) { sc.remove(q.o); q.o.geometry.dispose(); q.o.material.dispose(); rakete.splice(i, 1); }
    }

    /* kamera: izbliza uz figure; ručno pomaknut pogled ostaje do 🎯 ili idućeg poteza */
    if (uvod) uvodniKadar(dt, t);
    else if (prati) {
      const meta = new T.Vector3();
      let d = blizina();
      if (karte.slaze()) { meta.copy(srediste); d = cijela; }
      else if (hoda) { meta.copy(hoda.g.position).setY(0); meta.z -= 1; if (cijelaTabla) d = cijela * 0.55; }
      else if (cijelaTabla) { meta.copy(srediste); d = cijela; }
      else if (karte.meta()) { meta.copy(karte.meta()); d = Math.max(d, 14); }
      else {
        const [a, b] = igraci.map(p => p.g), moj = igraci[na].g;
        if (a.visible && b.visible && a.position.distanceTo(b.position) < 5) meta.copy(a.position).add(b.position).multiplyScalar(0.5);
        else if (moj.visible) meta.copy(moj.position);
        else meta.set(0, 0, 9.4);
        meta.y = 0; meta.z -= 1.8;
      }
      const k = prvi ? 1 : Math.min(dt * 3, 1); prvi = false;
      sad.lerp(meta, k); sadD += (d - sadD) * k; sadK -= Math.atan2(Math.sin(sadK), Math.cos(sadK)) * k;
    }
    postavi(sad, sadD, sadK);
    karte.kadar(dt, h, ph);
    r.render(sc, kam);
  };
  requestAnimationFrame(kadar);

  let modeli = null, ucitano = false;
  return {
    slika() { r.render(sc, kam); return r.domElement.toDataURL('image/jpeg', 0.8); },
    stanje(s) {
      if (!modeli) modeli = window.FIGURE.slike(true) || {};
      na = s.na;
      if (s.kraj && !kraj) GLAZBA.zvuk('pobjeda');
      kraj = s.kraj;
      karte.stanje(s.karte, !uvod && vidljivo);
      igraci.forEach((p, e) => {
        const f = s.figure[e];
        if (f !== p.figura) {
          p.figura = f; p.g.clear();
          if (modeli[f]) { const m = modeli[f].clone(); m.scale.setScalar(0.62); m.rotation.x = -0.3; p.g.add(m); }
          p.g.visible = !!modeli[f];
        }
        const c = s.poz[e];
        if (ucitano && c !== p.cilj && !prsti.size) zaprati();
        if (!ucitano || c < p.cilj) { p.sad = c; p.t = 0; }
        p.cilj = c;
      });
      ucitano = s.igra;
    },
    vidi(da) { vidljivo = da; host.style.display = da ? '' : 'none'; document.body.classList.toggle('tabla3d', da); },
    mala(da) { document.body.classList.toggle('pitanje', da); },
    zvuk: GLAZBA.zvuk
  };
}
window.TABLA = { napravi };
})();
