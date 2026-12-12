/* לשונית "מדד שירות": שלושה מדדים מסקר יהלום שהמרפאה עובדת עליהם, חודש אחרי חודש */
window.V = window.V || {};
window.V.score = (function () {
  const { esc, month } = window.U;
  const R = window.M.R;

  /** גרף עמודות חודשי למדד אחד, עם קו היעד */
  function spark(c, p) {
    const s = window.M.series(c, p[0]);
    const vals = s.filter((v) => v != null);
    if (!vals.length) return '<p class="note">אין נתונים חודשיים למדד הזה.</p>';
    const lo = Math.min(p[2], ...vals) - 5;
    const hi = Math.max(p[2], ...vals) + 2;
    const y = (v) => ((v - lo) / (hi - lo)) * 100;
    const ms = R.pxMonths;
    const last = s.map((v, i) => [v, i]).filter((x) => x[0] != null).pop();
    return '<div class="spark" role="img" aria-label="' + esc(p[0]) + ' לפי חודש">' +
      '<span class="goal" style="bottom:' + y(p[2]) + '%"></span>' +
      s.map((v, i) => v == null ? '<i style="height:0;background:none" title="' + month(ms[i]) + ' אין נתון"></i>'
        : '<i class="' + (v < p[2] ? 'under' : '') + '" style="height:' + y(v) + '%" title="' + month(ms[i]) + ': ' + v + '"></i>').join('') +
      '</div><div class="sparklbl"><span>' + month(ms[0]) + '</span><span>אחרון (' + month(ms[last[1]]) + '): <b>' + last[0] + '</b> · יעד ' + p[2] + '</span><span>' + month(ms[ms.length - 1]) + '</span></div>';
  }

  /** טבלת כל המדדים של המרפאה מול היעד */
  function table(c) {
    return '<div class="box"><h3>כל המדדים מול היעד (2026)</h3><div class="scroll"><table><thead><tr><th>מדד</th><th>ציון</th><th>יעד</th><th>פער</th></tr></thead><tbody>' +
      c.px.map((p) => '<tr><td>' + esc(p[0]) + '</td><td class="num">' + (p[1] == null ? '–' : p[1]) + '</td><td class="num">' + p[2] + '</td><td class="num ' + (p[3] < 0 ? 'neg' : 'pos') + '">' + (p[3] > 0 ? '+' : '') + p[3] + '</td></tr>').join('') +
      '</tbody></table></div></div>';
  }

  /** ציור הלשונית */
  function render(el, c) {
    const head = '<div><h2>מדד שירות</h2><p class="note">שלושה מדדים מסקר יהלום שהמרפאה עובדת עליהם, כמו יעד גיוס – רק לשירות. עמודה צהובה = מתחת ליעד, הקו הירוק = היעד.</p></div>';
    if (!c) { el.innerHTML = head + '<div class="box"><p class="note">בחרו מרפאה למעלה.</p></div>'; return; }
    if (!c.px.length) { el.innerHTML = head + '<div class="box"><p class="note">אין נתוני סקר יהלום למרפאה הזו.</p></div>'; return; }
    const w = window.M.weak(c, 3);
    el.innerHTML = head +
      (w.length ? '<div class="cards">' + w.map((p) => '<div class="box"><h3>' + esc(p[0]) + '</h3>' + spark(c, p) +
        '<p class="note" style="margin-top:8px">מה עושים: ' + esc(window.PLAYBOOK.actions[p[0]] || 'לבחור פעולה אחת עם הצוות ולבדוק שוב בחודש הבא.') + '</p></div>').join('') + '</div>'
        : '<div class="status green"><b class="lvl">כל המדדים ביעד</b><p>אין כרגע מדד מתחת ליעד. שמרו על הרמה.</p></div>') +
      table(c);
  }

  return { render };
})();
