/* model.js – חישובים על נתוני הקופה (FUND_MAP) ועל המחירים. בלי DOM. */
window.K = window.K || {};
K.model = (function () {
  const M = window.FUND_MAP;
  const byName = new Map(M.towns.map((t) => [t.n, t]));

  /** יישוב לפי שם */
  function town(n) { return byName.get(n) || null; }

  /** ספירת רמות נוכחות בקבוצת יישובים */
  function levels(towns) {
    return towns.reduce((a, t) => ((a[t.lvl] += 1), a), { center: 0, partial: 0, none: 0 });
  }

  /** מספרים מסכמים לכותרת הדף */
  function totals() {
    const l = levels(M.towns);
    return { towns: M.towns.length, ...l, centers: M.centers.length, urgent: M.urgent.length, services: M.services.length };
  }

  /** חלון המעבר הנוכחי והימים שנשארו להגשה */
  function window_(today) {
    const d = today || new Date();
    const iso = (x) => new Date(x + 'T23:59:59');
    const w = K.common.WINDOWS.find((x) => iso(x[1]) >= d) || K.common.WINDOWS[K.common.WINDOWS.length - 1];
    return { from: w[0], to: w[1], eff: w[2], days: Math.max(0, Math.ceil((iso(w[1]) - d) / 864e5)) };
  }

  /** תאריך ISO → 15.1.2027 */
  function dmy(iso) { const [y, m, dd] = iso.split('-').map(Number); return dd + '.' + m + '.' + y; }

  /** עלות חודשית בביטוח המשלים למשפחה. null אם אין לקופה תעריף לפי גיל */
  function cost(fund, tier, ages) {
    const r = window.PricingCalc.familyCost(fund, tier, ages);
    return r ? r.total : null;
  }

  /** חיסכון שנתי למשפחת ברירת המחדל ברובד העליון; לקופה בלי תעריף לפי גיל – לפי מחיר משפחה מביזפורטל */
  function familySaving() {
    const c = cost('clalit', 'top', K.common.FAMILY), f = cost(M.fund, 'top', K.common.FAMILY);
    if (f != null) return { year: (f - c) * 12, exact: true };
    const row = (window.PRICING.family4.top || []).find((x) => x[0].startsWith(M.name));
    const cl = window.PRICING.family4.top.find((x) => x[2]);
    return row ? { year: (row[1] - cl[1]) * 12, exact: false } : null;
  }

  return { M, town, levels, totals, window: window_, dmy, cost, familySaving };
})();
