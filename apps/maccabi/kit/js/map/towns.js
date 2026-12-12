/* map/towns.js – טאב "יישובים": מחפשים יישוב או עיר (השלמה אוטומטית) ומקבלים את כל המידע על הקופה בו */
K.router.add('map-towns', function (el) {
  const { esc, head } = K.dom;
  const M = K.model.M;
  const names = M.towns.map((t) => t.n).sort((a, b) => a.localeCompare(b, 'he'));
  const l = K.model.levels(M.towns);
  el.innerHTML = head('יישובים', 'מקלידים יישוב או עיר ומקבלים את כל מה שיש ל' + M.name + ' בו: מרכזים ושעות, רופאים, בתי מרקחת, מוקדים ושירותים.') +
    '<div class="filters"><div class="combo"><input id="t-q" type="search" placeholder="חיפוש יישוב או עיר…" aria-label="חיפוש יישוב או עיר"></div></div>' +
    '<p class="note">ב-183 יישובי המחוז: ' + l.center + ' עם מרכז של ' + esc(M.name) + ' · ' + l.partial + ' נוכחות חלקית · ' + l.none + ' בלי נוכחות.</p>' +
    '<div id="t-detail"></div>';

  /** פתיחת יישוב */
  function open(n) {
    const t = K.model.town(n);
    el.querySelector('#t-detail').innerHTML = t ? K.townCard.html(t, true) : '';
  }
  const inp = el.querySelector('#t-q');
  Combo.attach(inp, { items: () => names, onPick: open });
  const pre = K.router.param('t');
  if (pre && K.model.town(pre)) { inp.value = pre; open(pre); } else inp.focus();
});
