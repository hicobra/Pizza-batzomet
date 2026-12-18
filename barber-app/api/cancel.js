// POST /api/cancel: the customer gives the appointment back. Body: { date, time, token }.
// The token is the one /api/book handed out with that appointment, so only the phone that booked it can cancel it,
// and only while the appointment is still at least shop.cancelHours away.
// Answers 200 { ok }, 403 { error: 'token' }, 404 { error: 'gone' }, 409 { error: 'late' }.
const crypto = require('node:crypto');
const { shop, isDate, until, store, hasStore, send, body } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  try {
    const b = await body(req), date = String(b.date || ''), time = String(b.time || ''), token = String(b.token || '');
    if (!isDate(date) || !/^\d{2}:\d{2}$/.test(time)) return send(res, 400, { error: 'slot' });
    if (!hasStore) return send(res, 503, { error: 'demo' });
    const kept = await store.read(date, time);
    if (!kept) return send(res, 404, { error: 'gone' });
    const want = Buffer.from(String(kept.key || ''), 'hex'), got = crypto.createHash('sha256').update(token).digest();
    if (!token || want.length !== got.length || !crypto.timingSafeEqual(want, got)) return send(res, 403, { error: 'token' });
    if (until(date, time) < shop.cancelHours * 60) return send(res, 409, { error: 'late' });
    await store.remove(date, time);
    send(res, 200, { ok: true });
  } catch (e) {
    console.error('cancel', e);
    send(res, 500, { error: 'server' });
  }
};
