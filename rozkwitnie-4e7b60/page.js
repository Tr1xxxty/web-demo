/* Вкладки, корзина и вход. Корзина и вход только для вида: ничего не отправляется и не хранится. */
(() => {
  const body = document.body, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const views = $$('.view').map((v) => v.id.slice(2));
  const show = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    const next = views.includes(h) ? h : 'start';
    const changed = body.dataset.view !== next;
    body.dataset.view = next;
    $$('[data-tab]').forEach((a) => (a.dataset.tab === next ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    if (changed) { scrollTo(0, 0); dispatchEvent(new Event('viewchange')); }
    const anchor = h && !views.includes(h) && document.getElementById(h);
    if (anchor) anchor.scrollIntoView();
  };
  addEventListener('hashchange', show);
  show();

  const cart = new Map();
  const list = $('#cartList'), dialog = $('#cart'), login = $('#login');
  const open = (d) => { if (d && !d.open) d.showModal ? d.showModal() : d.setAttribute('open', ''); };
  const draw = () => {
    let n = 0, sum = 0, unit = '';
    list.replaceChildren(...[...cart.values()].map((it) => {
      n += it.q; sum += it.q * it.price; unit = it.unit;
      const li = document.createElement('li');
      const text = document.createElement('div');
      const h = document.createElement('h3'); h.textContent = it.name;
      const p = document.createElement('p'); p.textContent = it.label;
      text.append(h, p);
      const q = document.createElement('div'); q.className = 'qty';
      const btn = (s, d) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = s; b.onclick = () => { it.q += d; if (it.q < 1) cart.delete(it.name); draw(); }; return b; };
      const c = document.createElement('span'); c.textContent = it.q;
      q.append(btn('−', -1), c, btn('+', 1));
      if (it.img) { const img = new Image(); img.alt = ''; img.src = it.img; li.append(img); }
      li.append(text, q);
      return li;
    }));
    const count = $('#cartCount'); if (count) count.textContent = n;
    $('#cartTotal').textContent = n ? `${Math.round(sum * 100) / 100} ${unit}` : '0';
    $('#cartEmpty').hidden = n > 0;
    $('#order').disabled = !n;
  };
  $$('[data-add]').forEach((b) => (b.onclick = () => {
    const card = b.closest('.item');
    const name = card.querySelector('h3').textContent, label = card.querySelector('.buy strong').textContent;
    const num = parseFloat((label.replace(/\s/g, '').match(/\d+([.,]\d+)?/) || ['0'])[0].replace(',', '.'));
    const img = card.querySelector('.art img');
    const it = cart.get(name) || { name, label, price: num, unit: label.replace(/[\d\s.,]+/g, ''), q: 0, img: img && img.src };
    it.q += 1; cart.set(name, it); draw();
    b.classList.add('done'); setTimeout(() => b.classList.remove('done'), 700);
  }));
  if (dialog) {
    draw();
    $('#cartBtn').onclick = () => { draw(); open(dialog); };
    $('#loginBtn').onclick = () => open(login);
    $('#order').onclick = () => { $('#orderNote').hidden = false; };
    login.querySelector('form').onsubmit = (e) => { e.preventDefault(); e.target.reset(); $('#loginNote').hidden = false; };
    $$('dialog .x').forEach((x) => (x.onclick = () => x.closest('dialog').close()));
  }
})();
