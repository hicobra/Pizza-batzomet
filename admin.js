/* פיצה בצומת — מסך ניהול לבעל העסק (דמו).
 * עריכת מחירים, סימון "אזל", דמי משלוח ומינימום לפי יישוב, ומחיר המבצע.
 * השינויים נשמרים דרך OrderStore.setOverrides (store.js) ומוחלים באתר הלקוחות בזמן אמת.
 * ערכי הבסיס נשארים ב-config.js; "חזרה למחירי הבסיס" פשוט מוחק את השינויים. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const S = CONFIG.shop.currency, K = CONFIG.kitchen || {}, PIN = String((CONFIG.admin || {}).pin || K.pin || '1234');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = window.OrderStore;
  store.applyOverrides(CONFIG);
  const BASE = store.base();
  let view = 'menu', toastT;
  function toast(msg) { const el = $('#ktoast'); el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 1400); }

  /* ---------- שער ---------- */
  $('#gate-pin').textContent = PIN;
  const enter = () => { $('#gate').hidden = true; $('#app').hidden = false; start(); };
  $('#gate-form').addEventListener('submit', e => {
    e.preventDefault();
    if ($('#pin').value === PIN) { try { sessionStorage.setItem('pizza-admin-ok', '1'); } catch (x) { /* ignore */ } enter(); }
    else { $('#gate-err').hidden = false; $('#pin').value = ''; $('#pin').focus(); }
  });

  /* ---------- עזרי נתונים ---------- */
  const O = () => store.overrides();
  const baseItem = (ci, ii) => BASE.menu[ci].items[ii];
  const baseTown = i => BASE.deliveryAreas[i];
  const num = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : null; };
  function countChanges() {
    const o = O(); let n = 0;
    Object.values(o.items).forEach(x => { n += Object.keys(x).filter(k => k === 'soldOut' ? x.soldOut : true).length; });
    Object.values(o.towns).forEach(x => { n += Object.keys(x).length; });
    n += Object.keys(o.deal).length;
    return n;
  }
  // כתיבה: ערך שווה לבסיס נמחק מהשינויים, כך ש"שינוי" הוא רק מה ששונה באמת
  function setItem(key, field, value, base) {
    const o = O(); const cur = o.items[key] || {};
    if (value == null || value === base) delete cur[field]; else cur[field] = value;
    if (Object.keys(cur).length) o.items[key] = cur; else delete o.items[key];
    store.setOverrides(o);
  }
  function setTown(town, field, value, base) {
    const o = O(); const cur = o.towns[town] || {};
    if (value === base) delete cur[field]; else cur[field] = value;
    if (Object.keys(cur).length) o.towns[town] = cur; else delete o.towns[town];
    store.setOverrides(o);
  }
  function setDeal(field, value, base) {
    const o = O(); if (value == null || value === base) delete o.deal[field]; else o.deal[field] = value; store.setOverrides(o);
  }

  /* ---------- רינדור ---------- */
  const priceField = (label, value, base, data, allowEmpty) => {
    const changed = value !== base, empty = value == null;
    return `<span class="pf${empty ? ' empty' : ''}"><label>${esc(label)}</label><span class="in"><input type="text" inputmode="decimal" value="${empty ? '' : value}" ${data} aria-label="${esc(label)}" placeholder="${allowEmpty ? 'אין' : ''}" class="${changed ? 'changed' : ''}">${empty ? '' : `<span class="cur">${S}</span>`}</span><span class="was">${changed ? (base == null ? 'בסיס: אין' : `בסיס: ${base}`) : ''}</span></span>`;
  };

  function renderMenu() {
    return CONFIG.menu.map((c, ci) => `<h2>${esc(c.title)}</h2>${c.type === 'pizza' || c.type === 'bread' ? `<p class="sub">מחיר ${esc(c.sizeLabels.personal)} / ${esc(c.sizeLabels.family)}. מחירי התוספות (זיתים, גבינה וכו׳) לא ניתנים לשינוי כאן בדמו.</p>` : ''}
      ${c.items.map((it, ii) => {
        const b = baseItem(ci, ii), key = `${c.id}/${it.id}`;
        const fields = [];
        if (b.price != null) fields.push(priceField('מחיר', it.price, b.price, `data-item="${key}" data-f="price"`));
        if (b.single != null) fields.push(priceField(it.singleLabel || 'אישית', it.single, b.single, `data-item="${key}" data-f="single"`));
        if (b.personal != null) fields.push(priceField(c.sizeLabels.personal, it.personal, b.personal, `data-item="${key}" data-f="personal"`));
        if (b.family != null) fields.push(priceField(c.sizeLabels.family, it.family, b.family, `data-item="${key}" data-f="family"`));
        return `<div class="arow${it.soldOut ? ' off' : ''}" data-row="${key}">
          <div class="nm">${esc(it.name)}${it.soldOut ? '<small>מוסתר מהלקוחות היום</small>' : ''}</div>
          <div class="prices">${fields.join('')}</div>
          <div class="avail"><span class="hint">זמין להזמנה</span><label class="sw${it.soldOut ? '' : ' on'}"><input type="checkbox" data-sold="${key}" ${it.soldOut ? '' : 'checked'}><i></i><span>${it.soldOut ? 'אזל' : 'זמין'}</span></label></div>
        </div>`;
      }).join('')}`).join('');
  }

  function renderTowns() {
    return `<h2>משלוחים לפי יישוב</h2><p class="sub">דמי משלוח, מינימום הזמנה, ומעל איזה סכום המשלוח חינם (ריק = אין).</p>
      ${CONFIG.deliveryAreas.map((t, i) => { const b = baseTown(i); return `<div class="trow"><div class="nm">${esc(t.town)}</div><div class="prices">
        ${priceField('משלוח', t.fee, b.fee, `data-town="${esc(t.town)}" data-f="fee"`)}
        ${priceField('מינימום', t.min, b.min, `data-town="${esc(t.town)}" data-f="min"`)}
        ${priceField('חינם מעל', t.freeOver, b.freeOver, `data-town="${esc(t.town)}" data-f="freeOver"`, true)}
      </div></div>`; }).join('')}`;
  }

  function renderDeal() {
    const D = CONFIG.deal, b = BASE.deal; if (!D) return '<h2>מבצע</h2><p class="sub">לא הוגדר מבצע ב-config.</p>';
    const regular = D.items.reduce((a, x) => { const cat = CONFIG.menu.find(c => c.id === x.categoryId), it = cat.items.find(i => i.id === x.itemId); return a + (it.price ?? it.single ?? it[x.size]); }, 0);
    return `<h2>מבצע</h2><p class="sub">המבצע מוצג ללקוח בסל, אחרי שהוסיף פריט ראשון.</p>
      <div class="deal-box">
        <div class="line"><div><div class="t">${esc(D.title)}</div><div class="d">${esc(D.desc)}</div></div>
          <label class="sw${D.enabled ? ' on' : ''}"><input type="checkbox" data-deal="enabled" ${D.enabled ? 'checked' : ''}><i></i><span>${D.enabled ? 'פעיל' : 'כבוי'}</span></label></div>
        <div class="line"><span class="reg">מחיר רגיל של הפריטים: <b>${regular} ${S}</b>${regular > D.price ? ` · <span class="save">הלקוח חוסך ${regular - D.price} ${S}</span>` : ''}</span>
          <div class="prices">${priceField('מחיר המבצע', D.price, b.price, 'data-deal="price"')}</div></div>
      </div>`;
  }

  function renderAll() {
    $$('.ktab').forEach(t => t.classList.toggle('active', t.dataset.view === view));
    $('#admin').innerHTML = view === 'menu' ? renderMenu() : view === 'towns' ? renderTowns() : renderDeal();
    renderHeader();
  }
  function renderHeader() {
    const n = countChanges(); const ch = $('#changes');
    ch.hidden = !n; ch.textContent = n === 1 ? 'שינוי אחד לעומת הבסיס' : `${n} שינויים לעומת הבסיס`;
    $('#reset-btn').disabled = !n;
  }

  /* ---------- אירועים ---------- */
  document.addEventListener('click', e => {
    const tab = e.target.closest('.ktab'); if (tab) { view = tab.dataset.view; renderAll(); return; }
    if (e.target.closest('#reset-btn')) { if (confirm('לחזור לכל מחירי הבסיס ולבטל את כל השינויים?')) { store.setOverrides({ items: {}, towns: {}, deal: {} }); toast('חזרנו למחירי הבסיס'); } }
  });
  // שמירה בעת שינוי שדה (אחרי יציאה מהשדה או Enter), ולא בכל הקשה – כדי לא לקפוץ בזמן ההקלדה
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.item) { const [ci, ii] = idx(t.dataset.item); const v = num(t.value); if (v == null) { t.value = CONFIG.menu[ci].items[ii][t.dataset.f]; return; } setItem(t.dataset.item, t.dataset.f, v, baseItem(ci, ii)[t.dataset.f]); saved(); return; }
    if (t.dataset.sold) { setItem(t.dataset.sold, 'soldOut', t.checked ? null : true, null); toast(t.checked ? 'הפריט חזר לתפריט' : 'הפריט סומן כאזל'); return; }
    if (t.dataset.town) {
      const i = CONFIG.deliveryAreas.findIndex(a => a.town === t.dataset.town), b = baseTown(i)[t.dataset.f];
      if (t.dataset.f === 'freeOver' && t.value.trim() === '') { setTown(t.dataset.town, 'freeOver', null, b); saved(); return; }
      const v = num(t.value); if (v == null) { t.value = CONFIG.deliveryAreas[i][t.dataset.f] ?? ''; return; }
      setTown(t.dataset.town, t.dataset.f, v, b); saved(); return;
    }
    if (t.dataset.deal === 'enabled') { setDeal('enabled', t.checked, BASE.deal.enabled); toast(t.checked ? 'המבצע פעיל' : 'המבצע כבוי'); return; }
    if (t.dataset.deal === 'price') { const v = num(t.value); if (v == null) { t.value = CONFIG.deal.price; return; } setDeal('price', v, BASE.deal.price); saved(); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.pf input')) e.target.blur(); });
  const idx = key => { const [cid, iid] = key.split('/'); const ci = CONFIG.menu.findIndex(c => c.id === cid); return [ci, CONFIG.menu[ci].items.findIndex(i => i.id === iid)]; };
  const saved = () => toast('נשמר');

  function start() {
    $('#shop-name').textContent = CONFIG.shop.name;
    renderAll();
    // שינוי שנעשה בטאב אחר (או איפוס) – מרעננים
    store.subscribe(kind => { if (kind === 'overrides') { store.applyOverrides(CONFIG); if (!document.activeElement || !document.activeElement.matches('.pf input')) renderAll(); else renderHeader(); } });
  }

  /* ---------- כניסה אוטומטית אם כבר הוזן קוד בטאב הזה ---------- */
  let okStored = false; try { okStored = sessionStorage.getItem('pizza-admin-ok') === '1'; } catch (e) { /* ignore */ }
  if (okStored) enter();
})();
