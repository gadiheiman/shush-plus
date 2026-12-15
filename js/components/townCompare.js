/* townCompare.js – השוואת כללית מול שלוש הקופות ביישוב, ורשימת יחידות כללית ביישוב */
(function () {
  const { h } = DOM;

  /** טבלת ההשוואה – מאותו מקור כמו מסך "ארבע הקופות" (data/fundsMap.js), באותן הגדרות.
      המספר = של הקופה; "+N" = בהסדר / משרד הבריאות */
  function table(t) {
    const cell = (c, us) => h('td', { class: !c.items.length ? 'c-zero' : us ? 'c-us' : '' },
      !c.items.length ? '✕' : [String(c.own), c.other ? h('small', { class: 'c-extra' }, ` +${c.other}`) : null]);
    return h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-compare' },
      h('thead', null, h('tr', null, h('th', { scope: 'col' }, h('span', { class: 'sr-only' }, 'שירות')), h('th', { class: 'th-us' }, 'כללית'), h('th', null, 'מכבי'), h('th', null, 'מאוחדת'), h('th', null, 'לאומית'))),
      h('tbody', null, FundsCompare.townRows(t.n).map((r) => h('tr', null, h('th', null, r.label.replace(/^\S+\s/, '')), ...r.cells.map((c, i) => cell(c, i === 0)))))),
      h('p', { class: 'fine' }, '"+N" = בהסדר או של משרד הבריאות. הפירוט המלא, עם כתובות, במסך "ארבע הקופות".'));
  }

  /* סדר הקבוצות ברשימת היחידות. כל יחידה מוצגת פעם אחת, בקבוצה הראשונה שמתאימה לה.
     מעבדה – רק מעבדות עצמאיות (במרפאות הבדיקות נלקחות בתוך המרפאה) */
  const LIST_GROUPS = ['primary', 'expert', 'urgent', 'pharm', 'tipat', 'centers', 'inst', 'labOnly'];
  const inListGroup = (u, g) => (g === 'labOnly' ? u[ClalitData.F.cat] === 9 : ClalitData.inGroup(u, g));
  const groupMeta = (g) => (g === 'labOnly' ? { name: 'מעבדה', icon: '🧪' } : ClalitData.GROUPS[g]);

  /** שורת יחידה: שם לחיץ (שעות פתיחה), כתובת וטלפון */
  function unitRow(u) {
    const F = ClalitData.F;
    const name = h('button', { type: 'button', class: 'unit-name', title: 'שעות פתיחה' }, u[F.name].trim());
    name.addEventListener('click', () => ClinicFinder.showHours(u));
    return h('li', { class: 'u-row' },
      name,
      h('span', { class: 'fine' }, u[F.addr] || '', u[F.phone] ? [' · ☎ ', h('bdi', { dir: 'ltr' }, ClinicFinder.phone(u[F.phone]))] : null));
  }

  /** כרטיס של קבוצה אחת (למשל: בתי מרקחת). קבוצה גדולה נפתחת בלחיצה */
  function groupCard(g, units) {
    const m = groupMeta(g);
    return h('details', { class: 'u-group', open: units.length <= 6 || null },
      h('summary', null, h('span', { 'aria-hidden': 'true' }, m.icon), ` ${m.name} `, h('b', { class: 'u-count' }, units.length)),
      h('ul', null, units.map(unitRow)));
  }

  /** בלוק "כללית ביישוב": כל יחידות כללית ביישוב, מקובצות לפי סוג */
  function clalitBlock(t) {
    const units = ClalitData.unitsInTown(t.n).filter((u) => !ClalitData.inGroup(u, 'indep'));
    const byGroup = {};
    units.forEach((u) => {
      const g = LIST_GROUPS.find((x) => inListGroup(u, x));
      if (g) (byGroup[g] = byGroup[g] || []).push(u);
    });
    const total = Object.values(byGroup).reduce((n, l) => n + l.length, 0);
    if (!total) {
      const c = GEO.center[t.n];
      const near = c ? GeoCalc.nearest(c, 'primary', 1)[0] : null;
      return h('div', { class: 'opener' },
        h('span', { class: 'kicker' }, 'כללית ביישוב'),
        h('p', null, `אין יחידת כללית רשומה ב${t.n}.`),
        near ? h('p', null, `המרפאה הקרובה: ${near.u[ClalitData.F.name]} (${near.u[ClalitData.F.city]}), כ-${U.num(Math.round(near.km * 10) / 10)} ק"מ באוויר ממרכז היישוב.`) : null);
    }
    return h('section', { class: 'u-block' },
      h('h3', { class: 'sec-sub' }, `🏥 יחידות כללית ב${t.n} (${total})`),
      h('div', { class: 'u-groups' }, LIST_GROUPS.filter((g) => byGroup[g]).map((g) => groupCard(g, byGroup[g]))),
      h('p', { class: 'fine' }, 'לחיצה על שם יחידה מציגה את שעות הפתיחה. מקור: ', U.srcLink('clalitNear', 'כללית קרובה אליי')));
  }

  window.TownCompare = { table, clalitBlock };
})();
