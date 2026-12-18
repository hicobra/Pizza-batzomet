// Shared by the functions: the shop's hours, the clock in the shop's time zone, and where bookings are kept.
//
// A booking is one small private file per slot: slots/<date>/<HHMM>.json.
// A slot is claimed by creating its file, and creating a file that already exists fails,
// so two people can never hold the same time. On Vercel the files live in a private Blob store;
// anywhere else (a local test) they live in a .data folder beside the pages.

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const shop = require('./_shop.json');   // written by barber/build.mjs from the shop's details

const onVercel = !!process.env.VERCEL;
const pad = (n) => String(n).padStart(2, '0');
const hhmm = (m) => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

// today's date and the minutes since midnight, as the shop's wall clock reads them
function clock() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: shop.tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, now: Number(p.hour) * 60 + Number(p.minute) };
}
const utc = (date) => { const [y, m, d] = date.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const addDays = (date, k) => { const t = utc(date); t.setUTCDate(t.getUTCDate() + k); return t.toISOString().slice(0, 10); };
const weekday = (date) => utc(date).getUTCDay();
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(utc(s).getTime()) && utc(s).toISOString().slice(0, 10) === s;

// the times a date offers: every slot from opening to one slot before closing, within the booking window, and not already past
function offered(date) {
  const { date: today, now } = clock();
  if (!isDate(date) || date < today || date > addDays(today, shop.days - 1)) return [];
  const h = shop.hours[weekday(date)], out = [];
  if (!h) return out;
  for (let t = mins(h[0]); t + shop.slot <= mins(h[1]); t += shop.slot) if (date > today || t > now) out.push(hhmm(t));
  return out;
}

// minutes from now until an appointment, by the shop's clock
const until = (date, time) => { const c = clock(); return Math.round((utc(date) - utc(c.date)) / 864e5) * 1440 + mins(time) - c.now; };

const key = (date, time) => `slots/${date}/${time.replace(':', '')}.json`;
const unkey = (pathname) => { const m = /^slots\/(\d{4}-\d{2}-\d{2})\/(\d{2})(\d{2})\.json$/.exec(pathname); return m ? { date: m[1], time: m[2] + ':' + m[3] } : null; };

const dataDir = path.join(__dirname, '..', '.data');
const local = {
  async claim(date, time, booking) {
    const f = path.join(dataDir, key(date, time));
    fs.mkdirSync(path.dirname(f), { recursive: true });
    try { fs.writeFileSync(f, JSON.stringify(booking), { flag: 'wx' }); return true; } catch (e) { if (e.code === 'EEXIST') return false; throw e; }
  },
  async list() {
    const root = path.join(dataDir, 'slots'), out = [];
    if (!fs.existsSync(root)) return out;
    for (const d of fs.readdirSync(root)) for (const f of fs.readdirSync(path.join(root, d))) { const s = unkey(`slots/${d}/${f}`); if (s) out.push(s); }
    return out;
  },
  async read(date, time) { try { return JSON.parse(fs.readFileSync(path.join(dataDir, key(date, time)), 'utf8')); } catch { return null; } },
  async remove(date, time) { fs.rmSync(path.join(dataDir, key(date, time)), { force: true }); },
};

const blob = () => require('@vercel/blob');
const cloud = {
  async claim(date, time, booking) {
    const { put, head } = blob();
    try { await put(key(date, time), JSON.stringify(booking), { access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: false }); return true; }
    catch (e) {
      // the write is refused when the slot's file is already there: that is "taken", anything else is a real failure
      const there = await head(key(date, time)).then(() => true, () => false);
      if (there) return false;
      throw e;
    }
  },
  async list() {
    const { list } = blob(), out = [];
    let cursor;
    do {
      const page = await list({ prefix: 'slots/', cursor, limit: 1000 });
      for (const b of page.blobs) { const s = unkey(b.pathname); if (s) out.push(s); }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return out;
  },
  async read(date, time) {
    const { get } = blob();
    const r = await get(key(date, time), { access: 'private' }).catch(() => null);
    if (!r || r.statusCode !== 200) return null;
    try { return JSON.parse(await new Response(r.stream).text()); } catch { return null; }
  },
  async remove(date, time) { const { del } = blob(); await del(key(date, time)); },
};
const store = onVercel ? cloud : local;
// On Vercel the bookings need a Blob store connected to the project. Until there is one, the functions answer
// { demo: true } and the pages keep the bookings on the visitor's own phone, for showing only.
const hasStore = !onVercel || !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}
async function body(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  let raw = typeof req.body === 'string' ? req.body : Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
  if (!raw) raw = await new Promise((done) => { let s = ''; req.on('data', (c) => { s += c; if (s.length > 4000) req.destroy(); }); req.on('end', () => done(s)); req.on('error', () => done('')); });
  try { const v = JSON.parse(raw || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}

// the barber's code: set as BARBER_PIN on the Vercel project. A local test without one uses 1234.
function pinOk(req) {
  const want = process.env.BARBER_PIN || (onVercel ? '' : '1234');
  const got = String(req.headers['x-pin'] || '');
  if (!want || !got) return false;
  const a = crypto.createHash('sha256').update(want).digest(), b = crypto.createHash('sha256').update(got).digest();
  return crypto.timingSafeEqual(a, b);
}

module.exports = { shop, clock, addDays, weekday, isDate, offered, until, store, hasStore, send, body, pinOk, onVercel };
