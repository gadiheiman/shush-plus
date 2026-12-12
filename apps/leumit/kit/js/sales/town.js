/* sales/town.js – טאב "לפי יישוב": בוחרים את יישוב המבוטח, מקבלים את נתוני הקופה ביישוב ומה להגיד, עם העתקה לוואטסאפ */
K.router.add('sale-town', function (el) {
  const { esc, head } = K.dom;
  const M = K.model.M;
  const names = M.towns.map((t) => t.n).sort((a, b) => a.localeCompare(b, 'he'));
  const pre = K.router.param('t');
  el.innerHTML = head('לפי יישוב', 'בוחרים את יישוב המבוטח ומקבלים את נתוני ' + M.name + ' ביישוב ומה להגיד.') +
    '<div class="filters"><label for="tw" class="lbl">יישוב המבוטח</label><select id="tw">' + names.map((n) => '<option' + (n === (pre || 'הרצליה') ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select></div><div id="tw-out" class="grid2"></div>';

  /** ציור יישוב */
  function draw(n) {
    const t = K.model.town(n), ls = K.townLines.lines(t);
    el.querySelector('#tw-out').innerHTML = K.townCard.html(t) +
      '<div class="box saybox"><h3>מה להגיד למבוטח מ' + esc(n) + '</h3>' + K.dom.list(ls) +
      '<div class="copyrow"><button type="button" class="main" id="tw-copy">העתקת הטיעונים</button><span id="tw-msg" class="ok" aria-live="polite"></span></div></div>';
    el.querySelector('#tw-copy').addEventListener('click', () => K.dom.copy(ls.join('\n')).then((ok) => { el.querySelector('#tw-msg').textContent = ok ? 'הועתק' : 'ההעתקה נחסמה – אפשר לסמן ולהעתיק ידנית'; }));
  }
  el.querySelector('#tw').addEventListener('change', (e) => draw(e.target.value));
  draw(el.querySelector('#tw').value);
});
