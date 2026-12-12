/* לשונית "טיפול בתלונה": פרוטוקול קבוע, מתי להסלים, והנושאים שחוזרים במרפאה */
window.V = window.V || {};
window.V.complaint = (function () {
  const { esc, list } = window.U;

  /** הנושאים שחוזרים בסיבות העזיבה של המרפאה (תתי-סיבות בשליטתנו) */
  function topics(c) {
    if (!c) return '<div class="box"><h3>מה חוזר אצלכם</h3><p class="note">בחרו מרפאה למעלה כדי לראות את הנושאים שחוזרים בסיבות העזיבה שלה.</p></div>';
    const all = [];
    window.M.controllable(c).forEach((r) => r.sub.forEach((s) => all.push([s[0], s[1], r.r])));
    all.sort((a, b) => b[1] - a[1]);
    if (!all.length) return '<div class="box"><h3>מה חוזר אצלכם</h3><p class="note">אין פירוט נושאים למרפאה הזו.</p></div>';
    const max = all[0][1];
    return '<div class="box"><h3>מה חוזר אצל ' + esc(c.name) + '</h3><div class="bars">' +
      all.slice(0, 6).map((x) => '<div class="bar"><span>' + esc(x[0]) + '</span><div class="track"><div class="fill" style="width:' + (x[1] / max * 100) + '%"></div></div><span class="v">' + x[1] + '</span></div>').join('') +
      '</div><p class="note" style="margin-top:8px">מתוך סיבות העזיבה בשנה האחרונה. אלה הנושאים לשיחת הלמידה החודשית.</p></div>';
  }

  /** ציור הלשונית */
  function render(el, c) {
    const P = window.PLAYBOOK;
    el.innerHTML = '<div><h2>טיפול בתלונה</h2><p class="note">תלונה שטופלה טוב מחזקת את הקשר עם המבוטח יותר מביקור בלי תקלות.</p></div>' +
      '<div class="grid2"><div class="box"><h3>שבעה צעדים</h3><ol class="steps">' +
      P.complaint.map((s) => '<li><b>' + esc(s.s) + '</b><br><span class="note">' + esc(s.d) + '</span></li>').join('') + '</ol></div>' +
      '<div><div class="box"><h3>מסלימים מיד</h3>' + list(P.escalate) + '</div><div style="height:16px"></div>' + topics(c) + '</div></div>';
  }

  return { render };
})();
