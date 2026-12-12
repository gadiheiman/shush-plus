/* map/workshops.js – טאב "סדנאות": סדנאות הקופה, עם חיפוש */
K.router.add('map-workshops', function (el) {
  const { esc, head } = K.dom;
  const M = K.model.M;
  el.innerHTML = head('סדנאות', M.workshops.length + ' סדנאות של ' + M.name + '. ' + (M.workshopsNote || '')) +
    '<div class="filters"><input id="w-q" type="search" placeholder="חיפוש סדנה…" aria-label="חיפוש סדנה"></div>' +
    '<div class="box scroll"><table><thead><tr><th>סדנה</th><th>איפה</th><th class="hide-sm">מתי</th><th>פרטים</th></tr></thead><tbody id="w-body"></tbody></table></div>';

  /** ציור לפי החיפוש */
  function draw(q) {
    el.querySelector('#w-body').innerHTML = M.workshops.filter((w) => !q || (w.n + w.info).includes(q))
      .map((w) => '<tr><td><b>' + esc(w.n) + '</b></td><td>' + esc(w.where) + '</td><td class="hide-sm">' + esc(w.when) + '</td><td class="note">' + esc([w.info, w.price].filter(Boolean).join(' · ')) + '</td></tr>').join('');
  }
  el.querySelector('#w-q').addEventListener('input', (e) => draw(e.target.value.trim()));
  draw('');
});
