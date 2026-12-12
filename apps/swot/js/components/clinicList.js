/* clinicList.js – מסך הפתיחה: חיפוש מרפאה בלבד. התוצאות מופיעות תוך כדי הקלדה, ובחירה מובילה לדף המרפאה. */
window.ClinicList = (() => {
  const MAX = 8;   // מספר הצעות מרבי

  /** האם מרפאה מתאימה לכל מילות החיפוש (שם, יישוב, כתובת, מנהל/ת) */
  function match(c, words) {
    const hay = [c.name, c.town, c.addr, c.manager, c.type].join(' ');
    return words.every(w => hay.includes(w));
  }
  /** הצעות לפי הטקסט */
  function suggest(q) {
    const words = q.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return Store.data.clinics.filter(c => match(c, words))
      .sort((a, b) => (b.name.startsWith(words[0]) - a.name.startsWith(words[0])) || a.name.localeCompare(b.name, 'he')).slice(0, MAX);
  }
  /** שורת הצעה אחת */
  function item(c, i) {
    return `<li role="option" id="sg-${i}" aria-selected="${i === 0}"><a href="#clinic/${c.code}"><b>${Fmt.esc(c.name)}</b><span>${Fmt.esc(c.type)} · ${Fmt.esc(c.town)} · ${Fmt.esc(c.addr)}</span></a></li>`;
  }
  /** ציור ההצעות */
  function draw(q) {
    const list = suggest(q), ul = document.getElementById('sg');
    ul.innerHTML = list.map(item).join('') || (q.trim() ? '<li class="sg-empty">לא נמצאה מרפאה. נסו שם יישוב או חלק משם המרפאה.</li>' : '');
    ul.hidden = !q.trim();
    return list;
  }
  /** שורת מרפאה בסגנון ספר חשבונות (משמשת בדף היישוב) */
  function row(c) {
    const sv = c.px[0];
    const meta = [c.type, c.insured ? Fmt.num(c.insured) + ' מבוטחים' : '', sv ? 'סקר ' + sv[1] : ''].filter(Boolean).join(' · ');
    return FlowStats.row({ href: '#clinic/' + c.code, title: Fmt.esc(c.name), meta: Fmt.esc(meta), f: c.flow && c.flow[Store.state.per] });
  }
  /** מסך פתיחה עם תוכן: מאזן המחוז, ומי צריכה תשומת לב ומי מובילה (לפי התקופה שנבחרה למעלה) */
  function overview() {
    const D = Store.data, per = Store.state.per;
    const withFlow = D.clinics.filter(c => c.flow && c.flow[per]);
    const by = (dir) => withFlow.slice().sort((a, b) => dir * (a.flow[per].b - b.flow[per].b)).slice(0, 5);
    return `<section class="panel district landing"><h2>מאזן המחוז</h2>${FlowStats.hero(D.dflow)}</section>
      <div class="landing-cols"><section class="panel"><h2>צריכות תשומת לב</h2>${by(1).map(row).join('')}</section>
      <section class="panel"><h2>מובילות</h2>${by(-1).map(row).join('')}</section></div>`;
  }
  function render(root) {
    root.innerHTML = `<section class="finder">
      <h1>איזו מרפאה?</h1>
      <p>שם המרפאה, היישוב, הרחוב או שם המנהל/ת</p>
      <div class="sbox"><input id="q" type="search" autocomplete="off" placeholder="לדוגמה: לב נתניה, טייבה, הרצל" aria-label="חיפוש מרפאה" aria-controls="sg">
      <ul id="sg" class="sg" role="listbox" hidden></ul></div>
      <p class="fine">155 מרפאות ומרכזים בניתוח · אפשר גם לבחור <a href="#towns">לפי יישוב</a></p></section>` + overview();
    const q = document.getElementById('q');
    let list = [];
    q.value = Store.state.q || '';
    if (q.value) list = draw(q.value);
    q.addEventListener('input', () => { Store.state.q = q.value; list = draw(q.value); });
    q.addEventListener('keydown', e => { if (e.key === 'Enter' && list[0]) location.hash = 'clinic/' + list[0].code; });
    q.focus();
  }
  return { render, row };
})();
