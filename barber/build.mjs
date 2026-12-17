// Writes index.html (the chosen style) and style-1.html, style-2.html, style-3.html.
// Fill in the shop's details below, then run:  node build.mjs
// Anything left empty shows on the page as a dashed "to be added" placeholder.
// The details below are SAMPLE values for the demo, not a real shop: replace them all.
// whatsapp is left empty on purpose, so the button opens WhatsApp without messaging a stranger.

import { writeFileSync } from 'node:fs';

const shop = {
  name: 'מספרת בניה',          // the barber shop's name
  line: 'תספורת, סידור זקן ותספורת ילדים. את התור קובעים בוואטסאפ.',
  whatsapp: '',      // digits only, with country code and no plus sign: 972501234567
  phone: '050-000-0000',         // as it should read on the page: 050-123-4567
  instagram: 'benaya.barber.demo',     // the handle, without @
  address: 'רחוב הרצל 12, ירושלים',       // street and number, town
  prices: [          // price in shekels, digits only
    ['תספורת', '70'],
    ['סידור זקן', '40'],
    ['תספורת וזקן', '100'],
    ['תספורת ילדים', '50'],
  ],
  hours: [           // write a range as "09:00 עד 19:00", or "סגור"; last comes the weekdays it covers, 0 = Sunday
    ['ראשון עד חמישי', '09:00 עד 20:00', [0, 1, 2, 3, 4]],
    ['שישי וערבי חג', '08:00 עד 14:00', [5]],
    ['שבת', 'סגור', [6]],
  ],
  slot: 30,          // minutes between appointments: the times offered once a day is picked
};

// One short description per gallery photo, photos/cut-1.jpg to cut-6.jpg, for screen readers.
// Update these when the photos change.
const photoAlts = [
  'תספורת קצרה עם פייד בצדדים וזיפים, מבט מהצד',
  'פייד גבוה עם שיער ארוך ופרוע למעלה, מבט מהצד',
  'תספורת קצרה ומדורגת עם פייד, מבט מהצד',
  'פייד נמוך עם שיער כהה ומלא למעלה, מבט מהצד',
  'שיער פרוע למעלה עם טייפר נמוך, מבט מהצד',
  'תספורת ילדים עם פייד נמוך ושיער בהיר, מבט מהצד',
];

// The name of the cut on each gallery photo, in the same order. It shows on the photo and goes into the message.
const photoNames = [
  'קצר עם דירוג בינוני',
  'פוני קצר, דירוג גבוה',
  'קצר עם דירוג עדין',
  'דירוג נמוך',
  'פרוע עם דירוג נמוך',
  'ילדים, דירוג נמוך',
];

// The style the owner chose: index.html is this one. The other two stay at their own addresses.
const chosen = 'style-1.html';

const styles = [
  {
    file: 'style-1.html', slug: 'atelier', theme: 'Atelier',
    hero: { src: 'photos/hero.jpg', width: 1094, height: 730, alt: 'ספר מסדר זקן ללקוח שיושב בכיסא המספרה' },
    backdrop: { src: 'photos/backdrop.jpg', width: 672, height: 360 },   // the shop's shelves, out of focus, behind the hours
    about: 'נייר בהיר, אות סריף דקה, כרטיס מחירים על קרטון כותנה.',
    fonts: [
      'https://api.fontshare.com/v2/css?f[]=sentient@300,400&display=swap',
      'https://fonts.googleapis.com/css2?family=Assistant:wght@400&family=Frank+Ruhl+Libre:wght@300;400&family=Hanken+Grotesk:wght@400&display=swap',
    ],
  },
  {
    file: 'style-2.html', slug: 'formwork', theme: 'Formwork',
    about: 'בטון אפור, כותרות כבדות וצרות, כפתור כתום אחד.',
    fonts: [
      'https://fonts.googleapis.com/css2?family=Archivo:wght@400;500&family=Archivo+Narrow:wght@500&family=Heebo:wght@400;500&family=Karantina:wght@700&family=Oswald:wght@700&display=swap',
    ],
  },
  {
    file: 'style-3.html', slug: 'vellum', theme: 'Vellum',
    about: 'נייר קלף, כותרות של בית דפוס ישן, כחול אולטרמרין.',
    fonts: [
      'https://fonts.googleapis.com/css2?family=Assistant:wght@400;500;600&family=Grenze:wght@400&family=Grenze+Gotisch:wght@600&family=Hanken+Grotesk:wght@400;500;600&family=Suez+One&display=swap',
    ],
  },
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fill = (key, text) => `<span class="fill" data-fill="${key}">${text}</span>`;
const or = (value, key, text) => (value ? esc(value) : fill(key, text));

const waBase = 'היי, אשמח לקבוע תור';
const waRoot = `https://wa.me/${shop.whatsapp.replace(/\D/g, '')}?text=`;
const waHref = waRoot + encodeURIComponent(waBase);
// what the lead says once the page can build the message (it needs script)
const leadBuilder = 'בוחרים תספורת, יום ותמונה, וההודעה לוואטסאפ נכתבת לבד.';
const mapsHref = shop.address
  ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([shop.name, shop.address].filter(Boolean).join(', '))}`
  : 'https://www.google.com/maps';
const waMark = shop.whatsapp ? '' : ' data-fill="whatsapp"';
const mapsMark = shop.address ? '' : ' data-fill="maps"';
const wazeHref = shop.address ? `https://waze.com/ul?q=${encodeURIComponent(shop.address)}&navigate=yes` : '';
const title = shop.name ? `${shop.name}, קביעת תור בוואטסאפ` : 'מספרה, קביעת תור בוואטסאפ';
const description = `${shop.name || 'מספרה'}${shop.address ? ` ב${shop.address}` : ''}: מחירים, שעות פתיחה, כתובת וקביעת תור בוואטסאפ.`;

const priceRows = shop.prices.map(([what, price], i) =>
  `        <div class="row" data-reveal="side" style="--i:${i + 1}"><dt>${esc(what)}</dt><dd class="num">${price ? `${esc(price)}&nbsp;<span class="cur">₪</span>` : fill(`price-${i + 1}`, 'מחיר יתווסף')}</dd></div>`).join('\n');
const hourRows = shop.hours.map(([days, when, on = []], i) =>
  `          <div class="row" data-days="${on.join(',')}" data-reveal="side" style="--i:${i + 1}"><dt>${esc(days)}</dt><dd class="num">${or(when, `hours-${i + 1}`, 'שעות יתווספו')}</dd></div>`).join('\n');
const shots = [1, 2, 3, 4, 5, 6].map((n) => {
  const alt = photoAlts[n - 1] || `תספורת, תמונה ${n}`;
  return `        <li class="shot" data-reveal="up" style="--i:${(n - 1) % 3}"><figure data-slot="cut-${n}" data-alt="${esc(alt)}"><img src="photos/cut-${n}.jpg" width="800" height="1000" alt="${esc(alt)}" loading="lazy"></figure>${photoNames[n - 1] ? `<span class="shot__tag">${esc(photoNames[n - 1])}</span>` : ''}</li>`;
}).join('\n');

const phoneCell = shop.phone ? `<a href="tel:${shop.phone.replace(/[^\d+]/g, '')}" dir="ltr">${esc(shop.phone)}</a>` : fill('phone', 'מספר יתווסף');
const igHandle = shop.instagram.replace(/^@/, '');
const igCell = igHandle ? `<a href="https://www.instagram.com/${encodeURIComponent(igHandle)}/" target="_blank" rel="noopener" dir="ltr">@${esc(igHandle)}</a>` : fill('instagram', 'שם משתמש יתווסף');

const slotScript = `<script>window.hallmarkSlots = (m) => { for (const [k, v] of Object.entries(m)) { const s = document.querySelector(\`[data-slot="\${k}"]\`); if (!s) continue; const im = new Image(); im.src = typeof v === 'string' ? v : v.src; im.alt = (typeof v === 'object' && v.alt) || s.dataset.alt || ''; s.querySelectorAll(':scope > img').forEach((o) => o.remove()); s.prepend(im); } };
document.querySelectorAll('[data-slot] img, .hero__photo img, .visit__photo img').forEach((i) => { if (i.complete && !i.naturalWidth) i.remove(); else i.addEventListener('error', () => i.remove(), { once: true }); });
(() => { const els = document.querySelectorAll('[data-reveal]'); if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('is-in')); return; } const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: 0.12 }); els.forEach((e) => io.observe(e)); })();
(() => { if (!('IntersectionObserver' in window)) return; const mid = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-near', e.isIntersecting)), { rootMargin: '-46% 0px -46% 0px' }); document.querySelectorAll('.shot').forEach((e) => mid.observe(e)); })();</script>`;


// The message builder: a service, a day and a photo are tapped where they already sit on the page,
// and every WhatsApp link carries the message they make. Without script the page is the plain one.
const builderData = { base: waBase, wa: waRoot, lead: leadBuilder, hours: shop.hours.map(([, when, on = []]) => [when, on]), slot: shop.slot || 30 };
const builderScript = `<script>(() => {
  const D = ${JSON.stringify(builderData)};
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const names = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'], letters = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
  const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const byDay = Array(7).fill(null);
  D.hours.forEach(([when, on]) => { const t = when.match(/\\d{1,2}:\\d{2}/g); if (t && t.length > 1) on.forEach((d) => { byDay[d] = t; }); });
  const clock = () => { const il = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jerusalem' })); return { today: il.getDay(), now: il.getHours() * 60 + il.getMinutes() }; };
  const { today, now } = clock();
  const count = (n, one, two, many) => (n === 1 ? one : n === 2 ? two : n + ' ' + many);
  const and = (a, b) => a + ' ו' + (/^\\d/.test(b) ? '-' : '') + b;
  const span = (m) => {
    const dd = Math.floor(m / 1440), hh = Math.floor((m % 1440) / 60), mm = m % 60;
    const D1 = dd && count(dd, 'יום', 'יומיים', 'ימים'), H1 = hh && count(hh, 'שעה', 'שעתיים', 'שעות'), M1 = mm && count(mm, 'דקה', 'שתי דקות', 'דקות');
    return dd ? (H1 ? and(D1, H1) : D1) : hh ? (M1 ? and(H1, M1) : H1) : M1 || 'רגע';
  };
  const state = { service: '', day: null, time: '', photo: 0 };
  const bar = $('[data-bar]'), msg = $('[data-bar-msg]'), links = $$('a[data-wa]');
  const thumb = el('img', 'bar__thumb'); thumb.alt = ''; thumb.width = 40; thumb.height = 50;
  if (!bar) return;

  const lead = $('[data-lead]'); if (lead) lead.textContent = D.lead;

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

  $$('.shot').forEach((li, i) => {
    const img = $('img', li); if (!img) return;
    const n = i + 1, b = el('button', 'shot__pick'), tag = $('.shot__tag', li) || el('span', 'shot__tag', 'אני רוצה כזה');
    const cut = tag.textContent;
    b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'אני רוצה כזה: ' + cut); b.append(tag);
    li.dataset.photo = n; li.dataset.cut = cut; li.append(b);
    img.addEventListener('error', () => { b.remove(); if (state.photo === n) { state.photo = 0; render(); } }, { once: true });
    b.addEventListener('click', () => { state.photo = state.photo === n ? 0 : n; render(); });
  });

  const hoursBox = $('.visit__hours'), visit = $('.visit');
  const openDays = byDay.filter(Boolean);
  const hhmm = (t) => String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
  // the times a day offers: every slot from opening to one slot before closing, and for today only the ones still ahead
  const slots = (k, d) => { const h = byDay[d], out = []; if (!h) return out; for (let t = mins(h[0]); t + D.slot <= mins(h[1]); t += D.slot) if (k > 0 || t > now) out.push(hhmm(t)); return out; };
  let drawTimes = () => {};
  if (hoursBox && openDays.length) {
    const week = el('div', 'week'), label = el('p', 'week__label', 'באיזה יום נוח לך?'), days = el('div', 'week__days');
    const tLabel = el('p', 'week__label week__label--time'), times = el('div', 'week__times');
    label.id = 'week-l'; days.setAttribute('role', 'group'); days.setAttribute('aria-labelledby', 'week-l');
    tLabel.id = 'time-l'; times.setAttribute('role', 'group'); times.setAttribute('aria-labelledby', 'time-l'); tLabel.hidden = times.hidden = true;
    for (let k = 0; k < 7; k++) {
      const d = (today + k) % 7, h = byDay[d], open = slots(k, d).length > 0;
      const b = el('button', 'day', k === 0 ? 'היום' : k === 1 ? 'מחר' : letters[d]);
      b.type = 'button'; b.dataset.k = k; b.disabled = !open; b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', (k === 0 ? 'היום, ' : k === 1 ? 'מחר, ' : '') + 'יום ' + names[d] + (open ? ', ' + h[0] + ' עד ' + h[1] : ', סגור'));
      b.addEventListener('click', () => { state.day = state.day && state.day.k === k ? null : { k, d, phrase: k === 0 ? 'היום' : k === 1 ? 'מחר' : 'ביום ' + names[d] }; drawTimes(); render(); });
      days.append(b);
    }
    drawTimes = () => {
      times.textContent = '';
      if (!state.day) { state.time = ''; tLabel.hidden = times.hidden = true; return; }
      const list = slots(state.day.k, state.day.d);
      if (!list.includes(state.time)) state.time = '';
      tLabel.textContent = 'באיזו שעה ' + state.day.phrase + '?';
      list.forEach((t) => {
        const b = el('button', 'day', t);
        b.type = 'button'; b.dataset.t = t; b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', () => { state.time = state.time === t ? '' : t; render(); });
        times.append(b);
      });
      tLabel.hidden = times.hidden = false;
    };
    week.append(label, days, tLabel, times); hoursBox.append(week);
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

  function render() {
    const core = D.base + (state.service ? ' ל' + state.service : '') + (state.day ? ' ' + state.day.phrase : '') + (state.time ? ' בשעה ' + state.time : '');
    const cut = state.photo ? ($('.shot[data-photo="' + state.photo + '"]') || {}).dataset.cut || '' : '';
    const named = cut && cut !== 'אני רוצה כזה';
    const full = core + (state.photo ? '. אני רוצה ' + (named ? cut + ', ' : '') + 'כמו בתמונה הזאת: ' + new URL('photos/cut-' + state.photo + '.jpg', location.href).href : '');
    links.forEach((a) => { a.href = D.wa + encodeURIComponent(full); });
    msg.textContent = core + (state.photo ? (named ? '. ' + cut : '') + ', כמו בתמונה' : '');
    if (state.photo) { thumb.src = 'photos/cut-' + state.photo + '.jpg'; msg.before(thumb); } else thumb.remove();
    $$('.price-rows .row').forEach((r) => { const on = !!state.service && r.dataset.service === state.service; r.classList.toggle('is-picked', on); const b = $('.pick', r); if (b) b.setAttribute('aria-pressed', on); });
    $$('.shot').forEach((li) => { const on = !!state.photo && Number(li.dataset.photo) === state.photo; li.classList.toggle('is-picked', on); const b = $('.shot__pick', li); if (b) b.setAttribute('aria-pressed', on); });
    $$('.day[data-k]').forEach((b) => b.setAttribute('aria-pressed', !!state.day && Number(b.dataset.k) === state.day.k));
    $$('.day[data-t]').forEach((b) => b.setAttribute('aria-pressed', state.time === b.dataset.t));
    show();
  }
  function show() {
    const up = !!(state.service || state.day || state.photo);
    bar.classList.toggle('is-up', up); bar.inert = !up;
    document.documentElement.classList.toggle('has-bar', up);
  }
  bar.hidden = false; bar.inert = true;
})();</script>`;

const page = (st) => `<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${st.fonts.map((f) => `<link rel="stylesheet" href="${f.replace(/&/g, '&amp;')}">`).join('\n')}
<link rel="stylesheet" href="css/${st.slug}/page.css">
<script>document.documentElement.classList.add('js');</script>
</head>
<body>
<a class="skip" href="#main">דילוג לתוכן</a>

<main id="main">
  <section class="hero${st.hero ? ' hero--photo' : ''}" aria-labelledby="name-h">${st.hero ? `
    <figure class="hero__photo" data-reveal="still"><img src="${st.hero.src}" width="${st.hero.width}" height="${st.hero.height}" alt="${esc(st.hero.alt)}" fetchpriority="high"></figure>` : ''}
    <div class="container hero__in">
      <h1 id="name-h" data-reveal="side">${or(shop.name, 'name', 'שם המספרה')}</h1>
      <p class="lead" data-lead data-reveal="side" style="--i:2">${esc(shop.line)}</p>
      <p class="hero__act" data-reveal="side" style="--i:4"><a class="btn" data-wa href="${waHref}"${waMark} target="_blank" rel="noopener">לקביעת תור בוואטסאפ</a> <span class="now" data-now hidden></span></p>
    </div>
  </section>

  <section class="prices" id="prices" aria-labelledby="prices-h">
    <div class="container prices__in">
      <h2 id="prices-h" data-reveal="side">שירותים ומחירים</h2>
      <dl class="rows price-rows" data-reveal="up">
${priceRows}
      </dl>
    </div>
  </section>

  <section class="gallery" id="gallery" aria-labelledby="gallery-h">
    <div class="container gallery__in">
      <h2 id="gallery-h" data-reveal="side">תספורות שעשינו</h2>
      <ul class="shots">
${shots}
      </ul>
    </div>
  </section>

  <section class="visit${st.backdrop ? ' visit--photo' : ''}" id="visit" aria-labelledby="visit-h">${st.backdrop ? `
    <figure class="visit__photo" data-reveal="still"><img src="${st.backdrop.src}" width="${st.backdrop.width}" height="${st.backdrop.height}" alt="" loading="lazy"></figure>` : ''}
    <div class="container visit__in">
      <h2 id="visit-h" data-reveal="side">שעות ומיקום</h2>
      <p class="visit__now" data-now-big data-reveal="side" style="--i:1" hidden></p>
      <div class="visit__hours" data-reveal="up">
        <h3>שעות פתיחה</h3>
        <dl class="rows hour-rows">
${hourRows}
        </dl>
      </div>
      <div class="visit__place" data-reveal="up" style="--i:2">
        <h3>כתובת</h3>
        <address>${or(shop.address, 'address', 'כתובת תתווסף')}</address>
        <p class="visit__links"><a class="link" href="${esc(mapsHref)}"${mapsMark} target="_blank" rel="noopener">פתיחה ב-Google Maps</a>${wazeHref ? ` <a class="link" href="${esc(wazeHref)}" target="_blank" rel="noopener">ניווט ב-Waze</a>` : ''}</p>
      </div>
    </div>
  </section>
</main>

<footer class="foot">
  <div class="container foot__in">
    <p class="foot__name" data-reveal="side">${or(shop.name, 'name-foot', 'שם המספרה')}</p>
    <dl class="foot__rows" data-reveal="up" style="--i:1">
      <div class="row"><dt>טלפון</dt><dd>${phoneCell}</dd></div>
      <div class="row"><dt>וואטסאפ</dt><dd><a data-wa href="${waHref}"${waMark} target="_blank" rel="noopener">שליחת הודעה</a></dd></div>
      <div class="row"><dt>אינסטגרם</dt><dd>${igCell}</dd></div>
    </dl>
  </div>
</footer>

<aside class="bar" data-bar aria-label="הודעת הוואטסאפ שלך" hidden>
  <div class="container bar__in">
    <p class="bar__msg" data-bar-msg aria-live="polite">${esc(waBase)}</p>
    <a class="btn bar__btn" data-wa href="${waHref}"${waMark} target="_blank" rel="noopener">שליחה<span class="bar__long"> בוואטסאפ</span></a>
  </div>
</aside>

${slotScript}
${builderScript}
</body>
</html>
`;

for (const st of styles) writeFileSync(new URL(st.file, import.meta.url), page(st));

writeFileSync(new URL('index.html', import.meta.url), page(styles.find((st) => st.file === chosen) || styles[0]));

console.log('wrote index.html (' + chosen + ') and', styles.map((s) => s.file).join(', '));
