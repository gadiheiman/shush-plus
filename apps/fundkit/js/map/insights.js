/* map/insights.js – טאב "תובנות": שורה אחת לכל תובנה – תגית, כותרת ומשפט קצר. לחיצה פותחת את ההמשך. */
K.router.add('map-insights', function (el) {
  const { esc, head } = K.dom;
  const M = K.model.M;
  const order = { gap: 0, strength: 1, structure: 2 };
  const items = M.insights.slice().sort((a, b) => order[a.k] - order[b.k]);

  /** המשפט הראשון, ועד 110 תווים */
  function short(p) {
    const first = (p.match(/^.*?[.!?](\s|$)/) || [p])[0].trim();
    return first.length > 110 ? first.slice(0, 107).replace(/\s\S*$/, '') + '…' : first;
  }
  el.innerHTML = head('תובנות', 'אדום = פער של ' + M.name + ' (הזדמנות), צהוב = כאן היא חזקה, כחול = מבנה.') +
    '<div class="ins-list">' + items.map((i) => {
      const s = short(i.p), more = i.p.slice(s.replace(/…$/, '').length).trim();
      return '<details class="ins i-' + i.k + '"><summary><b>' + esc(i.h) + '</b><span>' + esc(s) + '</span></summary>' + (more ? '<p>' + esc(more) + '</p>' : '') + '</details>';
    }).join('') + '</div>';
});
