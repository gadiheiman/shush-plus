/* store.js – גישה לנתוני ה-SWOT ושמירת מצב המסננים בזיכרון */
window.Store = (() => {
  const D = window.SWOT_DATA;
  const byCode = new Map(D.clinics.map(c => [String(c.code), c]));
  const byTown = new Map(D.towns.map(t => [t.town, t]));
  const state = { q: '', town: '', manager: '', type: '', sort: 'balance', per: 'last', sign: 'all' };

  /** ערכים ייחודיים ממוינים לשדה מסוים (לבניית תפריטי סינון) */
  function distinct(field) {
    return [...new Set(D.clinics.map(c => c[field]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'he'));
  }
  return {
    data: D, state,
    clinic: code => byCode.get(String(code)),
    town: name => byTown.get(name),
    /** נתוני מאזן ליישוב (מכל מרפאות הדשבורד בו) */
    townFlow: name => D.tflow[name],
    /** יישובים לפי גודל אוכלוסייה (ביטוח לאומי), הגדול קודם */
    townsBySize: () => Object.entries(D.tflow).map(([town, v]) => ({ town, ...v })).sort((a, b) => (b.pop || 0) - (a.pop || 0)),
    clinicsOfTown: name => D.clinics.filter(c => c.town === name),
    distinct,
  };
})();
