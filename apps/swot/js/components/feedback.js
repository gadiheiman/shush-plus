/* feedback.js – משוב מהשטח במייל (16.12.2026).
   הדף בגיטהאב לא שומר נתונים, ושירותים חיצוניים חסומים במחשבי כללית – לכן כל משוב
   נפתח כמייל מוכן ב-Outlook (או באפליקציית המייל בטלפון) לכתובת של גד״י.
   שני סוגים:
     1. "לא מדויק?" ליד כל נקודה – הנושא כולל קוד מרפאה/יישוב, רבע וכותרת הנקודה.
     2. "הוספת ידע מקומי" לכל מרפאה/יישוב – תבנית קצרה למילוי.
   נושא קבוע שמתחיל ב-[SWOT] מאפשר לסנן ולטפל בכל הדיווחים יחד. */
window.Feedback = (() => {
  const TO = 'gadihe@clalit.org.il';   // לאן מגיעים הדיווחים
  const CC = '';                       // עותק נוסף (ריק = בלי)
  const SIDE = { S: 'חוזקה', W: 'חולשה', O: 'הזדמנות', T: 'איום' };

  /** מזהה המקום: קוד מרפאה, או שם יישוב */
  const where = obj => obj.code ? `${obj.code} ${obj.name || ''}`.trim() : `יישוב ${obj.town}`;

  /** כתובת mailto עם נושא וגוף מקודדים */
  function mailto(subject, body) {
    const q = [`subject=${encodeURIComponent(subject)}`, `body=${encodeURIComponent(body)}`];
    if (CC) q.unshift(`cc=${encodeURIComponent(CC)}`);
    return `mailto:${TO}?${q.join('&')}`;
  }

  /** קישור "לא מדויק?" לנקודה אחת */
  function pointLink(obj, side, p) {
    const subject = `[SWOT] ${where(obj)} | ${SIDE[side]} | ${p.h || p.t}`.slice(0, 180);
    const body = [
      `הנקודה כפי שמופיעה: ${p.t}`,
      '',
      'מה לא מדויק:',
      '',
      'מה נכון לדעתך (ואיך ידוע):',
      '',
      'שם ותפקיד:',
    ].join('\n');
    return `<a class="fb no-print" href="${Fmt.esc(mailto(subject, body))}">לא מדויק? לדווח</a>`;
  }

  /** כפתור "הוספת ידע מקומי" למרפאה או ליישוב */
  function localLink(obj) {
    const subject = `[SWOT] ${where(obj)} | ידע מקומי`;
    const body = [
      'סוג (חוזקה / חולשה / הזדמנות / איום):',
      '',
      'הנקודה (משפט אחד):',
      '',
      'איך ידוע / מקור:',
      '',
      'שם ותפקיד:',
    ].join('\n');
    return `<a class="swot-local" href="${Fmt.esc(mailto(subject, body))}">הוספת ידע מקומי</a>`;
  }

  /** סימון לנקודה שעודכנה בעקבות דיווח (שדה fb בנתונים) */
  const badge = p => p.fb ? `<span class="fb-done">עודכן בעקבות דיווח מהשטח${p.fb === true ? '' : ' · ' + Fmt.esc(p.fb)}</span>` : '';

  /** קישור "לא מדויק?" אחד לכל הדף (למשל מסך ראש בראש) – הנושא כולל את הדף, והגוף שואל איזו שורה */
  function pageLink(obj, title) {
    const subject = `[SWOT] ${where(obj)} | ${title}`.slice(0, 180);
    const body = ['איזו שורה לא מדויקת (העתיקו אותה):', '', 'מה נכון לדעתך (ואיך ידוע):', '', 'שם ותפקיד:'].join('\n');
    return `<a class="fb no-print" href="${Fmt.esc(mailto(subject, body))}">לא מדויק? לדווח</a>`;
  }

  return { pointLink, localLink, pageLink, badge };
})();
