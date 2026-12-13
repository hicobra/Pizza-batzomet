/* פיצה בצומת — מאגר הזמנות (דמו).
 * מימוש מקומי: localStorage + BroadcastChannel, כך שאתר הלקוח ומסך העובדים
 * באותו דפדפן רואים את אותן הזמנות בזמן אמת.
 * כדי לעבור לשרת אמיתי (Supabase וכד') מחליפים רק את הקובץ הזה ושומרים על אותו API:
 *   OrderStore.list() / get(id) / add(order) / update(id, patch) / clear()
 *   OrderStore.settings() / setSettings(patch)
 *   OrderStore.overrides() / setOverrides(o) / applyOverrides(CONFIG) / base()  (מסך ניהול: מחירים, אזל, משלוחים, מבצע)
 *   OrderStore.subscribe(fn)  -> fn נקרא בכל שינוי ('orders' | 'settings' | 'overrides')
 */
(function () {
  'use strict';
  const KEY = 'pizza-demo-orders', SKEY = 'pizza-demo-settings', OKEY = 'pizza-demo-overrides', CH = 'pizza-demo-orders';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* אין אחסון */ } };
  const subs = new Set();
  let bc = null;
  try { bc = new BroadcastChannel(CH); } catch (e) { /* לא נתמך */ }
  const notify = (kind) => { subs.forEach(fn => { try { fn(kind); } catch (e) { /* ignore */ } }); };
  const broadcast = (kind) => { if (bc) { try { bc.postMessage({ kind }); } catch (e) { /* ignore */ } } };
  if (bc) bc.onmessage = e => notify(e.data && e.data.kind);
  // גיבוי: אירוע storage (עובד בין טאבים גם בלי BroadcastChannel)
  window.addEventListener('storage', e => { if (e.key === KEY) notify('orders'); if (e.key === SKEY) notify('settings'); if (e.key === OKEY) notify('overrides'); });

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const DEFAULTS = { seq: 1000, paused: false, soundOn: true };
  let BASE = null;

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

    /* ---- שינויים של בעל העסק (מסך ניהול) ----
       מבנה: { items: { "cat/item": { price|personal|family|single, soldOut } }, towns: { "שם יישוב": { fee, min, freeOver } }, deal: { price, enabled } }
       applyOverrides(CONFIG) משחזר קודם את ערכי הבסיס ואז מחיל את השינויים, כך שאפשר לקרוא לו שוב ושוב. */
    overrides() { const o = read(OKEY, {}); return { items: o.items || {}, towns: o.towns || {}, deal: o.deal || {} }; },
    setOverrides(o) { write(OKEY, o); notify('overrides'); broadcast('overrides'); return o; },
    base() { return BASE; },
    applyOverrides(cfg) {
      if (!BASE) BASE = JSON.parse(JSON.stringify({ menu: cfg.menu, deliveryAreas: cfg.deliveryAreas, deal: cfg.deal }));
      const o = this.overrides(), FIELDS = ['price', 'personal', 'family', 'single'];
      cfg.menu.forEach((c, ci) => c.items.forEach((it, ii) => {
        const b = BASE.menu[ci].items[ii], ov = o.items[`${c.id}/${it.id}`] || {};
        FIELDS.forEach(f => { if (b[f] != null) it[f] = typeof ov[f] === 'number' ? ov[f] : b[f]; });
        it.soldOut = !!ov.soldOut;
      }));
      cfg.deliveryAreas.forEach((t, i) => {
        const b = BASE.deliveryAreas[i], ov = o.towns[t.town] || {};
        t.fee = typeof ov.fee === 'number' ? ov.fee : b.fee;
        t.min = typeof ov.min === 'number' ? ov.min : b.min;
        t.freeOver = 'freeOver' in ov ? ov.freeOver : b.freeOver;
      });
      if (cfg.deal) {
        cfg.deal.price = typeof o.deal.price === 'number' ? o.deal.price : BASE.deal.price;
        cfg.deal.enabled = typeof o.deal.enabled === 'boolean' ? o.deal.enabled : BASE.deal.enabled;
      }
      return cfg;
    },
  };
  window.OrderStore = api;
})();
