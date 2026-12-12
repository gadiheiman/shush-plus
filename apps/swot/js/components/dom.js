/* dom.js – עזרי DOM קטנים: יצירת אלמנט מ-HTML ותבניות חוזרות */
window.UI = {
  /** הופך מחרוזת HTML לאלמנט */
  el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; },
  /** כותרת מסך */
  head(kicker, title, lead) {
    return `<header class="view-head"><span class="kicker">${kicker}</span><h1>${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</header>`;
  },
  /** תגית מספר עם צבע לפי סימן */
  signedPill(n, suffix = '') { return n === null || n === undefined ? '' : `<span class="pill ${Fmt.tone(n)}">${Fmt.signed(n)}${suffix}</span>`; },
};
