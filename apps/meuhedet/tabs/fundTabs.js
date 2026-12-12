/* לשוניות מיפוי / מכירה. דף המכירה נטען פעם אחת בתוך מסגרת מתוך sales/index.html.
   המצב נשמר בכתובת: #mechira = מכירה, כל השאר = מיפוי. */
(function () {
  const cfg = window.FUND_TABS || { map: 'מיפוי', sales: 'מכירה' };

  /** בניית סרגל הלשוניות בראש הדף */
  function buildBar() {
    const bar = document.createElement('nav');
    bar.id = 'fundTabs';
    bar.setAttribute('aria-label', 'בחירת תצוגה');
    bar.innerHTML = '<a href="#mipui" data-v="map"></a><a href="#mechira" data-v="sales"></a>';
    bar.querySelector('[data-v=map]').textContent = cfg.map;
    bar.querySelector('[data-v=sales]').textContent = cfg.sales;
    document.body.prepend(bar);
    return bar;
  }

  /** מסגרת דף המכירה – נוצרת רק בפעם הראשונה שעוברים ללשונית */
  function salesFrame() {
    let f = document.getElementById('salesView');
    if (!f) {
      f = document.createElement('iframe');
      f.id = 'salesView';
      f.title = cfg.sales;
      f.src = 'sales/index.html';
      document.body.appendChild(f);
    }
    return f;
  }

  /** הצגת התצוגה לפי הכתובת וסימון הלשונית הפעילה */
  function show(bar) {
    const sales = location.hash === '#mechira';
    if (sales) salesFrame();
    document.body.classList.toggle('show-sales', sales);
    bar.querySelectorAll('a').forEach((a) => {
      const on = (a.dataset.v === 'sales') === sales;
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);
  }

  const bar = buildBar();
  window.addEventListener('hashchange', () => show(bar));
  show(bar);
})();
