/* meuhedet.js – נרמול נתוני מאוחדת (אתר מאוחדת, 29.10–1.11.2026, אומת 10-11.12.2026) למבנה האחיד */
const { loadWindow, hours, svc } = require('../lib.js');

const INST = { M: 'של מאוחדת', I: 'עצמאי בהסדר', K: 'מכון בהסדר' };

/** ממיר את הנתונים הגולמיים של מאוחדת */
module.exports = function (raw) {
  const W = loadWindow([raw + '/data.js', raw + '/content.js']);
  const S = W.MAP_DATA.s, C = W.Content;
  /** שעות שהושלמו מדפי המרפאות (מרפאות שבחיפוש לא הופיעו להן שעות) */
  const fs = require('fs');
  const POI = fs.existsSync(raw + '/hours_poi.json') ? JSON.parse(fs.readFileSync(raw + '/hours_poi.json', 'utf8')) : {};

  /** רמת נוכחות לפי ההגדרה של הדף המקורי */
  const lvl = (r) => (r.cl && r.cl.length ? 'center' : (r.doc || r.in || r.nu || r.de || r.ur || (r.lb && r.lb.length) || r.ph) ? 'partial' : 'none');

  /** מרפאות היישוב עם השעות שלהן */
  const centers = (r) => (r.cl || []).map((c) => {
    const h = (r.hr || []).find((x) => x[0] === c[0]);
    return { n: c[0], t: r.n, a: c[1], p: c[2] || '', h: h ? hours(h[1]) : (POI[c[0]] || 'שעות לא פורסמו באתר מאוחדת'), s: [] };
  });

  /** פירוק "שם#M=2, ..." */
  const inst = (r) => (r.id || '').split(',').map((x) => x.trim()).filter(Boolean).map((x) => {
    const [k, v] = x.split('='); const [n, t] = k.split('#');
    return { n, kind: INST[t] || '', cnt: +v };
  });

  const towns = S.map((r) => {
    const facts = [];
    if (r.ds) facts.push('רופאים לפי תחום: ' + r.ds);
    if (r.nu) facts.push('שירותי אחיות (' + r.nu[0] + '): ' + r.nu[1]);
    if (r.fl) facts.push('חיסון שפעת: ' + r.fl);
    if (r.tp) facts.push('טיפת חלב של מאוחדת: ' + r.tp);
    if (r.de) facts.push('רפואת שיניים: ' + [r.de[0], r.de[1] && r.de[1] !== '0' ? r.de[1] + ' מרפאות עצמאיות בהסדר' : ''].filter(Boolean).join(' · '));
    inst(r).forEach((i) => facts.push('מכון/מטפל: ' + i.n + ' · ' + i.kind + ' (' + i.cnt + ')'));
    return {
      n: r.n, adm: r.s, lvl: lvl(r), centers: centers(r),
      docs: r.doc || 0, lab: (r.lb || []).length, pharm: r.ph ? r.ph[0] + r.ph[1] : 0, urgent: (r.ur || []).length,
      pts: (r.cl || []).length + (r.lb || []).length + (r.doc || 0) + (r.in || 0) + (r.ph ? r.ph[0] + r.ph[1] : 0),
      facts, note: r.note || '', nearUrgent: null, near: null, waits: []
    };
  });

  const services = [];
  S.forEach((r) => {
    centers(r).forEach((c) => services.push(svc('מרפאות', c.n, r.n, c.a, c.p, c.h)));
    (r.lb || []).forEach((l) => services.push(svc('מעבדות', l[0], r.n, l[1], '', '', l[2].startsWith('תור:') ? 'תור ראשון ' + l[2].slice(4) : l[2])));
    (r.ds || '').split(',').map((x) => x.trim()).filter(Boolean).forEach((d) => services.push(svc('רופאים', d.replace(/\s+\d+$/, ''), r.n, '', '', '', 'רופאים: ' + (d.match(/\d+$/) || [''])[0])));
    inst(r).forEach((i) => services.push(svc('מכונים ומטפלים', i.n, r.n, '', '', '', i.kind + ' · ' + i.cnt)));
    if (r.ph) services.push(svc('בתי מרקחת', 'בתי מרקחת', r.n, r.ph[2] || '', '', '', 'מאוחדת פארם: ' + r.ph[0] + ' · בהסדר: ' + r.ph[1]));
    if (r.nu) services.push(svc('שירותי אחיות', 'שירותי אחיות', r.n, '', '', '', r.nu[1]));
  });
  C.institutes.forEach(([k, v]) => services.push(svc('מכונים ושירותי-על במחוז', k, 'כל המחוז', '', '', '', v)));

  const urgent = [];
  S.forEach((r) => (r.ur || []).forEach((u) => urgent.push({ n: u[0], t: r.n, a: u[1] === '—' ? '' : u[1], p: u[3], h: /\(/.test(u[2]) ? u[2].replace(/^.*\((.*)\).*$/, '$1') : 'לא פורסם', op: /מאוחדת/.test(u[2]) ? 'של מאוחדת' : 'בהסדר' })));

  const KIND = { opp: 'gap', str: 'strength', inf: 'structure' };
  return {
    fund: 'meuhedet', name: 'מאוחדת', date: '11.12.2026',
    source: { t: 'איתור שירותים באתר מאוחדת', url: 'https://www.meuhedet.co.il', date: '29.10–1.11.2026, אומת 10-11.12.2026' },
    towns, centers: towns.flatMap((t) => t.centers), urgent, services,
    waits: null,
    waitsNote: 'מאוחדת לא מפרסמת באתר זמני המתנה לרופאים מומחים. באתר מופיע רק התור הראשון למעבדה, והוא מוצג בטאב "כל השירותים".',
    workshops: W.MAP_DATA.w.map((w) => ({ n: w[0], where: 'ארצי', when: w[1], info: w[2], price: w[3] })),
    workshopsNote: 'סדנאות ארציות בלבד. אין פרסום מיקום לפי יישוב.',
    insights: C.insights.map(([k, h, p]) => ({ k: KIND[k] || 'structure', h, p })),
    pending: C.pending
  };
};
