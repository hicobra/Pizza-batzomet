// The customer's side of the booking page. A service, a day and a time are tapped where they already sit on the page,
// a name and a phone number are added, and the appointment is taken on the spot through /api/book.
// Without script the page is the plain one, with a link to WhatsApp.
(() => {
  const data = document.getElementById('shop-data');
  if (!data) return;
  const D = JSON.parse(data.textContent);
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const names = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'], letters = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
  const pad = (n) => String(n).padStart(2, '0');
  const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const hhmm = (t) => pad(Math.floor(t / 60)) + ':' + pad(t % 60);
  const utc = (date) => { const [y, m, d] = date.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const addDays = (date, k) => { const t = utc(date); t.setUTCDate(t.getUTCDate() + k); return t.toISOString().slice(0, 10); };
  const byDay = D.hours;   // seven entries, Sunday first: [opens, closes] or null
  // the date, the weekday and the minutes since midnight, as the shop's wall clock reads them
  const clock = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: D.tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    const date = p.year + '-' + p.month + '-' + p.day;
    return { date, today: utc(date).getUTCDay(), now: Number(p.hour) * 60 + Number(p.minute) };
  };
  const { date: todayDate, today, now } = clock();
  const count = (n, one, two, many) => (n === 1 ? one : n === 2 ? two : n + ' ' + many);
  const and = (a, b) => a + ' ו' + (/^\d/.test(b) ? '-' : '') + b;
  const span = (m) => {
    const dd = Math.floor(m / 1440), hh = Math.floor((m % 1440) / 60), mm = m % 60;
    const D1 = dd && count(dd, 'יום', 'יומיים', 'ימים'), H1 = hh && count(hh, 'שעה', 'שעתיים', 'שעות'), M1 = mm && count(mm, 'דקה', 'שתי דקות', 'דקות');
    return dd ? (H1 ? and(D1, H1) : D1) : hh ? (M1 ? and(H1, M1) : H1) : M1 || 'רגע';
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bring = (e) => e.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  // "today", "tomorrow" or the weekday, with the date: יום שישי, 18.12
  const dayText = (date) => {
    const k = Math.round((utc(date) - utc(clock().date)) / 864e5), t = utc(date);
    return (k === 0 ? 'היום' : k === 1 ? 'מחר' : 'יום ' + names[t.getUTCDay()]) + ', ' + t.getUTCDate() + '.' + (t.getUTCMonth() + 1);
  };

  const state = { service: '', day: null, time: '' };
  let taken = {}, booked = null, busy = false, asked = false;
  // Showing only: when the site has no storage yet, bookings are kept on this phone (see api/_lib.js).
  let demo = false;
  const DEMO = 'barber-demo-bookings';
  const demoList = () => { try { const c = clock(); return JSON.parse(localStorage.getItem(DEMO) || '[]').filter((b) => b && b.date >= c.date); } catch { return []; } };
  const demoSave = (list) => { try { localStorage.setItem(DEMO, JSON.stringify(list)); } catch {} };
  const bar = $('[data-bar]'), msg = $('[data-bar-msg]'), go = $('[data-bar-go]'), bookLinks = $$('a[data-book]');
  if (!bar) return;

  const lead = $('[data-lead]'); if (lead) lead.textContent = D.lead;
  bookLinks.forEach((a) => { a.textContent = 'לקביעת תור'; a.href = '#when'; a.removeAttribute('target'); });

  const nowEl = $('[data-now]');
  if (nowEl && byDay.some(Boolean)) {
    const h = byDay[today];
    if (h && now >= mins(h[0]) && now < mins(h[1])) nowEl.textContent = 'פתוח עכשיו, עד ' + h[1];
    else if (h && now < mins(h[0])) nowEl.textContent = 'סגור עכשיו, נפתח היום ב-' + h[0];
    else { let k = 1; while (!byDay[(today + k) % 7]) k++; const d = (today + k) % 7; nowEl.textContent = 'סגור עכשיו, נפתח ' + (k === 1 ? 'מחר' : 'ביום ' + names[d]) + ' ב-' + byDay[d][0]; }
    nowEl.hidden = false;
  }

  $$('.price-rows .row').forEach((row) => {
    const dt = $('dt', row); if (!dt || $('.fill', dt)) return;
    const name = dt.textContent.trim(), b = el('button', 'pick', name);
    b.type = 'button'; b.setAttribute('aria-pressed', 'false'); row.dataset.service = name;
    dt.textContent = ''; dt.append(b);
    b.addEventListener('click', () => { state.service = state.service === name ? '' : name; render(); });
  });

  // the times a day offers: every slot from opening to one slot before closing, and for today only the ones still ahead
  const slots = (k, d) => { const h = byDay[d], out = []; if (!h) return out; for (let t = mins(h[0]); t + D.slot <= mins(h[1]); t += D.slot) if (k > 0 || t > now) out.push(hhmm(t)); return out; };
  const isTaken = (date, t) => (taken[date] || []).includes(t);
  const free = (k, d) => slots(k, d).filter((t) => !isTaken(addDays(todayDate, k), t));

  const hoursBox = $('.visit__hours'), visit = $('.visit');
  const openDays = byDay.filter(Boolean);
  let week, ask, sLabel, services, label, days, tLabel, times, form, done, fName, fPhone, fTrap, sum, err, send;

  const field = (id, text, attrs) => {
    const box = el('div', 'field'), lab = el('label', '', text), input = el('input'), note = el('p', 'field__err');
    lab.htmlFor = id; input.id = id; Object.entries(attrs).forEach(([k, v]) => input.setAttribute(k, v));
    note.id = id + '-err'; note.hidden = true; input.setAttribute('aria-describedby', note.id);
    box.append(lab, input, note);
    input.addEventListener('input', () => { if (input.getAttribute('aria-invalid') === 'true') check(input); });
    return { box, input, note };
  };
  const phoneOk = (s) => { let d = s.replace(/\D/g, ''); if (d.startsWith('972')) d = '0' + d.slice(3); return /^0(5\d{8}|7\d{8}|[23489]\d{7})$/.test(d); };
  const problem = (input) => (input === fName.input
    ? (input.value.trim().length < 2 ? 'כתבו שם, לפחות שתי אותיות.' : '')
    : (phoneOk(input.value) ? '' : 'כתבו מספר טלפון מלא, למשל 050-123-4567.'));
  function check(input) {
    const f = input === fName.input ? fName : fPhone, bad = problem(input);
    input.setAttribute('aria-invalid', bad ? 'true' : 'false'); f.note.textContent = bad; f.note.hidden = !bad;
    return !bad;
  }
  const fail = (text) => { err.textContent = text; err.hidden = !text; };

  function drawDays() {
    $$('.day[data-k]', days).forEach((b) => {
      const k = Number(b.dataset.k), d = (today + k) % 7, h = byDay[d], open = free(k, d).length > 0, full = !!h && !open && slots(k, d).length > 0;
      b.disabled = !open;
      b.setAttribute('aria-label', (k === 0 ? 'היום, ' : k === 1 ? 'מחר, ' : '') + 'יום ' + names[d] + (open ? ', ' + h[0] + ' עד ' + h[1] : full ? ', אין שעות פנויות' : ', סגור'));
    });
    if (state.day && !free(state.day.k, state.day.d).length) state.day = null;
  }
  function drawTimes() {
    times.textContent = '';
    if (!state.day) { state.time = ''; tLabel.hidden = times.hidden = true; return; }
    const list = slots(state.day.k, state.day.d);
    if (!list.includes(state.time) || isTaken(state.day.date, state.time)) state.time = '';
    tLabel.textContent = 'באיזו שעה ' + state.day.phrase + '?';
    list.forEach((t) => {
      const b = el('button', 'day', t), gone = isTaken(state.day.date, t);
      b.type = 'button'; b.dataset.t = t; b.setAttribute('aria-pressed', 'false');
      if (gone) { b.disabled = true; b.classList.add('is-taken'); b.setAttribute('aria-label', t + ', תפוס'); }
      b.addEventListener('click', () => { state.time = state.time === t ? '' : t; fail(''); render(); });
      times.append(b);
    });
    tLabel.hidden = times.hidden = false;
  }

  if (hoursBox && openDays.length) {
    week = el('div', 'week'); week.id = 'when';
    ask = el('p', 'week__ask'); ask.setAttribute('role', 'status'); ask.hidden = true;
    // what the appointment is for: the same choice as tapping a row of the price list, and it has to be made
    sLabel = el('p', 'week__label', 'מה עושים?'); sLabel.id = 'service-l';
    services = el('div', 'week__services'); services.setAttribute('role', 'group'); services.setAttribute('aria-labelledby', 'service-l');
    $$('.price-rows .row[data-service]').forEach((row) => {
      const name = row.dataset.service, b = el('button', 'day', name);
      b.type = 'button'; b.dataset.s = name; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => { state.service = state.service === name ? '' : name; fail(''); render(); });
      services.append(b);
    });
    label = el('p', 'week__label', 'באיזה יום נוח לך?'); label.id = 'week-l';
    days = el('div', 'week__days'); days.setAttribute('role', 'group'); days.setAttribute('aria-labelledby', 'week-l');
    tLabel = el('p', 'week__label week__label--time'); tLabel.id = 'time-l';
    times = el('div', 'week__times'); times.setAttribute('role', 'group'); times.setAttribute('aria-labelledby', 'time-l');
    tLabel.hidden = times.hidden = true;
    for (let k = 0; k < 7; k++) {
      const d = (today + k) % 7;
      const b = el('button', 'day', k === 0 ? 'היום' : k === 1 ? 'מחר' : letters[d]);
      b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        state.day = state.day && state.day.k === k ? null : { k, d, date: addDays(todayDate, k), phrase: k === 0 ? 'היום' : k === 1 ? 'מחר' : 'ביום ' + names[d] };
        fail(''); drawTimes(); render();
      });
      days.append(b);
    }

    form = el('form', 'book'); form.noValidate = true; form.hidden = true; form.setAttribute('aria-label', 'פרטים לקביעת התור');
    sum = el('p', 'book__sum');
    fName = field('book-name', 'שם', { name: 'name', type: 'text', autocomplete: 'name', maxlength: '40', required: '' });
    fPhone = field('book-phone', 'טלפון', { name: 'phone', type: 'tel', inputmode: 'tel', autocomplete: 'tel', maxlength: '20', dir: 'ltr', required: '' });
    const trap = el('div', 'visually-hidden'); trap.setAttribute('aria-hidden', 'true');
    fTrap = el('input'); fTrap.name = 'website'; fTrap.tabIndex = -1; fTrap.autocomplete = 'off'; trap.append(fTrap);
    err = el('p', 'book__err'); err.setAttribute('role', 'alert'); err.hidden = true;
    send = el('button', 'btn book__go', 'קביעת התור'); send.type = 'submit';
    form.append(sum, fName.box, fPhone.box, trap, err, send);
    form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });

    done = el('div', 'booked'); done.hidden = true; done.tabIndex = -1; done.setAttribute('role', 'status');

    week.append(ask, sLabel, services, label, days, tLabel, times, form, done); hoursBox.append(week);
    drawDays();
  }

  const big = $('[data-now-big]');
  if (big && openDays.length) {
    const sState = el('span', 'visit__state'), sRest = el('span', 'visit__rest');
    big.append(sState, ' ', sRest); big.hidden = false;
    const tick = () => {
      const c = clock(), h = byDay[c.today];
      let glow = 1;
      if (h && c.now >= mins(h[0]) && c.now < mins(h[1])) { sState.textContent = 'פתוח עכשיו'; sRest.textContent = 'עוד ' + span(mins(h[1]) - c.now) + ' עד הסגירה'; }
      else {
        let k = h && c.now < mins(h[0]) ? 0 : 1; while (!byDay[(c.today + k) % 7]) k++;
        const left = k * 1440 + mins(byDay[(c.today + k) % 7][0]) - c.now;
        sState.textContent = 'סגור עכשיו'; sRest.textContent = 'נפתח בעוד ' + span(left);
        glow = left >= 180 ? 0 : 0.7 * (1 - left / 180);
      }
      if (visit) { visit.style.setProperty('--glow', glow.toFixed(2)); visit.classList.toggle('is-open', glow === 1); }
    };
    tick(); setInterval(tick, 30000);
  }

  const needService = () => !!services && services.childElementCount > 0 && !state.service;
  const ready = () => !!(state.day && state.time) && !needService();
  // what is still to choose, as a sentence: שירות, יום ושעה
  const missing = () => { const m = [needService() && 'שירות', !state.day && 'יום', !state.time && 'שעה'].filter(Boolean); return m.length > 1 ? m.slice(0, -1).join(', ') + ' ו' + m[m.length - 1] : m[0] || ''; };
  const what = () => (state.service || 'תור') + (state.day ? ' ' + state.day.phrase : '') + (state.time ? ' בשעה ' + state.time : '');

  function render() {
    const ok = ready();
    msg.textContent = what();
    go.textContent = ok ? 'קביעת התור' : needService() ? 'לבחירת שירות' : state.day ? 'לבחירת שעה' : 'לבחירת יום';
    $$('.price-rows .row').forEach((r) => { const on = !!state.service && r.dataset.service === state.service; r.classList.toggle('is-picked', on); const b = $('.pick', r); if (b) b.setAttribute('aria-pressed', on); });
    if (week) {
      $$('.day[data-s]').forEach((b) => b.setAttribute('aria-pressed', state.service === b.dataset.s));
      $$('.day[data-k]').forEach((b) => b.setAttribute('aria-pressed', !!state.day && Number(b.dataset.k) === state.day.k));
      $$('.day[data-t]').forEach((b) => b.setAttribute('aria-pressed', state.time === b.dataset.t));
      ask.textContent = 'נשאר לבחור ' + missing() + ', ואז אפשר לקבוע.';
      ask.hidden = !asked || ok || !!booked;
      const picking = !booked;
      sLabel.hidden = services.hidden = label.hidden = days.hidden = !picking;
      if (!picking) tLabel.hidden = times.hidden = true;
      form.hidden = !picking || !ok;
      if (ok) sum.textContent = (state.service ? state.service + ', ' : '') + dayText(state.day.date) + ', בשעה ' + state.time;
      done.hidden = !booked;
    }
    const up = !booked && !!(state.service || state.day);
    bar.classList.toggle('is-up', up); bar.inert = !up;
    document.documentElement.classList.toggle('has-bar', up);
  }

  // every "book" button leads to the next thing still missing
  function next() {
    if (!week) return;
    if (booked) { bring(done); return; }
    if (!ready()) {
      asked = true; render(); bring(week);
      const b = $(needService() ? '.day[data-s]' : state.day ? '.day[data-t]:not(:disabled)' : '.day[data-k]:not(:disabled)'); if (b) b.focus({ preventScroll: true });
      return;
    }
    const empty = [fName.input, fPhone.input].find((i) => !i.value.trim());
    if (empty) { bring(form); empty.focus({ preventScroll: true }); return; }
    submit();
  }
  bookLinks.forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); next(); }));
  go.addEventListener('click', next);

  async function submit() {
    if (busy || !ready()) return;
    const okName = check(fName.input), okPhone = check(fPhone.input);
    if (!okName || !okPhone) { bring(form); (okName ? fPhone : fName).input.focus({ preventScroll: true }); return; }
    busy = true; send.disabled = go.disabled = true; send.textContent = 'רגע, קובעים'; fail('');
    const want = { date: state.day.date, time: state.time, service: state.service, name: fName.input.value.trim(), phone: fPhone.input.value.trim(), website: fTrap.value };
    let status = 0, answer = {};
    if (demo) {
      const list = demoList();
      if (list.some((b) => b.date === want.date && b.time === want.time)) status = 409;
      else { let digits = want.phone.replace(/\D/g, ''); if (digits.startsWith('972')) digits = '0' + digits.slice(3); list.push({ date: want.date, time: want.time, service: want.service, name: want.name, phone: digits }); demoSave(list); status = 200; answer = { ok: true }; }
    } else
    try { const r = await fetch('/api/book', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(want) }); status = r.status; answer = await r.json().catch(() => ({})); } catch { status = 0; }
    busy = false; send.disabled = go.disabled = false; send.textContent = 'קביעת התור';
    if (status === 200 && answer.ok) {
      booked = { date: want.date, time: want.time, service: want.service };
      try { localStorage.setItem('barber-booking', JSON.stringify(booked)); } catch {}
      showDone(); render(); bring(done); done.focus({ preventScroll: true });
      load();
      return;
    }
    if (status === 409 || (status === 400 && answer.error === 'slot')) {
      state.time = ''; await load(); render();
      fail(''); asked = true; ask.textContent = 'השעה הזאת נתפסה הרגע. בחרו שעה אחרת.'; ask.hidden = false; bring(week);
      return;
    }
    if (status === 400 && answer.error === 'service') { state.service = ''; asked = true; render(); bring(week); return; }
    if (status === 400 && answer.error === 'name') { check(fName.input); fName.input.focus(); return; }
    if (status === 400 && answer.error === 'phone') { fPhone.input.setAttribute('aria-invalid', 'true'); fPhone.note.textContent = 'כתבו מספר טלפון מלא, למשל 050-123-4567.'; fPhone.note.hidden = false; fPhone.input.focus(); return; }
    fail('לא הצלחנו לקבוע את התור. נסו שוב' + (D.phone ? ', או התקשרו ' + D.phone + '.' : '.'));
  }

  function showDone() {
    done.textContent = '';
    const h = el('h3', 'booked__head', 'התור נקבע'), when = el('p', 'booked__when', dayText(booked.date) + ', בשעה ' + booked.time);
    const note = el('p', 'booked__note', (booked.service ? booked.service + '. ' : '') + 'נתראה במספרה.');
    const change = el('p', 'booked__change', 'צריך לבטל או לשנות? ');
    if (D.phone) { const a = el('a', 'link', D.phone); a.href = 'tel:' + D.phone.replace(/[^\d+]/g, ''); a.dir = 'ltr'; change.append('התקשרו ', a); } else change.append('דברו איתנו.');
    const again = el('button', 'booked__again', 'קביעת תור נוסף'); again.type = 'button';
    again.addEventListener('click', () => {
      booked = null; try { localStorage.removeItem('barber-booking'); } catch {}
      state.day = null; state.time = ''; asked = false; drawDays(); drawTimes(); render(); bring(week);
    });
    done.append(h, when, note, change, again);
  }

  // which times are already taken; asked again every minute, and whenever a booking is tried
  async function load() {
    try {
      const r = await fetch('/api/slots', { cache: 'no-store' });
      if (!r.ok) return;
      const got = await r.json();
      demo = !!got.demo;
      let fresh = got.taken || {};
      if (demo) { fresh = {}; demoList().forEach((b) => { (fresh[b.date] = fresh[b.date] || []).push(b.time); }); }
      const same = JSON.stringify(fresh) === JSON.stringify(taken);
      taken = fresh;
      // a booking kept on this phone is shown until its time passes, or until the barber cancels it
      const gone = !!booked && !isTaken(booked.date, booked.time);
      if (gone) { booked = null; try { localStorage.removeItem('barber-booking'); } catch {} }
      if (same && !gone) return;   // nothing moved: leave the buttons as they are
    } catch { return; }
    if (!week) return;
    drawDays(); if (!booked) drawTimes(); render();
  }

  if (week) {
    try {
      const kept = JSON.parse(localStorage.getItem('barber-booking') || 'null'), c = clock();
      if (kept && kept.date && kept.time && (kept.date > c.date || (kept.date === c.date && mins(kept.time) > c.now))) { booked = kept; showDone(); }
    } catch {}
  }
  bar.hidden = false; bar.inert = true; render();
  load(); setInterval(load, 60000);
  window.addEventListener('storage', (e) => { if (e.key === DEMO) load(); });
})();
