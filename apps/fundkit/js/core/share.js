/* share.js – כפתורי "העתקה" ו"שליחה בוואטסאפ" לטקסט מוכן. הוואטסאפ נפתח עם הטקסט, והנציג בוחר למי לשלוח. */
window.K = window.K || {};
K.share = (function () {
  /** HTML של שני הכפתורים; הטקסט נשמר בתכונה */
  function buttons(text) {
    const t = K.dom.esc(text);
    return '<div class="copyrow" data-text="' + t + '"><button type="button" class="main" data-act="copy">העתקה</button>' +
      '<a class="wa" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(text) + '">שליחה בוואטסאפ</a><span class="ok" aria-live="polite"></span></div>';
  }
  /** חיבור כפתורי ההעתקה בתוך אזור */
  function bind(root) {
    root.querySelectorAll('[data-act="copy"]').forEach((b) => b.addEventListener('click', () => {
      const row = b.closest('.copyrow');
      K.dom.copy(row.dataset.text).then((ok) => { row.querySelector('.ok').textContent = ok ? 'הועתק' : 'ההעתקה נחסמה – אפשר לסמן ולהעתיק ידנית'; });
    }));
  }
  return { buttons, bind };
})();
