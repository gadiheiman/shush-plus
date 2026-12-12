/* כפתור "המרפאה הקרובה לכתובת המבוטח" – פותח את החיפוש של שו״ש פלוס בלשונית חדשה */
window.V = window.V || {};
window.V.finder = (function () {
  /** HTML של הכפתור */
  function html() {
    return '<a class="finder" href="' + window.LINKS.finder + '" target="_blank" rel="noopener">' +
      '<span aria-hidden="true">📍</span><span><b>המרפאה הקרובה לכתובת המבוטח</b><small>יישוב, רחוב ומספר בית – בשו״ש פלוס</small></span></a>';
  }
  return { html };
})();
