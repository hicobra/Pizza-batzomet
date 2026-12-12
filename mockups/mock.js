/* Shared mockup behaviour: renders the kiosk flow from ../config.js. Visual differences live in each CSS file. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const S = CONFIG.shop.currency;
  const cats = CONFIG.menu;
  let activeCat = cats[0].id;
  let cart = [];

  function priceLabel(cat, it) {
    if (it.price != null) return `${it.price} ${S}`;
    if (it.single != null) return `${it.single} ${S}`;
    if (window.MOCK && window.MOCK.priceWords) return `<span class="p-pers">${cat.sizeLabels.personal} ${it.personal}</span><span class="p-sep"> · </span><span class="p-fam">${cat.sizeLabels.family} ${it.family} ${S}</span>`;
    return `<span class="p-pers">${it.personal}</span><span class="p-sep">/</span><span class="p-fam">${it.family} ${S}</span>`;
  }

  function render() {
    document.body.innerHTML = `
      ${window.MOCK && window.MOCK.hero ? `
      <div class="topbar"><span class="brand"><img src="../assets/logo.png" alt="">${CONFIG.shop.name}</span><span class="topnav"><a>תפריט</a><a>משלוחים</a><a>שעות</a></span><button class="topcart">סל</button></div>
      <header class="hero hero-editorial">
        <div class="hero-copy">
          <p class="eyebrow">${CONFIG.shop.kosher}</p>
          <h1>${window.MOCK.hero.headline}</h1>
          <p class="lede">${window.MOCK.hero.sub}</p>
          <div class="hero-cta"><button class="cta">להזמנה עכשיו</button><span class="status open"><i class="dot"></i>פתוח · עד 23:30</span></div>
        </div>
        <img class="hero-logo" src="../assets/logo.png" alt="פיצה בצומת">
      </header>` : `
      <header class="hero">
        <div class="hero-inner">
          <div class="logo-slot"><span>🍕</span></div>
          <div class="hero-text">
            <h1>${CONFIG.shop.name}</h1>
            <p class="addr">${CONFIG.shop.address}</p>
            <span class="kosher">${CONFIG.shop.kosher}</span>
          </div>
          <div class="status open"><i class="dot"></i>פתוח עכשיו · עד 23:30</div>
        </div>
      </header>`}

      <ol class="steps">
        <li class="active"><b>1</b><span>בוחרים</span></li>
        <li><b>2</b><span>סל ומשלוח</span></li>
        <li><b>3</b><span>שולחים בוואטסאפ</span></li>
      </ol>

      <div class="shell">
        <nav class="cats">
          ${cats.map(c => `<button class="cat ${c.id === activeCat ? 'active' : ''}" data-cat="${c.id}"><span class="ic">${c.icon}</span><span class="t">${c.title}</span></button>`).join('')}
        </nav>
        <main class="items" id="items"></main>
      </div>

      <footer class="footer">
        <p>${CONFIG.shop.name} · ${CONFIG.shop.phone}</p>
        <p class="demo-line"><span class="demo-badge">דמו</span> אתר הדגמה בלבד</p>
      </footer>

      <button class="cart-bar" id="cartbar">
        <span class="cart-count" id="cc">0</span>
        <span class="cart-label">לסל ולהזמנה</span>
        <span class="cart-total" id="ct">0 ${S}</span>
      </button>

      <div class="backdrop" id="backdrop" hidden></div>
      <section class="sheet" id="sheet" hidden></section>
      <div class="toast" id="toast" hidden></div>
    `;
    renderItems();
    document.body.addEventListener('click', onClick);
  }

  function renderItems() {
    const cat = cats.find(c => c.id === activeCat);
    $('#items').className = 'items ' + (cat.compact ? 'compact' : 'grid');
    $('#items').innerHTML = `
      <h2 class="cat-title"><span>${cat.icon}</span>${cat.title}</h2>
      ${cat.items.map(it => `
        <button class="tile" data-item="${it.id}">
          <div class="tile-art"><span>${cat.icon}</span><div class="plate-inner"></div></div>
          <div class="tile-body">
            <div class="tile-name">${it.name}</div>
            ${it.desc ? `<div class="tile-desc">${it.desc}</div>` : ''}
            ${it.note ? `<div class="tile-note">⚠︎ ${it.note}</div>` : ''}
            <div class="tile-foot">
              <div class="tile-price">${priceLabel(cat, it)}</div>
              <span class="tile-add">+</span>
            </div>
          </div>
        </button>`).join('')}
    `;
  }

  function openItem(id) {
    const cat = cats.find(c => c.id === activeCat);
    const it = cat.items.find(i => i.id === id);
    const hasSize = it.personal != null;
    let html = `
      <div class="sheet-handle"></div>
      <div class="sheet-body">
        <div class="sheet-art"><span>${cat.icon}</span><div class="plate-inner"></div></div>
        <div class="sheet-head"><div><h2>${it.name}</h2><p class="desc">${it.desc || ''}</p></div><button class="close" data-close>✕</button></div>
    `;
    if (hasSize) {
      html += `<div class="grp"><div class="grp-t">גודל</div><div class="seg">
        <label class="segopt"><input type="radio" name="size" value="personal" checked><span>${cat.sizeLabels.personal}<b>${it.personal} ${S}</b></span></label>
        <label class="segopt"><input type="radio" name="size" value="family"><span>${cat.sizeLabels.family}<b>${it.family} ${S}</b></span></label>
      </div></div>`;
    }
    if (cat.type === 'pizza') {
      cat.toppingTiers.forEach(t => {
        html += `<div class="grp"><div class="grp-t">${t.title} <small>אישית +${t.personal} ₪ · משפחתית +${t.family} ₪</small></div><div class="chips">${t.options.map(o => `<label class="chip"><input type="checkbox"><span>${o}</span></label>`).join('')}</div></div>`;
      });
    }
    if (cat.type === 'pasta') {
      html += `<div class="grp"><div class="grp-t">סוג פסטה</div><div class="opts">${cat.pastaTypes.map((p, i) => `<label class="opt"><input type="radio" name="pt" ${i === 0 ? 'checked' : ''}><span>${p.name}</span><b>${p.extra ? '+' + p.extra + ' ' + S : 'כלול'}</b></label>`).join('')}</div></div>`;
      html += `<div class="grp"><div class="grp-t">תוספות</div><div class="chips">${cat.addons.map(a => `<label class="chip"><input type="checkbox"><span>${a.name} <em>+${a.price}</em></span></label>`).join('')}</div></div>`;
    }
    if (cat.type === 'bread' && it.cheese) {
      html += `<div class="grp"><div class="grp-t">${cat.cheeseAddon.title} <small>אישי +${cat.cheeseAddon.personal} ₪ · משפחתי +${cat.cheeseAddon.family} ₪</small></div><div class="opts">
        <label class="opt"><input type="radio" name="ch" checked><span>ללא</span><b>כלול</b></label>
        ${cat.cheeseAddon.options.map(o => `<label class="opt"><input type="radio" name="ch"><span>${o}</span></label>`).join('')}</div></div>`;
    }
    html += `
        <div class="grp"><div class="grp-t">הערות למטבח</div><input class="note" placeholder="למשל: בלי בצל, חתוך ל-8"></div>
        <div class="sheet-actions">
          <div class="qty"><button data-q="-1">−</button><span id="qv">1</span><button data-q="1">+</button></div>
          <button class="btn add" data-add="${it.id}">הוסף לסל · <span id="sp">${it.personal ?? it.single ?? it.price} ${S}</span></button>
        </div>
      </div>`;
    $('#sheet').innerHTML = html;
    $('#sheet').hidden = false; $('#backdrop').hidden = false;
  }

  function closeSheet() { $('#sheet').hidden = true; $('#backdrop').hidden = true; }

  function onClick(e) {
    const t = e.target;
    const cat = t.closest('[data-cat]'); if (cat) { activeCat = cat.dataset.cat; document.querySelectorAll('.cat').forEach(b => b.classList.toggle('active', b.dataset.cat === activeCat)); renderItems(); return; }
    const tile = t.closest('[data-item]'); if (tile) { openItem(tile.dataset.item); return; }
    if (t.closest('[data-close]') || t.id === 'backdrop') { closeSheet(); return; }
    const q = t.closest('[data-q]'); if (q) { const v = $('#qv'); v.textContent = Math.max(1, +v.textContent + +q.dataset.q); return; }
    const add = t.closest('[data-add]'); if (add) {
      const price = parseInt($('#sp').textContent) * +$('#qv').textContent;
      cart.push(price); $('#cc').textContent = cart.length; $('#ct').textContent = cart.reduce((a, b) => a + b, 0) + ' ' + S;
      closeSheet(); toast('נוסף לסל ✓'); return;
    }
  }
  function toast(msg) { const el = $('#toast'); el.textContent = msg; el.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => el.hidden = true, 1500); }

  render();
  // ?open=<itemId> opens an item sheet for screenshots
  const o = new URLSearchParams(location.search).get('open'); if (o) openItem(o);
  const c = new URLSearchParams(location.search).get('cat'); if (c) { activeCat = c; document.querySelectorAll('.cat').forEach(b => b.classList.toggle('active', b.dataset.cat === c)); renderItems(); if (o) openItem(o); }
})();
