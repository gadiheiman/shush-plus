/* core.js — לוגיקה משותפת: סיווג כיסוי, חישובי סיכום ועזרי תצוגה */
(function () {
  const S = window.MAP_DATA.s;

  /** רמת הכיסוי של יישוב: clinic = יש מרפאה, some = רק נותן שירות, none = אין כלום */
  function tier(r) {
    if (r.cl && r.cl.length) return 'clinic';
    if (r.doc || r.in || r.nu || r.de || r.ur || (r.lb && r.lb.length)) return 'some';
    return 'none';
  }

  /** בריחה מתווים מיוחדים לפני הזרקה ל-HTML */
  function esc(s) {
    return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  /** סכום שדה על פני כל היישובים */
  function total(fn) { return S.reduce((a, r) => a + fn(r), 0); }

  /** ספירת רמות כיסוי עבור קבוצת יישובים */
  function tierCount(rows) {
    const c = { clinic: 0, some: 0, none: 0 };
    rows.forEach(r => c[tier(r)]++);
    return c;
  }

  /** מציאת יישוב לפי שם */
  function byName(n) { return S.find(r => r.n === n); }

  const TIER_LABEL = { clinic: 'יש מרפאה', some: 'נותן שירות בלבד', none: 'אין שירות רפואי' };
  const SUBS = ['חפר', 'שרון', 'שומרון', 'ללא מנהלת'];

  window.Core = { S, tier, esc, total, tierCount, byName, TIER_LABEL, SUBS, W: window.MAP_DATA.w };
})();
