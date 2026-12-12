/* map/waits.js – טאב "זמני המתנה": חציון ימי המתנה לפי התמחות ולפי יישוב. קופה שלא מפרסמת – הסבר במקום נתונים. */
K.router.add('map-waits', function (el) {
  const { esc, head } = K.dom;
  const M = K.model.M;
  if (!M.waits) {
    el.innerHTML = head('זמני המתנה') + '<div class="box"><h3>אין נתונים</h3><p>' + esc(M.waitsNote) + '</p><p class="note">במכבי, שמפרסמת זמני המתנה, ההמתנה לאנדוקרינולוג בערי השרון מגיעה ל-299 ימים. כדאי לשאול את המבוטח כמה זמן הוא חיכה בפעם האחרונה.</p></div>';
    return;
  }
  const W = M.waits;
  const max = Math.max(...W.bySpec.map((w) => w.med));
  const towns = [...new Set(W.byTown.map((w) => w.t))].sort((a, b) => a.localeCompare(b, 'he'));
  el.innerHTML = head('זמני המתנה', W.note) +
    '<div class="box"><h3>חציון ימי המתנה לפי התמחות – כל המחוז</h3><div class="bars">' + W.bySpec.slice().sort((a, b) => b.med - a.med).slice(0, 20)
      .map((w) => '<div class="bar"><span>' + esc(w.s) + '</span><div class="track"><div class="fill" style="width:' + (w.med / max * 100) + '%"></div></div><span class="v">' + Math.round(w.med) + '</span></div>').join('') + '</div></div>' +
    '<div class="box"><h3>לפי יישוב</h3><div class="filters"><select id="w-t" aria-label="יישוב">' + towns.map((t) => '<option' + (t === 'הרצליה' ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></div><div id="w-list"></div></div>';

  /** טבלת יישוב */
  function draw(t) {
    el.querySelector('#w-list').innerHTML = '<div class="waits">' + W.byTown.filter((w) => w.t === t).sort((a, b) => b.med - a.med)
      .map((w) => '<span><b>' + Math.round(w.med) + '</b> ' + esc(w.s) + '</span>').join('') + '</div><p class="note">ימים עד התור הפנוי הקרוב (חציון).</p>';
  }
  el.querySelector('#w-t').addEventListener('change', (e) => draw(e.target.value));
  draw(el.querySelector('#w-t').value);
});
