// The customer's side of the booking page. "Book" opens one screen that asks one thing at a time: what, which day,
// what time, and on whose name. Every screen has a way back, and the appointment is taken on the spot through /api/book.
// Without script the page is the plain one, with a link to WhatsApp.
(() => {
  const data = document.getElementById('shop-data');
  if (!data) return;
  const D = JSON.parse(data.textContent);
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const names = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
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
  const dayOf = (k) => { const d = (today + k) % 7; return { k, d, date: addDays(todayDate, k), phrase: k === 0 ? 'היום' : k === 1 ? 'מחר' : 'ביום ' + names[d] }; };

  const state = { service: '', day: null, time: '' };
  let taken = {}, booked = null, busy = false, step = 1, heroSeen = true, sure = false, shownCan = false;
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

  // the price list is the menu: tapping a row starts a booking for it
  const menu = [];
  $$('.price-rows .row').forEach((row) => {
    const dt = $('dt', row), dd = $('dd', row); if (!dt || $('.fill', dt)) return;
    const name = dt.textContent.trim(), b = el('button', 'pick', name);
    menu.push({ name, price: dd ? dd.textContent.replace(/\s+/g, ' ').trim() : '' });
    b.type = 'button'; b.setAttribute('aria-pressed', 'false'); row.dataset.service = name;
    dt.textContent = ''; dt.append(b);
    b.addEventListener('click', () => { if (!booked) state.service = name; openFlow(); });
  });
  const priceOf = (name) => (menu.find((m) => m.name === name) || {}).price || '';

  // the times a day offers: every slot from opening to one slot before closing, and for today only the ones still ahead
  const slots = (k, d) => { const h = byDay[d], out = []; if (!h) return out; for (let t = mins(h[0]); t + D.slot <= mins(h[1]); t += D.slot) if (k > 0 || t > now) out.push(hhmm(t)); return out; };
  const isTaken = (date, t) => (taken[date] || []).includes(t);
  const free = (k, d) => slots(k, d).filter((t) => !isTaken(addDays(todayDate, k), t));
  // drop a day or a time that has gone since it was chosen
  const tidy = () => {
    if (state.day && !free(state.day.k, state.day.d).length) { state.day = null; state.time = ''; }
    if (state.time && (!state.day || !slots(state.day.k, state.day.d).includes(state.time) || isTaken(state.day.date, state.time))) state.time = '';
  };

  // an appointment can be given back on the site until D.cancelHours before it
  const H = D.cancelHours || 0, hrs = count(H, 'שעה', 'שעתיים', 'שעות');
  const left = (b) => { const c = clock(); return Math.round((utc(b.date) - utc(c.date)) / 864e5) * 1440 + mins(b.time) - c.now; };
  const canCancel = () => !!booked && left(booked) >= H * 60;
  const cancelRule = () => (canCancel() ? 'אפשר לבטל כאן באתר עד ' + hrs + ' לפני התור.' : 'נשארו פחות מ' + (/^\d/.test(hrs) ? '-' : '') + hrs + ' לתור, ואי אפשר לבטל אותו.');
  const forget = () => { booked = null; try { localStorage.removeItem('barber-booking'); } catch {} state.day = null; state.time = ''; };

  const hoursBox = $('.visit__hours'), visit = $('.visit');
  const can = !!hoursBox && byDay.some(Boolean);
  const base = menu.length ? 0 : 1;   // a shop with no price list is not asked what the appointment is for
  const first = () => (!base && !state.service ? 1 : !state.day ? 2 : !state.time ? 3 : 4);
  let week, said, openBtn, done, flow, back, shut, stepEl, sumEl, head, note, body, form, fName, fPhone, fTrap, err, send;

  const field = (id, text, attrs) => {
    const box = el('div', 'field'), lab = el('label', '', text), input = el('input'), bad = el('p', 'field__err');
    lab.htmlFor = id; input.id = id; Object.entries(attrs).forEach(([k, v]) => input.setAttribute(k, v));
    bad.id = id + '-err'; bad.hidden = true; input.setAttribute('aria-describedby', bad.id);
    box.append(lab, input, bad);
    input.addEventListener('input', () => { if (input.getAttribute('aria-invalid') === 'true') check(input); });
    return { box, input, note: bad };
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

  // one row of a list of choices: the name on one side, a detail on the other
  const option = (name, side, on) => {
    const b = el('button', 'opt'); b.type = 'button'; b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.append(el('span', 'opt__name', name)); if (side) b.append(el('span', 'opt__side', side));
    return b;
  };
  const group = (cls) => { const g = el('div', cls); g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', 'flow-h'); return g; };

  const screens = {
    1: (box) => {
      const g = group('opts');
      menu.forEach((m) => { const b = option(m.name, m.price, state.service === m.name); b.dataset.s = m.name; b.addEventListener('click', () => { state.service = m.name; show(first()); }); g.append(b); });
      box.append(g);
    },
    2: (box) => {
      const g = group('opts');
      for (let k = 0; k < 7; k++) {
        const day = dayOf(k), h = byDay[day.d], open = free(k, day.d).length > 0, t = utc(day.date);
        const name = (k === 0 ? 'היום' : k === 1 ? 'מחר' : 'יום ' + names[day.d]) + ', ' + t.getUTCDate() + '.' + (t.getUTCMonth() + 1);
        const side = open ? (k === 0 ? 'עד ' + h[1] : h[0] + ' עד ' + h[1]) : !h ? 'סגור' : slots(k, day.d).length ? 'אין שעות פנויות' : 'נסגר להיום';
        const b = option(name, side, !!state.day && state.day.k === k); b.dataset.k = k; b.disabled = !open;
        b.addEventListener('click', () => { if (!state.day || state.day.k !== k) state.time = ''; state.day = day; show(first()); });
        g.append(b);
      }
      box.append(g);
    },
    3: (box) => {
      const g = group('slots');
      slots(state.day.k, state.day.d).forEach((t) => {
        const b = el('button', 'day', t), gone = isTaken(state.day.date, t);
        b.type = 'button'; b.dataset.t = t; b.setAttribute('aria-pressed', state.time === t ? 'true' : 'false');
        if (gone) { b.disabled = true; b.classList.add('is-taken'); b.setAttribute('aria-label', t + ', תפוס'); }
        b.addEventListener('click', () => { state.time = t; show(4); });
        g.append(b);
      });
      box.append(g);
    },
    4: (box) => {
      const dl = el('dl', 'rows flow__rows');
      [[!base && 'שירות', state.service + (priceOf(state.service) ? ', ' + priceOf(state.service) : '')], ['יום', dayText(state.day.date)], ['שעה', state.time]].forEach(([k, v]) => {
        if (!k) return; const r = el('div', 'row'), dd = el('dd', 'num', v); r.append(el('dt', '', k), dd); dl.append(r);
      });
      fail(''); box.append(dl, form);
    },
    done: (box) => {
      const when = el('p', 'flow__when'); when.append(el('span', '', dayText(booked.date)), ' ', el('span', '', 'בשעה ' + booked.time));
      box.append(when, el('p', 'flow__text', (booked.service ? booked.service + '. ' : '') + 'נתראה במספרה.'), el('p', 'flow__text', cancelRule()));
      const ok = el('button', 'btn flow__go', 'סגירה'); ok.type = 'button'; ok.addEventListener('click', () => flow.close());
      box.append(ok);
    },
  };
  const heads = { 1: () => 'מה עושים?', 2: () => 'באיזה יום?', 3: () => 'באיזו שעה ' + state.day.phrase + '?', 4: () => 'על שם מי התור?', done: () => 'התור נקבע' };

  // draw one screen of the booking; { note } says why the customer was sent here, { quiet } redraws without moving focus
  function show(n, o = {}) {
    step = n;
    const last = n === 'done';
    back.hidden = last || n <= 1 + base;
    stepEl.textContent = last ? '' : 'שלב ' + (n - base) + ' מתוך ' + (4 - base);
    const sofar = last || n === 4 ? [] : [n > 1 && state.service, n > 2 && state.day && dayText(state.day.date)].filter(Boolean);
    sumEl.textContent = sofar.join(', '); sumEl.hidden = !sofar.length;
    head.textContent = heads[n]();
    note.textContent = o.note || ''; note.hidden = !o.note;
    const fresh = el('div', 'flow__body'); screens[n](fresh); body.replaceWith(fresh); body = fresh;
    if (!o.quiet) { flow.scrollTop = 0; head.focus({ preventScroll: true }); }
  }

  function openFlow() {
    if (!can) return;
    if (booked) { bring(done); done.focus({ preventScroll: true }); return; }
    tidy(); said.hidden = true;
    if (!flow.open) { if (flow.showModal) flow.showModal(); else flow.setAttribute('open', ''); }
    show(first()); render();
  }

  if (can) {
    // on the page: the button that opens the booking, and the appointment once it is taken
    week = el('div', 'week'); week.id = 'when';
    openBtn = el('button', 'btn book__go', 'לקביעת תור'); openBtn.type = 'button'; openBtn.addEventListener('click', openFlow);
    done = el('div', 'booked'); done.hidden = true; done.tabIndex = -1; done.setAttribute('role', 'status');
    said = el('p', 'week__ask'); said.setAttribute('role', 'status'); said.hidden = true;
    week.append(said, openBtn, done); hoursBox.append(week);

    // the booking itself, over the whole screen
    flow = el('dialog', 'flow'); flow.setAttribute('aria-labelledby', 'flow-h');
    const inner = el('div', 'flow__in'), top = el('div', 'flow__top');
    back = el('button', 'flow__nav', 'חזרה'); back.type = 'button';
    stepEl = el('p', 'flow__step');
    shut = el('button', 'flow__nav flow__nav--end', 'סגירה'); shut.type = 'button';
    sumEl = el('p', 'flow__sum'); sumEl.hidden = true;
    head = el('h2', 'flow__head'); head.id = 'flow-h'; head.tabIndex = -1;
    note = el('p', 'flow__note'); note.setAttribute('role', 'alert'); note.hidden = true;
    body = el('div', 'flow__body');
    top.append(back, stepEl, shut); inner.append(top, sumEl, head, note, body); flow.append(inner); document.body.append(flow);
    back.addEventListener('click', () => { if (!busy && step > 1 + base) show(step - 1); });
    shut.addEventListener('click', () => flow.close());
    flow.addEventListener('close', render);

    // the last screen's form is made once, so a name already typed is still there after a step back
    form = el('form', 'book'); form.noValidate = true; form.setAttribute('aria-label', 'פרטים לקביעת התור');
    fName = field('book-name', 'שם', { name: 'name', type: 'text', autocomplete: 'name', maxlength: '40', required: '' });
    fPhone = field('book-phone', 'טלפון', { name: 'phone', type: 'tel', inputmode: 'tel', autocomplete: 'tel', maxlength: '20', dir: 'ltr', required: '' });
    const trap = el('div', 'visually-hidden'); trap.setAttribute('aria-hidden', 'true');
    fTrap = el('input'); fTrap.name = 'website'; fTrap.tabIndex = -1; fTrap.autocomplete = 'off'; trap.append(fTrap);
    err = el('p', 'book__err'); err.setAttribute('role', 'alert'); err.hidden = true;
    send = el('button', 'btn flow__go', 'קביעת התור'); send.type = 'submit';
    form.append(fName.box, fPhone.box, trap, err, send);
    form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
  }

  const big = $('[data-now-big]');
  if (big && byDay.some(Boolean)) {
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

  const what = () => (state.service || 'תור') + (state.day ? ' ' + state.day.phrase : '') + (state.time ? ' בשעה ' + state.time : '');

  // the page around the booking: the chosen row of the price list, the kept appointment, and the bar once the first button is out of sight
  function render() {
    $$('.price-rows .row').forEach((r) => { const on = !booked && !!state.service && r.dataset.service === state.service; r.classList.toggle('is-picked', on); const b = $('.pick', r); if (b) b.setAttribute('aria-pressed', on); });
    bookLinks.forEach((a) => { a.textContent = booked ? 'התור שלך' : 'לקביעת תור'; });
    if (can) { openBtn.hidden = !!booked; done.hidden = !booked; }
    const started = !!(state.service || state.day);
    msg.textContent = started ? what() : 'קובעים תור כאן באתר';
    go.textContent = started ? 'להמשך' : 'לקביעת תור';
    const up = can && !booked && !heroSeen && !flow.open;
    bar.classList.toggle('is-up', up); bar.inert = !up;
    document.documentElement.classList.toggle('has-bar', up);
  }

  bookLinks.forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); openFlow(); }));
  go.addEventListener('click', openFlow);
  if (bookLinks[0] && 'IntersectionObserver' in window) new IntersectionObserver((es) => { heroSeen = es[es.length - 1].isIntersecting; render(); }).observe(bookLinks[0]);
  else heroSeen = false;

  async function submit() {
    if (busy || first() !== 4) return;
    const okName = check(fName.input), okPhone = check(fPhone.input);
    if (!okName || !okPhone) { (okName ? fPhone : fName).input.focus(); return; }
    busy = true; send.disabled = back.disabled = true; send.textContent = 'רגע, קובעים'; fail('');
    const want = { date: state.day.date, time: state.time, service: state.service, name: fName.input.value.trim(), phone: fPhone.input.value.trim(), website: fTrap.value };
    let status = 0, answer = {};
    if (demo) {
      const list = demoList();
      if (list.some((b) => b.date === want.date && b.time === want.time)) status = 409;
      else { let digits = want.phone.replace(/\D/g, ''); if (digits.startsWith('972')) digits = '0' + digits.slice(3); list.push({ date: want.date, time: want.time, service: want.service, name: want.name, phone: digits }); demoSave(list); status = 200; answer = { ok: true }; }
    } else
    try { const r = await fetch('/api/book', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(want) }); status = r.status; answer = await r.json().catch(() => ({})); } catch { status = 0; }
    busy = false; send.disabled = back.disabled = false; send.textContent = 'קביעת התור';
    if (status === 200 && answer.ok) {
      booked = { date: want.date, time: want.time, service: want.service, token: answer.token || '' };
      try { localStorage.setItem('barber-booking', JSON.stringify(booked)); } catch {}
      state.day = null; state.time = '';
      showDone(); if (flow.open) show('done'); render();
      load();
      return;
    }
    if (status === 409 || (status === 400 && answer.error === 'slot')) {
      state.time = ''; await load(); tidy();
      if (flow.open) show(first(), { note: 'השעה הזאת נתפסה הרגע. בחרו שעה אחרת.' });
      return;
    }
    if (status === 400 && answer.error === 'service') { state.service = ''; if (flow.open) show(1, { note: 'נשאר לבחור מה עושים.' }); return; }
    if (status === 400 && answer.error === 'name') { check(fName.input); fName.input.focus(); return; }
    if (status === 400 && answer.error === 'phone') { fPhone.input.setAttribute('aria-invalid', 'true'); fPhone.note.textContent = 'כתבו מספר טלפון מלא, למשל 050-123-4567.'; fPhone.note.hidden = false; fPhone.input.focus(); return; }
    fail('לא הצלחנו לקבוע את התור. נסו שוב' + (D.phone ? ', או התקשרו ' + D.phone + '.' : '.'));
  }

  // the appointment as the page keeps showing it, until its time passes or it is cancelled
  function showDone() {
    sure = false; shownCan = canCancel();
    done.textContent = '';
    const acts = el('div', 'booked__acts'), oops = el('p', 'booked__err'); oops.setAttribute('role', 'alert'); oops.hidden = true;
    const again = el('button', 'booked__again', 'קביעת תור נוסף'); again.type = 'button';
    again.addEventListener('click', () => { forget(); openFlow(); });
    const plain = () => {
      sure = false; acts.textContent = '';
      if (shownCan) {
        const cancel = el('button', 'booked__again', 'ביטול התור'); cancel.type = 'button';
        cancel.addEventListener('click', () => {
          sure = true; acts.textContent = '';
          const yes = el('button', 'booked__again booked__again--warn', 'כן, לבטל'), no = el('button', 'booked__again', 'לא');
          yes.type = no.type = 'button';
          no.addEventListener('click', () => { plain(); $('.booked__again', acts).focus(); });
          yes.addEventListener('click', async () => {
            yes.disabled = no.disabled = true; oops.hidden = true;
            const r = await cancelBooking();
            if (r === 'ok') { forget(); said.textContent = 'התור בוטל.'; said.hidden = false; render(); load(); openBtn.focus(); return; }
            if (r === 'late') { showDone(); return; }
            yes.disabled = no.disabled = false; oops.textContent = 'לא הצלחנו לבטל את התור. נסו שוב.'; oops.hidden = false;
          });
          acts.append(el('p', 'booked__sure', 'לבטל את התור?'), yes, no); no.focus();
        });
        acts.append(cancel);
      }
      acts.append(again);
    };
    plain();
    done.append(el('h3', 'booked__head', 'התור שלך'), el('p', 'booked__when', dayText(booked.date) + ', בשעה ' + booked.time),
      el('p', 'booked__note', (booked.service ? booked.service + '. ' : '') + 'נתראה במספרה.'), el('p', 'booked__change', cancelRule()), oops, acts);
  }
  // give the appointment back: on the server with the token it handed out, or in the phone's own list when only showing
  async function cancelBooking() {
    if (!canCancel()) return 'late';
    if (demo) { demoSave(demoList().filter((b) => !(b.date === booked.date && b.time === booked.time))); return 'ok'; }
    try {
      const r = await fetch('/api/cancel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date: booked.date, time: booked.time, token: booked.token || '' }) });
      return r.status === 200 || r.status === 404 ? 'ok' : r.status === 409 ? 'late' : 'fail';
    } catch { return 'fail'; }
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
      if (gone) forget();
      if (same && !gone) return;   // nothing moved: leave the screen as it is
    } catch { return; }
    if (!can) return;
    const had = state.time; tidy();
    if (flow.open && !busy && step !== 'done') {
      if (step > first()) show(first(), { note: had && !state.time ? 'השעה שבחרת נתפסה בינתיים. בחרו שעה אחרת.' : '' });
      else if (step === 2 || step === 3) show(step, { quiet: true });
    }
    render();
  }

  if (can) {
    try {
      const kept = JSON.parse(localStorage.getItem('barber-booking') || 'null'), c = clock();
      if (kept && kept.date && kept.time && (kept.date > c.date || (kept.date === c.date && mins(kept.time) > c.now))) { booked = kept; showDone(); }
    } catch {}
  }
  bar.hidden = false; bar.inert = true; render();
  load(); setInterval(load, 60000);
  // the cancel button leaves the page when the appointment comes within the limit
  setInterval(() => { if (booked && !sure && canCancel() !== shownCan) showDone(); }, 30000);
  window.addEventListener('storage', (e) => { if (e.key === DEMO) load(); });
})();
