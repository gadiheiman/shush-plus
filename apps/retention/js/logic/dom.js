/* כלי עזר קטנים ל-DOM ולעיצוב מספרים */
window.U = (function () {
  /** בריחה מתווים מיוחדים לפני הכנסה ל-HTML */
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  /** מספר עם סימן (+5 / -12) */
  function signed(n) {
    if (n == null) return '–';
    return (n > 0 ? '+' : '') + Number(n).toLocaleString('he-IL');
  }

  /** מספר רגיל עם מפרידי אלפים */
  function num(n) {
    return n == null ? '–' : Number(n).toLocaleString('he-IL');
  }

  /** מחלקת צבע לפי סימן */
  function tone(n) {
    return n < 0 ? 'neg' : n > 0 ? 'pos' : '';
  }

  /** תווית חודש קצרה מתוך '2026_11' */
  function month(m) {
    const [y, mm] = String(m).split('_');
    return mm + '/' + y.slice(2);
  }

  /** רשימת פריטים כ-HTML */
  function list(items, cls) {
    return '<ul class="' + (cls || 'dots') + '">' + items.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>';
  }

  /** העתקה ללוח – רק מתוך לחיצה; מחזיר הבטחה */
  function copy(text) {
    try {
      return navigator.clipboard.writeText(text).then(() => true, () => false);
    } catch (e) {
      return Promise.resolve(false);
    }
  }

  return { esc, signed, num, tone, month, list, copy };
})();
