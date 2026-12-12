/* filters.js – סינון ומיון של רשימת המרפאות לפי המסננים */
window.Filters = (() => {
  /** האם מרפאה עונה על טקסט החיפוש (שם, יישוב, כתובת, מנהל/ת) */
  function matchText(c, q) {
    if (!q) return true;
    const hay = [c.name, c.town, c.addr, c.manager, c.type].join(' ');
    return q.split(/\s+/).every(w => hay.includes(w));
  }
  /** ערך מתוך הזרימה של התקופה הנבחרת (מרפאה בלי נתונים יורדת לסוף) */
  const fv = (c, per, k) => (c.flow && c.flow[per] ? c.flow[per][k] : -1e9);
  const fb = (c, per) => (c.flow && c.flow[per] ? c.flow[per].b : 1e9);
  const SORTS = {
    balance: (a, b, s) => fb(a, s.per) - fb(b, s.per),
    balanceUp: (a, b, s) => fb(b, s.per) - fb(a, s.per),
    joined: (a, b, s) => fv(b, s.per, 'j') - fv(a, s.per, 'j'),
    left: (a, b, s) => fv(b, s.per, 'l') - fv(a, s.per, 'l'),
    survey: (a, b) => ((a.px[0] || [])[1] ?? 999) - ((b.px[0] || [])[1] ?? 999),
    insured: (a, b) => (b.insured ?? 0) - (a.insured ?? 0),
    name: (a, b) => a.name.localeCompare(b.name, 'he'),
  };
  /** מחזיר את רשימת המרפאות אחרי סינון ומיון */
  function apply(list, s) {
    return list
      .filter(c => matchText(c, s.q.trim()))
      .filter(c => !s.town || c.town === s.town)
      .filter(c => !s.manager || c.manager === s.manager)
      .filter(c => !s.type || c.type === s.type)
      .filter(c => PeriodBar.passes(c.flow && c.flow[s.per]))
      .sort((a, b) => (SORTS[s.sort] || SORTS.balance)(a, b, s));
  }
  return { apply };
})();
