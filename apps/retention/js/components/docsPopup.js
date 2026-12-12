/* חלון קופץ עם שמות הרופאים והמטפלים במרפאה, ושורות "מה יש לך כאן" שאפשר ללחוץ עליהן */
window.V = window.V || {};
window.V.docs = (function () {
  const { esc } = window.U;

  /** אילו תחומים רלוונטיים לשורה – לפי הניסוח שלה */
  function specsFor(line, c) {
    if (/רופאי משפחה|רופא משפחה/.test(line)) return ['רפואת משפחה'];
    if (/רפואת ילדים/.test(line)) return ['ילדים'];
    const m = line.match(/רפואה יועצת[^(]*\(([^)]+)\)/);
    if (m) return m[1].split(',').map((s) => s.trim());
    return null; // שורה שאינה על רופאים
  }

  /** הרופאים שמתאימים לתחומים, מקובצים לפי תחום */
  function group(c, specs) {
    const g = {};
    (c.docs || []).forEach(([name, spec]) => {
      if (specs.some((s) => spec === s || spec.startsWith(s))) (g[spec] = g[spec] || []).push(name);
    });
    return g;
  }

  /** רשימת "מה יש לך כאן": שורה על רופאים נפתחת לחלון עם השמות */
  function haveList(c, n) {
    const items = (n ? c.have.slice(0, n) : c.have);
    return '<ul class="dots">' + items.map((x, i) => {
      const sp = specsFor(x, c);
      const ok = sp && Object.keys(group(c, sp)).length;
      return '<li>' + (ok ? '<button type="button" class="linkish" data-docs="' + i + '">' + esc(x) + ' <span class="muted">· הרופאים</span></button>' : esc(x)) + '</li>';
    }).join('') + '</ul>';
  }

  /** פתיחת החלון לשורה */
  function open(c, line) {
    const g = group(c, specsFor(line, c));
    let d = document.getElementById('docs-dlg');
    if (!d) {
      d = document.createElement('dialog');
      d.id = 'docs-dlg';
      d.className = 'dlg';
      document.body.appendChild(d);
      d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
    }
    d.innerHTML = '<div class="dlg-in"><div class="dlg-head"><h3>' + esc(c.name) + '</h3><button type="button" class="ghost" data-close aria-label="סגירה">✕</button></div>' +
      Object.entries(g).map(([spec, names]) => '<h4>' + esc(spec) + ' (' + names.length + ')</h4><ul class="dots">' + names.map((nm) => '<li>' + esc(nm) + '</li>').join('') + '</ul>').join('') +
      '<p class="note">מתוך ספר השירות של כללית (' + esc(window.M.R.date) + '). השמות מתעדכנים – לאמת לפני שמפנים מבוטח.</p></div>';
    d.showModal();
  }

  /** חיבור הלחיצות בתוך אזור שצויר */
  function bind(root, c) {
    root.querySelectorAll('[data-docs]').forEach((b) => b.addEventListener('click', () => open(c, c.have[+b.dataset.docs])));
  }

  return { haveList, bind, open };
})();
