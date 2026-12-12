/* logo.js – לוגו המחלקה "שירות ושיווק | שו״ש · עושים. משפיעים." (הקובץ המקורי ב-assets).
   בכותרת: סמל הדמויות + שם המחלקה בצבעי הלוגו. בדף הבית: הלוגו המלא. */
window.Logo = {
  /** לוגו אופקי לכותרת העליונה */
  html() {
    return `<a class="logo" href="#clinics" aria-label="שירות ושיווק שו״ש – עושים. משפיעים. לדף הבית">
      <img class="lg-img" src="assets/logo-mark.png" alt="" width="52" height="52">
      <span class="lg-text"><b><span class="lg-g">שירות ושיווק</span><i></i><span class="lg-b">שו״ש</span></b>
      <small><span class="lg-g">עושים.</span> <span class="lg-b">משפיעים.</span></small></span></a>`;
  },
  /** הלוגו המלא (לראש דף הבית ולהדפסה) */
  full(cls = '') {
    return `<img class="lg-full ${cls}" src="assets/logo-full.png" alt="שירות ושיווק שו״ש – עושים. משפיעים.">`;
  },
  /** הסמל כאייקון של לשונית הדפדפן */
  setFavicon() {
    const l = document.querySelector('link[rel="icon"]') || document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'icon' }));
    l.type = 'image/png'; l.href = 'assets/logo-mark.png';
  },
};
