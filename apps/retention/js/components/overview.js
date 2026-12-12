/* כשלא נבחרה מרפאה: איפה לפעול קודם במחוז */
window.V = window.V || {};
window.V.overview = (function () {
  const { esc, signed, tone } = window.U;

  /** שורת מרפאה ברשימה: פס צבע בצד לפי המצב, תווית קצרה בשורה אחת, והמספרים בשורה שנייה */
  function row(c) {
    const lv = window.M.level(c);
    const top = window.M.controllable(c)[0];
    const short = lv.k === 'red' ? 'דחוף' : 'במעקב';   // תווית קצרה שלא נשברת לכמה שורות
    return '<li class="prio ' + lv.k + '" data-code="' + c.code + '" tabindex="0" role="button" title="' + esc(lv.t + ' · ' + lv.why) + '">' +
      '<div class="prio-main"><b class="prio-name">' + esc(window.M.label(c)) + '</b>' +
      '<span class="prio-st"><i aria-hidden="true"></i>' + short + '</span></div>' +
      '<div class="prio-meta"><span class="note">' + esc(c.region) + '</span>' +
      '<span class="prio-bal ' + tone(c.bal) + '">' + signed(c.bal) + '</span>' +
      '<span class="prio-why">' + (top ? esc(top.r) + ' (' + top.n + ')' : '–') + '</span></div></li>';
  }

  /** מספרי המחוז */
  function totals() {
    const cs = window.M.R.clinics;
    const left = cs.reduce((s, c) => s + (c.left || 0), 0);
    const joined = cs.reduce((s, c) => s + (c.joined || 0), 0);
    const neg = cs.filter((c) => c.bal < 0).length;
    const reasons = {};
    cs.forEach((c) => window.M.controllable(c).forEach((r) => { reasons[r.r] = (reasons[r.r] || 0) + r.n; }));
    const top = Object.entries(reasons).sort((a, b) => b[1] - a[1]).slice(0, 5);
    return { left, joined, neg, n: cs.length, top };
  }

  /** ציור התצוגה */
  function render(el) {
    const t = totals();
    const max = t.top.length ? t.top[0][1] : 1;
    el.innerHTML =
      '<div class="status amber"><b class="lvl">מחוז שרון-שומרון · שנה אחרונה</b>' +
      '<h2>' + t.neg + ' מתוך ' + t.n + ' מרפאות במאזן שלילי</h2>' +
      '<p>בחרו מרפאה למעלה כדי לראות למה עוזבים אצלה ומה עושים. או התחילו מהרשימה.</p></div>' +
      '<div class="kpis">' +
      '<div class="kpi"><b class="neg">' + t.left.toLocaleString('he-IL') + '</b><span>עזבו בשנה</span></div>' +
      '<div class="kpi"><b>' + t.joined.toLocaleString('he-IL') + '</b><span>הצטרפו בשנה</span></div>' +
      '<div class="kpi"><b class="' + tone(t.joined - t.left) + '">' + signed(t.joined - t.left) + '</b><span>מאזן המחוז</span></div>' +
      '<div class="kpi"><b>' + t.n + '</b><span>מרפאות</span></div></div>' +
      '<div class="box"><h3>למה עוזבים – הסיבות שבשליטתנו, כל המחוז</h3><div class="bars">' +
      t.top.map(([r, n]) => '<div class="bar"><span>' + esc(r) + '</span><div class="track"><div class="fill" style="width:' + (n / max * 100) + '%"></div></div><span class="v">' + n + '</span></div>').join('') +
      '</div></div>' +
      '<div class="box"><h3>איפה לפעול קודם</h3><p class="note">15 המרפאות שדורשות הכי הרבה תשומת לב לפי דשבורד המרפאות (מאזן, מגמה, יעד וסקר). לחיצה פותחת את המרפאה.</p>' +
      '<div class="prio-legend note"><span class="prio-st red"><i></i>דחוף</span> מאזן שלילי ומגמה מידרדרת · <span class="prio-st amber"><i></i>במעקב</span> מאזן שלילי יציב, או מגמה מידרדרת<br>בכל שורה: מאזן השנה והסיבה המובילה שבשליטתנו</div>' +
      '<ul class="prio-list">' + window.M.attention(15).map(row).join('') + '</ul></div>';
    el.querySelectorAll('li.prio').forEach((tr) => {
      const go = () => { window.S.set(window.M.find(tr.dataset.code)); window.scrollTo(0, 0); };
      tr.addEventListener('click', go);
      tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    });
  }

  return { render };
})();
