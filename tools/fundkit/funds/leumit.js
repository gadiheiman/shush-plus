/* leumit.js – נרמול נתוני לאומית (leumit.co.il, 29.10.2026, אומת 15.11 ו-10-11.12.2026) למבנה האחיד */
const { loadWindow, hours, svc } = require('../lib.js');

/** ממיר את הנתונים הגולמיים של לאומית */
module.exports = function (raw) {
  const W = loadWindow(['localities', 'centers', 'doctors', 'outer', 'services', 'insights'].map((f) => raw + '/' + f + '.js'));
  const L = W.LEUMIT;
  const by = (arr, f) => arr.reduce((m, x) => ((m[f(x)] = m[f(x)] || []).push(x), m), {});
  const C = by(L.centers, (c) => c.c), U = by(L.urgent, (u) => u.c), O = by(L.outer, (o) => o.c);
  const P = by(L.pharmacies.map(([c, n, inC]) => ({ c, n, inC: !!inC })), (p) => p.c);
  const docSet = new Set(L.doctorCities || []);

  /** מרכז במבנה האחיד */
  const center = (c) => ({ n: c.n, t: c.c, a: c.a, p: c.p, h: hours(c.h), s: c.s || [], dr: c.drT });

  const towns = L.localities.map((l) => {
    const c = C[l.name] || [], u = U[l.name] || [], o = O[l.name] || [], p = P[l.name] || [];
    const dr = (L.doctors || {})[l.name];
    const lvl = c.length ? 'center' : (p.length || o.length || u.length || docSet.has(l.name)) ? 'partial' : 'none';
    const facts = [];
    if (dr) facts.push(dr[0] == null ? 'בחיפוש הרופאים: ' + dr[2] + ' רופאים' : 'בחיפוש הרופאים: ' + dr[0] + ' רופאי לאומית, ' + dr[1] + ' רופאי שב"ן בתשלום');
    o.forEach((x) => facts.push('מכון/מטפל: ' + x.n + ' · ' + x.f.join(', ')));
    return {
      n: l.name, adm: l.sub || 'ללא מנהלת', lvl, centers: c.map(center),
      docs: c.reduce((a, x) => a + (x.drT || 0), 0), lab: c.filter((x) => (x.s || []).some((s) => /מעבדה|דיגום/.test(s))).length,
      pharm: p.length, urgent: u.length, pts: c.length + u.length + o.length + p.length, facts,
      note: '', nearUrgent: null, near: null, waits: []
    };
  });

  const services = [];
  L.centers.forEach((c) => (c.s || []).forEach((s) => services.push(svc('שירותים במרכזים', s, c.c, c.a, c.p, '', c.n))));
  L.outer.forEach((o) => services.push(svc('מכונים ומטפלים', o.n, o.c, o.a, '', '', o.f.join(', '))));
  L.pharmacies.forEach(([c, n, inC]) => services.push(svc('בתי מרקחת', n, c, '', '', '', inC ? 'בתוך מרכז לאומית' : 'בהסדר')));

  const TAG = { bad: 'gap', warn: 'gap', good: 'strength', info: 'structure' };
  return {
    fund: 'leumit', name: 'לאומית', date: '11.12.2026',
    source: { t: 'אתר לאומית: מרכזים, רופאים, מוקדים, בתי מרקחת ושירותי חוץ', url: 'https://www.leumit.co.il', date: '29.10.2026, אומת 15.11 ו-10-11.12.2026' },
    towns, centers: L.centers.map(center),
    urgent: L.urgent.map((u) => ({ n: u.n, t: u.c, a: u.a, p: u.p, h: hours(u.h), op: 'בהסדר' })),
    urgentNational: L.urgentNational || [],
    services,
    waits: null,
    waitsNote: 'לאומית לא מפרסמת באתר זמני המתנה לרופאים מומחים.',
    workshops: L.workshops.list.map((n) => ({ n, where: 'זום או פרונטלי', when: '', info: '', price: /ללא עלות/.test(n) ? 'ללא עלות' : '' })),
    workshopsNote: L.workshops.model + (L.workshops.extras ? ' עוד: ' + L.workshops.extras.join(' · ') + '.' : ''),
    insights: W.LM.INSIGHTS.map((i) => ({ k: TAG[i.tag[1]] || 'structure', h: i.title, p: i.items.join(' ') }))
  };
};
