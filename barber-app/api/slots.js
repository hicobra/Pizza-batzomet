// GET /api/slots: which times are already taken, from today on. Dates and times only, never who booked them.
const { clock, store, hasStore, send } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method !== 'GET') return send(res, 405, { error: 'method' });
  try {
    const { date: today } = clock(), taken = {};
    if (!hasStore) return send(res, 200, { today, taken, demo: true });
    for (const s of await store.list()) if (s.date >= today) (taken[s.date] = taken[s.date] || []).push(s.time);
    send(res, 200, { today, taken });
  } catch (e) {
    console.error('slots', e);
    send(res, 500, { error: 'server' });
  }
};
