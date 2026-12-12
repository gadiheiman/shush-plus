/* shell.js – המסגרת של הדף: כותרת, שתי הלשוניות (מיפוי / מכירה), תת-לשוניות, פס מועד המעבר ותחתית */
window.K = window.K || {};
K.shell = (function () {
  const { esc, num } = K.dom;
  const C = K.common;
  let nameOf = {};

  /** הכותרת העליונה: שם הקופה, משפט הפתיחה ושלושה מספרים אחידים */
  function header(M) {
    const t = K.model.totals(), s = K.model.familySaving();
    const stats = [[t.none, 'יישובים בלי אף שירות של ' + M.name + ', מתוך ' + t.towns], [t.center, 'יישובים עם מרכז של ' + M.name],
      [s ? K.dom.ils(s.year) : '–', 'חיסכון שנתי למשפחה של 4 בביטוח המשלים (רובד עליון)']];
    return '<div class="hero"><header class="top"><img class="logo" src="kit/assets/logo.png" alt="שירות ושיווק שו״ש – עושים. משפיעים.">' +
      '<div><h1>' + esc(M.name) + ' בשרון-שומרון – מיפוי ומכירה</h1><p class="sub">' + esc(window.FUND_SALES.hook) + '</p></div></header>' +
      '<div class="stats">' + stats.map((x) => '<div class="stat"><b>' + (typeof x[0] === 'number' ? num(x[0]) : esc(x[0])) + '</b><span>' + esc(x[1]) + '</span></div>').join('') + '</div></div>';
  }

  /** פס מועד המעבר הקרוב */
  function deadline() {
    const w = K.model.window();
    return '<div class="deadline">מי שמגיש בקשת מעבר עד <b>' + K.model.dmy(w.to) + '</b> עובר לכללית ב-<b>' + K.model.dmy(w.eff) + '</b> · נשארו ' + w.days + ' ימים</div>';
  }

  /** הלשוניות: שתי עליונות ותת-לשוניות */
  function nav(M) {
    const sub = (sec, tabs) => '<nav class="subtabs" data-sec="' + sec + '" aria-label="חלקי ה' + (sec === 'map' ? 'מיפוי' : 'מכירה') + '">' +
      tabs.map(([id, t]) => { nameOf[sec + '-' + id] = t; return '<a href="#' + sec + '-' + id + '">' + esc(t) + '</a>'; }).join('') + '</nav>';
    return '<div class="stick"><nav class="maintabs" aria-label="מיפוי או מכירה"><a href="#map-towns" data-sec="map">מיפוי ' + esc(M.name) + '</a>' +
      '<a href="#sale-why" data-sec="sale">מכירה למבוטחי ' + esc(M.name) + '</a></nav>' + sub('map', C.MAP_TABS) + sub('sale', C.SALE_TABS) + '</div>';
  }

  /** סימון הלשונית הפעילה */
  function mark(id) {
    const sec = id.split('-')[0];
    document.querySelectorAll('.maintabs a').forEach((a) => a.toggleAttribute('aria-current', a.dataset.sec === sec));
    document.querySelectorAll('.subtabs').forEach((n) => { n.hidden = n.dataset.sec !== sec; });
    document.querySelectorAll('.subtabs a').forEach((a) => {
      const on = a.getAttribute('href') === '#' + id;
      if (on) { a.setAttribute('aria-current', 'page'); a.scrollIntoView({ block: 'nearest', inline: 'center' }); } else a.removeAttribute('aria-current');
    });
    document.title = (nameOf[id] || '') + ' · ' + K.model.M.name + ' בשרון-שומרון';
  }

  /** בניית הדף */
  function build(root) {
    const M = K.model.M;
    root.innerHTML = header(M) + deadline() + nav(M) + '<main id="view" tabindex="-1"></main>' +
      '<footer class="foot">נתוני ' + esc(M.name) + ': ' + esc(M.source.t) + ', ' + esc(M.source.date) + '. יש לאמת לפני שימוש מול מבוטח. · מחוז שרון-שומרון · לשימוש פנימי של צוותי כללית</footer>';
    return root.querySelector('#view');
  }

  return { build, mark };
})();
