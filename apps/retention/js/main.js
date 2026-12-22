/* נקודת הפתיחה: טוען מצב, מחבר את בחירת המרפאה ומפעיל את הלשוניות */
(function () {
  window.S.load();
  window.V.picker.init();
  document.getElementById('finder').href = window.LINKS.finder; // כפתור קבוע בפס העליון
  window.Router.init();
  document.getElementById('foot').textContent =
    'מקורות: דשבורד המרפאות (מאזן וסיבות עזיבה), סקר יהלום, ספר השירות של כללית ומיפוי הקופות · עודכן ' +
    window.M.R.date + ', מאזן עד ' + window.M.R.periods[window.M.R.periods.length - 1] + ' (' + window.M.R.balance_date + ') · יש לאמת לפני שימוש · מחוז שרון-שומרון';
})();
