/* router.js – ניתוב לפי ה-hash בכתובת (#home, #clinics, #clinic/123, #towns, #town/שם, #h2h/יישוב/קופה, #sources) */
window.Router = (() => {
  const NAV = [['clinics', 'מרפאות'], ['towns', 'יישובים'], ['h2h', 'ראש בראש'], ['sources', 'מקורות']];
  /** פירוק ה-hash לשם מסך ופרמטר */
  function parse() {
    const [name, ...rest] = decodeURIComponent(location.hash.slice(1) || 'clinics').split('/');
    return { name, arg: rest.join('/') };
  }
  /** סימון הקישור הפעיל בניווט */
  function markNav(name) {
    const top = { clinic: 'clinics', town: 'towns' }[name] || name;
    document.querySelectorAll('#nav a').forEach(a => { if (a.dataset.v !== top) a.removeAttribute('aria-current'); else a.setAttribute('aria-current', 'page'); });
  }
  const VIEWS = { home: ClinicList.render, clinics: ClinicList.render, clinic: ClinicPage.render, towns: TownList.render, town: TownPage.render, h2h: HeadToHead.render, sources: SourcesPage.render };
  /** מצייר את המסך הנוכחי; keepScroll – בלי לחזור לראש הדף (אחרי שינוי סינון) */
  function go(keepScroll) {
    const { name, arg } = parse();
    const root = document.getElementById('view');
    (VIEWS[name] || VIEWS.clinics)(root, arg);
    markNav(name);
    if (keepScroll !== true) window.scrollTo(0, 0);
  }
  return {
    start() {
      document.getElementById('nav').innerHTML = NAV.map(([v, l]) => `<a href="#${v}" data-v="${v}">${l}</a>`).join('');
      window.addEventListener('hashchange', () => go()); PeriodBar.render(); PeriodBar.bind(() => go(true)); go();
    },
  };
})();
