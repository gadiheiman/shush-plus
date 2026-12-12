// מפת כיסוי: משבצת לכל ישוב, מקובצת לפי מנהלת, צבע לפי רמת נוכחות לאומית
window.LM = window.LM || {};

LM.renderCoverageMap = function (root) {
  const rows = LM.model.rows;
  const order = ['שרון', 'חפר', 'שומרון', 'ללא מנהלת'];
  const legend = LM.h('div.cov-legend',
    LM.h('span', LM.h('span.swatch', { style: 'background:var(--ok)' }), 'יש מרכז רפואי'),
    LM.h('span', LM.h('span.swatch', { style: 'background:var(--warn-soft)' }), 'נוכחות חלקית (בית מרקחת, מטפל, מוקד או רופא)'),
    LM.h('span', LM.h('span.swatch', { style: 'background:var(--bad-soft)' }), 'אין נוכחות'));

  /** קבוצת משבצות למנהלת אחת */
  const group = (sub) => {
    const list = rows.filter((r) => r.sub === sub).sort((a, b) => levelRank(b) - levelRank(a) || a.name.localeCompare(b.name, 'he'));
    const withC = list.filter((r) => r.level === 'center').length;
    return LM.h('div.cov-group',
      LM.h('h3', sub, LM.h('small', `${withC} מתוך ${list.length} עם מרכז`)),
      LM.h('div.tiles', list.map((r) => LM.h('button.tile.' + r.level, {
        type: 'button', title: r.name, onclick: () => LM.selectLocality && LM.selectLocality(r.name)
      }, r.name))));
  };

  root.appendChild(LM.h('div.cov', legend, order.map(group)));
};

/** דירוג רמת נוכחות למיון */
function levelRank(r) { return { center: 2, partial: 1, none: 0 }[r.level]; }
