/* לשונית "המרפאה": מסך התראה – מצב, למה עוזבים, מתחרים קרובים, סקר והפעולה לחודש */
window.V = window.V || {};
window.V.clinic = (function () {
  const { esc, signed, num, tone } = window.U;

  /** פס הסטטוס בראש המסך */
  function status(c) {
    const lv = window.M.level(c);
    const pct = window.M.leftPct(c);
    return '<div class="status ' + lv.k + '"><b class="lvl">' + esc(lv.t) + ' · ' + esc(lv.why) + '</b>' +
      '<h2>' + esc(c.name) + '</h2>' +
      '<p class="note">' + esc(c.town) + ' · ' + esc(c.region) + ' · מנהל/ת: ' + esc(c.manager || '–') + ' · ' + num(c.insured) + ' מבוטחים' +
      (pct != null ? ' · עזבו בשנה: ' + pct.toFixed(1) + '% מהמבוטחים' : '') + '</p></div>';
  }

  /** ארבעת המספרים המרכזיים */
  function kpis(c) {
    const last = c.hist[c.hist.length - 1];
    return '<div class="kpis">' +
      '<div class="kpi"><b class="' + tone(c.bal) + '">' + signed(c.bal) + '</b><span>מאזן בשנה האחרונה</span></div>' +
      '<div class="kpi"><b class="neg">' + num(c.left) + '</b><span>עזבו בשנה</span></div>' +
      '<div class="kpi"><b>' + num(c.joined) + '</b><span>הצטרפו בשנה</span></div>' +
      '<div class="kpi"><b class="' + tone(c.trend) + '">' + (c.trend == null ? '–' : signed(Math.round(c.trend))) + '</b><span>שינוי במאזן מול השנה שעברה' + (last ? ' (עד ' + esc(last[0]) + ')' : '') + '</span></div></div>';
  }

  /** פסי סיבות העזיבה, עם פירוט שנפתח */
  function reasons(c) {
    if (!c.reasons.length) return '<div class="box"><h3>למה עוזבים</h3><p class="note">אין פירוט סיבות למרפאה הזו בדשבורד.</p></div>';
    const max = c.reasons[0].n;
    const kind = { controllable: 'בשליטתנו', competitive: 'תחרותית', natural: 'טבעית' };
    return '<div class="box"><h3>למה עוזבים (שנה אחרונה)</h3><div class="bars">' +
      c.reasons.slice(0, 8).map((r) =>
        '<details class="sub"><summary class="bar"><span>' + esc(r.r) + '</span><div class="track"><div class="fill' + (r.kind === 'controllable' ? '' : ' other') + '" style="width:' + (r.n / max * 100) + '%"></div></div><span class="v">' + r.n + '</span></summary>' +
        '<div class="subs">' + esc(kind[r.kind] || '') + (r.sub.length ? ' · ' + r.sub.map((s) => esc(s[0]) + ' (' + s[1] + ')').join(' · ') : '') + '</div></details>').join('') +
      '</div><p class="note" style="margin-top:10px">אדום = סיבה בשליטתנו. לחיצה על שורה מציגה פירוט. ' +
      (c.unknown ? c.unknown + ' עוזבים נוספים בלי סיבה ידועה (לא נוצר קשר או סירבו לפרט).' : '') + '</p></div>';
  }

  /** מתחרים קרובים שמסומנים כאיום */
  function threats(c) {
    const t = window.M.threats(c);
    if (!t.length) return '';
    return '<div class="box"><h3>מתחרים קרובים</h3><div class="comp">' +
      t.map(([f, v]) => '<div><span><b>' + esc(f) + '</b> · ' + esc(v.kind) + ' ' + esc(v.name) + '</span><span class="muted">' + esc(v.addr || '') + ' · ' + v.km + ' ק"מ' + (v.km <= 1 ? ' <span class="tag">ממש ליד</span>' : '') + '</span></div>').join('') +
      '</div>' + (c.gaps.length ? '<h3 style="margin-top:14px">שירותים שהמתחרים מציעים קרוב יותר</h3>' + window.U.list(c.gaps) : '') + '</div>';
  }

  /** המדדים החלשים בסקר יהלום */
  function survey(c) {
    const w = window.M.weak(c, 3);
    if (!w.length) return '<div class="box"><h3>סקר יהלום</h3><p class="note">' + (c.px.length ? 'כל המדדים ביעד או מעליו.' : 'אין נתוני סקר למרפאה.') + '</p></div>';
    return '<div class="box"><h3>החלשים בסקר יהלום</h3><div class="bars">' +
      w.map((p) => '<div class="bar"><span>' + esc(p[0]) + '</span><div class="track"><div class="fill mid" style="width:' + p[1] + '%"></div></div><span class="v">' + p[1] + '</span></div>' +
        '<p class="note" style="margin-top:-4px">' + Math.abs(p[3]) + ' נקודות מתחת ליעד (' + p[2] + ')</p>').join('') +
      '</div><p class="note" style="margin-top:8px">מעקב חודשי בלשונית "מדד שירות".</p></div>';
  }

  /** הפעולה המומלצת לחודש הקרוב */
  function action(c) {
    const a = window.M.action(c);
    if (!a) return '';
    return '<div class="action"><b>הפעולה לחודש הקרוב</b><p>' + esc(a.text) + '</p><p class="note" style="color:#CFE2F3;margin-top:6px">למה: ' + esc(a.why) + '</p></div>';
  }

  /** ציור הלשונית */
  function render(el, c) {
    if (!c) { window.V.overview.render(el); return; }
    el.innerHTML = status(c) + window.V.finder.html() + action(c) + kpis(c) + window.V.balance.html(c) + '<div class="grid2">' + reasons(c) + '<div>' + survey(c) + threats(c).replace('<div class="box">', '<div class="box" style="margin-top:16px">') + '</div></div>';
  }

  return { render };
})();
