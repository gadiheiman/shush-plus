/* router.js – ניתוב לפי #hash בין מסכי האפליקציה */
(function () {
  const views = [];
  let host = null;

  /** רישום מסך: {id, title, icon, color, render(el)}.
      מסך מאוחד (קבוצה) מגיע עם tabs: [מזהי מסכים] ו-render(el, activeView) */
  function register(view) { views.push(view); }

  /** הקבוצה שמסך שייך אליה (או null) – כך #home פותח את "שיחה" בלשונית הנכונה */
  function groupOf(id) { return views.find((g) => g.tabs && g.tabs.includes(id)) || null; }

  /** המסכים הראשיים בלבד (בלי מסכים שנמצאים בתוך קבוצה) – לתפריט ולמסך הפתיחה */
  function screens() { return views.filter((v) => !groupOf(v.id)); }

  /** מסך לפי ה-hash הנוכחי, או הראשון */
  function current() {
    const id = location.hash.replace('#', '');
    return views.find((v) => v.id === id) || views[0];
  }

  /** מציג את המסך הנוכחי ומעדכן את הניווט */
  function show() {
    let v = current();
    if (v.tabs) v = views.find((x) => x.id === v.tabs[0]);   // קבוצה בלי לשונית – הלשונית הראשונה
    const g = groupOf(v.id);
    DOM.clear(host);
    host.dataset.view = v.id;
    document.documentElement.style.setProperty('--view-accent', `var(--${v.color})`);
    // צבע טקסט כהה יותר מצבע ההדגשה, לניגודיות 4.5:1 (הצהוב צריך הכהיה חזקה יותר)
    document.documentElement.style.setProperty('--view-ink', `color-mix(in srgb, var(--${v.color}) ${v.color === 'sun' ? 55 : 80}%, var(--ink-text))`);
    if (g) g.render(host, v); else v.render(host);
    document.querySelectorAll('[data-nav]').forEach((a) => {
      const on = a.dataset.nav === v.id || (g && a.dataset.nav === g.id);
      a.setAttribute('aria-current', on ? 'page' : 'false');
    });
    host.focus({ preventScroll: true });
    Analytics.page(v.id, v.title);
  }

  /** מעבר יזום למסך */
  function go(id) {
    if (location.hash === '#' + id) show();
    else location.hash = id;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function start(el) { host = el; window.addEventListener('hashchange', show); show(); }

  window.Router = { register, start, go, groupOf, screens, list: () => views };
})();
