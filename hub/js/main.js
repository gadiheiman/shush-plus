/* בניית הרשימה מתוך HUB: קבוצה אחת = כותרת קטנה ורשימת קישורים */
(function () {
  /** שורה אחת: שם הקישור, הסבר קצר וחץ */
  function linkRow(l) {
    const a = document.createElement('a');
    a.className = 'row';
    a.href = l.url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.innerHTML = '<span class="txt"><b></b><small></small></span><span class="go" aria-hidden="true">‹</span>';
    a.querySelector('b').textContent = l.name;
    a.querySelector('small').textContent = l.note;
    return a;
  }

  /** קבוצה: כותרת ואחריה השורות */
  function group(g) {
    const sec = document.createElement('section');
    const h = document.createElement('h2');
    h.textContent = g.title;
    const list = document.createElement('div');
    list.className = 'list';
    g.links.forEach((l) => list.appendChild(linkRow(l)));
    sec.append(h, list);
    return sec;
  }

  const root = document.getElementById('groups');
  window.HUB.groups.forEach((g) => root.appendChild(group(g)));
  document.getElementById('updated').textContent = 'עודכן ' + window.HUB.updated;
})();
