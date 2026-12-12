// מודל נתונים: אינדקסים לפי ישוב וחישובי כיסוי
window.LM = window.LM || {};

LM.model = (function () {
  const D = window.LEUMIT;
  const DAYS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];

  /** קיבוץ מערך לפי מפתח */
  function groupBy(arr, keyFn) {
    const m = new Map();
    arr.forEach((x) => { const k = keyFn(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); });
    return m;
  }

  const byCity = {
    centers: groupBy(D.centers, (c) => c.c),
    urgent: groupBy(D.urgent, (u) => u.c),
    pharm: groupBy(D.pharmacies.map(([c, n, inC]) => ({ c, n, inC: !!inC })), (p) => p.c),
    outer: groupBy(D.outer, (o) => o.c)
  };
  const doctorSet = new Set(D.doctorCities);

  /** פירוק מחרוזת שעות "א:08:00-12:00+16:00-19:00 ..." למפה יום→טווחים (תומך "א-ה:") */
  function parseHours(str) {
    const out = Object.fromEntries(DAYS.map((d) => [d, []]));
    str.split(' ').forEach((tok) => {
      const m = tok.match(/^([א-ת](?:-[א-ת])?):(.+)$/);
      if (!m) return;
      const [a, b] = m[1].split('-');
      const from = DAYS.indexOf(a), to = b ? DAYS.indexOf(b) : from;
      const ranges = m[2] === '-' ? [] : m[2].split('+');
      for (let i = from; i <= to; i++) out[DAYS[i]] = ranges;
    });
    return out;
  }

  /** שורת כיסוי לכל אחד מ-183 הישובים */
  const rows = D.localities.map((l) => {
    const c = byCity.centers.get(l.name) || [];
    const u = byCity.urgent.get(l.name) || [];
    const p = byCity.pharm.get(l.name) || [];
    const o = byCity.outer.get(l.name) || [];
    const doc = doctorSet.has(l.name);
    let level = 'none';
    if (c.length) level = 'center';
    else if (p.length || o.length || u.length || doc) level = 'partial';
    const dr = (D.doctors || {})[l.name] || null;
    return { name: l.name, sub: l.sub || 'ללא מנהלת', centers: c, urgent: u, pharm: p, outer: o, doc, dr, level };
  });

  /** מדדים מסכמים לכותרת */
  function totals() {
    const withCenter = rows.filter((r) => r.level === 'center').length;
    return {
      localities: rows.length,
      centers: D.centers.length,
      withCenter,
      anyPresence: rows.filter((r) => r.level !== 'none').length,
      urgent: D.urgent.length,
      urgentCities: byCity.urgent.size,
      pharm: D.pharmacies.length,
      pharmIn: D.pharmacies.filter((p) => p[2]).length,
      outer: D.outer.length,
      outerCities: byCity.outer.size,
      doctors: D.centers.reduce((a, c) => a + c.drT, 0),
      workshops: D.workshops.list.length
    };
  }

  /** אינדקס שירותי חוץ: תחום → רשימת ישובים עם מספר ספקים */
  function serviceIndex() {
    const m = new Map();
    D.outer.forEach((o) => o.f.forEach((f) => {
      if (!m.has(f)) m.set(f, new Map());
      const cm = m.get(f); cm.set(o.c, (cm.get(o.c) || 0) + 1);
    }));
    return [...m.entries()]
      .map(([f, cm]) => ({ f, total: [...cm.values()].reduce((a, b) => a + b, 0), cities: [...cm.entries()].sort((a, b) => b[1] - a[1]) }))
      .sort((a, b) => b.total - a.total);
  }

  return { DAYS, rows, byCity, parseHours, totals, serviceIndex, data: D };
})();
