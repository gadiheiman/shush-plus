/* חישובים על נתוני המרפאות. בלי DOM. */
window.M = (function () {
  const R = window.RET;
  const byCode = new Map(R.clinics.map((c) => [String(c.code), c]));

  /** שם תצוגה ייחודי לבחירה: שם · יישוב */
  function label(c) {
    return c.name.includes(c.town) ? c.name : c.name + ' · ' + c.town;
  }

  /** מציאת מרפאה לפי קוד או לפי שם תצוגה */
  function find(key) {
    if (!key) return null;
    return byCode.get(String(key)) || R.clinics.find((c) => label(c) === key) || null;
  }

  /** שיעור העזיבה בשנה מתוך המבוטחים (באחוזים) */
  function leftPct(c) {
    return c.insured ? (c.left / c.insured) * 100 : null;
  }

  /** רמת התראה: אדום / צהוב / ירוק, והסבר קצר */
  function level(c) {
    const down = c.trend != null && c.trend < 0;
    if (c.bal < 0 && down) return { k: 'red', t: 'דורש טיפול עכשיו', why: 'מאזן שלילי והמגמה מידרדרת' };
    if (c.bal < 0) return { k: 'amber', t: 'במעקב', why: 'מאזן שלילי, המגמה יציבה או משתפרת' };
    if (down) return { k: 'amber', t: 'במעקב', why: 'המאזן חיובי אבל המגמה מידרדרת' };
    return { k: 'green', t: 'יציבה', why: 'מאזן לא שלילי ומגמה לא יורדת' };
  }

  /** סיבות עזיבה בשליטתנו */
  function controllable(c) {
    return c.reasons.filter((r) => r.kind === 'controllable');
  }

  /** שלושת המדדים החלשים בסקר יהלום (מתחת ליעד), בלי "כל השאלות" */
  function weak(c, n) {
    return c.px.filter((p) => p[0] !== 'כל השאלות' && p[1] != null && p[3] < 0)
      .sort((a, b) => a[3] - b[3]).slice(0, n || 3);
  }

  /** הפעולה לחודש הקרוב: לפי הסיבה המובילה בשליטתנו, ואם אין – לפי המדד החלש בסקר */
  function action(c) {
    const A = window.PLAYBOOK.actions;
    const top = controllable(c)[0];
    if (top && A[top.r]) return { text: A[top.r], why: 'הסיבה המובילה לעזיבה בשליטתנו: ' + top.r + ' (' + top.n + ' עוזבים בשנה)' };
    const w = weak(c, 1)[0];
    if (w && A[w[0]]) return { text: A[w[0]], why: 'המדד החלש בסקר יהלום: ' + w[0] + ' (' + w[1] + ', יעד ' + w[2] + ')' };
    return null;
  }

  /** סדרה חודשית של מדד בסקר יהלום (ללא שני הערכים המצטברים בסוף) */
  function series(c, metric) {
    const i = R.metrics.indexOf(metric);
    const s = c.pxm[String(i)];
    return s ? s.slice(0, R.pxMonths.length) : [];
  }

  /** המרפאות שדורשות תשומת לב ראשונה, לפי דירוג הדשבורד ואחר כך לפי המאזן */
  function attention(n) {
    return R.clinics.slice().sort((a, b) => (a.rank || 999) - (b.rank || 999) || a.bal - b.bal).slice(0, n || 15);
  }

  /** המתחרה הקרובה ביותר לכל קופה, רק אם מסומנת כאיום */
  function threats(c) {
    return Object.entries(c.near || {}).filter(([, v]) => v && v.threat).sort((a, b) => a[1].km - b[1].km);
  }

  return { R, label, find, leftPct, level, controllable, weak, action, series, attention, threats };
})();
