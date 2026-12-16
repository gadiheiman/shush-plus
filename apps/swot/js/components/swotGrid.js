/* swotGrid.js – רשת ארבעת הרבעים בפורמט קצר (כמו דף ה-SWOT של תל מונד, 15.12.2026):
   כותרת של כמה מילים ומספר קצר לכל נקודה; הפירוט, "מול המתחרים" והמקור נפתחים בלחיצה.
   בכל רבע מוצגות עד 5 נקודות (החשובות קודם), והשאר מאחורי "עוד". בהדפסה – כל הכותרות, בלי פירוט. */
window.SwotGrid = (() => {
  const Q = [
    ['S', 'q-s', 'חוזקות', 'מה עובד – לשמר ולהבליט'],
    ['W', 'q-w', 'חולשות', 'מה לתקן אצלנו'],
    ['O', 'q-o', 'הזדמנויות', 'איפה אפשר לגדול'],
    ['T', 'q-t', 'איומים', 'ממה להיזהר'],
  ];
  const TOP = 5;   // כמה נקודות מוצגות בכל רבע לפני "עוד"

  /** מספרים עם סימן (+18, −3) מבודדים משמאל לימין כדי שהסימן יוצג נכון בטקסט עברי */
  const bidi = s => Fmt.esc(s).replace(/(^|[\s(:])([+\-−]\d[\d,.]*%?)/g, '$1<bdi dir="ltr">$2</bdi>');

  /** הפירוט שנפתח בלחיצה: הטקסט המלא, למה מול המתחרים, והמקור */
  function detail(p, obj, side) {
    const why = p.y ? `<span class="why">מול המתחרים: ${Fmt.esc(p.y)}</span>` : '';
    return `<div class="det" hidden><span class="full">${bidi(p.t)}</span>${why}${Feedback.badge(p)}
      <span class="src">מקור: ${Fmt.esc(p.s)}</span>${Feedback.pointLink(obj, side, p)}</div>`;
  }

  /** נקודה אחת: כותרת + מספר, ופירוט מקופל */
  function point(p, i, obj, side) {
    const n = p.n ? `<span class="n">${bidi(p.n)}</span>` : '';
    return `<li class="${p.w >= 3 ? 'hi' : ''}${i >= TOP ? ' extra' : ''}"${i >= TOP ? ' hidden' : ''}>
      <button type="button" class="pt" aria-expanded="false"><span class="h">${Fmt.esc(p.h || p.t)}</span>${n}</button>${detail(p, obj, side)}</li>`;
  }

  /** רבע אחד */
  function quadrant([k, cls, title, sub], obj) {
    const items = obj[k] || [];
    const more = items.length > TOP ? `<button type="button" class="more no-print" data-n="${items.length - TOP}">עוד ${items.length - TOP}</button>` : '';
    return `<section class="q ${cls}"><h3>${title} <small>${sub} · ${items.length}</small></h3>
      ${items.length ? `<ul>${items.map((p, i) => point(p, i, obj, k)).join('')}</ul>${more}` : '<p class="none">לא נמצאו נקודות בנתונים</p>'}</section>`;
  }

  /** פתיחה/סגירה של פירוט נקודה */
  function togglePoint(btn) {
    const det = btn.nextElementSibling, open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    det.hidden = open;
  }

  /** הצגה/הסתרה של הנקודות שמעבר לחמש הראשונות */
  function toggleMore(btn) {
    const extras = btn.closest('.q').querySelectorAll('li.extra');
    const show = extras[0] && extras[0].hidden;
    extras.forEach(li => { li.hidden = !show; });
    btn.textContent = show ? 'פחות' : `עוד ${btn.dataset.n}`;
  }

  /** האזנה אחת לכל הדף (הרשת נבנית מחדש בכל ניווט) */
  document.addEventListener('click', e => {
    const pt = e.target.closest('.swot .pt'); if (pt) return togglePoint(pt);
    const more = e.target.closest('.swot .more'); if (more) return toggleMore(more);
    if (e.target.closest('.swot-print')) window.print();
  });

  /** כרטיס "מה עושים מחר בבוקר" מתוך החולשה וההזדמנות החזקות */
  const SHOW_ACTION = false;  // מוסתר כרגע לבקשת גדי (11.12.2026); להחזרה – לשנות ל-true
  function action(act) {
    if (!SHOW_ACTION || !act || (!act.fix && !act.use)) return '';
    return `<div class="card"><h2>מה עושים מחר בבוקר</h2><div class="act">
      ${act.fix ? `<div><b>לתקן קודם</b>${Fmt.esc(act.fix)}</div>` : ''}
      ${act.use ? `<div><b>לנצל קודם</b>${Fmt.esc(act.use)}</div>` : ''}</div></div>`;
  }

  /** שורת כלים מעל הרשת: הסבר קצר, הוספת ידע מקומי (במייל) וכפתור הדפסה */
  const tools = obj => `<div class="swot-tools no-print"><span>לחיצה על נקודה פותחת את הפירוט</span>
    <span class="btns">${Feedback.localLink(obj)}<button type="button" class="swot-print">הדפסת דף SWOT</button></span></div>`;

  return {
    render: obj => `${tools(obj)}<div class="swot">${Q.map(q => quadrant(q, obj)).join('')}</div>`,
    action,
    /** תקציר מספרי לרשימות */
    mini: obj => `<div class="mini"><span class="s">חוזקות ${obj.S.length}</span><span class="w">חולשות ${obj.W.length}</span><span class="o">הזדמנויות ${obj.O.length}</span><span class="t">איומים ${obj.T.length}</span></div>`,
  };
})();
