// POST /api/book: take one slot. Body: { date, time, name, phone, service }, all of them needed.
// Answers 200 { ok, token }, where the token is what lets this customer cancel later (see cancel.js), 400 { error: which field }, 409 { error: 'taken' } when someone got there first.
const crypto = require('node:crypto');
const { shop, offered, store, hasStore, send, body } = require('./_lib');

const cleanName = (s) => String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim();
// an Israeli number as people type it: 050-123-4567, 0501234567, +972 50 123 4567
function cleanPhone(s) {
  let d = String(s || '').replace(/\D/g, '');
  if (d.startsWith('972')) d = '0' + d.slice(3);
  return /^0(5\d{8}|7\d{8}|[23489]\d{7})$/.test(d) ? d : '';
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  try {
    const b = await body(req);
    if (b.website) return send(res, 200, { ok: true });   // a field people never see: only a script fills it in
    const date = String(b.date || ''), time = String(b.time || ''), name = cleanName(b.name), phone = cleanPhone(b.phone), service = String(b.service || '');
    if (name.length < 2 || name.length > 40) return send(res, 400, { error: 'name' });
    if (!phone) return send(res, 400, { error: 'phone' });
    if (shop.services.length ? !shop.services.includes(service) : service) return send(res, 400, { error: 'service' });   // the service has to be named
    if (!offered(date).includes(time)) return send(res, 400, { error: 'slot' });
    if (!hasStore) return send(res, 503, { error: 'demo' });
    if ((await store.list()).length >= shop.max) return send(res, 503, { error: 'full' });
    const token = crypto.randomBytes(16).toString('hex');
    const booking = { id: crypto.randomUUID().slice(0, 8), date, time, service, name, phone, at: new Date().toISOString(), key: crypto.createHash('sha256').update(token).digest('hex') };
    if (!(await store.claim(date, time, booking))) return send(res, 409, { error: 'taken' });
    send(res, 200, { ok: true, date, time, service, token });
  } catch (e) {
    console.error('book', e);
    send(res, 500, { error: 'server' });
  }
};
