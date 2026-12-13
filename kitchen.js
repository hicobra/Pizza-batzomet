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

  /* ---------- שעות פתיחה (תצוגה בלבד) ---------- */
  function openNow() {
    const d = new Date(); const wd = d.getDay(), t = d.getHours() * 60 + d.getMinutes();
    const [oh, om] = CONFIG.hours.weekdays.open.split(':').map(Number), [ch, cm] = CONFIG.hours.weekdays.close.split(':').map(Number);
    if (wd === 5) return false;
    if (wd === 6) return t >= 18 * 60 && t <= ch * 60 + cm; // קירוב למוצ״ש
    return t >= oh * 60 + om && t <= ch * 60 + cm;
  }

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
    chip.className = 'chip ' + (s.paused ? 'paused' : openNow() ? '' : 'closed');
    $('#shop-status-text').textContent = s.paused ? 'ההזמנות מושהות' : openNow() ? 'פתוח – מקבלים הזמנות' : 'סגור לפי שעות הפעילות';
    $('#pause-btn').setAttribute('aria-pressed', String(!!s.paused));
    $('#pause-btn').textContent = s.paused ? '▶ חזרה לקבלת הזמנות' : '⏸ השהיית הזמנות';
    $('#paused-bar').hidden = !s.paused;
    $('#sound-btn').setAttribute('aria-pressed', String(s.soundOn !== false));
    $('#sound-btn').textContent = s.soundOn === false ? '🔕 צליל כבוי' : '🔔 צליל';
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
      new: `<button class="kbtn" data-act="prep">👨‍🍳 התחל הכנה</button>`,
      prep: o.type === 'pickup' ? `<button class="kbtn green" data-act="ready">✓ מוכן לאיסוף</button>` : `<button class="kbtn green" data-act="out">🛵 יצא למשלוח</button>`,
      ready: `<button class="kbtn green" data-act="done">✓ נאסף</button>`,
      out: `<button class="kbtn green" data-act="done">✓ נמסר</button>`,
      done: `<button class="kbtn ghost" data-act="new">↩ החזר לפעילות</button>`,
      cancelled: `<button class="kbtn ghost" data-act="new">↩ שחזר הזמנה</button>`,
    }[o.status];
    const waMsg = waText(o, eta);
    return `<article class="card st-${o.status}" data-id="${o.id}">
      <div class="card-top"><span class="no">#${o.no}</span>${type}<span class="badge pay">${esc(o.paymentLabel || '')}</span><span class="ago ${ageClass(o)}">${hhmm(o.createdAt)} · ${ageText(o)}</span></div>
      <div class="cust"><b>${esc(o.name)}</b>${tel ? `<a class="tel" href="tel:${tel}">${esc(o.phone)}</a>` : ''}</div>
      ${o.type === 'delivery' ? `<div class="addr"><b>כתובת:</b> ${esc(o.address)}</div>` : ''}
      <ul class="lines">${lines}</ul>
      ${o.notes ? `<div class="onotes">הערות: ${esc(o.notes)}</div>` : ''}
      <div class="tot"><span>סכום ${money(o.subtotal)}</span>${o.type === 'delivery' ? `<span>משלוח ${o.fee ? money(o.fee) : 'חינם'}</span>` : ''}<b>סה״כ ${money(o.total)}</b></div>
      ${ACTIVE.includes(o.status) ? `<div class="eta"><span>זמן משוער ללקוח:</span><select data-eta>${[15, 20, 25, 30, 40, 50, 60, 75, 90].map(m => `<option value="${m}" ${m === eta ? 'selected' : ''}>${m} דק׳</option>`).join('')}</select></div>` : ''}
      <div class="actions">${actions}${tel ? `<a class="kbtn wa" target="_blank" rel="noopener" href="https://wa.me/${ilPhone(tel)}?text=${encodeURIComponent(waMsg)}" title="הודעה ללקוח">💬</a>` : ''}<button class="kbtn icon" data-act="print" title="הדפסה">🖨</button>${ACTIVE.includes(o.status) ? `<button class="kbtn icon" data-act="cancelled" title="ביטול">✕</button>` : ''}</div>
      <div class="hist">${(o.history || []).map(h => `${ST[h.status]} ${hhmm(h.at)}`).join(' · ')}</div>
    </article>`;
  }
  const ilPhone = d => d.startsWith('0') ? '972' + d.slice(1) : d;
  function waText(o, eta) {
    const sh = CONFIG.shop.name, pay = `${money(o.total)} (${o.paymentLabel || ''})`;
    if (o.status === 'out') return `שלום ${o.name}, הזמנה מס׳ ${o.no} יצאה אליך עם השליח ל${o.town}. לתשלום: ${pay}. בתיאבון! – ${sh}`;
    if (o.status === 'ready') return `שלום ${o.name}, הזמנה מס׳ ${o.no} מוכנה לאיסוף ב${sh}. לתשלום: ${pay}. מחכים לך!`;
    if (o.status === 'done') return `תודה שהזמנת מ${sh}! נשמח לראותך שוב 🍕`;
    if (o.status === 'cancelled') return `שלום ${o.name}, לצערנו לא נוכל לספק את הזמנה מס׳ ${o.no} כרגע. מתנצלים – ${sh}`;
    return `שלום ${o.name}, קיבלנו את הזמנה מס׳ ${o.no} ב${sh} 🍕 ${o.type === 'pickup' ? 'ההזמנה תהיה מוכנה לאיסוף' : 'השליח יגיע'} בעוד כ-${eta} דקות. תודה!`;
  }

  /* ---------- אירועים ---------- */
  document.addEventListener('click', e => {
    const t = e.target;
    const tab = t.closest('.ktab'); if (tab) { view = tab.dataset.view; renderAll(); return; }
    if (t.closest('#pause-btn') || t.closest('[data-resume]')) { const s = store.settings(); store.setSettings({ paused: !s.paused }); toast(!s.paused ? 'ההזמנות מושהות' : 'חזרנו לקבל הזמנות'); return; }
    if (t.closest('#sound-btn')) { unlockAudio(); const on = store.settings().soundOn === false; store.setSettings({ soundOn: on }); if (on) beep(); return; }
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
  const ADDR = ['רחוב הזית 12, קומה 2', 'שער הבסיס, ליד הש"ג', 'הגפן 4, דירה 7', 'מגרש הכדורגל, מפגש בכניסה', 'הרימון 9'];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function demoOrder() {
    const pizzas = CONFIG.menu.find(c => c.id === 'pizzas'), extras = CONFIG.menu.filter(c => ['breads', 'pasta', 'salads', 'drinks', 'desserts'].includes(c.id));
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
