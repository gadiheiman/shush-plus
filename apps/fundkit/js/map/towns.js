/* map/towns.js – טאב "יישובים": חיפוש יישוב, סינון לפי מנהלת ורמת נוכחות, טבלה ופירוט יישוב */
K.router.add('map-towns', function (el) {
  const { esc, num, head, pill } = K.dom;
  const C = K.common, M = K.model.M;
  const st = { q: '', adm: '', lvl: '' };
  const rank = { center: 0, partial: 1, none: 2 };

  el.innerHTML = head('יישובים', 'כל יישוב והשירותים של ' + M.name + ' בו. לחיצה על שורה פותחת את הפירוט.') +
    '<div class="filters"><input id="f-q" type="search" placeholder="חיפוש יישוב…" aria-label="חיפוש יישוב">' +
    '<select id="f-adm" aria-label="מנהלת"><option value="">כל המנהלות</option>' + C.ADM.map((a) => '<option>' + a + '</option>').join('') + '</select>' +
    '<select id="f-lvl" aria-label="נוכחות"><option value="">כל רמות הנוכחות</option>' + Object.entries(C.LEVEL).map(([k, v]) => '<option value="' + k + '">' + v + '</option>').join('') + '</select></div>' +
    '<div id="t-detail"></div><p class="note" id="t-count"></p>' +
    '<div class="box scroll"><table><thead><tr><th>יישוב</th><th class="hide-sm">מנהלת</th><th>נוכחות</th><th class="num">מרכזים</th><th class="num">רופאים</th><th class="num hide-sm">בתי מרקחת</th><th class="num hide-sm">מוקד</th></tr></thead><tbody id="t-body"></tbody></table></div>';

  /** ציור הטבלה לפי הסינון */
  function table() {
    const rows = M.towns.filter((t) => (!st.q || t.n.includes(st.q)) && (!st.adm || t.adm === st.adm) && (!st.lvl || t.lvl === st.lvl))
      .sort((a, b) => rank[a.lvl] - rank[b.lvl] || b.pts - a.pts || a.n.localeCompare(b.n, 'he'));
    el.querySelector('#t-count').textContent = rows.length + ' יישובים';
    el.querySelector('#t-body').innerHTML = rows.map((t) => '<tr class="click" tabindex="0" data-n="' + esc(t.n) + '"><td><b>' + esc(t.n) + '</b></td><td class="hide-sm">' + esc(t.adm) + '</td><td>' + pill(t.lvl) + '</td>' +
      '<td class="num">' + (t.centers.length || '–') + '</td><td class="num">' + (t.docs ? num(t.docs) : '–') + '</td><td class="num hide-sm">' + (t.pharm || '–') + '</td><td class="num hide-sm">' + (t.urgent ? 'יש' : '–') + '</td></tr>').join('');
  }

  /** פתיחת פירוט יישוב */
  function open(n) {
    const t = K.model.town(n);
    el.querySelector('#t-detail').innerHTML = t ? K.townCard.html(t) : '';
    if (t) el.querySelector('#t-detail').scrollIntoView({ block: 'start' });
  }

  el.querySelector('#f-q').addEventListener('input', (e) => { st.q = e.target.value.trim(); table(); });
  el.querySelector('#f-adm').addEventListener('change', (e) => { st.adm = e.target.value; table(); });
  el.querySelector('#f-lvl').addEventListener('change', (e) => { st.lvl = e.target.value; table(); });
  const body = el.querySelector('#t-body');
  body.addEventListener('click', (e) => { const r = e.target.closest('tr'); if (r) open(r.dataset.n); });
  body.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset.n) open(e.target.dataset.n); });
  table();
  const pre = K.router.param('t');
  if (pre) open(pre);
});
