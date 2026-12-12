/* hours.js – קריאת שעות פעילות בפורמט האחיד ("א' 08:00-12:30, 16:00-19:00 | ב'-ה' 08:00-15:00 | ש' סגור")
   ותשובות פשוטות: פתוח עכשיו? פתוח בערב? בשישי? בשבת? */
window.K = window.K || {};
K.hours = (function () {
  const DAYS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];

  /** מפה: יום (0-6) → רשימת טווחים בדקות [[מ, עד], ...] */
  function parse(text) {
    const out = DAYS.map(() => []);
    String(text || '').split('|').forEach((part) => {
      const m = part.trim().match(/^([א-ת'\s,\-]+?)\s+(\d.*|סגור)$/);
      if (!m) return;
      const days = [];
      m[1].split(',').forEach((seg) => {
        const [a, b] = seg.replace(/'/g, '').trim().split('-').map((x) => DAYS.indexOf(x.trim()));
        if (a < 0) return;
        for (let i = a; i <= (b >= 0 ? b : a); i++) days.push(i);
      });
      const ranges = m[2] === 'סגור' ? [] : (m[2].match(/\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}/g) || []).map((r) => {
        const [f, t] = r.split('-').map((x) => { const [h, mm] = x.trim().split(':').map(Number); return h * 60 + mm; });
        return [f, t <= f ? t + 1440 : t]; // עד חצות ואחריה
      });
      days.forEach((d) => { out[d] = out[d].concat(ranges); });
    });
    return out;
  }

  /** האם יש שעות בכלל */
  function known(h) { return h.some((d) => d.length); }

  /** פתוח עכשיו? (true / false / null אם השעות לא ידועות) */
  function openNow(h, now) {
    if (!known(h)) return null;
    const d = now || new Date(), day = d.getDay(), min = d.getHours() * 60 + d.getMinutes();
    const prev = (day + 6) % 7;
    return h[day].some(([f, t]) => min >= f && min < t) || h[prev].some(([f, t]) => t > 1440 && min + 1440 < t);
  }

  /** כמה ימים בשבוע פתוח אחרי 16:00 */
  function evenings(h) { return h.slice(0, 5).filter((d) => d.some(([, t]) => t > 16 * 60 + 30)).length; }

  /** תקציר לכרטיס */
  function summary(text) {
    const h = parse(text);
    return { known: known(h), open: openNow(h), eve: evenings(h), fri: h[5].length > 0, sat: h[6].length > 0, h };
  }

  return { parse, summary, openNow, DAYS };
})();
