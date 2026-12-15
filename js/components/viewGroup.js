/* viewGroup.js – מסכים מאוחדים: כמה מסכים קרובים מוצגים כמסך אחד עם לשוניות.
   כל לשונית היא מסך קיים, וכתובתה נשארת כמו שהייתה (#home, #call, #retain...),
   כך שקישורים ישנים ממשיכים לעבוד ונפתחים בלשונית הנכונה. */
(function () {
  const { h } = DOM;

  /* הקבוצות: מזהה, כותרת, סמל, צבע, ולשוניות [מזהה מסך, שם קצר] */
  const GROUPS = [
    { id: 'talk', title: 'שיחה', icon: '☀️', color: 'blue', tabs: [['call', 'קוקפיט שיחה'], ['home', 'תחילת שיחה']] },
    { id: 'handle', title: 'התנגדויות', icon: '🛡️', color: 'violet', tabs: [['objections', 'גיוס'], ['retain', 'שימור']] },
    { id: 'whyswitch', title: 'למה כללית ואיך עוברים', icon: '⭐', color: 'sun', tabs: [['why', 'למה כללית'], ['switch', 'איך עוברים']] },
    { id: 'funds', title: 'ארבע הקופות', icon: '🆚', color: 'violet', tabs: [['compare', 'השוואה'], ['buzz', 'מה אומרים ברשת'], ['news', 'מה השתנה']] }
  ];

  /** שורת הלשוניות מעל התוכן */
  function tabRow(g, active) {
    return h('nav', { class: 'vg-tabs', role: 'tablist', 'aria-label': g.title },
      g.tabs.map(([id, label]) => h('a', {
        href: '#' + id, role: 'tab', class: 'vg-tab',
        'aria-selected': String(id === active.id)
      }, label)));
  }

  /** ציור מסך מאוחד: הלשוניות + המסך של הלשונית הפעילה */
  function renderGroup(g, host, active) {
    const body = h('div', { class: 'vg-body' });
    host.append(tabRow(g, active), body);
    active.render(body);
  }

  /** רישום הקבוצות בנתב (אחרי שכל המסכים כבר נרשמו) */
  GROUPS.forEach((g) => {
    Router.register({
      id: g.id, title: g.title, icon: g.icon, color: g.color,
      tabs: g.tabs.map(([id]) => id),
      render: (host, active) => renderGroup(g, host, active)
    });
  });
})();
