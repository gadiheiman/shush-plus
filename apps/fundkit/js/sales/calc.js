/* sales/calc.js – טאב "מחשבון חיסכון": הרכב משפחה ורובד → הפרש שנתי בביטוח המשלים מול כללית */
K.router.add('sale-calc', function (el) {
  const { esc, head, ils } = K.dom;
  const M = K.model.M, P = window.PRICING;
  const AGES = [['19-29', 25], ['30-39', 35], ['40-49', 45], ['50-59', 55], ['60-64', 62], ['65 ומעלה', 70]];
  const fundPlan = P.funds[M.fund];

  /** קופה בלי תעריף לפי גיל: השוואת מחיר משפחה בלבד */
  if (!fundPlan) {
    const top = P.family4.top, cl = top.find((x) => x[2]), f = top.find((x) => x[0].startsWith(M.name));
    el.innerHTML = head('מחשבון חיסכון', 'הביטוח המשלים: כמה משלמת משפחה בחודש.') +
      '<div class="box"><p>ל' + esc(M.name) + ' אין במקורות שבדקנו תעריף לפי גיל, ולכן אין מחשבון מלא. זו ההשוואה למשפחה של זוג בני 40 ושני ילדים (טבלת תעריפי שב"ן 12/2026):</p>' +
      '<table><tbody>' + top.map((x) => '<tr' + (x[2] || x === f ? ' class="hl"' : '') + '><td>' + esc(x[0]) + '</td><td class="num">' + x[1].toFixed(2) + ' ₪</td></tr>').join('') + '</tbody></table>' +
      (f ? '<div class="big"><b>' + ils((f[1] - cl[1]) * 12) + '</b><span>חיסכון שנתי במעבר לכללית (רובד עליון)</span></div>' : '') +
      '<p class="note">לאמת מול התעריף העדכני לפני הצגה למבוטח.</p></div>';
    return;
  }

  el.innerHTML = head('מחשבון חיסכון', 'מזינים הרכב משפחה ומקבלים את ההפרש השנתי בביטוח המשלים. תעריפים לחודש.') +
    '<div class="box calc"><div class="filters">' +
    '<label class="lbl">גיל המבוגרים<select id="k-age">' + AGES.map((a) => '<option value="' + a[1] + '"' + (a[1] === 35 ? ' selected' : '') + '>' + a[0] + '</option>').join('') + '</select></label>' +
    '<label class="lbl">מבוגרים<select id="k-ad"><option>1</option><option selected>2</option></select></label>' +
    '<label class="lbl">ילדים (עד 18)<select id="k-ch">' + [0, 1, 2, 3, 4, 5].map((n) => '<option' + (n === 2 ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
    '<label class="lbl">רובד<select id="k-tier"><option value="top">עליון (' + esc(P.funds.clalit.top.name) + ' / ' + esc(fundPlan.top.name) + ')</option><option value="basic">בסיסי (' + esc(P.funds.clalit.basic.name) + ' / ' + esc(fundPlan.basic.name) + ')</option></select></label></div>' +
    '<div id="k-out"></div><p class="note">רצועות הגיל שונות מעט בין הקופות. לאמת מול התעריף העדכני של כללית לפני הצגה למבוטח.</p></div>';

  /** חישוב והצגה */
  function draw() {
    const v = (id) => el.querySelector(id).value;
    const ages = Array(+v('#k-ad')).fill(+v('#k-age')).concat([14, 11, 8, 5, 2].slice(0, +v('#k-ch')));
    const c = K.model.cost('clalit', v('#k-tier'), ages), f = K.model.cost(M.fund, v('#k-tier'), ages);
    const d = f - c;
    el.querySelector('#k-out').innerHTML = '<div class="big"><b class="' + (d > 0 ? 'pos' : 'neg') + '">' + ils(Math.abs(d) * 12) + '</b><span>' + (d > 0 ? 'חיסכון שנתי במעבר לכללית' : 'בהרכב הזה כללית יקרה יותר בשנה') + ' · ' + Math.abs(d).toFixed(2) + ' ₪ בחודש</span></div>' +
      '<table><tbody><tr><td>כללית לחודש</td><td class="num">' + c.toFixed(2) + ' ₪</td></tr><tr><td>' + esc(M.name) + ' לחודש</td><td class="num">' + f.toFixed(2) + ' ₪</td></tr></tbody></table>';
  }
  el.querySelectorAll('select').forEach((s) => s.addEventListener('change', draw));
  draw();
});
