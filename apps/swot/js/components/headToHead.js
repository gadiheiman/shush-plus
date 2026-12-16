/* headToHead.js – מסך "ראש בראש": מול מי מדברים היום?
   בוחרים יישוב וקופה מתחרה, ומקבלים: משפט פתיחה, איפה אנחנו מנצחים, מה יגידו ומה לענות, והשוואה מהירה.
   הנתונים מחושבים מראש בבנייה (build/h2h.py) ונמצאים ב-SWOT_DATA.h2h. כתובת: #h2h/יישוב/קופה */
window.HeadToHead = (() => {
  const RIVALS = ['מכבי', 'מאוחדת', 'לאומית'];

  /** היישובים לבחירה – מהגדול לקטן */
  function towns() {
    const have = Store.data.h2h || {};
    return Store.data.towns.filter(t => have[t.town]).sort((a, b) => ((b.market || [])[0] || 0) - ((a.market || [])[0] || 0)).map(t => t.town);
  }

  /** המתחרה הגדולה ביישוב (ברירת מחדל) */
  function mainRival(town) {
    const m = (Store.town(town) || {}).market;
    if (!m) return RIVALS[0];
    return RIVALS[[m[2], m[3], m[4]].indexOf(Math.max(m[2] || 0, m[3] || 0, m[4] || 0))] || RIVALS[0];
  }

  /** פירוק הכתובת: יישוב וקופה, עם ברירות מחדל */
  function pick(arg) {
    const [t, r] = (arg || '').split('/');
    const list = towns();
    const town = list.includes(t) ? t : list[0];
    return { town, rival: RIVALS.includes(r) ? r : mainRival(town) };
  }

  /** בוררי יישוב וקופה */
  function controls(town, rival) {
    const opts = towns().map(t => `<option${t === town ? ' selected' : ''}>${Fmt.esc(t)}</option>`).join('');
    const seg = RIVALS.map(r => `<button type="button" data-r="${r}" aria-pressed="${r === rival}">מול ${r}</button>`).join('');
    return `<div class="hh-ctl no-print"><label class="hh-town"><span>יישוב</span><select id="hh-town">${opts}</select></label>
      <div class="seg" role="group" aria-label="קופה מתחרה">${seg}</div></div>`;
  }

  /** משפט הפתיחה לשיחה */
  function opening(x) {
    return `<section class="hh-open"><span class="hh-tag">משפט פתיחה</span><p>${Fmt.esc(x.open)}</p></section>`;
  }

  /** "איפה אנחנו מנצחים" – שורה לכל ניצחון, הפירוט נפתח בלחיצה */
  function wins(x, ctx) {
    if (!x.win.length) return '';
    const rows = x.win.map(w => `<details class="hh-row"><summary><span>${Fmt.esc(w.h)}</span><b>${Fmt.esc(w.n || '')}</b></summary>
      <p>${Fmt.esc(w.t)}</p>${Feedback.pointLink(ctx, 'S', { h: `ראש בראש מול ${ctx.rival}: ${w.h}`, t: w.t })}</details>`).join('');
    return `<section class="panel hh-win"><div class="ph"><h2>איפה אנחנו מנצחים</h2><span class="fine">לחיצה לפירוט</span></div>${rows}</section>`;
  }

  /** "מה יגידו לך, ומה לענות" – תשובה רק כשיש לה נתון */
  function claims(x, ctx) {
    if (!x.claims.length) return '';
    const rows = x.claims.map(c => `<div class="hh-claim"><p class="hh-say">${Fmt.esc(c.h)}</p><p class="fine">${Fmt.esc(c.t)}</p>
      ${c.a ? `<p class="hh-ans"><span>מה לענות</span>${Fmt.esc(c.a)}</p>` : '<p class="hh-ans none">אין תשובה מהנתונים. כדאי לבדוק מול צוות המרפאה.</p>'}
      ${Feedback.pointLink(ctx, 'W', { h: `ראש בראש מול ${ctx.rival}: ${c.h}`, t: c.t })}</div>`).join('');
    return `<section class="panel hh-claims"><div class="ph"><h2>מה יגידו לך, ומה לענות</h2></div>${rows}</section>`;
  }

  /** השוואה מהירה ביישוב, כללית מול המתחרה */
  function table(x, rival) {
    const v = n => (n === null || n === undefined ? '–' : Fmt.esc(n));
    const better = r => { const a = parseFloat(r[1]), b = parseFloat(r[2]); if (isNaN(a) || isNaN(b) || a === b) return ''; const low = r[0].startsWith('משלים'); return (low ? a < b : a > b) ? 'hh-lead-cl' : 'hh-lead-rv'; };
    const rows = x.table.map(r => `<tr class="${better(r)}"><td>${Fmt.esc(r[0])}</td><td>${v(r[1])}</td><td>${v(r[2])}</td></tr>`).join('');
    return `<section class="panel hh-table"><div class="ph"><h2>השוואה מהירה ביישוב</h2></div>
      <table class="t"><thead><tr><th></th><th>כללית</th><th>${rival}</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="fine">מודגש: מי שמובילה בשורה. משלים: מחיר לחודש למשפחה של 4 ברובד העליון.</p></section>`;
  }

  /** ציור המסך */
  function render(root, arg) {
    const { town, rival } = pick(arg);
    const x = ((Store.data.h2h || {})[town] || {})[rival];
    if (!x) { root.innerHTML = '<p class="empty">אין נתונים ליישוב הזה.</p>'; return; }
    const ctx = { town, rival };
    const who = x.share != null ? `${rival} מבטחת ${x.share}% מתושבי ${Fmt.esc(town)}${x.people ? `, כ-${Fmt.num(x.people)} איש` : ''}.` : '';
    root.innerHTML = `<header class="phead"><h1>ראש בראש</h1><p>מול מי מדברים היום?</p></header>
      ${controls(town, rival)}
      <p class="hh-who">${who}</p>
      ${opening(x)}
      <div class="hh-grid">${wins(x, ctx)}${claims(x, ctx)}</div>
      ${table(x, rival)}
      <div class="hh-tools no-print"><button type="button" class="hh-print">הדפסה</button></div>
      <p class="fine">הכול מחושב מנתוני ה-SWOT (מקורות בדף "מקורות"). נתונים 16.12.2026, יש לאמת לפני שימוש מול מבוטח.</p>`;
    bind(root, town, rival);
  }

  /** החלפת יישוב או קופה – מעדכנת את הכתובת, והניתוב מצייר מחדש */
  function bind(root, town, rival) {
    root.querySelector('#hh-town').addEventListener('change', e => { location.hash = `h2h/${e.target.value}/${mainRival(e.target.value)}`; });
    root.querySelector('.hh-print').addEventListener('click', () => window.print());
    root.querySelectorAll('.hh-ctl .seg button').forEach(b => b.addEventListener('click', () => { location.hash = `h2h/${town}/${b.dataset.r}`; }));
  }

  return { render };
})();
