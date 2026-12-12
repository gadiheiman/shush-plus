/* map/insights.js – טאב "תובנות": כרטיס לכל תובנה, מסומן כפער / חוזקה / מבנה */
K.router.add('map-insights', function (el) {
  const { esc, head } = K.dom;
  const M = K.model.M;
  const order = { gap: 0, strength: 1, structure: 2 };
  const items = M.insights.slice().sort((a, b) => order[a.k] - order[b.k]);
  el.innerHTML = head('תובנות', 'מה עולה מהמיפוי של ' + M.name + ' ביישובי המחוז. פער = הזדמנות לכללית, חוזקה = כאן לא מתווכחים.') +
    '<div class="cards">' + items.map((i) => '<article class="box ins i-' + i.k + '"><span class="tag">' + esc(K.common.INSIGHT[i.k]) + '</span><h3>' + esc(i.h) + '</h3><p>' + esc(i.p) + '</p></article>').join('') + '</div>';
});
