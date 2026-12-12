/* לשונית "רגעי אמת": הרגעים שבהם מבוטח מחליט אם להישאר – מי פונה, מתי ומה אומרים */
window.V = window.V || {};
window.V.moments = (function () {
  const { esc, list } = window.U;

  /** כרטיס רגע אחד */
  function card(m) {
    return '<div class="box"><h3>' + esc(m.t) + '</h3>' +
      '<div class="meta"><span><b>מי:</b> ' + esc(m.who) + '</span><span><b>מתי:</b> ' + esc(m.when) + '</span></div>' +
      '<div class="quote">"' + esc(m.say) + '"</div>' +
      '<p class="note" style="margin-bottom:4px">לוודא:</p>' + list(m.check) + '</div>';
  }

  /** שורת הקשר מהמרפאה: גילאי המצטרפים ולמה מצטרפים */
  function context(c) {
    if (!c) return '';
    const why = c.joinWhy.slice(0, 3).map((x) => esc(x[0]) + ' (' + x[1] + ')').join(' · ');
    return '<div class="box"><h3>' + esc(c.name) + '</h3><p>' + window.U.num(c.joined) + ' מצטרפים חדשים בשנה האחרונה – כל אחד מהם צריך את שיחת 90 הימים.' +
      (why ? '<br><span class="note">למה הצטרפו: ' + why + '. כדאי לחזק את זה בשיחה.</span>' : '') + '</p></div>';
  }

  /** ציור הלשונית */
  function render(el, c) {
    el.innerHTML = '<div><h2>רגעי אמת</h2><p class="note">שימור מתחיל לפני שהמבוטח חושב לעזוב. אלה הרגעים שבהם פנייה יזומה עושה את ההבדל.</p></div>' +
      context(c) + '<div class="cards">' + window.PLAYBOOK.moments.map(card).join('') + '</div>';
  }

  return { render };
})();
