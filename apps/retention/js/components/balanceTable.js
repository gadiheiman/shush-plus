/* טבלת מאזן: שנה אחורה לפי תקופות קפיטציה (דו-חודשיות) – מצטרפים, עוזבים, מאזן וסה"כ */
window.V = window.V || {};
window.V.balance = (function () {
  const { esc, signed, num, tone } = window.U;
  const LAST = 6; // שש תקופות דו-חודשיות = שנה

  /** שורות השנה האחרונה: [תקופה, הצטרפו, עזבו, מאזן] */
  function rows(c) {
    return (c.hist || []).slice(-LAST);
  }

  /** שורה אחת בטבלה */
  function row(r) {
    return '<tr><td>' + esc(r[0]) + '</td><td class="num">' + num(r[1]) + '</td><td class="num">' + num(r[2]) + '</td><td class="num ' + tone(r[3]) + '">' + signed(r[3]) + '</td></tr>';
  }

  /** שורת סה"כ */
  function total(rs) {
    const s = rs.reduce((a, r) => [a[0] + r[1], a[1] + r[2], a[2] + r[3]], [0, 0, 0]);
    return '<tr class="total"><td>סה"כ שנה</td><td class="num">' + num(s[0]) + '</td><td class="num">' + num(s[1]) + '</td><td class="num ' + tone(s[2]) + '">' + signed(s[2]) + '</td></tr>';
  }

  /** הקופסה כולה */
  function html(c) {
    const rs = rows(c);
    if (!rs.length) return '<div class="box"><h3>מאזן לפי קפיטציה</h3><p class="note">אין נתוני מאזן למרפאה הזו.</p></div>';
    return '<div class="box"><h3>מאזן לפי קפיטציה – שנה אחורה</h3><div class="scroll"><table class="baltab"><thead><tr><th>קפיטציה</th><th>מצטרפים</th><th>עוזבים</th><th>מאזן</th></tr></thead><tbody>' +
      rs.map(row).join('') + total(rs) + '</tbody></table></div>' +
      '<p class="note" style="margin-top:8px">מקור: דשבורד המרפאות, תקופות דו-חודשיות.</p></div>';
  }

  return { html };
})();
