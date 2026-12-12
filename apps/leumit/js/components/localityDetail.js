// פאנל פרטי ישוב: כל השירותים של לאומית בישוב שנבחר
window.LM = window.LM || {};

LM.renderLocalityDetail = function (r) {
  const h = LM.h;
  const block = (title, items, empty) =>
    h('div.block', h('h4', title), items.length ? h('ul.list' + (items.length > 8 ? '.scroll' : ''), items) : h('p.muted', empty));

  const centers = r.centers.map((c) => h('li', h('b', c.n), ` · ${c.a} · `, LM.num(c.p),
    h('div', LM.renderHoursGrid(c.h)), h('div.chips', c.s.map((s) => h('span.chip', s)))));
  const urgent = r.urgent.map((u) => h('li', h('b', u.n), ` · ${u.a} · `, LM.num(u.p), h('div.muted', u.h)));
  const pharm = r.pharm.map((p) => h('li', p.n, ' ', p.inC ? LM.tag('בתוך המרכז', 'ok') : LM.tag('בהסדר', 'info')));
  const outer = r.outer.map((o) => h('li', h('b', o.n), o.a && o.a !== '-' ? ` · ${o.a}` : '', h('div.muted', o.f.join(' · '))));

  const note = r.level === 'none'
    ? 'לא נמצאו מרכז, בית מרקחת, מוקד, ספק בהסדר או רופא של לאומית בישוב. התושבים נשענים על ישובים סמוכים, על *507 ועל רפואה מרחוק.'
    : r.doc && !r.centers.length ? 'בישוב יש רופאים במאגר החיפוש של לאומית (רופאי לאומית או רופאי שב"ן בהסדר), אך אין מרכז רפואי.' : null;

  return h('div.detail',
    h('div', h('span.eyebrow', r.sub), h('h3', r.name), note ? h('p.muted', note) : null,
      r.dr ? h('p', h('b', 'רופאים בחיפוש לאומית: '), r.dr[0] === null ? `${r.dr[2]} (ללא פיצול)` : `${r.dr[0]} רופאי לאומית · ${r.dr[1]} רופאי שב"ן בתשלום`) : null),
    h('div.detail-grid',
      block(`מרכזים רפואיים (${r.centers.length})`, centers, 'אין מרכז רפואי בישוב'),
      h('div.block',
        block(`רפואה דחופה (${r.urgent.length})`, urgent, 'אין מוקד בישוב'),
        block(`בתי מרקחת (${r.pharm.length})`, pharm, 'אין בית מרקחת בישוב')),
      block(`מכונים, מטפלים ומעבדות בהסדר (${r.outer.length})`, outer, 'אין ספקים בהסדר בישוב')));
};
