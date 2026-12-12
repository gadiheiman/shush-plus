/* נקודת הפתיחה: טוען מצב, מחבר את בחירת המרפאה ומפעיל את הלשוניות */
(function () {
  window.S.load();
  window.V.picker.init();
  window.Router.init();
  document.getElementById('foot').textContent =
    'מקורות: דשבורד המרפאות (מאזן וסיבות עזיבה), סקר יהלום, ספר השירות של כללית ומיפוי הקופות · עודכן ' +
    window.M.R.date + ' · יש לאמת לפני שימוש · מחוז שרון-שומרון';
})();
