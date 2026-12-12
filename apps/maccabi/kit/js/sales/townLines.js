/* sales/townLines.js – מה להגיד למבוטח מיישוב מסוים: משפטים שנבנים מנתוני הקופה ביישוב, באותו ניסוח לכל הקופות */
window.K = window.K || {};
K.townLines = (function () {
  /** המשפטים ליישוב */
  function lines(t) {
    const M = K.model.M, f = M.name, out = [];
    if (t.lvl === 'none') out.push('ב' + t.n + ' אין ל' + f + ' אף שירות. כל ביקור אצל רופא של ' + f + ' הוא נסיעה' + (t.near ? ' – ' + t.near.split(' · ')[0].replace(/^.*?: /, 'הקרוב ב') : '') + '.');
    if (t.lvl === 'partial') out.push('ב' + t.n + ' אין ל' + f + ' מרפאה או מרכז רפואי – רק ' + (t.docs ? t.docs + ' רופאים עצמאיים, ' : '') + 'נקודות שירות בודדות.');
    if (t.lvl === 'center') out.push('ל' + f + ' יש ב' + t.n + ' ' + (t.centers.length === 1 ? 'מרכז אחד' : t.centers.length + ' מרכזים') + '.' + (t.centers.length >= 3 ? ' כאן מדברים על מומחים, מוקד ובית חולים, לא רק על מרחק.' : ''));
    if (!t.urgent) out.push('אין מוקד רפואה דחופה של ' + f + ' ב' + t.n + (t.nearUrgent ? '. המוקד הקרוב: ' + t.nearUrgent : '') + ' – בערב ובשבת זו נסיעה.');
    if (t.lvl !== 'none' && !t.pharm) out.push('אין בית מרקחת של ' + f + ' ב' + t.n + '.');
    (t.waits || []).slice(0, 2).forEach((w) => out.push('התור הפנוי לרופא ' + w[0] + ' ב' + f + ' ב' + t.n + ': חציון ' + Math.round(w[1]) + ' ימים.'));
    const s = K.model.familySaving();
    if (s && s.year > 0) out.push('ביטוח משלים: משפחה של שני הורים ושני ילדים משלמת בכללית ' + K.dom.ils(s.year) + ' פחות בשנה (רובד עליון).');
    const target = window.FUND_SALES.targets.find((x) => x.towns.includes(t.n));
    if (target) out.push('איך לפתוח: "' + target.say + '"');
    return out;
  }
  return { lines };
})();
