// The barber's side, behind the code sent as the x-pin header.
// GET  /api/admin                      the bookings from today on, in order
// POST /api/admin { date, time }       cancels that booking and frees the slot
const { clock, addDays, isDate, store, hasStore, send, body, pinOk } = require('./_lib');

module.exports = async (req, res) => {
  if (!pinOk(req)) { await new Promise((r) => setTimeout(r, 600)); return send(res, 401, { error: 'pin' }); }
  try {
    const { date: today } = clock();
    if (!hasStore) return send(res, 200, { today, bookings: [], demo: true });
    if (req.method === 'GET') {
      const all = await store.list();
      // tidy up: bookings from before yesterday are no use to anyone
      await Promise.all(all.filter((s) => s.date < addDays(today, -1)).map((s) => store.remove(s.date, s.time).catch(() => {})));
      const upcoming = all.filter((s) => s.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
      const bookings = (await Promise.all(upcoming.map((s) => store.read(s.date, s.time)))).filter(Boolean)
        .map((b) => ({ date: b.date, time: b.time, name: b.name, phone: b.phone, service: b.service || '' }));
      return send(res, 200, { today, bookings });
    }
    if (req.method === 'POST') {
      const b = await body(req), date = String(b.date || ''), time = String(b.time || '');
      if (!isDate(date) || !/^\d{2}:\d{2}$/.test(time)) return send(res, 400, { error: 'slot' });
      await store.remove(date, time);
      return send(res, 200, { ok: true });
    }
    send(res, 405, { error: 'method' });
  } catch (e) {
    console.error('admin', e);
    send(res, 500, { error: 'server' });
  }
};
