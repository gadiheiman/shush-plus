/* maccabi.js – נרמול נתוני מכבי (ספר השירות, נאסף 10.12.2026) למבנה האחיד */
const fs = require('fs');
const { hours, svc } = require('../lib.js');

/** ממיר את הנתונים הגולמיים של מכבי */
module.exports = function (raw) {
  const D = JSON.parse(fs.readFileSync(raw + '/maccabi.json', 'utf8'));
  // שעות שנבדקו ידנית באתר מכבי – רק למרכזים שבנתונים הגולמיים אין להם שעות
  const manual = fs.existsSync(raw + '/manual_hours.json') ? JSON.parse(fs.readFileSync(raw + '/manual_hours.json', 'utf8')) : {};
  const centersBy = {};
  D.services.filter((s) => s.chapter === 'מרכזים רפואיים').forEach((s) => {
    const h = s.hours || manual[s.name] || '';
    (centersBy[s.city] = centersBy[s.city] || []).push({ n: s.name, t: s.city, a: s.address, p: s.phone, h: hours(h), s: [] });
  });
  const waitsBy = {};
  D.wait_city.forEach((w) => (waitsBy[w.city] = waitsBy[w.city] || []).push([w.specialty, w.median_days]));

  /** יישוב אחד במבנה האחיד */
  function town(s) {
    const lvl = s.centers > 0 ? 'center' : s.points > 0 ? 'partial' : 'none';
    const facts = [];
    if (s.family || s.pediatrics) facts.push('רופאי משפחה: ' + s.family + ' · רופאי ילדים: ' + s.pediatrics);
    const near = lvl === 'center' ? null : [
      s.near_doctor_city && 'רופא מכבי קרוב: ' + s.near_doctor_city + ' (' + s.near_doctor_km + ' ק"מ)',
      s.near_center_city && 'מרכז מכבי קרוב: ' + s.near_center_city + ' (' + s.near_center_km + ' ק"מ)'].filter(Boolean).join(' · ');
    return {
      n: s.settlement, adm: s.admin, lvl,
      centers: centersBy[s.settlement] || [],
      docs: s.doctors, lab: s.lab, pharm: s.pharmacy, urgent: s.urgent,
      pts: s.points, facts,
      nearUrgent: !s.urgent && s.near_urgent_city ? s.near_urgent_city + ' (' + s.near_urgent_km + ' ק"מ)' : null,
      near: near || null,
      waits: (waitsBy[s.settlement] || []).sort((a, b) => b[1] - a[1]).slice(0, 6)
    };
  }

  const towns = D.settlements.map(town);
  const noSvc = towns.filter((t) => t.lvl === 'none').length;
  const herz = (waitsBy['הרצליה'] || []).find((w) => w[0] === 'אנדוקרינולוגיה');
  return {
    fund: 'maccabi', name: 'מכבי', date: '10.12.2026',
    source: { t: 'ספר השירות של מכבי', url: 'https://serguide.maccabi4u.co.il', date: '10.12.2026' },
    towns,
    centers: Object.values(centersBy).flat(),
    urgent: D.urgent.map((u) => ({ n: u.name, t: u.city, a: '', p: u.phone, h: hours(u.hours), op: u.operator === 'בהסדר' ? 'בהסדר' : 'של מכבי' })),
    services: D.services.filter((s) => s.chapter).map((s) => svc(s.chapter, s.name, s.city, s.address, s.phone, hours(s.hours), s.service)),
    waits: {
      note: 'חציון הימים עד התור הפנוי הקרוב, לפי ספר השירות של מכבי.',
      bySpec: D.wait_specialty.map((w) => ({ s: w.specialty, med: w.median_days, max: w.max_days, n: w.providers })),
      byTown: D.wait_city.map((w) => ({ t: w.city, s: w.specialty, med: w.median_days }))
    },
    workshops: D.workshops.map((w) => ({ n: w.name, where: w.mode === 'מקוון' ? 'מקוון' : w.city, when: w.when, info: [w.topics, w.dates].filter(Boolean).join(' · '), price: '' })),
    workshopsNote: 'רוב הסדנאות של מכבי מקוונות וארציות.',
    insights: [
      { k: 'gap', h: 'רוב המחוז בלי מכבי', p: noSvc + ' מתוך 183 יישובים, רובם קיבוצים ומושבים, בלי אף נקודת שירות של מכבי.' },
      { k: 'gap', h: 'פער במוקדים', p: 'אין מוקד מכבי בהרצליה, בזכרון יעקב ובכפר יונה. בכפר סבא ובחדרה המוקד הוא מוקד בהסדר.' },
      { k: 'gap', h: 'המתנה ארוכה למומחים בשרון', p: 'אנדוקרינולוג במכבי הרצליה: ' + (herz ? herz[1] : '–') + ' ימים (חציון). נוירולוג, גסטרו ועור – גם הם חודשים.' },
      { k: 'strength', h: 'במגזר הערבי מכבי חזקה', p: 'פעילות בשבת ובערב והמתנה קצרה יחסית למומחים. כאן קודם משמרים, ואחר כך מוכרים.' },
      { k: 'structure', h: 'מכבי מרוכזת בערי השרון', p: 'רוב נקודות השירות בנתניה, בהרצליה, ברעננה, בכפר סבא, ברמת השרון ובחדרה.' },
      { k: 'gap', h: 'הביטוח המשלים של כללית זול יותר', p: 'משפחה של 4 חוסכת עד 709 ₪ בשנה ברובד העליון (תעריפי 1.8.2026).' }
    ]
  };
};
