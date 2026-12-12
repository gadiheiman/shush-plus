// אינדקס "איפה מקבלים מה": תחום שירות → ישובים, ורשימת מוקדי רפואה דחופה
window.LM = window.LM || {};

LM.renderServiceIndex = function (root) {
  const idx = LM.model.serviceIndex();
  root.appendChild(LM.h('div.svc-index', idx.map((s) =>
    LM.h('div.svc',
      LM.h('div.h', LM.h('span', s.f), LM.h('span.num', s.total)),
      LM.h('div.cities', s.cities.map(([c, n]) => `${c}${n > 1 ? ' (' + n + ')' : ''}`).join(' · '))))));
};

LM.renderUrgent = function (root) {
  const { urgent, urgentNational } = LM.model.data;
  root.appendChild(LM.h('div.table-wrap', LM.h('table',
    LM.h('thead', LM.h('tr', ['מוקד', 'ישוב', 'כתובת', 'טלפון', 'שעות'].map((t) => LM.h('th', t)))),
    LM.h('tbody', urgent.map((u) => LM.h('tr', LM.h('td', LM.h('b', u.n)), LM.h('td', u.c), LM.h('td', u.a), LM.h('td', LM.num(u.p)), LM.h('td', u.h)))))));
  root.appendChild(LM.h('p.muted', 'שירותים ארציים: ' + urgentNational.join(' · ')));
};

LM.renderWorkshops = function (root) {
  const w = LM.model.data.workshops;
  root.appendChild(LM.h('div.insights',
    LM.h('article.insight', LM.h('h3', 'סדנאות קבוצתיות'), LM.h('ul', w.list.map((x) => LM.h('li', x)))),
    LM.h('article.insight', LM.h('h3', 'איך נרשמים'), LM.h('p', w.model), LM.h('h3', 'שירותי אורח חיים נוספים'), LM.h('ul', w.extras.map((x) => LM.h('li', x))))));
};
