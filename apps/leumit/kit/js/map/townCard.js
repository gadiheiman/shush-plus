/* map/townCard.js – כרטיס יישוב אחיד: נוכחות, מספרים, מרכזים ושעות, פרטים נוספים. משמש גם בטאב "יישובים" וגם ב"לפי יישוב". */
window.K = window.K || {};
K.townCard = (function () {
  const { esc, num, pill } = K.dom;

  /** ארבעה מספרים קבועים */
  function kpis(t) {
    const v = (x) => (x == null ? '–' : x ? num(x) : 'אין');
    return '<div class="kpis">' + [[t.centers.length, 'מרכזים'], [t.docs, 'רופאים'], [t.pharm, 'בתי מרקחת'], [t.urgent, 'מוקדי רפואה דחופה']]
      .map(([x, l]) => '<div class="kpi"><b>' + v(x) + '</b><span>' + l + '</span></div>').join('') + '</div>';
  }

  /** מרכז אחד עם שעות ושירותים */
  function center(c) {
    return '<details class="center"><summary><b>' + esc(c.n) + '</b><span class="note">' + esc(c.a) + (c.p ? ' · <bdi dir="ltr">' + esc(c.p) + '</bdi>' : '') + (c.dr ? ' · ' + c.dr + ' רופאים בדף המרכז' : '') + '</span></summary>' +
      '<div class="hours">' + esc(c.h || 'שעות לא פורסמו').split(' | ').join('<br>') + '</div>' +
      (c.s && c.s.length ? '<p class="note">שירותים: ' + c.s.map(esc).join(' · ') + '</p>' : '') + '</details>';
  }

  /** הכרטיס כולו */
  function html(t) {
    const M = K.model.M;
    let h = '<article class="box town"><div class="townhead"><div><h3>' + esc(t.n) + '</h3><span class="note">מנהלת ' + esc(t.adm) + '</span></div>' + pill(t.lvl) + '</div>' + kpis(t);
    if (t.note) h += '<p class="note">' + esc(t.note) + '</p>';
    if (t.centers.length) h += '<h4>מרכזים ושעות</h4>' + t.centers.map(center).join('');
    if (t.waits && t.waits.length) h += '<h4>זמני המתנה במכבי ביישוב (חציון ימים)</h4><div class="waits">' + t.waits.map((w) => '<span><b>' + w[1] + '</b> ' + esc(w[0]) + '</span>').join('') + '</div>';
    if (!t.urgent && t.nearUrgent) h += '<p class="note">המוקד הקרוב של ' + esc(M.name) + ': ' + esc(t.nearUrgent) + '</p>';
    if (t.near) h += '<p class="note">' + esc(t.near) + '</p>';
    if (t.facts.length) h += '<details class="more"><summary>עוד פרטים (' + t.facts.length + ')</summary>' + K.dom.list(t.facts) + '</details>';
    if (t.lvl === 'none') h += '<p class="empty">באתר ' + esc(M.name) + ' לא רשום אף שירות ביישוב הזה.</p>';
    return h + '</article>';
  }

  return { html };
})();
