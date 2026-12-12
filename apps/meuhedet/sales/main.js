/* main.js — חיבור רכיבי דף המכירה */
(function () {
  const { S } = window.Core;
  const UI = window.SalesUI, P = window.Pitch;
  const $ = id => document.getElementById(id);

  /* בורר היישובים של כלי הבדיקה */
  const sel = $('town');
  sel.innerHTML = [...S].sort((a, b) => a.n.localeCompare(b.n, 'he'))
    .map(r => `<option value="${r.n}">${r.n}</option>`).join('');

  /** בחירת יישוב: מעדכן את הבורר, מצייר ומגלגל אל הכלי */
  function pickTown(name, scroll) {
    sel.value = name;
    UI.renderChecker($('checker'), name);
    if (scroll) $('check').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  sel.addEventListener('change', () => pickTown(sel.value, false));

  /* ציור ראשוני */
  UI.renderHeroStat($('heroStat'));
  UI.renderDots($('dots'));
  UI.renderMessages($('messages'), P.messages);
  UI.renderSegments($('segments'), P.segments, n => pickTown(n, true));
  UI.renderScript($('script-list'), P.script);
  UI.renderObjections($('objections'), P.objections);
  UI.renderRules($('rules'), P.rules);
  pickTown('טירה', false);
})();
