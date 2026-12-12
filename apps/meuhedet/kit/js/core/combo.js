/* combo.js – שדה חיפוש עם השלמה אוטומטית (לא תלוי ב-datalist של הדפדפן, שלא עובד בכל הטלפונים).
   שימוש: Combo.attach(input, { items: () => [...שמות], onPick: (שם) => {...}, max: 12 })
   מחפש בכל חלק של השם, בלי תלות במקפים, גרשיים ורווחים. חיצים, Enter ו-Esc עובדים. */
window.Combo = (function () {
  /** ניקוי טקסט להשוואה */
  function norm(s) { return String(s || '').replace(/["'״׳`\-–־.,()]/g, '').replace(/\s+/g, ' ').trim(); }

  /** התוצאות לטקסט: קודם מה שמתחיל במילה, אחר כך מה שמכיל */
  function match(all, q, max) {
    const n = norm(q);
    if (!n) return [];
    const starts = [], has = [];
    all.forEach((x) => {
      const v = norm(x);
      if (v.startsWith(n) || v.split(' ').some((w) => w.startsWith(n))) starts.push(x);
      else if (v.includes(n)) has.push(x);
    });
    return starts.concat(has).slice(0, max);
  }

  /** חיבור לשדה */
  function attach(inp, o) {
    const max = o.max || 12;
    const box = document.createElement('ul');
    box.className = 'combo-list';
    box.setAttribute('role', 'listbox');
    box.id = (inp.id || 'combo') + '-list';
    box.hidden = true;
    inp.parentNode.style.position = inp.parentNode.style.position || 'relative';
    inp.insertAdjacentElement('afterend', box);
    inp.setAttribute('role', 'combobox');
    inp.setAttribute('aria-autocomplete', 'list');
    inp.setAttribute('aria-controls', box.id);
    inp.setAttribute('aria-expanded', 'false');
    inp.setAttribute('autocomplete', 'off');
    let rows = [], act = -1;

    /** ציור הרשימה */
    function draw() {
      box.innerHTML = rows.map((r, i) => '<li role="option" id="' + box.id + '-' + i + '" data-i="' + i + '"' + (i === act ? ' aria-selected="true"' : '') + '>' + r.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])) + '</li>').join('') +
        (inp.value.trim() && !rows.length ? '<li class="none" aria-disabled="true">לא נמצא. נסו חלק אחר של השם</li>' : '');
      box.hidden = !inp.value.trim();
      inp.setAttribute('aria-expanded', String(!box.hidden));
      if (act >= 0) inp.setAttribute('aria-activedescendant', box.id + '-' + act); else inp.removeAttribute('aria-activedescendant');
    }

    /** בחירה */
    function pick(v) {
      inp.value = v;
      rows = []; act = -1; box.hidden = true;
      inp.setAttribute('aria-expanded', 'false');
      o.onPick(v);
    }

    inp.addEventListener('input', () => { rows = match(o.items(), inp.value, max); act = rows.length ? 0 : -1; draw(); });
    inp.addEventListener('focus', () => { if (inp.value.trim() && o.items().indexOf(inp.value) < 0) { rows = match(o.items(), inp.value, max); draw(); } });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' && rows.length) { act = (act + 1) % rows.length; draw(); e.preventDefault(); }
      else if (e.key === 'ArrowUp' && rows.length) { act = (act - 1 + rows.length) % rows.length; draw(); e.preventDefault(); }
      else if (e.key === 'Enter' && !box.hidden && rows[act]) { pick(rows[act]); e.preventDefault(); }
      else if (e.key === 'Escape') { box.hidden = true; inp.setAttribute('aria-expanded', 'false'); }
    });
    // השדה לא מאבד פוקוס בלחיצה על הרשימה; הבחירה עצמה ב-click, כדי שהלחיצה לא "תיפול" על מה שמתחת לרשימה
    // (קודם הבחירה הייתה ב-pointerdown, הרשימה נסגרה, וה-click נחת על הכפתור שמתחתיה – למשל הקישור לשו״ש פלוס)
    box.addEventListener('pointerdown', (e) => e.preventDefault());
    box.addEventListener('mousedown', (e) => e.preventDefault());
    box.addEventListener('click', (e) => { const li = e.target.closest('li[data-i]'); if (li) { e.preventDefault(); e.stopPropagation(); pick(rows[+li.dataset.i]); } });
    inp.addEventListener('blur', () => setTimeout(() => { if (document.activeElement === inp) return; box.hidden = true; inp.setAttribute('aria-expanded', 'false'); }, 150)); // לא לסגור אם המשתמש חזר לשדה
    return { pick, norm };
  }

  return { attach, norm, match };
})();
