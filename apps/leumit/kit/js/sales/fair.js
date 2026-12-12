/* sales/fair.js – טאב "כללי הגינות": מה עושים ומה לא, זהה לכל הקופות */
K.router.add('sale-fair', function (el) {
  const { esc, head } = K.dom;
  el.innerHTML = head('כללי הגינות', 'מכירה הוגנת – מה עושים ומה לא.') +
    '<div class="cards">' + K.common.FAIR.map((f, i) => '<article class="box fair ' + (i < 3 ? 'do' : 'dont') + '"><span class="tag">' + (i < 3 ? 'עושים' : 'לא עושים') + '</span><h3>' + esc(f[0]) + '</h3><p>' + esc(f[1]) + '</p></article>').join('') + '</div>' +
    '<p class="note">מקורות: ' + esc(window.FUND_SALES.sources) + '</p>';
});
