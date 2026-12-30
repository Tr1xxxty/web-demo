window.SCENE_KIT = (() => {
  const P = 'planter_pot_clay';
  const specs = {
    syngonium: 'potted_plant_01', tree: 'potted_plant_02', succulent: 'potted_plant_04',
    anthurium: { pot: P, plant: 'anthurium_botany_01', parts: [0, 1, 3], scale: 1.35 },
    calathea: { pot: P, plant: 'calathea_orbifolia_01', parts: [0, 1, 2], scale: 1.4 },
    fern: { pot: 'brass_pot_01', plant: 'fern_02', parts: [0, 1], scale: 1.3, lip: 0.7, soil: 0.7 },
    vase: 'ceramic_vase_02', pot: P, can: { model: 'watering_can_metal_01', rotY: 1.9 },
  };
  const cache = {};
  const get = async (k) => (await (cache[k] || (cache[k] = Kit.build(specs[k])))).clone(true);
  const leaf = (a) => { const s = new a.T.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(0.42, -0.25, 0.34, 0.25, 0, 0.55); s.bezierCurveTo(-0.34, 0.25, -0.42, -0.25, 0, -0.5); return new a.T.ShapeGeometry(s, 8); };
  const bloom = (a) => { const s = new a.T.Shape(); for (let i = 0; i <= 70; i++) { const u = (i / 70) * Math.PI * 2, r = 0.16 + 0.34 * Math.abs(Math.sin(u * 2.5)) ** 0.55; if (i) s.lineTo(Math.cos(u) * r, Math.sin(u) * r); else s.moveTo(r * Math.cos(u), r * Math.sin(u)); } return new a.T.ShapeGeometry(s); };
  /* монстера и фикус: в библиотеке моделей их нет, листья собраны из форм */
  const blade = (a, pts, color, bend = 1) => {
    const s = new a.T.Shape(); pts(s);
    const g = new a.T.ShapeGeometry(s, 16), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) q.setZ(i, (q.getX(i) ** 2 * 0.55 - (q.getY(i) - 0.4) ** 2 * 0.22) * bend);
    g.computeVertexNormals();
    return new a.T.Mesh(g, a.mat(color, 0.42, 0, { side: a.T.DoubleSide }));
  };
  /* широкое сердце с узкими прорезями от края к жилке и закруглёнными долями */
  /* широкое сердце: три круглые прорези с каждой стороны, доли с мягкими краями */
  const split = (s) => {
    s.moveTo(0, 0.1);
    s.bezierCurveTo(0.2, -0.14, 0.6, -0.02, 0.6, 0.27);
    s.quadraticCurveTo(0.34, 0.24, 0.12, 0.31); s.quadraticCurveTo(0.3, 0.38, 0.6, 0.38);
    s.bezierCurveTo(0.62, 0.46, 0.6, 0.52, 0.55, 0.57);
    s.quadraticCurveTo(0.33, 0.51, 0.11, 0.55); s.quadraticCurveTo(0.28, 0.63, 0.51, 0.66);
    s.bezierCurveTo(0.47, 0.74, 0.43, 0.79, 0.38, 0.82);
    s.quadraticCurveTo(0.22, 0.74, 0.08, 0.76); s.quadraticCurveTo(0.18, 0.85, 0.29, 0.9);
    s.quadraticCurveTo(0.18, 1.0, 0, 1.08); s.quadraticCurveTo(-0.18, 1.0, -0.29, 0.9);
    s.quadraticCurveTo(-0.18, 0.85, -0.08, 0.76); s.quadraticCurveTo(-0.22, 0.74, -0.38, 0.82);
    s.bezierCurveTo(-0.43, 0.79, -0.47, 0.74, -0.51, 0.66);
    s.quadraticCurveTo(-0.28, 0.63, -0.11, 0.55); s.quadraticCurveTo(-0.33, 0.51, -0.55, 0.57);
    s.bezierCurveTo(-0.6, 0.52, -0.62, 0.46, -0.6, 0.38);
    s.quadraticCurveTo(-0.3, 0.38, -0.12, 0.31); s.quadraticCurveTo(-0.34, 0.24, -0.6, 0.27);
    s.bezierCurveTo(-0.6, -0.02, -0.2, -0.14, 0, 0.1);
  };
  const oval = (s) => { s.moveTo(0, 0); s.bezierCurveTo(0.42, 0.14, 0.4, 0.74, 0, 1); s.bezierCurveTo(-0.4, 0.74, -0.42, 0.14, 0, 0); };
  const potted = async (a, p) => { const pot = await get('pot'); const b = new a.T.Box3().setFromObject(pot), sz = b.getSize(a.V(0, 0, 0)), c = b.getCenter(a.V(0, 0, 0)); pot.position.set(-c.x, -b.min.y, -c.z); p.add(pot); const soil = a.mesh(new a.T.CircleGeometry(sz.x * 0.41, 32), a.mat('#2e2119', 1), 0, sz.y * 0.9, 0, p); soil.rotation.x = -Math.PI / 2; return { w: sz.x, top: sz.y * 0.9 }; };
  const stemTo = (a, p, from, to, r) => a.tube([from, [(from[0] + to[0]) / 2 * 0.6, (from[1] + to[1]) / 2 + 0.02, (from[2] + to[2]) / 2 * 0.6], to], r, a.mat('#4c6b2f', 0.7), p, 16);
  const leafAt = (a, p, m, at, turn, tilt, roll, size) => { const g = a.group(at[0], at[1], at[2], p); g.rotation.set(0, turn, 0); m.rotation.set(tilt, 0, roll); m.scale.setScalar(size); g.add(m); };
  const monstera = async (a, p) => {
    const { w, top } = await potted(a, p);
    [[0.05, 1.75, -0.1, -0.15, 0.0, 1], [-0.75, 1.15, 0.1, 0.15, 0.85, 0.92], [0.75, 1.05, 0.12, 0.2, -0.9, 0.9], [-0.55, 0.45, 0.4, 0.55, 1.75, 0.66], [0.5, 0.4, 0.42, 0.6, -1.8, 0.62]].forEach(([x, h, z, tilt, roll, size], i) => {
      const at = [x * w * 0.6, top + h * w * 0.6, z * w];
      stemTo(a, p, [0, top, 0], at, w * 0.02);
      const leaf = blade(a, split, ['#2a7d3c', '#1f6b34', '#33894a'][i % 3], 0.1);
      const rib = new a.T.Mesh(new a.T.PlaneGeometry(0.022, 0.86), a.mat('#8fbf6a', 0.6)); rib.position.set(0, 0.52, 0.012); leaf.add(rib);
      leafAt(a, p, leaf, at, x * 0.3, tilt, roll, w * 0.8 * size);
    });
  };
  const ficus = async (a, p) => {
    const { w, top } = await potted(a, p);
    stemTo(a, p, [0, top, 0], [0.03 * w, top + w * 1.55, 0], w * 0.03);
    for (let i = 0; i < 15; i++) {
      const h = top + w * (0.2 + i * 0.095), turn = i * 2.4;
      leafAt(a, p, blade(a, oval, ['#17452b', '#20573a', '#133a24'][i % 3]), [Math.sin(turn) * w * 0.03, h, Math.cos(turn) * w * 0.03], turn, i > 12 ? 0.35 : 1.05 - i * 0.015, 0, w * (i > 12 ? 0.42 : 0.62));
    }
  };

  const item = (k) => async (a, p) => { const g = await get(k); p.add(g); };
  return {
    models: true,
    look: { floor: 'brick', frame: '#e9f6ea', arches: 'arch' },
    particles: [
      { geometry: leaf, colors: ['#6fbf4a', '#3f9a48', '#a9d65a', '#2f7d46'], count: 70, size: 0.13 },
      { geometry: bloom, colors: ['#f58bb0', '#ffc4d8', '#ffffff', '#f06a9a'], count: 44, size: 0.1 },
    ],
    async build(a) {
      const BX = a.phone ? 0.9 : 1.6, wood = a.mat('#6e4a2c', 0.65), dk = a.mat('#3e2b1c', 0.8);
      for (const s of [-1, 1]) for (let z = 2.2; z > -11; z -= 2.4) {
        for (let k = 0; k < 4; k++) a.box(0.19, 0.05, 2.25, wood, s * (BX - 0.3 + k * 0.2), 0.62, z - 1.1);
        for (const dz of [-0.1, -2.1]) for (const dx of [-0.3, 0.3]) a.box(0.07, 0.6, 0.07, dk, s * (BX + dx), 0.3, z + dz);
      }
      const n = a.phone ? 150 : 420, geo = leaf(a), vines = new a.T.InstancedMesh(geo, new a.T.MeshStandardMaterial({ side: a.T.DoubleSide, roughness: 0.6 }), n * 6), o = new a.T.Object3D();
      let i = 0;
      for (let z = 4; z >= -14; z -= 3) for (const s of [-1, 1]) {
        const c = new a.T.QuadraticBezierCurve3(a.V(s * 3.5, 2.5, z), a.V(s * 2.87, 4.3, z), a.V(0, 4.45, z));
        for (let k = 0; k < n / 14 && i < n * 6; k++) for (let j = 0; j < 2; j++) {
          const q = c.getPoint(a.rnd() ** 1.4 * 0.75);
          o.position.set(q.x + (a.rnd() - 0.5) * 0.4, j ? a.rnd() * 2.5 : q.y + (a.rnd() - 0.5) * 0.4, q.z + (a.rnd() - 0.5) * 0.4);
          if (j) o.position.x = s * (3.4 - a.rnd() * 0.25);
          o.rotation.set((a.rnd() - 0.5) * 2, (a.rnd() - 0.5) * 2, a.rnd() * 6.28); o.scale.setScalar(0.12 + a.rnd() * 0.14); o.updateMatrix();
          vines.setMatrixAt(i, o.matrix); vines.setColorAt(i++, new a.T.Color(['#3f8f3c', '#2c6e34', '#5cab45', '#80bd4a'][i % 4]));
        }
      }
      vines.count = i; a.S.add(vines);
      const place = async (k, x, y, z, s) => {
        const g = await get(k); g.scale.setScalar(s); g.rotation.y = a.rnd() * 6;
        g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
        const bb = new a.T.Box3().setFromObject(g); g.position.set(x, y - bb.min.y, z); a.S.add(g);
      };
      const small = ['calathea', 'anthurium', 'fern', 'succulent', 'syngonium', 'anthurium'], tall = ['tree', 'syngonium', 'tree'];
      const jobs = [];
      if (a.phone) jobs.push(['anthurium', 0.6, 0.66, 1.4, 1.3], ['tree', -0.62, 0.66, 1.5, 1]);
      else jobs.push(['syngonium', 2.3, 0, 1.7, 2.2], ['tree', -2.2, 0, 2.1, 2.1], ['anthurium', 1.3, 0.66, 2.0, 1.5]);
      for (let z = 1, k = 0; z > -11; z -= a.phone ? 1.3 : 0.8, k++) for (const s of [-1, 1]) {
        const id = small[(k * 3 + (s > 0 ? 4 : 0)) % small.length];
        jobs.push([id, s * (BX + (k % 2 ? 0.2 : -0.14)), 0.66, z - (s > 0 ? 0.3 : 0), id === 'succulent' ? 1.6 : 1.1 + a.rnd() * 0.3]);
      }
      for (let z = 0, k = 0; z > -13; z -= a.phone ? 2.8 : 1.9, k++) for (const s of [-1, 1]) {
        const id = tall[(k + (s > 0 ? 2 : 0)) % tall.length];
        jobs.push([id, s * (BX + 0.75), 0, z - (s > 0 ? 0.6 : 0), id === 'syngonium' ? 1.7 : 2]);
      }
      for (const j of jobs.sort((m, n2) => n2[3] - m[3])) await place(...j);
    },
    props: { monstera, ficus, syngonium: item('syngonium'), calathea: item('calathea'), tree: item('tree'), fern: item('fern'), succulent: item('succulent'), anthurium: item('anthurium'), pot: item('pot'), vase: item('vase'), can: item('can') },
  };
})();
