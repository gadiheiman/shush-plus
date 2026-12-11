/* changes.js – מסך "מה השתנה": ממצאי סבב האימות האחרון לכל קופה ויחידות כללית שהשתנו */
(function () {
  const { h } = DOM;
  const COLORS = { 'כללית': 'blue', 'מכבי': 'mint', 'מאוחדת': 'coral', 'לאומית': 'violet' };

  /** כרטיס קופה */
  function fundCard(name, d) {
    return h('article', { class: 'fx-card fx-wide', style: { '--c': `var(--${COLORS[name]})` } },
      h('h3', null, name), h('p', { class: 'fx-sub' }, d.status), h('p', { class: 'fine' }, d.base),
      h('ul', { class: 'fx-list' }, d.items.map((x) => h('li', null, x))));
  }

  /** טבלת יחידות כללית שנוספו או הוסרו */
  function unitsTable(rows, label) {
    return h('div', { class: 'table-wrap' }, h('table', { class: 'fx-table' },
      h('thead', null, h('tr', null, ['שם', 'סוג', 'יישוב', 'כתובת'].map((x) => h('th', null, x)))),
      h('tbody', null, rows.map((r) => h('tr', null, h('td', null, r[1]), h('td', null, r[2]), h('td', null, r[3]), h('td', null, r[4]))))),
      h('p', { class: 'fine' }, label));
  }

  Router.register({
    id: 'news', title: 'מה השתנה', icon: '🆕', color: 'teal',
    render(el) {
      const R = FUNDS_REVIEW, U2 = R.clalitUnits;
      el.append(
        UI.viewHead('🆕 סבב אימות · ' + R.date, 'מה השתנה אצל כל קופה', 'כל ירידה בשירות נבדקה פעמיים לפני שסומנה.'),
        h('div', { class: 'fx-grid' }, Object.entries(R.changes).map(([n, d]) => fundCard(n, d))),
        h('details', { class: 'card fx-details' }, h('summary', null, `🏥 יחידות כללית שנוספו ביישובי המחוז (${U2.added.length})`), unitsTable(U2.added, U2.note)),
        h('details', { class: 'card fx-details' }, h('summary', null, `➖ יחידות כללית שהוסרו (${U2.removed.length})`), unitsTable(U2.removed, 'נבדק בשתי משיכות נפרדות של המאגר.')),
        h('details', { class: 'card fx-details' }, h('summary', null, `🕒 יחידות כללית ששעות הפתיחה שלהן השתנו (${U2.hours.length})`),
          h('ul', { class: 'fx-list' }, U2.hours.map((x) => h('li', null, `${x[0]} · ${x[1]}`))),
          h('p', { class: 'fine' }, 'השעות המעודכנות ייכנסו לחלון היחידה ברענון החודשי הבא (1.1.2027).')));
    }
  });
})();
