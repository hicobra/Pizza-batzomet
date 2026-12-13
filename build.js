#!/usr/bin/env node
/* בונה אתר לחנות נוספת מאותו קוד:
     node build.js <shop>
   מעתיק את קבצי האתר ל-dist/ ומניח מעליהם את shops/<shop>/ (config.js, לוגו ותמונות).
   האתר שבשורש המאגר לא משתנה. */
const fs = require('fs'), path = require('path'), vm = require('vm');

const shop = process.argv[2];
const ROOT = __dirname, SRC = path.join(ROOT, 'shops', String(shop)), OUT = path.join(ROOT, 'dist');
if (!shop || !/^[a-z0-9-]+$/.test(shop) || !fs.existsSync(path.join(SRC, 'config.js'))) {
  console.error('usage: node build.js <shop>   (צריך להיות shops/<shop>/config.js)');
  process.exit(1);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
for (const f of fs.readdirSync(ROOT)) {
  if (/\.(html|css|js)$/.test(f) && f !== 'build.js') fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
}
fs.cpSync(path.join(ROOT, 'assets'), path.join(OUT, 'assets'), { recursive: true });
fs.cpSync(SRC, OUT, { recursive: true });

// שם החנות והתיאור בכותרות ה-HTML (מה שרואים בלשונית ובתצוגה המקדימה של קישור)
const ctx = {};
vm.runInNewContext(fs.readFileSync(path.join(SRC, 'config.js'), 'utf8') + '\n;this.CONFIG = CONFIG;', ctx);
const sh = ctx.CONFIG.shop;
const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const desc = sh.description || `${sh.name} – הזמנה אונליין (דמו).`;
for (const f of fs.readdirSync(OUT).filter(x => x.endsWith('.html'))) {
  const p = path.join(OUT, f);
  let html = fs.readFileSync(p, 'utf8');
  html = html.replace(/<meta name="claude:search"[^>]*>\n?\s*/, '');
  html = html.replace(/(<meta name="description" content=")[^"]*(">)/, (m, a, b) => a + attr(desc) + b);
  html = html.split('פיצה בצומת').join(attr(sh.name));
  if (f === 'index.html') {
    html = html.replace('</title>', `</title>\n  <meta property="og:title" content="${attr(sh.name)} – הזמנה אונליין">\n  <meta property="og:description" content="${attr(desc)}">\n  <meta property="og:type" content="website">`);
  }
  fs.writeFileSync(p, html);
}
console.log(`dist/ מוכן: ${sh.name}`);
