/* בחירת מרפאה: שדה חיפוש עם רשימת הצעות של כל המרפאות */
window.V = window.V || {};
window.V.picker = (function () {
  /** ממלא את רשימת ההצעות */
  function fill() {
    const dl = document.getElementById('pick-list');
    dl.innerHTML = window.M.R.clinics.slice()
      .sort((a, b) => window.M.label(a).localeCompare(window.M.label(b), 'he'))
      .map((c) => '<option value="' + window.U.esc(window.M.label(c)) + '"></option>').join('');
  }

  /** מחבר את השדה והכפתור למצב המשותף */
  function init() {
    fill();
    const inp = document.getElementById('pick');
    const cur = window.S.clinic();
    if (cur) inp.value = window.M.label(cur);
    inp.addEventListener('change', () => {
      const c = window.M.find(inp.value.trim());
      if (c) window.S.set(c);
    });
    inp.addEventListener('input', () => {
      const c = window.M.find(inp.value.trim());
      if (c) window.S.set(c);
    });
    document.getElementById('pick-clear').addEventListener('click', () => {
      inp.value = '';
      window.S.set(null);
      inp.focus();
    });
    window.S.on((c) => { if (c) inp.value = window.M.label(c); });
  }

  return { init };
})();
