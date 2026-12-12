/* לשונית "מה מגיע לך כאן": כרטיס למבוטח עם השירותים של המרפאה, והעתקה לווטסאפ */
window.V = window.V || {};
window.V.card = (function () {
  const { esc, list } = window.U;

  /** טלפון בפורמט קריא */
  function phone(p) {
    const s = String(p || '').replace(/\D/g, '');
    if (!s) return '';
    const n = s.startsWith('0') ? s : '0' + s;
    return n.length === 10 ? n.slice(0, 3) + '-' + n.slice(3) : n.slice(0, 2) + '-' + n.slice(2);
  }

  /** שעות פעילות, שורה לכל יום */
  function hours(h) {
    return (h || '').split('|').map((x) => x.trim()).filter(Boolean);
  }

  /** הטקסט שיועתק לשליחה למבוטח */
  function text(c) {
    return [
      'שלום! אלה השירותים שמחכים לך ב' + c.name + ' של כללית:',
      '',
      ...c.have.map((x) => '• ' + x),
      '',
      '📍 ' + c.addr + ', ' + c.town + (c.phone ? ' · ☎ ' + phone(c.phone) : ''),
      'שעות: ' + hours(c.hours).join(' | '),
      '',
      'תורים, מרשמים ותשובות בדיקות – גם באפליקציה של כללית. אנחנו כאן בשבילך.'
    ].join('\n');
  }

  /** ציור הלשונית */
  function render(el, c) {
    if (!c) { el.innerHTML = '<div class="box"><h2>מה מגיע לך כאן</h2><p class="note" style="margin-top:8px">בחרו מרפאה למעלה, ויופיע כרטיס קצר למבוטח עם השירותים שיש לו במרפאה ובאזור.</p></div>'; return; }
    el.innerHTML = '<div><h2>מה מגיע לך כאן</h2><p class="note">כרטיס למבוטח: לחלק בדלפק, לשלוח למצטרף חדש או למי ששוקל לעזוב. הרבה עוזבים בגלל שירות שלא ידעו שיש להם.</p></div>' +
      '<div class="member"><h2>' + esc(c.name) + '</h2><p class="note">' + esc(c.addr) + ', ' + esc(c.town) + (c.phone ? ' · ' + esc(phone(c.phone)) : '') + '</p>' +
      '<h3 style="margin:14px 0 6px">מה יש לך כאן</h3>' + (c.have.length ? window.V.docs.haveList(c) : '<p class="note">אין פירוט שירותים למרפאה הזו.</p>') +
      '<h3 style="margin:14px 0 6px">שעות פעילות</h3><div class="hours">' + hours(c.hours).map(esc).join('<br>') + '</div></div>' +
      '<div class="copyrow"><button type="button" class="main" id="copy-card">העתקה לשליחה בווטסאפ</button><span id="copy-msg" class="copied" aria-live="polite"></span></div>' +
      '<p class="note">הנתונים מספר השירות של כללית ו"כללית קרובה אליי" (' + esc(window.M.R.date) + '). יש לאמת שעות ושירותים לפני שליחה.</p>';
    window.V.docs.bind(el, c);
    document.getElementById('copy-card').addEventListener('click', () => {
      window.U.copy(text(c)).then((ok) => { document.getElementById('copy-msg').textContent = ok ? 'הועתק' : 'ההעתקה נחסמה – אפשר לסמן את הכרטיס ולהעתיק ידנית'; });
    });
  }

  return { render };
})();
