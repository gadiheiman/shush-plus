/* format.js – פונקציות עזר לעיצוב מספרים וטקסט (בלי DOM) */
window.Fmt = {
  /** מספר עם פסיקים, או מקף כשאין ערך */
  num(n) { return n === null || n === undefined ? '–' : Number(n).toLocaleString('he-IL'); },
  /** מספר עם סימן (+/-) */
  signed(n) { return n === null || n === undefined ? '–' : '\u2066' + (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(Number(n)).toLocaleString('he-IL') + '\u2069'; },  // בידוד LTR כדי שהסימן יופיע משמאל למספר
  /** בריחה מ-HTML כדי שטקסט מהנתונים לא ישבור את הדף */
  esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
  /** מחלקת צבע לפי סימן: חיובי טוב, שלילי רע */
  tone(n) { return n > 0 ? 'good' : n < 0 ? 'bad' : ''; },
};
