/* sales/town.js – טאב "לפי יישוב": מקלידים את יישוב המבוטח (השלמה אוטומטית), מקבלים את נתוני הקופה ביישוב ומה להגיד,
   עם העתקה ושליחה בוואטסאפ */
K.router.add('sale-town', function (el) {
  const { esc, head } = K.dom;
  const M = K.model.M;
  const names = M.towns.map((t) => t.n).sort((a, b) => a.localeCompare(b, 'he'));
  el.innerHTML = head('לפי יישוב', 'מקלידים את יישוב המבוטח ומקבלים את נתוני ' + M.name + ' ביישוב ומה להגיד.') +
    '<div class="filters"><div class="combo"><input id="tw" type="search" placeholder="יישוב המבוטח…" aria-label="יישוב המבוטח"></div></div><div id="tw-out" class="grid2"></div>';

  /** ציור יישוב */
  function draw(n) {
    const t = K.model.town(n);
    if (!t) return;
    const ls = K.townLines.lines(t);
    el.querySelector('#tw-out').innerHTML = K.townCard.html(t, false) +
      '<div class="box saybox"><h3>מה להגיד למבוטח מ' + esc(n) + '</h3>' + K.dom.list(ls) + K.share.buttons(ls.join('\n')) + '</div>';
    K.share.bind(el.querySelector('#tw-out'));
  }
  const inp = el.querySelector('#tw');
  Combo.attach(inp, { items: () => names, onPick: draw });
  const pre = K.router.param('t');
  if (pre && K.model.town(pre)) { inp.value = pre; draw(pre); } else inp.focus();
});
