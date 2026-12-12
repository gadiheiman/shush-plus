// חלון המעבר הנוכחי: ספירה לאחור עד סוף ההגשה, לוח מועדים ושלבי המעבר
window.LM = window.LM || {};

/** מחזיר את חלון ההגשה הפעיל לתאריך נתון */
LM.currentWindow = function (today) {
  const w = window.SALES.windows.find(([, end]) => today <= new Date(end + 'T23:59:59'));
  return w || window.SALES.windows[window.SALES.windows.length - 1];
};

/** תאריך בפורמט ישראלי */
LM.fmtDate = (iso) => iso.split('-').reverse().join('.');

LM.renderSwitchWindow = function (root) {
  const today = new Date();
  const [, end, effective] = LM.currentWindow(today);
  const days = Math.max(0, Math.ceil((new Date(end + 'T23:59:59') - today) / 86400000));

  const countdown = LM.h('div.card.countdown',
    LM.h('span', 'נשארו להגשה בחלון הנוכחי'),
    LM.h('b.num', String(days)),
    LM.h('span', `ימים. מי שמגיש עד ${LM.fmtDate(end)} עובר לכללית ב-${LM.fmtDate(effective)}.`));

  const timeline = LM.h('div.card',
    LM.h('h3', 'מועדי המעבר'),
    LM.h('ul.timeline', window.SALES.windows.map(([s, e, eff]) =>
      LM.h('li' + (e === end ? '.now' : ''), LM.h('span', `הגשה ${LM.fmtDate(s)} עד ${LM.fmtDate(e)}`), LM.h('span', `בתוקף מ-${LM.fmtDate(eff)}`)))));

  const steps = LM.h('div.card',
    LM.h('h3', 'איך עוברים, ב-3 צעדים'),
    LM.h('ol.steps',
      LM.h('li', 'מגישים בקשה באתר ביטוח לאומי או בסניף דואר (עם תעודת זהות).'),
      LM.h('li', 'מגיעים למרפאת כללית עם אישור הרישום, משלימים הצטרפות ומקבלים כרטיס.'),
      LM.h('li', 'מצטרפים לביטוח המשלים תוך 90 יום כדי לשמור על הוותק.')),
    LM.h('p.note', 'אפשר לעבור עד פעמיים ב-12 חודשים. את המעבר של ילדים עד גיל 18 מגיש ההורה.'));

  root.appendChild(LM.h('div.window-grid', LM.h('div', { style: 'display:grid;gap:14px' }, countdown, steps), timeline));
};
