/* map/urgent.js – טאב "רפואה דחופה": מוקדי הקופה במחוז, ואילו ערים גדולות בלי מוקד */
K.router.add('map-urgent', function (el) {
  const { esc, head } = K.dom;
  const M = K.model.M;
  const has = new Set(M.urgent.map((u) => u.t));
  const big = ['נתניה', 'הרצליה', 'כפר סבא', 'רעננה', 'חדרה', 'רמת השרון', 'אום אל-פחם', 'זכרון יעקב', 'פרדס חנה-כרכור', 'טייבה', 'טירה', 'כפר יונה'];
  const missing = big.filter((b) => !has.has(b));
  el.innerHTML = head('רפואה דחופה', M.urgent.length + ' מוקדים של ' + M.name + ' במחוז (משלה או בהסדר).') +
    (missing.length ? '<div class="box gapbox"><h3>ערים גדולות בלי מוקד של ' + esc(M.name) + '</h3><p>' + missing.map(esc).join(' · ') + '</p></div>' : '') +
    '<div class="cards">' + M.urgent.slice().sort((a, b) => a.t.localeCompare(b.t, 'he')).map((u) => '<article class="box"><div class="townhead"><h3>' + esc(u.n) + '</h3><span class="tag">' + esc(u.op) + '</span></div>' +
      '<p class="note">' + esc(u.t) + (u.a ? ', ' + esc(u.a) : '') + (u.p ? ' · <bdi dir="ltr">' + esc(u.p) + '</bdi>' : '') + '</p><div class="hours">' + esc(u.h || 'לא פורסם').split(' | ').join('<br>') + '</div></article>').join('') + '</div>' +
    (M.urgentNational && M.urgentNational.length ? '<div class="box"><h3>שירותים ארציים של ' + esc(M.name) + '</h3>' + K.dom.list(M.urgentNational) + '</div>' : '');
});
