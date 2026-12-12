/* surveyBars.js – פסי ציון סקר יהלום לכל מדד מול היעד */
window.SurveyBars = (() => {
  const MIN = 60; // תחילת הסקאלה, כדי שהפערים ייראו
  /** פס אחד: [שם, ציון, יעד, פער] */
  function bar([name, v, tgt, gap]) {
    const pct = x => Math.max(0, Math.min(100, (x - MIN) / (100 - MIN) * 100));
    const col = gap >= 0 ? 'var(--mint)' : gap > -3 ? 'var(--sun)' : 'var(--hot)';
    return `<div class="bar" style="--fc:${col}" title="יעד ${tgt}"><span>${Fmt.esc(name)}</span>
      <div class="track"><div class="fill" style="width:${pct(v)}%"></div><div class="tgt" style="inset-inline-start:${pct(tgt)}%"></div></div>
      <span class="v">${v}</span></div>`;
  }
  return {
    render(px) {
      if (!px || !px.length) return '<p class="fine">אין ציוני סקר יהלום למרפאה הזו.</p>';
      return `<div class="bars">${px.map(bar).join('')}</div><p class="fine">ציון מצטבר 2026. הקו האנכי = יעד המדד. ירוק = עומד ביעד, צהוב = עד 3 נקודות מתחת, אדום = יותר מזה.</p>`;
    },
  };
})();
