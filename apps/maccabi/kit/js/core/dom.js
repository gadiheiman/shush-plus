/* dom.js – עזרי תצוגה קטנים: בריחה, מספרים, רשימות, תגיות */
window.K = window.K || {};
K.dom = (function () {
  /** בריחה מתווים מיוחדים לפני הכנסה ל-HTML */
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  /** מספר עם מפרידי אלפים */
  function num(n) { return n == null ? '–' : Number(n).toLocaleString('he-IL'); }
  /** סכום בשקלים, בלי אגורות */
  function ils(n) { return Math.round(n).toLocaleString('he-IL') + ' ₪'; }
  /** רשימת תבליטים */
  function list(items) { return '<ul class="dots">' + items.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>'; }
  /** כותרת חלק אחידה: כותרת + שורת הסבר */
  function head(title, note) { return '<div class="vhead"><h2>' + esc(title) + '</h2>' + (note ? '<p class="note">' + esc(note) + '</p>' : '') + '</div>'; }
  /** ציטוט "מה אומרים" */
  function say(t) { return '<p class="say">"' + esc(t) + '"</p>'; }
  /** תגית רמת נוכחות */
  function pill(lvl) { return '<span class="pill p-' + lvl + '">' + esc(K.common.LEVEL[lvl]) + '</span>'; }
  /** העתקה ללוח */
  function copy(text) {
    try { return navigator.clipboard.writeText(text).then(() => true, () => false); } catch (e) { return Promise.resolve(false); }
  }
  return { esc, num, ils, list, head, say, pill, copy };
})();
