/* sales/talk.js – טאב "שיחה ב-4 צעדים": אותם ארבעה צעדים בכל הקופות, עם המשפט לכל צעד */
K.router.add('sale-talk', function (el) {
  const { esc, head, say } = K.dom;
  const S = window.FUND_SALES;
  el.innerHTML = head('שיחה ב-4 צעדים', 'שיחה קצרה, אישית ומבוססת עובדות. בלי להשמיץ את ' + K.model.M.name + '.') +
    '<ol class="steps box">' + K.common.STEPS.map((s, i) => '<li><h3>' + esc(s[0]) + '</h3><p class="note">' + esc(s[1]) + '</p>' + say(S.steps[i]) + '</li>').join('') + '</ol>';
});
