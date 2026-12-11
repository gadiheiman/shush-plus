/* buzz.js – מסך "מה אומרים ברשת": דירוגים, קבילות, זמני המתנה, חוזקות וחולשות של כל קופה */
(function () {
  const { h } = DOM;
  const COLORS = { 'כללית': 'blue', 'מכבי': 'mint', 'מאוחדת': 'coral', 'לאומית': 'violet' };

  /** טבלת מדדים עם הדגשת הטוב ביותר. lowBest=true כשמספר נמוך עדיף */
  function metricTable(block, lowBest) {
    return h('div', { class: 'table-wrap' }, h('table', { class: 'fx-table' },
      h('thead', null, h('tr', null, h('th', null, 'מדד'), block.cols.map((c) => h('th', { style: { '--c': `var(--${COLORS[c]})` } }, c)))),
      h('tbody', null, block.rows.map((r) => {
        const nums = r.slice(1); const best = lowBest ? Math.min(...nums) : Math.max(...nums);
        return h('tr', null, h('th', { scope: 'row' }, r[0]), nums.map((v, i) => h('td', { class: [v === best ? 'top' : '', block.cols[i] === 'כללית' ? 'cl' : ''].join(' ') }, v)));
      }))));
  }

  /** כרטיס עם רשימת נקודות ומקור */
  function bullets(block) {
    return UI.card(block.title, h('ul', { class: 'fx-list' }, block.items.map((x) => h('li', null, x))), h('p', { class: 'fine' }, 'מקור: ' + block.src));
  }

  /** חוזקות וחולשות לכל קופה */
  function strengths(F) {
    return h('div', { class: 'fx-grid' }, Object.keys(F.strong).map((f) =>
      h('article', { class: 'fx-card', style: { '--c': `var(--${COLORS[f]})` } }, h('h3', null, f),
        h('p', { class: 'fx-sub' }, '💪 איפה טובה'), h('ul', { class: 'fx-list' }, F.strong[f].map((x) => h('li', null, x))),
        h('p', { class: 'fx-sub' }, '⚠️ איפה חלשה'), h('ul', { class: 'fx-list' }, F.weak[f].map((x) => h('li', null, x))))));
  }

  Router.register({
    id: 'buzz', title: 'מה אומרים ברשת', icon: '🗣️', color: 'pink',
    render(el) {
      const F = FUNDS_REVIEW.feedback;
      el.append(
        UI.viewHead('🗣️ שביעות רצון ופידבקים · ' + FUNDS_REVIEW.date, 'איפה כל קופה טובה, לפי הציבור והמדינה', 'דירוגי מידרג, דוח נציבות הקבילות, זמני המתנה של משרד הבריאות ונתוני מעברים של ביטוח לאומי.'),
        UI.card('🎯 מה זה אומר לנציג', h('ul', { class: 'fx-list fx-say' }, F.rep_lines.map((x) => h('li', null, x, ' ', DOM.copyBtn(x, 'העתקה'))))),
        UI.card('⭐ ' + F.ranking.title, metricTable(F.ranking, false), h('p', { class: 'fine' }, 'מקור: ' + F.ranking.src)),
        UI.card('⏱️ ' + F.waits.title, metricTable(F.waits, true), h('p', { class: 'fine' }, 'מקור: ' + F.waits.src)),
        bullets(F.complaints), bullets(F.moves),
        h('h2', { class: 'section-title' }, 'חוזקות וחולשות'), strengths(F));
    }
  });
})();
