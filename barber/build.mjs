// Writes style-1.html, style-2.html, style-3.html and index.html.
// Fill in the shop's details below, then run:  node build.mjs
// Anything left empty shows on the page as a dashed "to be added" placeholder.
// The details below are SAMPLE values for the demo, not a real shop: replace them all.
// whatsapp is left empty on purpose, so the button opens WhatsApp without messaging a stranger.

import { writeFileSync } from 'node:fs';

const shop = {
  name: 'מספרת הפינה',          // the barber shop's name
  line: 'תספורת, סידור זקן ותספורת ילדים. את התור קובעים בוואטסאפ.',
  whatsapp: '',      // digits only, with country code and no plus sign: 972501234567
  phone: '050-000-0000',         // as it should read on the page: 050-123-4567
  instagram: 'hapina.barber.demo',     // the handle, without @
  address: 'רחוב הרצל 12, ירושלים',       // street and number, town
  prices: [          // price in shekels, digits only
    ['תספורת', '70'],
    ['סידור זקן', '40'],
    ['תספורת וזקן', '100'],
    ['תספורת ילדים', '50'],
  ],
  hours: [           // write a range as "09:00 עד 19:00", or "סגור"
    ['ראשון עד חמישי', '09:00 עד 20:00'],
    ['שישי וערבי חג', '08:00 עד 14:00'],
    ['שבת', 'סגור'],
  ],
};

// The six gallery photos live in photos/cut-1.jpg to cut-6.jpg (4:5, 800 x 1000).
// The ones there now are SAMPLE photos from Wikimedia Commons, see photos/CREDITS.txt.
// When the barber sends his own, replace the files, describe each in alts, and set credit to ''.
const gallery = {
  alts: [
    'פייד בינוני עם קו מצח חד, מבט מהצד',
    'פייד נמוך בצדדים ושיער קצר למעלה, מבט מאחור',
    'תספורת קצרה עם פייד, מבט מהצד',
    'פייד בינוני ושיער גלי קצר, מבט מהצד',
    'תספורת קצרה עם פייד בעורף, מבט מאחור',
    'פייד גבוה, מבט מלפנים',
  ],
  credit: 'תצלומי הגלריה הם תמונות לדוגמה מוויקישיתוף: <a href="https://commons.wikimedia.org/wiki/File:Mid-fade_04.jpg" target="_blank" rel="noopener">Classic Barbers</a> (CC0) ו-<a href="https://commons.wikimedia.org/wiki/File:Fade_Hair_Cut.jpg" target="_blank" rel="noopener">Truth678</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/deed.he" target="_blank" rel="noopener">CC BY-SA 4.0</a>, התמונה נחתכה).',
};

const styles = [
  {
    file: 'style-1.html', slug: 'atelier', theme: 'Atelier',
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

const waText = encodeURIComponent('היי, אשמח לקבוע תור');
const waHref = `https://wa.me/${shop.whatsapp.replace(/\D/g, '')}?text=${waText}`;
const mapsHref = shop.address
  ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([shop.name, shop.address].filter(Boolean).join(', '))}`
  : 'https://www.google.com/maps';
const waMark = shop.whatsapp ? '' : ' data-fill="whatsapp"';
const mapsMark = shop.address ? '' : ' data-fill="maps"';
const title = shop.name ? `${shop.name}, קביעת תור בוואטסאפ` : 'מספרה, קביעת תור בוואטסאפ';
const description = `${shop.name || 'מספרה'}${shop.address ? ` ב${shop.address}` : ''}: מחירים, שעות פתיחה, כתובת וקביעת תור בוואטסאפ.`;

const priceRows = shop.prices.map(([what, price], i) =>
  `        <div class="row" data-reveal="side" style="--i:${i + 1}"><dt>${esc(what)}</dt><dd class="num">${price ? `${esc(price)}&nbsp;₪` : fill(`price-${i + 1}`, 'מחיר יתווסף')}</dd></div>`).join('\n');
const hourRows = shop.hours.map(([days, when], i) =>
  `          <div class="row" data-reveal="side" style="--i:${i + 1}"><dt>${esc(days)}</dt><dd class="num">${or(when, `hours-${i + 1}`, 'שעות יתווספו')}</dd></div>`).join('\n');
const shots = [1, 2, 3, 4, 5, 6].map((n) => {
  const alt = gallery.alts[n - 1] || `תספורת, תמונה ${n}`;
  return `        <li class="shot" data-reveal="up" style="--i:${(n - 1) % 3}"><figure data-slot="cut-${n}" data-alt="${esc(alt)}"><img src="photos/cut-${n}.jpg" width="800" height="1000" alt="${esc(alt)}" loading="lazy"></figure></li>`;
}).join('\n');
const creditLine = gallery.credit ? `\n    <p class="foot__credits" data-credits>${gallery.credit}</p>` : '';

const phoneCell = shop.phone ? `<a href="tel:${shop.phone.replace(/[^\d+]/g, '')}" dir="ltr">${esc(shop.phone)}</a>` : fill('phone', 'מספר יתווסף');
const igHandle = shop.instagram.replace(/^@/, '');
const igCell = igHandle ? `<a href="https://www.instagram.com/${encodeURIComponent(igHandle)}/" target="_blank" rel="noopener" dir="ltr">@${esc(igHandle)}</a>` : fill('instagram', 'שם משתמש יתווסף');

const slotScript = `<script>window.hallmarkSlots = (m) => { for (const [k, v] of Object.entries(m)) { const s = document.querySelector(\`[data-slot="\${k}"]\`); if (!s) continue; const im = new Image(); im.src = typeof v === 'string' ? v : v.src; im.alt = (typeof v === 'object' && v.alt) || s.dataset.alt || ''; s.querySelectorAll(':scope > img').forEach((o) => o.remove()); s.prepend(im); } };
document.querySelectorAll('[data-slot] img').forEach((i) => { if (i.complete && !i.naturalWidth) i.remove(); else i.addEventListener('error', () => i.remove(), { once: true }); });
(() => { const els = document.querySelectorAll('[data-reveal]'); if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('is-in')); return; } const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: 0.12 }); els.forEach((e) => io.observe(e)); })();</script>`;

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
  <section class="hero" aria-labelledby="name-h">
    <div class="container hero__in">
      <h1 id="name-h" data-reveal="side">${or(shop.name, 'name', 'שם המספרה')}</h1>
      <p class="lead" data-reveal="side" style="--i:2">${esc(shop.line)}</p>
      <p class="hero__act" data-reveal="side" style="--i:4"><a class="btn" href="${waHref}"${waMark} target="_blank" rel="noopener">לקביעת תור בוואטסאפ</a></p>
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

  <section class="visit" id="visit" aria-labelledby="visit-h">
    <div class="container visit__in">
      <h2 id="visit-h" data-reveal="side">שעות ומיקום</h2>
      <div class="visit__hours" data-reveal="up">
        <h3>שעות פתיחה</h3>
        <dl class="rows hour-rows">
${hourRows}
        </dl>
      </div>
      <div class="visit__place" data-reveal="up" style="--i:2">
        <h3>כתובת</h3>
        <address>${or(shop.address, 'address', 'כתובת תתווסף')}</address>
        <p><a class="link" href="${esc(mapsHref)}"${mapsMark} target="_blank" rel="noopener">פתיחה ב-Google Maps</a></p>
      </div>
    </div>
  </section>
</main>

<footer class="foot">
  <div class="container foot__in">
    <p class="foot__name" data-reveal="side">${or(shop.name, 'name-foot', 'שם המספרה')}</p>
    <dl class="foot__rows" data-reveal="up" style="--i:1">
      <div class="row"><dt>טלפון</dt><dd>${phoneCell}</dd></div>
      <div class="row"><dt>וואטסאפ</dt><dd><a href="${waHref}"${waMark} target="_blank" rel="noopener">שליחת הודעה</a></dd></div>
      <div class="row"><dt>אינסטגרם</dt><dd>${igCell}</dd></div>
    </dl>${creditLine}
  </div>
</footer>

${slotScript}
</body>
</html>
`;

for (const st of styles) writeFileSync(new URL(st.file, import.meta.url), page(st));

writeFileSync(new URL('index.html', import.meta.url), `<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(shop.name || 'אתר המספרה')}: שלוש אפשרויות עיצוב</title>
<style>
  body { margin: 0; padding: 2rem 1.25rem; font: 1.125rem/1.6 system-ui, sans-serif; color: CanvasText; background: Canvas; }
  main { max-width: 34rem; margin-inline: auto; }
  h1 { font-size: 1.5rem; line-height: 1.3; margin: 0 0 0.5rem; }
  ol { padding: 0; margin: 2rem 0 0; list-style: none; }
  li { padding-block: 1rem; border-top: 1px solid GrayText; }
  a { font-weight: 700; color: LinkText; }
  small { display: block; font-size: 1rem; }
</style>
</head>
<body>
<main>
  <h1>${esc(shop.name || 'אתר המספרה')}: שלוש אפשרויות עיצוב</h1>
  <p>אותו עמוד בדיוק, בשלושה סגנונות. פותחים כל אחד בטלפון ובוחרים.</p>
  <ol>
${styles.map((st, i) => `    <li><a href="${st.file}">אפשרות ${i + 1}: ${st.theme}</a><small>${st.about}</small></li>`).join('\n')}
  </ol>
</main>
</body>
</html>
`);

console.log('wrote', styles.map((s) => s.file).join(', '), 'and index.html');
