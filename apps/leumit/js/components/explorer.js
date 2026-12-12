// סייר ישובים: טבלת 183 הישובים עם סינון ופאנל פרטים
window.LM = window.LM || {};

LM.LEVELS = {
  center: ['יש מרכז', 'ok'],
  partial: ['נוכחות חלקית', 'warn'],
  none: ['אין נוכחות', 'bad']
};

/** טקסט פיצול רופאים: לאומית / שב"ן, או סה"כ כשאין פיצול */
LM.doctorSplit = (r) => {
  if (!r.dr) return r.doc ? 'יש' : '–';
  return r.dr[0] === null ? `${r.dr[2]} סה"כ` : `${r.dr[0]} / ${r.dr[1]}`;
};

/** תא נקודה (יש/אין) */
LM.dotCell = (on, title) => LM.h('td.c', LM.h('span.dot' + (on ? '.on' : ''), { title, 'aria-label': title }));

LM.renderExplorer = function (root) {
  const rows = LM.model.rows;
  const state = { q: '', sub: 'הכל', level: 'הכל', selected: null };

  const subs = ['הכל', ...new Set(rows.map((r) => r.sub))];
  const search = LM.h('input', { type: 'search', id: 'loc-search', placeholder: 'חיפוש ישוב…', oninput: (e) => { state.q = e.target.value.trim(); draw(); } });
  const subSel = LM.h('select', { id: 'loc-sub', onchange: (e) => { state.sub = e.target.value; draw(); } }, subs.map((s) => LM.h('option', { value: s }, s === 'הכל' ? 'כל המנהלות' : s)));
  const lvlSel = LM.h('select', { id: 'loc-level', onchange: (e) => { state.level = e.target.value; draw(); } },
    LM.h('option', { value: 'הכל' }, 'כל רמות הנוכחות'), Object.entries(LM.LEVELS).map(([k, v]) => LM.h('option', { value: k }, v[0])));
  const count = LM.h('span.count');
  const tbody = LM.h('tbody');
  const detail = LM.h('div');

  root.appendChild(LM.h('div.toolbar', search, subSel, lvlSel, count));
  root.appendChild(LM.h('div.table-wrap.tall', LM.h('table',
    LM.h('thead', LM.h('tr', ['ישוב', 'מנהלת', 'מצב', 'מרכזים', 'בית מרקחת', 'רפואה דחופה', 'מכונים/מטפלים', 'רופאים לאומית / שב"ן'].map((t) => LM.h('th', t)))),
    tbody)));
  root.appendChild(detail);

  /** סינון ושרטוט הטבלה */
  function draw() {
    const list = rows
      .filter((r) => (state.sub === 'הכל' || r.sub === state.sub) && (state.level === 'הכל' || r.level === state.level) && (!state.q || r.name.includes(state.q)))
      .sort((a, b) => rank(b) - rank(a) || a.name.localeCompare(b.name, 'he'));
    count.textContent = `${list.length} ישובים`;
    tbody.replaceChildren(...list.map(rowEl));
  }

  /** ניקוד מיון: יותר נוכחות → גבוה יותר */
  function rank(r) { return r.centers.length * 100 + r.outer.length + r.pharm.length * 2 + r.urgent.length * 5 + (r.doc ? 1 : 0); }

  function rowEl(r) {
    const [label, kind] = LM.LEVELS[r.level];
    const tr = LM.h('tr.clickable' + (state.selected === r.name ? '.selected' : ''), { tabindex: 0, onclick: () => select(r), onkeydown: (e) => { if (e.key === 'Enter') select(r); } },
      LM.h('td', LM.h('b', r.name)), LM.h('td', r.sub), LM.h('td', LM.tag(label, kind)),
      LM.h('td.c.num', r.centers.length || '–'), LM.h('td.c.num', r.pharm.length || '–'), LM.h('td.c.num', r.urgent.length || '–'),
      LM.h('td.c.num', r.outer.length || '–'), LM.h('td.c.num', LM.doctorSplit(r)));
    return tr;
  }

  function select(r, quiet) {
    state.selected = r.name;
    detail.replaceChildren(LM.renderLocalityDetail(r));
    draw();
    if (!quiet) detail.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /** חשיפה לרכיבים אחרים (מפת הכיסוי): בחירת ישוב לפי שם */
  LM.selectLocality = (name) => {
    const r = rows.find((x) => x.name === name);
    if (!r) return;
    state.q = ''; state.sub = 'הכל'; state.level = 'הכל';
    search.value = ''; subSel.value = 'הכל'; lvlSel.value = 'הכל';
    select(r);
  };

  select(rows.find((r) => r.name === 'נתניה'), true);
};
