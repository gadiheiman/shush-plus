/* swotGrid.js – רשת ארבעת הרבעים (חוזקות, חולשות, הזדמנויות, איומים) וכרטיס "מה עושים" */
window.SwotGrid = (() => {
  const Q = [
    ['S', 'q-s', 'חוזקות', 'מה עובד – לשמר ולהבליט'],
    ['W', 'q-w', 'חולשות', 'מה לתקן אצלנו'],
    ['O', 'q-o', 'הזדמנויות', 'איפה אפשר לגדול'],
    ['T', 'q-t', 'איומים', 'ממה להיזהר'],
  ];
  /** נקודה אחת ברבע, עם המקור שלה */
  function point(p) {
    // מספרים עם סימן (+18, -3) מבודדים משמאל לימין כדי שהסימן יוצג נכון בטקסט עברי
    const txt = Fmt.esc(p.t).replace(/(^|[\s(:])([+\-−]\d[\d,.]*%?)/g, '$1<bdi dir="ltr">$2</bdi>');
    // למה זה רשום מול המתחרים (בחוזקות ובחולשות)
    const why = p.y ? `<span class="why">מול המתחרים: ${Fmt.esc(p.y)}</span>` : '';
    return `<li class="${p.w >= 3 ? 'hi' : ''}">${txt}${why}<span class="src">מקור: ${Fmt.esc(p.s)}</span></li>`;
  }
  /** רבע אחד */
  function quadrant([k, cls, title, sub], obj) {
    const items = obj[k] || [];
    return `<section class="q ${cls}"><h3>${title} <small>${sub} · ${items.length}</small></h3>
      ${items.length ? `<ul>${items.map(point).join('')}</ul>` : '<p class="none">לא נמצאו נקודות בנתונים</p>'}</section>`;
  }
  /** כרטיס "מה עושים מחר בבוקר" מתוך החולשה וההזדמנות החזקות */
  const SHOW_ACTION = false;  // מוסתר כרגע לבקשת גדי (11.12.2026); להחזרה – לשנות ל-true
  function action(act) {
    if (!SHOW_ACTION || !act || (!act.fix && !act.use)) return '';
    return `<div class="card"><h2>מה עושים מחר בבוקר</h2><div class="act">
      ${act.fix ? `<div><b>לתקן קודם</b>${Fmt.esc(act.fix)}</div>` : ''}
      ${act.use ? `<div><b>לנצל קודם</b>${Fmt.esc(act.use)}</div>` : ''}</div></div>`;
  }
  return {
    render: obj => `<div class="swot">${Q.map(q => quadrant(q, obj)).join('')}</div>`,
    action,
    /** תקציר מספרי לרשימות */
    mini: obj => `<div class="mini"><span class="s">חוזקות ${obj.S.length}</span><span class="w">חולשות ${obj.W.length}</span><span class="o">הזדמנויות ${obj.O.length}</span><span class="t">איומים ${obj.T.length}</span></div>`,
  };
})();
