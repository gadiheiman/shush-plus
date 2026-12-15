/* fundsSync.js – מיישר את כל הספירות באפליקציה למקור אחד: data/fundsMap.js.
   towns.js נבנה בזמנו מכמה מיפויים עם הגדרות שונות (למשל טיפות חלב שנספרו כמרפאות מאוחדת,
   או בתי מרקחת בהסדר שנספרו כבתי מרקחת של כללית). הקובץ הזה דורס את השדות האלה בכל יישוב,
   ומחשב מחדש את מספרי המחוז ב-FACTS.district, כך שכל המסכים מציגים אותם מספרים.
   נטען אחרי fundsCompare.js ולפני המסכים. */
(function () {
  if (!window.FUNDS_MAP || !window.TOWNS || !window.FundsCompare) return;
  const FC = window.FundsCompare;

  /** מוקד לנשים בלבד לא נחשב מוקד כללי */
  const general = (items) => items.filter((i) => !/נשים בלבד/.test(i[0]));
  const own = (items) => items.filter((i) => i[2] === 1).length;

  /** הספירות של קופה אחת ביישוב */
  function counts(town, f) {
    const urg = general(FC.list(town, f, 'urg')), ph = FC.list(town, f, 'ph');
    return {
      c: FC.list(town, f, 'clin').length,       // מרפאות / מרכזים של הקופה
      ph: own(ph), phAll: ph.length,             // בתי מרקחת של הקופה / כולל בהסדר
      u: urg.length, uOwn: own(urg),             // מוקדים (כולל בהסדר) / של הקופה
      uo: urg.map((i) => (i[2] === 1 ? 'של הקופה' : 'בהסדר')),
      tl: FC.list(town, f, 'tl').length, wom: FC.list(town, f, 'wom').length
    };
  }

  /** מעדכן את שדות היישוב בלי למחוק שדות אחרים (רופאים, מעבדות, זמני המתנה) */
  function syncTown(t) {
    const m = counts(t.n, 'mac'), e = counts(t.n, 'meu'), l = counts(t.n, 'leu'), c = counts(t.n, 'cl');
    t.mac = Object.assign(t.mac || {}, { c: m.c, ph: m.phAll, phOwn: m.ph, u: m.u, uo: m.u ? m.uo : null });
    t.meu = Object.assign(t.meu || {}, { c: e.c, ph: e.ph, phAll: e.phAll, u: e.u });
    t.leuC = Object.assign(t.leuC || {}, { c: l.c, ph: l.ph, phAll: l.phAll, u: l.u });
    t.cl = Object.assign(t.cl || {}, { prim: c.c, ph: c.ph, phAll: c.phAll, u: c.uOwn, uAny: c.u, tl: c.tl, wom: c.wom });
    t.gaps = FC.gaps(t.n);
  }

  /** מספרי המחוז – מחושבים מאותם נתונים */
  function syncDistrict() {
    const T = window.TOWNS, D = window.FACTS && FACTS.district;
    if (!D) return;
    const n = T.length;
    const macTowns = T.filter((t) => t.mac.c > 0).length;
    const meuTowns = T.filter((t) => t.meu.c > 0).length;
    const leuTowns = T.filter((t) => t.leuC.c > 0).length;
    const noMacNoMeu = T.filter((t) => !t.mac.c && !t.meu.c).length;
    D.towns = n;
    D.mac.centers = macTowns;
    D.mac.urgentTowns = T.filter((t) => t.mac.u > 0).length;
    D.meu.clinics = meuTowns;
    D.meu.urgentTowns = T.filter((t) => t.meu.u > 0).length;
    D.meu.line = `למאוחדת יש מרפאה רק ב-${meuTowns} מתוך ${n} יישובי המחוז.`;
    D.leu.noCenter = n - leuTowns;
    D.leu.line = `ב-${n - leuTowns} מתוך ${n} יישובים במחוז אין מרכז רפואי של לאומית.`;
    D.both.noMacNoMeu = noMacNoMeu;
    D.both.line = `ב-${noMacNoMeu} יישובים אין מרפאה לא של מכבי ולא של מאוחדת.`;
  }

  window.TOWNS.forEach(syncTown);
  syncDistrict();
  window.FundsSync = { counts };
})();
