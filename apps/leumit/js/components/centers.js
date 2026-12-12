// כרטיסי מרכזים רפואיים: שעות, שירותים ותמהיל רופאים
window.LM = window.LM || {};

/** רשת שעות קבלה ל-7 ימים */
LM.renderHoursGrid = function (hoursStr) {
  const map = LM.model.parseHours(hoursStr);
  return LM.h('div.hours', LM.model.DAYS.map((d) => {
    const r = map[d];
    return LM.h('div' + (r.length ? '' : '.closed'), LM.h('b', d), r.length ? r.map((x) => LM.h('span.num', x)) : LM.h('span', 'סגור'));
  }));
};

/** פסי תמהיל רופאים לפי תחום */
LM.renderDoctorBars = function (dr) {
  const entries = Object.entries(dr).sort((a, b) => b[1] - a[1]);
  if (!entries.length) return LM.h('p.muted', 'לא מוצגים רופאים בדף המרכז');
  const max = entries[0][1];
  return LM.h('div.bars', entries.map(([k, v]) =>
    LM.h('div.bar', LM.h('span', k), LM.h('span.track', LM.h('span.fill', { style: `width:${(v / max) * 100}%` })), LM.h('span.num', v))));
};

LM.renderCenters = function (root) {
  const centers = [...LM.model.data.centers].sort((a, b) => b.drT - a.drT);
  const sortSel = LM.h('select', { id: 'center-sort', onchange: (e) => draw(e.target.value) },
    LM.h('option', { value: 'dr' }, 'מיון: מספר רופאים'), LM.h('option', { value: 'city' }, 'מיון: ישוב'), LM.h('option', { value: 'svc' }, 'מיון: מספר שירותים'));
  const grid = LM.h('div.centers');
  root.appendChild(LM.h('div.toolbar', sortSel));
  root.appendChild(grid);

  function draw(by) {
    const sorted = [...centers].sort((a, b) => by === 'city' ? a.c.localeCompare(b.c, 'he') : by === 'svc' ? b.s.length - a.s.length : b.drT - a.drT);
    grid.replaceChildren(...sorted.map(card));
  }

  function card(c) {
    const hasPharm = c.s.some((s) => s.includes('בית מרקחת'));
    return LM.h('article.center',
      LM.h('header', LM.h('h3', c.n), LM.h('span.muted', c.c)),
      LM.h('div.muted', c.a, ' · ', LM.num(c.p)),
      LM.h('div.chips', LM.tag(`${c.drT} רופאים`, c.drT >= 20 ? 'ok' : c.drT >= 8 ? 'info' : 'warn'), hasPharm ? LM.tag('בית מרקחת', 'ok') : LM.tag('אין בית מרקחת', 'bad')),
      LM.renderHoursGrid(c.h),
      LM.h('div.chips', c.s.map((s) => LM.h('span.chip', s))),
      LM.h('details', LM.h('summary', 'תמהיל רופאים'), LM.renderDoctorBars(c.dr)));
  }

  draw('dr');
};
