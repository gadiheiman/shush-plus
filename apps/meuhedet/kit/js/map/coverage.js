/* map/coverage.js – טאב "מפת כיסוי": אריח לכל יישוב, מקובץ לפי מנהלת וצבוע לפי רמת הנוכחות. לחיצה פותחת את היישוב. */
K.router.add('map-coverage', function (el) {
  const { esc, head } = K.dom;
  const C = K.common, M = K.model.M;
  const rank = { center: 0, partial: 1, none: 2 };
  el.innerHTML = head('מפת כיסוי', 'כל 183 יישובי המחוז לפי מנהלת. לחיצה על יישוב פותחת את הפירוט שלו.') +
    '<div class="legend">' + Object.keys(C.LEVEL).map((k) => '<span class="lg p-' + k + '">' + esc(C.LEVEL[k]) + ' – ' + esc(C.LEVEL_NOTE[k]) + '</span>').join('') + '</div>' +
    C.ADM.map((a) => {
      const ts = M.towns.filter((t) => t.adm === a).sort((x, y) => rank[x.lvl] - rank[y.lvl] || y.pts - x.pts || x.n.localeCompare(y.n, 'he'));
      if (!ts.length) return '';
      const l = K.model.levels(ts);
      return '<section class="box adm"><div class="admhead"><h3>' + esc(a) + '</h3><span class="note">' + l.center + ' עם מרכז · ' + l.partial + ' נוכחות חלקית · ' + l.none + ' בלי נוכחות · מתוך ' + ts.length + '</span></div>' +
        '<div class="tiles">' + ts.map((t) => '<a class="tile p-' + t.lvl + '" href="#map-towns?t=' + encodeURIComponent(t.n) + '">' + esc(t.n) + '</a>').join('') + '</div></section>';
    }).join('');
});
