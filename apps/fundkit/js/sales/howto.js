/* sales/howto.js – טאב "איך עוברים": ארבעה צעדים, מועדי המעבר והימים שנשארו */
K.router.add('sale-howto', function (el) {
  const { esc, head } = K.dom;
  const C = K.common, w = K.model.window(), d = K.model.dmy;
  el.innerHTML = head('איך עוברים', 'זהה לכל הקופות. כדאי לסגור את השיחה עם תאריך ברור.') +
    '<ol class="steps box">' + C.HOWTO.map((s) => '<li><h3>' + esc(s[0]) + '</h3><p>' + esc(s[1]) + '</p></li>').join('') + '</ol>' +
    '<p class="note">' + esc(C.HOWTO_NOTE) + '</p>' +
    '<div class="box"><h3>מועדי המעבר</h3><div class="big"><b>' + w.days + '</b><span>ימים נשארו להגשה בחלון הנוכחי. מי שמגיש עד ' + d(w.to) + ' עובר לכללית ב-' + d(w.eff) + '.</span></div>' +
    '<table><thead><tr><th>הגשה</th><th>בתוקף מ</th></tr></thead><tbody>' + C.WINDOWS.map((x) => '<tr' + (x[1] === w.to ? ' class="hl"' : '') + '><td>' + d(x[0]) + ' – ' + d(x[1]) + '</td><td>' + d(x[2]) + '</td></tr>').join('') + '</tbody></table></div>';
});
