/* clinics-nav.js – תפריט קפיצה צף לדפי "ניתוח מרפאות" (תוספת נפרדת, לא נוגעת בקוד שנבנה בצ'אט "סטטוס מאזן").
   כפתור "בדף הזה" ליד הסרגל התחתון פותח רשימת פרקים, ולחיצה גוללת לפרק.
   הפרקים מזוהים לפי מחלקות CSS קיימות בדף; פרק שלא נמצא בדף פשוט לא מוצג. */
(function () {
  /* הפרקים: [שם בתפריט, בורר CSS לפרק] */
  const SECTIONS = [
    ['גיוס מול יעד', '.joiners-card'],
    ['מה דורש החלטה', '.decision-box'],
    ['נתח שוק', '.ms-summary'],
    ['לאן הולכים מכללית', '.sw-card'],
    ['מאזן לפי תקופה', '.pp-card'],
    ['סיבות הצטרפות', '.jl-card'],
    ['סיבות עזיבה לפי מגזר', '.trend-range-toggle'],
    ['פוטנציאל גיוס', '.gm-wrap'],
    ['ניתוח לפי מנהל', '#clinicList > .periods-table-wrap:last-child']
  ];

  /** סגנון הכפתור והרשימה (בצבעי לוגו שו״ש) */
  function addStyle() {
    const s = document.createElement('style');
    s.id = 'clinics-nav-css';
    s.textContent = `
      .cn-btn{position:fixed;inset-inline-start:14px;bottom:calc(92px + env(safe-area-inset-bottom,0px));z-index:60;
        display:flex;align-items:center;gap:6px;padding:10px 14px;border:0;border-radius:999px;background:#0B6FC0;color:#fff;
        font:700 14px "Heebo","Segoe UI",Arial,sans-serif;box-shadow:0 6px 18px rgba(8,79,138,.35);cursor:pointer}
      .cn-btn:focus-visible{outline:3px solid #5BAA2E;outline-offset:2px}
      .cn-sheet{position:fixed;inset-inline:12px;bottom:calc(144px + env(safe-area-inset-bottom,0px));z-index:61;max-width:360px;
        background:#fff;border-radius:16px;box-shadow:0 12px 40px rgba(18,48,74,.28);padding:8px;direction:rtl;
        font-family:"Heebo","Segoe UI",Arial,sans-serif}
      .cn-sheet[hidden]{display:none}
      .cn-sheet h2{margin:4px 10px 6px;font-size:13px;color:#56697A;font-weight:500}
      .cn-sheet a{display:flex;align-items:center;min-height:44px;padding:0 12px;border-radius:10px;color:#12304A;
        text-decoration:none;font-size:15px;font-weight:500}
      .cn-sheet a:hover,.cn-sheet a:focus-visible{background:#E6F1FA;outline:none}
      body.dark .cn-sheet{background:#12304A}body.dark .cn-sheet a{color:#E7EFF8}body.dark .cn-sheet a:hover{background:#08385F}
      @media print{.cn-btn,.cn-sheet{display:none}}`;
    document.head.appendChild(s);
  }

  /** הפרקים שקיימים ונראים עכשיו בדף */
  function present() {
    return SECTIONS.map(([label, sel]) => [label, document.querySelector(sel)])
      .filter(([, el]) => el && el.offsetParent !== null);
  }

  /** בונה מחדש את רשימת הפרקים (הדף משנה תוכן לפי לשונית וחיפוש) */
  function fill(sheet) {
    sheet.innerHTML = '<h2>קפיצה לפרק בדף</h2>';
    present().forEach(([label, el]) => {
      const a = document.createElement('a');
      a.href = '#'; a.textContent = label;
      a.addEventListener('click', (e) => {
        e.preventDefault(); sheet.hidden = true;
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      sheet.appendChild(a);
    });
  }

  /** מציג את הכפתור רק כשיש בדף לפחות שני פרקים לקפוץ אליהם */
  function refresh(btn) { btn.hidden = present().length < 2; }

  function init() {
    addStyle();
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'cn-btn'; btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<span aria-hidden="true">☰</span> בדף הזה';
    const sheet = document.createElement('nav');
    sheet.className = 'cn-sheet'; sheet.hidden = true; sheet.setAttribute('aria-label', 'פרקי הדף');
    btn.addEventListener('click', () => {
      if (sheet.hidden) fill(sheet);
      sheet.hidden = !sheet.hidden;
      btn.setAttribute('aria-expanded', String(!sheet.hidden));
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') sheet.hidden = true; });
    document.body.append(btn, sheet);
    refresh(btn);
    // הדף מחליף לשוניות בלי לטעון מחדש – בודקים שוב אחרי כל לחיצה
    document.addEventListener('click', () => setTimeout(() => refresh(btn), 300), true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
