/* פיצה בצומת — מסך הזמנות לעובדים (דמו). קורא וכותב דרך OrderStore (store.js). */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const S = CONFIG.shop.currency, K = CONFIG.kitchen || {};
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => `${n} ${S}`;
  const store = window.OrderStore;
  const pad = n => String(n).padStart(2, '0');
  const hhmm = ts => { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const mins = ts => Math.max(0, Math.round((Date.now() - ts) / 60000));
  const sameDay = ts => new Date(ts).toDateString() === new Date().toDateString();
  const ACTIVE = ['new', 'prep', 'ready', 'out'];
  const ST = { new: 'חדשה', prep: 'בהכנה', ready: 'מוכנה לאיסוף', out: 'במשלוח', done: 'הושלמה', cancelled: 'בוטלה' };

  /* ---------- אייקוני קו (כמו באתר) ---------- */
  const svg = inner => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  const I = {
    bell: svg('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15Z"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
    bellOff: svg('<path d="M6 16V11a6 6 0 0 1 9.5-4.9M18 11v5l1.5 2h-15"/><path d="M10 20a2 2 0 0 0 4 0"/><path d="M4 4l16 16"/>'),
    pause: svg('<path d="M9 5v14M15 5v14"/>'),
    play: svg('<path d="M7 5v14l11-7Z"/>'),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    flame: svg('<path d="M12 3c1 3 4 4.5 4 8.5a4 4 0 0 1-8 0c0-1.5.5-2.5 1.5-3.5.3 1.2 1 1.8 1.5 2 .2-2.5 0-4.5 1-7Z"/><path d="M5 20h14"/>'),
    bike: svg('<circle cx="6" cy="16.5" r="3"/><circle cx="18" cy="16.5" r="3"/><path d="M6 16.5 9.5 9h4l3 7.5M12 9l2-3h3"/>'),
    bag: svg('<path d="M6 8h12l1 12H5Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
    undo: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'),
    print: svg('<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="8" rx="1.5"/><path d="M7 14h10v6H7Z"/>'),
    x: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
    wa: svg('<path d="M20.5 11.7a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.4-4.2a8.5 8.5 0 1 1 15.6-4.6Z"/><path d="M9.2 8.6c.2-.5.5-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.7c.1.2 0 .4-.1.6l-.5.6c.6 1.1 1.5 2 2.7 2.6l.6-.6c.2-.2.4-.2.6-.1l1.6.8c.3.1.4.3.4.5-.1 1-1 1.7-2 1.7-3 0-6.2-3.2-6.2-6.2 0-.6.2-1.2.4-1.5Z"/>'),
  };

  /* ---------- שעות פתיחה (תצוגה בלבד) ---------- */
  function openNow() {
    const H = CONFIG.hours, d = new Date(), wd = d.getDay(), t = d.getHours() * 60 + d.getMinutes();
    const min = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
    const within = x => t >= min(x.open) && t <= min(x.close);
    if (H.weekdays.days.includes(wd)) return within(H.weekdays);
    if (wd === 5) return !!(H.friday && H.friday.open) && within(H.friday);
    if (H.motzeiShabbat) return t >= 18 * 60 && t <= min(H.motzeiShabbat.close); // קירוב למוצ״ש
    return !!(H.saturday && H.saturday.open) && within(H.saturday);
  }

  // מצב דמו "תמיד פתוח": מההגדרות, ואם לא נקבע – מ-config
  const alwaysOpen = () => { const v = store.settings().alwaysOpen; return typeof v === 'boolean' ? v : !!(CONFIG.demo && CONFIG.demo.alwaysOpen); };

  /* ---------- מצב ---------- */
  let view = 'active', known = new Set(store.list().map(o => o.id)), toastT;
  function toast(msg) { const el = $('#ktoast'); el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 1800); }

  /* ---------- שער ---------- */
  let audio = null;
  function unlockAudio() { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch (e) { audio = null; } }
  function beep() {
    if (!audio || !store.settings().soundOn) return;
    const t0 = audio.currentTime;
    [[880, 0], [1175, .18], [880, .36], [1175, .54]].forEach(([f, dt]) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(audio.destination);
      g.gain.setValueAtTime(0.0001, t0 + dt); g.gain.exponentialRampToValueAtTime(0.4, t0 + dt + .02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + .16);
      o.start(t0 + dt); o.stop(t0 + dt + .18);
    });
  }
  $('#gate-pin').textContent = K.pin || '1234';
  const enter = () => { $('#gate').hidden = true; $('#app').hidden = false; unlockAudio(); start(); };
  $('#gate-form').addEventListener('submit', e => {
    e.preventDefault();
    if ($('#pin').value === String(K.pin || '1234')) { try { sessionStorage.setItem('pizza-kitchen-ok', '1'); } catch (x) { /* ignore */ } enter(); }
    else { $('#gate-err').hidden = false; $('#pin').value = ''; $('#pin').focus(); }
  });

  function start() {
    $('#shop-name').textContent = CONFIG.shop.name;
    renderAll(); tickClock();
    setInterval(tickClock, 1000); setInterval(updateAges, 20000);
    store.subscribe(kind => {
      if (kind === 'orders') {
        const fresh = store.list().filter(o => !known.has(o.id));
        fresh.forEach(o => known.add(o.id));
        renderAll();
        if (fresh.some(o => o.status === 'new')) { beep(); fresh.forEach(o => { const c = $(`.card[data-id="${o.id}"]`); if (c) c.classList.add('flash'); }); toast(`הזמנה חדשה מס׳ ${fresh[0].no}`); }
      } else renderHeader();
    });
  }
  function tickClock() { const d = new Date(); $('#clock').textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}`; }

  /* ---------- כותרת + נתונים ---------- */
  function renderHeader() {
    const s = store.settings(); const chip = $('#shop-status');
    const always = alwaysOpen(), open = openNow() || always;
    chip.className = 'status ' + (s.paused ? 'paused' : open ? '' : 'closed');
    $('#shop-status-text').textContent = s.paused ? 'ההזמנות מושהות' : openNow() ? 'פתוח – מקבלים הזמנות' : always ? 'פתוח – מקבלים הזמנות (דמו: תמיד פתוח)' : 'סגור לפי שעות הפעילות';
    const hb = $('#demo-hours'); hb.setAttribute('aria-pressed', String(always)); hb.textContent = always ? 'שעות: תמיד פתוח' : 'שעות: לפי השעון';
    $('#pause-btn').setAttribute('aria-pressed', String(!!s.paused));
    $('#pause-btn').innerHTML = s.paused ? `${I.play}<span>חזרה לקבלת הזמנות</span>` : `${I.pause}<span>השהיית הזמנות</span>`;
    $('#paused-bar').hidden = !s.paused;
    $('#sound-btn').setAttribute('aria-pressed', String(s.soundOn !== false));
    $('#sound-btn').innerHTML = s.soundOn === false ? `${I.bellOff}<span>צליל כבוי</span>` : `${I.bell}<span>צליל</span>`;
  }
  function renderStats(all) {
    const today = all.filter(o => sameDay(o.createdAt));
    const sold = today.filter(o => o.status !== 'cancelled');
    const done = today.filter(o => o.status === 'done');
    const avg = done.length ? Math.round(done.reduce((a, o) => { const h = (o.history || []).find(x => x.status === 'done'); return a + ((h ? h.at : o.createdAt) - o.createdAt) / 60000; }, 0) / done.length) : null;
    const active = all.filter(o => ACTIVE.includes(o.status)).length;
    $('#stats').innerHTML = [
      [sold.length, 'הזמנות היום'], [money(sold.reduce((a, o) => a + o.total, 0)), 'פדיון היום'],
      [active, 'פעילות עכשיו'], [avg == null ? '—' : `${avg} דק׳`, 'זמן טיפול ממוצע'],
    ].map(([v, l]) => `<div class="stat"><div class="v">${v}</div><div class="l">${l}</div></div>`).join('');
  }

  /* ---------- לוח ---------- */
  function renderAll() {
    const all = store.list().sort((a, b) => a.createdAt - b.createdAt);
    renderHeader(); renderStats(all);
    $('#n-active').textContent = all.filter(o => ACTIVE.includes(o.status)).length;
    $('#n-done').textContent = all.filter(o => o.status === 'done').length;
    $('#n-cancelled').textContent = all.filter(o => o.status === 'cancelled').length;
    $$('.ktab').forEach(t => t.classList.toggle('active', t.dataset.view === view));
    const board = $('#board');
    if (view === 'active') {
      board.className = 'board cols';
      const col = (id, title, list) => `<section class="col col-${id}"><div class="col-h"><i></i>${title} <span class="n">${list.length}</span></div><div class="cards">${list.length ? list.map(card).join('') : '<div class="empty">אין הזמנות</div>'}</div></section>`;
      board.innerHTML = col('new', 'חדשות', all.filter(o => o.status === 'new')) + col('prep', 'בהכנה', all.filter(o => o.status === 'prep')) + col('ready', 'מוכן / במשלוח', all.filter(o => o.status === 'ready' || o.status === 'out'));
    } else {
      board.className = 'board';
      const list = all.filter(o => o.status === view).reverse();
      board.innerHTML = `<section class="col"><div class="cards">${list.length ? list.map(card).join('') : '<div class="empty">אין הזמנות</div>'}</div></section>`;
    }
  }
  function ageClass(o) { const m = mins(o.createdAt); return !ACTIVE.includes(o.status) ? '' : m >= (K.lateAfterMin || 35) ? 'late' : m >= (K.warnAfterMin || 20) ? 'warn' : ''; }
  function ageText(o) { const m = mins(o.createdAt); return ACTIVE.includes(o.status) ? (m < 1 ? 'עכשיו' : `לפני ${m} דק׳`) : ST[o.status]; }
  function updateAges() { store.list().forEach(o => { const el = $(`.card[data-id="${o.id}"] .ago`); if (el) { el.textContent = `${hhmm(o.createdAt)} · ${ageText(o)}`; el.className = `ago ${ageClass(o)}`; } }); }

  function card(o) {
    const eta = o.eta || (o.type === 'pickup' ? K.etaPickup || 25 : K.etaDelivery || 40);
    const type = o.type === 'pickup' ? `<span class="badge pickup">איסוף עצמי</span>` : `<span class="badge delivery">משלוח · ${esc(o.town)}</span>`;
    const lines = o.lines.map(l => `<li><span class="q">${l.qty}×</span><span>${esc(l.name)}${l.sizeLabel ? ` (${esc(l.sizeLabel)})` : ''}${l.opts && l.opts.length ? `<small>${l.deal ? 'כולל' : 'תוספות'}: ${esc(l.opts.join(', '))}</small>` : ''}${l.note ? `<small class="note">הערה: ${esc(l.note)}</small>` : ''}</span><span class="p">${money(l.unit * l.qty)}</span></li>`).join('');
    const tel = (o.phone || '').replace(/\D/g, '');
    const actions = {
      new: `<button class="kbtn" data-act="prep">${I.flame}<span>התחל הכנה</span></button>`,
      prep: o.type === 'pickup' ? `<button class="kbtn green" data-act="ready">${I.bag}<span>מוכן לאיסוף</span></button>` : `<button class="kbtn green" data-act="out">${I.bike}<span>יצא למשלוח</span></button>`,
      ready: `<button class="kbtn green" data-act="done">${I.check}<span>נאסף</span></button>`,
      out: `<button class="kbtn green" data-act="done">${I.check}<span>נמסר</span></button>`,
      done: `<button class="kbtn ghost" data-act="new">${I.undo}<span>החזר לפעילות</span></button>`,
      cancelled: `<button class="kbtn ghost" data-act="new">${I.undo}<span>שחזר הזמנה</span></button>`,
    }[o.status];
    const waMsg = waText(o, eta);
    return `<article class="card st-${o.status}" data-id="${o.id}">
      <div class="card-top"><span class="no">#${o.no}</span><span class="st st-${o.status}">${ST[o.status]}</span>${type}<span class="badge pay">${esc(o.paymentLabel || '')}</span><span class="ago ${ageClass(o)}">${hhmm(o.createdAt)} · ${ageText(o)}</span></div>
      <div class="cust"><b>${esc(o.name)}</b>${tel ? `<a class="tel" href="tel:${tel}">${esc(o.phone)}</a>` : ''}</div>
      ${o.type === 'delivery' ? `<div class="addr"><b>כתובת:</b> ${esc(o.address)}</div>` : ''}
      <ul class="lines">${lines}</ul>
      ${o.notes ? `<div class="onotes">הערות: ${esc(o.notes)}</div>` : ''}
      <div class="tot">${(o.discounts || []).map(a => `<span class="disc">מבצע ${esc(a.label)} −${money(a.amount)}</span>`).join('')}<span>סכום ${money(o.subtotal)}</span>${o.type === 'delivery' ? `<span>משלוח ${o.fee ? money(o.fee) : 'חינם'}</span>` : ''}<b>סה״כ ${money(o.total)}</b></div>
      ${ACTIVE.includes(o.status) ? `<div class="eta"><span>זמן משוער ללקוח:</span><select data-eta>${[15, 20, 25, 30, 40, 50, 60, 75, 90, 105, 120, 150, 180].map(m => `<option value="${m}" ${m === eta ? 'selected' : ''}>${etaLabel(m)}</option>`).join('')}</select></div>` : ''}
      <div class="actions">${actions}${tel ? `<a class="kbtn wa" target="_blank" rel="noopener" href="https://wa.me/${ilPhone(tel)}?text=${encodeURIComponent(waMsg)}" title="הודעה ללקוח" aria-label="הודעה ללקוח בוואטסאפ">${I.wa}</a>` : ''}<button class="kbtn icon" data-act="print" title="הדפסה" aria-label="הדפסה">${I.print}</button>${ACTIVE.includes(o.status) ? `<button class="kbtn icon" data-act="cancelled" title="ביטול" aria-label="ביטול">${I.x}</button>` : ''}</div>
      <div class="hist">${(o.history || []).map(h => `${ST[h.status]} ${hhmm(h.at)}`).join(' · ')}</div>
    </article>`;
  }
  const ilPhone = d => d.startsWith('0') ? '972' + d.slice(1) : d;
  function etaLabel(m) {
    if (m < 60) return `${m} דק׳`;
    if (m === 60) return 'שעה';
    if (m === 90) return 'שעה וחצי';
    if (m === 120) return 'שעתיים';
    const h = Math.floor(m / 60), r = m % 60;
    return `${h === 1 ? 'שעה' : h === 2 ? 'שעתיים' : h + ' שעות'}${r === 30 ? ' וחצי' : r ? ` ו-${r} דק׳` : ''}`;
  }

  function waText(o, eta) {
    const sh = CONFIG.shop.name, pay = `${money(o.total)} (${o.paymentLabel || ''})`;
    if (o.status === 'out') return `שלום ${o.name}, הזמנה מס׳ ${o.no} יצאה אליך עם השליח ל${o.town}. לתשלום: ${pay}. בתיאבון! – ${sh}`;
    if (o.status === 'ready') return `שלום ${o.name}, הזמנה מס׳ ${o.no} מוכנה לאיסוף ב${sh}. לתשלום: ${pay}. מחכים לך!`;
    if (o.status === 'done') return `תודה שהזמנת מ${sh}! נשמח לראותך שוב 🍕`;
    if (o.status === 'cancelled') return `שלום ${o.name}, לצערנו לא נוכל לספק את הזמנה מס׳ ${o.no} כרגע. מתנצלים – ${sh}`;
    return `שלום ${o.name}, קיבלנו את הזמנה מס׳ ${o.no} ב${sh} 🍕 ${o.type === 'pickup' ? 'ההזמנה תהיה מוכנה לאיסוף' : 'השליח יגיע'} בעוד כ-${etaLabel(eta)}. תודה!`;
  }

  /* ---------- אירועים ---------- */
  document.addEventListener('click', e => {
    const t = e.target;
    const tab = t.closest('.ktab'); if (tab) { view = tab.dataset.view; renderAll(); return; }
    if (t.closest('#pause-btn') || t.closest('[data-resume]')) { const s = store.settings(); store.setSettings({ paused: !s.paused }); toast(!s.paused ? 'ההזמנות מושהות' : 'חזרנו לקבל הזמנות'); return; }
    if (t.closest('#sound-btn')) { unlockAudio(); const on = store.settings().soundOn === false; store.setSettings({ soundOn: on }); if (on) beep(); return; }
    if (t.closest('#demo-hours')) { const on = !alwaysOpen(); store.setSettings({ alwaysOpen: on }); toast(on ? 'דמו: האתר מקבל הזמנות בכל שעה' : 'האתר פועל לפי שעות הפעילות'); return; }
    if (t.closest('#demo-add')) { const o = store.add(demoOrder()); toast(`נוספה הזמנת דמו מס׳ ${o.no}`); return; }
    if (t.closest('#demo-clear')) { if (confirm('למחוק את כל ההזמנות מהדמו?')) store.clear(); return; }
    const act = t.closest('[data-act]'); if (!act) return;
    const cardEl = act.closest('.card'), id = cardEl.dataset.id, a = act.dataset.act;
    if (a === 'print') { $$('.print-me').forEach(c => c.classList.remove('print-me')); cardEl.classList.add('print-me'); document.body.classList.add('printing'); window.print(); setTimeout(() => document.body.classList.remove('printing'), 500); return; }
    if (a === 'cancelled' && !confirm('לבטל את ההזמנה?')) return;
    store.update(id, { status: a });
    toast(`הזמנה #${store.get(id).no} – ${ST[a]}`);
  });
  document.addEventListener('change', e => {
    const sel = e.target.closest('[data-eta]'); if (!sel) return;
    const id = sel.closest('.card').dataset.id; store.update(id, { eta: +sel.value });
  });

  /* ---------- הזמנת דמו אקראית ---------- */
  const NAMES = ['דנה לוי', 'יוסי כהן', 'נועה פרידמן', 'אבי מזרחי', 'שירה ברק', 'אלי גולן', 'תמר אדלר', 'רועי שפירא', 'מיכל נחום', 'איתי רז'];
  const ADDR = K.sampleAddresses || ['רחוב הזית 12, קומה 2', 'שער הבסיס, ליד הש"ג', 'הגפן 4, דירה 7', 'מגרש הכדורגל, מפגש בכניסה', 'הרימון 9'];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function demoOrder() {
    const pizzas = CONFIG.menu.find(c => c.id === 'pizzas'), extras = CONFIG.menu.filter(c => (K.demoCats || ['breads', 'pasta', 'salads', 'drinks', 'desserts']).includes(c.id));
    const lines = [];
    const pz = pick(pizzas.items.filter(i => i.personal != null && i.family != null)); const fam = Math.random() < .6; const tier = pick(pizzas.toppingTiers);
    const opts = Math.random() < .7 ? [pick(tier.options)] : [];
    const add = opts.length ? (fam ? tier.family : tier.personal) : 0;
    lines.push({ name: pz.name, sizeLabel: fam ? pizzas.sizeLabels.family : pizzas.sizeLabels.personal, opts, note: Math.random() < .2 ? 'בלי בצל בבקשה' : '', qty: Math.random() < .3 ? 2 : 1, unit: (fam ? pz.family : pz.personal) + add });
    for (let i = 0; i < 1 + Math.floor(Math.random() * 2); i++) {
      const c = pick(extras), it = pick(c.items);
      const unit = it.price ?? it.personal ?? it.single; if (typeof unit !== 'number') continue;
      lines.push({ name: it.name, sizeLabel: it.personal != null && it.price == null ? c.sizeLabels.personal : '', opts: [], note: '', qty: 1, unit });
    }
    const subtotal = lines.reduce((a, l) => a + l.unit * l.qty, 0);
    const pickupOrder = Math.random() < .3;
    let town = '', fee = 0;
    if (!pickupOrder) { const t = pick(CONFIG.deliveryAreas.filter(a => a.min <= Math.max(subtotal, 90))); town = t.town; fee = t.freeOver != null && subtotal >= t.freeOver ? 0 : t.fee; }
    const pay = pick(CONFIG.payment);
    return { type: pickupOrder ? 'pickup' : 'delivery', town, address: pickupOrder ? '' : pick(ADDR), name: pick(NAMES), phone: `05${pick([0, 2, 3, 4, 5, 8])}-${Math.floor(1000000 + Math.random() * 8999999)}`, notes: Math.random() < .25 ? 'לצלצל כשמגיעים' : '', payment: pay.id, paymentLabel: pay.label, lines, subtotal, fee, total: subtotal + fee };
  }

  /* ---------- כניסה אוטומטית אם כבר הוזן קוד בטאב הזה ---------- */
  let okStored = false; try { okStored = sessionStorage.getItem('pizza-kitchen-ok') === '1'; } catch (e) { /* ignore */ }
  if (okStored) { $('#gate').hidden = true; $('#app').hidden = false; document.addEventListener('pointerdown', unlockAudio, { once: true }); start(); }
})();
