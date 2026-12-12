/* מצב משותף: המרפאה שנבחרה.
   לא נשמר בדפדפן: כל כניסה לקישור נפתחת בלי מרפאה (כדי שלא "ננחת" על מרפאה שמישהו בחר קודם).
   המרפאה נשמרת רק בכתובת (#clinic?c=קוד), כך שאפשר לשלוח קישור למרפאה מסוימת. */
window.S = (function () {
  const OLD_KEY = 'shush-retention-clinic';
  const subs = [];
  let code = null;

  /** קוד מרפאה מתוך הכתובת, אם יש */
  function fromUrl() {
    const m = decodeURIComponent(location.hash).match(/[?&]c=(\d+)/);
    return m ? m[1] : null;
  }

  /** טעינה: רק מהכתובת. מוחק את הבחירה הישנה שנשמרה בדפדפן */
  function load() {
    try { localStorage.removeItem(OLD_KEY); } catch (e) { /* אין אחסון */ }
    code = fromUrl();
    if (code && !window.M.find(code)) code = null;
  }

  /** המרפאה הנוכחית (אובייקט) או null */
  function clinic() {
    return code ? window.M.find(code) : null;
  }

  /** מעדכן את הכתובת בלי לטעון מחדש */
  function writeUrl() {
    const tab = location.hash.slice(1).split('?')[0] || 'clinic';
    history.replaceState(null, '', '#' + tab + (code ? '?c=' + code : ''));
  }

  /** בחירת מרפאה ועדכון כל המאזינים */
  function set(c) {
    code = c ? String(c.code) : null;
    writeUrl();
    subs.forEach((f) => f(clinic()));
  }

  /** הרשמה לשינוי מרפאה */
  function on(f) { subs.push(f); }

  return { load, clinic, set, on, writeUrl };
})();
