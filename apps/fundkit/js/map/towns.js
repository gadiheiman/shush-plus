/* map/towns.js – טאב "יישובים": מחפשים יישוב או עיר (השלמה אוטומטית) ומקבלים את כל המידע על הקופה בו */
K.router.add('map-towns', function (el) {
  const { esc, head } = K.dom;
  const M = K.model.M;
  const names = M.towns.map((t) => t.n).sort((a, b) => a.localeCompare(b, 'he'));
  const l = K.model.levels(M.towns);
  el.innerHTML = head('יישובים', 'מקלידים יישוב או עיר ומקבלים את כל מה שיש ל' + M.name + ' בו: מרכזים ושעות, רופאים, בתי מרקחת, מוקדים ושירותים.') +
    '<div class="filters"><div class="combo"><input id="t-q" type="search" placeholder="חיפוש יישוב או עיר…" aria-label="חיפוש יישוב או עיר"></div></div>' +
    '<p class="note">ב-183 יישובי המחוז: ' + l.center + ' עם מרכז של ' + esc(M.name) + ' · ' + l.partial + ' נוכחות חלקית · ' + l.none + ' בלי נוכחות.</p>' +
    '<div id="t-detail"></div>' + quick();

  /** מסך פתיחה: היישובים מ"ערי יעד" ככפתורים – לחיצה אחת ורואים את היישוב */
  function quick() {
    const seen = new Set();
    const towns = window.FUND_SALES.targets.flatMap((x) => x.towns).filter((n) => K.model.town(n) && !seen.has(n) && seen.add(n)).slice(0, 18);
    return towns.length ? '<div class="box quick" id="t-quick"><h3>יישובים שכדאי להכיר</h3><div class="qchips">' +
      towns.map((n) => { const t = K.model.town(n); return '<button type="button" data-n="' + esc(n) + '"><span class="dot p-' + t.lvl + '"></span>' + esc(n) + '</button>'; }).join('') +
      '</div><p class="note">ירוק = יש מרכז · כתום = נוכחות חלקית · אפור = אין נוכחות</p></div>' : '';
  }

  /** פתיחת יישוב */
  function open(n) {
    const t = K.model.town(n);
    el.querySelector('#t-detail').innerHTML = t ? K.townCard.html(t, true) : '';
    if (t) el.querySelector('#t-detail').scrollIntoView({ block: 'nearest' });
  }
  const inp = el.querySelector('#t-q');
  const q = el.querySelector('#t-quick');
  if (q) q.addEventListener('click', (e) => { const b = e.target.closest('button[data-n]'); if (b) { inp.value = b.dataset.n; open(b.dataset.n); } });
  Combo.attach(inp, { items: () => names, onPick: open });
  const pre = K.router.param('t');
  if (pre && K.model.town(pre)) { inp.value = pre; open(pre); } else inp.focus();
});
