/* shushbar.js – פס עליון דק ואחיד לכל אפליקציות מחלקת השירות והשיווק (שו״ש), כ-40 פיקסלים.
   שימוש: <script src="…/shushbar.js" data-app="שם האפליקציה" data-hide="סלקטור של לוגו ישן להסתרה"></script>
   בדף "הכול במקום אחד" עצמו: data-hub="1" (בלי קישור חזרה).
   הקישור הוא לכתובת GitHub – נפתח גם במחשבי כללית. */
(function () {
  var HUB = 'https://gadiheiman.github.io/shush-plus/hub/';
  var LOGO = 'data:image/png;base64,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';
  var me = document.currentScript;

  /** סגנון הפס – מוזרק פעם אחת */
  function css(hide) {
    var s = document.createElement('style');
    s.textContent =
      '.shushbar{display:flex;align-items:center;gap:8px;height:40px;padding:0 12px;background:#fff;border-bottom:1px solid #DCE4EC;' +
      'font:500 14px Heebo,Rubik,Arial,sans-serif;color:#12304A;direction:rtl;box-sizing:border-box}' +
      '.shushbar img{width:26px;height:26px;flex:none}' +
      '.shushbar .sb-org{font-weight:800;color:#3B7A1E;white-space:nowrap}' +
      '.shushbar .sb-sep{width:1px;height:18px;background:#DCE4EC;flex:none}' +
      '.shushbar .sb-app{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0}' +
      '.shushbar a.sb-all{flex:none;display:inline-flex;align-items:center;gap:5px;height:32px;padding:0 12px;border-radius:999px;' +
      'background:#E6F1FA;color:#084F8A;text-decoration:none;font-weight:700;font-size:13px}' +
      '.shushbar a.sb-all:hover,.shushbar a.sb-all:focus-visible{background:#D3E6F6;outline:none;box-shadow:0 0 0 3px #5BAA2E}' +
      // מצב כהה לפי הגדרת המכשיר
      '@media (prefers-color-scheme:dark){.shushbar{background:#0D1826;border-bottom-color:#27384F;color:#E7EEF6}' +
      '.shushbar .sb-org{color:#7CC85A}.shushbar .sb-sep{background:#27384F}' +
      '.shushbar a.sb-all{background:#12304A;color:#CFE3F5}.shushbar a.sb-all:hover{background:#184066}}' +
      '@media print{.shushbar{display:none}}' +
      (hide ? hide + '{display:none!important}' : '');
    document.head.appendChild(s);
  }

  /** הפס עצמו */
  function bar(app, isHub) {
    var el = document.createElement('div');
    el.className = 'shushbar';
    el.setAttribute('role', 'banner');
    el.innerHTML = '<img src="' + LOGO + '" alt=""><span class="sb-org">שו״ש</span><span class="sb-sep" aria-hidden="true"></span>' +
      '<span class="sb-app">' + (app || '') + '</span>' +
      (isHub ? '' : '<a class="sb-all" href="' + HUB + '"><span aria-hidden="true">▦</span>כל האפליקציות</a>');
    document.body.insertBefore(el, document.body.firstChild);
  }

  /** הפעלה כשה-body מוכן */
  function init() {
    var app = (me && me.dataset.app) || document.title.split(/[–|·-]/)[0].trim();
    css(me && me.dataset.hide);
    bar(app, me && me.dataset.hub === '1');
  }
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();
