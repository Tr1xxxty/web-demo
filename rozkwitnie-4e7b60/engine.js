/* Прогулка по 3D-пространству при прокрутке. Нишевые сцены лежат в kit.js (window.SCENE_KIT). */
(async () => {
  const T = window.THREE, K = window.SCENE_KIT, cv = document.getElementById('gl'), root = document.documentElement, body = document.body;
  if (!T || !K || !cv) return;
  let R;
  try { R = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return; }
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const phone = innerWidth / innerHeight < 0.8;
  R.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 1.5 : 1.75));
  R.toneMapping = T.ACESFilmicToneMapping;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;

  const css = getComputedStyle(root);
  const color = (name) => css.getPropertyValue(name).trim() || '#888888';
  const C = { sky: color('--sky'), deep: color('--deep'), accent: color('--accent'), pop: color('--pop'), ink: color('--frost') };
  const dark = body.dataset.tone === 'dark';
  R.toneMappingExposure = dark ? 0.95 : 1.08;

  const S = new T.Scene();
  S.fog = new T.Fog(new T.Color(C.sky).lerp(new T.Color(C.deep), 0.55), 8, 23);
  const pmrem = new T.PMREMGenerator(R);
  S.environment = pmrem.fromScene(new Kit.RoomEnvironment(), 0.04).texture;
  S.environmentIntensity = dark ? 0.4 : 0.6;
  const cam = new T.PerspectiveCamera(42, 1, 0.05, 60);
  S.add(new T.HemisphereLight(0xffffff, new T.Color(C.deep), dark ? 0.7 : 1.15));
  const sun = new T.DirectionalLight(0xfff0d0, dark ? 2.2 : 2.7);
  sun.position.set(4, 8, 3); sun.target.position.set(0, 0, -4); S.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 12, bottom: -12, near: 1, far: 28 });
  const rim = new T.DirectionalLight(new T.Color(C.accent), 1.2); rim.position.set(-5, 3, -6); S.add(rim);

  /* ---------- детали, из которых сцены ниш собирают свои предметы ---------- */
  let seed = Number(body.dataset.seed) || 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const mats = new Map();
  const mat = (c, rough = 0.6, metal = 0, extra) => {
    const key = `${c}|${rough}|${metal}|${extra ? JSON.stringify(extra) : ''}`;
    if (!mats.has(key)) mats.set(key, new T.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, ...extra }));
    return mats.get(key);
  };
  const glow = (c, power = 2) => mat(c, 0.4, 0, { emissive: c, emissiveIntensity: power });
  const put = (parent, o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); (parent || S).add(o); return o; };
  const mesh = (g, m, x, y, z, parent) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return put(parent, o, x, y, z); };
  const box = (w, h, d, m, x, y, z, p, r) => mesh(new Kit.RoundedBoxGeometry(w, h, d, 2, r ?? Math.min(w, h, d) * 0.18), m, x, y, z, p);
  const cyl = (rt, rb, h, m, x, y, z, p, seg = 24) => mesh(new T.CylinderGeometry(rt, rb, h, seg), m, x, y, z, p);
  const ball = (r, m, x, y, z, p) => mesh(new T.SphereGeometry(r, 24, 16), m, x, y, z, p);
  const torus = (r, t, m, x, y, z, p, arc) => mesh(new T.TorusGeometry(r, t, 14, 48, arc ?? Math.PI * 2), m, x, y, z, p);
  const group = (x = 0, y = 0, z = 0, p) => put(p, new T.Group(), x, y, z);
  const tube = (pts, r, m, p, seg = 40) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((a) => V(...a)), false, 'catmullrom', 0.2), seg, r, 10), m, 0, 0, 0, p);
  const bar = (a, b, t, m, p) => { const u = V(...a), w = V(...b), o = mesh(new T.BoxGeometry(t, t, u.distanceTo(w)), m, 0, 0, 0, p); o.position.copy(u).add(w).multiplyScalar(0.5); o.lookAt(o.parent.localToWorld(w.clone())); return o; };
  const shape = (pts) => { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s; };
  const extrude = (s, depth, m, x, y, z, p, bevel = 0.02) => { const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 24 }); g.translate(0, 0, -depth / 2); return mesh(g, m, x, y, z, p); };
  const lathe = (profile, m, x, y, z, p) => mesh(new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 40), m, x, y, z, p);
  const gear = (r, teeth, depth, m, x, y, z, p) => {
    const s = new T.Shape();
    for (let i = 0; i <= teeth * 4; i++) {
      const a = (i / (teeth * 4)) * Math.PI * 2, rr = (i % 4 < 2) ? r : r * 0.82;
      if (i) s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    const hole = new T.Path(); hole.absarc(0, 0, r * 0.3, 0, Math.PI * 2, true); s.holes.push(hole);
    return extrude(s, depth, m, x, y, z, p, depth * 0.12);
  };
  const tex = (w, h, draw, repeat) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); }
    return t;
  };
  const ticks = [];
  const onFrame = (fn) => ticks.push(fn);
  const smooth = (x) => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); };
  /* предмет разлетается на части и собирается обратно по мере прокрутки */
  const assemble = (parts, amount) => parts.forEach((o) => {
    const u = o.userData;
    if (!u.home) { u.home = o.position.clone(); u.rot = o.rotation.clone(); u.away = u.away || V((rnd() - 0.5) * 2, rnd() * 1.4, (rnd() - 0.5) * 2); u.twist = (rnd() - 0.5) * 2; }
    o.position.copy(u.home).addScaledVector(u.away, amount);
    o.rotation.set(u.rot.x + amount * u.twist, u.rot.y + amount * u.twist * 0.6, u.rot.z);
  });
  const api = { T, S, V, C, phone, dark, rnd, mat, glow, mesh, box, cyl, ball, torus, group, tube, bar, shape, extrude, lathe, gear, tex, onFrame, smooth, assemble, put };

  /* ---------- пол, стены, своды ---------- */
  const L = K.look || {};
  const floorTex = {
    brick: (x, w) => { x.fillStyle = '#3a2a22'; x.fillRect(0, 0, w, w); for (let r = 0; r < 16; r++) for (let i = -1; i < 8; i++) { x.fillStyle = `hsl(${14 + rnd() * 10},${38 + rnd() * 14}%,${34 + rnd() * 14}%)`; x.fillRect(i * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28); } },
    tiles: (x, w) => { for (let r = 0; r < 8; r++) for (let i = 0; i < 8; i++) { x.fillStyle = (r + i) % 2 ? L.floor2 || '#d9dde0' : L.floor1 || '#f3f4f2'; x.fillRect(i * 64, r * 64, 64, 64); } x.strokeStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i <= 8; i++) { x.strokeRect(i * 64, -1, 0, w); x.strokeRect(-1, i * 64, w, 0); } },
    wood: (x, w) => { for (let i = 0; i < 8; i++) { let y = -rnd() * 300; while (y < w) { const h = 180 + rnd() * 240; x.fillStyle = `hsl(${24 + rnd() * 9},${38 + rnd() * 14}%,${30 + rnd() * 16}%)`; x.fillRect(i * 64, y, 62, h - 2); y += h; } } },
    concrete: (x, w) => { x.fillStyle = L.floor1 || '#6d7175'; x.fillRect(0, 0, w, w); for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${rnd() * 0.08})`; x.fillRect(rnd() * w, rnd() * w, 3, 3); } x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, w); },
    asphalt: (x, w) => { x.fillStyle = '#34373b'; x.fillRect(0, 0, w, w); for (let i = 0; i < 6000; i++) { x.fillStyle = `rgba(255,255,255,${rnd() * 0.1})`; x.fillRect(rnd() * w, rnd() * w, 2, 2); } x.fillStyle = '#f2f0e6'; x.fillRect(w / 2 - 8, 40, 16, 230); x.fillRect(16, 0, 10, w); x.fillRect(w - 26, 0, 10, w); },
  }[L.floor || 'concrete'];
  const fm = new T.MeshStandardMaterial({ map: tex(512, 512, floorTex, L.floor === 'asphalt' ? [1, 10] : [3, 16]), roughness: L.gloss ?? 0.7 });
  const floor = mesh(new T.PlaneGeometry(L.floor === 'asphalt' ? 3 : 7, 30), fm, 0, 0, -7); floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
  const ground = mesh(new T.PlaneGeometry(40, 40), mat(new T.Color(C.deep).multiplyScalar(0.8).getStyle(), 1), 0, -0.01, -7); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
  const frameM = mat(L.frame || '#e9f0f6', 0.45, L.frameMetal ?? 0.3);
  const W = 3.5;
  if (L.arches !== 'none') for (let z = 4; z >= -14; z -= 3) {
    for (const s of [-1, 1]) {
      box(0.1, 2.5, 0.1, frameM, s * W, 1.25, z);
      if (L.arches === 'beam') continue;
      mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(V(s * W, 2.5, z), V(s * W * 0.82, 4.3, z), V(0, 4.45, z)), 20, 0.04, 8), frameM);
    }
    if (L.arches === 'beam') box(7.1, 0.14, 0.14, frameM, 0, 3.9, z), [-1, 1].forEach((s) => box(0.1, 1.5, 0.1, frameM, s * W, 3.2, z));
  }
  if (L.arches !== 'none') for (const s of [-1, 1]) {
    box(0.06, 0.06, 18, frameM, s * W, 2.5, -5);
    box(0.14, 0.8, 18, mat(L.wall || C.deep, 0.9), s * W, 0.4, -5);
  }

  /* ---------- название фирмы как предмет в пространстве ---------- */
  const brand = body.dataset.brand || '';
  const font = body.dataset.titlefont || 'sans-serif';
  try { await document.fonts.load(`800 200px "${font}"`, brand); } catch (e) { /* системный шрифт */ }
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = `800 300px "${font}", sans-serif`;
  let lines = [brand];
  const words = brand.split(/\s+/);
  if (words.length > 1 && probe.measureText(brand).width > (phone ? 900 : 1900)) {
    let best = null;
    for (let i = 1; i < words.length; i++) { const two = [words.slice(0, i).join(' '), words.slice(i).join(' ')]; const max = Math.max(...two.map((l) => probe.measureText(l).width)); if (!best || max < best.max) best = { two, max }; }
    lines = best.two;
  }
  const tw = Math.max(...lines.map((l) => probe.measureText(l).width)) + 100, th = lines.length * 320 + 90;
  const scale = Math.min(1, 2048 / tw);
  const title = tex(Math.ceil(tw * scale), Math.ceil(th * scale), (x) => {
    x.scale(scale, scale); x.font = probe.font; x.textAlign = 'center'; x.fillStyle = C.ink;
    x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 40; x.shadowOffsetY = 16;
    lines.forEach((l, i) => x.fillText(l, tw / 2, 290 + i * 320));
  });
  const nameM = new T.MeshBasicMaterial({ map: title, transparent: true, toneMapped: false, fog: false, alphaTest: 0.02 });
  nameM.depthTest = false; nameM.depthWrite = false;
  const name = new T.Mesh(new T.PlaneGeometry(1, th / tw), nameM); name.renderOrder = 10; name.visible = !!brand; S.add(name);

  /* ---------- сцена ниши ---------- */
  if (K.models) window.MODELS_BASE = 'models/';
  try { await K.build(api); } catch (e) { console.warn('scene', e); }

  /* ---------- частицы в воздухе ---------- */
  const flakes = [];
  const o = new T.Object3D();
  for (const p of K.particles || []) {
    const count = Math.round(p.count * (phone ? 0.55 : 1));
    const im = new T.InstancedMesh(p.geometry(api), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.5, metalness: p.metal || 0, emissive: p.glow ? 0xffffff : 0x000000, emissiveIntensity: p.glow ? 0.35 : 0 }), count);
    im.frustumCulled = false;
    const data = [];
    for (let i = 0; i < count; i++) {
      im.setColorAt(i, new T.Color(p.colors[i % p.colors.length]));
      data.push({ x: (rnd() - 0.5) * (phone ? 3.6 : 7.5), y: rnd() * 4, z: rnd() * 7, s: p.size * (0.6 + rnd() * 0.8), r: rnd() * 6.28, v: 0.4 + rnd() });
    }
    S.add(im); flakes.push({ im, data, rise: p.rise || -1 });
  }
  const drift = (t, sc) => flakes.forEach((f) => {
    f.data.forEach((p, i) => {
      const y = ((((p.y + (t * 0.09 * p.v + sc * 0.9 * p.v) * f.rise) % 4) + 4) % 4) + 0.1;
      const z = cam.position.z - 1.5 - ((((p.z - sc * 1.3) % 7) + 7) % 7);
      o.position.set(p.x + Math.sin(t * 0.4 * p.v + p.r + sc * 3) * 0.28, y, z);
      o.rotation.set(Math.sin(t * 0.5 + p.r + sc * 5) * 0.8, t * 0.3 * p.v + p.r + sc * 3, p.r + t * 0.25 * p.v + sc * 2);
      o.scale.setScalar(p.s); o.updateMatrix(); f.im.setMatrixAt(i, o.matrix);
    });
    f.im.instanceMatrix.needsUpdate = true;
  });

  /* ---------- камера ---------- */
  let W0 = 0, H0 = 0, P = 0, goal = 0, raf = 0, t = 0;
  const Z0 = phone ? 5.4 : 4.7, NZ = -0.55, LY = phone ? 1.75 : 1.35;
  const size = () => {
    const w = cv.clientWidth, h = cv.clientHeight;
    if (w === W0 && h === H0) return;
    W0 = w; H0 = h; R.setSize(w, h, false);
    const a = w / h; cam.aspect = a; cam.fov = a < 0.8 ? 56 : 42; cam.updateProjectionMatrix();
    const vh = 2 * (Z0 - NZ) * Math.tan((cam.fov * Math.PI) / 360), vw = vh * a;
    const ratio = th / tw;
    const nw = Math.min(vw * (a < 0.8 ? 0.94 : 0.82), (vh * 0.34) / ratio);
    name.scale.set(nw, nw, 1);
    name.userData.y = a < 0.8 ? LY + vh * 0.2 : 1.45 + vh * 0.17;
  };
  const walk = document.querySelector('.walk');
  const progress = () => {
    const end = document.documentElement.scrollHeight - innerHeight, walkEnd = walk ? walk.offsetTop + walk.offsetHeight : end;
    return scrollY < walkEnd ? scrollY / walkEnd : 1 + (scrollY - walkEnd) / Math.max(1, end - walkEnd);
  };
  const place = () => {
    const a = Math.min(P, 1), b = Math.max(P - 1, 0);
    cam.position.set(Math.sin(a * Math.PI * 2) * (phone ? 0.1 : 0.4), 1.5 + Math.sin(a * Math.PI) * 0.2, Z0 - a * 6.4 - b * 2.4);
    cam.lookAt(0, LY - a * 0.1, cam.position.z - 4.5);
    nameM.opacity = Math.max(0, 1 - a * 6); name.visible = !!brand && nameM.opacity > 0;
    name.position.set(0, name.userData.y + a * 2.2, NZ);
  };
  const view = () => body.dataset.view;
  const live = () => view() === 'start' && !document.hidden;
  const clock = new T.Clock();
  const draw = (dt) => {
    size(); place();
    for (const fn of ticks) fn(t, P, dt);
    drift(t, P * 2.2);
    R.render(S, cam);
  };
  const frame = () => {
    raf = 0; if (!live()) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    if (still) P = 0.35; else { t += dt; goal = progress(); P += (goal - P) * Math.min(1, dt * 6 + 0.06); }
    draw(dt);
    if (!still) raf = requestAnimationFrame(frame);
  };
  const kick = () => { cv.style.display = view() === 'start' ? '' : 'none'; if (!raf && live()) raf = requestAnimationFrame(frame); };
  addEventListener('resize', kick);
  addEventListener('viewchange', () => { P = goal = 0; kick(); });
  document.addEventListener('visibilitychange', kick);
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.remove('ready'); });
  root.classList.add('ready');
  kick();

  /* ---------- картинки товаров: те же 3D-предметы, снятые по одному ---------- */
  const slots = [...document.querySelectorAll('[data-art]')];
  if (!slots.length || !K.props) return;
  const names = Object.keys(K.props);
  const shots = new Map();
  let studio = null;
  const shoot = async (key) => {
    if (!studio) {
      const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setSize(520, 520); r.toneMapping = T.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
      studio = { r, env: new T.PMREMGenerator(r).fromScene(new Kit.RoomEnvironment(), 0.04).texture };
    }
    const sc = new T.Scene(); sc.environment = studio.env; sc.environmentIntensity = 0.8;
    const holder = new T.Group(); sc.add(holder);
    const made = await K.props[key](api, holder);
    if (made && made.parent !== holder) holder.add(made);
    holder.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    const bb = new T.Box3().setFromObject(holder), c = bb.getCenter(V(0, 0, 0)), sz = bb.getSize(V(0, 0, 0));
    holder.position.set(-c.x, -bb.min.y, -c.z);
    const d = sz.length();
    const lamp = new T.DirectionalLight(0xfff2e0, 2.2); lamp.position.set(-d, d * 2, d); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0005;
    Object.assign(lamp.shadow.camera, { left: -d, right: d, top: d, bottom: -d, near: 0.01, far: d * 6 }); sc.add(lamp);
    const g = new T.Mesh(new T.PlaneGeometry(d * 6, d * 6), new T.ShadowMaterial({ opacity: 0.2 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; sc.add(g);
    const cm = new T.PerspectiveCamera(24, 1, 0.01, 100);
    const dist = (Math.max(sz.x, sz.y, sz.z) / 2 / Math.tan((12 * Math.PI) / 180)) * 1.3;
    cm.position.set(dist * 0.25, sz.y / 2 + dist * 0.25, dist); cm.lookAt(0, sz.y * 0.48, 0);
    studio.r.render(sc, cm);
    return studio.r.domElement.toDataURL('image/png');
  };
  for (const el of slots) {
    const i = Number(el.dataset.i) || 0;
    const key = names.includes(el.dataset.art) ? el.dataset.art : names[i % names.length];
    try {
      if (!shots.has(key)) shots.set(key, await shoot(key));
      const img = new Image(); img.alt = ''; img.src = shots.get(key); el.replaceChildren(img);
    } catch (e) { console.warn('prop', key, e); }
    await new Promise((r) => setTimeout(r, 30));
  }
  dispatchEvent(new Event('artready'));
})();
