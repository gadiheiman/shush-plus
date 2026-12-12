/* לשונית "שיחת שימור": בוחרים סיבה ומקבלים תסריט, עם הנתונים של המרפאה שנבחרה */
window.V = window.V || {};
window.V.talk = (function () {
  const { esc, list } = window.U;
  let chosen = null;

  /** הסיבה שתיבחר כברירת מחדל: המובילה בשליטתנו במרפאה, אם יש לה תסריט */
  function defaultKey(c) {
    const keys = window.PLAYBOOK.scripts.map((s) => s.key);
    const top = c ? c.reasons.find((r) => keys.includes(r.r)) : null;
    return top ? top.r : keys[0];
  }

  /** כפתורי הסיבות, עם מספר העוזבים במרפאה */
  function chips(c) {
    const count = {};
    (c ? c.reasons : []).forEach((r) => { count[r.r] = r.n; });
    return '<div class="chips" role="group" aria-label="סיבת העזיבה">' +
      window.PLAYBOOK.scripts.map((s) => '<button type="button" class="chip" data-k="' + esc(s.key) + '" aria-pressed="' + (s.key === chosen) + '">' +
        esc(s.label) + (count[s.key] ? '<span class="n">' + count[s.key] + '</span>' : '') + '</button>').join('') + '</div>';
  }

  /** הנתונים מהמרפאה שתומכים בשיחה */
  function facts(s, c) {
    if (!c) return '<p class="note">בחרו מרפאה למעלה, וכאן יופיע מה יש למבוטח במרפאה ומה חסר אצל המתחרים.</p>';
    const parts = [];
    if (s.show.includes('have') && c.have.length) parts.push('<h3>מה יש לו כאן</h3>' + window.V.docs.haveList(c, 6));
    if (s.show.includes('compWait') && c.compWait.length) parts.push('<h3>אצל המתחרים מחכים</h3>' + list(c.compWait));
    if (s.show.includes('gaps') && c.gaps.length) parts.push('<h3>להיות כנים: איפה המתחרים קרובים יותר</h3>' + list(c.gaps));
    return parts.join('<div style="height:12px"></div>') || '<p class="note">אין נתונים נוספים למרפאה הזו.</p>';
  }

  /** התסריט עצמו */
  function script(s, c) {
    const sub = c ? (c.reasons.find((r) => r.r === s.key) || {}).sub : null;
    return '<div class="box script">' +
      '<div class="step"><h3>מה שומעים</h3><p>' + esc(s.hear) + '</p>' + (sub && sub.length ? '<p class="note">במרפאה הזו: ' + sub.map((x) => esc(x[0]) + ' (' + x[1] + ')').join(' · ') + '</p>' : '') + '</div>' +
      '<div class="step"><h3>פותחים כך</h3><p class="say">"' + esc(s.open) + '"</p></div>' +
      '<div class="step"><h3>שואלים</h3>' + list(s.ask) + '</div>' +
      '<div class="step"><h3>מה אפשר להציע</h3>' + list(s.offer) + '</div>' +
      '<div class="step warn"><h3>לא לעשות</h3><p>' + esc(s.avoid) + '</p></div></div>';
  }

  /** ציור הלשונית */
  function render(el, c) {
    const keys = window.PLAYBOOK.scripts.map((s) => s.key);
    if (!chosen || !keys.includes(chosen)) chosen = defaultKey(c);
    const s = window.PLAYBOOK.scripts.find((x) => x.key === chosen);
    el.innerHTML = '<div><h2>שיחת שימור</h2><p class="note">מבוטח אומר שהוא עובר קופה? בחרו את הסיבה ששמעתם.' +
      (c ? ' המספר ליד הסיבה = עוזבים מ' + esc(c.name) + ' בשנה האחרונה.' : '') + '</p></div>' +
      chips(c) +
      '<div class="grid2">' + script(s, c) + '<div class="box">' + facts(s, c) + '</div></div>' +
      '<div class="box"><h3>בכל שיחה</h3>' + list(window.PLAYBOOK.rules) + '</div>';
    if (c) window.V.docs.bind(el, c);
    el.querySelectorAll('button.chip').forEach((b) => b.addEventListener('click', () => { chosen = b.dataset.k; render(el, c); }));
  }

  /** מאפס את הבחירה כשמחליפים מרפאה */
  function reset() { chosen = null; }

  return { render, reset };
})();
