/* router.js – ניתוב לפי # : "#map-towns", "#sale-why". "#mechira" (קישור ישן) = לשונית המכירה. */
window.K = window.K || {};
K.router = (function () {
  const views = {}; // "map-towns" -> פונקציית ציור
  let host = null;

  /** רישום חלק */
  function add(id, render) { views[id] = render; }

  /** החלק הנוכחי מתוך הכתובת */
  function current() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h === 'mechira' || h === 'sale') return 'sale-why';
    const id = h.split('?')[0];
    return views[id] ? id : 'map-towns';
  }

  /** פרמטר מהכתובת, למשל #map-towns?t=הרצליה */
  function param(k) {
    const q = decodeURIComponent(location.hash).split('?')[1] || '';
    const m = q.split('&').map((x) => x.split('=')).find((x) => x[0] === k);
    return m ? m[1] : '';
  }

  /** מעבר לחלק */
  function go(id, p) { location.hash = id + (p ? '?' + p : ''); }

  /** ציור החלק הנוכחי */
  function show() {
    const id = current();
    K.shell.mark(id);
    host.innerHTML = '';
    views[id](host);
    if (!host.contains(document.activeElement)) host.focus({ preventScroll: true }); // לא לגנוב פוקוס משדה חיפוש שהחלק עצמו פתח
  }

  /** הפעלה */
  function start(el) { host = el; window.addEventListener('hashchange', () => { show(); window.scrollTo(0, 0); }); show(); }

  return { add, go, param, start, current };
})();
