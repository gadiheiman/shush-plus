/* map/townCard.js – כרטיס יישוב אחיד: נוכחות, מספרים, מרכזים ושעות, מוקדים ושירותים ביישוב.
   full = true בטאב "יישובים" (כל השירותים), false בטאב "לפי יישוב" (תקציר). */
window.K = window.K || {};
K.townCard = (function () {
  const { esc, num, pill } = K.dom;

  /** ארבעה מספרים קבועים */
  function kpis(t) {
    const v = (x) => (x == null ? '–' : x ? num(x) : 'אין');
    return '<div class="kpis">' + [[t.centers.length, 'מרכזים'], [t.docs, 'רופאים'], [t.pharm, 'בתי מרקחת'], [t.urgent, 'מוקדי רפואה דחופה']]
      .map(([x, l]) => '<div class="kpi"><b>' + v(x) + '</b><span>' + l + '</span></div>').join('') + '</div>';
  }

  /** מרכז או מוקד אחד עם שעות */
  function place(c, extra) {
    return '<details class="center"><summary><b>' + esc(c.n) + '</b><span class="note">' + esc(c.a || '') + (c.p ? ' · <bdi dir="ltr">' + esc(c.p) + '</bdi>' : '') + (c.dr ? ' · ' + c.dr + ' רופאים' : '') + (extra ? ' · ' + esc(extra) : '') + '</span></summary>' +
      '<div class="hours">' + esc(c.h || 'שעות לא פורסמו').split(' | ').join('<br>') + '</div>' +
      (c.s && c.s.length ? '<p class="note">שירותים: ' + c.s.map(esc).join(' · ') + '</p>' : '') + '</details>';
  }

  /** שירותי הקופה ביישוב, מקובצים לפי סוג */
  function services(t) {
    const rows = K.model.M.services.filter((s) => s.t === t.n);
    if (!rows.length) return '';
    const g = rows.reduce((a, s) => ((a[s.c] = a[s.c] || []).push(s), a), {});
    return '<h4>שירותים ביישוב (' + rows.length + ')</h4>' + Object.entries(g).map(([c, list]) => '<details class="more"><summary>' + esc(c) + ' (' + list.length + ')</summary><ul class="dots">' +
      list.map((s) => '<li><b>' + esc(s.n) + '</b>' + (s.x ? ' – ' + esc(s.x) : '') + (s.a ? ' · ' + esc(s.a) : '') + '</li>').join('') + '</ul></details>').join('');
  }

  /** הכרטיס כולו */
  function html(t, full) {
    const M = K.model.M;
    const urg = M.urgent.filter((u) => u.t === t.n);
    let h = '<article class="box town"><div class="townhead"><div><h3>' + esc(t.n) + '</h3><span class="note">מנהלת ' + esc(t.adm) + '</span></div>' + pill(t.lvl) + '</div>' + kpis(t);
    if (t.note) h += '<p class="note">' + esc(t.note) + '</p>';
    if (t.lvl === 'none') h += '<p class="empty">באתר ' + esc(M.name) + ' לא רשום אף שירות ביישוב הזה.</p>';
    if (t.centers.length) h += '<h4>מרכזים ושעות</h4>' + t.centers.map((c) => place(c)).join('');
    if (urg.length) h += '<h4>רפואה דחופה</h4>' + urg.map((u) => place(u, u.op)).join('');
    else if (t.nearUrgent) h += '<p class="note">אין מוקד ביישוב. המוקד הקרוב של ' + esc(M.name) + ': ' + esc(t.nearUrgent) + '</p>';
    if (t.waits && t.waits.length) h += '<h4>זמני המתנה ביישוב (חציון ימים)</h4><div class="waits">' + t.waits.map((w) => '<span><b>' + Math.round(w[1]) + '</b> ' + esc(w[0]) + '</span>').join('') + '</div>';
    if (t.near) h += '<p class="note">' + esc(t.near) + '</p>';
    if (full) {
      h += services(t);
      if (t.facts.length) h += '<details class="more"><summary>עוד פרטים (' + t.facts.length + ')</summary>' + K.dom.list(t.facts) + '</details>';
    }
    return h + '</article>';
  }

  return { html };
})();
