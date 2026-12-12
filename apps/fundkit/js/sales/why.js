/* sales/why.js – טאב "למה לעבור": שלושה מסרים, לכל אחד מספר גדול, נקודות ומשפט לשיחה */
K.router.add('sale-why', function (el) {
  const { esc, head, say, ils } = K.dom;
  const S = window.FUND_SALES, M = K.model.M;
  const s = K.model.familySaving();
  el.innerHTML = head('למה לעבור', 'שלושה מסרים למבוטחי ' + M.name + '. בוחרים מסר אחד לפי מה שהמבוטח מספר – עדיף מסר אחד חד על שלושה רדודים.') +
    '<div class="cards c3">' + S.why.map((w, i) => '<article class="box why"><span class="tag">מסר ' + (i + 1) + '</span><h3>' + esc(w.h) + '</h3>' +
      '<div class="big"><b>' + esc(w.big === 'calc' ? (s ? ils(s.year) : '–') : w.big) + '</b><span>' + esc(w.bigL) + '</span></div>' + K.dom.list(w.pts) + say(w.say) + '</article>').join('') + '</div>';
});
