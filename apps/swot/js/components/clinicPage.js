/* clinicPage.js – כרטיס מרפאה מלא: פרטים, מה עושים, SWOT, סקר, מתחרים, צוות ושירותים */
window.ClinicPage = (() => {
  /** כותרת עם פרטי הקשר והמספרים העיקריים */
  function header(c) {
    const facts = [
      c.insured && `${Fmt.num(c.insured)} מבוטחים`,
      c.churn != null && `עזיבה ${Number(c.churn).toFixed(2)}%`,
      c.manager && `מנהל/ת: ${Fmt.esc(c.manager)}`,
    ].filter(Boolean).map(x => `<span>${x}</span>`).join('');
    return `<nav class="crumbs no-print"><a href="#clinics">חיפוש</a><span>/</span><a href="#town/${encodeURIComponent(c.town)}">${Fmt.esc(c.town)}</a><span>/</span><span>${Fmt.esc(c.name)}</span></nav>
      <header class="phead"><h1>${Fmt.esc(c.name)}</h1><p>${Fmt.esc(c.type)} · ${Fmt.esc(c.addr)}${c.phone ? ' · ' + Fmt.esc(c.phone) : ''}</p><div class="facts">${facts}</div></header>`;
  }
  /** מצטרפים, עוזבים ומאזן: תקופה אחרונה ומתחילת השנה, וגרף לפי תקופות */
  function flowCard(c) { return FlowStats.card(null, c.flow, 'מאזן המרפאה'); }
  /** טבלת המתחרים הקרובים */
  /** מרחק קריא: מטרים עד ק"מ, ו"~" כשהמיקום לפי מרכז יישוב קטן */
  function dist(x) {
    const v = x.km < 1 ? Math.round(x.km * 1000 / 10) * 10 + ' מ׳' : x.km.toFixed(1) + ' ק״מ';
    return x.prec === 'village' ? 'כ-' + v : v;
  }
  /** המרפאות הקרובות של קופה אחת: הקרובה מכל סוג שירות */
  function fund(c, f) {
    const all = (c.nearAll && c.nearAll[f]) || [], inTown = (c.nearTown && c.nearTown[f]) || [];
    const li = x => `<li class="${x.threat && x.km <= 0.6 && x.prec !== 'village' ? 'near' : ''}">
      <span class="nk-k">${Fmt.esc(x.kind)}${x.threat ? '' : ''}</span>
      <span class="nk-b"><span class="rv-n">${Fmt.esc(x.name)}</span><span class="rv-a">${Fmt.esc(x.addr || x.town)}${x.town !== c.town ? ', ' + Fmt.esc(x.town) : ''}</span></span>
      <span class="nk-d">${dist(x)}</span></li>`;
    const more = inTown.length ? `<p class="rv-x">ביישוב יש גם ${inTown.length} נקודות שלא נמצא להן מיקום: ${inTown.slice(0, 4).map(x => Fmt.esc(x.name) + ' (' + Fmt.esc(x.kind) + ')').join(', ')}${inTown.length > 4 ? '…' : ''}</p>` : '';
    return `<div class="fund"><div class="fund-h"><b>${f}</b><span>${c.near1km[f]} מרכזים/מרפאות בטווח 1 ק״מ</span></div>
      <ul class="nk">${all.map(li).join('') || '<li class="rv-a">אין נקודה עם כתובת בסביבה</li>'}</ul>${more}</div>`;
  }
  function rivals(c) {
    return `<section class="panel"><h2>מה יש לקופות האחרות קרוב למרפאה</h2>
      <div class="funds">${['מכבי', 'מאוחדת', 'לאומית'].map(f => fund(c, f)).join('')}</div>
      <p class="fine">הקרובה מכל סוג שירות. איום (באדום) = מרכז או מרפאה של הקופה עד 600 מטר; רופאים עצמאיים, טיפות חלב, מוקדים ובתי מרקחת מוצגים למידע ולא נחשבים איום. מרחק אווירי. המיקום לפי הכתובת באתרי הקופות, ובמקומות בלי כתובת לפי נקודת ציון מ-OpenStreetMap; "כ-" = מרחק משוער לפי מרכז היישוב.</p></section>`;
  }
  /** צוות, שירותים ושעות */
  function staff(c) {
    const st = Object.entries(c.staff || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span>${Fmt.esc(k)} · ${v}</span>`).join('');
    const sv = (c.services || []).map(s => `<span>${Fmt.esc(s)}</span>`).join('');
    return `<div class="card"><h2>צוות, שירותים ושעות</h2>
      <h3 class="fine">שעות פתיחה</h3><p style="margin:0">${Fmt.esc(c.hours) || 'אין במאגר'}</p>
      <h3 class="fine">צוות לפי מקצוע (ספר השירות)</h3><div class="tags">${st || '<span>אין נתונים</span>'}</div>
      <h3 class="fine">שירותים במרפאה</h3><div class="tags">${sv || '<span>אין נתונים</span>'}</div></div>`;
  }
  function render(root, code) {
    const c = Store.clinic(code);
    if (!c) { root.innerHTML = '<p class="empty">המרפאה לא נמצאה. <a href="#clinics">חזרה לרשימה</a></p>'; return; }
    root.innerHTML = `${header(c)}${flowCard(c)}${SwotGrid.action(c.act)}${SwotGrid.render(c)}
      <div class="grid"><div class="card"><h2>סקר יהלום לפי מדד</h2>${SurveyBars.render(c.px)}</div>${rivals(c)}</div>${staff(c)}`;
    FlowStats.bind(root, c.flow);
  }
  return { render };
})();
