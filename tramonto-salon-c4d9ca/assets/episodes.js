// Эпизоды на прокрутке. Все тексты приходят из SITE.ep: title, done, steps [{word,h,p}].
const Episodes = {};
Episodes.layers = {
  html() {
    return `<section class="episode stack" style="height:420vh">
      <div class="stage">
        <div class="pile" role="img" aria-hidden="true">${LAYERS.map(([n], i) => `<img src="assets/img/l_${n}.webp" alt="" style="z-index:${20 - i}">`).join('')}</div>
        <div class="caps">${SITE.ep.steps.slice(0, 3).map(c => `<div class="cap"><h2>${c.h}</h2><p>${c.p}</p></div>`).join('')}</div>
        <p class="illu">${SITE.t.illu}</p>
      </div></section>`;
  },
  run(el) {
    const pile = el.querySelector('.pile'), imgs = [...pile.children], caps = [...el.querySelectorAll('.cap')];
    const W = 640, mid = 930;
    // cieľové (zložené) polohy horného okraja vrstiev
    const tops = [], overlap = [0, .8, .72, .76, .74, .68, .62];
    let y = 0;
    LAYERS.forEach(([, , , , h], i) => { if (i) y -= h * overlap[i] * 1; tops.push(y); y += h; });
    const stackH = y, fullH = LAYERS[6][2] + LAYERS[6][4] - LAYERS[0][2];
    return onProgress(el, p => {
      const phone = innerWidth < 700;
      const s = Math.min(innerHeight * (phone ? .52 : .86) / fullH, innerWidth * (phone ? .9 : .42) / W);
      const k = ease(clamp01((p - .08) / .66));
      const H = fullH + (stackH - fullH) * k;
      imgs.forEach((im, i) => {
        const [, x, y0, w, h] = LAYERS[i];
        const from = y0 - LAYERS[0][2], top = from + (tops[i] - from) * k - H / 2;
        const sway = (1 - k) * Math.sin(p * 9 + i) * 26;
        im.style.cssText += `;width:${w * s}px;height:${h * s}px;transform:translate(${(x - mid + sway) * s}px,${top * s}px) rotate(${(1 - k) * Math.sin(i * 2.4 + p * 5) * 5}deg)`;
      });
      pile.style.scale = 1 + .12 * ease(clamp01((p - .8) / .2));
      const at = p < .34 ? 0 : p < .72 ? 1 : 2;
      caps.forEach((c, i) => c.classList.toggle('on', i === at));
    });
  },
};

Episodes.wheel3d = {
  html() {
    return `<section class="episode wheel" style="height:520vh"><div class="stage">
      <canvas role="img"></canvas>
      <div class="caps">${SITE.ep.steps.slice(0, 4).map(c => `<div class="cap"><h2>${c.h}</h2><p>${c.p}</p></div>`).join('')}</div>
      <p class="illu">${SITE.t.model}</p></div></section>`;
  },
  run(el) {
    const cv = el.querySelector('canvas'), caps = [...el.querySelectorAll('.cap')];
    const captions = p => { const at = p < .16 ? 0 : p < .46 ? 1 : p < .76 ? 2 : 3; caps.forEach((c, i) => c.classList.toggle('on', i === at)); };
    let r;
    try { r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { return onProgress(el, captions); }
    const T = THREE, scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .1, 100);
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.toneMapping = T.ACESFilmicToneMapping;
    const pm = new T.PMREMGenerator(r);
    scene.environment = pm.fromScene(new Kit.RoomEnvironment(), .04).texture;
    const key = new T.DirectionalLight('#fff2e0', 2.2); key.position.set(4, 5, 6); scene.add(key);
    const rimL = new T.DirectionalLight('#ff8a1e', 2.5); rimL.position.set(-6, 1, -3); scene.add(rimL);

    const mat = (color, metalness, roughness, extra = {}) => new T.MeshStandardMaterial({ color, metalness, roughness, ...extra });
    const rubber = mat('#141416', 0, .82), alloy = mat('#c9ced6', 1, .24), dark = mat('#33363d', .9, .42), steel = mat('#8d929a', 1, .5), orange = mat('#ff6a13', .35, .35);
    const lathe = (pts, m, seg = 128) => new T.Mesh(new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg), m);
    const axisZ = o => { o.rotation.x = Math.PI / 2; const g = new T.Group(); g.add(o); return g; };
    const wheel = new T.Group(); scene.add(wheel);

    // pneumatika: profil rotovaný okolo osi + dezén
    const tyre = new T.Group();
    tyre.add(axisZ(lathe([[2.08, -.62], [2.3, -.74], [2.7, -.76], [2.98, -.62], [3.08, -.42], [3.1, -.2], [3.02, -.17], [3.02, -.12], [3.1, -.09], [3.1, .09], [3.02, .12], [3.02, .17], [3.1, .2], [3.08, .42], [2.98, .62], [2.7, .76], [2.3, .74], [2.08, .62]], rubber)));
    const block = new T.BoxGeometry(.2, .075, .36), tread = new T.InstancedMesh(block, rubber, 144), o = new T.Object3D();
    for (let i = 0; i < 72; i++) for (let s = 0; s < 2; s++) {
      const a = i / 72 * Math.PI * 2 + s * .035, z = s ? .46 : -.46;
      o.position.set(Math.cos(a) * 3.075, Math.sin(a) * 3.075, z);
      o.rotation.set(0, 0, a - Math.PI / 2); o.rotateY(s ? .42 : -.42); o.scale.set(.75, 1, 1); o.updateMatrix(); tread.setMatrixAt(i * 2 + s, o.matrix);
    }
    tyre.add(tread);
    for (const z of [.765, -.765]) for (const rad of [2.42, 2.62]) { const t = new T.Mesh(new T.TorusGeometry(rad, .018, 8, 128), rubber); t.position.z = z * (rad > 2.5 ? .99 : .975); tyre.add(t); }

    // disk: ráfik, lúče, stred
    const rim = new T.Group();
    rim.add(axisZ(lathe([[2.02, -.6], [2.14, -.56], [1.96, -.5], [1.9, -.1], [1.92, .4], [1.98, .52], [2.14, .58], [2.1, .66], [1.94, .62], [1.84, .46], [1.8, -.45], [2.02, -.6]], alloy)));
    const spoke = new T.Shape();
    spoke.moveTo(-.11, .5); spoke.lineTo(.11, .5); spoke.lineTo(.17, 1.9); spoke.lineTo(-.17, 1.9); spoke.closePath();
    const sg = new T.ExtrudeGeometry(spoke, { depth: .14, bevelEnabled: true, bevelThickness: .05, bevelSize: .035, bevelSegments: 3 });
    for (let i = 0; i < 5; i++) for (const d of [-.13, .13]) {
      const s = new T.Mesh(sg, alloy); s.position.z = .3; s.rotation.z = i / 5 * Math.PI * 2 + d; rim.add(s);
    }
    const hub = axisZ(lathe([[0, .68], [.3, .66], [.34, .56], [.72, .5], [.76, .3], [0, .28]], alloy, 64)); rim.add(hub);
    const cap = axisZ(lathe([[0, .76], [.2, .74], [.24, .66], [0, .65]], dark, 48)); rim.add(cap);

    // skrutky
    const bolts = new T.Group();
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + Math.PI / 5, g = new T.Group();
      const head = new T.Mesh(new T.CylinderGeometry(.11, .11, .14, 6), steel), pin = new T.Mesh(new T.CylinderGeometry(.06, .06, .36, 16), dark);
      head.rotation.x = pin.rotation.x = Math.PI / 2; pin.position.z = -.22; g.add(head, pin);
      g.position.set(Math.cos(a) * .52, Math.sin(a) * .52, .62); bolts.add(g);
    }

    // brzdový kotúč s otvormi a strmeň
    const disc = new T.Group();
    const face = new T.Shape(); face.absarc(0, 0, 1.55, 0, Math.PI * 2);
    const hole = (x, y, rad) => { const h = new T.Path(); h.absarc(x, y, rad, 0, Math.PI * 2, true); face.holes.push(h); };
    hole(0, 0, .28);
    for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, rad = i % 2 ? 1.28 : 1.05; hole(Math.cos(a) * rad, Math.sin(a) * rad, .065); }
    const plate = new T.Mesh(new T.ExtrudeGeometry(face, { depth: .16, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 1, curveSegments: 64 }), steel);
    plate.position.z = -.3; disc.add(plate);
    disc.add(axisZ(lathe([[0, .08], [.5, .06], [.56, -.14], [0, -.14]], dark, 64)));
    const jaw = new T.Shape(); jaw.absarc(0, 0, 1.72, -.55, .55, false); jaw.absarc(0, 0, 1.02, .55, -.55, true);
    const caliper = new T.Mesh(new T.ExtrudeGeometry(jaw, { depth: .46, bevelEnabled: true, bevelThickness: .07, bevelSize: .06, bevelSegments: 3, curveSegments: 32 }), orange);
    caliper.position.z = -.44; caliper.rotation.z = .25; const cal = new T.Group(); cal.add(caliper);
    wheel.add(tyre, rim, bolts, disc, cal);

    const size = () => { const W = cv.clientWidth, H = cv.clientHeight; r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); };
    addEventListener('resize', size); size();
    let drag = 0;
    const move = e => { drag = (e.clientX / innerWidth - .5) * .35; };
    addEventListener('pointermove', move);
    const stop = onProgress(el, (p, t) => {
      captions(p);
      const out = ease(clamp01((p - .12) / .3)), back = ease(clamp01((p - .74) / .2)), k = out * (1 - back);
      tyre.position.z = 4.1 * k; rim.position.z = 1.55 * k; bolts.position.z = 3.4 * k; disc.position.z = -1.5 * k; cal.position.z = -1.5 * k; cal.position.x = 1.0 * k;
      const spin = p * 7 + (calm ? 0 : t / 4000);
      tyre.rotation.z = rim.rotation.z = bolts.rotation.z = spin; disc.rotation.z = spin * .6;
      wheel.rotation.y = -.35 - .78 * k + drag + .35 * back;
      wheel.rotation.x = .08 + .06 * k;
      const wide = cam.aspect > 1;
      const dist = (wide ? 12.5 : 11 / Math.max(.45, cam.aspect)) + k * (wide ? 4.2 : 12);
      cam.position.set(0, 0, dist); cam.lookAt(0, 0, 0);
      wheel.position.set(wide ? 1.7 + 1.1 * k : 0, wide ? 0 : .9, -.9 * k);
      r.render(scene, cam);
    }, true);
    return () => { stop(); removeEventListener('resize', size); removeEventListener('pointermove', move); r.dispose(); pm.dispose(); r.forceContextLoss(); };
  },
};

Episodes.orbit = {
  html() {
    const items = SITE.wheel.map(byId);
    return `<section class="episode orbit" style="height:${100 + items.length * 55}vh"><div class="stage">
      <h2 class="orbit-h">${SITE.ep.title}</h2>
      <div class="ring">${items.map(p => `<figure><img src="${img(p.id)}" alt="${p.name}"></figure>`).join('')}</div>
      <div class="now" aria-live="polite"><h3></h3><p></p><b></b></div>
      <p class="illu">${SITE.t.illu}</p></div></section>`;
  },
  run(el) {
    const items = SITE.wheel.map(byId), figs = [...el.querySelectorAll('figure')], now = el.querySelector('.now');
    let at = -1;
    return onProgress(el, p => {
      const n = items.length, turn = clamp01((p - .04) / .9) * (n - 1);
      const phone = innerWidth < 700, R = phone ? innerWidth * .82 : Math.min(innerWidth * .34, innerHeight * .62);
      figs.forEach((f, i) => {
        const a = (i - turn) * (Math.PI * 2 / Math.max(n, 7)) - Math.PI / 2, near = Math.max(0, 1 - Math.abs(i - turn));
        f.style.transform = `translate(-50%,-50%) translate(${Math.cos(a) * R}px,${Math.sin(a) * R}px) scale(${.62 + .55 * near}) rotate(${(i - turn) * 24}deg)`;
        f.style.zIndex = Math.round(near * 10);
        f.style.opacity = Math.abs(i - turn) > 3 ? 0 : 1;
      });
      const k = Math.round(turn);
      if (k !== at) {
        at = k; const it = items[k];
        now.querySelector('h3').textContent = it.name;
        now.querySelector('p').textContent = it.text;
        now.querySelector('b').innerHTML = priceTag(it.price);
        now.animate([{ opacity: 0, translate: '0 18px' }, { opacity: 1, translate: '0 0' }], { duration: 350, easing: 'ease-out' });
      }
    });
  },
};

Episodes.looks = {
  html() {
    const col = ids => `<div class="col">${ids.map(i => `<img src="assets/img/${i}.webp" alt="">`).join('')}</div>`;
    return `<section class="episode looks" style="height:380vh"><div class="stage">
      <div class="cols3">${SITE.looks.cols.map(col).join('')}</div>
      <div class="words">${SITE.ep.steps.slice(0, 3).map(c => `<div><h2>${c.word}</h2><p>${c.p}</p></div>`).join('')}</div>
      <p class="illu">${SITE.t.illu}</p></div></section>`;
  },
  run(el) {
    const cols = [...el.querySelectorAll('.col')], words = [...el.querySelectorAll('.words > div')];
    return onProgress(el, p => {
      cols.forEach((c, i) => {
        const room = Math.max(0, c.scrollHeight - innerHeight);
        c.style.transform = `translateY(${-(i % 2 ? 1 - p : p) * room}px)`;
      });
      const at = Math.min(words.length - 1, Math.floor(p * words.length));
      words.forEach((w, i) => w.classList.toggle('on', i === at));
    });
  },
};

Episodes.dash = {
  html() {
    const ticks = Array.from({ length: 41 }, (_, i) => {
      const a = (-225 + i * 6.75) * Math.PI / 180, r = i % 5 ? 168 : 154;
      return `<line x1="${200 + Math.cos(a) * r}" y1="${200 + Math.sin(a) * r}" x2="${200 + Math.cos(a) * 182}" y2="${200 + Math.sin(a) * 182}"/>`;
    }).join('');
    return `<section class="episode dash" style="height:${140 + SITE.ep.steps.length * 60}vh"><div class="stage">
      <div class="gauge"><svg viewBox="0 0 400 400" aria-hidden="true">
        <circle class="bg" cx="200" cy="200" r="192"/><path class="arc" d="M64.200 335.800 A192 192 0 1 1 335.800 335.800" pathLength="100"/>
        <g class="ticks">${ticks}</g><g class="needle"><path d="M194 206 L200 46 L206 206 Z"/></g><circle class="hub" cx="200" cy="200" r="20"/></svg>
        <p class="count"><b>0</b> / ${SITE.ep.steps.length}<span></span></p></div>
      <div class="list"><h2>${SITE.ep.title}</h2><ul>${SITE.ep.steps.map(({ h, p }) => `<li><i></i><div><h3>${h}</h3><p>${p}</p></div></li>`).join('')}</ul>
        <p class="ready">${SITE.ep.done}</p></div>
      <p class="illu">${SITE.t.model}</p></div></section>`;
  },
  run(el) {
    const needle = el.querySelector('.needle'), arc = el.querySelector('.arc'), lis = [...el.querySelectorAll('li')], b = el.querySelector('.count b'), ready = el.querySelector('.ready');
    return onProgress(el, p => {
      const n = lis.length, v = clamp01((p - .05) / .85), done = Math.min(n, Math.floor(v * n + .001));
      needle.style.transform = `rotate(${-135 + v * 270}deg)`;
      arc.style.strokeDashoffset = 100 - v * 100;
      lis.forEach((li, i) => { li.classList.toggle('ok', i < done); li.classList.toggle('cur', i === Math.min(done, n - 1) && done < n); });
      b.textContent = done; ready.classList.toggle('on', done === n);
      el.classList.toggle('green', done === n);
    });
  },
};

Episodes.reveal = {
  html() {
    return `<section class="episode elements" style="height:460vh"><div class="stage">
      ${SITE.ep.steps.slice(0, 4).map(({ word, h, p }, i) => `<article class="el" style="--c:var(--el${i})">
        <img src="assets/img/${SITE.ep.imgs[i]}.webp" alt="">
        <p class="el-name" style="--n:${Math.max(4, word.length)}">${word}</p><div class="el-text"><h2>${h}</h2><p>${p}</p></div></article>`).join('')}
      <p class="illu">${SITE.t.illu}</p></div></section>`;
  },
  run(el) {
    const parts = [...el.querySelectorAll('.el')], n = parts.length;
    return onProgress(el, p => {
      const q = p * (n - 1) * 1.06;
      parts.forEach((a, i) => {
        const k = i === 0 ? 1 : ease(clamp01((q - (i - 1) - .25) / .75));
        a.style.clipPath = `circle(${k * 150}% at ${i % 2 ? '82% 78%' : '18% 24%'})`;
        a.style.pointerEvents = k > .5 ? 'auto' : 'none';
        a.inert = k <= .5 || (i < n - 1 && ease(clamp01((q - i - .25) / .75)) > .5);
        a.querySelector('img').style.transform = `scale(${1.18 - .16 * clamp01(q - i + 1)})`;
        a.querySelector('.el-name').style.transform = `translateX(${(1 - clamp01((q - i + 1))) * (i % 2 ? 30 : -30)}vw)`;
      });
    });
  },
};

// Сцена из заранее отрисованных кадров настоящей 3D-модели: прокрутка листает их по порядку.
Episodes.frames = {
  html() {
    return `<section class="episode wheel frames" style="height:480vh"><div class="stage"><canvas aria-hidden="true"></canvas>
      <div class="caps">${SITE.ep.steps.slice(0, 4).map(c => `<div class="cap"><h2>${c.h}</h2><p>${c.p}</p></div>`).join('')}</div>
      <p class="illu">${SITE.t.model}</p></div></section>`;
  },
  run(el) {
    const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), caps = [...el.querySelectorAll('.cap')], n = SITE.ep.frames;
    const imgs = Array.from({ length: n }, (_, i) => { const im = new Image(); im.onload = () => { shown = -1; }; im.src = `assets/frames/${String(i).padStart(3, '0')}.webp`; return im; });
    let shown = -1;
    const size = () => { const d = Math.min(devicePixelRatio, 2); cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; shown = -1; };
    addEventListener('resize', size); size();
    const stop = onProgress(el, p => {
      const at = Math.min(3, Math.floor(p * 4)); caps.forEach((c, i) => c.classList.toggle('on', i === at));
      // Сцена собрана чуть раньше конца, чтобы её успели рассмотреть.
      let i = Math.round(clamp01(p / .92) * (n - 1));
      while (i > 0 && !imgs[i].complete) i--;
      if (i === shown || !imgs[i].naturalWidth) return;
      shown = i;
      const W = cv.width, H = cv.height, wide = W > H, im = imgs[i];
      // Широкий экран: сцена справа от подписей. Телефон: вверху, крупнее ширины экрана.
      const k = wide ? Math.min(W * SITE.ep.fit / im.width, H * .98 / im.height) : Math.min(W * (SITE.ep.fit + .4) / im.width, H * .6 / im.height);
      const w = im.width * k, h = im.height * k, x = wide ? W * .65 - w / 2 : (W - w) / 2, y = wide ? (H - h) / 2 : H * .36 - h / 2;
      ctx.clearRect(0, 0, W, H); ctx.drawImage(im, x, y, w, h);
    }, true);
    return () => { stop(); removeEventListener('resize', size); };
  },
};
