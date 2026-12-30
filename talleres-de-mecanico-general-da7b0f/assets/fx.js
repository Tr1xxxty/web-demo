// Animácie: lietajúce 3D častice, vrstvy úvodnej obrazovky a posuv obľúbených.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// SITE.particles: { shape: 'spark' | 'strand' | 'streak', colors: [..], count, dir: 1 hore / -1 dole, size }
const Particles = (() => {
  const cv = document.getElementById('petals'), P = SITE.particles;
  if (calm || !window.THREE || !P) return { set() {} };
  let r;
  try { r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch (e) { return { set() {} }; }
  r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1, .1, 60);
  cam.position.z = 12;
  let geo;
  if (P.shape === 'strand') {
    const curve = new THREE.CatmullRomCurve3([[-1, 0, 0], [-.35, .28, .2], [.3, -.22, -.2], [1, .1, 0]].map(a => new THREE.Vector3(...a)));
    geo = new THREE.TubeGeometry(curve, 30, .014, 4);
  } else if (P.shape === 'streak') geo = new THREE.BoxGeometry(.035, .5, .035);
  else geo = new THREE.OctahedronGeometry(.11, 0);
  const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: P.opacity ?? .85 });
  const N = Math.round(P.count * (innerWidth < 700 ? .45 : 1));
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  scene.add(mesh);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const all = Array.from({ length: N }, (_, i) => {
    mesh.setColorAt(i, new THREE.Color(P.colors[i % P.colors.length]));
    return { x: rnd(-11, 11), y: rnd(-8, 8), z: rnd(-9, 4), s: rnd(.5, 1.3) * (P.size || 1), v: rnd(.3, .9), a: rnd(0, 6), t: rnd(.3, 1.1) };
  });
  const o = new THREE.Object3D();
  let on = false, lift = 0, last = scrollY, raf = 0, prev = 0;
  function size() { r.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
  function tick(t) {
    const dt = Math.min(.05, (t - prev) / 1000 || .016); prev = t;
    lift += (scrollY - last) * .004; last = scrollY; lift *= .9;
    all.forEach((q, i) => {
      q.y += (q.v * P.dir + lift * (6 + q.z * .4)) * dt; q.a += q.t * dt * (1 + Math.abs(lift) * 4);
      if (q.y < -8) q.y += 16; if (q.y > 8) q.y -= 16;
      o.position.set(q.x + Math.sin(q.a * .7) * .8, q.y, q.z);
      if (P.shape === 'streak') o.rotation.set(0, 0, -.5 + Math.sin(q.a) * .12); else o.rotation.set(q.a, q.a * .7, Math.sin(q.a) * .8);
      o.scale.setScalar(q.s * (P.shape === 'spark' ? .6 + .4 * Math.abs(Math.sin(q.a * 3)) : 1));
      o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    r.render(scene, cam);
    raf = on && !document.hidden ? requestAnimationFrame(tick) : 0;
  }
  const run = () => { if (on && !raf && !document.hidden) raf = requestAnimationFrame(tick); };
  addEventListener('resize', size); document.addEventListener('visibilitychange', run); size();
  return { set(v) { on = v; cv.style.opacity = v ? 1 : 0; run(); } };
})();

// Úvod, posuv obľúbených a objavovanie blokov na aktuálnej stránke.
function animate(root) {
  if (!window.gsap || calm) return () => {};
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();
  const ctx = gsap.context(() => {
    const hero = root.querySelector('.hero');
    if (hero) {
      const st = { trigger: hero, start: 'top top', end: 'bottom top', scrub: .6 };
      const H = SITE.hero;
      gsap.from('.hero-name .ln > span', { ...H.letters, duration: 1.1, stagger: .05, ease: H.lettersEase || 'power4.out' });
      gsap.from('.hero-main img', { ...H.enter, opacity: 0, duration: 1.5, delay: .2, ease: 'power3.out' });
      gsap.from('.hero-side img', { yPercent: 40, opacity: 0, duration: 1.4, delay: .4, stagger: .1, ease: 'power3.out' });
      gsap.to('.hero-name', { yPercent: 50, ease: 'none', scrollTrigger: st });
      gsap.to('.hero-main', { ...H.leave, ease: 'none', scrollTrigger: st });
      gsap.to('.hero-side.l', { xPercent: -55, yPercent: -25, rotate: -14, ease: 'none', scrollTrigger: st });
      gsap.to('.hero-side.r', { xPercent: 45, yPercent: -30, rotate: 12, ease: 'none', scrollTrigger: st });
    }
    gsap.utils.toArray('.rise').forEach(el => gsap.from(el, { y: 50, opacity: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } }));
    gsap.utils.toArray('.drift img').forEach(el => gsap.fromTo(el, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: el.parentNode, scrub: true } }));
  }, root);
  const rail = root.querySelector('.rail');
  if (rail) mm.add('(min-width: 900px) and (min-height: 620px)', () => {
    const row = rail.querySelector('.rail-row'), dist = () => row.scrollWidth - innerWidth;
    rail.classList.add('pinned');
    gsap.to(row, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: rail, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: .5, invalidateOnRefresh: true, refreshPriority: 0 } });
    return () => rail.classList.remove('pinned');
  });
  return () => { mm.revert(); ctx.revert(); };
}

// Spoločné pre scény: postup 0..1 cez vysokú sekciu so sticky plochou, s miernym dobiehaním.
function onProgress(track, draw, always) {
  let shown = -1, alive = true, prev = 0;
  const tick = t => {
    if (!alive) return;
    requestAnimationFrame(tick);
    const dt = t - (prev || t); prev = t;
    const box = track.getBoundingClientRect();
    if (box.top > innerHeight * 1.5 || box.bottom < -innerHeight * .5) return;
    const p = calm ? 1 : Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - innerHeight)));
    const next = shown < 0 ? p : shown + (p - shown) * (1 - Math.exp(-dt / 110));
    if (!always && Math.abs(next - shown) < .0004) return;
    shown = next; draw(shown, t);
  };
  requestAnimationFrame(tick);
  return () => { alive = false; };
}
const clamp01 = v => Math.min(1, Math.max(0, v));
const ease = v => v * v * (3 - 2 * v);
