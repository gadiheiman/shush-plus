/* sales/objections.js – טאב "התנגדויות": מה המבוטח אומר ומה עונים */
K.router.add('sale-objections', function (el) {
  const { esc, head } = K.dom;
  el.innerHTML = head('התנגדויות', 'מה עונים כשהמבוטח מהסס. לחיצה על משפט פותחת את התשובה.') +
    '<div class="box">' + window.FUND_SALES.objections.map((o, i) => '<details class="obj"' + (i === 0 ? ' open' : '') + '><summary>"' + esc(o.q) + '"</summary><p>' + esc(o.a) + '</p></details>').join('') + '</div>';
});
