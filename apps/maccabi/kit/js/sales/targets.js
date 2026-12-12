/* sales/targets.js – טאב "ערי יעד": איפה הפוטנציאל, מה הפער, מה אומרים ולמי פונים */
K.router.add('sale-targets', function (el) {
  const { esc, head, say } = K.dom;
  const S = window.FUND_SALES, M = K.model.M;
  const PRI = { 'א': 'עדיפות א', 'ב': 'עדיפות ב', 'שימור': 'קודם לשמר' };
  /** שם יישוב: קישור לטאב "לפי יישוב" אם הוא ברשימה */
  const town = (n) => (K.model.town(n) ? '<a href="#sale-town?t=' + encodeURIComponent(n) + '">' + esc(n) + '</a>' : esc(n));
  el.innerHTML = head('ערי יעד', 'איפה ל' + M.name + ' חסר שירות, ומה אומרים שם. לחיצה על יישוב פותחת את המשפט המוכן עבורו.') +
    '<div class="cards">' + S.targets.map((t) => '<article class="box target t-' + (t.pri === 'שימור' ? 'keep' : t.pri === 'א' ? 'a' : 'b') + '"><span class="tag">' + esc(PRI[t.pri]) + '</span><h3>' + esc(t.h) + '</h3>' +
      '<p class="towns">' + t.towns.map(town).join(' · ') + '</p>' + K.dom.list(t.gap) + say(t.say) + '<p class="note">למי פונים: ' + esc(t.who) + '</p></article>').join('') + '</div>';
});
