/* map/sources.js – טאב "מקורות": מאיפה הנתונים, מתי נאספו ומה לא נבדק */
K.router.add('map-sources', function (el) {
  const { esc, head } = K.dom;
  const M = K.model.M, C = K.common;
  el.innerHTML = head('מקורות') +
    '<div class="box"><h3>נתוני ' + esc(M.name) + '</h3><p>' + esc(M.source.t) + ' (<a href="' + esc(M.source.url) + '" target="_blank" rel="noopener">' + esc(M.source.url.replace('https://', '')) + '</a>), ' + esc(M.source.date) + '.</p>' +
    '<p class="note">רשימת היישובים: קובץ "מחוזות כללית", מחוז שרון-שומרון (183 יישובים). נתח שוק: ביטוח לאומי, 1.11.2026.</p></div>' +
    '<div class="box"><h3>איך נקבעת רמת הנוכחות</h3>' + K.dom.list(Object.keys(C.LEVEL).map((k) => C.LEVEL[k] + ': ' + C.LEVEL_NOTE[k])) + '</div>' +
    '<div class="box"><h3>מקורות המכירה</h3><p>' + esc(window.FUND_SALES.sources) + '</p></div>' +
    (M.pending && M.pending.length ? '<div class="box"><h3>מה עוד לא נבדק</h3>' + K.dom.list(M.pending) + '</div>' : '') +
    '<p class="note">הנתונים הם צילום מצב מאתר הקופה ועשויים להשתנות. מאמתים לפני שימוש מול מבוטח.</p>';
});
