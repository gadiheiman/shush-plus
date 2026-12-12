/* מצב משותף: המרפאה שנבחרה. נשמר בדפדפן של המשתמש בלבד. */
window.S = (function () {
  const KEY = 'shush-retention-clinic';
  const subs = [];
  let code = null;

  /** קריאה בטוחה מהאחסון המקומי */
  function load() {
    try { code = localStorage.getItem(KEY); } catch (e) { code = null; }
    if (code && !window.M.find(code)) code = null;
  }

  /** המרפאה הנוכחית (אובייקט) או null */
  function clinic() {
    return code ? window.M.find(code) : null;
  }

  /** בחירת מרפאה ועדכון כל המאזינים */
  function set(c) {
    code = c ? String(c.code) : null;
    try { code ? localStorage.setItem(KEY, code) : localStorage.removeItem(KEY); } catch (e) { /* אין אחסון – ממשיכים */ }
    subs.forEach((f) => f(clinic()));
  }

  /** הרשמה לשינוי מרפאה */
  function on(f) { subs.push(f); }

  return { load, clinic, set, on };
})();
