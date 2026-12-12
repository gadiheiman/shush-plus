/* בחירת מרפאה: שדה חיפוש עם השלמה אוטומטית (רכיב Combo), בכל חלק של שם המרפאה או היישוב.
   רוחב השדה = אורך השם הארוך ביותר ברשימה. */
window.V = window.V || {};
window.V.picker = (function () {
  /** כל שמות התצוגה, ממוינים */
  function labels() {
    return window.M.R.clinics.map((c) => window.M.label(c)).sort((a, b) => a.localeCompare(b, 'he'));
  }

  /** רוחב השדה לפי השם הארוך ביותר */
  function fitWidth(inp, all) {
    const longest = all.reduce((m, x) => Math.max(m, x.length), 0);
    inp.style.width = 'calc(' + (longest + 2) + 'ch + 24px)';
  }

  /** מחבר את השדה והכפתור למצב המשותף */
  function init() {
    const all = labels();
    const inp = document.getElementById('pick');
    fitWidth(inp, all);
    const cur = window.S.clinic();
    if (cur) inp.value = window.M.label(cur); else setTimeout(() => inp.focus(), 0); // בלי מרפאה – מוכנים להקלדה
    window.Combo.attach(inp, { items: () => all, max: 15, onPick: (v) => { const c = window.M.find(v); if (c) window.S.set(c); } });
    inp.addEventListener('focus', () => inp.select()); // לחיצה על השדה מסמנת את הטקסט – אפשר מיד להקליד מרפאה אחרת
    document.getElementById('pick-clear').addEventListener('click', () => {
      inp.value = '';
      window.S.set(null);
      inp.focus();
    });
    window.S.on((c) => { inp.value = c ? window.M.label(c) : ''; });
  }

  return { init };
})();
