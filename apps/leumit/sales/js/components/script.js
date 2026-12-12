// תסריט שיחה עם כפתור העתקה, וכללי הגינות
window.LM = window.LM || {};

LM.renderScript = function (root) {
  const text = window.SALES.script;
  const quote = LM.h('blockquote', text);
  const btn = LM.h('button.btn.copy', { type: 'button', onclick: copy }, 'העתקת התסריט');

  /** העתקה ללוח, ואם נחסם – סימון הטקסט לבחירה ידנית */
  function copy() {
    const done = () => { btn.textContent = 'הועתק'; setTimeout(() => { btn.textContent = 'העתקת התסריט'; }, 1800); };
    const fallback = () => {
      const r = document.createRange(); r.selectNodeContents(quote);
      const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
      btn.textContent = 'הטקסט מסומן – העתיקו ידנית';
    };
    try { navigator.clipboard.writeText(text).then(done, fallback); } catch (e) { fallback(); }
  }

  root.appendChild(LM.h('div.script', quote, btn,
    LM.h('p.note', 'החליפו את הסוגריים המרובעים בפרטי המרפאה. בתאריכים השתמשו בחלון המעבר שלמעלה.')));
};

LM.renderFairPlay = function (root) {
  root.appendChild(LM.h('div.card.fair',
    LM.h('h3', 'משחקים הוגן'),
    LM.h('ul',
      LM.h('li', 'מדברים עובדות. כל נתון על לאומית כאן נלקח מאתר לאומית (29.10.2026, אומת 15.11 ו-10.12.2026). לפני שיחה, ודאו שהוא עדיין נכון.'),
      LM.h('li', 'לא משמיצים ולא מבטיחים מה שלא בדקתם. את הצד של כללית (כתובת, שעות, מקצועות) ממלאים מנתוני המרפאה.'),
      LM.h('li', 'ההחלטה של המבוטח. מציעים עזרה במעבר ולא לוחצים.'))));
};
