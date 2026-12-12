/* לשונית "מדד שירות": השנה האחרונה בלבד.
   למעלה – טבעת הציון הכללי מול היעד. אחריה – שלושת המדדים שהכי רחוקים מהיעד, עם מגמה ומה עושים.
   למטה – מפת חום: כל מדד, חודש אחרי חודש. לחיצה על שורה פותחת את הפירוט החודשי. */
window.V = window.V || {};
window.V.score = (function () {
  const { esc, month } = window.U;
  const R = window.M.R;
  const ALL = 'כל השאלות';

  /** אינדקסי החודשים של 12 החודשים האחרונים שיש עליהם סקר */
  function lastYear() {
    const k = (m) => { const [y, mm] = m.split('_').map(Number); return y * 12 + mm; };
    const end = k(R.pxMonths[R.pxMonths.length - 1]);
    return R.pxMonths.map((m, i) => [m, i]).filter(([m]) => k(m) > end - 12).map(([, i]) => i);
  }

  /** ערכי מדד בחודשי השנה האחרונה */
  function yearSeries(c, metric) {
    const s = window.M.series(c, metric);
    return lastYear().map((i) => (s[i] == null ? null : s[i]));
  }

  /** ממוצע של ערכים קיימים */
  function avg(a) {
    const v = a.filter((x) => x != null);
    return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null;
  }

  /** מגמה: שלושת החודשים האחרונים מול שלושת שלפניהם */
  function trend(series) {
    const v = series.filter((x) => x != null);
    if (v.length < 6) return null;
    return avg(v.slice(-3)) - avg(v.slice(-6, -3));
  }

  /** צבע תא לפי המרחק מהיעד */
  function heat(v, goal) {
    if (v == null) return 'h0';
    const d = v - goal;
    return d >= 0 ? 'h4' : d >= -2 ? 'h3' : d >= -5 ? 'h2' : 'h1';
  }

  /** חץ מגמה במילים */
  function arrow(t) {
    if (t == null) return '<span class="tr flat">אין מספיק חודשים</span>';
    if (t >= 1) return '<span class="tr up">▲ משתפר (' + t.toFixed(1) + '+)</span>';
    if (t <= -1) return '<span class="tr down">▼ יורד (' + t.toFixed(1) + ')</span>';
    return '<span class="tr flat">◀ יציב</span>';
  }

  /** טבעת הציון הכללי, עם סימון היעד */
  function ring(c) {
    const p = c.px.find((x) => x[0] === ALL);
    if (!p || p[1] == null) return '';
    const r = 52, L = 2 * Math.PI * r;
    const at = (v) => L * (v / 100);
    const ang = (p[2] / 100) * 2 * Math.PI - Math.PI / 2;
    const tx = 60 + r * Math.cos(ang), ty = 60 + r * Math.sin(ang);
    const ok = p[3] >= 0;
    return '<div class="hero ' + (ok ? 'ok' : 'low') + '">' +
      '<svg viewBox="0 0 120 120" class="ring" role="img" aria-label="ציון כללי ' + p[1] + ' מתוך 100, יעד ' + p[2] + '">' +
      '<circle cx="60" cy="60" r="' + r + '" class="bg"/>' +
      '<circle cx="60" cy="60" r="' + r + '" class="fg" stroke-dasharray="' + at(p[1]) + ' ' + L + '" transform="rotate(-90 60 60)"/>' +
      '<circle cx="' + tx + '" cy="' + ty + '" r="5" class="goal"/>' +
      '<text x="60" y="58" class="big">' + p[1] + '</text><text x="60" y="78" class="small">יעד ' + p[2] + '</text></svg>' +
      '<div><b class="lvl">' + (ok ? 'הציון הכללי ביעד' : (Math.abs(p[3]) + ' נקודות עד היעד')) + '</b>' +
      '<p>הציון הכללי בסקר יהלום ב-2026. הנקודה הירוקה על הטבעת היא היעד.</p>' + arrow(trend(yearSeries(c, ALL))) + '</div></div>';
  }

  /** פס התקדמות של מדד אחד מול היעד */
  function meter(p) {
    const lo = 60, w = (v) => Math.max(0, Math.min(100, ((v - lo) / (100 - lo)) * 100));
    return '<div class="meter"><i style="width:' + w(p[1]) + '%"></i><b style="inset-inline-start:' + w(p[2]) + '%" title="יעד ' + p[2] + '"></b></div>';
  }

  /** שלושת המדדים שהכי רחוקים מהיעד */
  function focus(c) {
    const w = window.M.weak(c, 3);
    if (!w.length) return '<div class="status green"><b class="lvl">כל המדדים ביעד</b><p>אין כרגע מדד מתחת ליעד. שמרו על הרמה.</p></div>';
    return '<h3 class="sec">שלושה מדדים לעבוד עליהם</h3><div class="focus">' + w.map((p) =>
      '<div class="box fcard"><div class="fhead"><h3>' + esc(p[0]) + '</h3><span class="fnum">' + p[1] + '<small> / יעד ' + p[2] + '</small></span></div>' +
      meter(p) + arrow(trend(yearSeries(c, p[0]))) +
      '<p class="note">מה עושים: ' + esc(window.PLAYBOOK.actions[p[0]] || 'לבחור פעולה אחת עם הצוות ולבדוק שוב בחודש הבא.') + '</p></div>').join('') + '</div>';
  }

  /** פירוט חודשי של מדד (נפתח מתוך מפת החום) */
  function detail(c, p) {
    const s = yearSeries(c, p[0]), ms = lastYear();
    return '<div class="hdet">' + s.map((v, i) => '<span class="' + heat(v, p[2]) + '"><small>' + month(R.pxMonths[ms[i]]) + '</small><b>' + (v == null ? '–' : v) + '</b></span>').join('') + '</div>';
  }

  /** מפת חום: מדד × חודש */
  function heatmap(c) {
    const ms = lastYear();
    const rows = c.px.filter((p) => p[1] != null);
    return '<div class="box"><h3>כל המדדים, חודש אחרי חודש</h3>' +
      '<p class="note">כל ריבוע הוא חודש. לחיצה על מדד פותחת את הציון בכל חודש.</p>' +
      '<div class="legend"><span class="h4">ביעד</span><span class="h3">עד 2 מתחת</span><span class="h2">2–5 מתחת</span><span class="h1">יותר מ-5 מתחת</span><span class="h0">אין סקר</span></div>' +
      '<div class="heat">' + rows.map((p) => {
        const s = yearSeries(c, p[0]);
        return '<details class="hrow' + (p[0] === ALL ? ' all' : '') + '"><summary><span class="hn">' + esc(p[0]) + '</span><span class="hc">' +
          s.map((v, i) => '<i class="' + heat(v, p[2]) + '" title="' + month(R.pxMonths[ms[i]]) + ': ' + (v == null ? 'אין סקר' : v) + '"></i>').join('') +
          '</span><span class="hv ' + (p[3] < 0 ? 'neg' : 'pos') + '">' + p[1] + '</span></summary>' + detail(c, p) + '</details>';
      }).join('') + '</div>' +
      '<div class="hfoot"><span></span><span class="hm"><span>' + month(R.pxMonths[ms[0]]) + '</span><span>' + month(R.pxMonths[ms[ms.length - 1]]) + '</span></span><span></span></div></div>';
  }

  /** ציור הלשונית */
  function render(el, c) {
    const head = '<div><h2>מדד שירות</h2><p class="note">סקר יהלום, השנה האחרונה בלבד. כמו יעד גיוס – רק לשירות.</p></div>';
    if (!c) { el.innerHTML = head + '<div class="box"><p class="note">בחרו מרפאה למעלה.</p></div>'; return; }
    if (!c.px.length) { el.innerHTML = head + '<div class="box"><p class="note">אין נתוני סקר יהלום למרפאה הזו.</p></div>'; return; }
    el.innerHTML = head + ring(c) + focus(c) + heatmap(c);
  }

  return { render };
})();
