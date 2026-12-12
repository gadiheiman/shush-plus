/* map/centers.js – טאב "מרכזים ושעות": כל המרכזים של הקופה, עם חיפוש לפי שם או יישוב */
K.router.add('map-centers', function (el) {
  const { esc, head } = K.dom;
  const M = K.model.M;
  el.innerHTML = head('מרכזים ושעות', M.centers.length + ' מרפאות ומרכזים רפואיים של ' + M.name + ' במחוז. לחיצה על מרכז פותחת שעות ושירותים.') +
    '<div class="filters"><input id="c-q" type="search" placeholder="חיפוש מרכז או יישוב…" aria-label="חיפוש מרכז או יישוב"></div><p class="note" id="c-count"></p><div id="c-list" class="cards"></div>';

  /** ציור לפי החיפוש */
  function draw(q) {
    const rows = M.centers.filter((c) => !q || c.n.includes(q) || c.t.includes(q) || (c.a || '').includes(q)).sort((a, b) => a.t.localeCompare(b.t, 'he'));
    el.querySelector('#c-count').textContent = rows.length + ' מרכזים';
    el.querySelector('#c-list').innerHTML = rows.map((c) => '<article class="box"><div class="townhead"><h3>' + esc(c.n) + '</h3><span class="note">' + esc(c.t) + '</span></div>' +
      '<p class="note">' + esc(c.a) + (c.p ? ' · <bdi dir="ltr">' + esc(c.p) + '</bdi>' : '') + (c.dr ? ' · ' + c.dr + ' רופאים בדף המרכז' : '') + '</p>' +
      '<div class="hours">' + esc(c.h || 'שעות לא פורסמו').split(' | ').join('<br>') + '</div>' +
      (c.s && c.s.length ? '<details class="more"><summary>שירותים במרכז (' + c.s.length + ')</summary>' + K.dom.list(c.s) + '</details>' : '') + '</article>').join('');
  }
  el.querySelector('#c-q').addEventListener('input', (e) => draw(e.target.value.trim()));
  draw('');
});
