/* periodBar.js – בורר תקופה קטן בכותרת: תקופה אחרונה / מתחילת השנה. חל על כל המסכים. */
window.PeriodBar = (() => {
  /** מצייר את הבורר בתוך הכותרת */
  function render() {
    const s = Store.state.per;
    document.getElementById('perbar').innerHTML = `<div class="seg" role="group" aria-label="תקופת המאזן">${Object.entries(FlowStats.PERIODS).map(([k, l]) =>
      `<button type="button" data-v="${k}" aria-pressed="${k === s}">${l}</button>`).join('')}</div>`;
  }
  /** לחיצה: עדכון התקופה וציור מחדש */
  function bind(onChange) {
    document.getElementById('perbar').addEventListener('click', e => {
      const b = e.target.closest('button[data-v]'); if (!b) return;
      Store.state.per = b.dataset.v; render(); onChange();
    });
  }
  /** אין יותר סינון לפי סימן – כל הפריטים עוברים */
  const passes = () => true;
  return { render, bind, passes };
})();
