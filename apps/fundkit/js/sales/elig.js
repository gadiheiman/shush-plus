/* sales/elig.js – טאב "בדיקת זכאות": שלוש שאלות, ותשובה מיד – אפשר לעבור? מתי זה נכנס לתוקף? עד מתי להצטרף לביטוח המשלים? */
K.router.add('sale-elig', function (el) {
  const { esc, head } = K.dom;
  const d = K.model.dmy;
  const today = new Date().toISOString().slice(0, 10);
  el.innerHTML = head('בדיקת זכאות', 'שלוש שאלות למבוטח, ותשובה מיד. מבוסס על כללי המעבר (כל-זכות).') +
    '<div class="box"><div class="filters">' +
    '<label class="lbl">כמה זמן הוא בקופה הנוכחית?<select id="e-time"><option value="ok">חצי שנה או יותר</option><option value="short">פחות מחצי שנה</option></select></label>' +
    '<label class="lbl">כמה פעמים עבר קופה ב-12 החודשים האחרונים?<select id="e-moves"><option>0</option><option>1</option><option>2</option></select></label>' +
    '<label class="lbl">מתי יגיש את הבקשה?<input id="e-date" type="date" value="' + today + '"></label></div><div id="e-out"></div></div>';

  /** חלון המעבר שתאריך ההגשה נופל בו */
  function windowFor(iso) {
    return K.common.WINDOWS.find((w) => iso >= w[0] && iso <= w[1]) || null;
  }

  /** תאריך + ימים */
  function addDays(iso, n) { const x = new Date(iso + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); }

  /** התשובה */
  function draw() {
    const v = (id) => el.querySelector(id).value;
    const out = el.querySelector('#e-out');
    if (v('#e-time') === 'short') { out.innerHTML = '<div class="res no"><b>עוד לא אפשר לעבור</b><p>צריך להיות לפחות חצי שנה בקופה הנוכחית. רושמים את המבוטח ומתקשרים שוב כשיעברו חצי שנה.</p></div>'; return; }
    if (v('#e-moves') === '2') { out.innerHTML = '<div class="res no"><b>עוד לא אפשר לעבור</b><p>אפשר לעבור עד פעמיים ב-12 חודשים. בודקים מתי היה המעבר הראשון מבין השניים, ומתקשרים שוב שנה אחריו.</p></div>'; return; }
    const w = windowFor(v('#e-date'));
    if (!w) { out.innerHTML = '<div class="res no"><b>אין מועד מעבר לתאריך הזה בטבלה</b><p>בוחרים תאריך הגשה בין ' + d(K.common.WINDOWS[0][0]) + ' ל-' + d(K.common.WINDOWS[K.common.WINDOWS.length - 1][1]) + '.</p></div>'; return; }
    out.innerHTML = '<div class="res yes"><b>אפשר לעבור</b><ul class="dots">' +
      '<li>הגשה עד <b>' + d(w[1]) + '</b> ← עובר לכללית ב-<b>' + d(w[2]) + '</b>.</li>' +
      '<li>עד ' + d(w[2]) + ' ממשיך לקבל שירות בקופה הנוכחית, כולל תרופות וטיפולים.</li>' +
      '<li>ביטוח משלים: להצטרף לכללית עד <b>' + d(addDays(w[2], 90)) + '</b> (90 יום) ברובד מקביל – והוותק נשמר.</li>' +
      '<li>מה צריך: תעודת זהות. את הבקשה לילדים עד 18 מגיש ההורה.</li></ul></div>';
  }
  el.querySelectorAll('select, input').forEach((x) => x.addEventListener('change', draw));
  draw();
});
