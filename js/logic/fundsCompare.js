/* fundsCompare.js – חישובי השוואה בין ארבע הקופות (בלי ממשק) */
(function () {
  /** שמות, צבעים ומפתחות של כל קופה */
  const FUNDS = [
    { id: 'cl', name: 'כללית', color: 'blue', clin: 'מרפאות (ראשוניות + עצמאיות)', ph: 'בתי מרקחת של כללית' },
    { id: 'mac', name: 'מכבי', color: 'mint', clin: 'מרכזים רפואיים', ph: 'בתי מרקחת (כולל בהסדר)' },
    { id: 'meu', name: 'מאוחדת', color: 'coral', clin: 'מרפאות', ph: 'בתי מרקחת של מאוחדת פארם' },
    { id: 'leu', name: 'לאומית', color: 'violet', clin: 'מרכזים רפואיים', ph: 'בתי מרקחת (כולל בהסדר)' }
  ];

  /** מספר מרפאות/מרכזים של קופה ביישוב */
  function clinics(t, f) {
    if (f === 'cl') return (t.cl?.prim || 0) + (t.cl?.ind || 0);
    if (f === 'mac') return t.mac?.c || 0;
    if (f === 'meu') return t.meu?.c || 0;
    return t.leuC?.c || 0;
  }

  /** שורת השוואה ליישוב: [תווית, כללית, מכבי, מאוחדת, לאומית] */
  function townRows(t) {
    const L = t.leuC || {}, C = t.cl || {};
    return [
      ['🏥 מרפאות / מרכזים', clinics(t, 'cl'), t.mac.c, t.meu.c, L.c || 0],
      ['👩‍⚕️ רופאים (ברשומות)', '—', t.mac.d, t.meu.d, L.d || 0],
      ['💊 בתי מרקחת', C.ph || 0, t.mac.ph, t.meu.ph, L.ph || 0],
      ['🚑 מוקד רפואה דחופה', C.u || 0, t.mac.u, t.meuU ?? t.meu.u, L.u || 0],
      ['🌙 מרפאות פתוחות בערב', C.eve || 0, '?', '?', '?'],
      ['🕍 פתוחות בשבת', C.sat || 0, '?', '?', '?'],
      ['🍼 טיפת חלב', C.tl || 0, '?', '?', '?']
    ];
  }

  /** סיכום המחוז לכל קופה */
  function districtTotals() {
    const sum = (fn) => TOWNS.reduce((s, t) => s + (fn(t) || 0), 0);
    return FUNDS.map((f) => ({
      ...f,
      towns: TOWNS.filter((t) => clinics(t, f.id) > 0).length,
      clinics: sum((t) => clinics(t, f.id)),
      urgent: sum((t) => f.id === 'cl' ? t.cl?.u : f.id === 'mac' ? t.mac.u : f.id === 'meu' ? t.meuU : t.leuC?.u),
      pharm: sum((t) => f.id === 'cl' ? t.cl?.ph : f.id === 'mac' ? t.mac.ph : f.id === 'meu' ? t.meu.ph : t.leuC?.ph)
    }));
  }

  /** כל הפערים והיתרונות במחוז, לפי סוג */
  function allGaps(kind) {
    return TOWNS.flatMap((t) => (t.gaps || []).filter((g) => !kind || g.startsWith(kind)).map((g) => ({ town: t.n, area: t.a, text: g })));
  }

  window.FundsCompare = { FUNDS, clinics, townRows, districtTotals, allGaps };
})();
