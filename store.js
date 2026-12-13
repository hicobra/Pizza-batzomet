/* פיצה בצומת — מאגר הזמנות (דמו).
 * מימוש מקומי: localStorage + BroadcastChannel, כך שאתר הלקוח ומסך העובדים
 * באותו דפדפן רואים את אותן הזמנות בזמן אמת.
 * כדי לעבור לשרת אמיתי (Supabase וכד') מחליפים רק את הקובץ הזה ושומרים על אותו API:
 *   OrderStore.list() / get(id) / add(order) / update(id, patch) / clear()
 *   OrderStore.settings() / setSettings(patch)
 *   OrderStore.subscribe(fn)  -> fn נקרא בכל שינוי (הזמנות או הגדרות)
 */
(function () {
  'use strict';
  const KEY = 'pizza-demo-orders', SKEY = 'pizza-demo-settings', CH = 'pizza-demo-orders';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* אין אחסון */ } };
  const subs = new Set();
  let bc = null;
  try { bc = new BroadcastChannel(CH); } catch (e) { /* לא נתמך */ }
  const notify = (kind) => { subs.forEach(fn => { try { fn(kind); } catch (e) { /* ignore */ } }); };
  const broadcast = (kind) => { if (bc) { try { bc.postMessage({ kind }); } catch (e) { /* ignore */ } } };
  if (bc) bc.onmessage = e => notify(e.data && e.data.kind);
  // גיבוי: אירוע storage (עובד בין טאבים גם בלי BroadcastChannel)
  window.addEventListener('storage', e => { if (e.key === KEY) notify('orders'); if (e.key === SKEY) notify('settings'); });

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const DEFAULTS = { seq: 1000, paused: false, soundOn: true };

  const api = {
    list() { return read(KEY, []); },
    get(id) { return this.list().find(o => o.id === id) || null; },
    add(order) {
      const s = this.settings(); s.seq = (s.seq || 1000) + 1; write(SKEY, s);
      const now = Date.now();
      const o = Object.assign({ id: uid(), no: s.seq, createdAt: now, status: 'new', history: [{ status: 'new', at: now }] }, order);
      const all = this.list(); all.push(o); write(KEY, all);
      notify('orders'); broadcast('orders');
      return o;
    },
    update(id, patch) {
      const all = this.list(); const o = all.find(x => x.id === id); if (!o) return null;
      if (patch.status && patch.status !== o.status) (o.history = o.history || []).push({ status: patch.status, at: Date.now() });
      Object.assign(o, patch); write(KEY, all);
      notify('orders'); broadcast('orders');
      return o;
    },
    clear() { write(KEY, []); notify('orders'); broadcast('orders'); },
    settings() { return Object.assign({}, DEFAULTS, read(SKEY, {})); },
    setSettings(patch) { const s = Object.assign(this.settings(), patch); write(SKEY, s); notify('settings'); broadcast('settings'); return s; },
    subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
  };
  window.OrderStore = api;
})();
