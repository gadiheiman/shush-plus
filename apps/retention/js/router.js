/* ניתוב לשוניות לפי # בכתובת, וציור הלשונית הפעילה מחדש כשמחליפים מרפאה */
window.Router = (function () {
  const views = { clinic: 'clinic', talk: 'talk', card: 'card', moments: 'moments', complaint: 'complaint', score: 'score' };

  /** מזהה הלשונית הנוכחית */
  function current() {
    const id = location.hash.slice(1).split('?')[0]; // '#clinic?c=123' → clinic
    return views[id] ? id : 'clinic';
  }

  /** מציג את הלשונית הנוכחית ומסמן אותה בתפריט */
  function show() {
    const id = current();
    window.S.writeUrl(); // שומר את המרפאה בכתובת גם אחרי מעבר לשונית
    document.querySelectorAll('section.view').forEach((s) => { s.hidden = s.id !== id; });
    document.querySelectorAll('nav.tabs a').forEach((a) => {
      if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    window.V[views[id]].render(document.getElementById(id), window.S.clinic());
  }

  /** הפעלה */
  function init() {
    window.addEventListener('hashchange', () => { show(); window.scrollTo(0, 0); });
    window.S.on(() => { window.V.talk.reset(); show(); });
    show();
  }

  return { init };
})();
