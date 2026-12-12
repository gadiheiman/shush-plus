// כרטיסי יעד: איפה ללאומית חסר שירות, עם סינון לפי סוג הפער
window.LM = window.LM || {};

LM.TARGET_TYPES = {
  all: 'הכל',
  nocenter: 'אין מרכז לאומית',
  nourgent: 'אין רפואה דחופה',
  thin: 'מרכז "על הנייר"'
};

LM.renderTargets = function (root) {
  const targets = window.SALES.targets;
  let active = 'all';
  const grid = LM.h('div.targets');
  const buttons = Object.entries(LM.TARGET_TYPES).map(([k, label]) =>
    LM.h('button.filter', { type: 'button', 'aria-pressed': String(k === active), onclick: () => setFilter(k) }, label));

  root.appendChild(LM.h('div.filters', buttons));
  root.appendChild(grid);

  /** עדכון הסינון והכפתורים */
  function setFilter(k) {
    active = k;
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(Object.keys(LM.TARGET_TYPES)[i] === k)));
    draw();
  }

  /** כרטיס יעד יחיד */
  function card(t) {
    return LM.h('article.card.target.' + t.type,
      LM.h('span.badge', LM.TARGET_TYPES[t.type]),
      LM.h('h3', t.city),
      LM.h('span.area', t.area),
      LM.h('ul', t.gap.map((g) => LM.h('li', g))),
      LM.h('p.hook', t.hook));
  }

  function draw() {
    grid.replaceChildren(...targets.filter((t) => active === 'all' || t.type === active).map(card));
  }
  draw();
};
