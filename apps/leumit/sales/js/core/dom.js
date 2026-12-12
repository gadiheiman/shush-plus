// עזרי DOM קטנים – יצירת אלמנטים בלי innerHTML לא מבוקר
window.LM = window.LM || {};

/**
 * יוצר אלמנט.
 * @param {string} tag שם התגית, אפשר עם מחלקות: "div.card.big"
 * @param {object} [attrs] מאפיינים; on* = מאזיני אירועים
 * @param {...(Node|string|Array)} children ילדים
 */
LM.h = function (tag, attrs, ...children) {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) {
    children.unshift(attrs); attrs = null;
  }
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className += ' ' + v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  LM.append(el, children);
  return el;
};

/** מוסיף ילדים (כולל מערכים מקוננים) לאלמנט */
LM.append = function (el, children) {
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
};

/** תגית מצב צבעונית */
LM.tag = (text, kind) => LM.h('span.tag.' + (kind || 'info'), text);

/** מספר בפונט נתונים */
LM.num = (n) => LM.h('span.num', String(n));

/** כותרת מקטע אחידה */
LM.sectionHead = (eyebrow, title, sub) =>
  LM.h('div.section-head', LM.h('span.eyebrow', eyebrow), LM.h('h2', title), sub ? LM.h('p.muted', sub) : null);
