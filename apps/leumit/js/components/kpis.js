// רצועת מדדים מסכמים
window.LM = window.LM || {};

LM.renderKpis = function (root) {
  const t = LM.model.totals();
  const items = [
    [t.centers, `מרכזים רפואיים ב-${t.withCenter} ישובים`],
    [`${t.withCenter}/${t.localities}`, 'ישובים עם מרכז לאומית'],
    [t.anyPresence, 'ישובים עם נוכחות כלשהי'],
    [t.urgent, `מוקדי רפואה דחופה ב-${t.urgentCities} ישובים`],
    [t.pharm, `בתי מרקחת (${t.pharmIn} בתוך מרכזים)`],
    [t.outer, `מכונים ומטפלים בהסדר ב-${t.outerCities} ישובים`],
    [t.doctors, 'רופאים בדפי המרכזים'],
    [t.workshops, 'סוגי סדנאות']
  ];
  root.appendChild(LM.h('div.kpis', items.map(([v, l]) => LM.h('div.kpi', LM.h('span.v.num', String(v)), LM.h('span.l', l)))));
};
