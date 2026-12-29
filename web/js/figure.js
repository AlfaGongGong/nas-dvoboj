/* Vinilne igračke u vagončićima. FIGURE.slike() vraća sličicu za svaku figuru. */
window.FIGURE = { slike(samoModeli) {
  try {
    const T = THREE, PI = Math.PI;
    const dodaj = (g, geo, boja, x, y, z) => { const m = new T.Mesh(geo, new T.MeshPhongMaterial({ color: boja, shininess: 90, specular: 0x777777 })); m.position.set(x, y, z); g.add(m); return m; };
    const kugla = (g, r, b, x, y, z) => dodaj(g, new T.SphereGeometry(r, 24, 18), b, x, y, z);
    const kocka = (g, w, h, d, b, x, y, z) => dodaj(g, new T.BoxGeometry(w, h, d), b, x, y, z);
    const valjak = (g, r, h, b, x, y, z) => dodaj(g, new T.CylinderGeometry(r, r, h, 24), b, x, y, z);
    const prsten = (g, r, c, b, x, y, z, luk) => dodaj(g, new T.TorusGeometry(r, c, 10, 32, luk || PI * 2), b, x, y, z);
    const kapa = (g, b, dio) => { dodaj(g, new T.SphereGeometry(1.0, 28, 18, 0, PI * 2, 0, PI * dio), b, 0, 2.18, -0.05).rotation.x = -0.35; };
    const figura = o => {
      const g = new T.Group();
      kocka(g, 2.1, 0.7, 1.5, o.auto, 0, 0.55, 0);
      valjak(g, 0.35, 1.5, o.auto, 1.05, 0.55, 0).rotation.x = PI / 2;
      kocka(g, 2.2, 0.12, 1.56, 0xffd23f, 0, 0.92, 0);
      [-0.7, 0.7].forEach(x => [-0.78, 0.78].forEach(z => { valjak(g, 0.27, 0.16, 0x22202c, x, 0.2, z).rotation.x = PI / 2; valjak(g, 0.1, 0.18, 0xdfe3ea, x, 0.2, z).rotation.x = PI / 2; }));
      g.userData.kola = g.children.length;
      kugla(g, 0.55, o.trup, 0, 1.15, 0);
      [-1, 1].forEach(d => kugla(g, 0.17, 0xffd3ae, d * 0.62, 1.08, 0.5));
      kugla(g, 0.95, 0xffd3ae, 0, 2.15, 0);
      [-1, 1].forEach(d => { kugla(g, 0.13, 0x14101c, d * 0.33, 2.14, 0.9).scale.set(1, 1.35, 0.6); kugla(g, 0.04, 0xffffff, d * 0.33 + 0.04, 2.22, 1); kugla(g, 0.12, 0xff9aa8, d * 0.55, 1.9, 0.76).scale.z = 0.3; });
      prsten(g, 0.16, 0.035, 0x8a2b3f, 0, 1.87, 0.91, PI).rotation.z = PI;
      return g;
    };
    const dani = figura({ auto: 0x6f8040, trup: 0x8c2b32 });
    kapa(dani, 0x5a3b22, 0.36); kapa(dani, 0x3b3f46, 0.3); prsten(dani, 1.02, 0.07, 0x191a20, 0, 2.2, 0, PI);
    [-1, 1].forEach(d => valjak(dani, 0.3, 0.22, 0x191a20, d * 1.0, 2.12, 0).rotation.z = PI / 2);
    [1.3, 1.05].forEach(y => prsten(dani, 0.5, 0.035, 0x26232b, 0, y, 0).rotation.x = PI / 2);
    const ira = figura({ auto: 0xff4fbd, trup: 0x6d4bd1 });
    kapa(ira, 0x4a2a1a, 0.34); kapa(ira, 0x6d4bd1, 0.28); kocka(ira, 0.9, 0.09, 0.65, 0xffd23f, 0.3, 2.9, 0.75).rotation.y = 0.5;
    [-1, 1].forEach(d => [0, 1, 2, 3, 4].forEach(i => kugla(ira, 0.2 - i * 0.016, 0x4a2a1a, d * (0.98 + i * 0.05), 2.05 - i * 0.26, 0)));
    prsten(ira, 0.38, 0.05, 0xffd23f, 0, 1.3, 0.42); valjak(ira, 0.07, 0.55, 0x33333d, 0.78, 1.25, 0.55).rotation.z = -0.4; kugla(ira, 0.18, 0xc9ced8, 0.9, 1.55, 0.55);
    const jasa = figura({ auto: 0x2b2a36, trup: 0x1c1a20 });
    kapa(jasa, 0xb3222e, 0.32);
    [-1, 1].forEach(d => kocka(jasa, 0.46, 0.27, 0.09, 0x0d0d12, d * 0.33, 2.17, 0.99)); kocka(jasa, 0.22, 0.05, 0.07, 0x0d0d12, 0, 2.24, 1);
    kugla(jasa, 0.55, 0x3a2a22, 0, 1.52, 0.55).scale.set(1.2, 0.65, 0.75);
    const git = new T.Group(); git.position.set(0.85, 0.75, 0.85); git.rotation.z = -0.7; jasa.add(git);
    kugla(git, 0.34, 0xd62f3c, 0, 0, 0).scale.z = 0.25; kugla(git, 0.25, 0xd62f3c, 0, 0.32, 0).scale.z = 0.3; kocka(git, 0.1, 0.9, 0.08, 0x6b4226, 0, 0.9, 0);
    /* Dani i Ira zajedno: jedna šira kolica */
    const dvoje = new T.Group(), kola = new T.Group();
    figura({ auto: 0x7a4be0, trup: 0 }).children.slice(0, dani.userData.kola).forEach(c => kola.add(c));
    kocka(kola, 1.05, 0.7, 0.03, 0x6f8040, -0.53, 0.55, 0.77); kocka(kola, 1.05, 0.7, 0.03, 0xff4fbd, 0.53, 0.55, 0.77);
    kola.scale.x = 1.3; dvoje.add(kola);
    [[dani, -0.82], [ira, 0.82]].forEach(([f, x]) => { const o = new T.Group(); f.children.slice(f.userData.kola).forEach(c => o.add(c.clone())); o.scale.setScalar(0.74); o.position.set(x, 0.32, 0); dvoje.add(o); });

    const gost = b => { const g = figura({ auto: b, trup: b }); kapa(g, 0x7a4a24, 0.34); kapa(g, b, 0.22); kugla(g, 0.14, 0xfff4d6, 0, 3.2, -0.3); return g; };

    if (samoModeli) return { 0: gost(0xff4f6d), 1: gost(0x2f9bff), 2: gost(0x3fd16a), 4: dani, 5: ira, 6: jasa, 45: dvoje };
    const r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(200, 240);
    const k = new T.PerspectiveCamera(34, 200 / 240, 0.1, 50); k.position.set(2.4, 3, 7.4); k.lookAt(0, 1.6, 0);
    const out = {};
    [[0, gost(0xff4f6d)], [1, gost(0x2f9bff)], [2, gost(0x3fd16a)], [4, dani], [5, ira], [6, jasa]].forEach(([n, f]) => {
      const s = new T.Scene(); s.add(new T.HemisphereLight(0xffffff, 0x4a3a70, 0.95));
      const l = new T.DirectionalLight(0xffffff, 0.55); l.position.set(3, 5, 6); s.add(l); s.add(f);
      r.render(s, k); out[n] = r.domElement.toDataURL();
    });
    r.dispose(); r.forceContextLoss();
    return out;
  } catch (e) { return {}; }
} };
