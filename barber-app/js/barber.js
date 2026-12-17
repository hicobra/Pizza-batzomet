// The barber's page: the code opens it, then it lists the appointments from today on and lets one be cancelled.
(() => {
  const data = document.getElementById('shop-data');
  if (!data) return;
  const D = JSON.parse(data.textContent);
  const $ = (q, r = document) => r.querySelector(q);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const names = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  const utc = (date) => { const [y, m, d] = date.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const many = (n) => (n === 1 ? 'תור אחד' : n === 2 ? 'שני תורים' : n + ' תורים');
  const dayHead = (date, today) => {
    const k = Math.round((utc(date) - utc(today)) / 864e5), t = utc(date);
    return (k === 0 ? 'היום, ' : k === 1 ? 'מחר, ' : '') + 'יום ' + names[t.getUTCDay()] + ' ' + t.getUTCDate() + '.' + (t.getUTCMonth() + 1);
  };

  const gate = $('[data-gate]'), pinInput = $('#pin'), gateErr = $('[data-gate-err]'), enter = $('[data-enter]');
  const desk = $('[data-desk]'), sum = $('[data-sum]'), list = $('[data-days]'), note = $('[data-note]');
  let pin = '', timer = 0, asking = false, demo = false;
  // Showing only: with no storage on the site yet, the bookings are the ones kept on this phone (see api/_lib.js).
  const DEMO = 'barber-demo-bookings', demoNote = $('[data-demo]');
  const demoList = (today) => { try { return JSON.parse(localStorage.getItem(DEMO) || '[]').filter((b) => b && b.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)); } catch { return []; } };
  try { pin = sessionStorage.getItem('barber-pin') || ''; } catch {}

  const call = (method, body) => fetch('/api/admin', { method, cache: 'no-store', headers: { 'x-pin': pin, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });

  function lock(text) {
    pin = ''; try { sessionStorage.removeItem('barber-pin'); } catch {}
    clearInterval(timer); desk.hidden = true; gate.hidden = false;
    gateErr.textContent = text || ''; gateErr.hidden = !text;
    pinInput.setAttribute('aria-invalid', text ? 'true' : 'false');
    pinInput.value = ''; pinInput.focus();
  }

  async function load(quiet) {
    if (!quiet) note.textContent = '';
    let r;
    try { r = await call('GET'); } catch { note.textContent = 'אין חיבור כרגע. ננסה שוב בעוד רגע.'; return false; }
    if (r.status === 401) { lock('הקוד לא נכון.'); return false; }
    if (!r.ok) { note.textContent = 'לא הצלחנו לטעון את התורים. נסו לרענן.'; return false; }
    const got = await r.json(), today = got.today;
    demo = !!got.demo; demoNote.hidden = !demo;
    const bookings = demo ? demoList(today) : got.bookings;
    try { sessionStorage.setItem('barber-pin', pin); } catch {}
    gate.hidden = true; desk.hidden = false; note.textContent = '';
    draw(today, bookings);
    return true;
  }

  function draw(today, bookings) {
    const mine = bookings.filter((b) => b.date === today);
    sum.textContent = bookings.length === 0 ? 'אין תורים בשבוע הקרוב.'
      : mine.length ? 'היום ' + many(mine.length) + '. הבא ב-' + mine[0].time + ', ' + mine[0].name + '.'
      : 'אין תורים היום. ' + many(bookings.length) + ' בהמשך השבוע.';
    list.textContent = '';
    const byDate = new Map();
    bookings.forEach((b) => { if (!byDate.has(b.date)) byDate.set(b.date, []); byDate.get(b.date).push(b); });
    byDate.forEach((rows, date) => {
      const block = el('section', 'dayblock'), h = el('h2', '', dayHead(date, today)), ol = el('ol', 'appts');
      rows.forEach((b) => ol.append(row(b)));
      block.append(h, ol); list.append(block);
    });
  }

  function row(b) {
    const li = el('li', 'appt'), time = el('p', 'appt__time', b.time), who = el('div', 'appt__who');
    who.append(el('p', 'appt__name', b.name), el('p', 'appt__what', b.service || 'לא נבחר שירות'));
    const acts = el('p', 'appt__acts');
    const tel = el('a', 'link', b.phone.replace(/^(\d{3})(\d{3})(\d+)$/, '$1-$2-$3')); tel.href = 'tel:' + b.phone; tel.dir = 'ltr';
    const wa = el('a', 'link', 'וואטסאפ'); wa.href = 'https://wa.me/972' + b.phone.replace(/^0/, ''); wa.target = '_blank'; wa.rel = 'noopener';
    const x = el('button', 'tool', 'ביטול'); x.type = 'button';
    x.addEventListener('click', () => {
      asking = true;
      const sure = el('p', 'appt__sure', 'לבטל את התור של ' + b.name + ' ב-' + b.time + '? ');
      const yes = el('button', 'tool tool--warn', 'כן, לבטל'), no = el('button', 'tool', 'לא');
      yes.type = no.type = 'button';
      no.addEventListener('click', () => { asking = false; sure.replaceWith(acts); x.focus(); });
      yes.addEventListener('click', async () => {
        yes.disabled = no.disabled = true; yes.textContent = 'מבטלים';
        let ok = false;
        if (demo) { try { const all = JSON.parse(localStorage.getItem(DEMO) || '[]').filter((x) => !(x.date === b.date && x.time === b.time)); localStorage.setItem(DEMO, JSON.stringify(all)); ok = true; } catch {} }
        else try { ok = (await call('POST', { date: b.date, time: b.time })).ok; } catch {}
        asking = false;
        if (!ok) { note.textContent = 'הביטול לא הצליח. נסו שוב.'; sure.replaceWith(acts); return; }
        await load(true); sum.focus();
      });
      sure.append(yes, ' ', no); acts.replaceWith(sure); yes.focus();
    });
    acts.append(tel, ' ', wa, ' ', x);
    li.append(time, who, acts);
    return li;
  }

  async function open() {
    if (await load()) { clearInterval(timer); timer = setInterval(() => { if (!asking && !document.hidden) load(true); }, 30000); }
  }

  gate.addEventListener('submit', async (e) => {
    e.preventDefault();
    pin = pinInput.value.trim();
    if (!pin) { gateErr.textContent = 'כתבו את הקוד.'; gateErr.hidden = false; pinInput.setAttribute('aria-invalid', 'true'); pinInput.focus(); return; }
    enter.disabled = true; enter.textContent = 'בודקים';
    await open();
    enter.disabled = false; enter.textContent = 'כניסה';
  });
  $('[data-refresh]').addEventListener('click', () => load());
  $('[data-out]').addEventListener('click', () => lock(''));

  window.addEventListener('storage', (e) => { if (e.key === DEMO && demo && !asking && !desk.hidden) load(true); });
  gate.hidden = false;
  if (pin) open();
})();
