/* פיצה בצומת — לוגיקת האתר. כל הנתונים מגיעים מ-config.js. אין שרת: הכול בדפדפן. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const S = CONFIG.shop.currency;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => `${n} ${S}`;
  const PARAMS = new URLSearchParams(location.search);
  const STORE_KEY = 'pizza-demo-v1';

  // מספר וואטסאפ: קבוע מ-config.js. ל-demo אפשר לעקוף עם ?wa=9725XXXXXXX (נשמר בדפדפן).
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } } };
  if (PARAMS.get('wa')) ls.set('pizza-demo-wa', PARAMS.get('wa').replace(/\D/g, ''));
  const WA = ls.get('pizza-demo-wa') || WHATSAPP_NUMBER;
  const VIA_WA = ((CONFIG.ordering || {}).via || 'site') === 'whatsapp';

  /* ---------------- אייקונים מינימליים (קו אחד) ---------------- */
  const svg = inner => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  const ICONS = {
    pizzas: svg('<path d="M12 3 3 19.5a14 14 0 0 0 18 0Z"/><path d="M5.3 16.8a10.5 10.5 0 0 1 13.4 0"/><circle cx="12" cy="9.5" r="1.3"/><circle cx="9.6" cy="14.6" r="1.3"/><circle cx="14.4" cy="14.6" r="1.3"/>'),
    breads: svg('<path d="M4 9.5C4 7 6 6 8.5 6h7C18 6 20 7 20 9.5V17a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z"/><path d="M8.5 6v12M12 6v12M15.5 6v12"/>'),
    sides: svg('<path d="M5.5 10h13l-1.4 10H6.9Z"/><path d="M8.5 10V4.5M11.5 10V3.5M14.5 10V4.5M17 10V6"/>'),
    salads: svg('<path d="M3 11.5h18a9 9 0 0 1-18 0Z"/><path d="M7.5 11.5c.8-3 2.3-5 4.5-6 2.2 1 3.7 3 4.5 6"/>'),
    pasta: svg('<path d="M3 12.5h18a9 9 0 0 1-18 0Z"/><path d="M6.5 12.5c0-4 2-7 5.5-7s5.5 3 5.5 7"/><path d="M9.5 12.5c0-2.2 1-4 2.5-4s2.5 1.8 2.5 4"/>'),
    desserts: svg('<path d="M4.5 10.5h15l-1.8 9.5H6.3Z"/><path d="M8 10.5a4 4 0 0 1 8 0"/><circle cx="12" cy="4.5" r="1.2"/>'),
    drinks: svg('<path d="M9.5 2.5h5v3.5l2 3V20a1.5 1.5 0 0 1-1.5 1.5H9A1.5 1.5 0 0 1 7.5 20V9l2-3Z"/><path d="M7.5 13.5h9"/>'),
    sauces: svg('<path d="M12 3c3.8 4.6 6 7.6 6 10.5a6 6 0 0 1-12 0C6 10.6 8.2 7.6 12 3Z"/>'),
  };
  CONFIG.menu.forEach(c => { if (c.iconAs && ICONS[c.iconAs]) ICONS[c.id] = ICONS[c.iconAs]; }); // קטגוריה בלי אייקון משלה
  // תמונת מנה לפי מוסכמה: assets/img/<קטגוריה>-<פריט>.jpg (או item.img ב-config). אם הקובץ חסר, מוצג אייקון.
  const imgSrc = (cat, it) => it.img === false || (cat.layout === 'list' && !it.img) ? null : (it.img || `assets/img/${cat.id}-${it.id}.jpg`);
  const photo = (cat, it, cls) => { const src = imgSrc(cat, it); return src ? `<img src="${esc(src)}" alt="" loading="lazy" onload="this.parentElement.classList.add('has-img')" onerror="this.remove()">` : ''; };
  const WA_ICON = svg('<path d="M20.5 11.7a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.4-4.2a8.5 8.5 0 1 1 15.6-4.6Z"/><path d="M9.2 8.6c.2-.5.5-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.7c.1.2 0 .4-.1.6l-.5.6c.6 1.1 1.5 2 2.7 2.6l.6-.6c.2-.2.4-.2.6-.1l1.6.8c.3.1.4.3.4.5-.1 1-1 1.7-2 1.7-3 0-6.2-3.2-6.2-6.2 0-.6.2-1.2.4-1.5Z"/>');

  /* ---------------- שעות פתיחה ---------------- */
  const TZ = CONFIG.shop.timeZone;
  const DAY = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  const toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

  function nowParts() {
    const o = PARAMS.get('t');
    if (o) {
      const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(o);
      if (m) { const [y, mo, d, h, mi] = m.slice(1).map(Number); return { y, mo, d, h, mi, weekday: new Date(Date.UTC(y, mo - 1, d)).getUTCDay(), override: true }; }
    }
    const f = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', weekday: 'short' });
    const p = {}; f.formatToParts(new Date()).forEach(x => p[x.type] = x.value);
    return { y: +p.year, mo: +p.month, d: +p.day, h: (+p.hour) % 24, mi: +p.minute, weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), override: false };
  }
  const addDays = (p, n) => { const d = new Date(Date.UTC(p.y, p.mo - 1, p.d + n)); return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), weekday: d.getUTCDay() }; };

  // שקיעה (אלגוריתם NOAA מקוצר), מספיק מדויק לדקות בודדות.
  function sunsetUTC(y, mo, d) {
    const lat = CONFIG.shop.lat, lng = CONFIG.shop.lng, rad = Math.PI / 180, J2000 = 2451545;
    const jd = Date.UTC(y, mo - 1, d) / 86400000 + 2440587.5;
    const n = Math.round(jd - J2000 + 0.0008);
    const Js = n - lng / 360;
    const M = ((357.5291 + 0.98560028 * Js) % 360 + 360) % 360;
    const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
    const L = (M + C + 180 + 102.9372) % 360;
    const Jt = J2000 + Js + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * L * rad);
    const dec = Math.asin(Math.sin(L * rad) * Math.sin(23.4397 * rad));
    const cw = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
    const w = Math.acos(Math.max(-1, Math.min(1, cw))) / rad;
    return new Date((Jt + w / 360 - 2440587.5) * 86400000);
  }
  function minutesInTZ(date) {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', hour: 'numeric', minute: 'numeric' });
    const p = {}; f.formatToParts(date).forEach(x => p[x.type] = x.value);
    return ((+p.hour) % 24) * 60 + (+p.minute);
  }
  const H = CONFIG.hours, MS = H.motzeiShabbat || null;
  const motzashOpenMin = p => MS ? minutesInTZ(sunsetUTC(p.y, p.mo, p.d)) + MS.shabbatEndsMinutesAfterSunset + MS.opensMinutesAfterShabbatEnds : 0;
  // לוח הזמנים של יום נתון: { o, c } בדקות מחצות, או null כשסגור. שישי/שבת לפי config: friday / saturday / motzeiShabbat.
  function daySched(q) {
    const W = H.weekdays, rng = x => ({ o: toMin(x.open), c: toMin(x.close) });
    if (W.days.includes(q.weekday)) return rng(W);
    if (q.weekday === 5 && H.friday && H.friday.open) return rng(H.friday);
    if (q.weekday === 6 && MS) return { o: motzashOpenMin(q), c: toMin(MS.close), motzash: true };
    if (q.weekday === 6 && H.saturday && H.saturday.open) return rng(H.saturday);
    return null;
  }

  function nextOpening(p) {
    for (let i = 1; i <= 7; i++) {
      const q = addDays(p, i), s = daySched(q);
      if (!s) continue;
      if (s.motzash) return { label: i === 1 ? 'מחר במוצאי שבת' : 'במוצאי שבת', time: hhmm(s.o) };
      return { label: i === 1 ? 'מחר' : `ביום ${DAY[q.weekday]}`, time: hhmm(s.o) };
    }
    return { label: '', time: '' };
  }
  function shopStatus(p = nowParts()) {
    const t = p.h * 60 + p.mi, s = daySched(p);
    const closed = (short, n) => ({ open: false, short, next: `נפתח ${n.label} ב-${n.time}`, reopen: n });
    if (!s) return closed(p.weekday === 5 && MS ? 'סגור בשישי ובשבת' : 'סגור היום', nextOpening(p));
    if (t >= s.o && t < s.c) return { open: true, short: s.motzash ? 'פתוח עכשיו (מוצ״ש)' : 'פתוח עכשיו', next: `סוגרים ב-${hhmm(s.c)}` };
    if (t < s.o) return closed(s.motzash ? 'שבת שלום' : 'סגור כעת', s.motzash ? { label: 'הערב (חצי שעה אחרי צאת השבת)', time: hhmm(s.o) } : { label: 'היום', time: hhmm(s.o) });
    return closed('סגור כעת', nextOpening(p));
  }

  /* ---------------- מצב ---------------- */
  const state = { cart: [], mode: 'delivery', town: '', name: '', phone: '', address: '', notes: '', payment: CONFIG.payment[0].id, dealDrink: '' };
  try { Object.assign(state, JSON.parse(ls.get(STORE_KEY) || '{}')); } catch (e) { /* ignore */ }
  if (!Array.isArray(state.cart)) state.cart = [];
  const save = () => ls.set(STORE_KEY, JSON.stringify(state));
  const store = window.OrderStore;
  if (store && store.applyOverrides) store.applyOverrides(CONFIG); // מחירים/אזל/משלוחים ששונו במסך הניהול
  let status = shopStatus();
  const cats = CONFIG.menu;
  const findCat = id => cats.find(c => c.id === id);
  const findItem = (catId, itemId) => findCat(catId).items.find(i => i.id === itemId);

  const linesTotal = () => state.cart.reduce((a, l) => a + l.unit * l.qty, 0);
  const subtotal = () => linesTotal() - comboCalc().save; // אחרי הנחות מבצע
  const count = () => state.cart.reduce((a, l) => a + l.qty, 0);


  /* ---------------- מבצעים אוטומטיים (CONFIG.combos) ---------------- */
  // כל מבצע: { title, price, slots: [{ cat, size? }] }. ההנחה = מחירי הבסיס של הפריטים שבמבצע פחות מחיר המבצע (תוספות בתשלום רגיל).
  // בוחרים את השילוב שחוסך הכי הרבה ללקוח.
  const lineSize = l => { try { return JSON.parse(l.key)[2]; } catch (e) { return null; } };
  function comboCalc() {
    const C = CONFIG.combos || [];
    if (!C.length) return { applied: [], save: 0 };
    const units = [];
    state.cart.forEach(l => {
      if (l.deal) return;
      const cat = findCat(l.catId), it = cat && cat.items.find(i => i.id === l.itemId); if (!it) return;
      const size = lineSize(l), base = basePrice(it, size);
      if (typeof base !== 'number') return;
      for (let i = 0; i < Math.min(l.qty, 12); i++) units.push({ cat: l.catId, size, base });
    });
    units.sort((a, b) => b.base - a.base);
    const take = (combo, used) => { // לכל משבצת במבצע: הפריט היקר ביותר שעוד פנוי
      const idx = [];
      for (const s of combo.slots) {
        const k = units.findIndex((u, i) => !used[i] && !idx.includes(i) && u.cat === s.cat && (!s.size || u.size === s.size));
        if (k < 0) return null;
        idx.push(k);
      }
      return idx;
    };
    let best = { applied: [], save: 0 }, steps = 0;
    (function go(used, applied, save) {
      if (save > best.save) best = { applied, save };
      if (applied.length >= 8 || ++steps > 4000) return;
      C.forEach(combo => {
        const idx = take(combo, used); if (!idx) return;
        const s = idx.reduce((a, i) => a + units[i].base, 0) - combo.price; if (s <= 0) return;
        const u2 = used.slice(); idx.forEach(i => { u2[i] = true; });
        go(u2, applied.concat({ title: combo.title, price: combo.price, save: s }), save + s);
      });
    })([], [], 0);
    // מאחדים מבצעים זהים לשורה אחת
    const rows = [];
    best.applied.forEach(a => { const r = rows.find(x => x.title === a.title); if (r) { r.n += 1; r.save += a.save; } else rows.push({ title: a.title, n: 1, save: a.save }); });
    return { applied: rows.map(r => ({ label: `${r.title}${r.n > 1 ? ` ×${r.n}` : ''}`, amount: r.save })), save: best.save };
  }

  function basePrice(it, size) { if (it.price != null) return it.price; if (it.single != null) return it.single; return it[size]; }
  function priceLabel(cat, it) {
    if (it.price != null) return (cat.priceFrom ? 'מ-' : '') + money(it.price);
    if (it.single != null) return money(it.single);
    const L = cat.sizeLabels;
    return `<span class="l"><span class="sz">${L.personal}</span> ${it.personal} ${S}</span><span class="l"><span class="sz">${L.family}</span> ${it.family} ${S}</span>`;
  }

  /* ---------------- רינדור עמוד ---------------- */
  function renderStatic() {
    const sh = CONFIG.shop;
    $('#brand-name').textContent = sh.name;
    const eb = $('#hero-kosher'); eb.textContent = sh.eyebrow || sh.kosher || ''; eb.hidden = !eb.textContent;
    $('#hero-headline').innerHTML = sh.headline || 'פיצה חמה, <em>עד הדלת</em>'; // HTML מתוך config.js בלבד
    if (sh.deliveryLead) $('#delivery-lead').textContent = sh.deliveryLead;
    const banner = (CONFIG.demo || {}).banner; if (banner) { const b = $('#demo-banner'); b.textContent = banner; b.hidden = false; }
    $('#hero-lede').textContent = sh.tagline;
    $('#footer-name').textContent = sh.name;
    $('#footer-address').textContent = sh.address;
    $('#footer-phone').innerHTML = `טלפון: <a href="tel:${esc(sh.phone)}">${esc(sh.phone)}</a>`;
    $('#pickup-note').textContent = `${CONFIG.pickup.label}: ${CONFIG.pickup.note}`;
    $('#towns').innerHTML = CONFIG.deliveryAreas.map(t => `<li><span>${esc(t.town)}</span><span>מינ׳ ${t.min} · ${t.fee} ${S}${t.freeOver ? ` · <b class="free">חינם מעל ${t.freeOver}</b>` : ''}</span></li>`).join('');
    const H = CONFIG.hours;
    $('#hours-list').innerHTML = H.rows ? H.rows.map(r => `<li><span>${esc(r.label)}</span><span${r.muted ? ' class="closed-day"' : ''}>${esc(r.value)}</span></li>`).join('') : `<li><span>ראשון–חמישי</span><span>${H.weekdays.open}–${H.weekdays.close}</span></li><li><span>שישי</span><span class="closed-day">סגור</span></li><li><span>מוצאי שבת</span><span>מחצי שעה אחרי צאת השבת עד ${MS.close}</span></li>`;
    const p = nowParts();
    if (p.override) { const el = $('#demo-time'); el.hidden = false; el.textContent = `זמן דמו: יום ${DAY[p.weekday]} ${hhmm(p.h * 60 + p.mi)}`; }
  }

  // (store מוגדר למעלה, לפני קריאת המחירים)
  const paused = () => !!(store && store.settings().paused);
  // מצב דמו "תמיד פתוח": מההגדרות (מסך העובדים) ואם לא נקבע שם – מ-config. לא חל כשמדמים שעה עם ?t=
  const alwaysOpen = () => { const v = store ? store.settings().alwaysOpen : undefined; return typeof v === 'boolean' ? v : !!(CONFIG.demo && CONFIG.demo.alwaysOpen); };
  function renderStatus() {
    const np = nowParts();
    status = shopStatus(np);
    const forced = !status.open && !np.override && alwaysOpen();
    if (forced) status = { open: true, demoOpen: true, short: 'פתוח להזמנות', next: 'מצב דמו' };
    if (!np.override) { const chip = $('#demo-time'); chip.hidden = !forced; if (forced) chip.textContent = 'דמו: מקבלים הזמנות גם מחוץ לשעות הפעילות'; }
    // "השהיית הזמנות" ממסך העובדים: החנות פתוחה אבל לא מקבלת הזמנות כרגע
    if (status.open && paused()) status = { open: false, paused: true, short: 'ההזמנות מושהות', next: 'עומס בחנות – נסו שוב בעוד כמה דקות' };
    const el = $('#status');
    el.classList.toggle('closed', !status.open);
    $('#status-text').textContent = `${status.short} · ${status.next}`;
    document.body.classList.toggle('closed', !status.open);
    const b = $('#closed-banner');
    b.hidden = status.open;
    if (status.paused) $('#closed-text').textContent = 'יש עומס בחנות כרגע וההזמנות מושהות לכמה דקות. אפשר להכין את הסל – נפתח שוב ממש בקרוב.';
    else if (!status.open) $('#closed-text').textContent = `החנות סגורה כעת. ${status.next}. אפשר לעיין בתפריט, ההזמנה תיפתח כשנחזור.`;
    if ($('#totals')) renderTotals();
  }
  if (store) store.subscribe(kind => {
    if (kind === 'settings') { renderStatus(); }
    if (kind === 'overrides') { // בעל העסק שינה מחיר/זמינות/משלוח – מרעננים את התפריט בלי לאבד את הסל
      store.applyOverrides(CONFIG); renderMenu(); refreshAddBadges();
      if ($('#totals')) { renderDeal(); renderDeliveryUI(); renderTotals(); }
      if (sheetCtx && !$('#sheet-item').hidden) hideSheets();
    }
  });

  function renderMenu() {
    $('#tabs-inner').innerHTML = cats.map(c => `<a class="tab" href="#cat-${c.id}" data-tab="${c.id}">${esc(c.title)}</a>`).join('');
    const combos = CONFIG.combos || [];
    const combosHtml = combos.length ? `<section class="combos" id="combos"><h2>מבצעים</h2><div class="combo-grid">${combos.map(c => `<div class="combo"><span class="combo-t">${esc(c.title)}</span><span class="combo-p">${money(c.price)}</span>${c.desc ? `<span class="combo-d">${esc(c.desc)}</span>` : ''}</div>`).join('')}</div><p class="combo-note">מוסיפים לסל כרגיל – ההנחה מחושבת אוטומטית.</p></section>` : '';
    $('#menu').innerHTML = combosHtml + cats.map(c => {
      const sub = c.sub != null ? esc(c.sub) : c.type === 'pizza' ? 'מחיר אישית / משפחתית. תוספות לפי בחירה.' : c.type === 'pasta' ? 'לבחירה: סוג פסטה ותוספות.' : '';
      const body = c.compact
        ? `<ul class="list${c.thumbs ? ' thumbs' : ''}">${c.items.map(it => `<li><button class="row${it.soldOut ? ' soldout' : ''}" type="button" data-open="${c.id}/${it.id}">${c.thumbs ? `<span class="thumb">${ICONS[c.id] || ICONS.pizzas}${photo(c, it)}</span>` : ''}<span class="row-name">${esc(it.name)}</span><span class="row-price">${money(it.price)}</span>${addBtn(c.id, it.id)}</button></li>`).join('')}</ul>`
        : c.layout === 'list' // שורות טקסט (בלי תמונות), לחיצה פותחת את גיליון הפריט
        ? `<ul class="list rich">${c.items.map(it => `<li><button class="row${it.soldOut ? ' soldout' : ''}" type="button" data-open="${c.id}/${it.id}"><span class="row-main"><span class="row-name">${esc(it.name)}</span>${it.desc ? `<span class="row-desc">${esc(it.desc)}</span>` : ''}</span><span class="row-price">${priceLabel(c, it)}</span>${addBtn(c.id, it.id)}</button></li>`).join('')}</ul>`
        : `<div class="grid">${c.items.map(it => `
            <button class="card${it.soldOut ? ' soldout' : ''}" type="button" data-open="${c.id}/${it.id}">
              <span class="circle">${ICONS[c.id] || ICONS.pizzas}${photo(c, it)}</span>
              <span class="card-name">${esc(it.name)}</span>
              ${it.desc ? `<span class="card-desc">${esc(it.desc)}</span>` : ''}
              ${it.note ? `<span class="card-note">${esc(it.note)}</span>` : ''}
              <span class="card-price">${priceLabel(c, it)}</span>
              ${addBtn(c.id, it.id)}
            </button>`).join('')}</div>`;
      return `<section class="category" id="cat-${c.id}" data-cat="${c.id}"><h2>${esc(c.title)}</h2>${sub ? `<p class="cat-sub">${sub}</p>` : ''}${body}</section>`;
    }).join('');
  }
  function addBtn(catId, itemId) {
    if (findItem(catId, itemId).soldOut) return `<span class="card-add out" data-add="${catId}/${itemId}">אזל</span>`;
    const n = state.cart.filter(l => l.catId === catId && l.itemId === itemId && !l.deal).reduce((a, l) => a + l.qty, 0);
    return `<span class="card-add ${n ? 'in' : ''}" data-add="${catId}/${itemId}">${n ? `${n} בסל` : '+'}</span>`;
  }
  function refreshAddBadges() {
    $$('[data-add]').forEach(el => { const [c, i] = el.dataset.add.split('/'); el.outerHTML = addBtn(c, i); });
  }

  /* ---------------- scroll spy + ניווט טאבים ---------------- */
  function initSpy() {
    const bar = $('#tabs-inner'), tabs = () => $$('.tab'), secs = () => $$('.category');
    const offset = () => $('#topbar').getBoundingClientRect().height + $('#tabs').getBoundingClientRect().height + 2;
    let locked = null, lockTimer = 0, raf = 0;
    const centerTab = (tab, smooth) => {
      const b = bar.getBoundingClientRect(), t = tab.getBoundingClientRect();
      const d = (t.left + t.width / 2) - (b.left + b.width / 2);
      if (Math.abs(d) > 2) bar.scrollBy({ left: d, behavior: smooth ? 'smooth' : 'auto' });
    };
    const setActive = (id, smooth = true) => {
      let act = null;
      tabs().forEach(t => { const on = t.dataset.tab === id; t.classList.toggle('active', on); if (on) act = t; });
      if (act) centerTab(act, smooth);
    };
    const current = () => {
      const top = offset() + 4; const S = secs(); let cur = S[0];
      for (const sec of S) { if (sec.getBoundingClientRect().top <= top) cur = sec; else break; }
      return cur.dataset.cat;
    };
    const spy = () => { if (locked) return; const id = current(); if (!$('.tab.active') || $('.tab.active').dataset.tab !== id) setActive(id); };
    const unlock = () => { locked = null; clearTimeout(lockTimer); };
    const goTo = id => {
      const sec = $(`#cat-${id}`); if (!sec) return;
      const top = Math.max(0, sec.getBoundingClientRect().top + scrollY - offset() + 1);
      locked = id; setActive(id);
      clearTimeout(lockTimer); lockTimer = setTimeout(unlock, 1200);
      window.scrollTo({ top, behavior: 'smooth' });
      if (history.replaceState) history.replaceState(null, '', `#cat-${id}`);
    };
    bar.addEventListener('click', e => { const t = e.target.closest('.tab'); if (!t) return; e.preventDefault(); goTo(t.dataset.tab); });
    // גלילה ידנית של המשתמש משחררת את הנעילה
    ['touchstart', 'wheel', 'keydown'].forEach(ev => window.addEventListener(ev, unlock, { passive: true }));
    if ('onscrollend' in window) window.addEventListener('scrollend', () => { if (locked) { clearTimeout(lockTimer); lockTimer = setTimeout(unlock, 150); } });
    window.addEventListener('scroll', () => {
      $('#topbar').classList.toggle('scrolled', scrollY > 8);
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; spy(); });
    }, { passive: true });
    window.addEventListener('resize', spy);
    setActive(cats[0].id, false);
    if (location.hash.startsWith('#cat-')) setTimeout(() => goTo(location.hash.slice(5)), 50);
  }

  /* ---------------- גיליון פריט ---------------- */
  let sheetCtx = null;
  function openItem(catId, itemId) {
    const cat = findCat(catId), it = findItem(catId, itemId);
    const hasSizes = it.personal != null && it.family != null;
    const L = cat.sizeLabels || {};
    let html = `<button class="close" data-close aria-label="סגירה">✕</button>
      ${imgSrc(cat, it) ? `<div class="item-hero">${ICONS[catId] || ICONS.pizzas}${photo(cat, it)}</div>` : '<div class="item-nohero"></div>'}
      <h2 class="item-title">${esc(it.name)}</h2>
      ${it.desc ? `<p class="item-desc">${esc(it.desc)}</p>` : ''}
      ${it.note ? `<p class="item-note">${esc(it.note)}</p>` : ''}`;
    if (hasSizes) {
      html += `<div class="grp"><div class="grp-t">גודל</div><div class="seg">
        <label class="segopt"><input type="radio" name="size" value="personal" checked><span>${esc(L.personal)}<b>${money(it.personal)}</b></span></label>
        <label class="segopt"><input type="radio" name="size" value="family"><span>${esc(L.family)}<b>${money(it.family)}</b></span></label></div></div>`;
    } else if (it.single != null) {
      html += `<div class="grp"><div class="grp-t">גודל</div><div class="opts"><label class="opt"><input type="radio" checked disabled><span>${esc(it.singleLabel || 'אישית')}</span><b>${money(it.single)}</b></label></div></div>`;
    }
    // אופציה: data-pp = מחיר באישית, data-pf = מחיר במשפחתית, data-label = טקסט לסל
    const chip = (label, pp, pf, showPrice = true) =>
      `<label class="chip"><input type="checkbox" data-pp="${pp}" data-pf="${pf}" data-label="${esc(label)}"><span>${esc(label)}${showPrice && (pp || pf) ? `<em>+${pp}</em>` : ''}</span></label>`;
    if (cat.type === 'pizza') {
      (cat.toppingTiers || []).forEach(t => {
        html += `<div class="grp"><div class="grp-t">${esc(t.title)}<small>${hasSizes ? `${L.personal} +${t.personal} ₪ · ${L.family} +${t.family} ₪` : `+${t.personal} ₪ לתוספת`}</small></div><div class="chips">${t.options.map(o => chip(o, t.personal, t.family, false)).join('')}</div></div>`;
      });
    }
    if (cat.type === 'bread' && it.cheese) {
      const a = cat.cheeseAddon;
      html += `<div class="grp"><div class="grp-t">${esc(a.title)}<small>${hasSizes ? `${L.personal} +${a.personal} ₪ · ${L.family} +${a.family} ₪` : `+${a.personal} ₪`}</small></div><div class="opts">
        <label class="opt"><input type="radio" name="cheese" data-pp="0" data-pf="0" data-label="" checked><span>ללא תוספת</span><b>כלול</b></label>
        ${a.options.map(o => `<label class="opt"><input type="radio" name="cheese" data-pp="${a.personal}" data-pf="${a.family}" data-label="${esc(o)}"><span>${esc(o)}</span><b>+${hasSizes ? `${a.personal} / ${a.family}` : a.personal} ${S}</b></label>`).join('')}</div></div>`;
    }
    if (cat.type === 'pasta') {
      if ((cat.pastaTypes || []).length) html += `<div class="grp"><div class="grp-t">${esc(cat.typeLabel || 'סוג פסטה')}</div><div class="opts">${cat.pastaTypes.map((p, i) => `<label class="opt"><input type="radio" name="ptype" data-pp="${p.extra}" data-pf="${p.extra}" data-label="${esc(p.name)}" ${i === 0 ? 'checked' : ''}><span>${esc(p.name)}</span><b>${p.extra ? `+${money(p.extra)}` : 'כלול'}</b></label>`).join('')}</div></div>`;
      if ((cat.addons || []).length) html += `<div class="grp"><div class="grp-t">תוספות</div><div class="chips">${cat.addons.map(a => chip(a.name, a.price, a.price)).join('')}</div></div>`;
    }
    html += `<div class="field"><label for="item-note">הערות למטבח</label><input id="item-note" type="text" maxlength="120" placeholder="למשל: בלי בצל, חתוך ל-8" autocomplete="off"></div>
      <div class="sheet-actions">
        <div class="qty"><button type="button" data-q="-1" aria-label="פחות">−</button><span class="v" id="item-qty">1</span><button type="button" data-q="1" aria-label="יותר">+</button></div>
        <button class="btn" type="button" id="item-add" ${status.open ? '' : 'disabled'}>${status.open ? `הוסף לסל · <span id="item-price"></span>` : 'ההזמנה סגורה כעת'}</button>
      </div>`;
    $('#item-body').innerHTML = html;
    sheetCtx = { cat, it, hasSizes, qty: 1 };
    updateItemPrice();
    showSheet('#sheet-item');
  }
  function readItemForm() {
    const { it, hasSizes } = sheetCtx;
    const size = hasSizes ? ($('#sheet-item input[name="size"]:checked') || {}).value || 'personal' : (it.single != null ? 'single' : null);
    const priceKey = size === 'family' ? 'pf' : 'pp';
    const opts = $$('#sheet-item input[data-label]:checked').filter(i => i.dataset.label).map(i => ({ label: i.dataset.label, price: +i.dataset[priceKey] || 0 }));
    const unit = basePrice(it, size) + opts.reduce((a, o) => a + o.price, 0);
    return { size, opts, unit, note: ($('#item-note').value || '').trim() };
  }
  function updateItemPrice() {
    const f = readItemForm();
    const el = $('#item-price'); if (el) el.textContent = money(f.unit * sheetCtx.qty);
    $('#item-qty').textContent = sheetCtx.qty;
    $('#sheet-item [data-q="-1"]').disabled = sheetCtx.qty <= 1;
  }
  function addFromSheet() {
    const { cat, it, hasSizes, qty } = sheetCtx; const f = readItemForm();
    const sizeLabel = hasSizes ? cat.sizeLabels[f.size] : (it.single != null ? (it.singleLabel || '') : '');
    const key = JSON.stringify([cat.id, it.id, f.size, f.opts.map(o => o.label), f.note]);
    const existing = state.cart.find(l => l.key === key);
    if (existing) existing.qty += qty;
    else state.cart.push({ key, catId: cat.id, itemId: it.id, name: it.name, sizeLabel, opts: f.opts, note: f.note, unit: f.unit, qty });
    save(); hideSheets(); refreshAddBadges(); renderCartBar(); toast(`${it.name} נוסף לסל`, true);
  }
  function quickAdd(catId, itemId) {
    const it = findItem(catId, itemId);
    const key = JSON.stringify([catId, itemId, null, [], '']);
    const ex = state.cart.find(l => l.key === key);
    if (ex) ex.qty += 1; else state.cart.push({ key, catId, itemId, name: it.name, sizeLabel: '', opts: [], note: '', unit: it.price, qty: 1 });
    save(); refreshAddBadges(); renderCartBar(); toast(`${it.name} נוסף לסל`, true);
  }

  /* ---------------- סל ---------------- */
  function calcDelivery(sub) {
    if (state.mode === 'pickup') return { ok: true, fee: 0, pickup: true };
    const t = CONFIG.deliveryAreas.find(a => a.town === state.town);
    if (!t) return { ok: false, fee: 0, reason: 'בחרו יישוב למשלוח' };
    if (sub < t.min) return { ok: false, fee: t.fee, town: t, missing: t.min - sub, progress: sub / t.min, reason: `חסרים ${t.min - sub} ${S} למינימום ההזמנה ל${t.town} (${t.min} ${S})` };
    const free = t.freeOver != null && sub >= t.freeOver;
    return { ok: true, fee: free ? 0 : t.fee, town: t, free, toFree: t.freeOver != null && !free ? t.freeOver - sub : 0, progress: t.freeOver ? sub / t.freeOver : 1 };
  }
  const phoneOk = p => (p || '').replace(/\D/g, '').length >= 9;
  const AF = CONFIG.addressField || {}; // טקסטים לשדה הכתובת (לא חובה)
  function validation() {
    const sub = subtotal(), d = calcDelivery(sub);
    if (!status.open) return { ok: false, reason: `החנות סגורה כעת. ${status.next}` };
    if (!state.cart.length) return { ok: false, reason: 'הסל ריק' };
    if (!d.ok) return { ok: false, reason: d.reason };
    if (!state.name.trim()) return { ok: false, reason: 'נא למלא שם' };
    if (!phoneOk(state.phone)) return { ok: false, reason: 'נא למלא מספר טלפון תקין' };
    if (state.mode === 'delivery' && !state.address.trim()) return { ok: false, reason: AF.missing || 'נא למלא כתובת למשלוח (או תיאור מקום בבסיס)' };
    return { ok: true, d };
  }

  function openCart() {
    const sh = CONFIG.shop;
    $('#cart-body').innerHTML = `<button class="close" data-close aria-label="סגירה">✕</button>
      <h2 class="cart-title">ההזמנה שלי</h2>
      <div id="lines"></div>
      <div id="deal"></div>
      <div class="sec-t">משלוח או איסוף</div>
      <div class="segment"><button type="button" data-mode="delivery">משלוח</button><button type="button" data-mode="pickup">${esc(CONFIG.pickup.label)}</button></div>
      <div id="town-wrap" class="field"><label for="town">יישוב</label><select id="town"><option value="">בחרו יישוב…</option>${CONFIG.deliveryAreas.map(t => `<option value="${esc(t.town)}">${esc(t.town)} · משלוח ${t.fee} ${S} · מינ׳ ${t.min} ${S}</option>`).join('')}</select></div>
      <div id="dinfo"></div>
      <div class="sec-t">פרטים</div>
      <div class="field"><label for="f-name">שם</label><input id="f-name" data-f="name" type="text" autocomplete="name" value="${esc(state.name)}"></div>
      <div class="field"><label for="f-phone">טלפון</label><input id="f-phone" data-f="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="05X-XXXXXXX" value="${esc(state.phone)}"></div>
      <div class="field" id="addr-wrap"><label for="f-address">כתובת למשלוח</label><textarea id="f-address" data-f="address" rows="2" placeholder="${esc(AF.placeholder || 'רחוב ומספר, או: בסיס / שער / מיקום מפגש')}">${esc(state.address)}</textarea>${AF.hint === '' ? '' : `<p class="hint">${esc(AF.hint || 'לחיילים בבסיס: כתבו את שם הבסיס ואיפה לפגוש את השליח.')}</p>`}</div>
      <div class="field"><label for="f-notes">הערות להזמנה</label><textarea id="f-notes" data-f="notes" rows="2" placeholder="לא חובה">${esc(state.notes)}</textarea></div>
      <div class="sec-t">תשלום</div>
      <div class="pay" id="pay"></div>
      <div class="totals" id="totals"></div>
      ${VIA_WA
        ? `<div class="sheet-actions"><a class="btn wa" id="send" target="_blank" rel="noopener">${WA_ICON}<span>שליחת ההזמנה בוואטסאפ</span></a></div>`
        : `<div class="sheet-actions"><button class="btn" id="send" type="button"><span>שליחת ההזמנה</span><span class="btn-total" id="send-total"></span></button></div>`}
      <p class="msg" id="send-msg"></p>
      <p class="hint" style="text-align:center;color:var(--muted);font-size:.78rem;margin-top:4px">${VIA_WA ? `ההזמנה נשלחת כהודעת וואטסאפ מוכנה. ${esc(sh.name)} מאשרים בחזרה בהודעה.` : `ההזמנה מגיעה ישירות למסך ההזמנות של ${esc(sh.name)}. התשלום ${state.mode === 'pickup' ? 'באיסוף' : 'לשליח'}.`}</p>`;
    renderCartLines(); renderDeal(); renderDeliveryUI(); renderPay(); renderTotals();
    showSheet('#sheet-cart');
  }
  function renderCartLines() {
    const el = $('#lines'); if (!el) return;
    if (!state.cart.length) { el.innerHTML = `<p class="empty">הסל ריק. חזרו לתפריט ובחרו משהו טעים.</p>`; return; }
    el.innerHTML = `<div class="lines">${state.cart.map((l, i) => `
      <div class="line">
        <div class="line-main">
          <div class="line-name">${esc(l.name)}${l.sizeLabel ? ` <span style="color:var(--muted);font-weight:500">(${esc(l.sizeLabel)})</span>` : ''}</div>
          ${l.opts.length ? `<div class="line-opts">${l.opts.map(o => esc(o.label)).join(', ')}</div>` : ''}
          ${l.note ? `<div class="line-opts">הערה: ${esc(l.note)}</div>` : ''}
          <div style="display:flex;align-items:center"><div class="qty"><button type="button" data-lq="${i}/-1">−</button><span class="v">${l.qty}</span><button type="button" data-lq="${i}/1">+</button></div><button type="button" class="remove" data-rm="${i}">הסרה</button></div>
        </div>
        <div class="line-price">${money(l.unit * l.qty)}</div>
      </div>`).join('')}</div>${comboCalc().applied.map(c => `<div class="dinfo good combo-hit">מבצע הופעל: ${esc(c.label)} · חסכתם ${money(c.amount)}</div>`).join('')}`;
  }
  function renderDeal() {
    const el = $('#deal'); if (!el) return;
    const D = CONFIG.deal;
    if (!D || !D.enabled || !state.cart.length || state.cart.some(l => l.deal) || D.items.some(x => !x.chooseFrom && findItem(x.categoryId, x.itemId).soldOut)) { el.innerHTML = ''; return; }
    const regular = D.items.reduce((a, x) => { const it = findItem(x.categoryId, x.itemId); return a + basePrice(it, x.size || null); }, 0);
    const choice = D.items.find(x => x.chooseFrom);
    const options = choice ? choice.chooseFrom.map(id => findItem(choice.categoryId, id)) : [];
    if (choice && !options.some(o => o.id === state.dealDrink)) state.dealDrink = options[0].id;
    el.innerHTML = `<div class="deal">
      <div class="deal-t"><span>${esc(D.title)}</span><span class="price">${money(D.price)}</span></div>
      ${regular > D.price ? `<div class="deal-was">במקום ${money(regular)}</div>` : ''}
      <div class="deal-d">${esc(D.desc)}</div>
      <div class="deal-row">${choice ? `<select id="deal-drink">${options.map(o => `<option value="${o.id}" ${o.id === state.dealDrink ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select>` : ''}<button type="button" id="deal-add">הוסיפו להזמנה</button></div>
    </div>`;
  }
  function addDeal() {
    const D = CONFIG.deal;
    const opts = D.items.map(x => { const cat = findCat(x.categoryId); const id = x.chooseFrom ? state.dealDrink : x.itemId; const it = findItem(x.categoryId, id); return { label: `${it.name}${x.size && cat.sizeLabels ? ` (${cat.sizeLabels[x.size]})` : ''}`, price: 0 }; });
    state.cart.push({ key: 'deal', deal: true, catId: 'deal', itemId: 'deal', name: D.title, sizeLabel: '', opts, note: '', unit: D.price, qty: 1 });
    save(); renderCartLines(); renderDeal(); renderDeliveryUI(); renderTotals(); renderCartBar(); toast('המבצע נוסף להזמנה', true);
  }
  function renderDeliveryUI() {
    const sub = subtotal(), d = calcDelivery(sub);
    $$('[data-mode]').forEach(b => b.classList.toggle('active', b.dataset.mode === state.mode));
    $('#town-wrap').hidden = state.mode !== 'delivery';
    $('#addr-wrap').hidden = state.mode !== 'delivery';
    $('#town').value = state.town;
    const el = $('#dinfo');
    if (state.mode === 'pickup') el.innerHTML = `<div class="dinfo good">${esc(CONFIG.pickup.note)}</div>`;
    else if (!d.town) el.innerHTML = `<div class="dinfo">בחרו יישוב כדי לראות דמי משלוח ומינימום הזמנה.</div>`;
    else if (!d.ok) el.innerHTML = `<div class="dinfo warn">${esc(d.reason)}<div class="bar"><i style="width:${Math.min(100, d.progress * 100)}%"></i></div></div>`;
    else if (d.free) el.innerHTML = `<div class="dinfo good">משלוח חינם ל${esc(d.town.town)} — ההזמנה מעל ${d.town.freeOver} ${S}.</div>`;
    else if (d.toFree) el.innerHTML = `<div class="dinfo tip">משלוח ל${esc(d.town.town)}: ${d.fee} ${S}. הוסיפו עוד ${d.toFree} ${S} למשלוח חינם.<div class="bar"><i style="width:${Math.min(100, d.progress * 100)}%"></i></div></div>`;
    else el.innerHTML = `<div class="dinfo">משלוח ל${esc(d.town.town)}: ${d.fee} ${S}. מינימום ההזמנה הושג.</div>`;
  }
  const payWhen = () => state.mode === 'pickup' ? 'באיסוף' : 'במשלוח';
  function renderPay() {
    const el = $('#pay'); if (!el) return;
    el.innerHTML = CONFIG.payment.map(p => `<label class="opt"><input type="radio" name="pay" value="${p.id}" ${state.payment === p.id ? 'checked' : ''}><span>${esc(p.label)} ${payWhen()}</span></label>`).join('');
  }
  function renderTotals() {
    const cc = comboCalc(), sub = subtotal(), d = calcDelivery(sub), v = validation();
    const feeLine = state.mode === 'pickup' ? `<div><span>איסוף עצמי</span><span>ללא עלות</span></div>`
      : d.town ? `<div><span>משלוח ל${esc(d.town.town)}</span><span class="${d.free ? 'free' : ''}">${d.free ? 'חינם' : money(d.fee)}</span></div>` : `<div><span>משלוח</span><span>—</span></div>`;
    const total = sub + (d.ok || d.town ? d.fee : 0);
    $('#totals').innerHTML = `<div><span>סכום ביניים</span><span>${money(sub + cc.save)}</span></div>${cc.applied.map(a => `<div class="disc"><span>מבצע: ${esc(a.label)}</span><span>−${money(a.amount)}</span></div>`).join('')}${feeLine}<div class="grand"><span>סה״כ לתשלום</span><span>${money(total)}</span></div>`;
    const send = $('#send'), msg = $('#send-msg'), st = $('#send-total');
    if (st) st.textContent = `· ${money(total)}`;
    if (v.ok) { send.setAttribute('aria-disabled', 'false'); if (VIA_WA) send.href = waLink(sub, d, total); msg.textContent = ''; msg.className = 'msg ok'; }
    else { send.setAttribute('aria-disabled', 'true'); if (VIA_WA) send.removeAttribute('href'); msg.textContent = v.reason; msg.className = 'msg'; }
  }
  function waLink(sub, d, total, no) {
    const sh = CONFIG.shop;
    const pay = `${(CONFIG.payment.find(p => p.id === state.payment) || {}).label || ''} ${payWhen()}`;
    const L = [];
    L.push(`*הזמנה חדשה – ${sh.name}*${no ? ` · מס׳ ${no}` : ''}`, '');
    state.cart.forEach(l => {
      L.push(`${l.qty}× ${l.name}${l.sizeLabel ? ` (${l.sizeLabel})` : ''} – ${money(l.unit * l.qty)}`);
      if (l.opts.length) L.push(`   ${l.deal ? 'כולל' : 'תוספות'}: ${l.opts.map(o => o.label).join(', ')}`);
      if (l.note) L.push(`   הערה: ${l.note}`);
    });
    const cc = comboCalc();
    L.push('', `סכום ביניים: ${money(sub + cc.save)}`);
    cc.applied.forEach(a => L.push(`מבצע ${a.label}: −${money(a.amount)}`));
    if (state.mode === 'pickup') L.push(`איסוף עצמי – ללא דמי משלוח`);
    else L.push(`משלוח ל${d.town.town}: ${d.free ? 'חינם' : money(d.fee)}`);
    L.push(`*סה״כ לתשלום: ${money(total)}*`, '');
    L.push(state.mode === 'pickup' ? `*איסוף עצמי* מ${sh.address}` : `*משלוח ל:* ${d.town.town}`);
    if (state.mode === 'delivery') L.push(`*כתובת:* ${state.address.trim()}`);
    L.push(`*שם:* ${state.name.trim()}`, `*טלפון:* ${state.phone.trim()}`, `*תשלום:* ${pay}`);
    if (state.notes.trim()) L.push(`*הערות:* ${state.notes.trim()}`);
    return `https://wa.me/${WA}?text=${encodeURIComponent(L.join('\n'))}`;
  }
  // שמירת ההזמנה במאגר (מסך העובדים קורא משם) – לפני פתיחת וואטסאפ
  function placeOrder() {
    if (!store) return null;
    const sub = subtotal(), d = calcDelivery(sub), v = validation();
    if (!v.ok) return null;
    const total = sub + d.fee;
    return store.add({
      type: state.mode, town: state.mode === 'delivery' ? state.town : '', address: state.mode === 'delivery' ? state.address.trim() : '',
      name: state.name.trim(), phone: state.phone.trim(), notes: state.notes.trim(),
      payment: state.payment, paymentLabel: (CONFIG.payment.find(p => p.id === state.payment) || {}).label || '',
      lines: state.cart.map(l => ({ name: l.name, sizeLabel: l.sizeLabel, opts: l.opts.map(o => o.label), note: l.note, qty: l.qty, unit: l.unit, deal: !!l.deal })),
      subtotal: sub, discounts: comboCalc().applied, fee: d.fee, total,
    });
  }
  function finishOrder(o) {
    if (o) { state.cart = []; state.notes = ''; save(); if (VIA_WA) hideSheets(); renderCartBar(); refreshAddBadges(); toast(VIA_WA ? `הזמנה מס׳ ${o.no} נשלחה · פתחנו וואטסאפ` : `הזמנה מס׳ ${o.no} התקבלה`, true); }
    else if (VIA_WA) toast('ההזמנה נפתחה בוואטסאפ');
  }
  // מסך אישור בתוך גיליון הסל (כשההזמנה נשלחת דרך האתר)
  function showConfirmation(o) {
    const sh = CONFIG.shop, K = CONFIG.kitchen || {};
    const eta = o.type === 'pickup' ? (K.etaPickup || 25) : (K.etaDelivery || 40);
    const CHECK = svg('<circle cx="12" cy="12" r="9.5"/><path d="M7.5 12.5l3 3 6-6.5"/>');
    $('#cart-body').innerHTML = `<button class="close" data-close aria-label="סגירה">✕</button>
      <div class="confirm">
        <div class="confirm-icon">${CHECK}</div>
        <h2 class="cart-title">ההזמנה התקבלה!</h2>
        <p class="confirm-no">הזמנה מס׳ <b>${o.no}</b></p>
        <p class="confirm-eta">${o.type === 'pickup' ? `מוכנה לאיסוף בעוד כ-<b>${eta} דק׳</b> ב${esc(sh.address)}` : `השליח בדרך ל${esc(o.town)} בעוד כ-<b>${eta} דק׳</b>`}</p>
        <div class="confirm-lines">${o.lines.map(l => `<div><span>${l.qty}× ${esc(l.name)}${l.sizeLabel ? ` (${esc(l.sizeLabel)})` : ''}</span><span>${money(l.unit * l.qty)}</span></div>`).join('')}
          ${(o.discounts || []).map(a => `<div class="disc"><span>מבצע: ${esc(a.label)}</span><span>−${money(a.amount)}</span></div>`).join('')}
          ${o.type === 'delivery' ? `<div><span>משלוח</span><span>${o.fee ? money(o.fee) : 'חינם'}</span></div>` : ''}
          <div class="grand"><span>לתשלום ${o.type === 'pickup' ? 'באיסוף' : 'לשליח'} (${esc(o.paymentLabel)})</span><span>${money(o.total)}</span></div></div>
        <p class="hint">אם משהו לא ברור נתקשר אליך ל-${esc(o.phone)}. שאלות? ${esc(sh.phone)}</p>
        <div class="sheet-actions"><button class="btn" id="conf-close" type="button">סגירה</button></div>
      </div>`;
    $('#sheet-cart').scrollTop = 0;
  }
  function renderCartBar() {
    const n = count(), bar = $('#cart-bar');
    bar.hidden = n === 0;
    $('#cart-count').textContent = n;
    $('#cart-total').textContent = money(subtotal());
    $('#topcart-count').textContent = n ? `· ${n}` : '';
  }

  /* ---------------- גיליונות / טוסט ---------------- */
  function showSheet(sel) { hideSheets(); $(sel).hidden = false; $('#backdrop').hidden = false; document.body.style.overflow = 'hidden'; }
  function hideSheets() { $('#sheet-item').hidden = true; $('#sheet-cart').hidden = true; $('#backdrop').hidden = true; document.body.style.overflow = ''; }
  let toastT;
  function toast(msg, ok) { const el = $('#toast'); el.textContent = msg; el.classList.toggle('ok', !!ok); el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 1600); }

  /* ---------------- אירועים ---------------- */
  document.addEventListener('click', e => {
    const t = e.target;
    const add = t.closest('[data-add]');
    const soldOut = (c, i) => { if (findItem(c, i).soldOut) { toast(`${findItem(c, i).name} אזל להיום`); return true; } return false; };
    if (add) { e.preventDefault(); const [c, i] = add.dataset.add.split('/'); if (soldOut(c, i)) return; if (!status.open) { toast(`סגור כעת · ${status.next}`); return; } if (findCat(c).compact) quickAdd(c, i); else openItem(c, i); return; }
    const op = t.closest('[data-open]');
    if (op) { const [c, i] = op.dataset.open.split('/'); if (soldOut(c, i)) return; if (findCat(c).compact) { if (!status.open) { toast(`סגור כעת · ${status.next}`); return; } quickAdd(c, i); } else openItem(c, i); return; }
    if (t.closest('[data-close]') || t.id === 'backdrop') { hideSheets(); return; }
    if (t.closest('#cart-bar') || t.closest('#topcart')) { openCart(); return; }
    const q = t.closest('[data-q]'); if (q) { sheetCtx.qty = Math.max(1, sheetCtx.qty + (+q.dataset.q)); updateItemPrice(); return; }
    if (t.closest('#item-add')) { addFromSheet(); return; }
    const lq = t.closest('[data-lq]'); if (lq) { const [i, dq] = lq.dataset.lq.split('/').map(Number); state.cart[i].qty += dq; if (state.cart[i].qty <= 0) state.cart.splice(i, 1); afterCartChange(); return; }
    const rm = t.closest('[data-rm]'); if (rm) { state.cart.splice(+rm.dataset.rm, 1); afterCartChange(); return; }
    if (t.closest('#deal-add')) { addDeal(); return; }
    const mode = t.closest('[data-mode]'); if (mode) { state.mode = mode.dataset.mode; save(); renderDeliveryUI(); renderPay(); renderTotals(); return; }
    const send = t.closest('#send'); if (send && send.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    if (send) {
      const o = placeOrder();
      if (VIA_WA) { if (o) send.href = waLink(subtotal(), calcDelivery(subtotal()), o.total, o.no); setTimeout(() => finishOrder(o), 300); }
      else { e.preventDefault(); if (o) { finishOrder(o); showConfirmation(o); } else renderTotals(); }
      return;
    }
    if (t.closest('#conf-close')) { hideSheets(); return; }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.closest('#sheet-item')) { updateItemPrice(); return; }
    if (t.id === 'town') { state.town = t.value; save(); renderDeliveryUI(); renderTotals(); return; }
    if (t.name === 'pay') { state.payment = t.value; save(); renderTotals(); return; }
    if (t.id === 'deal-drink') { state.dealDrink = t.value; save(); return; }
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.f) { state[t.dataset.f] = t.value; save(); renderTotals(); }
  });
  function afterCartChange() { save(); renderCartLines(); renderDeal(); renderDeliveryUI(); renderTotals(); renderCartBar(); refreshAddBadges(); }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hideSheets(); });

  /* ---------------- הפעלה ---------------- */
  renderStatic(); renderStatus(); renderMenu(); renderCartBar(); initSpy();
  setInterval(() => { const was = status.open; renderStatus(); if (was !== status.open) { refreshAddBadges(); } }, 60000);
  // לבדיקה ידנית מהקונסול
  window.PizzaDemo = { state, shopStatus, nowParts, sunsetUTC, calcDelivery, subtotal, WA };
})();
