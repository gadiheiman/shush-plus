/* מאזן לפי קפיטציה – שנה אחורה, בתצוגה "פרפר": לכל קפיטציה פס ירוק של מצטרפים (ימינה) ופס אדום של עוזבים (שמאלה),
   והמאזן בעיגול בסוף השורה. למעלה – סיכום השנה. המקור: דשבורד המרפאות (תקופות דו-חודשיות). */
window.V = window.V || {};
window.V.balance = (function () {
  const { esc, signed, num, tone } = window.U;
  const LAST = 6; // שש תקופות דו-חודשיות = שנה

  /** שורות השנה האחרונה: [תקופה, הצטרפו, עזבו, מאזן] */
  function rows(c) {
    return (c.hist || []).slice(-LAST);
  }

  /** סיכום השנה */
  function total(rs) {
    return rs.reduce((a, r) => ({ j: a.j + r[1], l: a.l + r[2], b: a.b + r[3] }), { j: 0, l: 0, b: 0 });
  }

  /** שורה אחת: תקופה | מצטרפים ← → עוזבים | מאזן */
  function row(r, max) {
    const w = (v) => Math.max(v ? 6 : 0, (v / max) * 100);
    return '<div class="bf-row"><span class="bf-p">' + esc(r[0]) + '</span>' +
      '<div class="bf-bars"><div class="bf-in"><i style="width:' + w(r[1]) + '%"></i><b>' + num(r[1]) + '</b></div>' +
      '<div class="bf-out"><i style="width:' + w(r[2]) + '%"></i><b>' + num(r[2]) + '</b></div></div>' +
      '<span class="bf-bal ' + tone(r[3]) + '">' + signed(r[3]) + '</span></div>';
  }

  /** הקופסה כולה */
  function html(c) {
    const rs = rows(c);
    if (!rs.length) return '<div class="box"><h3>מאזן לפי קפיטציה</h3><p class="note">אין נתוני מאזן למרפאה הזו.</p></div>';
    const t = total(rs), max = Math.max(...rs.map((r) => Math.max(r[1], r[2])), 1);
    return '<div class="box bf"><h3>מאזן לפי קפיטציה – שנה אחורה</h3>' +
      '<div class="bf-sum"><div class="in"><b>' + num(t.j) + '</b><span>הצטרפו</span></div><div class="out"><b>' + num(t.l) + '</b><span>עזבו</span></div>' +
      '<div class="bal ' + tone(t.b) + '"><b>' + signed(t.b) + '</b><span>מאזן השנה</span></div>' +
      (c.trend != null ? '<div class="trd ' + tone(c.trend) + '"><b>' + signed(Math.round(c.trend)) + '</b><span>שינוי ממוצע לקפיטציה: מחצית שנייה של השנה מול הראשונה</span></div>' : '') + '</div>' +
      '<div class="bf-head"><span></span><div class="bf-bars"><span>← הצטרפו</span><span>עזבו →</span></div><span>מאזן</span></div>' +
      rs.map((r) => row(r, max)).join('') +
      '<p class="note" style="margin-top:8px">כל שורה היא קפיטציה (תקופה דו-חודשית). מקור: דשבורד המרפאות.</p></div>';
  }

  return { html };
})();
