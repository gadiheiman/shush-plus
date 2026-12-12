/* flowStats.js – תצוגת מצטרפים / עוזבים / מאזן.
   הרכיב המרכזי: "סרגל זרימה" – פס אחד מפוצל, ירוק למצטרפים ואדום לעוזבים, והמאזן כמספר בולט לצידו. */
window.FlowStats = (() => {
  const PERIODS = { last: 'תקופה אחרונה', ytd: 'מתחילת השנה' };

  /** סכום זרימות של כמה מרפאות */
  function sum(clinics, per) {
    return clinics.reduce((a, c) => {
      const f = c.flow && c.flow[per];
      if (f) { a.j += f.j; a.l += f.l; a.b += f.b; a.n++; a.lbl = f.lbl; }
      return a;
    }, { j: 0, l: 0, b: 0, n: 0, lbl: '' });
  }

  /** מספר מאזן צבוע לפי הסימן */
  function net(b, cls = '') {
    return `<b class="net ${Fmt.tone(b)} ${cls}">${Fmt.signed(b)}</b>`;
  }

  /** סרגל זרימה: פס מפוצל לפי היחס בין מצטרפים לעוזבים, עם המספרים בקצוות */
  function bar(f) {
    if (!f) return '<span class="fine">אין נתוני מאזן</span>';
    const tot = f.j + f.l || 1, pj = Math.round(f.j / tot * 100);
    return `<div class="fbar" role="img" aria-label="${f.j} הצטרפו, ${f.l} עזבו">
      <span class="fj">${Fmt.num(f.j)}<small> הצטרפו</small></span>
      <span class="ftrack"><i class="tj" style="width:${pj}%"></i><i class="tl" style="width:${100 - pj}%"></i></span>
      <span class="fl">${Fmt.num(f.l)}<small> עזבו</small></span></div>`;
  }

  /** שורה ברשימה: שם ופרטים מימין, מאזן משמאל, וסרגל הזרימה מתחת */
  function row({ href, title, meta, f, extra = '' }) {
    return `<a class="lrow" href="${href}">
      <span class="lr-main"><span class="lr-t">${title}</span><span class="lr-m">${meta}</span></span>
      ${f ? net(f.b) : ''}
      <span class="lr-bar">${bar(f)}</span>${extra}</a>`;
  }

  /** מאזן בתקופה הנבחרת, ובתקופה האחרונה גם אשתקד */
  function current(flow) {
    if (!flow) return bar(null);
    const f = flow[Store.state.per];
    return bar(f);
  }

  /** כותרת מאזן גדולה: מספר מרכזי, סרגל זרימה ושתי השוואות קטנות */
  function hero(flow) {
    if (!flow) return '<p class="fine">אין נתוני מאזן בדשבורד.</p>';
    const per = Store.state.per, f = flow[per];
    const other = per === 'last' ? flow.ytd : flow.last;
    const otherLbl = per === 'last' ? 'מתחילת השנה' : 'בתקופה האחרונה';
    const cmp = [
      flow.prev && per === 'last' ? `<span>אשתקד ${Fmt.esc(flow.prev.lbl)}: ${net(flow.prev.b, 'sm')}</span>` : '',
      `<span>${otherLbl}: ${net(other.b, 'sm')}</span>`,
    ].join('');
    return `<div class="fhero"><div class="fh-top"><div>${net(f.b, 'xl')}<span class="fh-l">${Fmt.esc(f.lbl)}</span></div>
      <div class="fh-cmp">${cmp}</div></div>${bar(f)}</div>`;
  }

  /** השוואה שנתית קצרה */
  function yoy(flow) {
    if (!flow || !flow.prev) return '';
    const d = flow.last.b - flow.prev.b;
    const word = d > 0 ? `<b class="good">שיפור של ${d}</b>` : d < 0 ? `<b class="bad">ירידה של ${-d}</b>` : '<b>ללא שינוי</b>';
    return `<p class="yoy">${Fmt.esc(flow.last.lbl)} מול ${Fmt.esc(flow.prev.lbl)}: ${word}</p>`;
  }

  // טווחי טבלת התקופות
  const RANGES = { ytd: 'מתחילת שנה', y1: 'שנה אחרונה', y2: 'שנתיים' };
  function slice(flow, range) {
    if (range === 'ytd') return flow.hist.slice(-flow.ytd.n);
    if (range === 'y1') return flow.hist.slice(-6);
    return flow.hist;
  }
  /** טבלת תקופות: עמודה לכל תקופה, סה״כ מודגש */
  function table(flow, range) {
    const h = slice(flow, range);
    const tot = h.reduce((a, x) => [a[0] + x[1], a[1] + x[2], a[2] + x[3]], [0, 0, 0]);
    const row = (name, i, fmt, cls) => `<tr class="${cls}"><th>${name}</th><td class="tot">${fmt(tot[i])}</td>${h.slice().reverse().map(x => `<td>${fmt(x[i + 1])}</td>`).join('')}</tr>`;
    const nb = v => `<span class="${Fmt.tone(v)}">${Fmt.signed(v)}</span>`;
    return `<div class="seg sm pt-tabs" role="group" aria-label="טווח">${Object.entries(RANGES).map(([k, l]) =>
        `<button type="button" data-range="${k}" aria-pressed="${k === range}">${l}</button>`).join('')}</div>
      <div class="scroll"><table class="ptable"><thead><tr><th></th><th class="tot">סה״כ</th>${h.slice().reverse().map(x => `<th>${Fmt.esc(x[0])}</th>`).join('')}</tr></thead>
      <tbody>${row('מצטרפים', 0, Fmt.num, 'rj')}${row('עוזבים', 1, Fmt.num, 'rl')}${row('מאזן', 2, nb, 'rb')}</tbody></table></div>`;
  }
  /** כרטיס מאזן מלא לדף יישוב או מרפאה */
  function card(root, flow, title) {
    if (!flow) return `<section class="panel"><h2>${title}</h2>${hero(null)}</section>`;
    return `<section class="panel"><h2>${title}</h2>${hero(flow)}${yoy(flow)}
      <details class="ptd"><summary>פירוט לפי תקופות</summary><div class="ptwrap">${table(flow, 'ytd')}</div></details></section>`;
  }
  function bind(root, flow) {
    root.querySelectorAll('.ptwrap').forEach(w => w.addEventListener('click', e => {
      const b = e.target.closest('button[data-range]'); if (!b) return;
      w.innerHTML = table(flow, b.dataset.range);
    }));
  }
  /** תאימות לאחור: קוביות → סרגל זרימה */
  const boxes = f => bar(f);
  return { PERIODS, sum, net, bar, row, current, hero, card, bind, boxes };
})();
