// Страницы, корзина или выбор услуг, вход и заказы. Всё хранится только в этом браузере. Тексты: T.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');
const S = SITE, T = S.t, SHOP = S.mode === 'shop', COURIER = SHOP && S.delivery != null, W = T;
const fill = (s, x) => s.replace('{x}', x);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const money = n => n == null ? T.onRequest : new Intl.NumberFormat(S.locale, { style: 'currency', currency: S.currency, minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n);
const sumTag = n => n ? money(n) + mark : T.onRequest;
const PRODUCTS = S.items.map(([id, name, price, cat, groups, text, extra, hit]) => ({ id, name, price, cat, groups: groups.split(' '), text, extra, hit: hit || 0 }));
const byId = id => PRODUCTS.find(p => p.id === id);
const img = id => `assets/img/${id}.webp`;
const mem = {};
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(S.key + '.' + k)) ?? d; } catch { return mem[k] ?? d; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem(S.key + '.' + k, JSON.stringify(v)); } catch {} },
};
const mark = S.samplePrices ? '<sup class="star">*</sup>' : '';
const priceTag = n => money(n) + (n == null ? '' : mark);
const priceNote = S.samplePrices ? `<p class="fine pnote">* ${S.priceNoteText}</p>` : '';

// ---------- účty ----------
const users = () => store.get('users', {});
const me = () => users()[store.get('session', '')] || null;
const saveUser = u => store.set('users', { ...users(), [u.email]: u });
async function hash(pass, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 150000 }, key, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}
const newSalt = () => String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)));
function header() {
  const u = me();
  $('#accountName').textContent = u ? u.name.split(' ')[0] : T.signin;
  $('#cartCount').textContent = cart().reduce((s, i) => s + i.qty, 0);
}

// ---------- košík ----------
const cart = () => store.get('cart', []).filter(i => byId(i.id));
const unit = i => { const p = byId(i.id).price; return p == null ? null : Math.round(p * (S.sizes.find(s => s[0] === i.size) || [0, 0, 1])[2] * 100) / 100; };
const total = items => Math.round(items.reduce((s, i) => s + (unit(i) || 0) * i.qty, 0) * 100) / 100;
const sizeName = k => (S.sizes.find(s => s[0] === k) || [0, ''])[1];
function setCart(items) { store.set('cart', items); header(); drawCart(); if (route()[0] === 'checkout') drawSummary(); }
function addToCart(id, size, qty = 1, note = '', from) {
  size = size || (S.sizes[1] || S.sizes[0] || [''])[0];
  const items = cart(), same = items.find(i => i.id === id && i.size === size && i.note === note);
  if (same) same.qty = SHOP ? Math.min(99, same.qty + qty) : 1; else items.push({ id, size, qty, note });
  setCart(items);
  toast(`${byId(id).name}: ${W.added}`);
  if (from && !calm && window.gsap) {
    const a = from.getBoundingClientRect(), b = $('#cartBtn').getBoundingClientRect(), f = new Image();
    f.src = from.src; f.className = 'fly'; document.body.append(f);
    gsap.fromTo(f, { x: a.left, y: a.top, width: a.width, height: a.height }, { x: b.left, y: b.top, width: 34, height: 34, opacity: .25, rotate: 25, duration: .85, ease: 'power3.in',
      onComplete: () => { f.remove(); gsap.fromTo('#cartBtn', { scale: 1.45 }, { scale: 1, duration: .5, ease: 'back.out(3)' }); } });
  }
}
const favs = () => me()?.favs || [];
function toggleFav(id) {
  const u = me();
  if (!u) { toast(T.loginToFav); location.hash = '#/login'; return; }
  u.favs = favs().includes(id) ? favs().filter(x => x !== id) : [...favs(), id];
  saveUser(u);
  $$(`[data-fav="${id}"]`).forEach(b => b.setAttribute('aria-pressed', u.favs.includes(id)));
}
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

function drawCart() {
  const items = cart(), sum = total(items);
  $('#drawer').innerHTML = `<div class="drawer-head"><h2>${W.cart}</h2><button class="x" data-close aria-label="${T.close}">×</button></div>` +
    (!items.length ? `<div class="empty"><p>${W.empty}</p><a class="btn" href="#/catalog">${W.choose}</a></div>` :
    `<ul class="lines">${items.map((i, n) => `<li><img src="${img(i.id)}" alt="">
      <div><a href="#/product/${i.id}">${byId(i.id).name}</a><small>${esc(sizeName(i.size))}${i.note ? ` · ${T.note}: ${esc(i.note)}` : ''}</small>
      <div class="qty">${SHOP ? `<button data-q="${n}:-1" aria-label="${T.less}">−</button><span>${i.qty}</span><button data-q="${n}:1" aria-label="${T.more}">+</button>` : ''}<button class="link" data-del="${n}">${T.remove}</button></div></div>
      <b>${unit(i) == null ? T.onRequest : money(unit(i) * i.qty) + mark}</b></li>`).join('')}</ul>
    <div class="drawer-foot">${SHOP && S.freeFrom ? `<p class="free">${sum >= S.freeFrom ? T.freeDone : fill(T.freeLeft, money(S.freeFrom - sum))}<i style="--p:${Math.min(100, sum / S.freeFrom * 100)}%"></i></p>` : ''}
    <p class="sum"><span>${SHOP ? T.totalShop : T.totalSvc}</span><b>${sumTag(sum)}</b></p><a class="btn main wide" href="#/checkout">${W.checkout}</a></div>`);
}
let opener;
function drawer(open) {
  const d = $('#drawer');
  if (open === d.classList.contains('on')) return;
  if (open) { drawCart(); opener = document.activeElement; }
  d.classList.toggle('on', open); d.inert = !open; d.setAttribute('aria-hidden', !open); $('#veil').hidden = !open;
  document.body.classList.toggle('lock', open);
  if (open) $('[data-close]', d).focus(); else opener?.focus();
}
function menu(open) { $('#nav').classList.toggle('on', open); $('#burger').setAttribute('aria-expanded', open); document.body.classList.toggle('lock', open); }

// ---------- časti stránok ----------
const card = p => `<article class="card rise">
  <a class="pic" href="#/product/${p.id}"><img src="${img(p.id)}" alt="${p.name}" loading="lazy"></a>
  <button class="heart" data-fav="${p.id}" aria-pressed="${favs().includes(p.id)}" aria-label="${T.fav}"><svg viewBox="0 0 24 24"><path d="M12 20s-8-5-8-11a4.500 4.500 0 0 1 8-2.800A4.500 4.500 0 0 1 20 9c0 6-8 11-8 11z"/></svg></button>
  <h3><a href="#/product/${p.id}">${p.name}</a></h3>
  <div class="buy"><b>${priceTag(p.price)}</b><button class="btn small" data-add="${p.id}">${W.add}</button></div></article>`;
const field = (name, label, attrs = '', value = '') => `<label><span>${label}</span><input name="${name}" value="${esc(value)}" ${attrs}></label>`;
const title = (h, sub = '') => `<header class="head"><h1>${h}</h1>${sub ? `<p>${sub}</p>` : ''}</header>`;
const tel = S.phone ? `<a href="tel:${S.phone.replace(/[^+\d]/g, '')}">${S.phone}</a>` : '';
const mail = S.email ? `<a href="mailto:${S.email}">${S.email}</a>` : '';
const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(S.mapQuery)}`;

const HOME = {
  hero: () => `
  <section class="hero h-${S.hero.layout} d-${S.decor}">
    <h1 class="hero-name" aria-label="${esc(S.name)}" style="--n:${Math.max(...S.lines.map(l => l.length))};--ls:${S.lines.length}">${S.lines.map(l => `<span class="ln" aria-hidden="true" style="--n:${l.length}">${[...l].map(c => `<span>${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('')}</span>`).join('')}</h1>
    ${S.hero.left ? `<div class="hero-side l"><img src="${img(S.hero.left)}" alt=""></div>` : ''}
    ${S.hero.right ? `<div class="hero-side r"><img src="${img(S.hero.right)}" alt=""></div>` : ''}
    <div class="hero-main"><img src="${img(S.hero.main)}" alt="${esc(S.hero.alt)}"></div>
    <div class="hero-foot"><p>${S.hero.claim}</p>
    </div>
    <p class="cue"><span>${T.scroll}</span><i></i></p>
  </section>`,
  rail: () => `
  <section class="rail">
    <div class="rail-row">
      <div class="rail-title"><h2>${S.rail.h}</h2><p>${S.rail.p}</p><a class="more" href="#/catalog">${W.allw} (${PRODUCTS.length})</a></div>
      ${PRODUCTS.filter(p => p.hit).map(card).join('')}
    </div>
  </section>`,
  mosaic: () => `
  <section class="mosaic"><header><h2 class="rise">${S.rail.h}</h2><p>${S.rail.p}</p><a class="more" href="#/catalog">${W.allw} (${PRODUCTS.length})</a></header>
    <div class="mosaic-grid">${PRODUCTS.filter(p => p.hit).slice(0, 5).map(card).join('')}</div></section>`,
  episode: () => Episodes[S.ep.kind].html() + `<div class="after"><a class="btn main" href="#/catalog">${W.choose}</a><a class="btn ghost" href="#/visit">${W.visit}</a></div>`,
  occ: () => `
  <section class="occ">
    <h2 class="rise">${S.occ.h}</h2>
    <ul class="${S.occ.style}">${S.occ.rows.map(([k, p]) => `<li class="rise"><a href="#/catalog?occ=${k}"><span>${S.groups[k]}</span><img src="${img(p)}" alt="" loading="lazy"></a></li>`).join('')}</ul>
  </section>`,
  split: () => `
  <section class="split">
    <div class="drift"><img src="${img(S.story.img)}" alt="" loading="lazy"></div>
    <div class="rise"><h2>${S.story.h}</h2><p>${S.story.p}</p><a class="more" href="#/about">${S.story.more}</a></div>
  </section>`,
};

// ---------- stránky ----------
const PAGES = {
  '': () => S.home.map(k => HOME[k]()).join(''),

  catalog: (_, q) => `${title(W.catalog, S.catalogSub)}
    <form class="filters" id="filters" role="search">
      <div class="chips">${[['', T.all], ...Object.entries(S.cats)].map(([k, v]) => `<label><input type="radio" name="cat" value="${k}" ${k === (q.get('cat') || '') ? 'checked' : ''}><span>${v}</span></label>`).join('')}</div>
      <input type="search" name="s" placeholder="${T.search}" aria-label="${T.search}">
      <select name="occ" aria-label="${S.groupLabel}"><option value="">${S.groupLabel}</option>${Object.entries(S.groups).map(([k, v]) => `<option value="${k}" ${k === q.get('occ') ? 'selected' : ''}>${v}</option>`).join('')}</select>
      <select name="sort" aria-label="${T.sortBy}"><option value="">${T.popularSort}</option><option value="up">${T.cheapSort}</option><option value="down">${T.dearSort}</option></select>
    </form>
    <p class="found" id="found" role="status"></p><div class="grid" id="grid"></div>${priceNote}`,

  product: id => {
    const p = byId(id); if (!p) return PAGES[404]();
    const rel = PRODUCTS.filter(x => x.id !== p.id && (x.cat === p.cat || x.groups.includes(p.groups[0]))).slice(0, 4);
    return `<section class="product">
      <div class="photo tilt"><img src="${img(p.id)}" alt="${p.name}" id="pimg"></div>
      <form id="buy" data-id="${p.id}">
        <a class="back" href="#/catalog?cat=${p.cat}">${S.cats[p.cat]}</a>
        <h1>${p.name}</h1><p class="lead">${p.text}</p>${p.extra ? `<p><b>${S.extraLabel}:</b> ${p.extra}</p>` : ''}
        ${S.sizes.length ? `<fieldset><legend>${S.sizeLabel}</legend><div class="chips">${S.sizes.map(([k, v, m], n) => `<label><input type="radio" name="size" value="${k}" ${n === 1 ? 'checked' : ''}><span>${v}${p.price == null ? '' : `<small>${money(Math.round(p.price * m))}${mark}</small>`}</span></label>`).join('')}</div></fieldset>` : `<p class="big">${priceTag(p.price)}</p>`}
        <label><span>${S.noteLabel}</span><textarea name="note" maxlength="140" rows="2"></textarea></label>
        <div class="row">${SHOP ? field('qty', T.quantity, 'type="number" min="1" max="99" required', 1) : ''}<button class="btn main">${W.add}</button>
        <button type="button" class="btn ghost" data-fav="${p.id}" aria-pressed="${favs().includes(p.id)}">${T.favShort}</button></div>
        <p class="fine">${S.productFine}</p>${priceNote}
      </form></section>
      <section class="related"><h2>${T.related}</h2><div class="grid">${rel.map(card).join('')}</div></section>`;
  },

  visit: () => `${title(S.visit.h)}
    <div class="prose">
      <dl class="table rise">${S.visit.rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
      <h2 class="rise">${T.faq}</h2>
      ${S.faq.map(([a, b]) => `<details class="rise"><summary>${a}</summary><p>${b}</p></details>`).join('')}
    </div>`,

  about: () => `${title(S.about.h, S.about.sub)}
    <div class="wideimg drift"><img src="${img(S.about.img)}" alt=""></div>
    <div class="prose">${S.about.p.map(t => `<p class="rise">${t}</p>`).join('')}<p class="rise"><a class="btn main" href="#/catalog">${W.choose}</a></p></div>`,

  contacts: () => `${title(T.contact)}
    <div class="cols">
      <div class="rise"><p class="big">${tel || mail}</p>${tel && mail ? `<p>${mail}</p>` : ''}
        <p>${S.address}${S.hours ? `<br>${S.hours}` : ''}</p><p><a class="btn ghost" href="${mapLink}" target="_blank" rel="noopener">${T.map}</a></p></div>
      <form id="message" class="panel rise"><h2>${T.writeUs}</h2>${field('name', T.name, 'required autocomplete="name"', me()?.name)}${field('contact', T.phoneOrEmail, 'required')}
        <label><span>${T.message}</span><textarea name="text" rows="4" required></textarea></label><button class="btn main">${T.send}</button><p class="ok" role="status"></p></form>
    </div>`,

  login: () => me() ? go('account') : `<div class="auth"><div class="auth-art"><img src="${img(S.authImg[0])}" alt=""></div>
    <form id="login" class="panel"><h1>${T.loginTitle}</h1>${field('email', T.email, 'type="email" required autocomplete="email"')}${field('pass', T.password, 'type="password" required autocomplete="current-password"')}
    <p class="err" role="alert"></p><button class="btn main wide">${T.doLogin}</button><p>${T.noAccount} <a href="#/register">${T.register}</a></p>
    <p class="fine">${T.demoLogin}</p></form></div>`,

  register: () => me() ? go('account') : `<div class="auth"><div class="auth-art"><img src="${img(S.authImg[1])}" alt=""></div>
    <form id="register" class="panel"><h1>${T.registerTitle}</h1>${field('name', T.name, 'required autocomplete="name"')}${field('email', T.email, 'type="email" required autocomplete="email"')}${field('phone', T.phone, 'type="tel" autocomplete="tel"')}
    ${field('pass', T.password8, 'type="password" required minlength="8" autocomplete="new-password"')}${field('pass2', T.password2, 'type="password" required autocomplete="new-password"')}
    <p class="err" role="alert"></p><button class="btn main wide">${T.createAccount}</button><p>${T.haveAccount} <a href="#/login">${T.doLogin}</a></p>
    <p class="fine">${T.demoPass}</p></form></div>`,

  account: () => {
    const u = me(); if (!u) return go('login');
    return `${title(fill(T.hello, esc(u.name)), esc(u.email))}
    <div class="cabinet">
      <section><h2>${W.orders}</h2>${u.orders.length ? u.orders.map(o => `<article class="order"><p><b>${W.order} #${o.no}</b><span>${esc(o.date)}, ${esc(o.slot)}</span><b>${sumTag(o.sum)}</b></p>
        <p>${o.items.map(i => `${byId(i.id)?.name}${SHOP ? ` × ${i.qty}` : ''}`).join(', ')}</p>${o.address ? `<p class="fine">${esc(o.address)}</p>` : ''}
        <button class="link" data-again="${o.no}">${T.again}</button></article>`).join('') : `<p>${T.nothingYet} <a href="#/catalog">${W.allw}</a></p>`}</section>
      <section><h2>${T.myData}</h2><form id="profile" class="panel">${field('name', T.name, 'required', u.name)}${field('phone', T.phone, 'type="tel"', u.phone)}${COURIER ? field('address', T.address, '', u.address) : ''}
        ${field('pass', T.newPass, 'type="password" minlength="8" autocomplete="new-password"')}<button class="btn">${T.save}</button><p class="ok" role="status"></p></form>
        <button class="btn ghost" data-logout>${T.logout}</button></section>
    </div>
    <section class="related"><h2>${T.favs}</h2>${u.favs.length ? `<div class="grid">${u.favs.map(byId).filter(Boolean).map(card).join('')}</div>` : '<p>${T.heartHint}</p>'}</section>`;
  },

  checkout: () => {
    if (!cart().length) return `${title(W.empty)}<p class="center"><a class="btn main" href="#/catalog">${W.choose}</a></p>`;
    const u = me(); if (!u) { store.set('after', 'checkout'); toast(T.signFirst); return go('login'); }
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    return `${title(W.checkoutTitle)}<div class="cols">
      <form id="order" class="panel">
        ${COURIER ? '<div class="chips"><label><input type="radio" name="how" value="courier" checked><span>${T.delivery}</span></label><label><input type="radio" name="how" value="pickup"><span>${T.pickup}</span></label></div>' : ''}
        ${field('name', T.name, 'required', u.name)}${field('phone', T.phone, 'type="tel" required', u.phone)}
        ${COURIER ? `<div id="addr">${field('address', T.address, 'required autocomplete="street-address"', u.address)}</div>` : S.orderField ? field('car', S.orderField, 'required') : ''}
        <div class="row">${field('date', COURIER ? T.day : T.wishDay, `type="date" required min="${today}"`, today)}<label><span>${T.time}</span><select name="slot">${S.slots.map(s => `<option>${s}</option>`).join('')}</select></label></div>
        <label><span>${T.remark}</span><textarea name="comment" rows="2"></textarea></label>
        <button class="btn main wide">${W.confirm}</button><p class="fine">${T.demoOrder}</p>
      </form><aside class="panel" id="summary"></aside></div>`;
  },

  done: no => `<div class="done">${title(fill(T.savedTitle, `${W.order} #${esc(no)}`), T.savedText)}<a class="btn main" href="#/account">${W.orders}</a> <a class="btn ghost" href="#/">${T.toStart}</a></div>`,
  404: () => `${title(T.noPage)}<p class="center"><a class="btn main" href="#/">${T.toStart}</a></p>`,
};

// ---------- smerovač ----------
function route() { const [path, query] = location.hash.replace(/^#\/?/, '').split('?'); return [...path.split('/'), new URLSearchParams(query)]; }
function go(r) { queueMicrotask(() => location.replace('#/' + r)); return ''; }
let cleanup = [];
function fitName() {
  const h = $('.hero-name', app); if (!h) return;
  h.style.fontSize = '';
  const box = h.clientWidth, widest = Math.max(...$$('.ln', h).map(l => [...l.children].reduce((w, c) => w + c.offsetWidth, 0)));
  if (widest > box) h.style.fontSize = parseFloat(getComputedStyle(h).fontSize) * box / widest * .98 + 'px';
}
function render() {
  const parts = route(), name = parts[0], arg = parts.length > 2 ? parts[1] : '', q = parts.at(-1);
  cleanup.forEach(f => f()); cleanup = [];
  drawer(false); menu(false);
  app.innerHTML = (PAGES[name] || PAGES[404])(arg, q);
  app.className = 'page-' + (name || 'home');
  document.body.dataset.page = name || 'home';
  $$('#nav a').forEach(a => a.toggleAttribute('aria-current', a.dataset.r === name));
  scrollTo(0, 0); header(); onScroll(); fitName(); document.fonts?.ready.then(fitName);
  if (name === 'catalog') filter();
  if (name === 'checkout') drawSummary();
  cleanup.push(animate(app));
  const ep = $('.episode', app); if (ep) cleanup.push(Episodes[S.ep.kind].run(ep));
  Particles.set(['', 'login', 'register', 'done'].includes(name));
}
function filter() {
  const f = new FormData($('#filters')), s = f.get('s').trim().toLowerCase();
  let list = PRODUCTS.filter(p => (!f.get('cat') || p.cat === f.get('cat')) && (!f.get('occ') || p.groups.includes(f.get('occ'))) && (p.name + ' ' + p.text + ' ' + (p.extra || '')).toLowerCase().includes(s));
  if (f.get('sort')) list = list.sort((a, b) => ((a.price ?? 1e9) - (b.price ?? 1e9)) * (f.get('sort') === 'up' ? 1 : -1));
  else list = list.sort((a, b) => b.hit - a.hit);
  $('#grid').innerHTML = list.length ? list.map(p => card(p).replace('card rise', 'card pop')).join('') : `<p>${T.nothing}</p>`;
  $('#found').textContent = fill(T.found, list.length);
}
function drawSummary() {
  const box = $('#summary'); if (!box) return;
  if (!cart().length) return render();
  const items = cart(), sum = total(items), pickup = !COURIER || $('#order [name=how]:checked').value === 'pickup', d = pickup || (S.freeFrom && sum >= S.freeFrom) ? 0 : S.delivery;
  box.innerHTML = `<h2>${W.summary}</h2>${items.map(i => `<p class="sum"><span>${byId(i.id).name}${SHOP ? ` × ${i.qty}` : ''}</span><span>${unit(i) == null ? T.onRequest : money(unit(i) * i.qty)}</span></p>`).join('')}
    ${COURIER ? `<p class="sum"><span>${T.delivery}</span><span>${d ? money(d) : T.free}</span></p>` : ''}<p class="sum big"><span>${SHOP ? T.totalShop : T.totalSvc}</span><b>${sumTag(sum + d)}</b></p><button class="link" data-open-cart>${T.edit}</button>${priceNote}`;
  box.dataset.sum = sum + d;
}

// ---------- udalosti ----------
document.addEventListener('click', e => {
  const t = e.target.closest('button, a, #veil'); if (!t) return;
  const d = t.dataset;
  if (t.id === 'skip') { e.preventDefault(); app.focus(); }
  else if (t.id === 'cartBtn' || 'openCart' in d) drawer(true);
  else if (t.id === 'veil' || 'close' in d) drawer(false);
  else if (t.id === 'burger') menu(!$('#nav').classList.contains('on'));
  else if (d.add) addToCart(d.add, '', 1, '', t.closest('.card').querySelector('img'));
  else if (d.fav) toggleFav(d.fav);
  else if (d.q) { const [n, by] = d.q.split(':').map(Number), items = cart(); items[n].qty = Math.min(99, items[n].qty + by); setCart(items.filter(i => i.qty > 0)); $(`[data-q="${d.q}"]`)?.focus(); }
  else if (d.del) { setCart(cart().filter((_, n) => n !== +d.del)); $('#drawer [data-close]').focus(); }
  else if (d.again) { me().orders.find(o => o.no === +d.again).items.forEach(i => byId(i.id) && addToCart(i.id, i.size, i.qty, i.note)); drawer(true); }
  else if ('logout' in d) { store.set('session', ''); toast(T.loggedOut); location.hash = '#/'; }
  else if (t.hash === location.hash && t.closest('#drawer, #nav, .logo')) { drawer(false); menu(false); scrollTo(0, 0); }
});
addEventListener('keydown', e => { if (e.key === 'Escape') { drawer(false); menu(false); } });
document.addEventListener('input', e => { if (e.target.closest('#filters')) filter(); });
document.addEventListener('change', e => {
  if (e.target.name === 'how') { const pick = e.target.value === 'pickup'; $('#addr').hidden = pick; $('#addr input').disabled = pick; drawSummary(); }
});
document.addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target, v = Object.fromEntries(new FormData(form)), err = m => { $('.err', form).textContent = m; };
  const enter = email => { store.set('session', email); header(); const next = store.get('after', 'account'); store.set('after', 'account'); location.hash = '#/' + next; };
  if (form.id === 'register') {
    const email = v.email.trim().toLowerCase();
    if (users()[email]) return err(T.exists);
    if (v.pass !== v.pass2) return err(T.mismatch);
    if (!v.name.trim()) return err(T.needName);
    const salt = newSalt();
    saveUser({ email, name: v.name.trim(), phone: v.phone, address: '', salt, hash: await hash(v.pass, salt), orders: [], favs: [] });
    enter(email); toast(T.created);
  } else if (form.id === 'login') {
    const u = users()[v.email.trim().toLowerCase()];
    if (!u || await hash(v.pass, u.salt) !== u.hash) return err(T.wrongLogin);
    enter(u.email);
  } else if (form.id === 'profile') {
    const u = { ...me(), name: v.name.trim() || me().name, phone: v.phone, address: v.address ?? me().address };
    if (v.pass) { u.salt = newSalt(); u.hash = await hash(v.pass, u.salt); }
    saveUser(u); header(); form.pass.value = ''; $('.ok', form).textContent = T.saved;
  } else if (form.id === 'buy') {
    addToCart(form.dataset.id, v.size, Math.min(99, Math.max(1, parseInt(v.qty, 10) || 1)), v.note.trim(), $('#pimg'));
  } else if (form.id === 'order') {
    const u = me(), no = store.get('no', 1000) + 1;
    u.orders.unshift({ no, items: cart(), sum: +$('#summary').dataset.sum, address: SHOP && (!COURIER || v.how === 'pickup') ? T.pickup : (v.address || v.car || ''), date: v.date.split('-').reverse().join('.'), slot: v.slot });
    if (v.address) u.address = v.address;
    saveUser(u); store.set('no', no); store.set('cart', []); header(); location.hash = '#/done/' + no + '/';
  } else if (form.id === 'message') {
    form.reset(); $('.ok', form).textContent = T.demoMessage;
  }
});
function onScroll() { $('#petals').classList.toggle('back', scrollY > innerHeight * .7); $('#bar').classList.toggle('solid', scrollY > 30 || !['', undefined].includes(route()[0])); }
addEventListener('scroll', onScroll, { passive: true });
addEventListener('hashchange', render);
addEventListener('resize', fitName);
// náklon kariet za kurzorom
if (matchMedia('(hover: hover)').matches && !calm) {
  document.addEventListener('pointermove', e => {
    const t = e.target.closest?.('.pic, .tilt'); if (!t) return;
    const b = t.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
    t.style.transform = `perspective(700px) rotateY(${x * 9}deg) rotateX(${-y * 9}deg)`;
  });
  document.addEventListener('pointerout', e => { const t = e.target.closest?.('.pic, .tilt'); if (t && !t.contains(e.relatedTarget)) t.style.transform = ''; });
}
render();
