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

/* ---------- glazba: vlastiti vašarski valcer, sintetiziran u pregledniku ---------- */
const GLAZBA = (() => {
  let ac, glavni, sat, korak = 0, kad = 0, tiho = false;
  try { tiho = localStorage.getItem('pd-tiho') === '1'; } catch (e) {}
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const ton = (n, t, traje, glas, tip) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = tip || 'triangle'; o.frequency.value = hz(n);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(glas, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + traje);
    o.connect(g); g.connect(glavni); o.start(t); o.stop(t + traje + 0.05);
  };
  const MEL = [76,79,84, 83,81,79, 77,81,86, 84,83,81, 79,76,79, 81,79,77, 74,77,83, 84,0,0,
               81,84,88, 86,84,81, 79,83,86, 84,0,79, 77,81,84, 83,79,74, 72,76,79, 84,0,0];
  const BAS = [48,48,53,53,48,53,55,48, 53,53,55,48,53,55,48,48];
  const DUR = 0.22;
  const sviraj = () => {
    while (kad < ac.currentTime + 0.4) {
      const n = korak % MEL.length, takt = Math.floor(n / 3) % BAS.length, b = BAS[takt];
      if (MEL[n]) { ton(MEL[n], kad, DUR * 1.5, 0.09, 'square'); ton(MEL[n] + 12, kad, DUR, 0.035); }
      if (n % 3 === 0) ton(b, kad, DUR * 1.6, 0.22);
      else { ton(b + 16, kad, DUR * 0.6, 0.05); ton(b + 19, kad, DUR * 0.6, 0.05); }
      kad += DUR; korak++;
    }
  };
  const kreni = () => {
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      ac = new A(); glavni = ac.createGain(); glavni.gain.value = tiho ? 0 : 0.5;
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3200; glavni.connect(f); f.connect(ac.destination);
    }
    if (ac.state === 'suspended' && !document.hidden) ac.resume();
    if (!sat) { kad = ac.currentTime + 0.1; sat = setInterval(sviraj, 120); }
  };
  const zvuk = v => {
    if (!ac) return; const t = ac.currentTime + 0.01;
    const niz = { tocno: [72,76,79,84], netocno: [52,46], skok: [79], stand: [67,72,76,79,76,84], pobjeda: [72,72,72,76,79,76,79,84,88] }[v] || [];
    niz.forEach((n, i) => ton(n, t + i * 0.11, v === 'skok' ? 0.1 : 0.28, v === 'skok' ? 0.1 : 0.22, v === 'netocno' ? 'sawtooth' : 'square'));
  };
  const utisaj = () => { tiho = !tiho; try { localStorage.setItem('pd-tiho', tiho ? '1' : '0'); } catch (e) {} if (glavni) glavni.gain.value = tiho ? 0 : 0.5; return tiho; };
  document.addEventListener('pointerdown', kreni);
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  return { zvuk, utisaj, tiho: () => tiho };
})();

/* ---------- 3D ---------- */
function napravi(host) {
  const prazno = { stanje() {}, vidi() {}, mala() {}, zvuk: GLAZBA.zvuk };
  let r;
  try { r = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { return prazno; }
  const T = THREE;
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); r.setClearColor(0x0b0824);
  host.append(r.domElement);
  const zvucnik = document.createElement('button'); zvucnik.textContent = GLAZBA.tiho() ? '🔇' : '🎵';
  zvucnik.onclick = () => { zvucnik.textContent = GLAZBA.utisaj() ? '🔇' : '🎵'; }; host.append(zvucnik);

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
  const kotac = new T.Group(), postolje = new T.Group(); postolje.position.set(-4.3, 0, -4.3); postolje.scale.setScalar(0.85); sc.add(postolje);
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
  const vrt = new T.Group(); vrt.position.set(4.3, 0, -4.3); vrt.scale.setScalar(0.9); sc.add(vrt);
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
  const zv = []; for (let i = 0; i < 400; i++) zv.push((Math.random() - 0.5) * 70, 1 + Math.random() * 14, -12 - Math.random() * 30);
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

  /* figure na stazi */
  const igraci = [0, 1].map(e => {
    const g = new T.Group(); sc.add(g); g.visible = false;
    const prsten = dodaj(sc, new T.TorusGeometry(0.66, 0.07, 8, 32), svj(BOJA[e])); prsten.rotation.x = -PI / 2;
    return { g, prsten, figura: null, sad: 0, cilj: 0, t: 0 };
  });
  const mjesto = (e, n) => { const [x, z] = W(...PUT[e][n]); return new T.Vector3(x + (n === 4 || n === 12 ? (e ? 0.55 : -0.55) : 0), 0.2, z + (n && n % 4 === 0 ? 0.7 : 0)); };

  let na = 0, kraj = false, blizu = false, vidljivo = true, prvi = true, prije = 0, sljedeci = 0;
  const meta = new T.Vector3(), sad = new T.Vector3(); let daljina = 30, sadD = 30, cijela = 30, sirina = 0, visina = 0;
  const NAGIB = 0.98, smjer = new T.Vector3(0, Math.sin(NAGIB), Math.cos(NAGIB));
  const postavi = (c, d) => { kam.position.copy(smjer).multiplyScalar(d).add(c); kam.lookAt(c); };
  const tocke = [...rubovi.map(([x, z]) => new T.Vector3(x, 0, z)), new T.Vector3(0, 0, 9.7), new T.Vector3(0, 1.5, -8.4)];
  const srediste = new T.Vector3(0, 0, 0.5);
  const uklopi = () => {
    for (cijela = 14; cijela < 90; cijela += 0.5) {
      postavi(srediste, cijela); kam.updateMatrixWorld();
      if (tocke.every(p => { const v = p.clone().project(kam); return Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.98; })) break;
    }
  };
  r.domElement.onclick = () => { blizu = !blizu; };

  const kadar = ms => {
    requestAnimationFrame(kadar);
    const dt = Math.min((ms - prije) / 1000 || 0, 0.05), t = ms / 1000; prije = ms;
    if (!vidljivo || document.hidden) return;
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    if (w !== sirina || h !== visina) { sirina = w; visina = h; r.setSize(w, h); kam.aspect = w / h; kam.updateProjectionMatrix(); uklopi(); }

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
      p.g.position.copy(poz); p.g.rotation.y = Math.sin(t * 1.4 + e * 2) * 0.18 - 0.25;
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

    /* kamera: cijela tabla, a približi se dok figura skače (ili na dodir) */
    const prati = hoda || (blizu && igraci[na].g.visible ? igraci[na] : null);
    if (prati) { meta.copy(prati.g.position).setY(0); daljina = cijela * 0.48; }
    else { meta.copy(srediste); daljina = cijela; }
    const k = prvi ? 1 : Math.min(dt * 3, 1); prvi = false;
    sad.lerp(meta, k); sadD += (daljina - sadD) * k; postavi(sad, sadD);
    r.render(sc, kam);
  };
  requestAnimationFrame(kadar);

  let modeli = null, ucitano = false;
  return {
    stanje(s) {
      if (!modeli) modeli = window.FIGURE.slike(true) || {};
      na = s.na;
      if (s.kraj && !kraj) GLAZBA.zvuk('pobjeda');
      kraj = s.kraj;
      igraci.forEach((p, e) => {
        const f = s.figure[e];
        if (f !== p.figura) {
          p.figura = f; p.g.clear();
          if (modeli[f]) { const m = modeli[f].clone(); m.scale.setScalar(0.62); m.rotation.x = -0.3; p.g.add(m); }
          p.g.visible = !!modeli[f];
        }
        const c = s.poz[e];
        if (!ucitano || c < p.cilj) { p.sad = c; p.t = 0; }
        p.cilj = c;
      });
      ucitano = s.igra;
    },
    vidi(da) { vidljivo = da; host.style.display = da ? '' : 'none'; },
    mala(da) { host.classList.toggle('mala', da); },
    zvuk: GLAZBA.zvuk
  };
}
window.TABLA = { napravi };
})();
