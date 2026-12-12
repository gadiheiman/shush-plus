/* components.js — רכיבי תצוגה. כל פונקציה מקבלת אלמנט יעד ומציירת רכיב אחד */
(function () {
  const { S, tier, esc, total, tierCount, TIER_LABEL, SUBS, W } = window.Core;

  /* ---------- KPI ---------- */
  function renderKpis(el) {
    const withClinic = S.filter(r => tier(r) === 'clinic').length;
    const items = [
      [S.length, 'יישובים במחוז'],
      [withClinic, 'עם מרפאת מאוחדת'],
      [total(r => (r.cl || []).length), 'מרפאות וסניפים'],
      [total(r => (r.lb || []).length), 'נקודות מעבדה'],
      [total(r => r.doc || 0), 'רשומות רופאים'],
      [total(r => r.in || 0), 'מכונים ומטפלים'],
      [total(r => r.ph ? r.ph[0] + r.ph[1] : 0), 'בתי מרקחת'],
      [total(r => r.nu ? r.nu[0] : 0), 'שירותי אחיות'],
      [total(r => (r.ur || []).length), 'מוקדי רפואה דחופה']
    ];
    el.innerHTML = items.map(([v, l]) =>
      `<div class="kpi"><b>${v.toLocaleString('he-IL')}</b><span>${l}</span></div>`).join('');
  }

  /* ---------- מפת אריחים לפי מנהלת ---------- */
  function renderTiles(el, onPick) {
    el.innerHTML = SUBS.map(sub => {
      const rows = S.filter(r => r.s === sub).sort(sortByWeight);
      const c = tierCount(rows);
      const tiles = rows.map(r =>
        `<button class="tile t-${tier(r)}" data-n="${esc(r.n)}" title="${esc(r.n)} · ${TIER_LABEL[tier(r)]}">${esc(r.n)}</button>`).join('');
      return `<div class="sub-block">
        <div class="sub-head"><h3>${sub}</h3><span>${c.clinic} עם מרפאה · ${c.some} חלקי · ${c.none} ללא · מתוך ${rows.length}</span></div>
        <div class="tiles">${tiles}</div></div>`;
    }).join('');
    el.addEventListener('click', e => { const b = e.target.closest('.tile'); if (b) onPick(b.dataset.n); });
  }

  /** מיון: קודם יישובים עם יותר שירותים */
  function sortByWeight(a, b) {
    return ((b.cl || []).length - (a.cl || []).length) || ((b.doc || 0) - (a.doc || 0)) ||
      ((b.in || 0) - (a.in || 0)) || a.n.localeCompare(b.n, 'he');
  }

  /* ---------- פירוט יישוב ---------- */
  function detailHtml(r) {
    const list = (arr, fn) => arr.map(fn).join('');
    const cl = list(r.cl || [], c => `<li><b>${esc(c[0])}</b><span>${esc(c[1])}${c[2] ? ` · <bdi dir="ltr">${esc(c[2])}</bdi>` : ''}</span></li>`);
    const lb = list(r.lb || [], c => `<li><b>${esc(c[0])}</b><span>${esc(c[1])} · ${c[2].startsWith('תור:') ? 'תור ראשון ' + esc(c[2].slice(4)) : `<bdi dir="ltr">${esc(c[2])}</bdi>`}</span></li>`);
    const inst = (r.id || '').split(',').map(x => x.trim()).filter(Boolean).map(x => {
      const [k, v] = x.split('='); const [n, t] = k.split('#');
      return `<li><b>${esc(n)}</b><span>${t === 'M' ? 'מאוחדת' : t === 'I' ? 'עצמאי' : 'מכון'} · ${v}</span></li>`;
    }).join('');
    let h = `<header class="d-head"><div><span class="pill p-${tier(r)}">${TIER_LABEL[tier(r)]}</span><h3>${esc(r.n)}</h3><span class="muted">מנהלת ${esc(r.s)}</span></div></header>`;
    if (r.note) h += `<p class="d-note">${esc(r.note)}</p>`;
    if (cl) h += `<h4>מרפאות</h4><ul class="d-list">${cl}</ul>`;
    if (lb) h += `<h4>מעבדה</h4><ul class="d-list">${lb}</ul>`;
    if (r.ds) h += `<h4>רופאים לפי תחום · ${r.doc}</h4><p class="d-text">${esc(r.ds)}</p>`;
    if (inst) h += `<h4>מכונים ומטפלים · ${r.in}</h4><ul class="d-list">${inst}</ul>`;
    if (r.hr) h += `<h4>שעות פתיחה</h4><ul class="d-list">${r.hr.map(x => `<li><b>${esc(x[0])}</b><span>${esc(x[1])}</span></li>`).join('')}</ul>`;
    if (r.nu) h += `<h4>שירותי אחיות · ${r.nu[0]}</h4><p class="d-text">${esc(r.nu[1])}</p>`;
    if (r.de) h += `<h4>רפואת שיניים</h4><p class="d-text">${r.de[0] ? esc(r.de[0]) + '. ' : ''}${r.de[1] && r.de[1] !== '0' ? 'מרפאות עצמאיות בהסדר: ' + esc(r.de[1]) : ''}</p>`;
    if (r.ur) h += `<h4>רפואה דחופה</h4><ul class="d-list">${r.ur.map(u => `<li><b>${esc(u[0])}</b><span>${esc(u[1])} · ${esc(u[2])} · <bdi dir="ltr">${esc(u[3])}</bdi></span></li>`).join('')}</ul>`;
    const extra = [r.fl ? 'חיסוני שפעת: ' + r.fl : '', r.tp ? 'טיפת חלב של מאוחדת: ' + r.tp : '', r.ms ? 'מאוחדת משלימה: ' + r.ms : ''].filter(Boolean);
    if (extra.length) h += `<h4>עוד</h4><ul class="d-list">${extra.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    if (r.ph) h += `<h4>בתי מרקחת · ${r.ph[0] + r.ph[1]}</h4><p class="d-text">${r.ph[0] ? `מאוחדת פארם: ${r.ph[0]} (${esc(r.ph[2])}) · ` : ''}בהסדר: ${r.ph[1]}</p>`;
    if (!cl && !lb && !r.ds && !inst && !r.ph && !r.nu && !r.de && !r.ur) h += `<p class="d-empty">באתר מאוחדת לא רשום אף שירות ביישוב הזה.</p>`;
    return h;
  }

  /* ---------- טבלת סייר ---------- */
  function renderExplorer(tbody, countEl, state, onPick) {
    const rows = S.filter(r =>
      (!state.q || r.n.includes(state.q)) && (!state.sub || r.s === state.sub) && (!state.t || tier(r) === state.t)
    ).sort(sortByWeight);
    countEl.textContent = `${rows.length} יישובים`;
    tbody.innerHTML = rows.map(r => `<tr tabindex="0" data-n="${esc(r.n)}">
      <td><b>${esc(r.n)}</b></td><td class="hide-sm">${esc(r.s)}</td>
      <td><span class="pill p-${tier(r)}">${TIER_LABEL[tier(r)]}</span></td>
      <td class="num">${(r.cl || []).length || '–'}</td><td class="num">${(r.lb || []).length || '–'}</td>
      <td class="num">${r.doc || '–'}</td><td class="num hide-sm">${r.in || '–'}</td><td class="num">${r.ph ? r.ph[0] + r.ph[1] : '–'}</td></tr>`).join('');
    tbody.onclick = e => { const tr = e.target.closest('tr'); if (tr) onPick(tr.dataset.n); };
    tbody.onkeydown = e => { if (e.key === 'Enter' && e.target.dataset.n) onPick(e.target.dataset.n); };
  }

  /* ---------- תובנות, מכונים, סדנאות, פערים ---------- */
  function renderInsights(el, items) {
    const lab = { opp: 'פער', str: 'חוזקה של מאוחדת', inf: 'מבנה' };
    el.innerHTML = items.map(([t, h, p]) =>
      `<article class="ins i-${t}"><span class="ins-tag">${lab[t]}</span><h3>${h}</h3><p>${p}</p></article>`).join('');
  }
  function renderInstitutes(el, items) {
    el.innerHTML = items.map(([k, v]) => `<div class="inst-row"><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  }
  function renderWorkshops(tbody) {
    tbody.innerHTML = W.map(w => `<tr><td><b>${esc(w[0])}</b></td><td>${esc(w[1])}</td><td class="hide-sm">${esc(w[2])}</td><td>${esc(w[3])}</td></tr>`).join('');
  }
  function renderPending(el, items) {
    el.innerHTML = items.map(x => `<span class="chip">${x}</span>`).join('');
  }

  window.UI = { renderKpis, renderTiles, detailHtml, renderExplorer, renderInsights, renderInstitutes, renderWorkshops, renderPending };
})();
