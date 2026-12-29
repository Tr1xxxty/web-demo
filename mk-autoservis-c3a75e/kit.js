window.SCENE_KIT = (() => {
  const wheel = (a, p, x, y, z, r = 0.42) => {
    const g = a.group(x, y, z, p), spin = a.group(0, 0, 0, g);
    a.torus(r * 0.76, r * 0.25, a.mat('#15161a', 0.85), 0, 0, 0, spin);
    for (const s of [-1, 1]) a.torus(r * 0.55, r * 0.04, a.mat('#cfd4da', 0.25, 0.95), 0, 0, s * r * 0.17, spin);
    const hub = a.cyl(r * 0.16, r * 0.16, r * 0.4, a.mat('#e8ebee', 0.2, 0.95), 0, 0, 0, spin); hub.rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) { const s = a.group(0, 0, 0, spin); s.rotation.z = (i * Math.PI * 2) / 5; a.box(r * 0.13, r * 0.46, r * 0.14, a.mat('#dde1e6', 0.25, 0.95), 0, r * 0.33, 0, s); }
    g.userData.spin = spin; return g;
  };
  const car = (a, p, paint) => {
    const g = a.group(0, 0, 0, p), parts = [], wheels = [];
    const part = (o, x, y, z) => { o.userData.away = a.V(x, y, z); parts.push(o); return o; };
    const paintM = a.mat(paint, 0.22, 0.55), dark = a.mat('#22262c', 0.6, 0.4), glass = a.mat('#9fd4ee', 0.05, 0.6);
    part(a.box(2.5, 0.16, 1.05, dark, 0, 0.34, 0, g), 0, -0.02, 0);
    part(a.extrude(a.shape([[-1.38, 0.38], [-1.36, 0.72], [-0.95, 0.8], [0.72, 0.8], [1.3, 0.68], [1.42, 0.4]]), 1.1, paintM, 0, 0, 0, g, 0.07), 0, 0.55, 0);
    part(a.extrude(a.shape([[-0.78, 0.84], [-0.46, 1.24], [0.34, 1.26], [0.82, 0.84]]), 0.94, glass, 0, 0, 0, g, 0.04), 0, 1.15, 0);
    part(a.box(0.86, 0.09, 1.02, paintM, -0.07, 1.31, 0, g), 0, 1.65, 0);
    part(a.box(0.62, 0.42, 0.62, a.mat('#8a929b', 0.35, 0.9), 0.92, 0.55, 0, g), 1.1, 0.75, 0.2);
    for (const s of [-1, 1]) {
      part(a.box(0.62, 0.34, 0.06, paintM, -0.12, 0.62, s * 0.64, g), 0, 0.15, s * 0.75);
      part(a.box(0.07, 0.13, 0.26, a.glow('#fff3b0', 1.6), 1.47, 0.62, s * 0.34, g), 0.75, 0.1, s * 0.2);
      part(a.box(0.07, 0.12, 0.26, a.glow('#ff4130', 1.2), -1.43, 0.62, s * 0.34, g), -0.75, 0.1, s * 0.2);
      for (const x of [-0.86, 0.92]) { const w = part(wheel(a, g, x, 0.34, s * 0.62, 0.34), x > 0 ? 0.45 : -0.45, 0.05, s * 0.85); w.userData.spinRate = 1; wheels.push(w); }
    }
    return { g, parts, wheels };
  };
  return {
    look: { floor: 'concrete', floor1: '#4b5058', gloss: 0.4, arches: 'beam', frame: '#f2b21b', wall: '#20242b' },
    particles: [{ geometry: (a) => new a.T.TorusGeometry(0.34, 0.14, 6, 6), colors: ['#c7ccd4', '#f2b21b', '#8d96a3'], count: 36, size: 0.12, metal: 0.8 }],
    build(a) {
      const X = a.phone ? 1.25 : 2.2;
      const lift = a.group(0, 0, -5.4), c = car(a, lift, a.C.pop);
      for (const s of [-1, 1]) a.box(0.18, 1.5, 0.18, a.mat('#f2b21b', 0.4, 0.3), s * 1.75, 0.75, -5.4);
      c.g.position.y = 0.3;
      const hero = a.group(a.phone ? 0.55 : 2.05, 0.62, a.phone ? 1.4 : 1.5); const hw = wheel(a, hero, 0, 0, 0, a.phone ? 0.34 : 0.62); hero.rotation.y = -0.5;
      const gears = [];
      [[-X - 0.35, 1.55, 0.6, 0.62, 14, 1], [-X - 0.35 + 0.9, 1.0, 0.6, 0.38, 9, -1.55], [-X - 0.6, 2.5, -2.2, 0.45, 12, -1], [X + 0.7, 2.3, -3.6, 0.7, 16, 0.7]].forEach(([x, y, z, r, n, v]) => { const m = a.gear(r, n, 0.14, a.mat('#b9c0ca', 0.3, 0.9), x, y, z); gears.push([m, v]); });
      for (let z = -1.2; z > -10; z -= 2.6) for (const s of [-1, 1]) {
        const rack = a.group(s * (X + 0.6), 0, z);
        for (const y of [0.18, 0.88, 1.58]) { a.box(0.7, 0.05, 1.5, a.mat('#8b929c', 0.4, 0.8), 0, y, 0, rack); for (const dz of [-0.48, 0, 0.48]) if (a.rnd() > 0.2) { const w = wheel(a, rack, 0, y + 0.3, dz, 0.27); w.rotation.y = Math.PI / 2; } }
      }
      a.onFrame((t, P) => {
        const k = a.smooth(Math.sin(Math.min(P, 1.3) * Math.PI * 1.25) ** 2);
        a.assemble(c.parts, k * 0.85);
        lift.rotation.y = -0.55 + P * 1.5;
        for (const w of c.wheels) w.userData.spin.rotation.z = -P * 6 - t * 0.6;
        hw.userData.spin.rotation.z = -t * 0.7 - P * 9;
        for (const [m, v] of gears) m.rotation.z = (t * 0.35 + P * 3) * v;
      });
    },
    props: {
      wheel: (a, p) => { const w = wheel(a, p, 0, 0, 0, 0.5); w.rotation.y = -0.5; },
      disc: (a, p) => { const d = a.cyl(0.45, 0.45, 0.09, a.mat('#b9bfc7', 0.3, 0.9), 0, 0, 0, p, 48); d.rotation.x = Math.PI / 2 - 0.15; const h = a.cyl(0.16, 0.16, 0.2, a.mat('#555b63', 0.4, 0.8), 0, 0, 0.02, p); h.rotation.x = Math.PI / 2; a.torus(0.4, 0.09, a.mat('#d8342a', 0.3, 0.4), 0, 0, 0, p, 1.7).rotation.z = 0.4; },
      oil: (a, p) => { a.box(0.55, 0.7, 0.3, a.mat(a.C.pop, 0.35, 0.3), 0, 0.35, 0, p, 0.08); a.cyl(0.07, 0.07, 0.14, a.mat('#22262c', 0.5), -0.15, 0.76, 0, p); a.torus(0.12, 0.035, a.mat(a.C.pop, 0.35, 0.3), 0.13, 0.7, 0, p, Math.PI); a.box(0.42, 0.26, 0.32, a.mat('#f4f4f2', 0.6), 0, 0.32, 0, p); },
      battery: (a, p) => { a.box(0.85, 0.5, 0.45, a.mat('#1d2026', 0.5, 0.2), 0, 0.25, 0, p, 0.05); a.box(0.87, 0.16, 0.47, a.mat(a.C.accent, 0.4), 0, 0.3, 0, p); for (const x of [-0.25, 0.25]) a.cyl(0.06, 0.06, 0.12, a.mat('#c9cdd3', 0.2, 1), x, 0.56, 0, p); },
      gear: (a, p) => { a.gear(0.5, 14, 0.16, a.mat('#aeb6c0', 0.28, 0.9), 0, 0, 0, p).rotation.y = 0.4; },
      car: (a, p) => { car(a, p, a.C.pop).g.rotation.y = 0.65; },
    },
  };
})();
