/* map/services.js – טאב "כל השירותים": חיפוש בכל נקודות השירות של הקופה לפי שם, תחום או כתובת, וסינון לפי סוג ויישוב */
K.router.add('map-services', function (el) {
  const { esc, head } = K.dom;
  const M = K.model.M;
  const cats = [...new Set(M.services.map((s) => s.c))];
  const towns = [...new Set(M.services.map((s) => s.t))].sort((a, b) => a.localeCompare(b, 'he'));
  const LIMIT = 200;
  el.innerHTML = head('כל השירותים', M.services.length.toLocaleString('he-IL') + ' נקודות שירות של ' + M.name + ' במחוז, כפי שהן מופיעות באתר הקופה.') +
    '<div class="filters"><input id="s-q" type="search" placeholder="חיפוש שם, תחום או כתובת…" aria-label="חיפוש שם, תחום או כתובת">' +
    '<select id="s-c" aria-label="סוג שירות"><option value="">כל סוגי השירות</option>' + cats.map((c) => '<option>' + esc(c) + '</option>').join('') + '</select>' +
    '<select id="s-t" aria-label="יישוב"><option value="">כל היישובים</option>' + towns.map((t) => '<option>' + esc(t) + '</option>').join('') + '</select></div>' +
    '<p class="note" id="s-count"></p><div class="box scroll"><table><thead><tr><th>שם</th><th>סוג</th><th>יישוב</th><th class="hide-sm">כתובת</th><th>פרטים</th></tr></thead><tbody id="s-body"></tbody></table></div>';
  const st = { q: '', c: '', t: '' };

  /** ציור לפי החיפוש */
  function draw() {
    const q = st.q;
    const rows = M.services.filter((s) => (!st.c || s.c === st.c) && (!st.t || s.t === st.t) && (!q || s.n.includes(q) || s.x.includes(q) || s.a.includes(q) || s.t.includes(q)));
    el.querySelector('#s-count').textContent = rows.length.toLocaleString('he-IL') + ' תוצאות' + (rows.length > LIMIT ? ' · מוצגות ' + LIMIT + ' הראשונות, צמצמו בחיפוש' : '');
    el.querySelector('#s-body').innerHTML = rows.slice(0, LIMIT).map((s) => '<tr><td><b>' + esc(s.n) + '</b></td><td>' + esc(s.c) + '</td><td>' + esc(s.t) + '</td><td class="hide-sm">' + esc(s.a) + '</td>' +
      '<td class="note">' + esc(s.x) + (s.p ? ' · <bdi dir="ltr">' + esc(s.p) + '</bdi>' : '') + (s.h ? '<br>' + esc(s.h) : '') + '</td></tr>').join('');
  }
  el.querySelector('#s-q').addEventListener('input', (e) => { st.q = e.target.value.trim(); draw(); });
  el.querySelector('#s-c').addEventListener('change', (e) => { st.c = e.target.value; draw(); });
  el.querySelector('#s-t').addEventListener('change', (e) => { st.t = e.target.value; draw(); });
  draw();
});
