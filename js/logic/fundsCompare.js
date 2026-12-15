/* fundsCompare.js – השוואת ארבע הקופות (בלי ממשק), מתוך data/fundsMap.js – אותן הגדרות לכל הקופות.
   own בכל פריט: 1 של הקופה · 0 בהסדר (סופר-פארם, ביקורופא וכו') · 2 משרד הבריאות */
(function () {
  /** שמות, צבעים ומפתחות של כל קופה */
  const FUNDS = [
    { id: 'cl', name: 'כללית', color: 'blue' },
    { id: 'mac', name: 'מכבי', color: 'mint' },
    { id: 'meu', name: 'מאוחדת', color: 'coral' },
    { id: 'leu', name: 'לאומית', color: 'violet' }
  ];

  /** שורות ההשוואה: מפתח, תווית, הסבר להגדרה */
  const ROWS = [
    { k: 'clin', label: '🏥 מרפאות ומרכזים רפואיים', def: 'מרפאות ראשוניות / מרכזים רפואיים של הקופה. בלי רופאים עצמאיים ובלי מכונים.' },
    { k: 'ph', label: '💊 בתי מרקחת של הקופה', def: 'בתי מרקחת של הקופה עצמה. בתי מרקחת בהסדר (סופר-פארם, Be ועוד) מופיעים בנפרד.' },
    { k: 'urg', label: '🚑 מוקדי רפואה דחופה', def: 'מוקד של הקופה, ובנפרד מוקדים בהסדר (ביקורופא, טר"מ, הדס ועוד).' },
    { k: 'tl', label: '🍼 טיפות חלב', def: 'תחנות טיפת חלב שהקופה מפעילה. תחנות של משרד הבריאות מופיעות בנפרד.' },
    { k: 'child', label: '🧒 מרכזי בריאות הילד', def: 'מרכז בריאות הילד של הקופה.' },
    { k: 'wom', label: '👩 מרכזי בריאות האישה', def: 'מרכז / מרפאת בריאות האישה של הקופה.' }
  ];

  const MAP = () => (window.FUNDS_MAP || { towns: {} }).towns;

  /** הרשימה של קופה ביישוב למפתח מסוים */
  const list = (town, f, k) => ((MAP()[town] || {})[f] || {})[k] || [];

  /** ספירה: own=1 של הקופה בלבד, own=0 בהסדר, own=2 משרד הבריאות, own=null הכול */
  const count = (town, f, k, own = 1) => list(town, f, k).filter((x) => own == null || x[2] === own).length;

  /** תא בטבלה: {own, other, otherLabel, items} */
  function cell(town, f, k) {
    const items = list(town, f, k);
    const own = items.filter((x) => x[2] === 1).length;
    const prv = items.filter((x) => x[2] === 0).length;
    const moh = items.filter((x) => x[2] === 2).length;
    // במרפאות: מרפאה ראשונית שמופעלת בהסדר נספרת יחד עם של הקופה (המבוטח מקבל בה שירות של כללית)
    if (k === 'clin') return { own: items.length, other: 0, items };
    return { own, other: prv + moh, otherLabel: moh && !prv ? 'משרד הבריאות' : 'בהסדר', items };
  }

  /** שורות ההשוואה ליישוב */
  const townRows = (town) => ROWS.map((r) => ({ ...r, cells: FUNDS.map((f) => cell(town, f.id, r.k)) }));

  /** סיכום המחוז לכל קופה */
  function districtTotals() {
    const towns = Object.keys(MAP());
    const sum = (f, k, own) => towns.reduce((s, t) => s + count(t, f, k, own), 0);
    return FUNDS.map((f) => ({
      ...f,
      towns: towns.filter((t) => list(t, f.id, 'clin').length).length,
      clinics: towns.reduce((s, t) => s + list(t, f.id, 'clin').length, 0),
      urgent: sum(f.id, 'urg', 1), urgentPrv: sum(f.id, 'urg', 0),
      pharm: sum(f.id, 'ph', 1), pharmPrv: sum(f.id, 'ph', 0)
    }));
  }

  /** פערים ויתרונות של כללית ביישוב – מחושבים מאותם נתונים */
  function gaps(town) {
    const out = [];
    const names = (k, own) => FUNDS.slice(1).filter((f) => (own == null ? list(town, f.id, k).length : count(town, f.id, k, own)) > 0).map((f) => f.name);
    const clClin = list(town, 'cl', 'clin').length, rivClin = names('clin');
    if (!clClin && rivClin.length) out.push(`פער: ל${rivClin.join(', ל')} יש מרפאה ביישוב, ולכללית אין`);
    if (clClin && !rivClin.length) out.push('יתרון: רק לכללית יש מרפאה ביישוב');
    /* מוקד לנשים בלבד לא נחשב מוקד כללי בהשוואה */
    const gen = (f, own) => list(town, f, 'urg').filter((i) => !/נשים בלבד/.test(i[0]) && (own == null || i[2] === own)).length;
    const urgNames = (own) => FUNDS.slice(1).filter((f) => gen(f.id, own) > 0).map((f) => f.name);
    const clUrg = gen('cl', 1), rivUrg = urgNames(1), anyUrg = urgNames();
    if (clUrg && !anyUrg.length) out.push('יתרון: רק לכללית יש מוקד רפואה דחופה ביישוב');
    else if (clUrg && !rivUrg.length) out.push('יתרון: לכללית מוקד משלה ביישוב, לאחרות רק מוקד בהסדר');
    if (!gen('cl') && anyUrg.length) out.push(`פער: ל${anyUrg.join(', ל')} יש מוקד ביישוב (משלה או בהסדר), ולכללית אין`);
    const clPh = count(town, 'cl', 'ph', 1), rivPh = names('ph', 1);
    if (clPh && !rivPh.length && clClin) out.push('יתרון: רק לכללית יש בית מרקחת משלה ביישוב');
    if (!clPh && rivPh.length) out.push(`פער: ל${rivPh.join(', ל')} יש בית מרקחת משלה ביישוב, ולכללית אין`);
    return out;
  }

  /** כל הפערים והיתרונות במחוז, לפי סוג */
  function allGaps(kind) {
    return TOWNS.flatMap((t) => gaps(t.n).filter((g) => !kind || g.startsWith(kind)).map((g) => ({ town: t.n, area: t.a, text: g })));
  }

  window.FundsCompare = { FUNDS, ROWS, list, count, cell, townRows, districtTotals, gaps, allGaps };
})();
